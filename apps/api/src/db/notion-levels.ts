import type { Level } from "@terramath/domain/curriculum";
import { misleveledLinks, strandedByRelevel } from "@terramath/domain/quiz";

/*
 * What db:seed-notions checks against the rule "every notion of a question is at its level"
 * (docs/question-bank.md), before writing anything. Pure: the script reads, these functions judge.
 */

/** A question of the bank as these checks name it: its id, level and the start of its statement. */
export type QuestionLine = { id: string; level: Level; statement: string };

const startOf = (statement: string) => (statement.length > 60 ? `${statement.slice(0, 60)}…` : statement);
const named = (q: QuestionLine) => `${q.id} (${q.level}) « ${startOf(q.statement)} »`;

/**
 * The links the run is about to write that break the rule, one readable line each: the question,
 * its level, the notion and the notion's level. Empty: every link may be written.
 */
export function misleveledSeedLinks(
  links: Record<string, readonly string[]>,
  questions: ReadonlyMap<string, QuestionLine>,
  notionLevels: ReadonlyMap<string, Level>,
): string[] {
  const leveled = Object.entries(links).flatMap(([questionId, slugs]) => {
    const q = questions.get(questionId);
    return q
      ? slugs.flatMap((slug) => {
          const notionLevel = notionLevels.get(slug);
          return notionLevel ? [{ question: q, slug, questionLevel: q.level, notionLevel }] : [];
        })
      : [];
  });
  return misleveledLinks(leveled).map((l) => `${named(l.question)} → "${l.slug}" (${l.notionLevel})`);
}

/** A question linked to a notion on the branch, as the run finds it before writing. */
export type StoredLink = QuestionLine & { slug: string };

/**
 * The notions whose level the run changes while questions of the branch are linked to them at
 * their old level, one line per such question. The questions whose links the run rewrites are left
 * out: their new links are judged by `misleveledSeedLinks`.
 */
export function strandedByNotionRelevel(
  stored: ReadonlyMap<string, Level>,
  files: ReadonlyMap<string, Level>,
  linked: readonly StoredLink[],
  rewritten: ReadonlySet<string>,
): string[] {
  return [...files].flatMap(([slug, to]) => {
    const from = stored.get(slug);
    if (!from || from === to) return [];
    const kept = linked.filter((l) => l.slug === slug && !rewritten.has(l.id));
    return strandedByRelevel({ from, to }, kept).map((q) => `"${slug}" ${from} → ${to}: ${named(q)}`);
  });
}
