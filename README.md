# TerraMath 🍋

Étudier les maths, une notion à la fois, du L1 au M2. TerraMath réunit trois choses :

- **une carte** de 347 notions reliées par leurs prérequis, pour se repérer ;
- **des fiches** de cours et de méthode, une par notion, pour revoir ;
- **des quiz courts** (trois questions) que Claude prépare puis corrige comme un professeur, pour s'entraîner.

La carte, les domaines, les notions et les fiches sont **libres d'accès**. Les quiz demandent un compte, et chaque
utilisateur y branche **sa propre clé Anthropic** (BYOK) : les appels à Claude sont facturés sur son compte.

Le projet est né de [Petit Lemme](docs/petit-lemme.md), la description produit d'origine, centrée sur les quiz.

Ce fichier est la vue d'ensemble. Le fonctionnement de chaque partie est décrit [par sujet dans
`docs/`](#la-documentation), et chaque workspace a [son README](#le-dépôt).

## Les pages

| Adresse | Accès | Ce qu'on y trouve |
| --- | --- | --- |
| `/` | tous | L'index des domaines, lu à un niveau ou à tous. |
| `/connexion` | visiteur | Connexion ou inscription, par code reçu par email ou par Google. |
| `/carte` | tous | La carte des notions, avec ses filtres. |
| `/domaines/:domain` | tous | Le programme d'un domaine par niveau. |
| `/notions/:slug` | tous | Une notion : sa fiche de cours et sa fiche méthode, ses prérequis, ce à quoi elle mène. |
| `/bibliotheque` | tous | La recherche dans les fiches, une ligne par notion. |
| `/recherche` | tous | La recherche globale : les notions par leur titre, les fiches par leur texte. Aussi depuis la loupe de l'en-tête, ou ⌘K / Ctrl K. |
| `/exercices` | tous | Tous les exercices de la banque, filtrables par niveau et par domaine. |
| `/quiz` | tous | Le second onglet de la page Exercices : la liste de ses quiz, par jour, et « Nouveau quiz ». Un visiteur y est invité à créer un compte ou à essayer le mode découverte. |
| `/exercice/:questionId` | tous | Un exercice : une question de la banque, son énoncé, son corrigé et ses notions. |
| `/quiz/:slug` | tous | Un quiz. Son auteur y répond et s'y fait corriger ; les autres en voient les questions et les solutions. |
| `/decouverte`, `/decouverte/:slug` | tous | Le mode découverte : essayer un quiz existant, sans compte et sans Claude. |
| `/parametres/…` | connecté | Les paramètres, une adresse par section : Profil, Carte, Compte, Consommation. |

## La documentation

Le comportement du produit est décrit **par sujet** dans `docs/` :

| Sujet | Document |
| --- | --- |
| Connexion, niveau et domaines préférés de l'étudiant, paramètres, clé Anthropic | [Comptes](docs/accounts.md) |
| Le graphe de notions, la carte, les domaines, la page d'une notion, la bibliothèque | [Notions](docs/notions.md) |
| Les domaines en focus, le niveau par domaine (à construire) | [Domaines en focus](docs/domain-focus.md) |
| Les fiches de cours et de méthode | [Fiches et notions](docs/study-sheets.md) |
| La recherche dans les notions et le texte des fiches | [Recherche](docs/search.md) |
| Les pages des quiz, la génération, la correction, la consommation | [Quiz](docs/quiz.md) |
| La composition d'un quiz à partir de la banque partagée | [Banque de questions](docs/question-bank.md) |
| Les exercices : une question publique avec son corrigé, la page Exercices, tirer un exercice (à construire) | [Exercices](docs/exercises.md) |
| Travailler un exercice en dialogue avec Claude (à construire) | [Tuteur conversationnel](docs/tutoring.md) |
| L'ajout du niveau M2 : décisions, questions ouvertes, avancement (en pause) | [Niveau M2](docs/m2.md) |
| Les tâches Claude qui rédigent et vérifient des questions | [Atelier de questions](docs/question-workshop.md) |
| Les tâches Claude qui rédigent et vérifient des fiches | [Atelier de fiches](docs/sheet-workshop.md) |
| Les tâches Claude qui rendent l'avancement des fiches et des exercices, par niveau et par domaine | [Atelier d'avancement](docs/progress-workshop.md) |
| Essayer un quiz sans compte | [Mode découverte](docs/discovery-mode.md) |
| La couleur des domaines | [Tags de domaine](docs/domain-tags.md) |
| Le citron, et sa page (plus proposée) | [Le citron, objet mathématique](docs/citron-mathematique.md) |
| Le domaine, ses contextes, les adaptateurs | [Architecture](docs/architecture.md) |
| Render, la CI, livrer une version | [Déploiement](docs/deployment.md) |
| Ce qui est fait, ce qui vient, ce qui est mis de côté | [Feuille de route](docs/roadmap.md), [Idées](docs/ideas.md) |

## Le dépôt

Monorepo en workspaces pnpm, Node ≥ 24, TypeScript. Chaque workspace a un README qui dit comment il est
construit, comment il se lance et comment il se teste.

| Workspace | Rôle | README |
| --- | --- | --- |
| `apps/web` | React 19 + Vite : l'interface, construite avec le design system | [apps/web](apps/web/README.md) : navigation, cache, rendu des formules, affichage |
| `apps/api` | Hono sur Node (Postgres Neon) : routes, câblage de Claude et de la base | [apps/api](apps/api/README.md) : variables, base de données, branches dev et main, scripts `db:*` |
| `apps/functions` | Les fonctions Neon : `bank`, la porte d'entrée de la banque pour les tâches Claude | [apps/functions](apps/functions/README.md) : variables, déploiement |
| `packages/kernel` | Les briques du modèle métier : `Entity`, `Aggregate` et `ValueObject` | [packages/kernel](packages/kernel/README.md) |
| `packages/domain` | Le modèle métier en TypeScript pur, une entrée par contexte | [packages/domain](packages/domain/README.md) |
| `packages/claude` | Tout ce qui parle à Claude, derrière une seule classe `ClaudeModule` | [packages/claude](packages/claude/README.md) : génération, correction, prix |
| `packages/db` | La base, avec Drizzle : schéma, migrations, repositories | [packages/db](packages/db/README.md) |
| `packages/sdk` | Le SDK de l'API : le contrat (schémas Zod, types) et le cache des lectures | [packages/sdk](packages/sdk/README.md) |
| `packages/ui` | Design system « Carnet » : tokens, composants, Storybook | [packages/ui](packages/ui/README.md) : règles, composants, tests de stories |
| `scripts` | L'outillage du dépôt : la vérification des variables CSS, les refus des ateliers | [scripts](scripts/README.md) |

- `@terramath/kernel`, `@terramath/domain`, `@terramath/db`, `@terramath/sdk` et `@terramath/ui` sont consommés **en sources TypeScript**, sans étape
  de build.
- **Le domaine ne dépend que de `@terramath/kernel`** : ni Drizzle, ni Hono, ni SDK Anthropic.
- **Le design system** se parcourt avec `pnpm storybook`, ou en ligne sur
  https://aigouassel.github.io/terramath/. Claude Design en a une copie, l'artefact
  [TerraMath — Carnet](https://claude.ai/artifact/Fjo2Lhk1dGCcNd3Zi5Bdm9)
  ([synchronisation](packages/ui/README.md#synchronisation-avec-claude-design)).

## Démarrer

```zsh
pnpm install
cp apps/api/.env.example apps/api/.env   # DATABASE_URL + NEON_AUTH_URL (branche Neon dev) + BYOK_MASTER_KEYS
cp apps/web/.env.example apps/web/.env   # VITE_NEON_AUTH_URL (même branche)
pnpm --filter @terramath/api db:migrate
pnpm dev        # web sur http://localhost:5173, api sur http://localhost:8787/api
# connecte-toi une première fois dans l'app, puis :
pnpm --filter @terramath/api db:seed toi@exemple.fr   # 3 quiz d'exemple pour ce compte
```

Les variables et la base : [apps/api](apps/api/README.md).

## Commandes

À la racine :

| Commande | Effet |
| --- | --- |
| `pnpm dev` | web + api en parallèle, avec rechargement |
| `pnpm typecheck` | vérification des types de tous les packages |
| `pnpm check:css-vars` | vérifie que chaque `var(--…)` du front et du design system est définie |
| `pnpm test` / `pnpm test:watch` | tests Vitest (une fois / en continu) |
| `pnpm test:storybook` | stories de la Carte, dans un navigateur |
| `pnpm storybook` / `pnpm build-storybook` | le design system sur :6006 / son build statique |
| `pnpm design-sync` | ouvre Claude Code sur `/design-sync` ([packages/ui](packages/ui/README.md#synchronisation-avec-claude-design)) |
| `pnpm build` | build de production du front |
| `pnpm sample-titles` | affiche des titres de quiz d'exemple, pour juger les listes de mots |
| `pnpm refused-sheets:main` / `pnpm refused-questions:main` | les derniers refus des ateliers sur `main`, `:dev` pour `dev` ([scripts](scripts/README.md#les-refus-des-ateliers)) |
| `pnpm question-levels:main` | les liens question–notion de niveaux différents sur `main`, `:dev` pour `dev` ([scripts](scripts/README.md#les-niveaux-des-questions-et-de-leurs-notions)) |

Les commandes de la base (`db:*`) sont dans [apps/api](apps/api/README.md#scripts).

## Tests

[Vitest](https://vitest.dev), un seul `pnpm test` à la racine, découpé en projets : `kernel`, `domain`, `claude`, `sdk`,
`ui`, `web`, `db`, `api:unit`, `api:int`, `functions:unit` et `functions:int` (`pnpm test --project web` pour en filtrer un). Ce que couvre chacun est
dans le README de son workspace.

- Seuls `api:int` et `functions:int` ont besoin de la base : ils tournent contre la branche Neon `dev`, chaque test dans une
  transaction annulée.
- **Aucun test n'appelle Anthropic** ni n'utilise de vraie clé.
- `pnpm test:storybook` est à part : il lance des stories dans un vrai navigateur
  ([packages/ui](packages/ui/README.md#storybook)).

## Conventions

- **Le code est en anglais** : noms de fichiers, identifiants, tables et colonnes SQL, routes de l'API,
  commentaires, tests, messages de commit.
- **Seul ce que voit l'utilisateur est en français** : les textes de l'interface, et les adresses des pages.
- **La documentation est en français** : ce fichier, `docs/`, les README des workspaces, `CLAUDE.md`.
- **Une information vit à un seul endroit** : le comportement du produit dans `docs/`, le fonctionnement d'un
  workspace dans son README, et ce fichier n'en garde que la vue d'ensemble.

## Déploiement

En prod, un seul service Render sert l'API et le front compilé (branche Neon `main`). **On déploie à la main
depuis Render ou par un tag git** `v*` : pousser sur `main` ne déploie rien. Mise en place, CI, variables et limites :
[Déploiement](docs/deployment.md).

## Feuille de route

La vue d'ensemble est dans [docs/roadmap.md](docs/roadmap.md), les idées mises de côté dans
[docs/ideas.md](docs/ideas.md). L'avancement est suivi en issues dans le projet GitHub
[TerraMath](https://github.com/users/aigouassel/projects/5).
