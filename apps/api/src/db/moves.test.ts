import { describe, expect, it } from "vitest";
import { parseMoves } from "./moves.ts";

const ID = "0b6f1f9e-7d1c-4a4e-9f43-2f1a3c5d7e90";
const OTHER = "5c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f";

describe("reading a move file", () => {
  it("gives its entries", () => {
    expect(parseMoves(JSON.stringify([{ id: ID, level: "M2" }, { id: OTHER, level: "L3" }]))).toEqual({
      entries: [
        { id: ID, level: "M2" },
        { id: OTHER, level: "L3" },
      ],
    });
  });

  it("refuses the whole file when it is not JSON, empty, or not an array", () => {
    for (const text of ["[{", "[]", JSON.stringify({ id: ID, level: "M2" })]) {
      expect(parseMoves(text)).toHaveProperty("errors");
    }
  });

  it("refuses the whole file for one bad entry: unknown level, bad id, unknown field, the same id twice", () => {
    for (const bad of [{ id: OTHER, level: "M3" }, { id: "q1", level: "M2" }, { id: OTHER, level: "M2", note: "x" }, { id: ID, level: "L3" }]) {
      expect(parseMoves(JSON.stringify([{ id: ID, level: "M2" }, bad]))).toHaveProperty("errors");
    }
  });
});
