import { DOMAINS, LEVELS, type Domain } from "@terramath/sdk";
import {
  Banner,
  Checkbox,
  CheckboxGroup,
  DataTable,
  EmptyState,
  Link,
  LinkButton,
  Page,
  SelectMenu,
  Spinner,
  Tag,
  TextButton,
  TextField,
  VisuallyHidden,
  type DataTableColumn,
  type SelectMenuOption,
} from "@terramath/ui";
import { BookOpen } from "lucide-react";
import { type ReactNode, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { DOMAIN_LABELS, LEVEL_LABELS } from "../i18n/labels.ts";
import { domainTone } from "../quiz/domainColors.ts";
import {
  facetCounts,
  filtersFromParams,
  filtersToParams,
  groupByNotion,
  hasLibraryDefaults,
  libraryLeavesOpen,
  matchesDefaults,
  NO_LIBRARY_FILTERS,
  searchNotions,
  withDefaults,
  type LibraryDefaults,
  type LibraryFacet,
  type LibraryFilters,
  type LibraryNotion,
} from "../notions/library.ts";
import { useLibrary } from "../notions/useLibrary.ts";
import { startingLevels } from "../student/level.ts";
import { useStudent } from "../student/useStudent.ts";
import styles from "./LibraryPage.module.css";

const plural = (n: number) => (n > 1 ? "s" : "");

const COLUMNS: DataTableColumn<LibraryNotion>[] = [
  // The row header: the whole row leads to the notion page (DataTable's rowHref).
  { key: "notion", header: "Notion", width: "60%", rowHeader: true, cell: (r) => r.notion.title },
  { key: "domain", header: "Domaine", width: "24%", cell: (r) => <Tag tone={domainTone(r.notion.domain)}>{DOMAIN_LABELS[r.notion.domain]}</Tag> },
  { key: "level", header: "Niveau", cell: (r) => <Tag>{LEVEL_LABELS[r.notion.level]}</Tag> },
];

/** Domains in the order of their French name, as everywhere else in the app. */
const DOMAIN_OPTIONS: Domain[] = [...DOMAINS].sort((a, b) => DOMAIN_LABELS[a].localeCompare(DOMAIN_LABELS[b], "fr"));

/**
 * The library (/bibliotheque), open to everyone: every notion that has a sheet in the bank, one
 * per row, ticked for each kind of sheet it has; the row leads to the notion page. A title
 * search and filters by level and domain sit in a column that stays in view while the table
 * scrolls. The filters live in the address; what it does not say starts from the reader's level
 * and favourite domains (set in the settings), which a button brings back.
 */
export function LibraryPage() {
  const state = useLibrary();
  const student = useStudent();
  const { level, favouriteDomains } = student;
  // What this reader's library starts from: the student's level and favourite domains, as on the
  // map. Nothing for a visitor.
  const defaults = useMemo<LibraryDefaults>(
    () => ({ levels: startingLevels(level), domains: favouriteDomains }),
    [level, favouriteDomains],
  );
  // Until the reader is known, their defaults are not: the page waits, rather than show every
  // notion and then narrow them.
  const readerKnown = student.state.kind !== "loading";
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params, defaults), [params, defaults]);
  // `replace`: typing or ticking does not stack history entries; "back" leaves the library.
  const update = (next: LibraryFilters) => setParams(filtersToParams(next, defaults), { replace: true });
  // The address is the only source of truth, the same for whoever opens it. One that left a list
  // to this reader's defaults gets them written in at once, so that sharing it shares what is on
  // screen.
  const open = readerKnown && libraryLeavesOpen(params, defaults);
  useEffect(() => {
    if (open) setParams(filtersToParams(filtersFromParams(params, defaults), defaults), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open address
  }, [open]);

  const sheets = state.kind === "ok" ? state.data.sheets : null;
  const notions = useMemo(() => (sheets ? groupByNotion(sheets) : []), [sheets]);
  const results = useMemo(() => searchNotions(notions, filters), [notions, filters]);
  const counts = useMemo(
    () => ({ domains: facetCounts(notions, filters, "domains"), levels: facetCounts(notions, filters, "levels") }),
    [notions, filters],
  );

  if (state.kind === "loading" || !readerKnown) {
    return (
      <div className={styles.status} role="status" aria-label="Chargement de la bibliothèque">
        <Spinner size={24} />
      </div>
    );
  }
  if (state.kind !== "ok") {
    return (
      <Page>
        <Banner variant="critical" title="La bibliothèque n'a pas pu être chargée.">
          {state.kind === "error" ? state.message : null}
        </Banner>
      </Page>
    );
  }
  if (notions.length === 0) {
    return (
      <EmptyState
        as="h1"
        icon={<BookOpen size={32} strokeWidth={1.5} aria-hidden="true" />}
        title="La bibliothèque est encore vide."
        action={<LinkButton href="/carte">Voir la carte des notions</LinkButton>}
      >
        Les fiches s'ajouteront ici au fil des notions.
      </EmptyState>
    );
  }

  const filtered = filters.query.trim() !== "" || filters.domains.length + filters.levels.length > 0;

  /** A checkbox for each option of a facet, with what ticking it would give. */
  function options<T extends string>(facet: LibraryFacet, values: readonly T[], label: (value: T) => ReactNode) {
    const chosen: readonly string[] = filters[facet];
    return values.map((value) => {
      const count = counts[facet].get(value) ?? 0;
      const checked = chosen.includes(value);
      return (
        <Checkbox
          key={value}
          label={label(value)}
          count={count}
          checked={checked}
          // An option that would give nothing stays listed but cannot be ticked; once ticked, it can always be unticked.
          disabled={count === 0 && !checked}
          onChange={(on) => update({ ...filters, [facet]: on ? [...chosen, value] : chosen.filter((v) => v !== value) })}
        />
      );
    });
  }

  // Domains come from a menu (several at once); the chosen ones show as removable tags under it.
  const domainOptions: SelectMenuOption<Domain>[] = DOMAIN_OPTIONS.map((d) => ({
    value: d,
    label: <Tag tone={domainTone(d)}>{DOMAIN_LABELS[d]}</Tag>,
    count: counts.domains.get(d) ?? 0,
  }));
  const setDomains = (domains: Domain[]) => update({ ...filters, domains });

  return (
    <Page width="wider">
      {/* No visible title: the page is its search. Screen readers still land on a heading. */}
      <VisuallyHidden>
        <h1>La bibliothèque</h1>
      </VisuallyHidden>
      <div className={styles.layout}>
        <search className={styles.filters} role="search" aria-label="Rechercher et filtrer les notions">
          <TextField
            type="search"
            label="Rechercher un titre"
            value={filters.query}
            onChange={(event) => update({ ...filters, query: event.target.value })}
            autoComplete="off"
          />
          <CheckboxGroup legend="Niveau" density="compact">{options("levels", LEVELS, (l) => LEVEL_LABELS[l])}</CheckboxGroup>
          <div className={styles.domains}>
            <SelectMenu
              multiple
              label="Domaine"
              placeholder={filters.domains.length === 0 ? "Tous les domaines" : "Ajouter un domaine"}
              values={filters.domains}
              options={domainOptions}
              onChange={setDomains}
            />
            {filters.domains.length > 0 && (
              <ul className={styles.chosen} aria-label="Domaines choisis">
                {filters.domains.map((d) => (
                  <li key={d}>
                    <Tag
                      tone={domainTone(d)}
                      onRemove={() => setDomains(filters.domains.filter((x) => x !== d))}
                      removeLabel={`Retirer ${DOMAIN_LABELS[d]}`}
                    >
                      {DOMAIN_LABELS[d]}
                    </Tag>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {filtered && <TextButton onClick={() => update(NO_LIBRARY_FILTERS)}>Effacer les filtres</TextButton>}
          {/* For a student who set a level or favourite domains: back to them, the search kept. */}
          {hasLibraryDefaults(defaults) && (
            <TextButton disabled={matchesDefaults(filters, defaults)} onClick={() => update(withDefaults(filters, defaults))}>
              Revenir à mes filtres
            </TextButton>
          )}
          <Link href="/">Parcourir par domaine</Link>
        </search>
        <DataTable
          className={styles.results}
          caption="Notions de la bibliothèque"
          columns={COLUMNS}
          rows={results}
          rowKey={(r) => r.notion.slug}
          rowHref={(r) => `/notions/${r.notion.slug}`}
          density="compact"
          empty="Aucune notion ne correspond à cette recherche."
          summary={
            filtered
              ? `${results.length} notion${plural(results.length)} sur ${notions.length}`
              : `${notions.length} notion${plural(notions.length)}`
          }
        />
      </div>
    </Page>
  );
}
