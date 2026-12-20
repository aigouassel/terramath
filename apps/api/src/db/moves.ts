import { Level } from "@terramath/sdk";
import { z } from "zod";

/** One entry of a move file: a bank question by id, and the level it goes to. */
const MoveEntry = z.strictObject({ id: z.uuid(), level: Level });
export type MoveEntry = z.infer<typeof MoveEntry>;

/** A move file (db:move-questions): at least one entry, each question at most once. */
const MoveFile = z
  .array(MoveEntry)
  .min(1)
  .superRefine((entries, ctx) => {
    const seen = new Set<string>();
    entries.forEach((entry, i) => {
      if (seen.has(entry.id)) ctx.addIssue({ code: "custom", path: [i, "id"], message: `${entry.id} appears more than once` });
      seen.add(entry.id);
    });
  });

/** Reads the text of a move file: its entries, or what is wrong with it; a single mistake refuses it whole. */
export function parseMoves(text: string): { entries: MoveEntry[] } | { errors: string[] } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return { errors: [`not JSON: ${e instanceof Error ? e.message : String(e)}`] };
  }
  const parsed = MoveFile.safeParse(json);
  if (parsed.success) return { entries: parsed.data };
  return { errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "(file)"}: ${issue.message}`) };
}
