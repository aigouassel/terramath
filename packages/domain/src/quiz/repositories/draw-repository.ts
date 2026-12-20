import type { Domain, Level } from "../../curriculum.ts";
import type { DrawCandidate, DrawNotion, DrawTarget, DrawView, DrawnQuestion, GenerationFailure } from "../types.ts";

/** The draws of exercises. Each method is one atomic operation. */
export interface DrawRepository {
  /** The notion a draw is asked on, with its number of verified sheets; `null`: no notion has this slug. */
  notion(slug: string): Promise<DrawTarget | null>;
  /** The notions of a domain at a level, each with its number of exercises and of verified sheets. */
  candidates(domain: Domain, level: Level): Promise<DrawCandidate[]>;
  /** Opens a draw on the notion, `generating`; its id, or `null`: this user already has one generating. */
  open(userId: string, notionId: string): Promise<string | null>;
  /**
   * Statements the writer must not write again: those of the notion first, then those of its
   * domain and level, newest first, at most `limit`. Refused questions are left out.
   */
  statementsToAvoid(notion: DrawNotion, limit: number): Promise<string[]>;
  /**
   * Adds the verified exercise to the bank, on its notion, and marks the draw ready: all or
   * nothing. A draw that is no longer generating (interrupted since) stays as it is; its
   * exercise, verified and paid for, joins the bank all the same.
   */
  complete(drawId: string, drawn: DrawnQuestion): Promise<void>;
  /**
   * Marks a draw still generating as failed, with its reason. `kept`: its last draft, which no
   * check agreed with, enters the bank `pending` on its notion; the workshop's verifier settles it.
   */
  fail(drawId: string, reason: GenerationFailure, kept?: DrawnQuestion): Promise<void>;
  /** The user's most recent draw, with what it cost; `null`: they never drew. */
  latest(userId: string): Promise<DrawView | null>;
  /** At startup: draws still generating belong to a process that is gone. How many. */
  markInterrupted(): Promise<number>;
}
