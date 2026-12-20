import type { QuestionRevision, RevisionRepository } from "../repositories/revision-repository.ts";

/**
 * What became of a revision:
 * - `revised`: the question has its new wording and is `pending` again;
 * - `not_found`: no question has this id;
 * - `blank`: the statement, the solution or the explanation is blank, or `references` is given empty;
 * - `duplicate`: another question of the same level and domain already has this statement.
 */
export type RevisionOutcome = "revised" | "not_found" | "blank" | "duplicate";

/**
 * Rewrites a bank question: a new statement, solution and explanation, and the question goes back
 * to `pending`, so that the blind verifier judges the new wording. Its id, level, domain, notions
 * and verdict history stay; its references too, unless the revision replaces them.
 */
export async function reviseQuestion(
  bank: RevisionRepository,
  questionId: string,
  revision: QuestionRevision,
): Promise<RevisionOutcome> {
  const { statement, solution, explanation, references } = revision;
  if ([statement, solution, explanation].some((text) => text.trim() === "")) return "blank";
  // A question without any reading would be worse than one with its old readings.
  if (references?.length === 0) return "blank";
  const cell = await bank.cellOf(questionId);
  if (!cell) return "not_found";
  // The bank tells its questions apart by level, domain and statement (db:seed-bank does too).
  if (await bank.statementTaken(cell, statement, questionId)) return "duplicate";
  return (await bank.revise(questionId, revision)) ? "revised" : "not_found";
}
