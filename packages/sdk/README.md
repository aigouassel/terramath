# @terramath/sdk

Le **contrat** entre le front et l'API : tout ce qui traverse le réseau (corps de requête, réponse, codes
d'erreur) est un schéma [Zod](https://zod.dev) de ce package, avec le type qui en est déduit.

- Un fichier par sujet dans `src/` : `quiz.ts`, `notion.ts`, `sheet.ts`, `search.ts`, `student.ts`, `usage.ts`,
  `anthropic-key.ts`, `discovery.ts`, et pour la fonction Neon `workshop.ts` ([atelier de questions](../../docs/question-workshop.md))
  et `sheet-workshop.ts` ([atelier de fiches](../../docs/sheet-workshop.md)).
- Il **réexporte le vocabulaire du domaine** (niveaux, domaines, notes…) : le front n'importe que
  `@terramath/sdk`, jamais `@terramath/domain`.
- **Le contrat n'est pas le domaine** : un DTO (`QuizDetail`) et une entité (`Quiz`) évoluent pour des raisons
  différentes ; l'API fait la correspondance à sa frontière ([Architecture](../../docs/architecture.md)).
- Consommé **en sources TypeScript**, sans étape de build.
- Il porte aussi **`ApiError`** (le statut HTTP et le code d'erreur d'un échec de l'API), que lancent les clients et
  que lisent le cache et les pages.

## Le cache : `@terramath/sdk/cache`

Comment un client met en cache ses lectures de l'API, avec
[TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview). C'est une entrée à part, parce
qu'elle a besoin de React : la racine du SDK (le contrat) reste importable par `apps/api` sans React.

| Export | Rôle |
| --- | --- |
| `keys` | toutes les clés de cache, en deux familles : `public` (le même pour tous) et `account` (dépend de l'utilisateur) |
| `createQueryClient`, `shouldRetry`, `PUBLIC_STALE_MS` | le client : données publiques fraîches 5 minutes, données du compte revalidées à chaque visite et au retour sur l'onglet, une erreur 4xx n'est pas retentée |
| `queryState`, `QueryState` | une lecture comme une page la lit : `loading`, `missing` (404), `error` (avec l'erreur) ou `ok` ; des données déjà là l'emportent sur un rafraîchissement raté |
| `useAccountCache`, `accountChanged` | vide les données du compte quand l'utilisateur change ; `accountChanged` est la règle, pure et testée |

Le SDK ne contient aucun texte d'interface : l'état d'erreur porte l'erreur, et l'app la traduit en message
(`apps/web/src/pageState.ts`). Comportement côté app : [apps/web](../../apps/web/README.md#le-cache).
