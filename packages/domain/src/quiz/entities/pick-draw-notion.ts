import type { DrawCandidate, DrawTarget } from "../types.ts";

/**
 * Whether Claude may write an exercise on a notion: only once it has a sheet, a course or a
 * method. A notion nobody has written up yet gets no exercise either.
 */
export function canDrawOn(notion: Pick<DrawTarget, "sheets">): boolean {
  return notion.sheets > 0;
}

/**
 * The notion a draw from a domain's page works on: one of those of the programme that have the
 * fewest exercises, at random among them, so the bank fills evenly. Only notions Claude may
 * write on (`canDrawOn`) are candidates; give it those. `null`: there is none.
 */
export function pickDrawNotion(candidates: readonly DrawCandidate[], random: () => number): DrawCandidate | null {
  if (candidates.length === 0) return null;
  const fewest = Math.min(...candidates.map((c) => c.exercises));
  const least = candidates.filter((c) => c.exercises === fewest);
  return least[Math.floor(random() * least.length)] ?? null;
}
