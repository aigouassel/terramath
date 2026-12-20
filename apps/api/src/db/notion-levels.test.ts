import { describe, expect, it } from "vitest";
import { misleveledSeedLinks, strandedByNotionRelevel, type QuestionLine } from "./notion-levels.ts";

const Q1: QuestionLine = { id: "q1", level: "L3", statement: "Un groupe d'ordre 15 est-il cyclique ?" };
const Q2: QuestionLine = { id: "q2", level: "M1", statement: "x".repeat(80) };
const questions = new Map([Q1, Q2].map((q) => [q.id, q]));
const notionLevels = new Map([
  ["sylow-theorems", "L3"],
  ["cauchy-sequence", "L1-L2"],
] as const);

describe("misleveledSeedLinks", () => {
  it("names each link to a notion of another level, with both levels", () => {
    expect(
      misleveledSeedLinks({ q1: ["sylow-theorems"], q2: ["sylow-theorems", "cauchy-sequence"] }, questions, notionLevels),
    ).toEqual([`q2 (M1) « ${"x".repeat(60)}… » → "sylow-theorems" (L3)`, `q2 (M1) « ${"x".repeat(60)}… » → "cauchy-sequence" (L1-L2)`]);
  });

  it("names nothing when every notion is at its question's level", () => {
    expect(misleveledSeedLinks({ q1: ["sylow-theorems"] }, questions, notionLevels)).toEqual([]);
  });
});

describe("strandedByNotionRelevel", () => {
  const stored = new Map([["sylow-theorems", "L3"]] as const);
  const linked = [
    { ...Q1, slug: "sylow-theorems" },
    { ...Q2, slug: "sylow-theorems" },
  ];

  it("names the questions left at the old level of a notion that moves", () => {
    expect(strandedByNotionRelevel(stored, new Map([["sylow-theorems", "M1"]]), linked, new Set())).toEqual([
      `"sylow-theorems" L3 → M1: q1 (L3) « Un groupe d'ordre 15 est-il cyclique ? »`,
    ]);
  });

  it("leaves out the questions whose links the run rewrites, and notions that keep their level", () => {
    expect(strandedByNotionRelevel(stored, new Map([["sylow-theorems", "M1"]]), linked, new Set(["q1"]))).toEqual([]);
    expect(strandedByNotionRelevel(stored, new Map([["sylow-theorems", "L3"]]), linked, new Set())).toEqual([]);
  });

  it("ignores a notion new to the branch", () => {
    expect(strandedByNotionRelevel(new Map(), new Map([["sylow-theorems", "M1"]]), linked, new Set())).toEqual([]);
  });
});
