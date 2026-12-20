import type { Exercise } from "@terramath/sdk";
import { Breadcrumb, Link, PageTitle, Section, Tag } from "@terramath/ui";
import type { ReactNode } from "react";
import { DOMAIN_LABELS, LEVEL_LABELS } from "../i18n/labels.ts";
import { Md } from "../math/Md.tsx";
import { capitalized } from "../notions/filters.ts";
import { domainTone } from "../quiz/domainColors.ts";
import { References, Solution } from "../quiz/Solution.tsx";
import styles from "./ExerciseParts.module.css";

/*
 * The parts of an exercise's page that every reader sees alike. None of them knows who is
 * reading: each view of the page (visitor, student) puts them together its own way.
 */

/** The breadcrumb, the title with the domain and level tags, then the notions in a discreet line. */
export function ExerciseHeader({ exercise }: { exercise: Exercise }) {
  return (
    <>
      <Breadcrumb
        items={[
          { label: "Domaines", href: "/" },
          { label: capitalized(DOMAIN_LABELS[exercise.domain]), href: `/domaines/${exercise.domain}` },
          { label: "Exercice" },
        ]}
      />
      <div className={styles.title}>
        <PageTitle>Exercice</PageTitle>
        <Tag tone={domainTone(exercise.domain)}>{DOMAIN_LABELS[exercise.domain]}</Tag>
        <Tag>{LEVEL_LABELS[exercise.level]}</Tag>
      </div>
      {exercise.notions.length > 0 && <NotionLine exercise={exercise} />}
    </>
  );
}

/**
 * The notions the exercise touches, in one discreet line above the statement; a notion of another
 * level or domain says which, in plain text.
 */
function NotionLine({ exercise }: { exercise: Exercise }) {
  return (
    <p className={styles.notions}>
      {exercise.notions.length > 1 ? "Notions : " : "Notion : "}
      {exercise.notions.map((n, i) => {
        const other = [
          n.level !== exercise.level ? LEVEL_LABELS[n.level] : null,
          n.domain !== exercise.domain ? DOMAIN_LABELS[n.domain] : null,
        ].filter((x) => x !== null);
        return (
          <span key={n.slug}>
            {i > 0 && ", "}
            <Link href={`/notions/${n.slug}`} tone="inherit">
              {n.title}
            </Link>
            {other.length > 0 && ` (${other.join(", ")})`}
          </span>
        );
      })}
    </p>
  );
}

export function ExerciseStatement({ exercise }: { exercise: Exercise }) {
  return (
    <Section variant="default" title="Énoncé">
      <Md>{exercise.statement}</Md>
    </Section>
  );
}

/**
 * The reference solution, folded unless the view says otherwise (`expanded`); `children` follow
 * it, inside the section.
 */
export function ExerciseSolution({
  exercise,
  expanded,
  onExpandedChange,
  children,
}: {
  exercise: Exercise;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <Section variant="default" title="Corrigé">
      <Solution
        reveal={exercise}
        withReferences={false}
        expanded={expanded}
        onExpandedChange={onExpandedChange}
      />
      {children}
    </Section>
  );
}

/** The readings, a section of the page, visible whether the solution is folded or not. */
export function ExerciseReadings({ exercise }: { exercise: Exercise }) {
  return <References reveal={exercise} placement="page" />;
}
