# CLAUDE.md

TerraMath : étudier les maths, une notion à la fois, du L1 au M2. Une **carte** de notions reliées par leurs prérequis, des **fiches** de cours et de méthode, et des **quiz** courts que Claude prépare et corrige. La carte, les domaines, les notions et les fiches sont publics ; les quiz demandent un compte, et chaque utilisateur fournit sa propre clé Anthropic (BYOK).

Le [README](README.md) est la vue d'ensemble : les pages, le repo, démarrer, et où trouver le reste. Le comportement du produit est décrit par sujet dans `docs/`, le fonctionnement de chaque workspace dans son README. Ce fichier ne garde que l'essentiel et les règles à respecter.

## Le repo

Monorepo en workspaces pnpm, Node ≥ 24, TypeScript.

```
apps/web         React 19 + Vite : l'interface, construite avec @terramath/ui ; lectures de l'API par TanStack Query
apps/api         Hono sur Node (Postgres Neon) : routes, câblage de Claude et de la base, scripts de données
apps/functions   Les fonctions Neon : `bank`, par laquelle les tâches Claude planifiées alimentent la banque en questions et en fiches, et en lisent l'avancement (docs/question-workshop.md, docs/sheet-workshop.md, docs/progress-workshop.md) ; prompts/ versionne les instructions de ces tâches
packages/claude  Tout ce qui parle à Claude, derrière une seule classe ClaudeModule : un module par besoin métier (contexte de prompt), anthropic/ pour SDK, tarification, erreurs
packages/kernel  Entity, Aggregate et ValueObject, les briques du modèle métier (ne dépend de rien)
packages/domain  Modèle métier en TypeScript pur, une entrée par contexte (curriculum, study, quiz, account) : voir docs/architecture.md
packages/db      La base, avec Drizzle : schéma, migrations (drizzle/), repositories par contexte, écritures de la banque
packages/sdk  Le SDK de l'API : le contrat (schémas Zod + types, réutilise le vocabulaire du domaine) et le cache des lectures (TanStack Query, `@terramath/sdk/cache`)
packages/ui      Design system « Carnet » : tokens, composants, Storybook
scripts          L'outillage du dépôt : `check:css-vars`, `sample-titles`, les refus des ateliers (`refused-sheets`, `refused-questions`), les écarts de niveau question–notion (`question-levels`)
```

`@terramath/kernel`, `@terramath/domain`, `@terramath/db`, `@terramath/sdk` et `@terramath/ui` sont consommés **en sources TypeScript**, sans étape de build. Le domaine ne dépend que de `@terramath/kernel` : ni Drizzle, ni Hono, ni SDK Anthropic.

```zsh
pnpm dev             # web :5173 + api :8787
pnpm typecheck       # tous les packages
pnpm check:css-vars  # toute var(--…) utilisée est définie (CSS ignore une variable inconnue sans rien dire)
pnpm test            # Vitest (projets kernel, domain, claude, sdk, ui, web, db, api:unit, api:int, functions:unit, functions:int) ; --project <nom> pour filtrer
pnpm test:storybook  # les stories de la rubrique Carte dans Chromium (hors de pnpm test)
pnpm storybook       # design system sur :6006
pnpm design-sync     # ouvre Claude Code sur /design-sync (publie le DS vers Claude Design ; lancé par Audrey)
```

## Où va quoi

- **Une règle métier** (ce qu'est une notion, qui peut lire une fiche, comment se compose un quiz) va dans `packages/domain`, dans son contexte, avec son test en mémoire. Pas dans une route, ni dans une clause `WHERE`.
- **Une entité ou un agrégat** étend `Entity<T, F>` ou `Aggregate<T, F>` de `@terramath/kernel`, avec un type générique `<Nom>Properties`, défini dans le fichier de l'entité (`class Quiz extends Aggregate<QuizProperties, QuizFormat>`). Son état (`props`) est privé : ce qu'elle expose, c'est `format()`, et chaque entité décide de ce qui reste dedans. Une entité n'est jamais sérialisée telle quelle : la route renvoie son `format()` (`notionOut`, `sheetOut`).
- **Une valeur sans identité** (un slug, une clé, une réponse) étend `ValueObject<T, F>` de `@terramath/kernel`, dans `value-objects/` : immuable, égale par ses valeurs, avec `create` et `restore`. Une valeur sans règle reste un type.
- **Un accès à la base** est un repository : son interface dans `packages/domain/src/<contexte>/repositories/<nom>-repository.ts`, son implémentation Drizzle dans `packages/db/src/<contexte>/`.
- **Un appel à Claude** passe par `packages/claude`. Ni `apps/api` ni le domaine n'importent le SDK Anthropic.
- **Ce qui traverse le réseau** (corps de requête, réponse, codes d'erreur) est un schéma Zod de `packages/sdk`.
- **Une lecture de l'API côté web** est un hook sur TanStack Query, avec sa clé dans `packages/sdk/src/cache/keys.ts` : `public` pour ce qui est le même pour tous, `account` pour ce qui dépend de l'utilisateur (vidé à la déconnexion).
- **Savoir qui est connecté côté web** passe par `useCurrentUser()` (`apps/web/src/auth/`) : aucun `authClient.useSession()` ailleurs.
- **Une route publique ne demande pas de jeton** : carte, domaines, notions, fiches, bibliothèque, découverte, page d'un quiz. Ne pas mettre une de ces pages derrière la connexion.

## Design system : règles obligatoires

Toute l'UI de `apps/web` passe par `@terramath/ui`. Principes et utilisation : [packages/ui/README.md](packages/ui/README.md).

- **Chercher avant d'écrire.** Avant de créer un élément d'interface, vérifier ce qu'exporte `packages/ui/src/index.ts` (ou Storybook). Un bouton, un lien, un champ, un tag, un bandeau, une carte, un menu viennent du DS, jamais d'un `<button>` ou d'un `<input>` stylé à la main.
- **Pas d'autre librairie d'UI.** Ni Primer, ni MUI, ni Tailwind, ni librairie de composants. Icônes : `lucide-react` uniquement.
- **Ce qui manque va d'abord dans le DS.** Un composant ou une variante absente s'ajoute dans `packages/ui` (un dossier `components/<Nom>/` avec `.tsx`, `.module.css` et `.stories.tsx`), s'exporte depuis `index.ts`, puis s'utilise dans l'app. Pas de composant local dans `apps/web` qui duplique ou contourne le DS.
- **Ne pas redessiner un composant du DS depuis l'app.** Pas de `className` qui surcharge ses couleurs, bordures ou typographie. Si le rendu ne convient pas, faire évoluer le composant (ou ajouter une prop) dans le DS.
- **Le DS reste agnostique du métier.** `packages/ui` n'importe ni `@terramath/sdk` ni KaTeX, et ne connaît pas React Router (liens via `LinkProvider`). C'est `apps/web` qui fait la correspondance : domaine → `tone`, Markdown/LaTeX → contenu rendu passé en slot.
- **Uniquement des tokens dans le CSS.** Partout (`packages/ui` comme `apps/web`), les CSS Modules n'utilisent que les variables de `packages/ui/src/styles/tokens.css` : couleurs, espacements (`--space-*`, demi-crans compris), rayons, polices, graisses (`--weight-*`), approches (`--tracking-*`). Si un token manque, l'ajouter à `tokens.css` (clair **et** sombre si c'est une couleur) plutôt que d'écrire une valeur en dur.
- **Choisir un rôle typographique, jamais une taille.** Un texte prend une paire `--text-<rôle>` / `--leading-<rôle>` (`title`, `part-title`, `section-title`, `card-title`, `lead`, `body`, `ui-lg`, `ui`, `meta`, `label`…), décrite dans Storybook (*Fondations/Typographie*). Un intertitre de page est un `SectionTitle`, pas un `<h2>` stylé.
- **Ce qui sert à rédiger une fiche reste dans les fiches.** `Statement`, `Proof` et `Section variant="study"` sont réservés à ce qui se rédige pour être étudié (fiche de cours, fiche méthode, article). Une partie de toute autre page est une `Section variant="default"` ; `variant` est obligatoire.
- **Exceptions à la règle des tokens**, et seulement elles :
  - les points de rupture des `@media` (CSS n'y accepte pas `var()`) ;
  - les épaisseurs de trait : bordures, soulignements, focus ;
  - les `em` relatifs au texte parent (code inline, taille des formules KaTeX) ;
  - les dimensions propres à un composant (taille d'une pastille, largeur d'un menu, hauteur d'un graphique) : une **variable locale nommée en tête de la règle** (`--mark-size: 22px;`), jamais une valeur nue au milieu des déclarations.
- **Les CSS Modules de l'app servent à la mise en page** : grille, placement, espacement entre composants du DS.
- **Accessibilité.** Cibles tactiles de 44 px, focus visible, jamais la couleur seule pour porter un sens, aucune violation axe dans l'onglet *Accessibility* de Storybook. Le rouge est réservé aux erreurs et aux échecs : aucun domaine n'est rouge.
- **Les deux thèmes.** Tout rendu se vérifie en clair et en sombre (`data-theme` sur `<html>`).
- **Claude Design suit le code.** L'artefact Design System « TerraMath — Carnet » est une copie de `packages/ui`, publiée par `/design-sync` ([packages/ui/README.md](packages/ui/README.md#synchronisation-avec-claude-design)). Une tâche qui change ce qu'un agent de design doit savoir (un token, l'API ou le rendu d'un composant synchronisé, un composant ajouté ou retiré) se termine en le signalant à Audrey : c'est elle qui lance `/design-sync`, la publication a un coût. Jamais de retouche à la main dans l'artefact.

## Langues

- **Le code est en anglais** : fichiers, identifiants, tables et colonnes SQL, routes, commentaires, tests, messages de commit.
- **Seul ce que voit l'utilisateur est en français.** Les valeurs stockées sont des clés anglaises stables, traduites pour l'affichage dans `apps/web/src/i18n/labels.ts`.
- L'API renvoie des codes d'erreur (`{ "error": "invalid_token" }`) ; c'est le front qui les traduit.
- La documentation (`README.md`, `docs/`, les README des workspaces, ce fichier) est en français.

## Base de données : dev et main

Deux branches Neon : `dev` (développement, tests d'intégration) et `main` (la production), dont `dev` est l'enfant. **`main` est la source de la banque** : l'API en production et les tâches Claude des ateliers ([questions](docs/question-workshop.md), [fiches](docs/sheet-workshop.md)) y écrivent directement, et `dev` n'en a qu'une copie, qui prend du retard. Aucune question ne doit être perdue : chacune a été vérifiée, et payée sur une clé Anthropic ou sur l'abonnement Claude d'Audrey.

Ce qui naît en `dev` monte toujours vers `main`. **Quand une session a introduit une migration ou généré des questions en `dev`, avant sa fin :**

```zsh
pnpm --filter @terramath/api db:migrate:main   # 1. toutes les migrations sur main
pnpm --filter @terramath/api db:copy-bank      # 2. questions, références, verdicts et notions, dev → main
```

Une session qui a modifié les fichiers de notions (`apps/api/src/db/notions/`) synchronise aussi le graphe sur les deux branches : `db:seed-notions` puis `db:seed-notions:main`. Une session qui a modifié les fiches écrites à la main (`apps/api/src/db/sheets/`) lance ensuite `db:seed-sheets` puis `db:seed-sheets:main`. Des questions écrites avec leurs notions (`apps/api/src/db/notion-questions/`) se synchronisent dans cet ordre : `db:seed-bank`, `db:migrate:main`, `db:copy-bank`, puis `db:seed-notions` et `db:seed-notions:main`. Le slug d'une notion est figé une fois synchronisé : le choisir assez précis pour ne jamais devenir ambigu ([docs/notions.md](docs/notions.md)).

Une session qui n'a introduit ni migration ni question (interface, design system, doc) ne lance ni ne propose ces commandes.

Dans l'autre sens, `dev` se remet à jour depuis `main` par une réinitialisation depuis le parent, qui remplace tout `dev`, schéma compris ([apps/api/README.md](apps/api/README.md#remettre-dev-à-jour-depuis-main)). C'est Audrey qui la lance. Ne jamais réinitialiser ni supprimer la branche Neon `dev` sans avoir d'abord fait cette copie ; ne jamais réinitialiser ni supprimer `main`.

## Tests

- Les tests d'intégration (`api:int`, `functions:int`) tournent chacun dans une **transaction annulée** : ils ne doivent jamais modifier la branche `dev`.
- **Aucun test n'appelle Anthropic** ni n'utilise de vraie clé : vérificateur et étapes de génération sont remplacés par des faux, la clé maîtresse par une clé jetable.
- Avant de considérer une tâche terminée : `pnpm typecheck`, `pnpm check:css-vars` et `pnpm test` au vert.
- Une tâche qui touche `TerraMap`, `PlaceSheet` ou leurs stories lance aussi `pnpm test:storybook`.

## Documentation à jour

Une fonctionnalité, une route, un script ou un composant qui change met à jour sa doc dans la même tâche, **là où l'information vit**. Une information vit à un seul endroit ; les autres fichiers y renvoient par un lien, sans la répéter.

- **Le comportement du produit va dans `docs/`, par sujet** : ce que fait une page, une règle, un parcours, une route de l'API. `accounts.md` (connexion, étudiant, paramètres, clé Anthropic), `notions.md` (graphe, carte, domaines, page d'une notion, bibliothèque), `study-sheets.md` (fiches), `search.md` (la recherche : notions par leur titre, fiches par leur texte), `quiz.md` (pages des quiz, génération, correction, consommation), `question-bank.md`, `exercises.md` (une question vue comme un exercice public ; à l'écran « exercice », dans le code `question`), `question-workshop.md` (les tâches Claude qui alimentent la banque en questions, la fonction Neon), `sheet-workshop.md` (les tâches Claude qui écrivent et vérifient les fiches), `progress-workshop.md` (les tâches Claude qui rendent l'avancement des fiches et des exercices, par niveau et par domaine), `tutoring.md` (le tuteur conversationnel : séances sur un exercice), `discovery-mode.md`, `domain-focus.md` (domaines en focus, niveau par domaine), `m2.md` (l'ajout du niveau M2 : décisions, questions ouvertes, sujets mis de côté, avancement), `architecture.md`, `deployment.md`. Un sujet qui n'a pas de fichier en reçoit un.
- **Le fonctionnement d'un workspace va dans son README** (`apps/web`, `apps/api`, `apps/functions`, `packages/claude`, `packages/db`, `packages/domain`, `packages/sdk`, `packages/ui`) : sa structure, ses variables, ses scripts, ses tests, ses conventions techniques. Pour le design system, la story aussi.
- **Le `README.md` racine reste une synthèse.** Il ne décrit aucune fonctionnalité : il ne change que si la liste des pages, la liste des workspaces ou des documents, les commandes de démarrage ou les commandes à la racine changent. Ne jamais y ajouter le détail d'une fonctionnalité, même en une ligne : mettre un lien.
- **Vérifier ce que le changement rend faux ailleurs** : les autres documents du sujet, `docs/roadmap.md`, `docs/ideas.md`, et les liens vers une section renommée ou déplacée.
- Ce fichier se met à jour quand une règle ou la structure du repo change.

## Suivi

La feuille de route vit dans `docs/roadmap.md`, les idées mises de côté dans `docs/ideas.md`. L'avancement est suivi en issues dans le projet GitHub TerraMath : une issue par tâche, les idées à investiguer en `[EPIC]`. Un commit cite son issue (`Refs #n`).

## Serveurs MCP

`.mcp.json`, à la racine, déclare les serveurs MCP du repo : Neon, restreint au projet `terramath`, et Render. Les deux s'authentifient par OAuth (`/mcp` dans Claude Code) : aucune clé dans ce fichier. Un serveur MCP utile au repo s'ajoute là, pas dans une configuration personnelle.

## Déploiement

On déploie de deux façons (Render, branche Neon `main`) : à la main depuis le dashboard Render, l'usage courant, ou par un tag git `v*`. Pousser sur `main` ne déploie rien. C'est Audrey qui déploie. Voir [docs/deployment.md](docs/deployment.md).
