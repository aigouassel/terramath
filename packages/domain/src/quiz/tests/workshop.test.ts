import { describe, expect, it } from "vitest";
import type { Domain, Level } from "../../curriculum.ts";
import type { WorkshopRepository } from "../repositories/workshop-repository.ts";
import type { SubmittedQuestion, Verdict } from "../types.ts";
import { submitQuestions } from "../usecases/submit-questions.ts";
import { openSolution, settleQuestion, type VerdictTicket } from "../usecases/verify-question.ts";
import { BRIEF_REFUSALS, thinnestCells, writeBrief } from "../usecases/write-brief.ts";

type Stored = SubmittedQuestion & {
  id: string;
  status: "pending" | "verified" | "refused";
  reason?: string;
};

/** The workshop's bank in memory: a few notions, and whatever the test puts in it. */
function fakeWorkshop(stored: Stored[] = []) {
  const notions = [
    { slug: "cauchy-sequence", title: "Suite de Cauchy", level: "L1-L2" as Level, domain: "series" as Domain },
    { slug: "sylow-theorems", title: "Théorèmes de Sylow", level: "L3" as Level, domain: "groups" as Domain },
  ];
  const inCells = (cells: { level: Level; domain: Domain }[]) => (x: { level: Level; domain: Domain }) =>
    cells.some((c) => c.level === x.level && c.domain === x.domain);
  const workshop: WorkshopRepository = {
    async coverage() {
      // The curriculum of this fake: the cells of its two notions.
      return notions.map(({ level, domain }) => {
        const here = stored.filter((q) => q.level === level && q.domain === domain);
        return {
          level,
          domain,
          verified: here.filter((q) => q.status === "verified").length,
          pending: here.filter((q) => q.status === "pending").length,
        };
      });
    },
    async notionsOf(cells) {
      return notions
        .filter(inCells(cells))
        .map((n) => ({ ...n, questions: stored.filter((q) => q.notions.includes(n.slug)).length }));
    },
    async statementsOf(cells) {
      return stored.filter(inCells(cells)).map(({ level, domain, statement }) => ({ level, domain, statement }));
    },
    async notionLevels(slugs) {
      return notions.filter((n) => slugs.includes(n.slug)).map(({ slug, level }) => ({ slug, level }));
    },
    async addPending(questions) {
      return questions.map((q) => {
        const id = `q${stored.length + 1}`;
        stored.push({ ...q, id, status: "pending" });
        return id;
      });
    },
    async pending() {
      return stored
        .filter((q) => q.status === "pending")
        .map(({ id, level, domain, statement, notions: slugs }) => ({
          id,
          level,
          domain,
          statement,
          notions: notions.filter((n) => slugs.includes(n.slug)),
        }));
    },
    async referenceAnswer(id) {
      const q = stored.find((s) => s.id === id && s.status === "pending");
      return q ? { solution: q.solution, explanation: q.explanation, level: q.level, statement: q.statement } : null;
    },
    async settle(id, verdict: Verdict) {
      const q = stored.find((s) => s.id === id && s.status === "pending");
      if (!q) return false;
      q.status = verdict.agrees ? "verified" : "refused";
      if (!verdict.agrees) q.reason = verdict.reason;
      return true;
    },
    async links() {
      return stored.flatMap((q) =>
        notions
          .filter((n) => q.notions.includes(n.slug))
          .map((n) => ({ questionId: q.id, domain: q.domain, status: q.status, questionLevel: q.level, slug: n.slug, notionLevel: n.level })),
      );
    },
    async countByStatus() {
      const counts = { pending: 0, verified: 0, refused: 0 };
      for (const q of stored) counts[q.status]++;
      return counts;
    },
    async refused(limit, cells) {
      // The fake has no dates: the order of storage stands for time, latest last.
      return stored
        .filter((q) => q.status === "refused" && (!cells || inCells(cells)(q)))
        .reverse()
        .slice(0, limit)
        .map(({ id, level, domain, statement, notions, reason }) => ({
          id,
          level,
          domain,
          statement,
          notions,
          reason: reason ?? null,
          writtenAt: new Date(0),
        }));
    },
  };
  return { workshop, stored };
}

const question = (statement: string, over: Partial<SubmittedQuestion> = {}): SubmittedQuestion => ({
  level: "L3",
  domain: "groups",
  statement,
  solution: "S",
  explanation: "E",
  references: [{ title: "T", url: `https://example.org/${encodeURIComponent(statement)}`, source: "Src", scope: "topic" }],
  notions: ["sylow-theorems"],
  ...over,
});

const everyUrlLoads = async () => true;
const tickets: VerdictTicket = {
  issue: ({ id, level, statement }) => `ticket:${id}:${level}:${statement}`,
  isValid: (ticket, { id, level, statement }) => ticket === `ticket:${id}:${level}:${statement}`,
};

describe("submitQuestions", () => {
  it("accepts a sound question as pending, with its id", async () => {
    const { workshop, stored } = fakeWorkshop();

    const results = await submitQuestions(workshop, everyUrlLoads, [question("A")]);

    expect(results).toEqual([{ accepted: true, id: "q1" }]);
    expect(stored.map((q) => q.status)).toEqual(["pending"]);
  });

  it("refuses a statement already in the bank, whatever its status, and a repeat inside the batch", async () => {
    const { workshop } = fakeWorkshop([{ ...question("Known"), id: "q1", status: "refused" }]);

    const results = await submitQuestions(workshop, everyUrlLoads, [question("Known"), question("New"), question(" New ")]);

    expect(results).toEqual([
      { accepted: false, reason: "duplicate" },
      { accepted: true, id: "q2" },
      { accepted: false, reason: "duplicate" },
    ]);
  });

  it("judges each question on its own: an unknown notion or a dead link does not lose the others", async () => {
    const { workshop, stored } = fakeWorkshop();
    const loads = async (url: string) => !url.includes("Dead");

    const results = await submitQuestions(workshop, loads, [
      question("Lost", { notions: ["sylow-theorems", "no-such-notion"] }),
      question("Dead"),
      question("Fine"),
    ]);

    expect(results).toEqual([
      { accepted: false, reason: "unknown_notion", detail: "no-such-notion" },
      { accepted: false, reason: "broken_reference", detail: "https://example.org/Dead" },
      { accepted: true, id: "q1" },
    ]);
    expect(stored.map((q) => q.statement)).toEqual(["Fine"]);
  });

  it("refuses a question that names a notion of another level, and keeps the rest of the batch", async () => {
    const { workshop, stored } = fakeWorkshop();

    const results = await submitQuestions(workshop, everyUrlLoads, [
      // An L3 question on an L1-L2 notion: the older tool is a prerequisite in the graph, not a notion of the question.
      question("Lower notion", { notions: ["sylow-theorems", "cauchy-sequence"] }),
      question("Same level"),
    ]);

    expect(results).toEqual([
      { accepted: false, reason: "notion_level_mismatch", detail: "cauchy-sequence" },
      { accepted: true, id: "q1" },
    ]);
    expect(stored.map((q) => q.statement)).toEqual(["Same level"]);
  });
});

describe("the blind check", () => {
  it("shows the solution only in exchange for an answer, then settles with the ticket", async () => {
    const { workshop, stored } = fakeWorkshop([{ ...question("A"), id: "q1", status: "pending" }]);

    expect(await openSolution(workshop, tickets, "q1", "   ")).toBe("blank_answer");
    const opened = await openSolution(workshop, tickets, "q1", "My own answer");
    expect(opened).toEqual({ solution: "S", explanation: "E", ticket: "ticket:q1:L3:A" });

    expect(await settleQuestion(workshop, tickets, "q1", "ticket:q1:L3:A", { agrees: true })).toBe("settled");
    expect(stored[0]!.status).toBe("verified");
  });

  it("refuses a verdict without the ticket of that question", async () => {
    const { workshop, stored } = fakeWorkshop([{ ...question("A"), id: "q1", status: "pending" }]);

    expect(await settleQuestion(workshop, tickets, "q1", "ticket:q2:L3", { agrees: true })).toBe("invalid_ticket");
    expect(stored[0]!.status).toBe("pending");
  });

  it("refuses a verdict on a question revised since its answer: the new wording is judged afresh", async () => {
    const { workshop, stored } = fakeWorkshop([{ ...question("A"), id: "q1", status: "pending" }]);
    const opened = await openSolution(workshop, tickets, "q1", "My own answer");
    if (typeof opened === "string") throw new Error(`no solution opened: ${opened}`);

    stored[0]!.statement = "A, reworded";

    expect(await settleQuestion(workshop, tickets, "q1", opened.ticket, { agrees: true })).toBe("invalid_ticket");
    expect(stored[0]!.status).toBe("pending");
  });

  it("keeps the reason of a refusal, and requires one", async () => {
    const { workshop, stored } = fakeWorkshop([{ ...question("A"), id: "q1", status: "pending" }]);

    expect(await settleQuestion(workshop, tickets, "q1", "ticket:q1:L3:A", { agrees: false, reason: " " })).toBe("reason_required");
    expect(await settleQuestion(workshop, tickets, "q1", "ticket:q1:L3:A", { agrees: false, reason: "The answer is 3, not 2" })).toBe("settled");
    expect(stored[0]).toMatchObject({ status: "refused", reason: "The answer is 3, not 2" });
  });

  it("keeps any reason as an ordinary refusal: none moves the question elsewhere", async () => {
    const { workshop, stored } = fakeWorkshop([{ ...question("A"), id: "q1", status: "pending" }]);

    expect(await settleQuestion(workshop, tickets, "q1", "ticket:q1:L3:A", { agrees: false, reason: "BAD_LEVEL: L1-L2" })).toBe("settled");
    expect(stored[0]).toMatchObject({ level: "L3", status: "refused", reason: "BAD_LEVEL: L1-L2" });
  });

  it("settles a question once: a verified or refused question is no longer pending", async () => {
    const { workshop } = fakeWorkshop([{ ...question("A"), id: "q1", status: "verified" }]);

    expect(await openSolution(workshop, tickets, "q1", "Answer")).toBe("not_pending");
    expect(await settleQuestion(workshop, tickets, "q1", "ticket:q1:L3:A", { agrees: true })).toBe("not_pending");
  });
});

describe("writeBrief", () => {
  it("ranks the cells of the curriculum, the thinnest first", () => {
    const cells = thinnestCells(
      [
        { level: "L3", domain: "groups", verified: 4, pending: 1 },
        { level: "L1-L2", domain: "series", verified: 0, pending: 2 },
        { level: "M1", domain: "topology", verified: 0, pending: 0 },
      ],
      () => 0,
    );

    expect(cells.map((c) => c.domain)).toEqual(["topology", "series", "groups"]);
  });

  it("details the thinnest cells: their notions, unwritten ones first, and every statement there", async () => {
    const { workshop } = fakeWorkshop([{ ...question("Known"), id: "q1", status: "pending" }]);

    const brief = await writeBrief(workshop, () => 0);

    // The empty cell first, then the one that holds a question.
    expect(brief.thinnest).toEqual([
      { level: "L1-L2", domain: "series" },
      { level: "L3", domain: "groups" },
    ]);
    expect(brief.notions.map((n) => [n.slug, n.questions])).toEqual([
      ["cauchy-sequence", 0],
      ["sylow-theorems", 1],
    ]);
    expect(brief.statements).toEqual([{ level: "L3", domain: "groups", statement: "Known" }]);
    expect(brief.refusals).toEqual([]);
  });

  it("gives the latest refusals of the thinnest cells with their reason, the latest first", async () => {
    const refused = (statement: string, reason: string): Stored => ({
      ...question(statement, { notions: ["sylow-theorems"] }),
      id: statement,
      status: "refused",
      reason,
    });
    const { workshop } = fakeWorkshop([
      refused("Older", "Too elementary for L3"),
      { ...question("Kept"), id: "q2", status: "verified" },
      ...Array.from({ length: BRIEF_REFUSALS }, (_, i) => refused(`Later ${i}`, `Reason ${i}`)),
    ]);

    const brief = await writeBrief(workshop, () => 0);

    expect(brief.refusals).toHaveLength(BRIEF_REFUSALS);
    expect(brief.refusals[0]).toEqual({
      level: "L3",
      domain: "groups",
      statement: `Later ${BRIEF_REFUSALS - 1}`,
      notions: ["sylow-theorems"],
      reason: `Reason ${BRIEF_REFUSALS - 1}`,
    });
    // Beyond the limit, the oldest refusal is left out; a verified question is never one.
    expect(brief.refusals.map((r) => r.statement)).not.toContain("Older");
    expect(brief.refusals.map((r) => r.statement)).not.toContain("Kept");
  });
});
