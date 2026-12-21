import { Link, SearchButton, SearchPalette, type SearchGroup } from "@terramath/ui";
import { useEffect, useEffectEvent, useState } from "react";
import { useNavigate } from "react-router";
import { MathText } from "../math/MathText.tsx";
import { describeSheetHit, notionHref, notionPlace, searchPath, sheetHref } from "./search.ts";
import { useSearch } from "./useSearch.ts";

/** How many notions, and how many sheets, the palette proposes: the page shows the rest. */
const PALETTE_LIMIT = 5;

/** The shortcut that opens the search: ⌘K on Apple systems, Ctrl K elsewhere. */
const APPLE = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
const SHORTCUT = APPLE ? "⌘K" : "Ctrl K";

/**
 * The search of the header (docs/search.md): its button, and the palette it opens, also with
 * ⌘K / Ctrl K from anywhere in the app. The palette proposes the first notions and sheets as
 * the text is typed; Enter with none chosen, or "Voir tous les résultats", leads to /recherche.
 */
export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const state = useSearch(open ? query : "", PALETTE_LIMIT);

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    // The browser's own Ctrl K (its address bar search) gives way to the app's.
    event.preventDefault();
    setOpen(true);
  });
  useEffect(() => {
    document.addEventListener("keydown", onShortcut);
    return () => document.removeEventListener("keydown", onShortcut);
  }, []);

  const results = state.kind === "ok" ? state.data : null;
  const groups: SearchGroup[] = results
    ? [
        {
          label: "Notions",
          options: results.notions.map((notion) => ({
            id: `notion-${notion.slug}`,
            href: notionHref(notion),
            title: notion.title,
            meta: notionPlace(notion),
          })),
        },
        {
          label: "Fiches",
          options: results.sheets.map((hit) => {
            const { title, math, meta } = describeSheetHit(hit);
            return { id: `sheet-${hit.id}`, href: sheetHref(hit), title: math ? <MathText inline>{title}</MathText> : title, meta };
          }),
        },
      ]
    : [];

  const status =
    state.kind === "error"
      ? state.message
      : state.kind === "loading"
        ? "Recherche…"
        : state.kind === "ok" && !state.stale && state.data.notions.length + state.data.sheets.length === 0
          ? `Aucune notion ni fiche ne contient « ${state.query} ».`
          : undefined;

  return (
    <>
      <SearchButton label="Rechercher" shortcut={SHORTCUT} aria-keyshortcuts="Meta+K Control+K" onClick={() => setOpen(true)} />
      <SearchPalette
        open={open}
        onClose={() => setOpen(false)}
        label="Rechercher une notion ou une fiche"
        placeholder="Une notion, un théorème, une méthode…"
        query={query}
        onQueryChange={setQuery}
        groups={groups}
        loading={state.kind === "loading" || (state.kind === "ok" && state.stale)}
        {...(status ? { status } : {})}
        onSubmit={(text) => {
          setOpen(false);
          void navigate(searchPath(text));
        }}
        {...(query.trim() && {
          footer: (
            <Link href={searchPath(query)} tone="muted">
              Voir tous les résultats
            </Link>
          ),
        })}
      />
    </>
  );
}
