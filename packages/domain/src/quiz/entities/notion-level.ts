import type { Level } from "../../curriculum.ts";

/*
 * Every notion linked to a bank question is at the question's level (docs/question-bank.md). An
 * older tool the question uses is a prerequisite of its notion in the graph, never a notion of the
 * question: linked, it would repeat what the graph already says, and an M1 exercise would show
 * in the exercises of an L1-L2 notion. A question without any notion (a quiz's) is not concerned.
 */

/** Whether a bank question of `questionLevel` may be linked to a notion of `notionLevel`. */
export function mayLinkNotion(questionLevel: Level, notionLevel: Level): boolean {
  return questionLevel === notionLevel;
}

/** A link between a question and a notion, with both levels: what the rule judges. */
export type LeveledLink = { questionLevel: Level; notionLevel: Level };

/** Among these links, those that break the rule, in their order. Empty: every link may be stored. */
export function misleveledLinks<L extends LeveledLink>(links: readonly L[]): L[] {
  return links.filter((l) => !mayLinkNotion(l.questionLevel, l.notionLevel));
}

/**
 * A notion whose level changes, and the questions linked to it: those that kept the rule at its
 * old level and would break it at the new one. A question already at another level is not this
 * change's doing. Empty when the level stays.
 */
export function strandedByRelevel<Q extends { level: Level }>(change: { from: Level; to: Level }, linked: readonly Q[]): Q[] {
  return linked.filter((q) => mayLinkNotion(q.level, change.from) && !mayLinkNotion(q.level, change.to));
}

/** Thrown when code is about to store a question on a notion of another level. */
export class NotionLevelMismatch extends Error {
  constructor(questionLevel: Level, notion: { slug: string; level: Level }) {
    super(`A question of level ${questionLevel} cannot work on "${notion.slug}" (${notion.level})`);
    this.name = "NotionLevelMismatch";
  }
}
