import { describe, expect, it } from "vitest";
import { rowsOfCopied } from "./copied-rows.ts";

describe("rowsOfCopied", () => {
  const references = [
    { id: "r1", question_id: "new" },
    { id: "r2", question_id: "revised-on-main" },
    { id: "r3", question_id: "new" },
  ];

  it("keeps the rows of the questions the copy has just inserted", () => {
    expect(rowsOfCopied(references, new Set(["new"])).map((r) => r.id)).toEqual(["r1", "r3"]);
  });

  it("leaves out the rows of a question main already had: its references stay as main has them", () => {
    expect(rowsOfCopied(references, new Set())).toEqual([]);
  });
});
