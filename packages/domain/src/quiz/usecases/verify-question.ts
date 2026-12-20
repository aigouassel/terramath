import type { Level } from "../../curriculum.ts";
import type { WorkshopRepository } from "../repositories/workshop-repository.ts";
import type { ReferenceAnswer, Verdict } from "../types.ts";

/**
 * What a ticket is for: a question as the verifier saw it, at its level and in its wording.
 * Moved to another level, or revised, it needs a new one.
 */
export type TicketSubject = { id: string; level: Level; statement: string; solution: string; explanation: string };

/**
 * Proof that the verifier answered a question before seeing its solution. The application
 * signs it (an HMAC): a ticket cannot be forged, nor used for another question, nor for the same
 * question once moved to another level or revised. A revision made while a check is under way
 * thus voids its verdict, instead of settling the new wording on an answer to the old one.
 */
export type VerdictTicket = {
  issue(subject: TicketSubject): string;
  isValid(ticket: string, subject: TicketSubject): boolean;
};

export type SolutionOpening = "not_pending" | "blank_answer" | (ReferenceAnswer & { ticket: string });

/**
 * The blind check, first half: the verifier hands in its own answer, and only then receives
 * the reference answer, with the ticket its verdict will need. Its answer is not kept: what
 * matters is that the solution was not readable before it existed.
 */
export async function openSolution(
  workshop: WorkshopRepository,
  tickets: VerdictTicket,
  questionId: string,
  answer: string,
): Promise<SolutionOpening> {
  if (answer.trim() === "") return "blank_answer";
  const reference = await workshop.referenceAnswer(questionId);
  if (!reference) return "not_pending";
  return {
    solution: reference.solution,
    explanation: reference.explanation,
    ticket: tickets.issue({ id: questionId, ...reference }),
  };
}

export type Settlement = "settled" | "not_pending" | "invalid_ticket" | "reason_required";

/**
 * The blind check, second half: the verdict. It needs the ticket of this question, so nobody
 * judges a question without having answered it; a refusal says why, for whoever tunes the writer.
 * Whatever it says, a reason has no effect of its own: a refused question stays refused.
 */
export async function settleQuestion(
  workshop: WorkshopRepository,
  tickets: VerdictTicket,
  questionId: string,
  ticket: string,
  verdict: Verdict,
): Promise<Settlement> {
  const pending = await workshop.referenceAnswer(questionId);
  if (!pending) return "not_pending";
  if (!tickets.isValid(ticket, { id: questionId, ...pending })) return "invalid_ticket";
  if (!verdict.agrees && verdict.reason.trim() === "") return "reason_required";
  return (await workshop.settle(questionId, verdict)) ? "settled" : "not_pending";
}
