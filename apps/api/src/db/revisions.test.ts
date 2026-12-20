import { describe, expect, it } from "vitest";
import { parseRevisions } from "./revisions.ts";

const ENTRY = {
  id: "0b6f1f9e-7d1c-4a4e-9f43-2f1a3c5d7e90",
  statement: "Montrer qu'un groupe d'ordre 15 est cyclique.",
  solution: "Il est isomorphe à Z/15Z.",
  explanation: "Ses sous-groupes de Sylow sont distingués.",
};
const REFERENCE = { title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" };

describe("reading a revision file", () => {
  it("gives its entries, references included when given, the content as written", () => {
    const text = JSON.stringify([ENTRY, { ...ENTRY, id: "5c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f", references: [REFERENCE] }]);
    expect(parseRevisions(text)).toEqual({
      entries: [ENTRY, { ...ENTRY, id: "5c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f", references: [REFERENCE] }],
    });
  });

  it("refuses the whole file when it is not JSON, empty, or not an array", () => {
    for (const text of ["[{", "[]", JSON.stringify(ENTRY)]) {
      expect(parseRevisions(text)).toHaveProperty("errors");
    }
  });

  it("refuses the whole file for one bad entry: missing field, unknown field, bad id, empty references", () => {
    const { explanation: _, ...missing } = ENTRY;
    for (const bad of [missing, { ...ENTRY, level: "M1" }, { ...ENTRY, id: "q1" }, { ...ENTRY, references: [] }]) {
      expect(parseRevisions(JSON.stringify([ENTRY, bad]))).toHaveProperty("errors");
    }
  });

  it("refuses a file that names the same question twice", () => {
    expect(parseRevisions(JSON.stringify([ENTRY, ENTRY]))).toEqual({ errors: [`1.id: ${ENTRY.id} appears more than once`] });
  });
});
