import { Banner, EmptyState, LinkButton, Page, Spinner } from '@terramath/ui';
import { SearchX } from 'lucide-react';
import { useParams } from 'react-router';
import { ByAccount } from '../auth/ByAccount.tsx';
import { StudentExercise } from '../exercises/StudentExercise.tsx';
import { useExercise } from '../exercises/useExercise.ts';
import { VisitorExercise } from '../exercises/VisitorExercise.tsx';
import styles from './ExercisePage.module.css';

/**
 * The page of an exercise (/exercice/:questionId), open to everyone: a verified question of the
 * bank. It loads the exercise, then hands it to the view of whoever is reading: a visitor's
 * (`VisitorExercise`) or a signed-in student's (`StudentExercise`).
 */
export function ExercisePage() {
  const { questionId = '' } = useParams();
  const state = useExercise(questionId);

  if (state.kind === 'loading') {
    return (
      <div
        className={styles.status}
        role="status"
        aria-label="Chargement de l'exercice"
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
        title="Cet exercice n'existe pas."
        action={<LinkButton href="/">Voir les domaines</LinkButton>}
      >
        Le lien est peut-être incomplet, ou l'exercice a été retiré de la
        banque.
      </EmptyState>
    );
  }
  if (state.kind === 'error') {
    return (
      <Page>
        <Banner variant="critical" title="L'exercice n'a pas pu être chargé.">
          {state.message}
        </Banner>
      </Page>
    );
  }

  return (
    <ByAccount
      visitor={<VisitorExercise exercise={state.data} />}
      signedIn={<StudentExercise exercise={state.data} />}
    />
  );
}
