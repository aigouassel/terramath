/**
 * Syncs the hand-written sheets of db/sheets/ into the bank of a branch.
 *   pnpm --filter @terramath/api db:seed-sheets        (dev)
 *   pnpm --filter @terramath/api db:seed-sheets:main   (main)
 *
 * Nothing is written unless every sheet is valid (validateSheets) and its notion exists on the
 * branch (run db:seed-notions first). A hand-written sheet is reviewed: it enters `verified`. The
 * bank holds one sheet per notion and kind: a sheet already there, whatever its status, is
 * replaced by the file's version. Sheets of the bank that no file holds (written by the sheet
 * workshop) are left alone. One transaction.
 */
import { inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { validateSheets } from "../sheets/validate.ts";
import { NOTIONS } from "./notions/index.ts";
import { notion, sheet } from "@terramath/db/schema";
import { HANDWRITTEN_SHEETS } from "./sheets/index.ts";

// Its own connection to the branch DB_TARGET names: the shared client always aims at dev.
const target = process.env.DB_TARGET === "main" ? "main" : "dev";
const variable = target === "main" ? "MAIN_DATABASE_URL" : "DATABASE_URL";
const url = process.env[variable];
if (!url) {
  console.error(`Missing ${variable} in apps/api/.env.`);
  process.exit(1);
}
const client = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(client);

try {
  const errors = validateSheets(HANDWRITTEN_SHEETS, new Set(NOTIONS.map((n) => n.slug)));
  if (errors.length > 0) {
    console.error(`Invalid sheets, nothing written:\n  ${errors.join("\n  ")}`);
    process.exitCode = 1;
  } else {
    const slugs = [...new Set(HANDWRITTEN_SHEETS.map((s) => s.notion))];
    const rows = await db.select({ id: notion.id, slug: notion.slug }).from(notion).where(inArray(notion.slug, slugs));
    const idOf = new Map(rows.map((r) => [r.slug, r.id]));
    const missing = slugs.filter((s) => !idOf.has(s));
    if (missing.length > 0) {
      console.error(`Notions missing on this branch (run db:seed-notions first), nothing written: ${missing.join(", ")}`);
      process.exitCode = 1;
    } else {
      const written = await db.transaction(async (tx) =>
        tx
          .insert(sheet)
          .values(
            HANDWRITTEN_SHEETS.map((s) => ({ notionId: idOf.get(s.notion)!, kind: s.kind, content: s.content, status: "verified" as const })),
          )
          .onConflictDoUpdate({
            target: [sheet.notionId, sheet.kind],
            set: { content: sql`excluded.content`, status: "verified", updatedAt: sql`now()` },
          })
          .returning({ created: sql<boolean>`(xmax = 0)` }),
      );
      const created = written.filter((w) => w.created).length;
      console.log(`${target}: ${written.length} sheet(s) synced, ${created} new, ${written.length - created} replaced.`);
    }
  }
} finally {
  await client.end();
}
