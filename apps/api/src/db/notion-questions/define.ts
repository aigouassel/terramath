import type { NewQuestion } from "@terramath/db/quiz";

/**
 * A hand-written bank question that names the notions it works on, by slug. Inserted by
 * db:seed-bank like the others; db:seed-notions then finds it on each branch by level, domain
 * and statement, and links it to its notions. Unlike QUESTION_NOTIONS, no database id is
 * needed, so the question and its notions are written together, before any insert.
 * Content stays in French (user-facing); write it with String.raw.
 */
export type NotionQuestion = NewQuestion & {
  notions: [string, ...string[]];
  /**
   * Inserted `pending`, for the blind verifier to check first, rather than `verified` like the
   * questions written and checked by hand: one written by a Claude session, a reformulation.
   */
  pending?: true;
};
