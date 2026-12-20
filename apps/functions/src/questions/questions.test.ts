import type { TicketSubject, WorkshopRepository } from "@terramath/domain/quiz";
import { describe, expect, it } from "vitest";
import { caller, idleQuestions, testBank } from "../../test/bank.ts";
import { hmacTickets } from "./tickets.ts";

const ID = "00000000-0000-4000-8000-000000000001";
const SYLOW = { slug: "sylow-theorems", title: "Théorèmes de Sylow", level: "L3" as const, domain: "groups" as const };

/** A bank with one pending question and nothing else. */
const workshop: WorkshopRepository = {
  coverage: async () => [],
  notionsOf: async () => [],
  statementsOf: async () => [],
  notionLevels: async (slugs) => (slugs.includes(SYLOW.slug) ? [{ slug: SYLOW.slug, level: SYLOW.level }] : []),
  addPending: async (questions) => questions.map((_, i) => `new-${i}`),
  pending: async () => [{ id: ID, level: "L3", domain: "groups", statement: "Statement", notions: [SYLOW] }],
  referenceAnswer: async (id) => (id === ID ? { solution: "S", explanation: "E", level: "L3", statement: "Statement" } : null),
  settle: async (id) => id === ID,
  links: async () => [],
  countByStatus: async () => ({ pending: 1, verified: 0, refused: 0 }),
  refused: async () => [],
};

const call = caller(testBank({ questions: { ...idleQuestions, workshop } }));

describe("writing", () => {
  it("gives the writer its brief", async () => {
    const res = await call("GET", "/brief", "writer-key");

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ statements: [], refusals: [] });
  });

  it("refuses a body outside the contract: no notion, no reference", async () => {
    const question = { level: "L3", domain: "groups", statement: "A", solution: "S", explanation: "E", references: [], notions: [] };

    const res = await call("POST", "/questions", "writer-key", { questions: [question] });

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("invalid_body");
  });

  it("answers question by question", async () => {
    const question = {
      level: "L3",
      domain: "groups",
      statement: "A",
      solution: "S",
      explanation: "E",
      references: [{ title: "T", url: "https://example.org/a", source: "Src", scope: "topic" }],
      notions: ["sylow-theorems"],
    };

    const res = await call("POST", "/questions", "writer-key", { questions: [question] });

    expect(await res.json()).toEqual({ results: [{ accepted: true, id: "new-0" }] });
  });
});

describe("verifying", () => {
  it("lists pending questions with their notions, without their solution", async () => {
    const res = await call("GET", "/pending", "verifier-key");

    expect(await res.json()).toEqual({
      questions: [{ id: ID, level: "L3", domain: "groups", statement: "Statement", notions: [SYLOW] }],
    });
  });

  it("gives the solution for an answer, and takes the verdict with the ticket it gave", async () => {
    const opened = await (await call("POST", `/pending/${ID}/answer`, "verifier-key", { answer: "Mine" })).json();
    expect(opened).toMatchObject({ solution: "S", explanation: "E" });

    const forged = await call("POST", `/pending/${ID}/verdict`, "verifier-key", { agrees: true, ticket: "forged" });
    expect(forged.status).toBe(403);

    const res = await call("POST", `/pending/${ID}/verdict`, "verifier-key", { agrees: true, ticket: opened.ticket });
    expect(await res.json()).toEqual({ status: "verified" });
  });

  it("takes any reason as an ordinary refusal, and shows no level with the solution", async () => {
    const opened = await (await call("POST", `/pending/${ID}/answer`, "verifier-key", { answer: "Mine" })).json();
    expect(Object.keys(opened).sort()).toEqual(["explanation", "solution", "ticket"]);

    const vague = { agrees: false, ticket: opened.ticket, reason: "BAD_LEVEL: lower" };
    const res = await call("POST", `/pending/${ID}/verdict`, "verifier-key", vague);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "refused" });
  });

  it("binds a ticket to the question's level and wording", () => {
    const tickets = hmacTickets("secret");
    const subject: TicketSubject = { id: ID, level: "L3", statement: "Statement", solution: "S", explanation: "E" };
    const ticket = tickets.issue(subject);

    expect(tickets.isValid(ticket, subject)).toBe(true);
    expect(tickets.isValid(ticket, { ...subject, level: "L1-L2" })).toBe(false);
    expect(tickets.isValid(ticket, { ...subject, statement: "Statement, reworded" })).toBe(false);
    expect(tickets.isValid(ticket, { ...subject, solution: "S2" })).toBe(false);
    expect(tickets.isValid(ticket, { ...subject, explanation: "E2" })).toBe(false);
  });

  it("requires an answer to open a solution, and a reason to refuse", async () => {
    expect((await call("POST", `/pending/${ID}/answer`, "verifier-key", { answer: "  " })).status).toBe(400);
    expect((await call("POST", `/pending/${ID}/verdict`, "verifier-key", { agrees: false, ticket: "t" })).status).toBe(400);
  });

  it("knows no question under an id that is not pending, or not an id", async () => {
    const other = "00000000-0000-4000-8000-000000000002";
    expect((await call("POST", `/pending/${other}/answer`, "verifier-key", { answer: "Mine" })).status).toBe(404);
    expect((await call("POST", "/pending/not-an-id/answer", "verifier-key", { answer: "Mine" })).status).toBe(404);
  });
});

