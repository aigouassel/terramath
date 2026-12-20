# @terramath/scripts

Les scripts d'outillage du dépôt : ils ne font partie ni de l'app ni d'un package.

```
src/check-css-vars.ts               échoue si une var(--…) n'est définie nulle part, dans le src/ de chaque workspace qui a du CSS
src/sample-titles.ts                affiche des titres tirés de faker, pour juger ses listes de mots
src/workshop/refused-sheets.ts      les dernières fiches refusées par l'atelier de fiches
src/workshop/refused-questions.ts   les dernières questions refusées par l'atelier de questions
src/workshop/question-levels.ts     les liens entre une question et une notion d'un autre niveau
src/workshop/report.ts              ce que partagent ces rapports : branche, transaction en lecture seule, affichage
```

| Commande (racine)                                  | Script du workspace                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------- |
| `pnpm check:css-vars`                              | `check:css-vars`, lancé aussi par la CI (`.github/workflows/ci.yml`) |
| `pnpm sample-titles`                               | `sample-titles`                                                      |
| `pnpm refused-sheets:main` / `:dev`                | `refused-sheets:main` / `refused-sheets:dev`                         |
| `pnpm refused-questions:main` / `:dev`             | `refused-questions:main` / `refused-questions:dev`                   |
| `pnpm question-levels:main` / `:dev`               | `question-levels:main` / `question-levels:dev`                       |

Chaque rapport existe en deux variantes, nommées par la branche qu'elles lisent : `:main` pose `DB_TARGET=main`
puis lance `:dev`, la seule qui appelle `tsx`.

Pas d'étape de build. Les scripts autonomes passent par Node, qui exécute le TypeScript directement
(`node src/<script>.ts`) : leur code s'en tient à la syntaxe qu'il sait effacer (pas d'`enum`, pas de `namespace`). Ceux
qui importent `@terramath/db` passent par `tsx` : ses repositories déclarent leurs champs dans le constructeur
(`private readonly db`), ce que Node ne sait pas effacer. `pnpm typecheck` vérifie ce workspace comme les autres.

## Les refus des ateliers

Deux rapports donnent le nombre de fiches ou de questions par statut, puis les derniers refus, les plus récents
d'abord, avec leurs notions (et leur niveau, pour les questions) et le motif complet :

```zsh
pnpm refused-sheets:main                     # fiches, sur main
pnpm refused-questions:main --limit 5        # questions, sur main, les 5 dernières
pnpm refused-questions:main --contournable  # questions à réécrire, sur main
pnpm refused-questions:dev                   # questions, sur dev
```

- **`main` est la branche à lire** : c'est là qu'écrivent les ateliers. `:dev` lit `dev`, qui n'en a qu'une copie
  en retard.
- **Les URL viennent de `apps/api/.env`** : `DATABASE_URL` pour `dev`, `MAIN_DATABASE_URL` pour `main`.
- **Par les repositories de l'atelier** : `countByStatus` et `refused` de `DrizzleWorkshopRepository` et
  `DrizzleSheetWorkshopRepository` (`packages/db`), dans une transaction `read only` : Postgres y refuse toute
  écriture, même sur `main`.
- **`--limit n`** : le nombre de refus affichés, 20 par défaut.
- **`--contournable`** (questions seulement) : les seuls refus au motif
  [`Contournable :`](../docs/question-workshop.md#le-motif-contournable-), les questions à réécrire. La casse, les
  espaces et le signe de ponctuation sont tolérés, pour ne pas perdre une variante du préfixe.
- **Ce qui n'y figure pas** : un dépôt rejeté à l'envoi (`invalid_body`) n'est enregistré nulle
  part. Une fiche refusée puis réécrite repasse en `pending` et perd son motif : le rapport montre les fiches
  refusées aujourd'hui, pas tous les refus passés. Une question n'a pas de date de verdict : les questions sont
  rangées par date d'écriture.

## Les niveaux des questions et de leurs notions

Chaque notion liée à une question de la banque est du niveau de la question
([la règle](../docs/question-bank.md#les-notions-dune-question)). Le filet de sécurité liste les liens qui la
contredisent :

```zsh
pnpm question-levels:main      # sur main
pnpm question-levels:dev       # sur dev
```

Les liens sont groupés par domaine, puis le total ; le code de sortie vaut 1 s'il y en a au moins un, 0 sinon :

```
Question–notion links of different levels on main:

groups (2)
  0b6c…  M1 verified  → sylow-theorems (L3)
  0b6c…  M1 verified  → group-actions (L3)

Total: 2 link(s) of different levels, on 1 question(s), out of 812 links.
```

Chaque ligne : l'id de la question, son niveau et son statut, puis le slug de la notion et son niveau. Sans écart :
`Every notion of a question is at its level on main (812 links).` Les liens viennent de `links` de
`DrizzleWorkshopRepository`, dans une transaction `read only` ; la règle, de `misleveledLinks` (`packages/domain`).

Le comportement des ateliers : [atelier de fiches](../docs/sheet-workshop.md),
[atelier de questions](../docs/question-workshop.md).

Le script shell qui décide de republier le Storybook n'est pas ici : il sert un seul workflow et vit à côté de lui,
`.github/workflows/storybook-changes.sh` ([Déploiement](../docs/deployment.md)).
