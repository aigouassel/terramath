# Atelier de fiches

Deux tâches Claude planifiées écrivent les [fiches](study-sheets.md) des notions qui n'en ont pas, sans passer
par une clé d'API : l'une **rédige**, l'autre **vérifie**. C'est le modèle de l'[atelier de
questions](question-workshop.md), avec les mêmes tâches, les mêmes clés et la même fonction Neon, `bank`, qui
applique les règles et écrit. Une fiche n'est servie qu'une fois vérifiée.

```
Tâche « rédaction »                       Tâche « vérification »
  GET  /sheets/brief                        GET  /sheets/pending
  POST /sheets        → pending             POST /sheets/pending/:id/verdict → verified, ou refused
                 └──────── fonction Neon `bank` ────────┘
```

La fonction ne génère rien et n'appelle pas Claude : le jugement (rédiger, relire, refaire les calculs) est
dans les tâches, les règles mécaniques dans la fonction. Son code et son déploiement :
[apps/functions](../apps/functions/README.md).

## Le statut d'une fiche

| Statut | Ce que ça veut dire | Servie ? |
| --- | --- | --- |
| `pending` | déposée par la tâche de rédaction, pas encore relue | non |
| `verified` | relue et acceptée, ou écrite à la main | oui |
| `refused` | relue et refusée, avec son motif (dans `sheet_verification`) | non |

- **Servie** veut dire lue par la page de sa notion, par `GET /api/sheets/:id` et par la bibliothèque. Une
  fiche en attente ou refusée n'existe pour aucune d'elles.
- **Une fiche écrite à la main** (`apps/api/src/db/sheets/`) entre `verified` par `db:seed-sheets` : elle a été
  relue par un second rédacteur. Elle remplace la fiche de même notion et de même type, quel que soit son
  statut, même si l'atelier l'a écrite.
- La banque garde **une fiche par notion et par type**, quel que soit son statut.

## Qui appelle

Les clés de l'atelier de questions, avec les mêmes rôles ([Qui appelle](question-workshop.md#qui-appelle)) :

| Clé | Routes |
| --- | --- |
| rédaction (`WRITER_KEY`) | `/sheets/brief`, `/sheets` |
| vérification (`VERIFIER_KEY`) | `/sheets/pending…` |

Sans clé, ou avec une clé inconnue : `401 unauthorized`. Avec la clé de l'autre rôle : `403 wrong_role`.

## Rédiger

### `GET /sheets/brief`

Ce que la tâche lit avant d'écrire :

- **`domain`** : le domaine en cours. L'atelier couvre **un domaine à la fois**, dans cet ordre, ceux dont les
  autres dépendent d'abord : analyse réelle, algèbre linéaire, séries, combinatoire, théorie des nombres,
  groupes, anneaux et corps, topologie, calcul différentiel, équations différentielles, mesure et intégration,
  probabilités, analyse complexe, géométrie, analyse fonctionnelle, puis les trois domaines du M2 qui
  s'appuient sur eux : EDP, géométrie algébrique, calcul stochastique. Le domaine en cours est le premier qui a
  encore une notion sans fiche ; `null` quand toutes en ont.
- **`notions`** : au plus cinq notions de ce domaine, **chacune après ses prérequis** quand ils sont aussi
  dans la liste, puis par niveau. Pour chacune :
  - `missing` : les types qui lui manquent, ni vérifiés ni en attente ;
  - `prerequisites` : ses prérequis, sur lesquels la fiche s'appuie ;
  - `refusals` : le motif du refus d'une fiche précédente, s'il y en a eu un, pour ne pas refaire la même erreur.

Une nouvelle notion du graphe arrive sans fiche : l'atelier la couvre quand son domaine revient en tête.

### `POST /sheets`

Un lot d'une ou deux fiches : `{ "sheets": [ … ] }`, en pratique le cours et la méthode d'une notion. Chaque
fiche a le slug de sa notion (`notion`), son type (`kind`) et son contenu (`content`), qui suit le schéma de
son type (`packages/sdk/src/sheet.ts`). Un corps qui ne respecte pas ce format est refusé en bloc
(`400 invalid_body`).

Sinon **chaque fiche est jugée seule**. La réponse donne un résultat par fiche, dans l'ordre d'envoi :
`{ "accepted": true, "id": … }`, ou `{ "accepted": false, "reason": …, "detail": … }` avec l'une de ces raisons :

| Raison | Ce que ça veut dire |
| --- | --- |
| `unknown_notion` | le slug ne désigne aucune notion (`detail` : le slug) |
| `already_written` | la notion a déjà une fiche de ce type, vérifiée ou en attente, ou le lot en contient déjà une |
| `unclosed_formula` | un texte laisse une formule ouverte, un nombre impair de `$` (`detail` : le chemin du texte, `steps.2.detail`) |

Une fiche acceptée entre dans la banque en `pending`. **Une fiche refusée se réécrit** : déposer à nouveau le
même type pour la même notion remplace la fiche refusée, qui repasse en `pending` sous le même identifiant,
sans son ancien motif.

## Vérifier

Une fiche n'a pas de réponse à trouver : c'est une suite d'affirmations. Il n'y a donc pas d'étape à l'aveugle
ni de jeton, comme pour une question ([Vérifier, à l'aveugle](question-workshop.md#vérifier-à-laveugle)) : la
tâche relit la fiche et refait chaque calcul, comme le second rédacteur des fiches écrites à la main.

1. **`GET /sheets/pending`** : les fiches en attente, les plus anciennes d'abord (une fiche réécrite attend
   depuis sa réécriture), **en entier** : notion, prérequis de la notion, type et contenu.
2. **`POST /sheets/pending/:id/verdict`** : `{ "agrees": true }` rend la fiche `verified` ;
   `{ "agrees": false, "reason": … }` la rend `refused`, et le motif est gardé, puis donné à la tâche de
   rédaction par le brief suivant. Le motif est un texte libre, aussi détaillé qu'il le faut : 10 000
   caractères au plus.

- **Une fiche se règle une fois** : `verified` ou `refused`, elle n'est plus en attente
  (`404 sheet_not_pending`).
- Un refus sans motif est refusé (`400 invalid_body`).
- **Chaque verdict est gardé** dans l'historique de la fiche (`sheet_verification`,
  [Modèle de données](study-sheets.md#modèle-de-données)). Une fiche refusée puis réécrite garde son refus
  dans l'historique, mais le brief ne le donne plus : seul compte le dernier refus d'une fiche encore
  `refused`.

## Les fiches de `main`

L'atelier écrit sur la branche où la fonction est déployée : en production, `main`, qui est la source de la
banque. `db:copy-bank` ne copie que les questions : une fiche écrite par une fonction déployée sur `dev` n'y
monte pas. `dev` retrouve les fiches de `main` par une réinitialisation depuis son parent
([apps/api](../apps/api/README.md#remettre-dev-à-jour-depuis-main)).

## Les tâches

Deux tâches planifiées de Claude Code, dans l'environnement cloud « TerraMath - private ». Leur prompt est
versionné dans [`apps/functions/prompts/`](../apps/functions/README.md#les-prompts-des-tâches).

| Tâche | Prompt | Déclencheur | Modèle |
| --- | --- | --- | --- |
| « TerraMath : rédaction de fiches » | `sheet-writer.md` | toutes les heures, à la 21e minute | Fable 5.2 |
| « TerraMath : vérification des fiches » | `sheet-verifier.md` | toutes les heures, à la 50e minute | Fable 5.2 |

- **La rédaction** écrit, pour chaque notion du brief dans l'ordre, le cours et la méthode qui lui manquent,
  en un lot par notion, sans recherche web.
- **La vérification** relit au plus 6 fiches par passage, les plus anciennes d'abord ; le reste attend le
  passage suivant.

## Où est le code

| Quoi | Où |
| --- | --- |
| Les règles : le brief et l'ordre des domaines, le dépôt, le verdict | `packages/domain/src/study/usecases/` (`write-sheet-brief.ts`, `submit-sheets.ts`, `settle-sheet.ts`) |
| Le port vers la base, et son implémentation | `SheetWorkshopRepository` (`packages/domain`), `DrizzleSheetWorkshopRepository` (`packages/db/src/study/`) |
| Le contrat : corps des requêtes | `packages/sdk/src/sheet-workshop.ts` ; codes d'erreur : `WORKSHOP_ERRORS` (`workshop.ts`) |
| Les routes | `apps/functions/src/sheets/` ; les clés : `apps/functions/src/auth.ts` |
| Les derniers refus, en lecture seule | `scripts/src/workshop/refused-sheets.ts` ([scripts](../scripts/README.md#les-refus-des-ateliers)) |

## Tests

- `packages/domain/src/study/tests/sheet-workshop.test.ts` : les règles, sur une banque en mémoire.
- `apps/functions/src/app.test.ts` : les rôles, hors base.
- `apps/functions/src/sheets/sheets.test.ts` : les routes, hors base.
- `apps/functions/src/sheets/sheets.int.test.ts` : le parcours complet contre la branche `dev`, dans une
  transaction annulée.
- `apps/api/src/sheets/sheets.int.test.ts` : une fiche en attente ou refusée n'est servie nulle part.
