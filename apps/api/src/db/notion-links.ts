import type { Level } from "@terramath/domain/curriculum";
import { misleveledLinks } from "@terramath/domain/quiz";

/** A question's link to one of its notions, as read on the source branch: the notion by slug. */
export type SourceLink = { questionId: string; slug: string };

/** What the target branch already holds, as far as the copy of notion links goes. */
export type TargetState = {
  /** The questions on the target: id → level. */
  questions: ReadonlyMap<string, Level>;
  /** The ids of the questions that have at least one notion on the target. */
  linked: ReadonlySet<string>;
  /** The target's notions: slug → id and level (ids differ from one branch to the other). */
  notions: ReadonlyMap<string, { id: string; level: Level }>;
};

/** A link the copy would write that ties a question to a notion of another level. */
export type MisleveledCopy = { questionId: string; questionLevel: Level; slug: string; notionLevel: Level };

export type LinksToCopy =
  | { ok: true; links: { questionId: string; notionId: string }[] }
  | { ok: false; unknownSlugs: string[] }
  | { ok: false; misleveled: MisleveledCopy[] };

/**
 * Which notion links of the source go to the target: those of a question present on the target
 * under the same id and without any notion there yet. A question already linked on the target
 * keeps its links, whoever wrote them (the notion files or the workshop). A notion found by slug
 * only: when one is missing on the target, nothing is copied and the slugs are named. Every notion
 * of a question is at its level (docs/question-bank.md), judged on the target's levels: a link that
 * would break the rule stops the copy too, and is named.
 */
export function linksToCopy(source: readonly SourceLink[], target: TargetState): LinksToCopy {
  const wanted = source.filter((l) => target.questions.has(l.questionId) && !target.linked.has(l.questionId));
  const unknownSlugs = [...new Set(wanted.filter((l) => !target.notions.has(l.slug)).map((l) => l.slug))].sort();
  if (unknownSlugs.length > 0) return { ok: false, unknownSlugs };
  const resolved = wanted.flatMap((l) => {
    const notion = target.notions.get(l.slug);
    const questionLevel = target.questions.get(l.questionId);
    return notion && questionLevel
      ? [{ questionId: l.questionId, questionLevel, slug: l.slug, notionId: notion.id, notionLevel: notion.level }]
      : [];
  });
  const misleveled = misleveledLinks(resolved).map(({ questionId, questionLevel, slug, notionLevel }) => ({
    questionId,
    questionLevel,
    slug,
    notionLevel,
  }));
  if (misleveled.length > 0) return { ok: false, misleveled };
  return { ok: true, links: resolved.map(({ questionId, notionId }) => ({ questionId, notionId })) };
}
