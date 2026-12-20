import { z } from "zod";
import { NotionSlug } from "./notion.ts";
import { Domain, GenerationFailure, Level, QUIZ_ERRORS, QuizUsage } from "./quiz.ts";
import { STUDENT_ERRORS } from "./student.ts";

/*
 * Drawing an exercise: a signed-in user has Claude write a new one on a notion, with their own
 * key (docs/exercises.md). Claude writes then verifies in the background: the page follows the
 * draw until it is ready or failed.
 */

/** The notion the exercise works on: the one of the page, or the one the code chose in a domain's programme. */
const base = { id: z.uuid(), notion: z.object({ slug: NotionSlug, title: z.string(), domain: Domain, level: Level }) };

/** A draw as its user sees it. `usage`: what it cost, `null` when no Claude call was recorded. */
export const Draw = z.discriminatedUnion("status", [
  z.object({ ...base, status: z.literal("generating") }),
  /** The exercise is verified, in the bank, on its notion: `exerciseId` is its page. */
  z.object({ ...base, status: z.literal("ready"), exerciseId: z.uuid(), usage: QuizUsage.nullable() }),
  z.object({ ...base, status: z.literal("failed"), failure: GenerationFailure, usage: QuizUsage.nullable() }),
]);
export type Draw = z.infer<typeof Draw>;

/** Response of `GET /api/draws/latest`: the user's most recent draw, `null` if they never drew. */
export const LatestDraw = z.object({ draw: Draw.nullable() });
export type LatestDraw = z.infer<typeof LatestDraw>;

/**
 * Body of `POST /api/domains/:domain/draws`: the level of the programme the notion is chosen in,
 * one the domain covers (docs/exercises.md).
 */
export const DomainDrawInput = z.object({ level: Level });
export type DomainDrawInput = z.infer<typeof DomainDrawInput>;

/**
 * Refusals of `POST /api/notions/:slug/draws` and `POST /api/domains/:domain/draws` (an unknown
 * notion answers `notion_not_found`, an unknown domain `domain_not_found`).
 */
export const DRAW_ERRORS = {
  /** 409: no Anthropic key saved, and drawing an exercise needs one. The same code as for a quiz. */
  keyRequired: QUIZ_ERRORS.keyRequired,
  /** 409: this user already has a draw generating (one at a time). */
  inProgress: "draw_in_progress",
  /** 400, from a domain: the body names no level. The same code as for the student's level. */
  invalidLevel: STUDENT_ERRORS.invalidLevel,
  /** 409, from a domain: it has no notion at that level, a level it does not cover. */
  noNotion: "no_notion_at_level",
  /** 409: the notion has no sheet yet, or, from a domain, no notion of the programme has one. */
  noSheet: "no_sheet",
} as const;
