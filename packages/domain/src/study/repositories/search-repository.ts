import type { StudySearchResults } from "../types.ts";
import type { SearchQuery } from "../value-objects/search-query.ts";

/** Searches the public material: every notion by its title, the verified sheets by their text. */
export interface SearchRepository {
  /**
   * The notions and the sheets that hold every word of a query (not empty), at most `limit` of
   * each, from the most relevant: in a sheet, a defined term, a theorem name, a step title or a
   * method's goal weighs more than the rest of the text.
   */
  search(query: SearchQuery, limit: number): Promise<StudySearchResults>;
}
