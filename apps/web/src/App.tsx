import {
  AppHeader,
  Banner,
  IconButton,
  Link,
  LinkProvider,
  Logo,
  Spinner,
} from '@terramath/ui';
import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  Navigate,
  Route,
  Link as RouterLink,
  Routes,
  useLocation,
} from 'react-router';
import styles from './App.module.css';
import { signInPath } from './auth/returnPath.ts';
import { useCurrentUser } from './auth/useCurrentUser.ts';
import { UserMenu } from './auth/UserMenu.tsx';
import { DiscoveryDrawPage, DiscoveryPage } from './pages/DiscoveryPage.tsx';
import { DomainPage } from './pages/DomainPage.tsx';
import { DomainsPage } from './pages/DomainsPage.tsx';
import { LemonPage } from './pages/lemon/LemonPage.tsx';
import { LibraryPage } from './pages/LibraryPage.tsx';
import { NotionMapPage } from './pages/NotionMapPage.tsx';
import { ExercisePage } from './pages/ExercisePage.tsx';
import { NotionPage } from './pages/NotionPage.tsx';
import { QuizPage } from './pages/QuizPage.tsx';
import { ExercisesPage } from './pages/ExercisesPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SignInPage } from './pages/SignInPage.tsx';
import { RouterAnchor } from './routing/RouterAnchor.tsx';
import { WelcomeDialog } from './student/WelcomeDialog.tsx';
import { DisplayDialog } from './theme/DisplayDialog.tsx';
import { useDisplayPreferences } from './theme/useDisplayPreferences.ts';

function Loading() {
  return (
    <div className={styles.loading} role="status" aria-label="Chargement">
      <Spinner size={24} />
    </div>
  );
}

/** The index of the domains moved to "/": old links keep their level (`?niveau=`). */
function DomainsRedirect() {
  const { search } = useLocation();
  return <Navigate to={{ pathname: '/', search }} replace />;
}

/**
 * Pages for signed-in users only: signed-out visitors are sent to the sign-in page, which
 * brings them back here once signed in.
 */
function RequireSession({ children }: { children: ReactNode }) {
  const { current } = useCurrentUser();
  const { pathname, search } = useLocation();
  if (current.kind === 'loading') return <Loading />;
  return current.kind === 'signedIn' ? (
    children
  ) : (
    <Navigate to={signInPath(pathname + search)} replace />
  );
}

export function App() {
  const display = useDisplayPreferences();
  const [displayOpen, setDisplayOpen] = useState(false);
  const openDisplay = () => setDisplayOpen(true);
  const { current, expired } = useCurrentUser();
  const { pathname, search } = useLocation();
  const signedIn = current.kind === 'signedIn';
  const visitor = current.kind === 'visitor';
  // The home page and discovery invite a visitor to sign up, next to "Se connecter".
  const offerSignUp =
    visitor &&
    (pathname === '/' ||
      pathname === '/decouverte' ||
      pathname.startsWith('/decouverte/'));
  // The library and the domains are in the bar for everyone, on every page; a signed-in user
  // also finds the map and the exercises there. A visitor finds the map, the exercises and the
  // lemon page there on the public pages; a signed-in user finds the lemon page in the account
  // menu.
  const publicPage =
    ['/', '/citron', '/carte', '/bibliotheque', '/exercices', '/quiz'].includes(pathname) ||
    pathname.startsWith('/domaines') ||
    pathname.startsWith('/exercice/') ||
    pathname.startsWith('/notions/');
  const showVisitorNav = visitor && publicPage;

  // Everyone finds the logo there, leading home to the index of the domains.
  const start = (
    <RouterLink to="/" aria-label="TerraMath, accueil">
      {/* With the centre links, only the lemon on a phone: the bar would be too crowded. */}
      <Logo wordmark="wide" />
    </RouterLink>
  );

  return (
    <LinkProvider component={RouterAnchor}>
      <AppHeader
        start={start}
        center={
          <>
            <Link
              variant="nav"
              href="/"
              current={pathname === '/'}
            >
              Les domaines
            </Link>
            <Link
              variant="nav"
              href="/bibliotheque"
              current={pathname === '/bibliotheque'}
            >
              La bibliothèque
            </Link>
            {/* The map sits with the other study pages: always for a signed-in user, on the
                public pages for a visitor. */}
            {(signedIn || showVisitorNav) && (
              <Link variant="nav" href="/carte" current={pathname === '/carte'}>
                La carte
              </Link>
            )}
            {(signedIn || showVisitorNav) && (
              <Link
                variant="nav"
                href="/exercices"
                current={pathname === '/exercices' || pathname === '/quiz'}
              >
                Les exercices
              </Link>
            )}
            {showVisitorNav && (
              <Link
                variant="nav"
                href="/citron"
                current={pathname === '/citron'}
              >
                Le citron
              </Link>
            )}
          </>
        }
        end={
          <>
            <IconButton
              aria-label="Affichage"
              icon={<Eye size={20} strokeWidth={1.75} aria-hidden="true" />}
              onClick={openDisplay}
            />
            {/* On the sign-in page itself, "Se connecter" would lead nowhere. */}
            {pathname !== '/connexion' && <UserMenu signUp={offerSignUp} />}
          </>
        }
      />
      <DisplayDialog
        open={displayOpen}
        onClose={() => setDisplayOpen(false)}
        preferences={display.preferences}
        system={display.system}
        onChange={display.update}
        onReset={display.reset}
      />
      {/* A session that ended on its own: the page stays as it was, and signing in again leads
          back to it. Not on the sign-in page, which is already the answer. */}
      {expired && pathname !== '/connexion' && (
        <div className={styles.notice}>
          <Banner
            variant="warning"
            title="Ta session a expiré."
            action={
              <Link href={signInPath(pathname + search)} tone="inherit">
                Se reconnecter
              </Link>
            }
          >
            Reconnecte-toi pour reprendre où tu en étais.
          </Banner>
        </div>
      )}
      {/* A student's first sign-in: asks their level, once per browser. */}
      {signedIn && <WelcomeDialog />}
      <Routes>
        {/* Home, for everyone: the index of the domains. */}
        <Route path="/" element={<DomainsPage />} />
        <Route path="/connexion" element={<SignInPage />} />
        {/* The exercises page, public, in two tabs: the bank, and one's quizzes. */}
        <Route path="/exercices" element={<ExercisesPage tab="bank" />} />
        <Route path="/quiz" element={<ExercisesPage tab="quizzes" />} />
        {/* The quiz list was "le registre": old links still land on it. */}
        <Route path="/registre" element={<Navigate to="/quiz" replace />} />
        {/* Discovery mode: open to everyone, signed in or not. */}
        <Route path="/decouverte" element={<DiscoveryDrawPage />} />
        <Route path="/decouverte/:slug" element={<DiscoveryPage />} />
        {/* The lemon as a mathematical object: open to everyone. */}
        <Route path="/citron" element={<LemonPage />} />
        {/* The notions and their links, as a map: open to everyone. */}
        <Route path="/carte" element={<NotionMapPage />} />
        <Route path="/bibliotheque" element={<LibraryPage />} />
        <Route path="/notions/:slug" element={<NotionPage />} />
        <Route path="/exercice/:questionId" element={<ExercisePage />} />
        <Route path="/domaines" element={<DomainsRedirect />} />
        <Route path="/domaines/:domain" element={<DomainPage />} />
        {/* A quiz by its slug: public, so it can be shared (its owner sees more). */}
        <Route path="/quiz/:slug" element={<QuizPage />} />
        {/* The usage page moved into the settings. */}
        <Route
          path="/consommation"
          element={<Navigate to="/parametres/consommation" replace />}
        />
        {/* One address per section (/parametres/profil, /parametres/compte); /parametres leads
            to the first. */}
        <Route
          path="/parametres/:section?"
          element={
            <RequireSession>
              <SettingsPage onOpenDisplay={openDisplay} />
            </RequireSession>
          }
        />
      </Routes>
    </LinkProvider>
  );
}
