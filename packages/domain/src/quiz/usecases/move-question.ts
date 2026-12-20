import type { Level } from "../../curriculum.ts";
import { mayLinkNotion } from "../entities/notion-level.ts";
import type { RevisionRepository } from "../repositories/revision-repository.ts";

/**
 * What became of a move:
 * - `moved`: the question is at its new level and `pending` again;
 * - `not_found`: no question has this id;
 * - `same_level`: the question is already at this level;
 * - `notion_level_mismatch`: one of its notions is of another level (docs/question-bank.md);
 * - `duplicate`: a question of the target level and the same domain already has this statement.
 */
export type MoveOutcome = "moved" | "not_found" | "same_level" | "notion_level_mismatch" | "duplicate";

/**
 * Puts a bank question at another level, keeping its wording, notions and verdict history. Every
 * notion of a question is at its level: a move is only allowed onto the level of its notions, so a
 * level and its notions always change together. The question goes back to `pending`: the blind
 * verifier judges it at its new level.
 */
export async function moveQuestion(bank: RevisionRepository, questionId: string, level: Level): Promise<MoveOutcome> {
  const cell = await bank.cellOf(questionId);
  if (!cell) return "not_found";
  if (cell.level === level) return "same_level";
  const notionLevels = await bank.notionLevelsOf(questionId);
  if (notionLevels.some((notionLevel) => !mayLinkNotion(level, notionLevel))) return "notion_level_mismatch";
  const statement = await bank.statementOf(questionId);
  // The bank tells its questions apart by level, domain and statement (db:seed-bank does too).
  if (statement !== null && (await bank.statementTaken({ level, domain: cell.domain }, statement, questionId))) return "duplicate";
  return (await bank.move(questionId, level)) ? "moved" : "not_found";
}
