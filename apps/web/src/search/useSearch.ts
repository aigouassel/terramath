import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SearchResults } from "@terramath/sdk";
import { keys } from "@terramath/sdk/cache";
import { useEffect, useState } from "react";
import { publicRequest } from "../api.ts";
import { errorMessage } from "../i18n/labels.ts";
import { worthSearching } from "./search.ts";

/** How long the typing must pause before a search is sent. */
const DEBOUNCE_MS = 200;

/** A value that follows another once it has stopped changing for `delay` ms. */
function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

export type SearchState =
  /** Nothing typed: nothing asked. */
  | { kind: "idle" }
  /** The first results of a text are on their way. */
  | { kind: "loading" }
  | { kind: "error"; message: string }
  /** `stale`: these results are those of an earlier text, the new ones are on their way. */
  | { kind: "ok"; data: SearchResults; query: string; stale: boolean };

/**
 * The search of the app (GET /api/search, public), at most `limit` notions and `limit` sheets,
 * sent once the typing pauses. While a new text is searched, the results of the previous one
 * stay on screen (marked `stale`) rather than blink away.
 */
export function useSearch(query: string, limit: number): SearchState {
  const settled = useDebounced(query.trim(), DEBOUNCE_MS);
  const enabled = worthSearching(settled);
  const result = useQuery({
    queryKey: keys.search(settled, limit),
    queryFn: async ({ signal }) =>
      SearchResults.parse(await publicRequest("GET", `/search?${new URLSearchParams({ q: settled, limit: String(limit) })}`, { signal })),
    enabled,
    placeholderData: keepPreviousData,
  });

  if (!worthSearching(query)) return { kind: "idle" };
  if (result.isError) return { kind: "error", message: errorMessage(result.error) };
  if (!result.data) return { kind: "loading" };
  const stale = result.isPlaceholderData || settled !== query.trim();
  return { kind: "ok", data: result.data, query: settled, stale };
}
