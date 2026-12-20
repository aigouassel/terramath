import { latestMigration } from "@terramath/db";
import type { Level } from "@terramath/domain/curriculum";
import postgres from "postgres";
import { rowsOfCopied } from "./copied-rows.ts";
import { linksToCopy, type MisleveledCopy } from "./notion-links.ts";

/*
 * Copies the question bank of the dev branch (DATABASE_URL) to the main branch
 * (MAIN_DATABASE_URL), with the references, the verdicts and the notions of each question. A strict rule
 * of the project: questions generated during development are never lost, so run this before ending a session.
 *
 * Notions are found on main by slug, and only a question without any notion on main gets those of
 * dev: links already on main are never changed. A slug main does not know stops the whole copy
 * (`db:seed-notions:main` first), and so does a link that would tie a question to a notion of another
 * level (docs/question-bank.md).
 *
 * Both branches must first have every migration of the repository (`pnpm db:migrate` and
 * `pnpm db:migrate:main`): the copy refuses otherwise.
 *
 * Idempotent: a question keeps its id on both branches, and one already on main (same id, or
 * same level, domain and statement) is left alone, with its references and verdicts: only the
 * questions this copy inserts bring theirs (a revision on main may have replaced them). Only the bank is copied: quizzes and
 * tutoring sessions belong to accounts, and each Neon branch has its own.
 */

const sourceUrl = process.env.DATABASE_URL;
const targetUrl = process.env.MAIN_DATABASE_URL;
if (!sourceUrl || !targetUrl) {
  console.error("DATABASE_URL (dev branch) and MAIN_DATABASE_URL (main branch) must both be set in apps/api/.env.");
  process.exit(1);
}
if (new URL(sourceUrl).host === new URL(targetUrl).host) {
  console.error("DATABASE_URL and MAIN_DATABASE_URL point at the same branch: nothing to copy.");
  process.exit(1);
}

const source = postgres(sourceUrl, { max: 1 });
const target = postgres(targetUrl, { max: 1 });

const latest = latestMigration();

/** Notions of dev that main does not have: the copy stops before writing anything. */
class UnknownNotionsError extends Error {
  constructor(readonly slugs: string[]) {
    super(`Nothing copied: main has no notion ${slugs.join(", ")}. Run pnpm db:seed-notions:main first.`);
    this.name = "UnknownNotionsError";
  }
}

/** Links that would tie a question to a notion of another level (docs/question-bank.md): nothing is copied. */
class MisleveledLinksError extends Error {
  constructor(readonly links: MisleveledCopy[]) {
    super(
      `Nothing copied: ${links.length} link(s) would tie a question to a notion of another level:\n` +
        links.map((l) => `  ${l.questionId} (${l.questionLevel}) → "${l.slug}" (${l.notionLevel})`).join("\n"),
    );
    this.name = "MisleveledLinksError";
  }
}

async function isUpToDate(sql: postgres.Sql): Promise<boolean> {
  const [row] = await sql<{ last: string | null }[]>`
    select max(created_at)::text as last from drizzle.__drizzle_migrations`.catch(() => [{ last: null }]);
  return row?.last === String(latest.when);
}

try {
  const behind = [
    ...((await isUpToDate(source)) ? [] : ["dev (pnpm db:migrate)"]),
    ...((await isUpToDate(target)) ? [] : ["main (pnpm db:migrate:main)"]),
  ];
  if (behind.length > 0) {
    console.error(`✗ Not every migration is applied, up to ${latest.tag}. Migrate first: ${behind.join(", ")}.`);
    process.exit(1);
  }

  // Oldest first: when two questions share their content, the original is the one copied.
  const questions = await source`
    select id, domain, level, statement, solution, explanation, status, created_at
    from question order by created_at, id`;
  const references = await source<{ id: string; question_id: string; title: string; url: string; source: string; scope: string; note: string | null }[]>`
    select id::text as id, question_id::text as question_id, title, url, source, scope, note from reference order by id`;
  const verifications = await source<{ id: string; question_id: string; level: string; outcome: string; reason: string | null; created_at: Date }[]>`
    select id::text as id, question_id::text as question_id, level, outcome, reason, created_at
    from question_verification order by created_at, id`;
  const notionLinks = await source<{ questionId: string; slug: string }[]>`
    select qn.question_id::text as "questionId", n.slug from question_notion qn join notion n on n.id = qn.notion_id
    order by qn.question_id, n.slug`;

  const { copiedQuestions, copiedReferences, copiedVerifications, copiedLinks } = await target.begin(async (tx) => {
    const copied = new Set<string>();
    for (const q of questions) {
      const inserted = await tx`
        insert into question (id, domain, level, statement, solution, explanation, status, created_at)
        select ${q.id}::uuid, ${q.domain}::domain, ${q.level}::level, ${q.statement}, ${q.solution},
               ${q.explanation}, ${q.status}::question_status, ${q.created_at}
        where not exists (
          select 1 from question
          where id = ${q.id}::uuid
             or (level = ${q.level}::level and domain = ${q.domain}::domain and statement = ${q.statement})
        )
        returning id::text as id`;
      for (const row of inserted) copied.add(String(row.id));
    }
    const copiedQuestions = copied.size;

    let copiedReferences = 0;
    for (const r of rowsOfCopied(references, copied)) {
      const inserted = await tx`
        insert into reference (id, question_id, title, url, source, scope, note)
        values (${r.id}::uuid, ${r.question_id}::uuid, ${r.title}, ${r.url}, ${r.source}, ${r.scope}::scope, ${r.note})
        on conflict (id) do nothing
        returning id`;
      copiedReferences += inserted.length;
    }
    let copiedVerifications = 0;
    for (const v of rowsOfCopied(verifications, copied)) {
      const inserted = await tx`
        insert into question_verification (id, question_id, level, outcome, reason, created_at)
        values (${v.id}::uuid, ${v.question_id}::uuid, ${v.level}::level, ${v.outcome}::verdict_outcome, ${v.reason}, ${v.created_at})
        on conflict (id) do nothing
        returning id`;
      copiedVerifications += inserted.length;
    }
    const onMain = await tx<{ id: string; level: Level; linked: boolean }[]>`
      select q.id::text as id, q.level::text as level, exists (select 1 from question_notion qn where qn.question_id = q.id) as linked
      from question q`;
    const notions = await tx<{ id: string; slug: string; level: Level }[]>`
      select id::text as id, slug, level::text as level from notion`;
    const toCopy = linksToCopy(notionLinks, {
      questions: new Map(onMain.map((q) => [q.id, q.level])),
      linked: new Set(onMain.filter((q) => q.linked).map((q) => q.id)),
      notions: new Map(notions.map((n) => [n.slug, { id: n.id, level: n.level }])),
    });
    // Throwing rolls the whole copy back: nothing is written.
    if (!toCopy.ok) {
      throw "unknownSlugs" in toCopy ? new UnknownNotionsError(toCopy.unknownSlugs) : new MisleveledLinksError(toCopy.misleveled);
    }
    for (const l of toCopy.links) {
      await tx`insert into question_notion (question_id, notion_id) values (${l.questionId}::uuid, ${l.notionId}::uuid)
        on conflict do nothing`;
    }
    return { copiedQuestions, copiedReferences, copiedVerifications, copiedLinks: toCopy.links.length };
  });

  const [{ total }] = (await target`select count(*)::int as total from question`) as unknown as [{ total: number }];
  console.log(
    `Bank copied to main: ${copiedQuestions} new question(s), ${copiedReferences} new reference(s), ` +
      `${copiedVerifications} new verdict(s), ${copiedLinks} new notion link(s); ` +
      `${questions.length} question(s) on dev, ${total} on main.`,
  );
} catch (e) {
  if (!(e instanceof UnknownNotionsError || e instanceof MisleveledLinksError)) throw e;
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  await Promise.all([source.end(), target.end()]);
}
