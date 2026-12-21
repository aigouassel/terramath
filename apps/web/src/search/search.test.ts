import type { NotionNode, SheetHit } from "@terramath/sdk";
import { describe, expect, it } from "vitest";
import { describeSheetHit, notionPlace, searchPath, sheetHref, worthSearching } from "./search.ts";

const notion: NotionNode = { slug: "inner-product-spaces", domain: "linear-algebra", level: "L1-L2", title: "Espaces préhilbertiens" };
const hit = (overrides: Partial<SheetHit>): SheetHit => ({ id: "s", kind: "course", notion, match: null, ...overrides });

describe("search addresses", () => {
  it("leads the full search to its page, the text in the address", () => {
    expect(searchPath("  cauchy schwarz ")).toBe("/recherche?q=cauchy+schwarz");
    expect(searchPath("  ")).toBe("/recherche");
    expect(searchPath("a&b")).toBe("/recherche?q=a%26b");
  });

  it("leads a sheet to its tab on its notion's page", () => {
    expect(sheetHref(hit({ kind: "course" }))).toBe("/notions/inner-product-spaces");
    expect(sheetHref(hit({ kind: "method" }))).toBe("/notions/inner-product-spaces?fiche=methode");
  });

  it("asks the API only about a text that is not blank", () => {
    expect(worthSearching(" \n")).toBe(false);
    expect(worthSearching("x")).toBe(true);
  });

  it("names where a notion sits", () => {
    expect(notionPlace(notion)).toBe("Algèbre linéaire · L1–L2");
  });
});

describe("describeSheetHit", () => {
  it("titles a result by the heading of the item found", () => {
    const found = hit({ match: { section: "theorems", index: 0, heading: "Inégalité de $\\|x\\|$" } });
    expect(describeSheetHit(found)).toEqual({
      title: "Inégalité de $\\|x\\|$",
      math: true,
      meta: "Théorème · Fiche de cours · Espaces préhilbertiens",
    });
  });

  it("names an item without a heading by its place, from 1", () => {
    expect(describeSheetHit(hit({ kind: "method", match: { section: "pitfalls", index: 1, heading: null } }))).toEqual({
      title: "Espaces préhilbertiens",
      math: false,
      meta: "Piège 2 · Fiche méthode",
    });
    expect(describeSheetHit(hit({ match: { section: "intro", index: null, heading: null } })).meta).toBe("Introduction · Fiche de cours");
  });

  it("falls back to the notion when the words are spread over the sheet", () => {
    expect(describeSheetHit(hit({}))).toEqual({ title: "Espaces préhilbertiens", math: false, meta: "Fiche de cours" });
  });
});
