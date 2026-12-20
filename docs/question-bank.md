# Banque de questions

Une question n'appartient pas à un quiz : elle vit dans une **banque partagée par tous les utilisateurs**.
Un quiz n'est qu'une sélection de trois questions de la banque. Une question générée et
vérifiée une fois (et payée sur la clé de quelqu'un) peut ainsi servir à tous, autant de fois qu'elle est tirée.

> **À venir.** Il est décidé qu'une question devienne un **exercice**, public avec son corrigé : voir
> [Exercices](exercises.md). Ce document décrit le comportement actuel.

## Modèle de données

| Table           | Rôle                                                          | Clé                       |
| --------------- | ------------------------------------------------------------- | ------------------------- |
| `question`      | la banque : domaine, niveau, énoncé, solution, explication    | `id`                      |
| `reference`     | les lectures d'une question (2 à 4 liens)                     | `id` → `question_id`      |
| `quiz_question` | quelle question occupe quel emplacement d'un quiz             | `(quiz_id, position)`     |
| `question_notion` | les notions d'une question, une ou plusieurs ([notions](notions.md#modèle-de-données)) | `(question_id, notion_id)` |

- **Emplacement** : la position (1 à 3) ordonne les questions d'un quiz ; elle ne dit rien de leur niveau ([Composer un quiz](#composer-un-quiz)).
- **Statut d'une question** (`question.status`) : voir [Le statut d'une question](#le-statut-dune-question).
- **Une question ne disparaît pas avec son quiz** : `quiz_question → question` est en `ON DELETE RESTRICT`.
- **Rien ne retient ce qu'un utilisateur a déjà rencontré** : la table `question_seen`, qui le faisait, a été
  retirée avec la règle « jamais deux fois la même question » (`packages/db/drizzle/0019_drop_question_seen.sql`).

Schéma : `packages/db/src/schema.ts`. Migration qui a introduit la banque en conservant toutes les données :
`packages/db/drizzle/0008_question_bank.sql`.

## Les notions d'une question

Une question de la banque travaille une ou plusieurs notions (`question_notion`). **Chaque notion liée à une
question est du niveau de la question** : une question M1 n'est liée qu'à des notions M1. Les outils plus
anciens qu'elle utilise ne lui sont pas liés : ce sont les prérequis de ses notions, que porte déjà le
[graphe](notions.md#les-deux-types-de-liens). Les lier en plus répéterait le graphe, et ferait apparaître un
exercice de M1 dans l'onglet Exercices d'une notion de L1–L2. Une question sans notion (celle d'un quiz) n'est
pas concernée. Une règle « niveau de la question = le plus haut de ses notions » a été écartée.

La règle est écrite une fois, dans le domaine (`mayLinkNotion`, `misleveledLinks` et `strandedByRelevel`,
`packages/domain/src/quiz/entities/notion-level.ts`), et chaque écriture d'un lien l'applique à ce qu'elle
écrit ou change, sans se soucier des liens déjà en base :

- **le dépôt de l'atelier** refuse la question (`notion_level_mismatch`,
  [atelier de questions](question-workshop.md#post-questions)) ;
- **le tirage d'un exercice** écrit la question au niveau de sa notion, et `drawnOn` refuse de la ranger
  autrement ([tirer un exercice](exercises.md#tirer-un-exercice)) ;
- **`db:seed-notions`** n'écrit rien si un lien des fichiers ou un changement de niveau d'une notion contredit
  la règle ([synchroniser une branche](notions.md#synchroniser-une-branche)) ;
- **`db:copy-bank`** ne copie rien si un lien qu'il s'apprête à écrire sur `main` contredit la règle, jugée sur
  les niveaux de `main` ([README de l'API](../apps/api/README.md)).

Le rapport `pnpm question-levels:main` (ou `:dev`) liste les liens de niveaux différents d'une branche
([scripts](../scripts/README.md#les-niveaux-des-questions-et-de-leurs-notions)).

## Le statut d'une question

Une question n'est servie que si elle a été vérifiée. Son statut prend trois valeurs :

| Statut     | Ce que ça veut dire                                                                  |
| ---------- | ------------------------------------------------------------------------------------ |
| `pending`  | écrite, pas encore vérifiée par un second regard : elle n'est servie à personne       |
| `verified` | vérifiée : elle peut entrer dans un quiz                                              |
| `refused`  | le second regard n'est pas arrivé à la même réponse ; son verdict dit pourquoi        |

- **Ce qui écrit `verified`** : la génération d'un quiz et le [tirage d'un exercice](exercises.md#ce-que-fait-un-tirage)
  par l'API, dont chaque question passe la vérification à l'aveugle, et les questions écrites à la main
  (`db:seed-bank`), sauf celles marquées `pending`, que la tâche de vérification juge d'abord.
- **Ce qui écrit `pending`, puis `verified` ou `refused`** : l'[atelier de questions](question-workshop.md),
  deux tâches Claude planifiées, l'une qui rédige, l'autre qui vérifie.
- **Ce qui remet une question `refused` en `pending`** : rien, automatiquement. Un refus est définitif, quel
  que soit son motif, y compris quand il porte sur le niveau. Seuls sa [révision](#réviser-une-question) ou son
  [déplacement](#changer-une-question-de-niveau), décidés à part (par exemple pour les refus
  [`Contournable :`](question-workshop.md#le-motif-contournable-)), peuvent la remettre en attente.
- **Ce qui écrit `pending` sans vérifier ensuite** : un tirage dont aucun brouillon n'a passé la vérification
  y laisse le dernier. C'est la tâche de vérification de l'atelier qui tranche.
- **Ce qui remet en `pending` une question de n'importe quel statut** : sa [révision](#réviser-une-question),
  qui remplace son énoncé, sa solution et son explication, et son
  [déplacement](#changer-une-question-de-niveau) à un autre niveau.
- **`pending` est la valeur par défaut de la colonne** : une écriture qui oublie le statut donne une
  question que personne ne reçoit, jamais une question servie sans vérification. `addToBank`
  (`packages/db/src/quiz/bank.ts`) demande le statut à chaque appel.
- **Chaque verdict de l'atelier est gardé** dans `question_verification` : la question, son niveau au moment
  du verdict, `verified` ou `refused`, et le motif d'un refus (obligatoire pour un refus, absent sinon :
  contrainte `question_verification_reason_check`). Le statut de la question est l'état courant ; cette
  table en est l'historique. Les refus d'avant cette table y ont été repris, datés du jour d'écriture de
  leur question ; les questions déjà vérifiées n'y ont pas de ligne.
- **Seules les `verified` comptent** : la composition d'un quiz ne pioche que parmi elles, et le nombre de
  questions affiché sur la page d'une notion ne compte qu'elles.

## Réviser une question

Une question se **révise** quand sa formulation est en cause, pas sa notion : la tâche de vérification l'a
refusée parce qu'un chemin plus simple contourne la notion qu'elle travaille (motif
[`Contournable :`](question-workshop.md#le-motif-contournable-)), ou une question écrite à la main gagne à être
reformulée. La révision (`reviseQuestion`, `packages/domain/src/quiz/usecases/revise-question.ts`) :

- **remplace** l'énoncé, la solution et l'explication, aucun des trois vide ;
- **remet la question en `pending`**, quel que soit son statut : la nouvelle formulation n'a pas été vérifiée,
  la tâche de vérification de l'[atelier](question-workshop.md#vérifier-à-laveugle) la juge à nouveau ;
- **garde** son identifiant, son niveau, son domaine, ses notions et l'historique de ses verdicts
  (`question_verification`) : le refus qui a motivé la révision y reste ;
- **garde ses références**, sauf si la révision en donne de nouvelles, qui les remplacent toutes ;
- **refuse un doublon** : un énoncé déjà porté par une autre question du même niveau et du même domaine.

Une question révisée qui figure déjà dans un quiz y apparaît avec sa nouvelle formulation : `quiz_question`
pointe vers la question de la banque, pas vers une copie.

Elle se lance par un fichier JSON, avec `db:revise-questions:main` : format et précautions dans le
[README de l'API](../apps/api/README.md#réviser-des-questions).

## Changer une question de niveau

Le niveau d'une question et ses notions changent ensemble ([les notions d'une question](#les-notions-dune-question)) :
une question ne se déplace que vers le niveau de toutes ses notions. Le déplacement (`moveQuestion`,
`packages/domain/src/quiz/usecases/move-question.ts`) :

- **refuse un niveau qui n'est pas celui de chacune de ses notions** (`notion_level_mismatch`) : pour changer
  de niveau en gardant le même contenu mathématique, on écrit une autre question, liée aux notions de ce niveau ;
- **remet la question en `pending`** : la tâche de vérification la juge à son nouveau niveau ;
- **garde** son identifiant, sa formulation, son domaine, ses notions et l'historique de ses verdicts ;
- **refuse un doublon** : un énoncé déjà porté par une question du niveau visé et du même domaine.

Il sert à remettre en règle une question placée à un autre niveau que ses notions. Il se lance par un fichier
JSON, avec `db:move-questions:main` : [README de l'API](../apps/api/README.md#changer-des-questions-de-niveau).

## Composer un quiz

`POST /api/quizzes` (`composeQuiz`, `packages/domain/src/quiz/usecases/compose-quiz.ts` ; la transaction dans
`QuizRepository.compose`) compose un quiz **sur des critères** : des domaines et des niveaux, au moins un de
chaque (`QuizCriteria`). Ils viennent du corps de la requête ([Quiz](quiz.md#génération-dun-quiz)) ou, sans
corps, du profil de l'étudiant. Le plan des trois questions est décidé d'un coup, par le code (`planQuiz`) :

1. **Les domaines** : à partir de trois domaines choisis, les trois questions sont dans trois domaines
   différents. Avec moins de trois, chaque domaine choisi est dans le quiz, et l'un revient : un seul domaine
   remplit tout le quiz.
2. **Les niveaux** sont pris parmi ceux permis, sans place réservée à un niveau : avec L1–L2 et L3 permis,
   un quiz peut avoir trois questions L3.
3. **La banque d'abord** : parmi les questions **vérifiées** qui conviennent (au plus trois tirées au hasard
   par domaine et par niveau), on garde les combinaisons qui en prennent le plus, puis on en tire une au
   hasard. Un hasard pur, sans préférence pour ce que l'utilisateur n'a pas encore rencontré : une même
   question peut revenir d'un quiz à l'autre, jamais deux fois dans le même. Ces questions prennent les
   premières places du quiz, dans un ordre tiré au hasard.
4. **Quiz complet** : il est prêt tout de suite (`201`), sans appel à Claude. Coût : 0.
5. **Quiz incomplet** : il passe `generating` (`202`), ses questions de la banque déjà en place, et Claude
   rédige **seulement les questions manquantes**, sur le domaine et le niveau que le plan leur a donnés,
   dans les domaines choisis encore absents du quiz d'abord. Elles prennent les places restantes.

Rien de ces critères n'est gardé : un quiz ne retient pas qu'il était sur mesure.

### Ce que Claude évite d'écrire

Pour chaque question à générer, le rédacteur reçoit les énoncés que **la banque contient déjà** pour ce domaine
et ce niveau, les plus récents d'abord, 20 au plus (`AVOID_PER_SLOT`), quel que soit l'utilisateur : il n'écrit
ni l'un d'eux ni une variante proche. Les questions refusées n'y figurent pas (`statementsInBank`).

### Concurrence

- **Une composition à la fois par utilisateur** : un verrou de ligne (`SELECT … FOR UPDATE` sur
  `user_profile`) fait attendre le second de deux clics simultanés, qui voit alors le quiz du premier s'il
  est en génération.
- **Une génération à la fois** : l'index unique partiel `quiz_one_generating_per_user_idx` reste le dernier
  garde-fou.

## Quand une génération échoue

Les niveaux à générer tournent en parallèle, et **un échec n'arrête pas les autres**. Un problème de crédit
ou de réseau les fera échouer de toute façon ; une question qui ne passe pas la vérification à l'aveugle ne
dit rien des autres niveaux.

- Le quiz passe `failed`, avec la raison du **premier** échec.
- Les questions **terminées** rejoignent la banque : vérifiées et payées, elles serviront à un prochain quiz,
  le sien ou celui de quelqu'un d'autre. Elles ne sont pas placées dans le quiz échoué.

## Coût affiché

Une question de la banque est déjà payée : elle ne coûte rien au quiz qui la reprend. Le registre et la page
d'un quiz indiquent combien de ses questions viennent de la banque (`fromBank`) :

- **3 questions de la banque** : « 0,00 $US », « Quiz issu de la banque de questions ».
- **Quiz mixte** : le coût de ce qui a été généré, et « N question(s) issue(s) de la banque, sans coût ».

`fromBank` n'est pas stocké : une question tirée de la banque existait **avant** son quiz, une question
générée pour lui est créée **après** (`takenFromBank`, `packages/db/src/quiz/quiz-repository.ts`).

## Ne jamais perdre une question générée en dev

`main` est la source de la banque : la production et l'[atelier de questions](question-workshop.md) y écrivent
directement. Règle du projet : une session de développement qui a généré des questions en `dev` les copie
sur `main` avant sa fin. Dans l'autre sens, `dev` se remet à jour depuis `main` par une réinitialisation. Voir la section « Base de données » du [README de l'API](../apps/api/README.md#règle--rien-de-ce-qui-est-payé-en-dev-nest-perdu).

```sh
pnpm --filter @terramath/api db:migrate:main   # d'abord : toutes les migrations sur main
pnpm --filter @terramath/api db:copy-bank      # puis : questions, références, verdicts et notions, dev → main
```

## Tests

- `packages/domain/src/quiz/tests/revision.test.ts` : la révision d'une question, sur une banque en mémoire ;
  `apps/api/src/db/revise-questions.int.test.ts`, contre la branche `dev`.
- `packages/domain/src/quiz/tests/plan.test.ts` : choix des emplacements (domaines distincts, maximum de niveaux, hasard).
- `apps/api/src/generation/generation.int.test.ts`, « composing a quiz from the bank » : quiz entièrement issu
  de la banque, quiz mixte, questions non vérifiées jamais servies, deux quiz de suite avec les mêmes
  questions, échecs.
- Les tests d'intégration tournent sur la branche `dev`, dont la banque contient de vraies questions :
  `hideBank` (`apps/api/test/db.ts`) les passe toutes en `refused` dans la transaction du test, qui est
  annulée, pour que la banque paraisse vide.
