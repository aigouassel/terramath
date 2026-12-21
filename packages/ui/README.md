# @terramath/ui

Le design system de TerraMath, direction « Carnet » : une page calme et scolaire, les mots de l'élève à l'encre bleue, les énoncés en texte de lecture.

La maquette d'origine (Claude Design) contient les écrans, les tokens et les composants : [TerraMath — direction visuelle](https://claude.ai/artifact/6VV1HjYJNNaQrRM8C2DdzX). Claude Design travaille aujourd'hui à partir d'une copie de ce package, l'artefact [TerraMath — Carnet](https://claude.ai/artifact/Fjo2Lhk1dGCcNd3Zi5Bdm9) : voir [Synchronisation avec Claude Design](#synchronisation-avec-claude-design).

## Storybook

```zsh
pnpm storybook          # http://localhost:6006 (depuis la racine du monorepo)
pnpm build-storybook    # build statique dans packages/ui/storybook-static
```

- **En ligne** : https://aigouassel.github.io/terramath/, republié par `.github/workflows/storybook.yml` quand la CI d'un push sur `main` est verte et que ce package (ou les dépendances) a changé depuis la version en ligne.

- **Thème** : le bouton de thème de la barre d'outils (Clair / Sombre) pose `data-theme` sur `<html>`, comme l'app.
- **Accessibilité** : l'onglet *Accessibility* lance axe sur chaque story ; une violation compte comme une erreur.
- **Introduction** : la page d'accueil (`src/Introduction.stories.tsx`), construite avec le DS lui-même : aperçu, principes, rubriques et utilisation. Storybook ouvre la première entrée de la barre latérale ; `storySorts` (`.storybook/main.ts`) la place en tête et fixe l'ordre des rubriques.
- **Rubriques** : *Fondations* (tokens lus en direct), *Composants*, *Composites* (blocs de contenu assemblés, pour le quiz et la lecture), *Carte* (la carte des notions : un guide des niveaux de vue et des effets, `TerraMap`, puis *Lieu*, une page sur la fiche d'un lieu, `PlaceSheet`, et *Filtres*, le panneau `MapFilters`), *Mise en page* (la structure d'un écran : page, en-tête, sections, sommaire), *Exemples* (un écran entier assemblé avec le DS seul).
- **Barre latérale** : seules *Fondations*, *Carte* et *Exemples* sont ouvertes au chargement, les autres rubriques sont repliées (`sidebar.collapsedRoots` dans `.storybook/manager.ts`). Storybook ne connaît que la liste des rubriques repliées : une nouvelle rubrique doit y être ajoutée pour démarrer fermée.
- **Tests de stories** : `pnpm test:storybook` (addon `@storybook/addon-vitest`, config `vitest.storybook.config.ts`) lance dans Chromium les stories qui portent le tag `map`, aujourd'hui les trois pages de la rubrique *Carte*. Chacune doit s'afficher, réussir sa fonction `play` (les interactions : survoler une notion, lire sa fiche, changer le niveau du lecteur) et passer axe sans violation. Pour couvrir une autre story, lui donner le tag `map` (ou élargir `tags.include` dans la config) et lui écrire un `play`. Il n'est pas dans `pnpm test`, qui reste sans navigateur. Première fois sur une machine : `pnpm --filter @terramath/ui exec playwright install chromium --only-shell`.
- **Tests unitaires** : `pnpm test --project ui`, pour la logique pure du design system (disposition de la carte, niveaux de zoom, notions montrées de loin, coupure des libellés).

## Utilisation

Le package est consommé **en sources TypeScript**, comme `@terramath/sdk` : Vite compile les `.tsx` et les CSS Modules du DS avec ceux de l'app, sans étape de build.

```tsx
// main.tsx, une seule fois
import "@terramath/ui/styles.css";

// n'importe où
import { Button, Tag, Conversation } from "@terramath/ui";
```

`styles.css` charge les polices auto-hébergées (Fontsource), les tokens et quelques règles de base (`body`, focus visible, `prefers-reduced-motion`).

### Thème et préférences d'affichage

Les tokens clairs sont sur `:root`, les sombres sous `[data-theme="dark"]`. C'est à l'app de poser les attributs sur `<html>`, en suivant le système quand le lecteur n'a rien imposé :

| Attribut | Effet |
|---|---|
| `data-theme="dark"` | thème sombre (`light` sinon) |
| `data-contrast="more"` | textes secondaires plus foncés, filets plus visibles (bordure forte ≥ 3:1), liens de référence soulignés |
| `data-motion="reduce"` | durées à 0, animations coupées (en plus de `prefers-reduced-motion`, que le DS suit seul) |
| `data-text-size="small"` / `"large"` / `"x-large"` | toute l'échelle typographique ×0,875 / ×1,125 / ×1,25, via `--text-scale` |
| `data-palette="cvd"` | couleurs des domaines lisibles en daltonisme |

Ce sont des **adaptations**, pas des simulations : aucune ne reproduit une déficience (contrairement aux filtres de vision de l'addon a11y, outils de conception). La palette `cvd` ne compte pas sur la teinte seule : les fonds des domaines diffèrent aussi en clarté. Simulés en deutéranopie, protanopie et tritanopie (Machado 2009), les deux plus proches restent à ≥ 0,064 en OKLab (clair) et ≥ 0,078 (sombre), contre 0,001 pour la palette par défaut ; le texte tient ≥ 4,5:1 sur son fond. `prefersReducedMotion()` (`utils/motion.ts`) lit le système et l'attribut, pour ce qui bouge en JS (défilement doux).

**Dans Storybook**, quatre menus de la barre d'outils, à côté du thème, posent ces attributs sur `<html>` : *Contraste*, *Taille du texte*, *Palette*, *Animations*. Chaque story se vérifie ainsi sous chaque réglage, et les pages *Fondations* (valeurs lues en direct) suivent. *Fondations/Couleurs* montre aussi les deux palettes de domaines côte à côte : la palette `cvd` s'active sur `<html>` ou sur n'importe quel élément (`<div data-palette="cvd">`). Pour contrôler qu'elle reste lisible, combiner *Palette daltonisme* et un filtre de vision de l'onglet *Accessibility* : la simulation y sert d'outil de vérification.

### Fenêtre modale

`Dialog` repose sur l'élément natif `<dialog>` ouvert avec `showModal()` : le navigateur garde le focus dedans, rend la page inerte, ferme sur Échap et rend le focus au bouton d'ouverture. Un clic sur le fond ferme aussi. Le titre (visible) la nomme ; `description` est lue avec lui ; `footer` reçoit les actions. `width="wide"` (800 px) pour une modale en colonnes. Sa bordure fait 3 px, en `--color-border-strong`, comme le trait d'une `Section`. Elle se **déplace** en tirant son en-tête (événements pointeur : souris, stylet, doigt) : chaque mouvement est borné pour que la modale reste entière dans la fenêtre, une fenêtre qui rétrécit la ramène dedans, et elle revient au centre à chaque ouverture. Les boutons de l'en-tête (fermer) ne lancent pas de déplacement ; `draggable={false}` la fixe. Le déplacement est un confort, jamais nécessaire : rien n'est réservé à la souris.

`SearchPalette` est une recherche dans une modale, sur le même `<dialog>` natif, placée près du haut de l'écran pour que le champ ne bouge pas quand les propositions s'allongent. Le champ est une **combobox ARIA** : les flèches parcourent les propositions, groupe après groupe, sans que le focus quitte le champ (`aria-activedescendant`) ; Entrée suit la proposition choisie, ou appelle `onSubmit` quand aucune ne l'est (la page de tous les résultats) ; Échap ou un clic sur le fond ferment. Chaque proposition (`SearchOption` : `title`, `meta`, `leading`, `href`) est un lien de l'app, rendu par le `LinkProvider` : la palette ne sait ni ce qu'on cherche ni comment on navigue. `status` remplace les propositions quand il n'y en a pas (« Aucun résultat », une erreur) et s'annonce aux lecteurs d'écran ; `loading` met une roue dans le champ. La proposition choisie a un fond enfoncé et une barre à gauche : pas la couleur seule. `SearchButton` l'ouvre depuis l'en-tête : dessiné comme un champ, avec le raccourci (`shortcut`, à doubler par `aria-keyshortcuts`) ; sous 1080 px, il se réduit à son icône, son libellé caché à la vue seulement, pour le nommer encore.

`SegmentedControl` accepte un `label` visible et un `hint` : il devient un champ de réglage (libellé et aide lus avec le groupe). `Switch` est le réglage oui / non : libellé et aide à gauche, interrupteur (`role="switch"`, `aria-checked`) à droite, cible de 44 px ; un clic sur le libellé bascule aussi, et allumé / éteint se distinguent par la position et le remplissage du curseur. La modale « Affichage » de l'app combine les deux.

### Logo

Le symbole est le « citron troué » (version Volume de la maquette). Les mathématiques derrière ce citron sont racontées dans [docs/citron-mathematique.md](../../docs/citron-mathematique.md). Il existe en trois formes :

- `LemonMark` : le symbole seul, aux tailles d'interface ; `Logo` : le symbole et le mot « TerraMath » (en-tête).
- `AnimatedLogo` : le citron qui se construit (compas, trou, puis somme de Riemann), cycle de 12 s en boucle, pour un hero (l'app ne l'affiche plus depuis le retrait de la landing page). Décoratif par défaut, une `label` en fait une image. Avec `prefers-reduced-motion`, il s'affiche fini, sans mouvement.
  Posé en décor derrière un texte, il prend l'opacité `--opacity-decor` (0,6 en clair, 0,92 en sombre, où le papier foncé l'éteint davantage).
- `apps/web/public/favicon.svg` : le même dessin pour l'onglet. Un fichier statique ne lit pas les tokens : ses couleurs y sont recopiées, à mettre à jour si les tokens `--color-lemon*` changent.

### Barre du haut

`AppHeader` a quatre emplacements : `start` (logo ou lien retour), `search` (un `SearchButton`, facultatif), `center` (navigation, facultatif) et `end` (thème, compte). `search` suit `start`, dans la même colonne : il ne se replie jamais dans le menu burger, et sur un téléphone il passe à droite de la barre, à côté du burger. Sa largeur et ses espacements sont **les mêmes sur toutes les pages** : ceux de la colonne la plus large, `Page width="wider"` (`--measure-wider`, 1200 px), quelle que soit la colonne de la page en dessous : le logo et les boutons ne bougent pas d'une page à l'autre. Il n'y a donc pas de prop de largeur. Avec un `center`, la barre passe en grille `1fr auto 1fr` : les liens du milieu sont centrés sur la barre quelle que soit la largeur des côtés, et un côté trop large pour sa moitié grandit plutôt que de recouvrir le centre. Les liens du centre sont des `Link variant="nav"` (voir *Liens*).

Sur téléphone (sous 720 px), une barre qui a un `center` replie `center` et `end` dans un **menu burger** : un bouton « Menu » à droite ouvre un panneau sous la barre, les liens l'un sous l'autre, les boutons de `end` en dessous, alignés à droite (un menu de compte s'y ouvre vers la gauche, dans l'écran). Échap (qui rend le focus au bouton), un clic hors de la barre ou un lien suivi le referment. Les emplacements ne sont rendus qu'une fois, quelle que soit la largeur : sur grand écran, le panneau n'est pas une boîte (`display: contents`), et ses deux emplacements restent les cases de la grille. Une barre sans `center` n'a pas de burger : `end` reste dans la barre. Sous 544 px, `<Logo wordmark="wide" />` ne garde que le citron (le mot reste lu par les lecteurs d'écran).

### Liens

Trois rôles, une prop `variant` de `Link` (décrits dans *Composants/Link*) :

| Rôle | `variant` | Usage | Rendu |
|---|---|---|---|
| Dans le texte | `inline` (défaut) | au fil d'une phrase : bandeau, paragraphe | souligné ; `tone` `default`, `inherit`, `muted` |
| Navigation | `nav` | entrée d'une barre (centre de l'`AppHeader`) | texte nu, souligné au survol et sur la page courante (`current`) ; `size` `sm` / `md` / `lg` = rôles ui / ui-lg / lead |
| Référence | `reference` | lien autonome : liste de références | bleu (`--color-link`), souligné au survol et au focus |

- Une adresse externe (http, https) ajoute la flèche ↗, `target="_blank"` et `rel="noopener"`, quel que soit le rôle ; `external` ne sert qu'à forcer l'un ou l'autre.
- **Pourquoi la référence ne va jamais dans une phrase.** Un lien distingué par la seule couleur doit contraster à 3:1 avec le texte autour (WCAG 1.4.1). En clair, `--color-link` y parvient ; en sombre, aucun bleu ne tient à la fois 4,5:1 sur le fond et 3:1 avec le texte clair. Au fil d'une phrase, on prend donc `inline`.
- Un bouton qui ressemble à un lien et agit sur place est un `TextButton` (`disabled` quand l'action ne changerait rien : atténué, sans soulignement) ; un lien qui ressemble à un bouton, un `LinkButton`.
- Dans une carte ou un panneau, un groupe se nomme par un `Eyebrow` (une petite étiquette en capitales, « PRÉREQUIS »), pas par un `SectionTitle`, qui reste l'intertitre d'une page. `as` en fait un titre (`h2` à `h4`) quand il nomme ce qui suit.
- `Button` et `LinkButton` ont deux tailles : `md` par défaut, et `sm` (`size="sm"`), plus bas et moins large, pour une action posée à côté d'un titre ou dans une ligne dense. Seul le dessin rétrécit : la cible tactile reste haute de 44 px.

### Liens et routeur

Le DS ne connaît pas React Router. Les composants qui naviguent (`Link`, `LinkButton`, `RegistryRow`, `IndexCard`, `DropdownItem`) dessinent un `<a>` par défaut ; l'app fournit son composant de lien une fois, à la racine :

```tsx
import { Link as RouterLink } from "react-router";
import { LinkProvider, type LinkComponentProps } from "@terramath/ui";

function RouterAnchor({ href, ...rest }: LinkComponentProps) {
  return <RouterLink to={href} {...rest} />;
}

<LinkProvider component={RouterAnchor}>{app}</LinkProvider>;
```

### Sections de page

`Section` est une section de page : un `SectionTitle`, puis ses blocs empilés (`gap` `--space-3`). Son `variant` est obligatoire. `study` est la section d'une fiche (cours, méthode, article) : il est réservé à ce qui se rédige pour être étudié, comme `Statement` et `Proof`, et son titre garde le rôle `section-title`. `default` est une partie de toute autre page : son titre prend le rôle `part-title`, une taille au-dessus (`SectionTitle size="part"`), et il accepte un `subtitle`, une phrase sous le titre (rôle `body`, en retrait) qui décrit la section (`aria-describedby`). Les deux portent le même trait et la même ancre. Elle se nomme d'après son titre (`aria-labelledby`, `id` généré s'il n'est pas fourni), prend `--space-2` au-dessus et en dessous (qui s'ajoutent au `gap` de la page), et laisse `--space-2` de plus sous le titre qu'entre les blocs. Un trait de 3 px à gauche (`--color-border-strong`, contenu décalé de `--space-4`) en montre le début et la fin ; une `ReferenceList placement="page"` reprend le même trait. Son titre porte une **ancre** (`SectionTitle anchor`) : un « # » visible au survol, au focus clavier et toujours sur écran tactile ; un clic fait défiler jusqu'au titre, met l'ancre dans l'adresse sans nouvelle entrée d'historique, copie le lien et annonce « Lien copié » (`role="status"`). Le « # » est à côté du `<h2>`, pas dedans, pour que le nom du titre (et de la section) reste le titre seul. Le sommaire et l'ancre partagent la même navigation (`utils/goToHeading.ts`). Son `id` est l'ancre que vise un `TableOfContents`.

### Sommaire flottant

`TableOfContents` est le sommaire d'une page longue, à la manière de Notion : un rail de tirets flotte sur la droite (un tiret par titre, celui en cours plus marqué), et la liste s'ouvre au survol **ou au focus clavier**. Il ne s'affiche qu'à partir de 1200 px, là où la colonne de lecture laisse de la place.

```tsx
<TableOfContents items={[{ id: "volume", label: "Volume" }, { id: "angle", label: "Angle", level: 3 }]} />
```

- Chaque `id` est celui du **titre** visé (pas de sa section) : au clic, la page défile jusqu'à lui (sans animation avec `prefers-reduced-motion`), l'ancre passe dans l'URL sans nouvelle entrée d'historique (`history.state` est conservé pour le routeur), et le focus va sur le titre.
- Le titre en cours suit le défilement : le dernier passé au-dessus du premier quart de la fenêtre, ou le dernier de tous en bas de page. `activeId` l'impose (stories).
- `SectionTitle` et le titre de `ReferenceList` prennent un `scroll-margin-top`, pour qu'un titre atteint par une ancre ne colle pas au bord. `ReferenceList` accepte un `headingId` pour figurer au sommaire. Quand la liste est une section de la page (« Pour aller plus loin » sur la page du citron), `placement="page"` lui donne un `SectionTitle`, à la taille des autres intertitres.

Fermé, le panneau est seulement transparent : ses liens restent focusables, et y entrer avec Tab l'ouvre.

### Énoncés

`Statement` encadre un énoncé (définition, proposition, théorème) : une carte en creux, dont **tout le texte est à l'encre bleue** (`--color-ink`), formules comprises. L'app lui passe le contenu déjà rendu (Markdown et LaTeX dans un `Prose`) ; la couleur ne se règle pas depuis l'app.

`Proof` replie une preuve sous son énoncé : une `SolutionBox` qui garde elle-même son état (`defaultExpanded` pour l'ouvrir d'emblée). Le titre visible (« Preuve ») vient de l'app, et `label` distingue les preuves d'une page pour les lecteurs d'écran (« Preuve de l'angle des pointes »).

### Grille de cartes

`CardGrid` aligne des `CardGridItem` (tags facultatifs, titre de carte en `h3`, texte) : trois par ligne à partir de 720 px, empilés sur téléphone, de même hauteur sur une ligne. C'est une liste (`<ul>`).

### `SolutionBox` repliable

Repliable (`expanded` et `onExpandedChange` fournis), la boîte a pour bouton **toute sa bande de titre** : fermée, toute la boîte se clique ; ouverte, la bande la referme, et le contenu reste du texte normal (sélection, liens). Le bouton porte le titre visible et `aria-expanded`, comme un accordéon : il n'y a pas de libellé « Déplier / Replier » à fournir.

La boîte est une région nommée par son titre. Si plusieurs boîtes partagent le même titre (« Preuve »), `label` leur donne un nom distinct pour les lecteurs d'écran (« Preuve du volume »), qui nomme aussi son bouton : deux régions de même nom ne se distinguent pas (règle axe `landmark-unique`). Le `label` commence par le titre visible, pour que le nom prononcé contienne le texte affiché (WCAG 2.5.3).

### Carte d'un graphe (`TerraMap`)

`TerraMap` dessine un graphe groupé dans la direction « Terra incognita » : chaque groupe est une **case en pointillés** d'une grille, ses nœuds dedans, sous une **brume hachurée** qui se troue autour d'eux. Un nœud est **net** (un point à l'encre bleue) ou **voilé** (un anneau en tirets autour d'un « ? », son nom en italique, une trouée plus faible). La brume ne parle pas de progression : pour la carte des notions, un nœud voilé est une notion hors du niveau auquel la personne s'identifie. La carte remplit son conteneur, qui lui donne sa hauteur. Le guide *Carte/Guide* du Storybook décrit les états, les niveaux de vue et les effets.

- **Deux états.** Un nœud est net par défaut ; `veiled: true` le voile. C'est l'app qui en décide (le DS ne fait que dessiner), et une carte qui ne sait rien de son lecteur est donc entièrement nette. Toutes les arêtes sont des **chemins en pointillés** : foncés entre deux nœuds nets, gris dès qu'un des deux est voilé ; une dépendance porte une petite pointe à mi-chemin. Un groupe dont tous les nœuds sont voilés grise son nom.
- **Disposition stable.** Une grille de cases toutes de la même taille (celle du plus grand groupe), à l'italienne d'environ `MAP_ASPECT` (16:9, fixe), séparées de `GROUP_GAP`. Une simulation d3-force dit quels groupes sont voisins (les plus liés côte à côte), une autre place les nœuds dans leur case, en laissant libre sa marge. Déterministe : les mêmes nœuds, dans le même ordre, donnent toujours la même carte. Passer les données dans un ordre stable et les mémoriser (`useMemo`).
- **Trois niveaux de vue : Continent, Région, Lieu.** Ce sont les noms du produit ; le code garde des noms agnostiques (`MapLevel` : `groups`, `nodes`, `sheet`, posés sur la racine en `data-level`). *Continent* (zoom < 0,6) : le nom de chaque groupe en petites capitales au centre de sa case, et sous lui sa `caption`, écrite par l'app (« 6 / 8 à ton niveau »). Pour qu'une carte de centaines de nœuds reste lisible de loin, le Continent ne dessine que les `overviewLimit` nœuds **les plus reliés** de chaque groupe (8 par défaut ; à égalité, dans l'ordre reçu), avec leur trouée ; les autres apparaissent avec la brume qui se lève. *Région* (de 0,6 à 1,6) : tous les nœuds, leurs libellés et les arêtes. *Lieu* (1,6 et plus, `SHEET_ZOOM`) : la fiche d'un nœud choisi. La carte s'ouvre sur toute la carte cadrée ; avec `initialFocus` (l'id d'un groupe), sur la case de ce groupe, au niveau Région. `initialLevel` (`groups` ou `nodes`) tient le zoom d'ouverture dans un niveau, Continent ou Région, quelle que soit la place que prend la carte à l'écran : une carte d'un seul domaine, cadrée, tomberait sinon en Région. *Carte/TerraMap* est une seule page, comme le guide et *Lieu* : un titre, un sélecteur (sans niveau, où tout est net, ou avec le niveau d'un lecteur, où le reste est voilé), puis la carte complète dans tout le reste de la page, avec toutes ses interactions (déplacement, zoom, fiches). C'est le terrain d'essai de la carte, sans rien de figé. Chaque niveau seul se voit dans le guide *Carte/Guide*, section « Trois niveaux de vue » : sur un seul domaine pour qu'il se lise d'un coup d'œil, la carte figée (`frozen` : aucun geste, aucune touche, aucun bouton ne déplace ni ne zoome la caméra ; seule la carte la pose, à l'ouverture ou à côté d'une notion choisie) et tenue dans son niveau (`initialLevel`). Les données d'exemple, partagées par les stories et le guide, sont dans `TerraMap.fixtures.tsx`. Textes, points et pointes gardent leur taille à l'écran.
- **La brume se lève** (Continent → Région). Entre les zooms 0,6 et 0,95, les trouées autour des nœuds s'élargissent et les noms de groupe s'effacent pour se poser dans le coin haut droit de leur case (le coin haut gauche de la carte est celui du panneau de filtres), au rythme du zoom et non du temps (`--reveal`). Moins d'animations : l'état final s'affiche dès le seuil franchi.
- **Le carnet s'ouvre** (Région → Lieu). Avec `placeOf` (qui donne le niveau et l'adresse de la page d'un nœud), **survoler un nœud, dès le niveau Région,** ouvre sa fiche à côté de lui (sur le Continent, les nœuds ne sont que des marques : rien ne s'ouvre), un `PlaceSheet` (ci-dessous) qui se déplie depuis son point (`--duration-sheet`). Pas de bouton de fermeture : elle reste tant que le pointeur est sur le nœud ou sur la fiche (un délai de 250 ms laisse le temps de passer de l'un à l'autre, pour suivre son lien), puis se referme. Chaque nœud a une cible invisible de 44 px à l'écran, pour le pointeur comme pour le doigt. Avec `onSelect`, un nœud se choisit aussi au clic (le seul moyen au doigt) : `selected` pose la caméra à côté de lui, garde sa fiche ouverte et voile la carte derrière (`--opacity-veil`) ; Échap ou un clic sur la carte le relâchent. Moins d'animations : un fondu, sans échelle.
- **Navigation.** Glisser le fond, molette ou pincement, les boutons de zoom en bas à droite ; on dézoome jusqu'à la moitié du zoom qui cadre toute la carte (`MIN_ZOOM_SHARE`), la brume débordant assez pour que son bord ne se voie jamais ; au clavier, une fois la carte focalisée, flèches, + / − et 0 (retour au Continent).
- **Écarter : voiler ou masquer.** `setAside` dit ce que deviennent les nœuds `veiled` : `veiled` (par défaut) les laisse sous la brume, `hidden` les retire du dessin avec leurs chemins. Voilé, chaque nœud garde sa place, et la carte ne se redispose que si la forme du graphe change (ids, groupes, arêtes) : un filtre ne déplace ni les nœuds ni la caméra. Masqué, la carte **se resserre** (`layoutMap(input, drawn)`, `layout.ts`) : un groupe sans nœud dessiné n'a plus de cellule, un groupe qui en a perdu rétrécit à ce qu'il garde (`cellSize`) tandis que les autres gardent la taille du plus grand, et les cellules restantes se rangent de nouveau dans la grille, rangées de hauteurs inégales, leurs voisins le restant (l'ordre des groupes vient du graphe entier, qu'on dessine tout ou partie). La caméra glisse alors sur ce qui reste (d'un coup sous « moins d'animations »).
- **Focus sur un nœud.** `focused` ne garde que les chemins qui arrivent au nœud ou en partent ; `focusReach` dit jusqu'où : `neighbours` (par défaut, les arêtes qui le touchent) ou `chain` (toute la chaîne des arêtes orientées, de proche en proche, plus ses propres arêtes non orientées). Les autres arêtes disparaissent et les nœuds hors de ces chemins sont toujours masqués, quel que soit `setAside` (il n'y a pas de réglage propre au focus). Cela resserre la carte comme ci-dessus, sur les groupes que traversent les chemins du focus. Un focus n'a pas de niveau Continent : la brume est levée quel que soit le zoom, le niveau reste Région, et on ne dézoome pas sous `FOCUS_MIN_ZOOM` (0,45 : les étiquettes de deux voisins se lisent encore) ; un focus qui garde plus que ce que la fenêtre contient à ce zoom se parcourt en se déplaçant. Le focus est un mode à part : `veiled` et `setAside` sont suspendus tant qu'il dure, donc les nœuds sur ses chemins sont tous nets, où qu'ils soient (un chemin peut passer d'un groupe à un autre), et les filtres reprennent tels quels quand on le quitte. Avec `onFocus`, la fiche d'un nœud gagne l'action « Voir ses chemins » (ou « Quitter le focus »), et Échap quitte le focus une fois la fiche fermée. Le calcul est une fonction pure, `focusOn` (`focus.ts`), avec ses tests. Le nœud en focus porte un halo d'encre qui pulse autour de son signe, le même que celui d'un nœud dont la fiche est affichée (survolé ou choisi) ; sous « moins d'animations », le halo reste, immobile.
- **Légende d'un groupe.** `caption` est un texte, ou une fonction du décompte du groupe (`kept` nœuds non écartés sur `total`) que la carte rappelle à chaque filtre et à chaque focus : la légende « 5 / 8 retenues » suit ainsi ce que la carte montre vraiment.
- **Cadrer des groupes.** `framed` (une liste d'ids de groupes) amène la caméra sur ces groupes quand la liste change, au niveau Région pour un seul ; vide, elle revient à la vue d'ensemble. C'est où un filtre par groupe envoie le lecteur.
- **Panneau.** `panel` pose des contrôles sur le coin haut gauche de la carte : un `MapFilters`.
- **Accessibilité.** Un dessin ne se lit pas au lecteur d'écran : la carte se nomme (`aria-label`), annonce comment s'y déplacer, et doit être accompagnée d'une vue texte des mêmes données. Le choix d'un nœud se fait au pointeur ; la vue texte reste le chemin clavier vers chaque notion. Les deux états passent par la forme (point plein, anneau avec « ? »), jamais par la couleur seule ; le gris d'un chemin vers un nœud voilé redit ce que l'anneau de ce nœud montre déjà.

### Filtres d'une carte (`MapFilters`)

Le panneau de filtres d'une `TerraMap`, à lui passer dans `panel`. Une carte compacte à **deux faces de même taille** (224 × 312 px), repliable sur son titre (un bouton avec `aria-expanded`).

- **Face avant, « Filtres ».** Les **facettes** de l'app (`facets` : un titre et des cases à cocher sur une ligne, par exemple « Niveau » ; le DS ne sait pas ce qu'elles veulent dire), les **groupes** de la carte (`groups`, un `SelectMenu` à choix multiple dont le champ dit combien sont choisis : « 2 domaines »), le réglage **« Ce qui est écarté »** (`setAside` : Voilé ou Masqué), et « Effacer » (`onReset`, désactivé quand `pristine`). Aucun choix dans une facette ou dans les groupes veut dire « tout ».
- **Face arrière, « Focus ».** Quand `focus` est donné, la carte **se retourne** autour de son axe vertical (420 ms ; d'un coup sous « moins d'animations ») et montre les réglages du focus : le nom du nœud, la **portée** (« Voisins », puis « Chaîne »), et **« Quitter le focus »**, qui la retourne dans l'autre sens. Un panneau replié se rouvre quand un focus démarre. Les filtres sont hors d'atteinte pendant un focus : la face cachée est inerte (`inert`, `aria-hidden`), et le focus clavier suit le retournement s'il était dans le panneau.

Il ne filtre rien lui-même : il affiche des choix et signale chaque changement ; c'est l'app qui en déduit `veiled`, `framed` et `setAside`. *Carte/Filtres* est une seule page, comme le guide et *Lieu* : le panneau sur la carte, puis seul avec un focus en cours et le tableau de ses props. La carte filtrée d'exemple (`TerraMap.demo.tsx`) sert aussi à *Carte/TerraMap*.

### Fiche d'un lieu (`PlaceSheet`)

La fiche du niveau Lieu de `TerraMap`, utilisable seule. Elle ne montre que trois choses : le **nom** du lieu en titre (`title`, qui la nomme aussi pour les lecteurs d'écran), son **niveau** en `Tag` (`level`), et un **lien vers sa page** (`href`), ouvert dans un nouvel onglet pour que la carte reste où on l'a laissée (`Link` externe, flèche, et « (nouvel onglet) » lu après le lien). Une **action** facultative (`action` : un libellé et un clic) s'ajoute sous le lien, en bouton texte : `TerraMap` y met « Voir ses chemins ». Le contenu est fixé par ses props, pas de contenu libre. Une carte compacte, de la taille d'une infobulle (surface, bord fin, rayon `--radius`, ombre de popover, 240 px de large au plus, ajustée à son contenu) : le nom (rôle `ui`, demi-gras) et le niveau sur une même ligne, le lien dessous ; qui **se déplie depuis son point** comme une page de carnet (`--duration-sheet`), ou apparaît en fondu sous « moins d'animations » (`reducedMotion` la force ; sinon le réglage du lecteur décide). `origin` dit d'où elle se déplie (un `transform-origin`). **Pas de bouton de fermeture** et elle ne prend pas le focus : elle s'affiche au survol de son lieu, et `onPointerEnter` / `onPointerLeave` laissent son parent la garder ouverte tant qu'elle est pointée. Textes par `labels` (`open`, `newTab`). `className` ne sert qu'à la placer, jamais à la redessiner. *Carte/Lieu* est une seule page, comme le guide : la fiche dans la carte (avec son action « Voir ses chemins », qui y fait le focus), ses deux ouvertures (dépliée, en fondu) à rejouer, puis la fiche seule, avec son action, et ses props.

### Conversation (`Conversation`, `ConversationMessage`)

Un fil écrit entre le lecteur et une autre voix (le tuteur d'un exercice). `ConversationMessage author="self"` porte les mots du lecteur, à l'encre bleue ; `author="other"` la voix qui répond, en texte de lecture un cran plus petit (rôle `reply`, 15 px) avec un trait en marge. Chaque message affiche son auteur (`authorLabel`) : la couleur ne le dit jamais seule. `notice` signale une réplique qui n'en est pas une (un refus fixé par l'app), grisée et en italique. Le contenu arrive rendu (Markdown, formules) : c'est l'app qui le rend. Ce qui suit le dernier message, une réplique en cours ou un échec, se compose avec `ProgressNote` et `Banner`, placés dans le fil. Le fil est un `role="log"` : une entrée ajoutée à la fin est annoncée poliment. Avec `scroll`, le fil prend la hauteur que lui donne son conteneur (un panneau à côté de la page) et défile seul : il s'ouvre sur le dernier message et suit les nouveaux, sauf si le lecteur est remonté lire plus haut ; il se rejoint au clavier.

### État vide (`EmptyState`)

Ce qui remplace un contenu qu'on ne peut pas montrer ici : rien encore, ou pas sur cet écran. Une icône Lucide décorative, un titre (`as` : `h2` par défaut, `h1` quand l'état tient lieu de page), une ou deux phrases, et une action (un `Button` ou un `LinkButton`). Il se centre dans l'espace que lui donne son parent. Exemple : la carte des notions sur un téléphone tenu à la verticale (« Tourne ton téléphone pour explorer la carte. », avec « Ouvrir la bibliothèque »).

### Tag retirable

`Tag` prend `onRemove` (et `removeLabel`, qui nomme la croix : « Retirer algèbre linéaire ») pour un filtre choisi : une petite croix au bout du tag, dont la zone cliquable atteint 44 px autour d'elle sans changer la taille du tag.

### Tag lien

`Tag` prend `href` pour mener quelque part (le tag d'un domaine mène à la page du domaine) : tout le tag devient un lien, rendu par le composant de `LinkProvider`. Sa zone cliquable atteint 44 px de haut sans changer la taille du tag ; il se souligne au survol et au focus (la couleur seule ne dirait pas « lien »), avec un contour de focus visible. `href` et `onRemove` s'excluent (le typage le refuse). Pas de tag lien dans une ligne déjà cliquable (`DataTable` avec `rowHref`, `RegistryRow`) : deux liens imbriqués.

`Tooltip` dit quelques mots sur un symbole (`label`), au survol, au focus clavier ou au toucher ; Échap ou un appui ailleurs range la bulle. Elle reste dans la page quand elle est fermée (transparente, pas masquée) : les lecteurs d'écran la lisent toujours, et le symbole n'a pas besoin d'un autre libellé. `placement` (`top`, `bottom`) et `align` (`start`, `center`, `end`) la placent ; `align="end"` près du bord droit d'une page. Pas pour le nom d'une action (`IconButton` a son `label`).

### Fil d'Ariane (`Breadcrumb`)

`Breadcrumb` reçoit `items`, une liste `{ label, href? }` de la racine à la page courante, et se place au-dessus du `PageTitle` (qui reste le `<h1>`). Chaque élément est un lien rendu par le composant de `LinkProvider`, sauf le dernier, la page courante, marqué `aria-current="page"`. Le tout est un `<nav aria-label="Fil d'Ariane">` contenant un `<ol>` ; les chevrons qui séparent les éléments sont décoratifs (`aria-hidden`). Rôle typographique `meta` ; chaque lien a une zone cliquable de 44 px de haut sans grandir la ligne, se souligne au survol et au focus, avec un contour de focus visible.

Sur un écran étroit, la ligne ne passe jamais à la ligne : les éléments **se tronquent** avec des points de suspension, les premiers d'abord, la page courante en dernier. On a préféré la troncature au défilement horizontal : un fil qui défile cache ses éléments sans le signaler (aucune barre de défilement visible sur mobile) et rend le dernier élément, le plus utile, hors de vue ; tronqué, tout le chemin reste visible d'un coup d'œil, et le libellé complet reste dans l'arbre d'accessibilité et dans l'infobulle (`title`).

### Navigation latérale (`SideNav`)

Les sections d'un espace (les paramètres), un lien chacune : `items` (`label`, `href`, `icon` facultative), `current` (le `href` de la section affichée, marqué `aria-current="page"`) et un `aria-label`. En colonne à côté du contenu à partir de 720 px ; en ligne au-dessus sur un écran étroit, qui défile de côté plutôt que de revenir à la ligne. Chaque section est une vraie page, avec son adresse : ce n'est pas un jeu d'onglets. La mise en page (la grille colonne + contenu) reste à l'app.

### Cases à cocher (`Checkbox`, `CheckboxGroup`)

Pour des options qui se combinent (des filtres). `Checkbox` est une case native, teintée de la couleur d'action, sur une ligne de 44 px dont tout le libellé est cliquable ; `count` affiche à droite combien de résultats l'option donnerait. `CheckboxGroup` réunit des cases sous un titre (`<fieldset>` et `<legend>`, titré comme un champ de formulaire) : un lecteur d'écran annonce le titre avec chaque option. `density="compact"` ramène les lignes à 32 px avec une souris ; un écran tactile garde ses cibles de 44 px. Pour un réglage qui s'applique tout de suite, c'est un `Switch` ; pour un choix exclusif, un `SegmentedControl`. `inline` range les options d'un `CheckboxGroup` côte à côte, pour quelques options courtes (« L1–L2 », « L3 »). `columns` (2 ou 3) range une longue liste en colonnes remplies de haut en bas, sur une seule colonne sur téléphone.

### Sélection (`SelectMenu`)

Un choix parmi une liste, présenté comme un champ de formulaire : un libellé au-dessus, un bouton de 44 px qui montre le choix courant (avec un chevron), et sous lui un `Dropdown` aussi large que le bouton (`placement="stretch"`), qui défile au-delà de cinq lignes environ. Les options peuvent contenir un `Tag` et un compteur, ce qu'un `<select>` natif ne permet pas ; le choix courant porte la coche. Le bouton est nommé par le libellé suivi de la valeur (« Domaine, Tous les domaines »). Avec `multiple`, chaque ligne se coche ou se décoche et le panneau reste ouvert pendant les choix ; le bouton affiche `placeholder`, et les choix se montrent hors du menu, en `Tag` retirables par exemple. Exemple : le filtre par domaine de la bibliothèque.

### Tableau (`DataTable`)

Des lignes de données sous des en-têtes de colonnes : un élément par ligne. Les colonnes se décrivent (`header`, `cell`, `width` en part du tableau) ; celle qui nomme la ligne prend `rowHeader` (un `<th scope="row">`). `caption` nomme le tableau pour les lecteurs d'écran, sans s'afficher ; `empty` remplace les lignes quand il n'y en a pas ; `summary` affiche une ligne au-dessus du tableau (« 3 fiches sur 4 »), annoncée quand elle change ; `density="compact"` resserre les lignes (environ 36 px) et passe le texte au rôle `meta`, pour parcourir une longue liste. `rowHref` fait de toute la ligne un lien : le contenu de l'en-tête de ligne devient le lien (un seul arrêt au clavier, nommé par ce contenu), étiré sur la ligne pour la souris ; les autres cellules ne doivent alors rien contenir de cliquable. Sur un écran étroit, le tableau garde ses colonnes et défile de côté, dans une zone qui prend le focus (défilement au clavier). Exemple : la bibliothèque, une notion par ligne.

### Indicateur de présence (`CheckIndicator`)

Une case cochée ou vide qui dit si quelque chose existe (une fiche de cours pour cette notion), dans un tableau ou une liste. Ce n'est pas un champ de formulaire : on ne clique pas dessus. La coche, pas seulement la couleur, porte le sens, et `label` est lu par les lecteurs d'écran à la place de la case (« Fiche de cours : disponible »). Pour une option qu'on coche, c'est un `Checkbox`.

### Choix dans un menu

`DropdownItem` prend `selected` quand les lignes d'un `Dropdown` sont des choix (un filtre) : la ligne choisie porte une coche et est annoncée enfoncée (`aria-pressed`). Une ligne d'action ordinaire n'a pas de `selected`. `placement="stretch"` rend le panneau aussi large que son bouton et le fait défiler au-delà d'une hauteur (une liste de choix) ; par défaut (`end`), il garde sa largeur et s'aligne à droite du bouton (un menu de compte).

## Principes

- **Agnostique du métier.** Le DS ne dépend ni de `@terramath/sdk` ni de KaTeX. Un tag reçoit une teinte (`tone="algebra"`), pas un `Domain` ; l'aperçu d'un message reçoit du contenu déjà rendu. C'est `apps/web` qui fait la correspondance (domaine → teinte, Markdown → KaTeX).
- **Seulement des tokens.** Les CSS Modules n'utilisent que les variables de `src/styles/tokens.css` : aucune couleur, taille de texte, graisse ni espacement en dur. Les espacements suivent une base de 4 px, avec des demi-crans (`--space-0-5`, `--space-1-5`…) pour l'intérieur serré des composants. Une dimension propre à un composant (taille d'une pastille, largeur du menu) devient une variable locale nommée en tête de sa règle.
- **Des rôles typographiques, pas des tailles.** Chaque texte prend une paire `--text-<rôle>` / `--leading-<rôle>` : on choisit ce qu'est le texte (titre de page, intertitre, métadonnée…), jamais un nombre de pixels. La page *Fondations/Typographie* les liste, avec leurs valeurs lues en direct. Les titres suivent une **tierce majeure** (×1,25) à partir du texte courant de 16 px : titre de carte 20, intertitre 24, titre de page 32, accroche et chiffre clé 40. L'accroche est fluide : `clamp()` la fait passer de 32 px sur téléphone à 40 px vers 720 px de large. C'est ce rapport qui fait voir la hiérarchie ; un nouveau rôle de titre se place sur cette échelle.
- **Pas de rouge pour un domaine.** Le rouge veut dire « erreur » (un bandeau d'échec, un champ refusé).
- **Jamais la couleur seule.** Un sens porté par une couleur l'est aussi par un mot ou une icône : un bandeau a son titre, un message de `Conversation` son auteur.
- **Cibles de 44 px** pour tout ce qui se touche, focus visible partout.
- **Textes en français par défaut** pour les libellés d'accessibilité internes (« Déplier la question »…), surchargeables par props. Les textes visibles viennent toujours de l'app.

## Structure

```
src/
  Introduction.stories.tsx   la page d'accueil du Storybook
  styles/        tokens.css, fonts.css, base.css, index.css (= styles.css)
  provider/      LinkProvider
  components/    un dossier par composant : .tsx, .module.css, .stories.tsx
  foundations/   stories des tokens (couleurs, typographie, espacements)
  examples/      écrans assemblés avec le DS seul
  stories/       aides réservées aux stories (rendu KaTeX)
```

## Synchronisation avec Claude Design

Claude Design connaît le design system par un artefact Design System, [TerraMath — Carnet](https://claude.ai/artifact/Fjo2Lhk1dGCcNd3Zi5Bdm9) : le bundle compilé de ce package, ses tokens, et pour chaque composant synchronisé une fiche d'usage, ses types et un aperçu vérifié contre le Storybook. Sa page est en lecture seule : le code est la source, l'artefact une copie.

- **Publier** : `pnpm design-sync`, depuis la racine ou depuis ce package. Le script ouvre une session Claude Code à la racine du repo sur la commande `/design-sync` (qu'on peut aussi taper dans une session déjà ouverte). Elle construit le package, compare chaque aperçu au Storybook, puis demande l'accord avant d'envoyer.
- **Quand** : après un changement qu'un agent de design doit connaître (un token, l'API ou le rendu d'un composant synchronisé, un composant ajouté ou retiré). Pas après chaque tâche : une publication relit tout ce qu'elle envoie.
- **La recette** vit dans `.design-sync/` à la racine : l'artefact visé (`artifact.json`), la configuration et la liste des composants synchronisés (`config.json`, où `titleMap` écarte les autres), le build du package (`build-lib.mjs`), les conventions données à l'agent (`conventions.md`) et les notes pour la synchronisation suivante (`NOTES.md`).
- **`publishConfig.types`** dans `package.json` ne sert qu'à cette commande : elle y trouve les types compilés dans `dist/`. L'app continue de lire les sources.
