# La recherche

> **Statut : implémenté** ([#126](https://github.com/aigouassel/terramath/issues/126)).

Une recherche, accessible depuis toutes les pages, trouve les **notions** par leur titre (les 418, avec ou sans
fiche) et les **fiches** de cours et de méthode par leur texte. Comme la carte et les fiches, elle est publique :
elle ne demande pas de compte.

## Dans l'app

- **Dans l'en-tête, sur toutes les pages** : une loupe, la première des icônes de droite (dans le menu burger
  sur un téléphone).
  Le raccourci **⌘K** (Mac) ou **Ctrl K** ouvre aussi la recherche, de n'importe où ; il n'est pas affiché,
  seulement annoncé aux lecteurs d'écran (`aria-keyshortcuts`).
- Il ouvre une **palette** : le champ en haut, et dessous, pendant la frappe, les 5 premières notions et les 5
  premières fiches. La recherche part quand la frappe marque une pause (200 ms) ; les propositions du texte
  précédent restent affichées en attendant les nouvelles.
  - Une notion se montre avec son domaine et son niveau ; elle mène à sa page.
  - Une fiche se montre par l'intitulé de l'élément trouvé, formules rendues (« Inégalité de Cauchy-Schwarz »),
    puis ce qu'il est, le type de fiche et sa notion (« Théorème · Fiche de cours · Espaces préhilbertiens et
    euclidiens »). Un élément sans intitulé se nomme par sa place (« Piège 2 · Fiche méthode ») ; quand les mots
    sont répartis dans la fiche, la fiche se montre par sa notion. Elle mène à son onglet sur la page de sa notion
    (`?fiche=methode` pour la méthode).
  - Les flèches parcourent les propositions, Entrée suit celle choisie ; **Entrée sans proposition choisie**, ou
    « Voir tous les résultats », mène à la page de recherche. Échap ferme.
- **La page `/recherche?q=…`** reprend la recherche en entier : un champ, puis toutes les notions et toutes les
  fiches trouvées (jusqu'à 50 de chaque), en deux tableaux. Le texte vit dans l'adresse, pour partager une
  recherche. Composants : `SearchPalette` et un `IconButton` dans l'emplacement `end` d'`AppHeader`
  ([design system](../packages/ui/README.md)) ; le reste dans `apps/web/src/search/`.
- La [bibliothèque](notions.md#la-bibliothèque) garde sa propre recherche, par titre et avec ses filtres.

## Ce qu'on tape

- La recherche lit des **mots** : lettres et chiffres. Le reste sépare les mots (« Cauchy-Schwarz » en donne
  deux) ; un mot d'une seule lettre est ignoré. Elle garde les 8 premiers mots (`SearchQuery`, dans
  `packages/domain/src/study/value-objects/search-query.ts`).
- **Chaque mot doit être trouvé.** Ni les majuscules ni les accents ne comptent, et un mot se trouve sous une
  autre forme de la même famille : « convergence » trouve « convergentes ».
- **Le dernier mot peut être en cours de frappe** : « déri » trouve « dérivée » et « dérivabilité ».
- Un texte sans mot à chercher ne trouve rien, sans lire la base.

## Ce qu'elle trouve

- **Les notions** dont le titre contient tous les mots.
- **Les fiches vérifiées** dont le texte contient tous les mots. Une fiche en attente ou refusée par
  l'[atelier de fiches](sheet-workshop.md) n'est jamais trouvée.
- Chaque liste va du plus pertinent au moins pertinent. Dans une fiche, un mot qui se trouve dans un
  **intitulé** (un terme défini, le nom d'un théorème, le titre d'une étape, le but d'une méthode) compte plus
  que le même mot dans le reste du texte.
- Pour chaque fiche, la recherche dit **l'élément qui contient les mots** : sa partie (définitions, théorèmes,
  étapes…), sa place, et son intitulé s'il en a un (« Théorème de Cauchy-Schwarz »). Quand aucun élément ne
  contient tous les mots à lui seul (ils sont répartis dans la fiche), la fiche est trouvée sans élément.
- On ne montre pas d'extrait du texte : couper un énoncé au milieu d'une formule LaTeX casserait son rendu.

## La route

`GET /api/search?q=…&limit=…`, publique, sans jeton. Contrat : `packages/sdk/src/search.ts`.

- `q` : le texte tapé, 200 caractères au plus. `limit` : le nombre maximal de notions, et de fiches, voulues
  (20 par défaut, de 1 à 50).
- Réponse (`SearchResults`) : `notions`, chacune comme sur la carte (`slug`, `domain`, `level`, `title`), et
  `sheets`, chacune avec son `id`, son `kind`, sa notion et `match`, l'élément trouvé : `section` (une partie de
  `SHEET_SECTIONS` : `intro`, `definitions`, `theorems`, `examples`, `goal`, `whenToUse`, `steps`, `pitfalls`,
  `workedExample`), `index` (sa place dans une partie en liste, à partir de 0, sinon `null`) et `heading` (son
  intitulé, ou `null`) ; `match` vaut `null` quand les mots sont répartis dans la fiche.
- Un `q` absent ou trop long, un `limit` qui n'est pas un entier de 1 à 50 : `400 { "error": "invalid_search_query" }`.
  Un `q` sans mot à chercher n'est pas une erreur : la réponse est vide.
- Comme la banque change peu, un navigateur garde une réponse 5 minutes (`Cache-Control: public, max-age=300`).

## Le moteur

La recherche plein texte de Postgres ([documentation](https://www.postgresql.org/docs/current/textsearch.html)),
plutôt qu'une recherche par trigrammes (`pg_trgm`) : elle connaît les familles de mots du français et classe
les résultats.

- **La configuration `french_unaccent`** retire les accents (extension `unaccent`), puis réduit chaque mot à sa
  racine française. Elle est créée par la migration `0031_search.sql`, écrite à la main : Drizzle ne connaît
  ni les extensions ni les configurations de recherche.
- **Les fiches** : la colonne `sheet.search_vector`, générée par Postgres à chaque écriture, réunit tous les
  textes du contenu ; les intitulés y pèsent plus (poids A) que le reste (poids B). Un index GIN la sert.
- **Les notions** : un index GIN sur `to_tsvector('french_unaccent', title)`. Une requête doit reprendre
  exactement cette expression pour s'en servir.
- **Le dernier mot** est cherché de deux façons : entier et réduit à sa racine, ou comme début d'un mot sans
  réduction. Réduire un mot coupé l'abîme : « déri » deviendrait « der », qui trouverait « dernier ».
- **L'élément trouvé** se calcule après coup, sur les seules fiches retenues : chaque élément est recherché à
  part, et le plus pertinent l'emporte (puis le premier dans la fiche).
- Le LaTeX des fiches est indexé comme le reste (`\frac`, `\mathbb`…) : personne ne tape ces mots, ils ne
  gênent pas.

L'implémentation est `DrizzleSearchRepository` (`packages/db/src/study/search-repository.ts`), qui implémente
le port `SearchRepository` du domaine ; le cas d'usage `searchStudy` borne le nombre de résultats.
