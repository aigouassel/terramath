import { describe, expect, it } from "vitest";
import type { SearchRepository } from "../repositories/search-repository.ts";
import { SEARCH_MAX_LIMIT, searchStudy } from "../usecases/search-study.ts";
import { SEARCH_QUERY_MAX_WORDS, SearchQuery } from "../value-objects/search-query.ts";

describe("SearchQuery", () => {
  it("keeps the words, letters and digits only, the last one apart", () => {
    const query = SearchQuery.create("  Inégalité de Cauchy-Schwarz ");
    expect(query.format()).toEqual(["Inégalité", "de", "Cauchy", "Schwarz"]);
    expect(query.complete).toEqual(["Inégalité", "de", "Cauchy"]);
    expect(query.last).toBe("Schwarz");
  });

  it("leaves out what could act as an operator, and the lone letters", () => {
    expect(SearchQuery.create("a & !b | c:* 'x' (L1)").format()).toEqual(["L1"]);
    expect(SearchQuery.create("e^x").format()).toEqual([]);
  });

  it("has nothing to search on when no word is left", () => {
    const query = SearchQuery.create(" $ - ");
    expect(query.isEmpty).toBe(true);
    expect(query.last).toBeNull();
    expect(query.complete).toEqual([]);
  });

  it("keeps the first words only, and counts a letter with its accent as one", () => {
    const many = Array.from({ length: 12 }, (_, i) => `mot${i}`).join(" ");
    expect(SearchQuery.create(many).format()).toHaveLength(SEARCH_QUERY_MAX_WORDS);
    expect(SearchQuery.create("é".normalize("NFD")).format()).toEqual([]);
    expect(SearchQuery.create("dérivée".normalize("NFD")).format()).toEqual(["dérivée"]);
  });

  it("is equal by its words", () => {
    expect(SearchQuery.create("groupe abélien").equals(SearchQuery.create("groupe, abélien"))).toBe(true);
  });
});

describe("searchStudy", () => {
  const calls: { words: string[]; limit: number }[] = [];
  const repo: SearchRepository = {
    search: async (query, limit) => {
      calls.push({ words: query.format(), limit });
      return { notions: [], sheets: [] };
    },
  };

  it("does not read the bank when there is nothing to search on", async () => {
    calls.length = 0;
    expect(await searchStudy(repo, " ! ", 10)).toEqual({ notions: [], sheets: [] });
    expect(calls).toEqual([]);
  });

  it("keeps the limit between one and the maximum", async () => {
    calls.length = 0;
    await searchStudy(repo, "groupe", 0);
    await searchStudy(repo, "groupe", 1000);
    await searchStudy(repo, "groupe", 7.8);
    expect(calls.map((c) => c.limit)).toEqual([1, SEARCH_MAX_LIMIT, 7]);
    expect(calls[0]?.words).toEqual(["groupe"]);
  });
});
