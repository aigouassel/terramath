import { describe, expect, it } from "vitest";
import { mayLinkNotion, misleveledLinks, strandedByRelevel } from "../entities/notion-level.ts";

/* Every notion linked to a bank question is at the question's level. */

describe("mayLinkNotion", () => {
  it("links a question only to notions of its own level", () => {
    expect(mayLinkNotion("L3", "L3")).toBe(true);
    // A lower notion is a prerequisite in the graph; a higher one is not the question's subject either.
    expect(mayLinkNotion("M1", "L1-L2")).toBe(false);
    expect(mayLinkNotion("L1-L2", "L3")).toBe(false);
  });
});

describe("misleveledLinks", () => {
  it("keeps the links that break the rule, in order, with whatever they carry", () => {
    const links = [
      { questionId: "q1", slug: "sylow-theorems", questionLevel: "L3", notionLevel: "L3" },
      { questionId: "q2", slug: "cauchy-sequence", questionLevel: "M1", notionLevel: "L1-L2" },
      { questionId: "q3", slug: "galois-theory", questionLevel: "L3", notionLevel: "M1" },
    ] as const;

    expect(misleveledLinks(links).map((l) => l.questionId)).toEqual(["q2", "q3"]);
    expect(misleveledLinks([links[0]])).toEqual([]);
  });
});

describe("strandedByRelevel", () => {
  const linked = [
    { id: "q1", level: "L3" as const },
    { id: "q2", level: "M1" as const },
    // Already at another level than the notion: not the change's doing.
    { id: "q3", level: "L1-L2" as const },
  ];

  it("names the linked questions that the notion's new level would leave at another level", () => {
    expect(strandedByRelevel({ from: "L3", to: "M1" }, linked).map((q) => q.id)).toEqual(["q1"]);
  });

  it("names nothing when the level stays, even beside rows that already break the rule", () => {
    expect(strandedByRelevel({ from: "L3", to: "L3" }, linked)).toEqual([]);
  });
});
