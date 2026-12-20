import type { UsageMeter } from "../../account/entities/usage-meter.ts";
import type { UsageRepository } from "../../account/repositories/usage-repository.ts";
import type { DrawRepository } from "../repositories/draw-repository.ts";
import type { Domain, Level } from "../../curriculum.ts";
import { mayLinkNotion, NotionLevelMismatch } from "../entities/notion-level.ts";
import { canDrawOn, pickDrawNotion } from "../entities/pick-draw-notion.ts";
import type {
  ClassifyFailure,
  DrawJob,
  DrawNotion,
  DrawnQuestion,
  DrawRefusal,
  DrawView,
  QuestionWriter,
  Slot,
  WritingOutcome,
} from "../types.ts";
import { writeVerified } from "./generate-questions.ts";
import { AVOID_PER_SLOT } from "./run-generation.ts";

/*
 * Drawing an exercise: a student has Claude write a new one on a notion, in the notion's domain
 * and at its level. One draw at a time per user. The exercise joins the bank only once the blind
 * check agrees with it, like any generated question: it then serves everyone.
 */

/**
 * Opens a draw on a notion: the job to run in the background, or why it can't start. A notion
 * without a sheet gets none (`canDrawOn`).
 */
export async function startDraw(draws: DrawRepository, userId: string, notionSlug: string): Promise<DrawJob | DrawRefusal> {
  const target = await draws.notion(notionSlug);
  if (!target) return "unknown_notion";
  if (!canDrawOn(target)) return "no_sheet";
  const { sheets: _, ...notion } = target;
  const drawId = await draws.open(userId, notion.id);
  return drawId ? { drawId, userId, notion } : "draw_in_progress";
}

/**
 * Opens a draw from a domain's page, at the level the page shows: the code chooses the notion in
 * the programme of that level (`pickDrawNotion`), among its notions that have a sheet, and the
 * draw is then the one of that notion. A level the domain does not cover has no programme:
 * nothing is drawn (`no_notion`); nor when none of its notions has a sheet yet (`no_sheet`).
 */
export async function startDomainDraw(
  draws: DrawRepository,
  userId: string,
  programme: { domain: Domain; level: Level },
  random: () => number = Math.random,
): Promise<DrawJob | DrawRefusal> {
  const programmeNotions = await draws.candidates(programme.domain, programme.level);
  if (programmeNotions.length === 0) return "no_notion";
  const picked = pickDrawNotion(programmeNotions.filter(canDrawOn), random);
  if (!picked) return "no_sheet";
  const { exercises: _, sheets: __, ...notion } = picked;
  const drawId = await draws.open(userId, notion.id);
  return drawId ? { drawId, userId, notion } : "draw_in_progress";
}

/** The user's most recent draw: the one their page follows. */
export function latestDraw(draws: DrawRepository, userId: string): Promise<DrawView | null> {
  return draws.latest(userId);
}

/**
 * Writes and verifies the exercise of a draw. Never throws: a failure is stored on the draw.
 * Its cost is recorded whatever the outcome, and before the draw leaves `generating`, so the
 * page never shows a finished draw without its cost.
 *
 * When no draft passes the check, the last one is not lost: it enters the bank `pending`, on its
 * notion, where nobody is served it until the workshop's verifier agrees. Any other failure
 * (the key, the credit, the network) leaves nothing behind.
 */
export async function runDraw(
  deps: { writer: QuestionWriter; draws: DrawRepository; usage: UsageRepository; meter: UsageMeter; classify: ClassifyFailure },
  job: DrawJob,
): Promise<void> {
  const { draws } = deps;
  const { drawId, userId, notion } = job;
  const slot: Slot = { domain: notion.domain, level: notion.level, notion: notion.title };
  let outcome: WritingOutcome | undefined;
  let failure: { reason: unknown } | undefined;
  try {
    const avoid = await draws.statementsToAvoid(notion, AVOID_PER_SLOT);
    // Never aborted today; kept so a step can still be cancelled (a timeout, a shutdown).
    outcome = await writeVerified(deps.writer, slot, avoid, new AbortController().signal);
  } catch (e) {
    failure = { reason: e };
  }

  await deps.usage.record({ userId, drawId, purpose: "generation" }, deps.meter.totals);

  if (outcome && "verified" in outcome) {
    try {
      return await draws.complete(drawId, drawnOn(notion, outcome.verified));
    } catch (e) {
      failure = { reason: e };
    }
  }

  if (outcome && "unverified" in outcome) {
    try {
      return await draws.fail(drawId, "unverified", drawnOn(notion, { ...slot, ...outcome.unverified }));
    } catch (e) {
      // The draft is lost, not the draw: it must still leave `generating`.
      console.error(`[draw] ${drawId}: unverified draft not kept in the bank:`, e);
      return draws.fail(drawId, "unverified");
    }
  }

  const reason = deps.classify(failure?.reason);
  if (reason === "internal") console.error(`[draw] ${drawId} failed:`, failure?.reason);
  await draws.fail(drawId, reason);
}

/**
 * The question of a draw, ready to be stored on its notion: only at the notion's level, like any
 * question linked to a notion (`mayLinkNotion`). Throws `NotionLevelMismatch` otherwise.
 */
export function drawnOn(notion: DrawNotion, question: DrawnQuestion["question"]): DrawnQuestion {
  if (!mayLinkNotion(question.level, notion.level)) throw new NotionLevelMismatch(question.level, notion);
  return { notionId: notion.id, question };
}
