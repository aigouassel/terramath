# @terramath/db

La base de TerraMath, avec Drizzle : le schéma, les migrations, et les implémentations des repositories
que le domaine définit. Le package est consommé **en sources TypeScript**, sans étape de build, par tout ce
qui lit ou écrit en base : `apps/api` et `apps/functions`.

Il existe pour qu'une application n'en importe pas une autre : ce qui doit écrire dans la banque de
questions avec les mêmes règles que l'API dépend de ce package, pas de `apps/api`.

```
src/schema.ts          les tables et les enums (construits depuis le vocabulaire du domaine)
src/client.ts          createDb(url, { max }) et le type Db (la base, ou une transaction ouverte)
src/migrations.ts      latestMigration() : la dernière migration du dépôt
src/check-neon-auth.ts le préalable de `migrate` : Neon Auth est activé sur la branche visée
src/account/           clé Anthropic, profil, consommation ; le type Keyring
src/quiz/              banque, quiz, génération, tirage d'un exercice, tutorat ; écritures de la banque (bank.ts), contrôle des liens de référence (url-loads.ts), titres des quiz (title.ts)
src/study/             notions, fiches (lectures publiques et atelier de fiches), étudiant
drizzle/               les migrations SQL et leur journal
sql/                   les scripts SQL à lancer à la main (le compte de test de dev)
```

## Ce qu'il exporte

| Entrée | Contenu |
| --- | --- |
| `@terramath/db` | `createDb`, `Db`, `latestMigration` |
| `@terramath/db/schema` | les tables et les enums |
| `@terramath/db/account` | `DrizzleAnthropicKeyRepository`, `DrizzleProfileRepository`, `DrizzleUsageRepository`, `Keyring`, `SealedSecret` |
| `@terramath/db/quiz` | `DrizzleBankRepository`, `DrizzleDrawRepository`, `DrizzleQuizRepository`, `DrizzleRevisionRepository`, `DrizzleTutoringRepository`, `DrizzleGenerationRepository`, `DrizzleWorkshopRepository`, `addToBank`, `placeInQuiz`, `fillSlots`, `drawQuizTitle`, `slugOf` |
| `@terramath/db/study` | `DrizzleNotionRepository`, `DrizzleSearchRepository`, `DrizzleSheetRepository`, `DrizzleSheetWorkshopRepository`, `DrizzleStudentRepository` |

## Conventions

- **Un repository implémente un port du domaine** (`packages/domain/src/<contexte>/repositories/`) et reçoit
  un `Db` par son constructeur : la base, ou la transaction d'un test.
- **Chaque application ouvre sa propre connexion** avec `createDb` et choisit la taille de son pool. Le
  package ne lit aucune variable d'environnement à l'exécution.
- **Le chiffrement n'est pas ici** : `DrizzleAnthropicKeyRepository` reçoit un `Keyring`, que l'application
  construit depuis ses clés maîtresses (`apps/api/src/byok/keyring.ts`).

## Migrations

```zsh
pnpm --filter @terramath/db generate       # une migration SQL depuis src/schema.ts
pnpm --filter @terramath/db migrate        # sur la branche dev
pnpm --filter @terramath/db migrate:main   # sur la branche main
pnpm --filter @terramath/db studio         # Drizzle Studio
```

- Les commandes `db:generate`, `db:migrate`, `db:migrate:main` et `db:studio` de `@terramath/api` font la
  même chose : elles délèguent ici.
- **Une seule configuration de base** : ces commandes lisent `apps/api/.env` (`DATABASE_URL` pour `dev`,
  `MAIN_DATABASE_URL` pour `main`). Les branches et la règle de synchronisation sont décrites dans le
  [README de l'API](../../apps/api/README.md#base-de-données).
- Une migration générée peut se compléter à la main, quand il faut dire ce que valent les lignes déjà là
  (`0018_question_status.sql`), ou créer ce que Drizzle ne connaît pas : l'extension `unaccent` et la
  configuration de recherche `french_unaccent` (`0031_search.sql`, voir [la recherche](../../docs/search.md#le-moteur)).

## Le compte de test de dev

Les tests d'intégration de l'API agissent au nom de `dev@terramath.local`, un utilisateur de Neon Auth sur la
branche `dev`. `main` ne l'a pas : une [réinitialisation de dev depuis
main](../../apps/api/README.md#remettre-dev-à-jour-depuis-main) l'efface. Pour le recréer :

```zsh
pnpm --filter @terramath/db dev-test-account
```

- La commande lance `sql/dev-test-account.sql` avec `psql`, toujours sur `DATABASE_URL` (`dev`) : jamais sur
  `main`. Elle est idempotente, et affiche l'identifiant du compte.
- **Seule la ligne `neon_auth."user"` est créée** : c'est tout ce que lisent les tests. Neon Auth hache
  lui-même les mots de passe, aucun SQL ne peut en poser un : le compte ne sert pas à se connecter par mot
  de passe.

## Tests

`pnpm test --project db` : les titres des quiz, sans base. Les repositories se testent à travers les routes
(ou directement, comme `DrizzleTutoringRepository` dans `apps/api/src/tutoring/` et `DrizzleSearchRepository` dans `apps/api/src/search/`), contre la branche `dev`, dans les projets `api:int` de [`apps/api`](../../apps/api/README.md#tests) et `functions:int` de
[`apps/functions`](../../apps/functions/README.md#tests).
