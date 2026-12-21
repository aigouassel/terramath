import { ValueObject } from "@terramath/kernel";

/** The longest text a search reads; the rest is ignored. */
export const SEARCH_QUERY_MAX_LENGTH = 200;
/** The most words a search keeps, the first ones. */
export const SEARCH_QUERY_MAX_WORDS = 8;
/** A word shorter than this says too little to search on (a lone letter, "x"), and is left out. */
export const SEARCH_WORD_MIN_LENGTH = 2;

/** What a search query is made of: its words, in the order typed. */
export type SearchQueryProperties = { words: string[] };

/**
 * What a reader typed in the search (see docs/search.md), as words: letters and digits only, so
 * no character of the text can act as an operator of the search engine. "Cauchy-Schwarz" gives
 * two words. Every word must be found; the last one may still be being typed, and is also
 * matched as the start of a word. Case and accents are left to the search engine, which
 * ignores both.
 */
export class SearchQuery extends ValueObject<SearchQueryProperties, string[]> {
  private constructor(props: SearchQueryProperties) {
    super(props);
  }

  /** The words of a typed text; none when it holds nothing to search on. */
  static create(text: string): SearchQuery {
    // Composed first: an accent typed as a separate mark would otherwise split its word.
    const words = text
      .normalize("NFC")
      .slice(0, SEARCH_QUERY_MAX_LENGTH)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => [...word].length >= SEARCH_WORD_MIN_LENGTH)
      .slice(0, SEARCH_QUERY_MAX_WORDS);
    return new SearchQuery({ words });
  }

  /** Every word but the last: complete words. */
  get complete(): string[] {
    return this.props.words.slice(0, -1);
  }

  /** The last word, possibly still being typed; `null` when there is no word. */
  get last(): string | null {
    return this.props.words.at(-1) ?? null;
  }

  /** Nothing to search on: no search is run. */
  get isEmpty(): boolean {
    return this.props.words.length === 0;
  }

  format(): string[] {
    return [...this.props.words];
  }
}
