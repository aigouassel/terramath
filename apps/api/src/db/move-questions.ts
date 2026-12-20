/**
 * Moves bank questions to another level from a JSON file: each named question goes to the level of
 * its notions and back to `pending`, for the blind verifier to judge it there (moveQuestion). A
 * relative path is read from the directory the command is typed in.
 *   pnpm --filter @terramath/api db:move-questions:main <file.json>   (main, where the bank lives)
 *   pnpm --filter @terramath/api db:move-questions <file.json>        (dev)
 *
 * The file is an array of `{ id, level }` (moves.ts). Nothing is written unless the whole file is
 * well formed. Then one line per question with its outcome; each move is its own statement.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createDb } from "@terramath/db";
import { DrizzleRevisionRepository } from "@terramath/db/quiz";
import { moveQuestion } from "@terramath/domain/quiz";
import { parseMoves } from "./moves.ts";

const path = process.argv[2];
if (!path) {
  console.error("Usage: pnpm --filter @terramath/api db:move-questions[:main] <file.json>");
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
const parsed = parseMoves(await readFile(resolve(process.env.INIT_CWD ?? process.cwd(), path), "utf8"));
if ("errors" in parsed) {
  console.error(`Malformed file, nothing written:\n  ${parsed.errors.join("\n  ")}`);
  process.exit(1);
}

const { db, sqlClient } = createDb(url, { max: 1 });
try {
  const bank = new DrizzleRevisionRepository(db);
  const counts = new Map<string, number>();
  for (const { id, level } of parsed.entries) {
    const outcome = await moveQuestion(bank, id, level);
    counts.set(outcome, (counts.get(outcome) ?? 0) + 1);
    console.log(`${outcome === "moved" ? "✓" : "✗"} ${id} → ${level} ${outcome}`);
  }
  console.log(`${target}: ${[...counts].map(([outcome, n]) => `${n} ${outcome}`).join(", ")}.`);
  if ((counts.get("moved") ?? 0) < parsed.entries.length) process.exitCode = 1;
} finally {
  await sqlClient.end();
}
