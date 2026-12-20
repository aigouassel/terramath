import type { WorkshopRepository } from '../repositories/workshop-repository.ts';
import type { BankCell, Brief, CellCoverage } from '../types.ts';

/** How many cells a brief details: enough to choose from, few enough to read every statement. */
export const BRIEF_CELLS = 10;
/** How many refusals a brief gives: the latest lessons of its cells, not their whole history. */
export const BRIEF_REFUSALS = 10;

/** The cells of the curriculum, thinnest first; ties are drawn at random. */
export function thinnestCells(
  coverage: CellCoverage[],
  random: () => number = Math.random
): CellCoverage[] {
  return coverage
    .map((cell) => ({ cell, tiebreak: random() }))
    .sort(
      (a, b) =>
        a.cell.verified + a.cell.pending - (b.cell.verified + b.cell.pending) ||
        a.tiebreak - b.tiebreak
    )
    .map(({ cell }) => cell);
}

/**
 * What the writing task reads before writing: the coverage of the bank, and for
 * the thinnest cells their notions, every statement already there, and the latest refusals with
 * their reason. The writer judges from those statements that it is not writing the same question
 * again in other words; a refused question is never rewritten, so its reason is a lesson for its cell.
 */
export async function writeBrief(
  workshop: WorkshopRepository,
  random: () => number = Math.random
): Promise<Brief> {
  const coverage = await workshop.coverage();
  const thinnest: BankCell[] = thinnestCells(coverage, random)
    .slice(0, BRIEF_CELLS)
    .map(({ level, domain }) => ({ level, domain }));
  const [notions, statements, refused] = await Promise.all([
    workshop.notionsOf(thinnest),
    workshop.statementsOf(thinnest),
    workshop.refused(BRIEF_REFUSALS, thinnest),
  ]);
  return {
    coverage,
    thinnest,
    // Notions nobody has written about come first.
    notions: [...notions].sort(
      (a, b) => a.questions - b.questions || a.slug.localeCompare(b.slug)
    ),
    statements,
    refusals: refused.map(({ level, domain, statement, notions, reason }) => ({
      level,
      domain,
      statement,
      notions,
      reason,
    })),
  };
}
