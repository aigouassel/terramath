import { ChevronLeft, CircleUserRound, Moon, Search } from "lucide-react";
import preview from "../../../.storybook/preview.tsx";
import { LinkButton } from "../Button/Button.tsx";
import { Link } from "../Link/Link.tsx";
import { IconButton } from "../IconButton/IconButton.tsx";
import { Logo } from "../Logo/Logo.tsx";
import { AppHeader } from "./AppHeader.tsx";

const meta = preview.meta({
  title: "Mise en page/AppHeader",
  component: AppHeader,
  parameters: { layout: "fullscreen" },
});

const themeButton = <IconButton aria-label="Passer au thème sombre" icon={<Moon size={20} strokeWidth={1.75} />} />;

export const SignedIn = meta.story({
  name: "Connecté",
  args: {
    start: (
      <a href="#registre" aria-label="TerraMath, registre">
        <Logo />
      </a>
    ),
    end: (
      <>
        {themeButton}
        <IconButton aria-label="Menu du compte" icon={<CircleUserRound size={22} strokeWidth={1.75} />} />
      </>
    ),
  },
});

export const Visitor = meta.story({
  name: "Visiteur",
  args: {
    start: <Logo />,
    end: (
      <>
        {themeButton}
        <LinkButton variant="primary" href="#inscription">
          Créer un compte
        </LinkButton>
      </>
    ),
  },
});

export const Back = meta.story({
  name: "Retour",
  args: {
    start: (
      <a href="#registre">
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        Registre
      </a>
    ),
    end: themeButton,
  },
});

export const VisitorWithNavigation = meta.story({
  name: "Visiteur, avec navigation",
  args: {
    start: <Logo wordmark="wide" />,
    center: (
      <Link variant="nav" href="#citron">
        Le citron
      </Link>
    ),
    end: (
      <>
        {themeButton}
        <LinkButton variant="primary" href="#inscription">
          Créer un compte
        </LinkButton>
      </>
    ),
  },
});

const navigation = (
  <>
    <Link variant="nav" href="#domaines" current>
      Les domaines
    </Link>
    <Link variant="nav" href="#bibliotheque">
      La bibliothèque
    </Link>
    <Link variant="nav" href="#carte">
      La carte
    </Link>
    <Link variant="nav" href="#exercices">
      Les exercices
    </Link>
  </>
);

const accountButtons = (
  <>
    {themeButton}
    <IconButton aria-label="Menu du compte" icon={<CircleUserRound size={22} strokeWidth={1.75} />} />
  </>
);

const signedInWithNavigation = {
  start: (
    <a href="#accueil" aria-label="TerraMath, accueil">
      <Logo wordmark="wide" />
    </a>
  ),
  center: navigation,
  end: accountButtons,
};

export const SignedInWithNavigation = meta.story({
  name: "Connecté, avec navigation",
  args: signedInWithNavigation,
});

export const BurgerMenu = meta.story({
  name: "Téléphone : menu burger",
  parameters: {
    docs: {
      description: {
        story:
          "Sous 720 px, une barre avec un `center` replie `center` et `end` dans un panneau sous la barre, ouvert par le bouton « Menu ». Échap, un clic hors de la barre ou un lien suivi le referment.",
      },
    },
  },
  globals: { viewport: { value: "mobile1" } },
  args: signedInWithNavigation,
});

export const WithSearch = meta.story({
  name: "Avec la recherche",
  args: {
    start: <Logo wordmark="wide" />,
    center: (
      <>
        <Link variant="nav" href="#domaines" current>
          Les domaines
        </Link>
        <Link variant="nav" href="#bibliotheque">
          La bibliothèque
        </Link>
      </>
    ),
    // The magnifier that opens a SearchPalette, first of the buttons on the right.
    end: (
      <>
        <IconButton aria-label="Rechercher" aria-keyshortcuts="Meta+K Control+K" icon={<Search size={20} strokeWidth={1.75} />} />
        {themeButton}
        <IconButton aria-label="Menu du compte" icon={<CircleUserRound size={22} strokeWidth={1.75} />} />
      </>
    ),
  },
});
