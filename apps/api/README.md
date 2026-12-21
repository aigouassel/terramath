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
src/student/ notions/ sheets/ search/ quiz/ generation/ discovery/ tutoring/   une famille de routes par dossier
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
| `DEV_TEST_PASSWORD` | le mot de passe du compte de test, s'il a été créé par inscription ; aucun code ne le lit, et le compte que recrée `dev-test-account` n'en a pas |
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

- `db:copy-bank` refuse de copier si `dev` ou `main` n'a pas toutes les migrations du dépôt, et ne copie rien
  si un lien vers une notion lierait une question à une notion d'un autre niveau : il les liste
  ([les notions d'une question](../../docs/question-bank.md#les-notions-dune-question)).
- La copie est idempotente : une question déjà présente sur `main` (même `id`, ou même niveau, domaine et
  énoncé) est ignorée, **avec ses références et ses verdicts** : seules les questions que la copie insère
  apportent les leurs. Une [révision](#réviser-des-questions) faite sur `main` garde ainsi ses nouvelles
  références, même si `dev` a encore l'ancienne version de la question.
- Seules les questions de la banque sont copiées (`question`, `reference`) : quiz et séances de tutorat
  dépendent des comptes, propres à chaque branche, et les fiches de l'atelier s'écrivent sur `main`.
- **Notions** : quand les fichiers de notions changent, ou après avoir copié de nouvelles questions, lancer
  `db:seed-notions` puis `db:seed-notions:main` ([Notions](../../docs/notions.md#synchroniser-une-branche)). Le script
  n'écrit rien si un lien question–notion contredit [la règle des niveaux](../../docs/question-bank.md#les-notions-dune-question) : il liste les paires fautives.
- **Fiches** : après les notions, `db:seed-sheets` puis `db:seed-sheets:main`.
- Ne jamais réinitialiser ni supprimer `dev` sans avoir fait cette copie.

### Réviser des questions

`db:revise-questions:main <fichier.json>` donne une nouvelle formulation à des questions de la banque et les
remet en `pending` : la tâche de vérification de l'atelier les jugera à nouveau. Elles gardent leur
identifiant, leur niveau, leur domaine, leurs notions et leurs verdicts. La règle :
[Réviser une question](../../docs/question-bank.md#réviser-une-question).

**Quand** : après un refus au motif [`Contournable :`](../../docs/question-workshop.md#le-motif-contournable-),
ou pour reformuler une question écrite à la main.

**Le fichier** est un tableau JSON, le contenu en français, stocké tel quel :

```json
[
  {
    "id": "0b6f1f9e-7d1c-4a4e-9f43-2f1a3c5d7e90",
    "statement": "Montrer qu'un groupe d'ordre 15 est cyclique.",
    "solution": "Il est isomorphe à $\\mathbb{Z}/15\\mathbb{Z}$.",
    "explanation": "Ses sous-groupes de Sylow sont uniques, donc distingués…",
    "references": [{ "title": "…", "url": "https://…", "source": "…", "scope": "topic" }]
  }
]
```

- `references` est facultatif : absent, les références de la question restent ; donné (1 à 4), il les
  remplace toutes.
- **Le fichier est refusé en entier, sans rien écrire**, s'il est mal formé (JSON invalide, tableau vide,
  champ manquant ou inconnu, `id` qui n'est pas un UUID, même question deux fois) ou si une URL de référence
  ne répond pas.
- Sinon, une ligne par question : `revised`, `not_found` (aucune question de cet `id`), `blank` (énoncé,
  solution ou explication vide) ou `duplicate` (une autre question du même niveau et du même domaine a déjà
  cet énoncé). Chaque question est révisée dans sa propre transaction ; le script sort en erreur si l'une
  n'a pas été révisée.
- Un chemin relatif se lit depuis le dossier où la commande est tapée.
- **Sur `main`** : c'est là que vit la banque. Une révision faite sur `dev` (`db:revise-questions`) n'y monte
  pas : `db:copy-bank` ignore une question que `main` a déjà.
- **Une question écrite à la main** (`src/db/bank-questions.ts` ou `src/db/notion-questions/`) se corrige
  aussi dans son fichier : `db:seed-bank` reconnaît une question à son niveau, son domaine et son énoncé, et
  réinsérerait l'ancienne formulation à côté de la nouvelle.

### Changer des questions de niveau

`db:move-questions:main <fichier.json>` place des questions de la banque au niveau de leurs notions et les remet
en `pending`. Elles gardent leur identifiant, leur formulation, leurs notions et leurs verdicts. La règle :
[Changer une question de niveau](../../docs/question-bank.md#changer-une-question-de-niveau).

**Le fichier** est un tableau JSON de `{ "id": "<uuid>", "level": "L1-L2" | "L3" | "M1" | "M2" }`.

- **Le fichier est refusé en entier, sans rien écrire**, s'il est mal formé (JSON invalide, tableau vide, champ
  manquant ou inconnu, niveau inconnu, `id` qui n'est pas un UUID, même question deux fois).
- Sinon, une ligne par question : `moved`, `not_found`, `same_level`, `notion_level_mismatch` (une de ses
  notions est d'un autre niveau) ou `duplicate`. Le script sort en erreur si l'une n'a pas été déplacée.
- **Une question écrite à la main** se déplace d'abord en base, sur `dev` et sur `main`, **puis** dans son
  fichier : dans l'autre ordre, `db:seed-bank` verrait une question nouvelle et l'insérerait une seconde fois.

### Une question écrite à la main, à vérifier

Une question de `src/db/notion-questions/` marquée `pending: true` est insérée en `pending` par `db:seed-bank`,
et non en `verified` : la tâche de vérification de l'[atelier](../../docs/question-workshop.md) la juge
d'abord. C'est le cas d'une question rédigée par une session Claude plutôt que vérifiée à la main.

### Remettre dev à jour depuis main

Les questions écrites sur `main` (production, atelier) n'arrivent pas seules sur `dev`. Pour les y retrouver,
réinitialiser `dev` depuis son parent, dans la console Neon ou avec `neon branches reset dev --parent`
([Reset from parent](https://neon.com/docs/guides/reset-from-parent)). Dans cet ordre :

1. `db:migrate:main` puis `db:copy-bank` : la réinitialisation remplace tout `dev`, données et schéma. Ce qui
   n'existe que sur `dev` est perdu : questions non copiées, mais aussi comptes, quiz et séances de test.
2. La réinitialisation.
3. `db:migrate` : une migration appliquée seulement sur `dev` a disparu avec le reste.
4. `pnpm --filter @terramath/db dev-test-account` : le compte de test des tests d'intégration, que `main` n'a
   pas ([packages/db](../../packages/db/README.md#le-compte-de-test-de-dev)).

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
| `db:seed-bank` | ajoute à la banque de `dev` les questions rédigées de `src/db/bank-questions.ts` et `src/db/notion-questions/`, en `verified` (en `pending` si elles le demandent) |
| `db:seed-notions` / `db:seed-notions:main` | synchronise le graphe de notions de `src/db/notions/` |
| `db:revise-questions` / `db:revise-questions:main <fichier.json>` | donne une nouvelle formulation à des questions de la banque et les remet en `pending` ([Réviser des questions](#réviser-des-questions)) |
| `db:move-questions` / `db:move-questions:main <fichier.json>` | place des questions au niveau de leurs notions et les remet en `pending` ([Changer des questions de niveau](#changer-des-questions-de-niveau)) |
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
| `api:unit` | JWT et middleware d'auth, chiffrement BYOK, validation des fiches, des questions écrites à la main, des fichiers de révision et de déplacement, et du graphe réel, liens vers les notions que copie `db:copy-bank` (et leurs niveaux). | aucun (clés générées en test) |
| `api:int` | Les routes contre la vraie base : quiz, tutorat, consommation, clé Anthropic, étudiant, notions, fiches ; la révision et le déplacement d'une question. | `apps/api/.env` (branche `dev`) et le compte de test |

- **Compte de test** de la branche `dev` : `dev@terramath.local`, un utilisateur de Neon Auth. Une
  réinitialisation de `dev` l'efface : `pnpm --filter @terramath/db dev-test-account` le recrée
  ([packages/db](../../packages/db/README.md#le-compte-de-test-de-dev)).
- Chaque test d'intégration s'exécute dans une **transaction annulée** : la branche `dev` n'est jamais modifiée.
- **Aucun test n'appelle Anthropic** ni n'utilise de vraie clé : le vérificateur et les étapes de génération sont
  remplacés par des faux, et la clé maîtresse par une clé jetable.
