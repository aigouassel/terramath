import type { VerdictTicket } from "@terramath/domain/quiz";
import { createHmac } from "node:crypto";
import { sameText } from "../auth.ts";

/**
 * Verdict tickets signed with HMAC-SHA256: the ticket of a question is the signature of its id,
 * its level and its wording (statement, solution, explanation). Without the secret it cannot be
 * computed, and it is worth nothing for another question, nor for the same one once moved to
 * another level or revised. A JSON array keeps the fields apart, whatever text they hold.
 */
export function hmacTickets(secret: string): VerdictTicket {
  const issue: VerdictTicket["issue"] = ({ id, level, statement, solution, explanation }) =>
    createHmac("sha256", secret)
      .update(JSON.stringify([id, level, statement, solution, explanation]))
      .digest("base64url");
  return {
    issue,
    isValid: (ticket, subject) => sameText(ticket, issue(subject)),
  };
}
