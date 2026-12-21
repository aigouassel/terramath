import { SEARCH_MAX_LIMIT, SEARCH_QUERY_MAX_LENGTH, SHEET_SECTIONS } from "@terramath/domain/study";
import { z } from "zod";
import { NotionNode } from "./notion.ts";
import { SheetListItem } from "./sheet.ts";

export { SEARCH_MAX_LIMIT, SEARCH_QUERY_MAX_LENGTH, SHEET_SECTIONS } from "@terramath/domain/study";

/**
 * The search (see docs/search.md): every notion by its title, the verified sheets by their text.
 */

/** How many results of each kind a search gives when the request does not say. */
export const SEARCH_DEFAULT_LIMIT = 20;

/**
 * Query of `GET /api/search` (public): `q` what the reader typed, `limit` the most notions and
 * the most sheets wanted (each).
 */
export const SearchParams = z.object({
  q: z.string().max(SEARCH_QUERY_MAX_LENGTH),
  limit: z.coerce.number().int().min(1).max(SEARCH_MAX_LIMIT).default(SEARCH_DEFAULT_LIMIT),
});
export type SearchParams = z.infer<typeof SearchParams>;

/** The parts of a sheet a search can find, in the order of the sheet. */
export const SheetSection = z.enum(SHEET_SECTIONS);
export type SheetSection = z.infer<typeof SheetSection>;

/**
 * The item of a sheet that holds the words: its section, its position in a list section
 * (`null` for a single text), its heading when it has one (Markdown with LaTeX).
 */
export const SheetMatch = z.object({
  section: SheetSection,
  index: z.number().int().nonnegative().nullable(),
  heading: z.string().nullable(),
});
export type SheetMatch = z.infer<typeof SheetMatch>;

/** A sheet a search found; `match` is `null` when the words are spread over the sheet. */
export const SheetHit = SheetListItem.extend({ match: SheetMatch.nullable() });
export type SheetHit = z.infer<typeof SheetHit>;

/** Response of `GET /api/search`: the notions and the sheets found, each from the most relevant. */
export const SearchResults = z.object({ notions: z.array(NotionNode), sheets: z.array(SheetHit) });
export type SearchResults = z.infer<typeof SearchResults>;

/** Error codes of `GET /api/search`, in `{ error }` bodies. */
export const SEARCH_ERRORS = {
  /** 400: no `q`, a `q` too long, or a `limit` that is not a whole number between 1 and the maximum. */
  invalidQuery: "invalid_search_query",
} as const;
