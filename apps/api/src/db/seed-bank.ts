/**
 * Adds the hand-written questions (bank-questions.ts, and notion-questions/ which name their
 * notions) to the shared bank of the dev branch.
 *   pnpm --filter @terramath/api db:seed-bank
 * Then `pnpm db:migrate:main` and `pnpm db:copy-bank` bring them to main.
 *
 * Nothing is inserted unless every question passes the shared schema and every reference URL
 * loads (`loads`, the bank function's rule): the product never shows a link that does not work.
 * Idempotent: a question already in the bank (same level, domain and statement) is skipped.
 * A question is inserted `verified` (checked by hand), or `pending` when it says so (`pending: true`
 * in notion-questions/): the blind verifier then judges it.
 */
import { LEVELS, Question } from "@terramath/sdk";
import { and, eq } from "drizzle-orm";
import { addToBank, loads, urlAnswer, type NewQuestion } from "@terramath/db/quiz";
import { BANK_QUESTIONS as BASE_QUESTIONS } from "./bank-questions.ts";
import { db, sqlClient } from "./client.ts";
import { NOTION_QUESTIONS } from "./notion-questions/index.ts";
import { question } from "@terramath/db/schema";

// The notions of a notion question are linked by db:seed-notions, not stored with the question.
type Seeded = NewQuestion & { pending?: true };
const BANK_QUESTIONS: Seeded[] = [...BASE_QUESTIONS, ...NOTION_QUESTIONS.map(({ notions: _, ...q }) => q)];

try {
  for (const { pending: _, ...q } of BANK_QUESTIONS) Question.parse({ ...q, references: q.references ?? [] });
  const perLevel = LEVELS.map((level) => `${level}: ${BANK_QUESTIONS.filter((q) => q.level === level).length}`);
  console.log(`${BANK_QUESTIONS.length} questions (${perLevel.join(", ")}).`);

  const urls = [...new Set(BANK_QUESTIONS.flatMap((q) => (q.references ?? []).map((r) => r.url)))];
  const broken: string[] = [];
  // A few at a time: polite to the sites, still quick.
  for (let i = 0; i < urls.length; i += 8) {
    const batch = urls.slice(i, i + 8);
    const answered = await Promise.all(batch.map(async (url) => ({ url, answer: await urlAnswer(url) })));
    for (const { url, answer } of answered) if (!loads(answer)) broken.push(`${answer}  ${url}`);
  }
  if (broken.length > 0) {
    console.error(`✗ ${broken.length} reference URL(s) do not load, nothing inserted:\n${broken.join("\n")}`);
    process.exit(1);
  }
  console.log(`✓ ${urls.length} reference URLs load.`);

  const fresh: Seeded[] = [];
  for (const q of BANK_QUESTIONS) {
    const existing = await db
      .select({ id: question.id })
      .from(question)
      .where(and(eq(question.level, q.level), eq(question.domain, q.domain), eq(question.statement, q.statement)))
      .limit(1);
    if (existing.length === 0) fresh.push(q);
  }
  const strip = (qs: Seeded[]): NewQuestion[] => qs.map(({ pending: _, ...q }) => q);
  const toVerify = fresh.filter((q) => q.pending);
  const ids = await db.transaction(async (tx) => [
    ...(await addToBank(tx, strip(fresh.filter((q) => !q.pending)), "verified")),
    ...(await addToBank(tx, strip(toVerify), "pending")),
  ]);
  console.log(
    `✓ ${ids.length} question(s) added to the dev bank (${toVerify.length} pending, for the verifier), ` +
      `${BANK_QUESTIONS.length - ids.length} already there.`,
  );
} finally {
  await sqlClient.end();
}
