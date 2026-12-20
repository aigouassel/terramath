import type { BankCell, Reference } from "../types.ts";

/**
 * A new wording for a bank question: its statement, solution and explanation. Its references are
 * kept, unless `references` replaces them all.
 */
export type QuestionRevision = {
  statement: string;
  solution: string;
  explanation: string;
  references?: Reference[] | undefined;
};

/** The bank as a revision rewrites it: a question keeps its id, cell, notions and verdicts. */
export interface RevisionRepository {
  /** The level and domain of a question, whatever its status; `null`: no such question. */
  cellOf(questionId: string): Promise<BankCell | null>;
  /** Whether a question of this cell other than `exceptId` already has this exact statement. */
  statementTaken(cell: BankCell, statement: string, exceptId: string): Promise<boolean>;
  /**
   * Replaces the wording of a question and makes it `pending`, in one transaction: its references
   * too when the revision gives some. `false`: no such question.
   */
  revise(questionId: string, revision: QuestionRevision): Promise<boolean>;
}
