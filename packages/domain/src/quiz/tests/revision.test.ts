import { describe, expect, it } from "vitest";
import type { Domain, Level } from "../../curriculum.ts";
import type { RevisionRepository } from "../repositories/revision-repository.ts";
import type { QuestionStatus, Reference } from "../types.ts";
import { moveQuestion } from "../usecases/move-question.ts";
import { reviseQuestion } from "../usecases/revise-question.ts";

type Stored = {
  id: string;
  level: Level;
  domain: Domain;
  statement: string;
  solution: string;
  explanation: string;
  status: QuestionStatus;
  references: Reference[];
  notions: string[];
};

const LEMMA: Reference = { title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" };
const SYLOW: Reference = {
  title: "Théorèmes de Sylow",
  url: "https://fr.wikipedia.org/wiki/Th%C3%A9or%C3%A8mes_de_Sylow",
  source: "Wikipédia",
  scope: "topic",
};

/** The level of each notion the fake bank links to. */
const NOTION_LEVELS: Record<string, Level> = { "sylow-theorems": "L3", "cauchy-sequence": "L1-L2", "simple-groups": "M1" };

/** The bank in memory: two refused questions of the same cell, and a verified one elsewhere. */
function fakeBank() {
  const stored: Stored[] = [
    {
      id: "q1",
      level: "L3",
      domain: "groups",
      statement: "Combien de 5-Sylow a un groupe d'ordre 15 ?",
      solution: "1",
      explanation: "Par Sylow.",
      status: "refused",
      references: [SYLOW],
      notions: ["sylow-theorems"],
    },
    {
      id: "q2",
      level: "L3",
      domain: "groups",
      statement: "Un groupe d'ordre 35 est-il cyclique ?",
      solution: "Oui",
      explanation: "Par Sylow.",
      status: "refused",
      references: [SYLOW],
      notions: ["sylow-theorems"],
    },
    {
      id: "q3",
      level: "L1-L2",
      domain: "series",
      statement: "La série harmonique converge-t-elle ?",
      solution: "Non",
      explanation: "Par comparaison.",
      status: "verified",
      references: [LEMMA],
      notions: ["cauchy-sequence"],
    },
  ];
  const bank: RevisionRepository = {
    async cellOf(id) {
      const q = stored.find((s) => s.id === id);
      return q ? { level: q.level, domain: q.domain } : null;
    },
    async statementTaken(cell, statement, exceptId) {
      return stored.some((s) => s.id !== exceptId && s.level === cell.level && s.domain === cell.domain && s.statement === statement);
    },
    async revise(id, { statement, solution, explanation, references }) {
      const q = stored.find((s) => s.id === id);
      if (!q) return false;
      Object.assign(q, { statement, solution, explanation, status: "pending" }, references ? { references } : {});
      return true;
    },
    async statementOf(id) {
      return stored.find((s) => s.id === id)?.statement ?? null;
    },
    async notionLevelsOf(id) {
      return (stored.find((s) => s.id === id)?.notions ?? []).map((slug) => NOTION_LEVELS[slug] ?? "L1-L2");
    },
    async move(id, level) {
      const q = stored.find((s) => s.id === id);
      if (!q) return false;
      Object.assign(q, { level, status: "pending" });
      return true;
    },
  };
  return { bank, stored };
}

const REVISION = {
  statement: "Montrer qu'un groupe d'ordre 15 est cyclique.",
  solution: "Il est isomorphe à Z/15Z.",
  explanation: "Ses 3-Sylow et 5-Sylow sont uniques, donc distingués.",
};

describe("revising a bank question", () => {
  it("replaces its wording and puts it back to pending, keeping its cell, notions and references", async () => {
    const { bank, stored } = fakeBank();
    expect(await reviseQuestion(bank, "q1", REVISION)).toBe("revised");
    expect(stored[0]).toEqual({
      id: "q1",
      level: "L3",
      domain: "groups",
      ...REVISION,
      status: "pending",
      references: [SYLOW],
      notions: ["sylow-theorems"],
    });
  });

  it("puts a verified question back to pending too: the new wording has not been checked", async () => {
    const { bank, stored } = fakeBank();
    expect(await reviseQuestion(bank, "q3", { ...REVISION, statement: "La série harmonique diverge-t-elle ?" })).toBe("revised");
    expect(stored[2]!.status).toBe("pending");
  });

  it("replaces every reference when the revision gives some", async () => {
    const { bank, stored } = fakeBank();
    expect(await reviseQuestion(bank, "q1", { ...REVISION, references: [LEMMA] })).toBe("revised");
    expect(stored[0]!.references).toEqual([LEMMA]);
  });

  it("refuses a blank statement, solution or explanation, or an empty list of references, and changes nothing", async () => {
    const { bank, stored } = fakeBank();
    const before = structuredClone(stored);
    for (const revision of [
      { ...REVISION, statement: "  " },
      { ...REVISION, solution: "" },
      { ...REVISION, explanation: "\n" },
      { ...REVISION, references: [] },
    ]) {
      expect(await reviseQuestion(bank, "q1", revision)).toBe("blank");
    }
    expect(stored).toEqual(before);
  });

  it("says when no question has this id", async () => {
    const { bank } = fakeBank();
    expect(await reviseQuestion(bank, "nope", REVISION)).toBe("not_found");
  });

  it("refuses the statement of another question of the same cell, but not of another cell, nor its own", async () => {
    const { bank, stored } = fakeBank();
    expect(await reviseQuestion(bank, "q1", { ...REVISION, statement: stored[1]!.statement })).toBe("duplicate");
    expect(stored[0]!.status).toBe("refused");
    expect(await reviseQuestion(bank, "q1", { ...REVISION, statement: stored[2]!.statement })).toBe("revised");
    expect(await reviseQuestion(bank, "q2", { ...REVISION, statement: stored[1]!.statement })).toBe("revised");
  });
});

describe("moveQuestion", () => {
  it("puts a question at the level of its notions and makes it pending, keeping its wording and notions", async () => {
    const { bank, stored } = fakeBank();
    stored[0]!.level = "M1";
    stored[0]!.status = "verified";

    expect(await moveQuestion(bank, "q1", "L3")).toBe("moved");
    expect(stored[0]).toMatchObject({
      level: "L3",
      status: "pending",
      statement: "Combien de 5-Sylow a un groupe d'ordre 15 ?",
      notions: ["sylow-theorems"],
    });
  });

  it("refuses a level that is not the level of every notion of the question", async () => {
    const { bank, stored } = fakeBank();
    stored[0]!.notions = ["sylow-theorems", "simple-groups"];

    expect(await moveQuestion(bank, "q1", "M1")).toBe("notion_level_mismatch");
    expect(stored[0]).toMatchObject({ level: "L3", status: "refused" });
  });

  it("names a missing question, a move onto its own level, and a statement the target cell already has", async () => {
    const { bank, stored } = fakeBank();
    stored.push({ ...stored[1]!, id: "q4", level: "M1", notions: [] });
    stored[1]!.notions = [];

    expect(await moveQuestion(bank, "nope", "L3")).toBe("not_found");
    expect(await moveQuestion(bank, "q1", "L3")).toBe("same_level");
    expect(await moveQuestion(bank, "q2", "M1")).toBe("duplicate");
  });
});
