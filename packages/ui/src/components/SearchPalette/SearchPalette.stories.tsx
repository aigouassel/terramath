import { useState } from "react";
import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview.tsx";
import { Link } from "../Link/Link.tsx";
import { Tag } from "../Tag/Tag.tsx";
import { Search } from "lucide-react";
import { IconButton } from "../IconButton/IconButton.tsx";
import { SearchPalette, type SearchGroup } from "./SearchPalette.tsx";

const meta = preview.meta({
  title: "Composants/SearchPalette",
  component: SearchPalette,
  parameters: {
    docs: {
      description: {
        component:
          "Une recherche dans une fenêtre modale (`<dialog>` natif) : le champ en haut, les propositions dessous, par groupe. Le champ est une combobox ARIA : les flèches parcourent les propositions sans quitter le champ, Entrée suit celle choisie, ou appelle `onSubmit` (la page de tous les résultats) quand aucune ne l’est. Échap ou un clic sur le fond la ferment. Chaque proposition est un lien de l’app (`LinkProvider`) : la palette ne connaît pas le routeur, ni ce qu’on cherche. `status` dit ce qui remplace les propositions (aucun résultat, une erreur), annoncé aux lecteurs d’écran. Dans l’en-tête, une loupe (`IconButton`) l’ouvre.",
      },
      // A modal blocks the page it opens in: in Docs, each story gets its own iframe.
      story: { inline: false, height: "560px" },
    },
  },
});

const GROUPS: SearchGroup[] = [
  {
    label: "Notions",
    options: [
      { id: "n1", href: "#espaces-prehilbertiens", title: "Espaces préhilbertiens et euclidiens", meta: "Algèbre linéaire · L1–L2", leading: <Tag tone="algebra">Notion</Tag> },
      { id: "n2", href: "#holder", title: "Inégalités de Hölder et de Minkowski", meta: "Analyse fonctionnelle · M1", leading: <Tag tone="analysis">Notion</Tag> },
    ],
  },
  {
    label: "Fiches",
    options: [
      { id: "s1", href: "#fiche-1", title: "Inégalité de Cauchy-Schwarz", meta: "Fiche de cours · Espaces préhilbertiens et euclidiens" },
      { id: "s2", href: "#fiche-2", title: "Appliquer Cauchy-Schwarz à deux vecteurs bien choisis", meta: "Fiche méthode · Espaces préhilbertiens et euclidiens" },
      { id: "s3", href: "#fiche-3", title: "Inégalité de Cauchy-Schwarz", meta: "Fiche de cours · Inégalités de Hölder et de Minkowski" },
    ],
  },
];

function Demo({ initialQuery, groups, loading, status }: { initialQuery: string; groups: SearchGroup[]; loading?: boolean; status?: string }) {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  return (
    <>
      <IconButton
        aria-label="Rechercher"
        aria-keyshortcuts="Meta+K Control+K"
        icon={<Search size={20} strokeWidth={1.75} aria-hidden="true" />}
        onClick={() => setOpen(true)}
      />
      <SearchPalette
        open={open}
        onClose={() => setOpen(false)}
        label="Rechercher dans TerraMath"
        placeholder="Une notion, un théorème, une méthode…"
        query={query}
        onQueryChange={setQuery}
        groups={groups}
        loading={loading ?? false}
        {...(status ? { status } : {})}
        footer={
          <Link href={`#recherche?q=${encodeURIComponent(query)}`} tone="muted">
            Voir tous les résultats
          </Link>
        }
      />
    </>
  );
}

export const Results = meta.story({
  name: "Avec des propositions",
  render: () => <Demo initialQuery="cauchy schw" groups={GROUPS} />,
  play: async ({ canvasElement, userEvent, step }) => {
    // The palette is rendered in <body>, outside the story's canvas.
    const body = canvasElement.ownerDocument.body;
    const canvas = within(body);
    const field = canvas.getByRole("combobox", { name: "Rechercher dans TerraMath" });
    const options = canvas.getAllByRole("option");

    await step("The field has the focus, and no proposal is chosen", async () => {
      await expect(field).toHaveFocus();
      await expect(field).not.toHaveAttribute("aria-activedescendant");
    });

    await step("The arrows move through the proposals, across the groups, the focus staying in the field", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await expect(options[0]).toHaveAttribute("aria-selected", "true");
      await expect(field).toHaveAttribute("aria-activedescendant", options[0]!.id);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      await expect(options[2]).toHaveAttribute("aria-selected", "true");
      await expect(field).toHaveFocus();
      // From the first, up goes round to the last.
      await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
      await expect(options.at(-1)).toHaveAttribute("aria-selected", "true");
    });

    await step("Escape closes the palette", async () => {
      await userEvent.keyboard("{Escape}");
      await expect(body.querySelector("dialog")).not.toHaveAttribute("open");
    });
  },
});

export const Loading = meta.story({
  name: "En cours",
  render: () => <Demo initialQuery="cauchy" groups={[]} loading status="Recherche…" />,
});

export const NoResult = meta.story({
  name: "Aucun résultat",
  render: () => <Demo initialQuery="zorglub" groups={[]} status="Aucune notion ni fiche ne contient « zorglub »." />,
});
