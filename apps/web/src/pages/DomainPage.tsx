import {
  assumedBy,
  levelsCoveredBy,
  programmeOf,
  type Domain,
  type ExerciseSummary,
  type Level,
  type NotionGraph,
} from '@terramath/sdk';
import {
  Banner,
  Breadcrumb,
  Button,
  Card,
  CardGrid,
  CardGridItem,
  DataTable,
  EmptyState,
  Eyebrow,
  Link,
  LinkButton,
  Page,
  PageTitle,
  Prose,
  Section,
  Spinner,
  TextButton,
  type DataTableColumn,
} from '@terramath/ui';
import { SearchX } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router';
import { signInPath } from '../auth/returnPath.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import {
  DOMAIN_DESCRIPTIONS,
  DOMAIN_LABELS,
  DOMAIN_LABELS_WITH_ARTICLE,
  LEVEL_LABELS,
} from '../i18n/labels.ts';
import { searchExercises } from '../exercises/bank.ts';
import { DrawExercise } from '../exercises/DrawExercise.tsx';
import { useExercises } from '../exercises/useExercises.ts';
import { MathText } from '../math/MathText.tsx';
import { domainBreadcrumb } from '../notions/breadcrumb.ts';
import { NO_LIBRARY_FILTERS } from '../notions/library.ts';
import {
  countsByLevel,
  domainHref,
  domainLevelHref,
  domainView,
  levelAnchor,
  parseDomain,
} from '../notions/domainProgramme.ts';
import { capitalized, mapViewToParams } from '../notions/filters.ts';
import { filtersToParams } from '../notions/library.ts';
import { useNotionGraph } from '../notions/useNotionGraph.ts';
import { useStudent } from '../student/useStudent.ts';
import { useAnthropicKey } from '../byok/useAnthropicKey.ts';
import { customQuizHref } from '../quiz/customQuiz.ts';
import styles from './DomainPage.module.css';

/**
 * The page of a domain (/domaines/:domain), open to everyone. Two presentations
 * (docs/domain-focus.md), the same for every reader: the programme at each level the domain
 * covers, one column each; and, at a level asked in the address (?niveau=L3), that level only,
 * with what it takes to study it.
 */
export function DomainPage() {
  const domain = parseDomain(useParams().domain ?? '');
  if (!domain) {
    return (
      <EmptyState
        as="h1"
        icon={<SearchX size={32} strokeWidth={1.5} aria-hidden="true" />}
        title="Ce domaine n'existe pas."
        action={<LinkButton href="/">Voir les domaines</LinkButton>}
      >
        Le lien est peut-être incomplet. Tous les domaines sont dans leur
        index.
      </EmptyState>
    );
  }
  return <DomainProgramme domain={domain} />;
}

function DomainProgramme({ domain }: { domain: Domain }) {
  const graph = useNotionGraph();
  const { state: student, chooseFavouriteDomains } = useStudent();
  const [params] = useSearchParams();
  // A link to one level (a breadcrumb's "L3") lands on its column, once the programme is drawn.
  const { hash } = useLocation();
  const ready = graph.kind === 'ok' && student.kind !== 'loading';
  useEffect(() => {
    if (ready && hash)
      document
        .getElementById(decodeURIComponent(hash.slice(1)))
        ?.scrollIntoView();
  }, [ready, hash]);
  const label = capitalized(DOMAIN_LABELS[domain]);

  // Adding the domain to the favourites, or taking it out, from its own page: the student's
  // cache is updated, so the mark changes at once. It does not change the view.
  const [change, setChange] = useState<'idle' | 'saving' | 'failed'>('idle');
  const favourites = student.kind === 'ready' ? student.student.favouriteDomains : null;
  const favourite = favourites?.includes(domain) ?? false;
  const setFavourite = async (next: boolean) => {
    if (!favourites) return;
    setChange('saving');
    try {
      await chooseFavouriteDomains(
        next
          ? [...favourites.filter((d) => d !== domain), domain]
          : favourites.filter((d) => d !== domain)
      );
      setChange('idle');
    } catch {
      setChange('failed');
    }
  };
  const failure = change === 'failed' && (
    <Banner
      variant="critical"
      title="Tes domaines préférés n'ont pas pu être enregistrés."
    >
      Réessaie dans un instant.
    </Banner>
  );
  // Taking a favourite domain out: for a signed-in student only, a visitor has no favourites.
  const removal = favourites && favourite && (
    <TextButton
      disabled={change === 'saving'}
      onClick={() => void setFavourite(false)}
    >
      Retirer des préférés
    </TextButton>
  );
  const eyebrow = favourite ? 'Domaine préféré' : 'Domaine';

  // Until the student is known, nothing of the page is drawn, so the lemon does not appear late.
  if (graph.kind === 'loading' || student.kind === 'loading') {
    return (
      <Page width="wide">
        <Breadcrumb items={domainBreadcrumb(domain)} />
        <PageTitle>{label}</PageTitle>
        <div
          className={styles.status}
          role="status"
          aria-label="Chargement du programme"
        >
          <Spinner size={24} />
        </div>
      </Page>
    );
  }
  if (graph.kind === 'error') {
    return (
      <Page width="wide">
        <Breadcrumb items={domainBreadcrumb(domain)} />
        <PageTitle>{label}</PageTitle>
        <Banner variant="critical" title="Le programme n'a pas pu être chargé.">
          {graph.message}
        </Banner>
      </Page>
    );
  }

  // Said to a signed-in student only, in the normal view: a visitor has no favourites to add to.
  const suggestion = favourites && !favourite && (
    <Card tone="sunk" className={styles.suggestion}>
      <Prose>
        <p>
          <strong>
            Tu travailles {DOMAIN_LABELS_WITH_ARTICLE[domain]} en ce moment ?
          </strong>{' '}
          Ajoute ce domaine à tes préférés : il portera le citron dans l'index
          des domaines, et la carte comme la bibliothèque s'ouvriront sur lui.
        </p>
      </Prose>
      <Button
        variant="secondary"
        loading={change === 'saving'}
        onClick={() => void setFavourite(true)}
      >
        Ajouter à mes domaines préférés
      </Button>
    </Card>
  );

  const covered = levelsCoveredBy(graph.graph.notions, domain);
  const view = domainView(covered, params);

  if (view.kind === 'focus') {
    return (
      <Page width="wider">
        <Breadcrumb items={domainBreadcrumb(domain, view.level)} />
        <FocusedDomain
          domain={domain}
          level={view.level}
          covered={covered}
          graph={graph.graph}
          eyebrow={eyebrow}
          failure={failure}
          favouriteAction={
            favourites &&
            (removal || (
              <TextButton
                disabled={change === 'saving'}
                onClick={() => void setFavourite(true)}
              >
                Ajouter à mes domaines préférés
              </TextButton>
            ))
          }
        />
      </Page>
    );
  }
  return (
    <Page width="wider">
      <Breadcrumb items={domainBreadcrumb(domain)} />
      <FullProgramme
        domain={domain}
        covered={covered}
        graph={graph.graph}
        eyebrow={eyebrow}
        removal={removal}
        notice={
          (failure || suggestion) && (
            <>
              {failure}
              {suggestion}
            </>
          )
        }
      />
    </Page>
  );
}

/** The map and the library opened on a domain, at one level when there is one. */
function mapHref(domain: Domain, level: Level | null): string {
  return `/carte?${mapViewToParams({ filters: { levels: level ? [level] : [], domains: [domain] }, setAside: 'veiled', focus: null })}`;
}

function libraryHref(domain: Domain, level: Level): string {
  return `/bibliotheque?${filtersToParams({ query: '', domains: [domain], levels: [level] })}`;
}

/**
 * The header of a domain's page, in both modes: the level the page is set on (focus only), a
 * small label over the domain's name, then what the domain is, as a lead. `aside` sits across
 * from the title (the favourite, in focus) or across from the lead (the way to the map).
 */
function DomainHeader({
  domain,
  eyebrow,
  level,
  aside,
  asideBeside,
}: {
  domain: Domain;
  eyebrow: string;
  level?: Level | null;
  aside?: ReactNode;
  asideBeside?: 'title' | 'lead';
}) {
  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        {level && (
          <Card tone="sunk" className={styles.level}>
            <Eyebrow>Niveau</Eyebrow>
            <p className={styles.levelName}>{LEVEL_LABELS[level]}</p>
          </Card>
        )}
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <PageTitle size="hero">{capitalized(DOMAIN_LABELS[domain])}</PageTitle>
        </div>
      </div>
      <p className={styles.lead}>{DOMAIN_DESCRIPTIONS[domain]}</p>
      {aside && (
        <div
          className={
            asideBeside === 'title' ? styles.besideTitle : styles.besideLead
          }
        >
          {aside}
        </div>
      )}
    </header>
  );
}

/**
 * The normal mode: what the domain is, and its programme at each level it covers, each leading
 * to its focus. `notice` is said under the title (the favourite to add, a failure to save it).
 */
function FullProgramme({
  domain,
  covered,
  graph,
  eyebrow,
  removal,
  notice,
}: {
  domain: Domain;
  covered: Level[];
  graph: NotionGraph;
  eyebrow: string;
  /** Across from the lead, after the way to the map: taking a favourite domain out. */
  removal: ReactNode;
  notice: ReactNode;
}) {
  const counts = countsByLevel(graph, domain);
  return (
    <>
      {/* What the domain is, and across from it the way to the map framed on it. */}
      <DomainHeader
        domain={domain}
        eyebrow={eyebrow}
        asideBeside="lead"
        aside={
          <div className={styles.aside}>
            <LinkButton size="sm" variant="primary" href={mapHref(domain, null)}>
              Voir ce domaine sur la carte
            </LinkButton>
            {removal}
          </div>
        }
      />
      {notice && <div className={styles.notice}>{notice}</div>}
      <div className={styles.intro}>
        <Prose>
          <p>
            Chaque programme vient dans l'ordre des prérequis : chaque notion
            vient après celles qu'elle demande.
          </p>
        </Prose>
      </div>

      <div className={styles.levels}>
        {covered.map((level) => (
          <Section
            variant="default"
            key={level}
            id={levelAnchor(level)}
            title={`${LEVEL_LABELS[level]} (${counts[level]})`}
          >
            <div>
              <LinkButton
                size="sm"
                variant="secondary"
                href={domainLevelHref(domain, level)}
              >
                Travailler ce niveau
              </LinkButton>
            </div>
            <Programme
              notions={programmeOf(graph.notions, graph.links, domain, level)}
            />
          </Section>
        ))}
      </div>
    </>
  );
}

/** Notions in the order to learn them, numbered: the order is the point. */
function Programme({
  notions,
}: {
  notions: { slug: string; title: string }[];
}) {
  return (
    <ol className={styles.programme}>
      {notions.map((notion) => (
        <li key={notion.slug} className={styles.step}>
          <Link href={`/notions/${notion.slug}`} variant="reference">
            {notion.title}
          </Link>
        </li>
      ))}
    </ol>
  );
}

/**
 * The focus mode: the domain at one level it covers, read from top to bottom like a study
 * session, for every reader. It measures nothing: it gathers what exists, framed on one level.
 */
function FocusedDomain({
  domain,
  level,
  covered,
  graph,
  eyebrow,
  favouriteAction,
  failure,
}: {
  domain: Domain;
  level: Level;
  covered: Level[];
  graph: NotionGraph;
  eyebrow: string;
  /** Across from the title: adding the domain to the favourites or taking it out (signed in only). */
  favouriteAction: ReactNode;
  /** Under the header: what is said when that did not work. */
  failure: ReactNode;
}) {
  const label = DOMAIN_LABELS[domain];
  const heading = (
    <>
      <DomainHeader
        domain={domain}
        eyebrow={eyebrow}
        level={level}
        asideBeside="title"
        aside={favouriteAction ? <div className={styles.aside}>{favouriteAction}</div> : undefined}
      />
      {failure && <div className={styles.notice}>{failure}</div>}
    </>
  );
  const others = covered.filter((l) => l !== level);
  const fullProgramme = (
    <Section
      variant="default"
      id="recul"
      title="Pour prendre du recul"
      subtitle="Voir tout le domaine."
    >
      <Prose>
        <p>
          {others.length === 0
            ? `${capitalized(label)} n'a de notions qu'en ${LEVEL_LABELS[level]} pour l'instant.`
            : `Le programme de ${label} à chacun de ses niveaux, côte à côte.`}
        </p>
      </Prose>
      <div className={styles.actions}>
        <LinkButton variant="secondary" href={domainHref(domain)}>
          Voir tout le domaine
        </LinkButton>
        {others.map((other) => (
          <LinkButton
            key={other}
            variant="invisible"
            href={domainLevelHref(domain, other)}
          >
            Passer en {LEVEL_LABELS[other]}
          </LinkButton>
        ))}
      </div>
    </Section>
  );

  const notions = programmeOf(graph.notions, graph.links, domain, level);
  const assumed = assumedBy(graph.notions, graph.links, domain, level);
  const levelLabel = LEVEL_LABELS[level];
  return (
    <>
      {heading}
      {/* The programme and what it assumes, seen together on a wide screen. */}
      <div className={styles.study}>
        <Section
          variant="default"
          id="programme"
          title="Le programme"
          subtitle={
            notions.length === 1
              ? `La notion du niveau ${levelLabel}.`
              : `Les ${notions.length} notions du niveau ${levelLabel}, chacune après celles qu'elle demande.`
          }
        >
          <Programme notions={notions} />
        </Section>
        <Section
          variant="default"
          id="prerequis"
          title="Avant de commencer"
          subtitle="Ce que ce programme suppose."
        >
          {assumed.length > 0 ? (
            <>
              <Prose>
                <p>
                  Des notions qui n'y sont pas, et sur lesquelles il s'appuie.
                </p>
              </Prose>
              {assumed.map((group) => (
                <div key={group.domain} className={styles.assumed}>
                  <Eyebrow as="h3">
                    {group.domain === domain
                      ? `${capitalized(label)}, autres niveaux`
                      : capitalized(DOMAIN_LABELS[group.domain])}
                  </Eyebrow>
                  <ul className={styles.assumedList}>
                    {group.notions.map((notion) => (
                      <li key={notion.slug}>
                        <Link
                          href={`/notions/${notion.slug}`}
                          variant="reference"
                        >
                          {notion.title}
                        </Link>{' '}
                        ({LEVEL_LABELS[notion.level]})
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          ) : (
            <Prose>
              <p>
                Ce programme ne suppose aucune notion d'un autre niveau ni d'un
                autre domaine.
              </p>
            </Prose>
          )}
        </Section>
      </div>

      <Section variant="default" id="travailler" title="Pour travailler">
        <CardGrid>
          <CardGridItem title="Lire les fiches">
            <Prose>
              <p>
                Les fiches de cours et de méthode de ce programme, dans la
                bibliothèque.
              </p>
            </Prose>
            <Link href={libraryHref(domain, level)}>Ouvrir la bibliothèque</Link>
          </CardGridItem>
          <CardGridItem title="Se repérer sur la carte">
            <Prose>
              <p>Les notions de ce programme, et ce qui les relie aux autres.</p>
            </Prose>
            <Link href={mapHref(domain, level)}>Ouvrir la carte</Link>
          </CardGridItem>
          <FocusQuiz domain={domain} level={level} />
        </CardGrid>
      </Section>
      <FocusExercises domain={domain} level={level} />
      {fullProgramme}
    </>
  );
}

/**
 * "Vérifier ce que tu as compris": a custom quiz on this domain, at this level only, the page's
 * one main action. It opens the quiz form on those criteria; its cost is said here. A visitor is
 * told what an account brings.
 */
function FocusQuiz({ domain, level }: { domain: Domain; level: Level }) {
  const { current } = useCurrentUser();
  const { pathname, search } = useLocation();
  if (current.kind === 'loading') return null;
  if (current.kind !== 'signedIn') {
    return (
      <CardGridItem title="Vérifier ce que tu as compris">
        <Prose>
          <p>
            Avec un compte et ta clé API Anthropic, un quiz de trois questions
            sur ce domaine, en {LEVEL_LABELS[level]} seulement.{' '}
            <Link href={signInPath(pathname + search)}>Se connecter</Link>
          </p>
        </Prose>
      </CardGridItem>
    );
  }
  return <SignedInFocusQuiz domain={domain} level={level} />;
}

function SignedInFocusQuiz({ domain, level }: { domain: Domain; level: Level }) {
  const { state: keyState } = useAnthropicKey();
  // A quiz may need Claude, on the student's own key: without one, say so and where to add it.
  const missingKey = keyState.kind === 'ready' && !keyState.status.present;
  return (
    <CardGridItem title="Vérifier ce que tu as compris">
      <Prose>
        <p>
          Un quiz de trois questions sur ce domaine, en {LEVEL_LABELS[level]}{' '}
          seulement. Celles que la banque a déjà sont gratuites ; les autres,
          Claude les rédige avec ta clé API Anthropic, et le quiz affiche ce
          qu'il a coûté.
        </p>
      </Prose>
      {missingKey ? (
        <Prose>
          <p>
            Il te faut d'abord ta clé.{' '}
            <Link href="/parametres/compte">Ajouter ma clé</Link>
          </p>
        </Prose>
      ) : (
        <LinkButton
          variant="primary"
          href={customQuizHref({ domains: [domain], levels: [level] })}
        >
          Composer le quiz
        </LinkButton>
      )}
    </CardGridItem>
  );
}

const FOCUS_EXERCISE_COLUMNS: DataTableColumn<ExerciseSummary>[] = [
  // The row header: the whole row leads to the exercise's page (DataTable's rowHref).
  {
    key: 'statement',
    header: 'Énoncé',
    rowHeader: true,
    cell: (e) => <MathText>{e.statement}</MathText>,
  },
];

/**
 * The exercises of the programme in focus (the bank's, for this domain at this level), one
 * statement per row, and under them the draw of a new one.
 */
function FocusExercises({ domain, level }: { domain: Domain; level: Level }) {
  const bank = useExercises();
  const exercises =
    bank.kind === 'ok'
      ? searchExercises(bank.data.exercises, {
          ...NO_LIBRARY_FILTERS,
          domains: [domain],
          levels: [level],
        })
      : null;
  return (
    <Section
      variant="default"
      id="exercices"
      title="Exercices"
      subtitle={`Ceux du niveau ${LEVEL_LABELS[level]}.`}
    >
      {bank.kind === 'loading' && (
        <div role="status" aria-label="Chargement des exercices">
          <Spinner size={24} />
        </div>
      )}
      {bank.kind !== 'loading' && !exercises && (
        <Banner
          variant="critical"
          title="Les exercices n'ont pas pu être chargés."
        />
      )}
      {exercises && exercises.length === 0 && (
        <Prose>
          <p>Aucun exercice à ce niveau pour l'instant.</p>
        </Prose>
      )}
      {exercises && exercises.length > 0 && (
        <DataTable
          caption="Exercices du programme"
          summary={`${exercises.length} exercice${exercises.length > 1 ? 's' : ''}`}
          columns={FOCUS_EXERCISE_COLUMNS}
          rows={exercises}
          rowKey={(e) => e.id}
          rowHref={(e) => `/exercice/${e.id}`}
        />
      )}
      <DrawExercise on={{ kind: 'domain', domain, level }} />
    </Section>
  );
}
