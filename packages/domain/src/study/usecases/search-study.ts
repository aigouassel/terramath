import type { SearchRepository } from "../repositories/search-repository.ts";
import type { StudySearchResults } from "../types.ts";
import { SearchQuery } from "../value-objects/search-query.ts";

/** The most results of each kind a search gives. */
export const SEARCH_MAX_LIMIT = 50;

const NOTHING: StudySearchResults = { notions: [], sheets: [] };

/**
 * The search of the app: what the reader typed, at most `limit` notions and `limit` sheets (at
 * least one, at most SEARCH_MAX_LIMIT). A text with nothing to search on finds nothing, without
 * reading the bank.
 */
export async function searchStudy(search: SearchRepository, text: string, limit: number): Promise<StudySearchResults> {
  const query = SearchQuery.create(text);
  if (query.isEmpty) return NOTHING;
  return search.search(query, Math.min(Math.max(Math.trunc(limit), 1), SEARCH_MAX_LIMIT));
}
