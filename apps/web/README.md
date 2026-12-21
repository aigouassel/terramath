# @terramath/web

L'interface de TerraMath : React 19 et [Vite](https://vite.dev), construite avec le design system
[`@terramath/ui`](../../packages/ui/README.md). Elle lit l'API par TanStack Query et partage son contrat avec elle
(`@terramath/sdk`).

Ce que fait chaque page est décrit par sujet dans [`docs/`](../../docs/) ; la liste des pages est dans le
[README racine](../../README.md#les-pages).

```
src/App.tsx      les routes et la barre du haut
src/pages/       une page par fichier ; leurs CSS Modules ne font que de la mise en page
src/pageState.ts l'état d'une lecture pour les pages (l'erreur du SDK devient un message français)
src/auth/ byok/ student/ notions/ quiz/ search/ usage/   par sujet : les hooks de lecture et les utilitaires purs
src/i18n/        les libellés français des clés stockées
src/math/        le rendu Markdown + LaTeX
src/theme/       les préférences d'affichage
src/routing/     l'ancre React Router donnée au design system (LinkProvider)
```

## Lancer

```zsh
cp apps/web/.env.example apps/web/.env   # VITE_NEON_AUTH_URL : l'URL Neon Auth de la branche dev (publique)
pnpm dev                                 # depuis la racine : web sur http://localhost:5173
pnpm build                               # depuis la racine : build de production
```

En dev, Vite relaie `/api/*` vers l'API.

## Règles

- **Toute l'interface passe par le design system.** Pas de `<button>` stylé à la main, pas d'autre librairie
  d'UI ; ce qui manque s'ajoute d'abord dans `packages/ui`. Les règles complètes : [README du design
  system](../../packages/ui/README.md).
- **Seul ce que voit l'utilisateur est en français** : les textes, et les adresses des pages (`/bibliotheque`,
  `/parametres`). Les valeurs stockées sont des clés anglaises stables (`series`, `correct`…), traduites pour
  l'affichage dans `src/i18n/labels.ts`. L'API renvoie des codes d'erreur ; c'est ici qu'ils sont traduits.
- **Une lecture de l'API est un hook** sur TanStack Query, avec sa clé dans `packages/sdk/src/cache/keys.ts`.
- **Une page demande qui est connecté à `useCurrentUser()`**, jamais au client d'authentification : voir
  [L'utilisateur connecté](#lutilisateur-connecté).

## L'utilisateur connecté

Tout ce que l'app sait de la session vit dans `src/auth/`, derrière un contexte React.

| Fichier | Rôle |
| --- | --- |
| `client.ts` | l'adaptateur Neon Auth, seul fichier qui connaît `@neon/neon-js` : envoyer un code, se connecter, le jeton pour l'API |
| `CurrentUserProvider.tsx` | le provider, monté dans `main.tsx` : **seul à lire la session**, il vide le cache du compte quand l'utilisateur change, remarque une session expirée et porte la déconnexion |
| `useCurrentUser.ts` | le hook des pages : `{ current, expired, signOut }` |
| `ByAccount.tsx` | la fourche d'une page entre la vue d'un visiteur et celle d'un connecté (`visitor`, `signedIn`) ; rien pendant la lecture de la session |
| `currentUser.ts` | l'état `CurrentUser` (`loading`, `visitor`, `signedIn` avec `{ id, email }`) et ses règles pures |
| `sessionRefused.ts` | le signal par lequel `api.ts` prévient le provider qu'un appel a été refusé (`401`) |
| `returnPath.ts` | l'adresse de connexion qui ramène à une page (`?retour=`), et sa validation |

- **Aucun `authClient.useSession()` hors de `src/auth/`.** Une page lit `useCurrentUser().current.kind`.
- **Une page qui diffère selon le profil se sépare en une vue par profil**, derrière un seul `ByAccount` : chaque
  vue rassemble la logique de son profil, et rien en dessous ne redemande qui est connecté. Les parties communes
  sont des composants sans logique de profil, que chaque vue assemble (la page d'un exercice :
  `src/exercises/VisitorExercise.tsx`, `StudentExercise.tsx`, `ExerciseParts.tsx`).
- **L'étudiant reste une lecture du cache** : `useStudent` s'appuie sur `useCurrentUser` et n'interroge l'API
  que pour un utilisateur connecté. Pas de second contexte.
- **Les règles sont des fonctions pures**, testées sans DOM (`currentUserState`, `sessionExpired`,
  `isSessionRefusal`, `returnPath`) ; le provider et le hook ne font que les brancher.
- Un lien vers la connexion qui doit ramener quelque part se construit avec `signInPath(chemin)`.

Ce que voit l'utilisateur (retour après connexion, session expirée) :
[Comptes](../../docs/accounts.md#authentification).

## La navigation

**La barre du haut** porte « La bibliothèque » et « Les domaines » pour tout le monde. Un utilisateur connecté y
trouve aussi « La carte » et « Les exercices » ; un visiteur aussi, sur les pages publiques. « Les exercices » est la page courante à `/exercices` comme à `/quiz`, ses deux onglets. Le
**menu du compte** ne garde que les Paramètres et la déconnexion. À gauche, tout le monde
trouve le logo, qui mène à l'accueil, l'index des domaines. À droite, un visiteur trouve un menu burger qui rassemble
« Se connecter » et « Créer un compte », sur toutes les pages (`src/auth/UserMenu.tsx`).

Trois anciennes adresses redirigent : `/registre` vers `/quiz`, `/consommation` vers `/parametres/consommation`,
`/domaines` vers `/` (niveau compris). La page du citron n'a plus de route : son code reste dans `src/pages/lemon/`.

## Le cache

Toutes les lectures de l'API passent par **TanStack Query**
([doc](https://tanstack.com/query/latest/docs/framework/react/overview)) : un seul cache pour l'app
(`@terramath/sdk/cache`, voir [packages/sdk](../../packages/sdk/README.md)). Une page déjà visitée s'affiche tout de suite, puis se met à jour si ses données ont vieilli.

- **Deux familles de clés** (`keys`, dans le SDK) :
  - `public` (carte, notions, fiches, bibliothèque, découverte) : fraîches **5 minutes**, comme le
    `Cache-Control: public, max-age=300` de l'API ;
  - `account` (quiz, consommation, clé API, étudiant) : **revalidées à chaque visite**, et **vidées quand
    l'utilisateur change** (déconnexion, session expirée, autre compte), par `useAccountCache`, appelé par
    `CurrentUserProvider`.
- **Polling** : la liste des quiz se recharge toutes les 5 secondes tant qu'un quiz est en préparation, une
  séance avec le tuteur toutes les 3 secondes tant qu'une réplique s'écrit.
- **Après une action** : la réponse de l'API est écrite directement dans le cache ; ce qu'elle rend périmé est
  invalidé et se recharge.
- **Échecs** : une erreur `4xx` n'est pas retentée, une panne réseau ou serveur l'est une fois. Des données déjà
  affichées restent à l'écran si un rafraîchissement échoue.

Les hooks (`useQuiz`, `useRegistry`, `useNotion`, `useStudent`…) rendent un état
`{ kind: "loading" | "ok" | … }` : les pages ne voient pas le cache. Le SDK fournit `queryState`, qui garde
l'erreur d'un échec ; `pageState` (`src/pageState.ts`) la traduit en message français, car le SDK ne connaît aucun
texte d'interface.

## Le rendu des formules

- **Markdown + LaTeX** avec `react-markdown`, `remark-math` et `rehype-katex`, sans HTML brut. Les `$$…$$`
  écrits en ligne sont mis sur leurs propres lignes pour être centrés.
- `katex` doit rester sur la même version que celle de `rehype-katex` (0.16) : la feuille de style et le HTML
  doivent venir de la même version.
- **Partout dans l'app** : `src/math/Md.tsx`, un `Prose` du design system autour d'un `MathText`. Le design
  system, lui, ne connaît pas KaTeX : le contenu rendu lui est passé en slot.
- **Sur une ligne de l'interface** (un intitulé dans une liste de résultats) : `<MathText inline>`, un `<span>`
  sans paragraphe, pour un texte court ; jamais pour un énoncé.

## L'affichage

Le bouton œil de l'en-tête, ou « Régler l'affichage » dans la section Compte des Paramètres, ouvre une modale de
préférences, appliquées tout de suite et gardées **sur l'appareil seulement** (`localStorage`, clé
`TerraMath:display`, rien en base) :

- **Thème** (auto, clair, sombre) et **Taille du texte** (petite, normale, grande, très grande) ;
- trois interrupteurs : **Contraste renforcé**, **Animations réduites**, **Daltonien friendly**.

Tant que le lecteur n'y a pas touché, « Contraste renforcé » reflète le réglage de l'appareil
(`prefers-contrast`). Des animations réduites demandées par l'appareil (`prefers-reduced-motion`) s'appliquent
toujours.

`src/theme/displayPreferences.ts` lit et valide le stockage, puis pose les attributs sur `<html>`
(`data-theme`, `data-contrast`, `data-motion`, `data-text-size`, `data-palette`) que lisent les tokens du design
system. `index.html` applique les mêmes règles avant le premier affichage, pour éviter tout flash.

## Tests

```zsh
pnpm test --project web
```

Les utilitaires purs du front, sans navigateur : LaTeX, graphique de consommation, préférences d'affichage,
filtres de la carte et de la bibliothèque, niveau de l'étudiant, cache. Le rendu des composants se vérifie dans
le Storybook du design system.
