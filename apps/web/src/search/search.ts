import type { NotionNode, SheetHit, SheetKind, SheetSection } from "@terramath/sdk";
import { DOMAIN_LABELS, LEVEL_LABELS } from "../i18n/labels.ts";
import { capitalized } from "../notions/filters.ts";

/*
 * The search of the app (docs/search.md): where a result leads, and how it is named, in French.
 */

/** The page of all the results of a text. */
export function searchPath(query: string): string {
  const q = query.trim();
  return q ? `/recherche?${new URLSearchParams({ q })}` : "/recherche";
}

/** Whether a text is worth asking the API about: the API finds nothing in a blank one. */
export function worthSearching(query: string): boolean {
  return query.trim() !== "";
}

/** A notion leads to its page. */
export function notionHref(notion: NotionNode): string {
  return `/notions/${notion.slug}`;
}

/** A sheet leads to its tab on its notion's page: the course by default, `?fiche=methode` for the method. */
export function sheetHref(hit: Pick<SheetHit, "kind" | "notion">): string {
  return hit.kind === "course" ? notionHref(hit.notion) : `${notionHref(hit.notion)}?fiche=methode`;
}

export const SHEET_KIND_NAMES: Record<SheetKind, string> = { course: "Fiche de cours", method: "Fiche méthode" };

/** One item of each section, as a result names it. */
export const SHEET_SECTION_LABELS: Record<SheetSection, string> = {
  intro: "Introduction",
  definitions: "Définition",
  theorems: "Théorème",
  examples: "Exemple",
  goal: "But",
  whenToUse: "Quand l'utiliser",
  steps: "Étape",
  pitfalls: "Piège",
  workedExample: "Exemple traité",
};

/** Where a notion sits: "Algèbre linéaire · L3". */
export function notionPlace(notion: NotionNode): string {
  return `${capitalized(DOMAIN_LABELS[notion.domain])} · ${LEVEL_LABELS[notion.level]}`;
}

/**
 * A sheet found, as a result shows it. The heading of the item that holds the words is its
 * title (Markdown with LaTeX); without one, the notion's title. The rest goes in `meta`: what
 * the item is ("Théorème", "Exemple 2"), the kind of sheet, and the notion when it is not the title.
 */
export function describeSheetHit(hit: SheetHit): { title: string; math: boolean; meta: string } {
  const kind = SHEET_KIND_NAMES[hit.kind];
  const { match } = hit;
  if (!match) return { title: hit.notion.title, math: false, meta: kind };
  const label = SHEET_SECTION_LABELS[match.section];
  // A list item without a heading is named by its place (from 1): "Exemple 2".
  if (match.heading === null) {
    const item = match.index === null ? label : `${label} ${match.index + 1}`;
    return { title: hit.notion.title, math: false, meta: `${item} · ${kind}` };
  }
  return { title: match.heading, math: true, meta: `${label} · ${kind} · ${hit.notion.title}` };
}
