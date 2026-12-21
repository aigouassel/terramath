# Notions et graphe de notions

La **notion** est l'unité d'étude de TerraMath : « diagonalisation », « théorème des valeurs
intermédiaires »… Plus fine qu'un domaine, plus large qu'une question. Les notions sont reliées en
**graphe**, et chaque question de la banque est rattachée aux notions qu'elle travaille. Ce graphe est
le socle des fiches à venir (voir [Fiches et notions](study-sheets.md)).

Le graphe est **partagé par tous les utilisateurs**, comme la banque de questions, et **écrit à la main**
dans le dépôt : 418 notions sur les 18 domaines, de L1 à M2.

Ce document décrit le graphe (modèle, slugs, fichiers sources, validation, synchronisation), puis les pages
publiques qui le montrent : [la carte](#la-carte), [les domaines](#les-domaines),
[la page d'une notion](#la-page-notion) et [la bibliothèque](#la-bibliothèque). Aucune ne demande de compte.

## Modèle de données

| Table             | Rôle                                                   | Clé                                |
| ----------------- | ------------------------------------------------------ | ---------------------------------- |
| `notion`          | slug, domaine, niveau, titre                           | `id`, `slug` unique                |
| `notion_link`     | une arête du graphe, avec son type                     | `(from_notion_id, to_notion_id)`   |
| `question_notion` | les notions d'une question de la banque                | `(question_id, notion_id)`         |

- **Un domaine et un niveau par notion** : son domaine principal, même si d'autres l'utilisent, et le
  niveau où elle est introduite.
- **Le titre** est du contenu affiché, en français, comme un énoncé de question. Il peut être corrigé.
- **Une question touche une ou plusieurs notions** : la clé de `question_notion` est le couple (question,
  notion), donc rien ne limite le nombre de notions d'une question. Elle compte alors pour chacune d'elles, et
  apparaîtra dans les [exercices](exercises.md) de chacune. Toutes sont du niveau de la question
  ([la règle](question-bank.md#les-notions-dune-question)).
- **`question_notion → notion` est en `ON DELETE RESTRICT`** : une notion encore utilisée par une question
  ne peut pas être supprimée.

Schéma : `packages/db/src/schema.ts`. Migration : `packages/db/drizzle/0009_notions.sql`.

### Les deux types de liens

| Type           | Sens                                                       |
| -------------- | ---------------------------------------------------------- |
| `prerequisite` | `from` doit être connue avant `to` (« `from` mène à `to` ») |
| `related`      | « à explorer » : latéral, sans dépendance                   |

- « Mène à » est le sens inverse d'un prérequis : il n'est pas stocké une seconde fois.
- Un lien `related` est stocké une seule fois par paire (du plus petit slug vers le plus grand), qu'il soit
  déclaré d'un côté ou des deux.

### Combien de liens : plusieurs par notion, un seul par paire

La relation entre notions est **N:N** : `notion_link` est une table de jointure de `notion` vers elle-même.

- **Aucun plafond par notion.** Une notion a autant de prérequis, de notions auxquelles elle mène et de liens
  « à explorer » que le graphe en demande. Dans les données, une notion a de 1 à 4 prérequis : c'est un
  constat, pas une règle.
- **Au plus un lien par paire de notions.** Entre deux notions données il y a un prérequis dans un sens, ou
  un lien « à explorer », ou rien : jamais deux liens.

Cette seconde règle est tenue à deux endroits, parce qu'aucun des deux ne suffit seul :

| Ce qui est refusé                                              | Par quoi                                                             |
| -------------------------------------------------------------- | -------------------------------------------------------------------- |
| Deux liens de A vers B (un prérequis **et** un « à explorer ») | La clé primaire `(from_notion_id, to_notion_id)` ; `kind` n'en fait pas partie |
| Un lien d'une notion vers elle-même                            | Le `check` `notion_link_not_self_check`                              |
| Un prérequis dans chaque sens (A → B et B → A)                 | `validateNotions` : pour la base ce sont deux lignes distinctes      |
| Un prérequis dans un sens et un « à explorer » dans l'autre    | `validateNotions`, pour la même raison                               |

La clé primaire garantit l'unicité de la paire **ordonnée** ; c'est [la validation](#la-validation) qui
garantit celle de la paire tout court, avant toute écriture en base.

## Le slug : l'identité d'une notion

Le slug (`permutation-signature`) est l'identifiant stable, en anglais. Les fichiers sources et les liens
désignent les notions par leur slug.

- **Unique dans tout le graphe**, tous domaines confondus (index unique en base).
- **Figé une fois synchronisé.** Renommer un slug ferait voir au script une notion nouvelle, et il garderait
  l'ancienne avec ses rattachements (il ne supprime jamais).
- **Assez précis pour ne jamais devenir ambigu.** Un mot générique est qualifié : `permutation-signature`
  et pas `signature` (une forme quadratique en a une aussi), `probabilistic-independence` et pas
  `independence`. Deux théorèmes homonymes ont deux slugs distincts : `open-mapping-banach` et
  `open-mapping-holomorphic`.

Les titres sont uniques eux aussi, sans tenir compte de la casse, pour que deux notions ne s'affichent
jamais sous le même nom. Cette règle est vérifiée par la validation, pas par la base.

## Les fichiers sources

`apps/api/src/db/notions/` contient un fichier par domaine (`linear-algebra.ts`…). Chaque notion y déclare
ses prérequis et ses notions « à explorer », par slug, y compris dans d'autres domaines :

```ts
{ slug: "diagonalization", level: "L1-L2", title: "Diagonalisation", prerequisites: ["characteristic-polynomial", "direct-sums"] },
```

Deux façons de rattacher une question de la banque à ses notions :

- `question-notions.ts` rattache une question **déjà en base** par son `id` (le même sur `dev` et `main`) :
  c'est le cas des premières questions et des questions générées ;
- `apps/api/src/db/notion-questions/<domaine>.ts` contient des questions **écrites avec leurs notions**
  (`notions: ["slug", …]`). `db:seed-bank` les insère avec les autres ; `db:seed-notions` retrouve
  chacune sur la branche par son niveau, son domaine et son énoncé, puis la rattache. Aucun `id` n'est à
  recopier. Il faut donc lancer `db:seed-bank` (et `db:copy-bank` pour `main`) **avant** `db:seed-notions`,
  sans quoi le script refuse d'écrire.

## La validation

`validateNotions` (`packages/domain/src/study/entities/notion-graph.ts`, une règle du domaine) refuse :

- un slug mal formé ou en double, un titre vide ou en double ;
- un lien vers une notion inconnue, ou vers soi-même ;
- deux liens différents entre les mêmes notions (un prérequis et un lien « à explorer », ou un prérequis
  dans chaque sens) ;
- **un prérequis d'un niveau plus avancé** que la notion qui en dépend (une notion M1 ne peut pas être
  prérequise d'une notion L1-L2) ;
- **un cycle de prérequis**, même long (A → B → C → A). Une contrainte `check` ne voit qu'une ligne à la fois :
  c'est donc un parcours en profondeur (`findCycle`) qui garantit un graphe orienté sans cycle ;
- une question sans notion, ou rattachée à une notion inconnue.

Le test `apps/api/src/db/notions/notions.test.ts` fait tourner cette validation sur les vraies données :
une erreur dans le graphe fait échouer `pnpm test`. Il vérifie aussi que chaque domaine est couvert et
qu'aucune notion n'est isolée.

## Synchroniser une branche

```zsh
pnpm --filter @terramath/api db:seed-notions        # dev
pnpm --filter @terramath/api db:seed-notions:main   # main
```

La branche doit d'abord avoir toutes les migrations. Les fichiers font foi. Le script n'écrit rien si le
graphe est invalide ou si une question rattachée n'existe pas sur la branche. Il n'écrit rien non plus si
l'un des liens qu'il s'apprête à écrire contredit [la règle des niveaux](question-bank.md#les-notions-dune-question)
(chaque notion d'une question est de son niveau), ni si une notion change de niveau alors que des questions
de la branche, qu'il ne rattache pas lui-même, lui sont liées à son ancien niveau ; il liste alors chaque paire
fautive (la question, son niveau, le début de son énoncé, la notion et son niveau). La vérification est faite
par les fonctions pures de `apps/api/src/db/notion-levels.ts`. Sinon, en une transaction :

- il ajoute les notions, ou met à jour par slug leur titre, domaine et niveau. Il **ne supprime jamais** une
  notion : une notion retirée des fichiers est seulement signalée ;
- il remplace les liens par ceux des fichiers ;
- il donne à chaque question rattachée exactement les notions des fichiers, et signale les questions de la
  branche qui n'en ont aucune.

Il est idempotent : relancé, il ne change rien.

**Une modification des fichiers de notions se synchronise sur les deux branches.** Une question copiée de
`dev` vers `main` par `db:copy-bank` emporte ses notions, retrouvées sur `main` par leur slug, si elle n'en a
encore aucune sur `main` : des liens déjà présents sur `main` ne sont jamais changés. Une notion de `dev`
que `main` ne connaît pas arrête toute la copie, sans rien écrire : lancer d'abord `db:seed-notions:main`.

## La carte

`/carte` dessine le graphe sur toute la hauteur de la fenêtre.

### Ce qu'on y fait

- **Trois niveaux de vue**, selon le zoom. De loin, le *Continent* : les domaines qui ont des notions, en grille, chacun avec ses 8
  notions les plus reliées. Plus près, la *Région* : les notions, leurs titres et leurs liens (une dépendance
  porte une pointe à mi-chemin). Enfin le *Lieu* : la fiche d'une notion.
- **La fiche d'une notion** s'ouvre au survol, à partir de la Région, ou au clic (le seul moyen au doigt) : son
  nom, son niveau, un lien vers sa page dans un nouvel onglet, et « Voir ses chemins ».
- **Filtres**, dans un panneau posé sur la carte (repliable) : un ou plusieurs **niveaux**, un ou plusieurs
  **domaines** (la caméra vient sur le domaine choisi). Aucun choix veut dire « tout ». Le niveau part de
  celui de l'étudiant et les domaines de ses domaines préférés ([Comptes](accounts.md)) ; sans rien de déclaré,
  et pour un visiteur, rien n'est filtré. « Effacer » retire tous les filtres.
- **Ce qui est écarté** est au choix **voilé** (sous la brume, un anneau « ? ») ou **masqué** (retiré de la
  carte avec ses chemins). Voilé, rien ne se déplace. Masqué, la carte **se resserre** sur ce qui reste : un
  domaine dont plus aucune notion n'est dessinée perd sa cellule, un domaine qui a perdu des notions rétrécit
  à ce qu'il garde, les cellules restantes se rapprochent (les voisins le restent) et la caméra se recadre sur
  elles. La disposition change d'un coup ; la caméra glisse comme pour tout autre déplacement. La valeur de
  départ de ce réglage, comme la portée d'un focus, se choisit dans
  Paramètres › Carte.
- **Focus sur une notion** : « Voir ses chemins » ne garde que les chemins qui arrivent à la notion ou en
  partent, ses voisins directs ou toute la chaîne. Le panneau se retourne sur les réglages du focus, les
  filtres sont suspendus tant qu'il dure, et le reste de la carte est toujours **masqué** (aucun réglage) :
  les domaines qu'aucun chemin ne traverse disparaissent, et la carte se resserre sur ceux qui restent, pour que
  quelques domaines reliés tiennent dans la fenêtre. Le niveau Continent n'existe pas en focus : la carte reste
  au niveau Région, et on ne dézoome pas sous un plancher de lisibilité (`FOCUS_MIN_ZOOM` dans `TerraMap.tsx`) ;
  un focus qui garde davantage se parcourt en se déplaçant.
- **Dans l'adresse** : les filtres et le focus y sont gardés
  (`?niveau=…&domaine=…&ecarte=hidden&focus=…&portee=chain`), pour partager une vue ou la
  retrouver après un rechargement. Les règles sont au point « Les filtres » ci-dessous.
- **Navigation** : glisser, molette, pincement, clavier.

### Comment elle est faite

`/carte` est publique. Elle lit `GET /api/notions` (sans compte, `Cache-Control: public, max-age=300`) : les notions triées par slug et les liens par (`from`, `to`), pour que le même graphe arrive toujours dans le même ordre et se dispose toujours de la même façon.

- **Le composant** est `TerraMap`, dans le DS (`packages/ui/src/components/TerraMap/`), générique : des groupes, des nœuds, des arêtes. `apps/web/src/pages/NotionMapPage.tsx` fait la correspondance : domaine → zone nommée par une étiquette, notion → point, prérequis → chemin en pointillés avec une pointe à mi-chemin, « à explorer » → le même chemin, sans pointe. Elle donne aussi à chaque domaine sa légende (son nombre de notions) et à chaque notion sa fiche (`placeOf` : son niveau et le lien vers `/notions/:slug`), ouverte au survol dès la vue Région ou au clic.
- **La disposition** (`layout.ts`) est calculée dans le navigateur avec d3-force, sans hasard : une simulation rapproche les domaines très liés, puis ils sont rangés dans une **grille** de cases toutes de la même taille (celle du plus grand domaine), trois rangées de cinq pour une carte à l'italienne ; enfin les notions sont placées dans leur case, sa marge laissée libre pour le nom du domaine. Une fois par chargement ; un filtre ne relance pas le calcul.
- **Le zoom sémantique** (`detail.ts`) : sous 0,8, les domaines et leurs noms ; à partir de 0,8, le titre de chaque notion et les liens ; à partir de 2, un niveau réservé aux fiches.
- **Terra incognita.** Une notion est nette (un point à l'encre) ou voilée (`veiled` : un anneau et un « ? » sous la brume). La brume ne dit rien des quiz : une notion voilée est une notion que les filtres écartent. Le filtre par domaine part de ses domaines préférés, et le filtre par niveau du niveau auquel l'utilisateur s'identifie (`GET /api/student`, choisi dans la modale d'accueil ou les paramètres ; `startingLevels`, `apps/web/src/student/level.ts`), et de lui seul : en L3, les notions de L1–L2 sont écartées aussi tant qu'on ne coche pas leur niveau. Chaque domaine affiche ce qu'il garde (« 6 / 8 notions »). Sans niveau déclaré, et pour un visiteur non connecté, rien n'est filtré : la carte est entièrement nette et chaque domaine affiche son nombre de notions. Vue de loin, chaque domaine ne montre que ses 8 notions les plus reliées (`overviewLimit`), pour que 347 notions ne fassent pas un nuage de points. La carte a trois niveaux de vue, **Continent** (les domaines), **Région** (les notions) et **Lieu** (la fiche d'une notion). Effets et niveaux : guide *Carte/Guide* du Storybook et [README du DS](../packages/ui/README.md#carte-dun-graphe-terramap).
- **Sur un téléphone tenu à la verticale** (portrait, moins de 720 px de large), la carte n'est pas montée : une invitation à tourner le téléphone la remplace, avec un lien vers la bibliothèque. Une page web ne peut pas verrouiller l'orientation (`screen.orientation.lock` ne marche qu'en plein écran, sur Android). Dès qu'on tourne le téléphone, la carte apparaît, cadrée sur la taille qu'elle reçoit.
- **Les filtres** (`apps/web/src/notions/filters.ts`) : des niveaux et des domaines, aucun choisi voulant dire « tous ». Sur la carte, ils vivent dans le panneau `MapFilters` du design system, posé dans son coin haut gauche ; la page en déduit `veiled` sur chaque notion et passe les domaines choisis à `framed`, qui y amène la caméra. « Ce qui est écarté » choisit entre voiler et masquer (`setAside`). Depuis la fiche d'une notion, « Voir ses chemins » fait le focus sur elle (`focused`) : seuls ses chemins restent, voisins directs ou toute la chaîne, les filtres sont suspendus et le panneau se retourne sur les réglages du focus. Toute la vue est gardée dans l'adresse (`mapViewFromParams` / `mapViewToParams`, dans `filters.ts`) : `niveau`, `domaine`, `ecarte`, `focus`, `portee`, avec les clés stables pour valeurs. L'adresse est la seule source de vérité (aucun état React ne double les filtres) et se lit pareil pour tous : ce qu'elle porte veut dire la même chose pour chacun, `all` disant « tous les niveaux » ou « tous les domaines ». Un paramètre absent prend la valeur de départ de son lecteur (`MapDefaults`) : le niveau et les domaines préférés de l'étudiant (sur son compte), et pour le reste ses réglages de Paramètres › Carte (`mapPreferences.ts`, gardés dans le `localStorage` sous `TerraMath:map`). La page inscrit aussitôt dans l'adresse ce qui diffère des valeurs d'usine (`leavesOpen`), puis chaque choix ; un paramètre n'est omis que si le choix et la valeur de départ du lecteur sont ceux d'usine. Pour un visiteur, une adresse nue veut dire « tout ». « Effacer », dans le panneau, retire tous les filtres (il ne revient pas aux domaines préférés). La bibliothèque lit et écrit ses niveaux et ses domaines de la même façon (`addressLists.ts`, partagé par `filters.ts` et `library.ts`) : voir [La bibliothèque](#la-bibliothèque). Une adresse qui nomme un seul domaine ouvre la carte cadrée sur lui (`initialFocus`), et un `focus` sur une notion inconnue est ignoré. La page n'a plus de vue liste ni de barre d'outils : la carte occupe toute la page avec son panneau, et renvoie les lecteurs d'écran vers la bibliothèque, qui liste les mêmes notions en texte.
- **Les titres sont du texte brut** : la carte les dessine en texte SVG, où KaTeX ne passe pas. La validation refuse un `$` dans un titre (ℤ, pas `$\mathbb{Z}$`).

## Les domaines

- **`/`** est l'index des domaines, l'accueil de tous, visiteur comme étudiant connecté (l'ancienne
  adresse `/domaines` y redirige, niveau compris). Une grille (`IndexGrid`, `IndexCard` du design system), lue à un niveau ou à tous
  (un `SegmentedControl`, gardé dans l'adresse) : chaque cellule montre le nombre de notions du domaine à ce
  niveau et son nom, et mène tout entière à la page du domaine à ce niveau ; un domaine qui ne couvre pas le
  niveau n'y est pas. L'ordre est alphabétique pour tous ; un domaine préféré d'un étudiant porte le citron
  (`indexRows`) : voir [Domaines en focus](domain-focus.md#laccueil-et-lindex-des-domaines).
- **`/domaines/:domain`** (clé anglaise : `/domaines/linear-algebra`) présente un domaine, puis son **programme
  à chaque niveau qu'il couvre**, une colonne par niveau (`#L3` mène à celle d'un niveau) : ses notions dans
  l'ordre des prérequis, chacune liée à sa page ([Le programme d'un domaine](#le-programme-dun-domaine)). Un
  bouton « Voir ce domaine sur la carte », en face de la présentation du domaine, ouvre `/carte?domaine=…`,
  cadrée sur le domaine. Avec un niveau couvert dans l'adresse (`/domaines/linear-algebra?niveau=L3`), la page
  ne montre que ce niveau, avec de quoi le travailler, pour tout le monde : voir
  [Domaines en focus](domain-focus.md).
- **Fil d'Ariane** : les pages d'un domaine et d'une notion commencent par le même fil, toujours
  enraciné dans l'index des domaines (Domaines › Algèbre linéaire › L1–L2 › Diagonalisation ; Domaines ›
  Algèbre linéaire › L3 pour un domaine lu à un niveau).

## La page notion

`/notions/:slug` est publique, comme la carte. Elle lit `GET /api/notions/:slug` (sans compte, même cache de 5 minutes ; `404 { "error": "notion_not_found" }` pour un slug inconnu ou mal formé) : la notion, ses **prérequis**, ce à quoi elle **mène**, ses notions **à explorer**, chaque liste triée par titre, et ses **exercices** : les questions vérifiées de la banque qui la touchent (`exercises: [{ id, domain, level, statement }]`, par niveau puis de la plus ancienne à la plus récente). Une question en attente ou refusée n'y figure pas.

La page est la seule page de la notion. Un segmented control, toujours présent, propose trois onglets : **Cours** (par défaut), **Méthode** (`?fiche=methode`) et **Exercices** (`?fiche=exercices`) ; changer d'onglet remplace l'adresse sans ajouter d'entrée à l'historique. Un onglet dont le contenu n'existe pas encore le dit en une phrase : « Le cours arrivera prochainement. », « La méthode arrivera prochainement. », « Les exercices arriveront prochainement. ». Le contenu d'une fiche est chargé à part (`GET /api/sheets/:id`, `SheetContent` dans `apps/web/src/notions/`), donc l'en-tête et le panneau s'affichent sans l'attendre. L'onglet Exercices est un tableau, comme celui de la bibliothèque, d'une ligne par exercice, avec son énoncé (formules rendues) et son niveau, précédé de leur décompte ; la ligne entière mène à la [page de l'exercice](exercises.md#la-page-dun-exercice). Sous la liste, ou sous la phrase s'il n'y a pas encore d'exercice, un étudiant connecté peut [tirer un exercice](exercises.md#depuis-la-page-dune-notion) sur la notion, si elle a une fiche. Un panneau à droite des onglets, qui reste en vue pendant la lecture (sous eux en dessous de 1024 px), est une carte compacte : chaque liste sous une petite étiquette (`Eyebrow`), en liens vers les pages des autres notions (leur niveau ou leur domaine n'y figure que s'il diffère de celui de la notion), une liste vide étant omise, puis le nombre d'exercices, en lien vers leur onglet. Il n'y a plus de page `/fiches/:id`, ni de redirection depuis cette adresse. Son en-tête est celui d'un domaine : le titre et ses tags, et en face un bouton qui ouvre la carte cadrée sur son domaine, avec le focus sur elle. On y arrive depuis la fiche d'une notion sur la carte, la bibliothèque ou le programme d'un domaine.

## Le programme d'un domaine

Le programme d'un domaine à un niveau n'est écrit nulle part : il se **calcule à partir du graphe** (`programmeOf`, dans `packages/domain/src/study/entities/programme.ts`, réexporté par `@terramath/sdk`). Ce sont les notions de ce domaine et de ce niveau, chacune après ses prérequis :

- **Seuls les prérequis internes à la sélection** ordonnent : un prérequis d'un autre domaine ou d'un niveau antérieur est supposé déjà connu. Les liens « à explorer » n'ordonnent rien.
- **Tri topologique (algorithme de Kahn)** : on prend, parmi les notions dont tous les prérequis sont placés, la première par titre (collation française). Le même graphe donne donc toujours le même programme, quel que soit l'ordre d'arrivée des notions.
- La validation interdit les cycles ; si l'un passait quand même, ses notions seraient ajoutées à la fin, par titre, plutôt que perdues.

**Ce qu'un programme suppose** se calcule de la même façon (`assumedBy`, même fichier) : ce sont les
prérequis directs de ses notions qui n'en font pas partie, ceux que `programmeOf` tient pour connus. Ils sont
groupés par provenance, le domaine lui-même d'abord (à un autre niveau), puis les autres domaines dans l'ordre
du cursus ; dans un groupe, par niveau puis par titre. Les prérequis des prérequis n'y sont pas. Le mode focus
de la page d'un domaine les affiche ([Domaines en focus](domain-focus.md)).

**Les niveaux qu'un domaine couvre** sont ceux où il a au moins une notion (`levelsCoveredBy`, même
fichier), dans l'ordre du cursus. Tous les domaines ne couvrent pas tous les niveaux : l'analyse réelle n'a
que du L1–L2, l'analyse complexe n'a aucune notion de L1–L2. Un domaine ne se consulte qu'à un niveau qu'il couvre
([#102](https://github.com/aigouassel/terramath/issues/102)).

Le front calcule les deux à partir de `GET /api/notions`, déjà public et en cache : pas de route dédiée.

La page d'un domaine mène à la carte par « Voir ce domaine sur la carte » : `/carte?domaine=<clé>`. La carte s'ouvre cadrée sur ce domaine, les autres domaines écartés (et, pour un étudiant, les autres niveaux que le sien) ; le panneau de filtres permet d'élargir.

## La bibliothèque

`/bibliotheque` est une page de recherche dans les fiches ([Fiches et notions](study-sheets.md)), par le titre de leur
notion. Pour chercher dans le texte des fiches, ou parmi toutes les notions : la [recherche globale](search.md).

- **À gauche**, une colonne qui reste en vue : une recherche sur le titre (sans tenir compte des majuscules ni
  des accents), des cases pour le niveau, et un menu pour choisir un ou plusieurs domaines.
- **À droite**, une ligne par notion qui a au moins une fiche (notion, domaine, niveau). Toute la
  ligne mène à la page de la notion.
- Les filtres sont gardés dans l'adresse (`?q=…&niveau=…&domaine=…`), pour partager une recherche : ce que
  l'adresse porte s'impose à tous ceux qui l'ouvrent.
- Comme sur la carte, un niveau ou des domaines que l'adresse ne dit pas partent de ceux du lecteur : le niveau
  et les domaines préférés choisis dans les paramètres. La page les inscrit aussitôt dans l'adresse, et `all` y
  dit « tous les niveaux » ou « tous les domaines ». Pour un visiteur, une adresse nue veut dire « tout ». La
  recherche par titre repart toujours vide.
- « Effacer les filtres » retire tout. « Revenir à mes filtres », affiché à un utilisateur connecté qui a un
  niveau ou des domaines préférés, remet les siens en gardant la recherche ; il est désactivé quand les filtres
  sont déjà les siens.
- Données : `GET /api/sheets`, sans le contenu des fiches, regroupées par notion côté front
  (`apps/web/src/notions/library.ts`).

## État actuel

418 notions (138 en L1-L2, 135 en L3, 74 en M1, 71 en M2), 667 liens de prérequis, 24 liens « à explorer ». Les 162
questions de la banque sont toutes rattachées, à une ou plusieurs notions : les 72 premières par leur `id`,
les 90 écrites avec leurs notions (deux pour chacune de 45 notions, trois par domaine) par leur énoncé.

158 notions ont leurs deux fiches, cours et méthode (316 fiches écrites à la main), dont toutes celles de M1 :
voir [Fiches et notions](study-sheets.md). Les 260 autres n'en ont pas encore (70 en L1-L2, 119 en L3, 71 en M2) :
l'[atelier de fiches](sheet-workshop.md) les écrit, domaine par domaine. Les notions de M2, dans quatorze domaines dont
les trois qui n'ont que ce niveau, sont entrées dans le graphe sans fiche ([Le niveau M2](m2.md)).

- Les fondations (ensembles et applications, relations d'équivalence, récurrence, dénombrabilité) sont
  rangées en combinatoire, faute de domaine dédié.
- Un exercice [tiré depuis une notion](exercises.md#tirer-un-exercice) naît rattaché à elle. Une question
  générée pour un quiz, elle, n'a toujours pas de notion (question ouverte dans
  [Fiches et notions](study-sheets.md)).
