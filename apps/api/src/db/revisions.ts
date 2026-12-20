import { Reference } from "@terramath/sdk";
import { z } from "zod";

/** One entry of a revision file: a bank question by id, and its new wording. */
const RevisionEntry = z.strictObject({
  id: z.uuid(),
  statement: z.string(),
  solution: z.string(),
  explanation: z.string(),
  /** Replaces every reference of the question when given; without it, they are kept. */
  references: z.array(Reference).min(1).max(4).optional(),
});
export type RevisionEntry = z.infer<typeof RevisionEntry>;

/** A revision file (db:revise-questions): at least one entry, each question at most once. */
const RevisionFile = z
  .array(RevisionEntry)
  .min(1)
  .superRefine((entries, ctx) => {
    const seen = new Set<string>();
    entries.forEach((entry, i) => {
      if (seen.has(entry.id)) ctx.addIssue({ code: "custom", path: [i, "id"], message: `${entry.id} appears more than once` });
      seen.add(entry.id);
    });
  });

/**
 * Reads the text of a revision file: its entries, or what is wrong with it. A file with a single
 * mistake is refused whole, so that nothing is written from a file nobody meant.
 */
export function parseRevisions(text: string): { entries: RevisionEntry[] } | { errors: string[] } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return { errors: [`not JSON: ${e instanceof Error ? e.message : String(e)}`] };
  }
  const parsed = RevisionFile.safeParse(json);
  if (parsed.success) return { entries: parsed.data };
  return { errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "(file)"}: ${issue.message}`) };
}
