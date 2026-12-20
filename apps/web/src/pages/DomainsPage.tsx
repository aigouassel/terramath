import {
  Banner,
  IndexCard,
  IndexGrid,
  LemonMark,
  Page,
  PageTitle,
  SegmentedControl,
  Spinner,
  Tooltip,
} from '@terramath/ui';
import { LEVELS } from '@terramath/sdk';
import { useSearchParams } from 'react-router';
import { DOMAIN_LABELS, LEVEL_LABELS } from '../i18n/labels.ts';
import {
  domainRows,
  indexLevelFrom,
  indexLevelParams,
  indexRows,
  type IndexLevel,
  type IndexRow,
} from '../notions/domainProgramme.ts';
import { capitalized } from '../notions/filters.ts';
import { useNotionGraph } from '../notions/useNotionGraph.ts';
import { domainTone } from '../quiz/domainColors.ts';
import { useStudent } from '../student/useStudent.ts';
import styles from './DomainsPage.module.css';

/** The choices of the index's level: all of them, then each level. */
const LEVEL_OPTIONS: ReadonlyArray<{ value: IndexLevel; label: string }> = [
  { value: 'all', label: 'Tous' },
  ...LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] })),
];

/**
 * The index of the domains, the home page for everyone at "/" (docs/domain-focus.md): the domains in a grid, read at one level or all, each leading
 * to its page at that level. In alphabetical order for everyone; a domain a student favours
 * carries the lemon.
 */
export function DomainsPage() {
  const graph = useNotionGraph();
  const { state: student } = useStudent();
  const [params, setParams] = useSearchParams();

  // Who reads decides the marks: until the student is known, no grid is drawn, so none appears late.
  if (graph.kind === 'loading' || student.kind === 'loading') {
    return (
      <div
        className={styles.status}
        role="status"
        aria-label="Chargement des domaines"
      >
        <Spinner size={24} />
      </div>
    );
  }
  if (graph.kind === 'error') {
    return (
      <Page>
        <PageTitle>Domaines</PageTitle>
        <Banner
          variant="critical"
          title="Les domaines n'ont pas pu être chargés."
        >
          {graph.message}
        </Banner>
      </Page>
    );
  }

  // A student whose profile did not load reads the index as a visitor does.
  const reader = student.kind === 'ready' ? student.student : null;
  const level = indexLevelFrom(params, reader?.level ?? null);
  const rows = indexRows(
    domainRows(graph.graph, (d) => DOMAIN_LABELS[d]),
    reader,
    level
  );

  return (
    <Page width="wide">
      <header className={styles.header}>
        <PageTitle size="hero">Domaines</PageTitle>

        <div className={styles.intro}>
          {reader && reader.favouriteDomains.length === 0 && (
            <p className={styles.hint}>
              Tu travailles un domaine en ce moment ? Ajoute-le à tes domaines
              préférés depuis sa page : il portera le citron dans cette liste.
            </p>
          )}
        </div>
      </header>
      <div className={styles.levels}>
        <SegmentedControl
          aria-label="Niveau"
          options={LEVEL_OPTIONS}
          value={level}
          onChange={(next) => setParams(indexLevelParams(next), { replace: true })}
        />
      </div>
      <IndexGrid>
        {rows.map((row) => (
          <DomainCard key={row.domain} row={row} />
        ))}
      </IndexGrid>
    </Page>
  );
}

/** A domain: its number of notions at the level read, its name, and the lemon when the student favours it. */
function DomainCard({ row }: { row: IndexRow }) {
  const { domain, count, favourite, href } = row;
  return (
    <IndexCard
      href={href}
      title={capitalized(DOMAIN_LABELS[domain])}
      tone={domainTone(domain)}
      eyebrow={count === 1 ? '1 notion' : `${count} notions`}
      mark={
        favourite ? (
          <Tooltip label="Domaine préféré" align="end">
            <LemonMark size={20} />
          </Tooltip>
        ) : undefined
      }
    />
  );
}
