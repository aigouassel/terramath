import type { Level } from "../../curriculum.ts";
import type {
  BankCell,
  BriefNotion,
  CellCoverage,
  KnownStatement,
  PendingQuestion,
  QuestionStatusCounts,
  ReferenceAnswer,
  RefusedQuestion,
  SubmittedQuestion,
  Verdict,
} from "../types.ts";

/** The bank as the question workshop uses it: what it lacks, what awaits its check. */
export interface WorkshopRepository {
  /**
   * Verified and pending questions of every cell of the curriculum: a level of a domain that
   * has at least one notion, even without any question. Functional analysis has no L1-L2 cell.
   */
  coverage(): Promise<CellCoverage[]>;
  /** The notions of these cells, with how many questions (of any status) work on each. */
  notionsOf(cells: BankCell[]): Promise<(BriefNotion & { questions: number })[]>;
  /** Every statement of these cells, whatever its status. */
  statementsOf(cells: BankCell[]): Promise<KnownStatement[]>;
  /** Among these slugs, those that name no notion. */
  unknownNotions(slugs: string[]): Promise<string[]>;
  /** Adds the questions as `pending`, with their references and notions; their ids, in order. */
  addPending(questions: SubmittedQuestion[]): Promise<string[]>;
  /** The pending questions, oldest first, each with its notions (an empty list when it has none). */
  pending(): Promise<PendingQuestion[]>;
  /** The reference answer of a pending question, and its level; `null`: no such pending question. */
  referenceAnswer(questionId: string): Promise<(ReferenceAnswer & { level: Level }) | null>;
  /** Makes a pending question `verified` or `refused`, and keeps the verdict; `false`: it was not pending. */
  settle(questionId: string, verdict: Verdict): Promise<boolean>;
  /** How many questions are at each status, every status present. */
  countByStatus(): Promise<QuestionStatusCounts>;
  /** The `limit` latest refused questions, most recently written first; only those of `cells` when given. */
  refused(limit: number, cells?: BankCell[]): Promise<RefusedQuestion[]>;
}
