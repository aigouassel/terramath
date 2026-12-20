import type { NotionDetail, NotionNode, SheetKind } from '@terramath/sdk';
import {
  Banner,
  Breadcrumb,
  Card,
  DataTable,
  EmptyState,
  Eyebrow,
  Link,
  LinkButton,
  Page,
  PageTitle,
  Prose,
  SegmentedControl,
  Spinner,
  Tag,
  type DataTableColumn,
} from '@terramath/ui';
import { SearchX } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router';
import {
  DOMAIN_LABELS,
  LEVEL_LABELS,
  SHEET_KIND_LABELS,
} from '../i18n/labels.ts';
import { DrawExercise } from '../exercises/DrawExercise.tsx';
import { MathText } from '../math/MathText.tsx';
import { notionBreadcrumb } from '../notions/breadcrumb.ts';
import { mapViewToParams } from '../notions/filters.ts';
import { SheetContent } from '../notions/SheetContent.tsx';
import { useNotion } from '../notions/useNotion.ts';
import { domainTone } from '../quiz/domainColors.ts';
import styles from './NotionPage.module.css';

/**
 * The page of a notion (/notions/:slug), open to everyone, and the only page about it: three tabs,
 * its course sheet, its method sheet and its exercises, with its place in the graph in a panel
 * beside them. The tabs are always there; one with nothing to show yet says it is coming.
 */
export function NotionPage() {
  const { slug = '' } = useParams();
  const state = useNotion(slug);
  const [params, setParams] = useSearchParams();

  if (state.kind === 'loading') {
    return (
      <div
        className={styles.status}
        role="status"
        aria-label="Chargement de la notion"
      >
        <Spinner size={24} />
      </div>
    );
  }
  if (state.kind === 'missing') {
    return (
      <EmptyState
        as="h1"
        icon={<SearchX size={32} strokeWidth={1.5} aria-hidden="true" />}
        title="Cette notion n'existe pas."
        action={
          <LinkButton href="/carte">Voir la carte des notions</LinkButton>
        }
      >
        Le lien est peut-être incomplet. Toutes les notions sont sur la carte.
      </EmptyState>
    );
  }
  if (state.kind === 'error') {
    return (
      <Page width="wider">
        <Banner variant="critical" title="La notion n'a pas pu être chargée.">
          {state.message}
        </Banner>
      </Page>
    );
  }

  const { notion, sheets, exercises } = state.data;
  const tab = tabFrom(params);
  const sheet = tab === 'exercises' ? undefined : sheets.find((s) => s.kind === tab);
  return (
    <Page width="wider">
      <Breadcrumb items={notionBreadcrumb(notion)} />
      {/* Like a domain's header: the title, its tags right after it, and across from them the way to the map. */}
      <div className={styles.heading}>
        <div className={styles.title}>
          <PageTitle>{notion.title}</PageTitle>
          <Tag tone={domainTone(notion.domain)}>
            {DOMAIN_LABELS[notion.domain]}
          </Tag>
          <Tag>{LEVEL_LABELS[notion.level]}</Tag>
        </div>
        <LinkButton
          size="sm"
          variant="primary"
          href={`/carte?${onTheMap(notion)}`}
        >
          Voir cette notion sur la carte
        </LinkButton>
      </div>

      {/* The tab is the page, and the notion's place in the graph stays beside it. */}
      <div className={styles.layout}>
        <div className={styles.sheet}>
          <SegmentedControl
            aria-label="Contenu de la notion"
            options={TABS.map((value) => ({ value, label: TAB_LABELS[value] }))}
            value={tab}
            onChange={(next) => setParams(tabParams(next), { replace: true })}
          />
          {tab === 'exercises' ? (
            <Exercises notion={notion} exercises={exercises} canDraw={sheets.length > 0} />
          ) : sheet ? (
            <SheetContent key={sheet.id} id={sheet.id} />
          ) : (
            <Coming>{SHEET_COMING[tab]}</Coming>
          )}
        </div>
        <InTheGraphCard data={state.data} />
      </div>
    </Page>
  );
}

/** The tabs of the page: the two sheets, then the exercises. */
type Tab = SheetKind | 'exercises';
const TABS: readonly Tab[] = ['course', 'method', 'exercises'];
const TAB_LABELS: Record<Tab, string> = { ...SHEET_KIND_LABELS, exercises: 'Exercices' };

/** The tab in the address: `?fiche=methode`, `?fiche=exercices`; without it, the course. */
const TAB_PARAMS: Record<Exclude<Tab, 'course'>, string> = { method: 'methode', exercises: 'exercices' };

function tabFrom(params: URLSearchParams): Tab {
  const value = params.get('fiche');
  if (value === TAB_PARAMS.method) return 'method';
  if (value === TAB_PARAMS.exercises) return 'exercises';
  return 'course';
}

function tabParams(tab: Tab): Record<string, string> {
  return tab === 'course' ? {} : { fiche: TAB_PARAMS[tab] };
}

/** What a tab says while its content does not exist yet. */
const SHEET_COMING: Record<SheetKind, string> = {
  course: 'Le cours arrivera prochainement.',
  method: 'La méthode arrivera prochainement.',
};

function Coming({ children }: { children: string }) {
  return (
    <Prose>
      <p>{children}</p>
    </Prose>
  );
}

const exerciseCount = (n: number) => `${n} exercice${n > 1 ? 's' : ''}`;

type NotionExercise = NotionDetail['exercises'][number];

const EXERCISE_COLUMNS: DataTableColumn<NotionExercise>[] = [
  // The row header: the whole row leads to the exercise's page (DataTable's rowHref).
  { key: 'statement', header: 'Énoncé', width: '82%', rowHeader: true, cell: (e) => <MathText>{e.statement}</MathText> },
  { key: 'level', header: 'Niveau', cell: (e) => <Tag>{LEVEL_LABELS[e.level]}</Tag> },
];

/**
 * The exercises tab: the exercises that touch the notion (verified bank questions), one statement
 * per row; the row leads to the exercise's page, where its solution is. Under them, drawing a new
 * one, which Claude writes, so it works even before the first exercise; but only on a notion that
 * has a sheet (the API refuses the others, `canDrawOn` in the domain).
 */
function Exercises({ notion, exercises, canDraw }: { notion: NotionNode; exercises: NotionExercise[]; canDraw: boolean }) {
  return (
    <>
      {exercises.length === 0 ? (
        <Coming>Les exercices arriveront prochainement.</Coming>
      ) : (
        <DataTable
          caption="Exercices de la notion"
          summary={exerciseCount(exercises.length)}
          columns={EXERCISE_COLUMNS}
          rows={exercises}
          rowKey={(e) => e.id}
          rowHref={(e) => `/exercice/${e.id}`}
        />
      )}
      {canDraw && <DrawExercise on={{ kind: "notion", notion }} />}
    </>
  );
}

/** The map opened on the notion's domain, with the focus on the notion (its neighbours). */
function onTheMap(notion: NotionNode): URLSearchParams {
  return mapViewToParams(
    {
      filters: { levels: [], domains: [notion.domain] },
      setAside: 'veiled',
      focus: { slug: notion.slug, reach: 'neighbours' },
    }
  );
}

/**
 * Where the notion sits in the graph, beside the tabs: what it needs, what it leads to, what is
 * nearby, and how many exercises touch it. One compact card. Each group is a small label over plain links; an
 * empty group is left out, and a notion's level or domain shows only when it is not this one's.
 */
function InTheGraphCard({ data }: { data: NotionDetail }) {
  const { notion, prerequisites, leadsTo, related, exercises } = data;
  const groups = [
    { label: 'Prérequis', notions: prerequisites },
    { label: 'Mène à', notions: leadsTo },
    { label: 'À explorer', notions: related },
  ].filter((g) => g.notions.length > 0);
  return (
    <Card as="section" tone="sunk" className={styles.panel} aria-label="La notion dans la carte">
      {groups.map((g) => (
        <div key={g.label} className={styles.group}>
          <Eyebrow as="h2">{g.label}</Eyebrow>
          <ul className={styles.links}>
            {g.notions.map((n) => {
              const aside = [
                n.level !== notion.level && LEVEL_LABELS[n.level],
                n.domain !== notion.domain && DOMAIN_LABELS[n.domain],
              ].filter(Boolean);
              return (
                <li key={n.slug}>
                  <Link href={`/notions/${n.slug}`}>{n.title}</Link>
                  {aside.length > 0 && <span className={styles.aside}> {aside.join(' · ')}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className={styles.note}>
        {exercises.length === 0 ? (
          'Aucun exercice pour l\'instant.'
        ) : (
          <Link href={`?${new URLSearchParams(tabParams('exercises'))}`}>{exerciseCount(exercises.length)}</Link>
        )}
      </p>
    </Card>
  );
}
