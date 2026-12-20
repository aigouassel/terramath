/**
 * Revises bank questions from a JSON file: each named question gets a new statement, solution and
 * explanation, and goes back to `pending` for the blind verifier (reviseQuestion). A relative path
 * is read from the directory the command is typed in.
 *   pnpm --filter @terramath/api db:revise-questions:main <file.json>   (main, where the bank lives)
 *   pnpm --filter @terramath/api db:revise-questions <file.json>        (dev)
 *
 * The file is an array of `{ id, statement, solution, explanation, references? }` (revisions.ts).
 * Nothing is written unless the whole file is well formed and every given reference URL loads.
 * Then one line per question with its outcome; each question is revised in its own transaction.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createDb } from "@terramath/db";
import { DrizzleRevisionRepository, loads, urlAnswer } from "@terramath/db/quiz";
import { reviseQuestion } from "@terramath/domain/quiz";
import { parseRevisions } from "./revisions.ts";

const path = process.argv[2];
if (!path) {
  console.error("Usage: pnpm --filter @terramath/api db:revise-questions[:main] <file.json>");
  process.exit(1);
}

// Its own connection to the branch DB_TARGET names: the shared client always aims at dev.
const target = process.env.DB_TARGET === "main" ? "main" : "dev";
const variable = target === "main" ? "MAIN_DATABASE_URL" : "DATABASE_URL";
const url = process.env[variable];
if (!url) {
  console.error(`Missing ${variable} in apps/api/.env.`);
  process.exit(1);
}

// pnpm --filter runs the script from apps/api: a relative path is read from where the command was typed.
const parsed = parseRevisions(await readFile(resolve(process.env.INIT_CWD ?? process.cwd(), path), "utf8"));
if ("errors" in parsed) {
  console.error(`Malformed file, nothing written:\n  ${parsed.errors.join("\n  ")}`);
  process.exit(1);
}

// The rule of db:seed-bank and of the bank function: the product never shows a link that does not work.
const urls = [...new Set(parsed.entries.flatMap((e) => (e.references ?? []).map((r) => r.url)))];
const answered = await Promise.all(urls.map(async (url) => ({ url, answer: await urlAnswer(url) })));
const broken = answered.filter(({ answer }) => !loads(answer)).map(({ url, answer }) => `${answer}  ${url}`);
if (broken.length > 0) {
  console.error(`Reference URLs that do not load, nothing written:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}

const { db, sqlClient } = createDb(url, { max: 1 });
try {
  const bank = new DrizzleRevisionRepository(db);
  const counts = new Map<string, number>();
  for (const { id, ...revision } of parsed.entries) {
    const outcome = await reviseQuestion(bank, id, revision);
    counts.set(outcome, (counts.get(outcome) ?? 0) + 1);
    console.log(`${outcome === "revised" ? "✓" : "✗"} ${id} ${outcome}`);
  }
  console.log(`${target}: ${[...counts].map(([outcome, n]) => `${n} ${outcome}`).join(", ")}.`);
  if ((counts.get("revised") ?? 0) < parsed.entries.length) process.exitCode = 1;
} finally {
  await sqlClient.end();
}
