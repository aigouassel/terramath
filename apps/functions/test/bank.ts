import type { WorkshopRepository } from "@terramath/domain/quiz";
import type { ProgressRepository, SheetWorkshopRepository } from "@terramath/domain/study";
import type { Hono } from "hono";
import { createBankApp, type BankDeps } from "../src/app.ts";
import { hmacTickets } from "../src/questions/tickets.ts";

/** The keys of the tests: `writer-key` and `verifier-key`. */
export const TEST_KEYS: BankDeps["keys"] = { writer: "writer-key", verifier: "verifier-key" };

/** An empty question workshop, for a test that is about something else. */
export const idleQuestions: BankDeps["questions"] = {
  workshop: {
    coverage: async () => [],
    notionsOf: async () => [],
    statementsOf: async () => [],
    notionLevels: async () => [],
    addPending: async () => [],
    pending: async () => [],
    referenceAnswer: async () => null,
    settle: async () => false,
    links: async () => [],
    countByStatus: async () => ({ pending: 0, verified: 0, refused: 0 }),
    refused: async () => [],
  } satisfies WorkshopRepository,
  checkUrl: async () => true,
  tickets: hmacTickets("ticket-secret"),
};

/** An empty sheet workshop, for a test that is about something else. */
export const idleSheets: BankDeps["sheets"] = {
  workshop: {
    lackingSheets: async () => [],
    takenKinds: async () => new Map(),
    addPending: async () => [],
    pending: async () => [],
    settle: async () => false,
    countByStatus: async () => ({ pending: 0, verified: 0, refused: 0 }),
    refused: async () => [],
  } satisfies SheetWorkshopRepository,
};

/** An empty bank for the progress report, for a test that is about something else. */
export const idleProgress: BankDeps["progress"] = {
  bank: { material: async () => [], exercises: async () => [] } satisfies ProgressRepository,
};

/** The function with the test keys; each workshop idle unless the test gives its own. */
export function testBank(deps: Partial<Omit<BankDeps, "keys">> = {}) {
  return createBankApp({ keys: TEST_KEYS, questions: idleQuestions, sheets: idleSheets, progress: idleProgress, ...deps });
}

/** A request to the function, with a key when one is given, and a JSON body. */
export const caller = (app: Hono) => (method: string, path: string, key?: string, body?: unknown) =>
  app.request(path, {
    method,
    headers: { ...(key && { authorization: `Bearer ${key}` }), "content-type": "application/json" },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
