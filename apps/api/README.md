# @terramath/api

L'API de TerraMath : [Hono](https://hono.dev) sur Node, [Drizzle](https://orm.drizzle.team) sur Postgres
([Neon](https://neon.tech)). Elle porte les routes, les repositories et le câblage de Claude. Les règles métier
sont dans `@terramath/domain`, les appels à Claude dans `@terramath/claude`, le contrat (corps de requête,
réponses, codes d'erreur) dans `@terramath/sdk`.

Ce que font les routes est décrit par sujet dans [`docs/`](../../docs/) ; l'organisation du code dans
[Architecture](../../docs/architecture.md).

```
src/app.ts             les routes, montées sur leurs dépendances (AppDeps)
src/index.ts           le démarrage : branche Claude et les repositories, sert le front en prod
src/auth.ts            vérification du JWT de session
src/byok/              la clé Anthropic de l'utilisateur, chiffrée
src/student/ notions/ sheets/ quiz/ generation/ discovery/ tutoring/   une famille de routes par dossier
src/db/                client, scripts de synchronisation, données écrites à la main (notions, fiches, questions)
test/                  de quoi tester : app, base, jetons
```

## Lancer

```zsh
cp apps/api/.env.example apps/api/.env
pnpm --filter @terramath/api db:migrate
pnpm dev                                              # depuis la racine : api sur http://localhost:8787/api
pnpm --filter @terramath/api db:seed toi@exemple.fr   # 3 quiz d'exemple, après une première connexion dans l'app
```

`apps/api/.env` :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | la branche Neon `dev`, URL de connexion **directe** (sans `-pooler`) |
| `NEON_AUTH_URL` | l'URL Neon Auth de la même branche |
| `BYOK_MASTER_KEYS` | les clés maîtresses qui chiffrent les clés Anthropic ([Comptes](../../docs/accounts.md#clé-api-anthropic-byok)) |
| `MAIN_DATABASE_URL` | URL directe de la branche `main`, pour les commandes `:main` et `db:copy-bank` ; jamais commitée |
| `DEV_TEST_PASSWORD` | le mot de passe du compte de test |
| `PORT` | 8787 par défaut |

## Base de données

Postgres sur Neon, projet `terramath` (`aws-eu-central-1`, Postgres 18) :

| Branche Neon | Usage |
| --- | --- |
| `main` | la production : Neon Auth activé, migrations à jour, reçoit la banque de questions de `dev` |
| `dev` | développement local et tests d'intégration |

Le schéma, les migrations et les repositories Drizzle sont dans [`@terramath/db`](../../packages/db/README.md).
L'API y ouvre sa connexion (`src/db/client.ts`) ; les commandes `db:generate`, `db:migrate*` et `db:studio`
d'ici délèguent à ce package.

> Neon Auth doit être activé sur une branche avant d'y appliquer les migrations (la `0002` référence
> `neon_auth.user`). `db:migrate` le vérifie d'abord (`packages/db/src/check-neon-auth.ts`) et s'arrête avec un message
> explicite sinon.

### Règle : rien de ce qui est payé en dev n'est perdu

`main` est la source de la banque : l'API en production et les tâches Claude des ateliers
([questions](../../docs/question-workshop.md), [fiches](../../docs/sheet-workshop.md)) y écrivent directement. `dev`, branche enfant de `main`,
n'en a qu'une copie. Chaque question est vérifiée et payée, sur une clé Anthropic ou sur un abonnement Claude.
**Quand une session a introduit une migration ou généré des questions en `dev`, avant sa fin :**

```zsh
pnpm --filter @terramath/api db:migrate:main   # d'abord : toutes les migrations sur main
pnpm --filter @terramath/api db:copy-bank      # puis : questions, références, verdicts et notions, dev → main
```

- `db:copy-bank` refuse de copier si `dev` ou `main` n'a pas toutes les migrations du dépôt.
- La copie est idempotente : une question déjà présente sur `main` (même `id`, ou même niveau, domaine et
  énoncé) est ignorée.
- Seules les questions de la banque sont copiées (`question`, `reference`) : quiz et séances de tutorat
  dépendent des comptes, propres à chaque branche, et les fiches de l'atelier s'écrivent sur `main`.
- **Notions** : quand les fichiers de notions changent, ou après avoir copié de nouvelles questions, lancer
  `db:seed-notions` puis `db:seed-notions:main` ([Notions](../../docs/notions.md#synchroniser-une-branche)).
- **Fiches** : après les notions, `db:seed-sheets` puis `db:seed-sheets:main`.
- Ne jamais réinitialiser ni supprimer `dev` sans avoir fait cette copie.

### Remettre dev à jour depuis main

Les questions écrites sur `main` (production, atelier) n'arrivent pas seules sur `dev`. Pour les y retrouver,
réinitialiser `dev` depuis son parent, dans la console Neon ou avec `neon branches reset dev --parent`
([Reset from parent](https://neon.com/docs/guides/reset-from-parent)). Dans cet ordre :

1. `db:migrate:main` puis `db:copy-bank` : la réinitialisation remplace tout `dev`, données et schéma. Ce qui
   n'existe que sur `dev` est perdu : questions non copiées, mais aussi comptes, quiz et séances de test.
2. La réinitialisation.
3. `db:migrate` : une migration appliquée seulement sur `dev` a disparu avec le reste.

`main` ne se réinitialise jamais.

## Scripts

`pnpm --filter @terramath/api <commande>` :

| Commande | Effet |
| --- | --- |
| `dev` | lance l'API avec rechargement (c'est ce que fait `pnpm dev` à la racine) |
| `start` | lance l'API (lit `.env` s'il existe ; sert le front si `WEB_DIST_DIR` est défini) |
| `db:generate` | génère une migration SQL depuis le schéma |
| `db:migrate` / `db:migrate:main` | applique les migrations en attente sur `dev` / sur `main` |
| `db:copy-bank` | copie la banque de questions de `dev` vers `main`, avec leurs références, leurs verdicts et leurs notions ([notions.md](../../docs/notions.md)) |
| `db:seed <email>` | (ré)initialise 3 quiz d'exemple pour un compte |
| `db:seed-bank` | ajoute à la banque de `dev` les questions rédigées de `src/db/bank-questions.ts` et `src/db/notion-questions/` |
| `db:seed-notions` / `db:seed-notions:main` | synchronise le graphe de notions de `src/db/notions/` |
| `db:seed-sheets` / `db:seed-sheets:main` | synchronise les fiches écrites à la main de `src/db/sheets/`, en `verified` ; celles de l'[atelier de fiches](../../docs/sheet-workshop.md) ne sont pas touchées, sauf celle de même notion et de même type, remplacée |
| `db:backfill-quiz-titles` (`:main`) | donne un titre aux quiz qui n'en ont pas |
| `db:studio` | explorateur Drizzle Studio |

## Tests

```zsh
pnpm test --project api:unit   # sans base
pnpm test --project api:int    # contre la branche dev
```

| Projet | Ce qui est testé | Besoins |
| --- | --- | --- |
| `api:unit` | JWT et middleware d'auth, chiffrement BYOK, validation des fiches, des questions écrites à la main et du graphe réel, rythme des tâches de fond, liens vers les notions que copie `db:copy-bank`. | aucun (clés générées en test) |
| `api:int` | Les routes contre la vraie base : quiz, tutorat, consommation, clé Anthropic, étudiant, notions, fiches. | `apps/api/.env` (branche `dev`) et le compte de test |

- **Compte de test** de la branche `dev` : `dev@terramath.local`, mot de passe dans `apps/api/.env`
  (`DEV_TEST_PASSWORD`). Il est créé une fois dans Neon Auth.
- Chaque test d'intégration s'exécute dans une **transaction annulée** : la branche `dev` n'est jamais modifiée.
- **Aucun test n'appelle Anthropic** ni n'utilise de vraie clé : le vérificateur et les étapes de génération sont
  remplacés par des faux, et la clé maîtresse par une clé jetable.
