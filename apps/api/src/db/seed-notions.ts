/**
 * Syncs the hand-written notion graph (src/db/notions/) to a branch:
 *   pnpm --filter @terramath/api db:seed-notions        dev branch (DATABASE_URL)
 *   pnpm --filter @terramath/api db:seed-notions:main   main branch (MAIN_DATABASE_URL)
 * The branch must have the migrations first (`db:migrate`, `db:migrate:main`).
 *
 * The files are the source of truth. Nothing is written unless the graph is valid (no unknown
 * link, no cycle…), every mapped question exists on the branch, every notion it is about to link a
 * question to is at that question's level, and no notion changes level under questions linked to it
 * at its old level (docs/question-bank.md: each offending pair is listed). Then, in one transaction:
 *   - notions are added, or updated by slug (title, domain, level); never deleted here: a
 *     notion that left the files is only reported, since sheets may come to depend on it;
 *   - links are replaced by those of the files;
 *   - each mapped question gets exactly the notions the files give it.
 * Idempotent: a second run changes nothing.
 */
import { eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { edgesOf, NotionGraph } from "@terramath/domain/study";
import { NOTION_QUESTIONS } from "./notion-questions/index.ts";
import { misleveledSeedLinks, strandedByNotionRelevel } from "./notion-levels.ts";
import { NOTIONS, QUESTION_NOTIONS as MAPPED_BY_ID } from "./notions/index.ts";
import { notion, notionLink, question, questionNotion } from "@terramath/db/schema";

const target = process.env.DB_TARGET === "main" ? "main" : "dev";
const variable = target === "main" ? "MAIN_DATABASE_URL" : "DATABASE_URL";
const url = process.env[variable];
if (!url) {
  console.error(`Missing ${variable} in apps/api/.env.`);
  process.exit(1);
}

// Notion questions are checked by their statement here; their ids are found on the branch below.
const errors = NotionGraph.validate(NOTIONS, {
  ...MAPPED_BY_ID,
  ...Object.fromEntries(NOTION_QUESTIONS.map((q) => [q.statement, q.notions])),
});
if (errors.length > 0) {
  console.error(`✗ The notion graph is invalid, nothing written:\n${errors.join("\n")}`);
  process.exit(1);
}

const client = postgres(url, { max: 1 });
const db = drizzle(client);

try {
  // A notion question is the bank question with its level, domain and statement (db:seed-bank
  // inserted it, db:copy-bank brought it to main with the same id).
  const byStatement = new Map(
    (
      await db
        .select({ id: question.id, level: question.level, domain: question.domain, statement: question.statement })
        .from(question)
        .where(inArray(question.statement, NOTION_QUESTIONS.map((q) => q.statement)))
    ).map((q) => [`${q.level}\n${q.domain}\n${q.statement}`, q.id]),
  );
  const notFound = NOTION_QUESTIONS.filter((q) => !byStatement.has(`${q.level}\n${q.domain}\n${q.statement}`));
  if (notFound.length > 0) {
    console.error(
      `✗ ${notFound.length} notion question(s) are not on ${target} (run db:seed-bank, then db:copy-bank for main), nothing written:\n` +
        notFound.map((q) => q.statement.slice(0, 80)).join("\n"),
    );
    process.exit(1);
  }
  const QUESTION_NOTIONS: Record<string, string[]> = {
    ...MAPPED_BY_ID,
    ...Object.fromEntries(NOTION_QUESTIONS.map((q) => [byStatement.get(`${q.level}\n${q.domain}\n${q.statement}`)!, q.notions])),
  };

  const questionIds = Object.keys(QUESTION_NOTIONS);
  const present = new Map(
    (
      await db
        .select({ id: question.id, level: question.level, statement: question.statement })
        .from(question)
        .where(inArray(question.id, questionIds))
    ).map((q) => [q.id, q]),
  );
  const missing = questionIds.filter((id) => !present.has(id));
  if (missing.length > 0) {
    console.error(`✗ ${missing.length} mapped question(s) are not on ${target}, nothing written:\n${missing.join("\n")}`);
    process.exit(1);
  }

  // Every notion of a question is at its level: the links about to be written, with the levels of the files.
  const levelInFiles = new Map(NOTIONS.map((n) => [n.slug, n.level]));
  const misleveled = misleveledSeedLinks(QUESTION_NOTIONS, present, levelInFiles);
  if (misleveled.length > 0) {
    console.error(
      `✗ ${misleveled.length} link(s) would tie a question to a notion of another level, nothing written:\n${misleveled.join("\n")}`,
    );
    process.exit(1);
  }
  // Nor may a notion change level under the questions linked to it on the branch (the others: rewritten above).
  const storedLevels = new Map((await db.select({ slug: notion.slug, level: notion.level }).from(notion)).map((n) => [n.slug, n.level]));
  const moving = NOTIONS.filter((n) => storedLevels.has(n.slug) && storedLevels.get(n.slug) !== n.level).map((n) => n.slug);
  const linkedToMoving =
    moving.length === 0
      ? []
      : await db
          .select({ id: question.id, level: question.level, statement: question.statement, slug: notion.slug })
          .from(questionNotion)
          .innerJoin(question, eq(question.id, questionNotion.questionId))
          .innerJoin(notion, eq(notion.id, questionNotion.notionId))
          .where(inArray(notion.slug, moving));
  const stranded = strandedByNotionRelevel(storedLevels, levelInFiles, linkedToMoving, new Set(questionIds));
  if (stranded.length > 0) {
    console.error(
      `✗ ${stranded.length} question(s) would be left at the old level of their notion, nothing written:\n${stranded.join("\n")}`,
    );
    process.exit(1);
  }

  const edges = edgesOf(NOTIONS);
  const report = await db.transaction(async (tx) => {
    const before = new Set((await tx.select({ slug: notion.slug }).from(notion)).map((n) => n.slug));
    await tx
      .insert(notion)
      .values(NOTIONS.map(({ slug, domain, level, title }) => ({ slug, domain, level, title })))
      .onConflictDoUpdate({
        target: notion.slug,
        set: { domain: sql`excluded.domain`, level: sql`excluded.level`, title: sql`excluded.title` },
      });

    const idOf = new Map((await tx.select({ id: notion.id, slug: notion.slug }).from(notion)).map((n) => [n.slug, n.id]));
    const inFiles = new Set(NOTIONS.map((n) => n.slug));

    await tx.delete(notionLink);
    await tx
      .insert(notionLink)
      .values(edges.map((e) => ({ fromNotionId: idOf.get(e.from)!, toNotionId: idOf.get(e.to)!, kind: e.kind })));

    await tx.delete(questionNotion).where(inArray(questionNotion.questionId, questionIds));
    await tx
      .insert(questionNotion)
      .values(Object.entries(QUESTION_NOTIONS).flatMap(([questionId, slugs]) => slugs.map((s) => ({ questionId, notionId: idOf.get(s)! }))));

    const [row] = await tx.execute<{ unmapped: number }>(
      sql`select count(*)::int as unmapped from question q
          where not exists (select 1 from question_notion qn where qn.question_id = q.id)`,
    );
    return {
      added: NOTIONS.filter((n) => !before.has(n.slug)).length,
      orphans: [...before].filter((slug) => !inFiles.has(slug)),
      unmapped: row?.unmapped ?? 0,
    };
  });

  console.log(`✓ ${target}: ${NOTIONS.length} notions (${report.added} new), ${edges.length} links, ${questionIds.length} questions mapped.`);
  if (report.orphans.length > 0) console.warn(`! Notions on ${target} but no longer in the files (kept): ${report.orphans.join(", ")}`);
  if (report.unmapped > 0) console.warn(`! ${report.unmapped} question(s) on ${target} have no notion yet.`);
} finally {
  await client.end();
}
