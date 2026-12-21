import type { NotionNode, SheetHit } from "@terramath/sdk";
import { Banner, DataTable, Page, PageTitle, Section, Spinner, Tag, TextField, type DataTableColumn } from "@terramath/ui";
import { useSearchParams } from "react-router";
import { DOMAIN_LABELS, LEVEL_LABELS } from "../i18n/labels.ts";
import { MathText } from "../math/MathText.tsx";
import { domainTone } from "../quiz/domainColors.ts";
import { describeSheetHit, notionHref, sheetHref } from "../search/search.ts";
import { useSearch } from "../search/useSearch.ts";
import styles from "./SearchPage.module.css";

/** As many notions, and as many sheets, as the API gives at most. */
const PAGE_LIMIT = 50;

const plural = (n: number) => (n > 1 ? "s" : "");

const domainCell = (notion: NotionNode) => <Tag tone={domainTone(notion.domain)}>{DOMAIN_LABELS[notion.domain]}</Tag>;

const NOTION_COLUMNS: DataTableColumn<NotionNode>[] = [
  { key: "notion", header: "Notion", width: "60%", rowHeader: true, cell: (n) => n.title },
  { key: "domain", header: "Domaine", width: "24%", cell: domainCell },
  { key: "level", header: "Niveau", cell: (n) => <Tag>{LEVEL_LABELS[n.level]}</Tag> },
];

const SHEET_COLUMNS: DataTableColumn<SheetHit>[] = [
  {
    key: "found",
    header: "Trouvé dans",
    width: "60%",
    rowHeader: true,
    cell: (hit) => {
      const { title, math, meta } = describeSheetHit(hit);
      return (
        <span className={styles.found}>
          <span>{math ? <MathText inline>{title}</MathText> : title}</span>
          <span className={styles.meta}>{meta}</span>
        </span>
      );
    },
  },
  { key: "domain", header: "Domaine", width: "24%", cell: (hit) => domainCell(hit.notion) },
  { key: "level", header: "Niveau", cell: (hit) => <Tag>{LEVEL_LABELS[hit.notion.level]}</Tag> },
];

/**
 * The search page (/recherche?q=…), open to everyone (docs/search.md): every notion found by its
 * title, every verified sheet found by its text, from the most relevant. The text lives in the
 * address, so a search can be shared; the palette of the header leads here.
 */
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const state = useSearch(query, PAGE_LIMIT);
  // `replace`: typing does not stack history entries.
  const update = (q: string) => setParams(q ? { q } : {}, { replace: true });

  return (
    <Page width="wide">
      <PageTitle>Recherche</PageTitle>
      <search className={styles.field} role="search" aria-label="Rechercher une notion ou une fiche">
        <TextField
          type="search"
          label="Rechercher une notion, un théorème, une méthode"
          hint="Dans le titre des notions et dans le texte des fiches de cours et de méthode."
          value={query}
          onChange={(event) => update(event.target.value)}
          autoComplete="off"
        />
      </search>
      <Results state={state} />
    </Page>
  );
}

function Results({ state }: { state: ReturnType<typeof useSearch> }) {
  if (state.kind === "idle") return null;
  if (state.kind === "loading") {
    return (
      <div className={styles.status} role="status" aria-label="Recherche en cours">
        <Spinner size={24} />
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <Banner variant="critical" title="La recherche n'a pas abouti.">
        {state.message}
      </Banner>
    );
  }
  const { notions, sheets } = state.data;
  return (
    // Dimmed while the results of a new text are on their way.
    <div className={styles.results} aria-busy={state.stale}>
      <Section variant="default" title="Notions">
        <DataTable
          caption="Notions trouvées"
          columns={NOTION_COLUMNS}
          rows={notions}
          rowKey={(n) => n.slug}
          rowHref={notionHref}
          density="compact"
          empty={`Aucune notion ne contient « ${state.query} » dans son titre.`}
          summary={notions.length > 0 ? `${notions.length} notion${plural(notions.length)}` : undefined}
        />
      </Section>
      <Section variant="default" title="Fiches">
        <DataTable
          caption="Fiches trouvées"
          columns={SHEET_COLUMNS}
          rows={sheets}
          rowKey={(hit) => hit.id}
          rowHref={sheetHref}
          density="compact"
          empty={`Aucune fiche ne contient « ${state.query} ».`}
          summary={sheets.length > 0 ? `${sheets.length} fiche${plural(sheets.length)}` : undefined}
        />
      </Section>
    </div>
  );
}
