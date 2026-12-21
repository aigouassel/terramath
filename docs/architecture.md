# Architecture : domaine, contextes et adaptateurs

> **Statut : en place.** Les trois contextes (`study`, `quiz`, `account`) et `@terramath/claude` sont
> migrés ; plus aucune route ne lit la base sans passer par un repository.

## Pourquoi

Le code métier (composer un quiz, vérifier une question avant qu'elle entre dans la banque, la visibilité
d'une fiche) était mêlé aux requêtes Drizzle et aux appels au SDK Anthropic. Le domaine les sépare : des
règles en TypeScript pur, testables sans base ni réseau, et des **ports** (des interfaces) que le reste
implémente.

## Les packages et leurs dépendances

```
packages/kernel   @terramath/kernel    Entity et Aggregate : ne dépend de rien
packages/domain   @terramath/domain    pur TypeScript : ne dépend que du kernel
packages/claude   @terramath/claude    implémente les ports « IA » du domaine (SDK Anthropic)
packages/sdk   @terramath/sdk    le SDK de l'API : le contrat (schémas Zod) et le cache des lectures, réutilise le vocabulaire du domaine
packages/db       @terramath/db        implémente les repositories du domaine (Drizzle) : schéma, migrations
apps/api                               câble Claude et la base, routes Hono
```

Toutes les dépendances vont vers le domaine : `claude → domain`, `sdk → domain`, `api → domain, claude,
sdk`, et `domain → kernel`. Le kernel est une brique à part, hors du SDK, parce que `sdk` dépend déjà
du domaine : y mettre `Entity` et `Aggregate` ferait un cycle. Le domaine ne connaît ni Drizzle, ni Hono, ni Claude.

**Le domaine n'est pas le contrat.** Une entité du domaine (`Quiz`) et un DTO du contrat (`QuizDetail`)
évoluent pour des raisons différentes ; l'API fait la correspondance à sa frontière.

## Une entrée par contexte

`@terramath/domain` n'a pas de point d'entrée global : chaque contexte a la sienne, et un import dit de quel
contexte il parle.

| Import | Contenu |
| --- | --- |
| `@terramath/domain/curriculum` | le noyau partagé : `LEVELS`, `DOMAINS` (niveaux et branches des mathématiques) |
| `@terramath/domain/study` | notions, graphe, fiches : voir ci-dessous |
| `@terramath/domain/quiz` | questions de la banque, quiz, tirages, séances de tutorat : `QUIZ_STATUSES`, `GENERATION_FAILURES`, `REPLY_STATUSES`… |
| `@terramath/domain/account` | la clé BYOK (`AnthropicKeyRepository`, `replaceKey`), la consommation (`UsageMeter`, `UsageRepository`, le rapport) |

`@terramath/sdk` réexporte ce vocabulaire : le front n'a pas à changer ses imports.

## Le contexte `study`

| Fichier (`packages/domain/src/study/`) | Contenu |
| --- | --- |
| `entities/notion.ts` | `Notion` (`create` vérifie le titre, `restore`, `byTitle`, `mayPrecede`), `InvalidNotionError` |
| `value-objects/notion-slug.ts` | `NotionSlug` (`create` vérifie le motif, `restore`, `problemOf`), `NOTION_SLUG_PATTERN`, `InvalidNotionSlugError` |
| `value-objects/search-query.ts` | `SearchQuery` : ce que le lecteur a tapé dans la [recherche](search.md), en mots (lettres et chiffres seulement, le dernier peut être en cours de frappe) |
| `entities/notion-graph.ts` | `NotionGraph` (`restore`, `validate` : tout ce qui ne va pas dans les fichiers de notions), `edgesOf`, `findCycle` |
| `entities/programme.ts` | `levelsCoveredBy` : les niveaux où un domaine a au moins une notion ; `programmeOf` : les notions d'un domaine et d'un niveau, chacune après ses prérequis |
| `entities/sheet.ts` | `Sheet` (`summary`, `unclosedFormulas`), `libraryOrder`, `closesFormulas` |
| `entities/student.ts` | `favouriteDomainsOf`, `levelOf` (le niveau gardé pour un domaine, sinon le niveau global ; plus lu par l'app) |
| `usecases/` | `list-library.ts` (`listLibrary` applique l'ordre de la bibliothèque), `search-study.ts` (`searchStudy` : la [recherche](search.md), bornée à `SEARCH_MAX_LIMIT` résultats de chaque sorte) ; l'[atelier de fiches](sheet-workshop.md) : `write-sheet-brief.ts` (`sheetWorkshopDomain` : le domaine en cours), `submit-sheets.ts`, `settle-sheet.ts` ; l'[atelier d'avancement](progress-workshop.md) : `report-progress.ts` (`reportProgress`) |
| `repositories/notion-repository.ts` | le port `NotionRepository` (`graph`, `neighbourhood`) |
| `repositories/sheet-repository.ts` | le port `SheetRepository` (`findById`, `listBank`), qui ne lit que les fiches vérifiées |
| `repositories/search-repository.ts` | le port `SearchRepository` (`search` : les notions par leur titre, les fiches vérifiées par leur texte) |
| `repositories/progress-repository.ts` | le port `ProgressRepository` (`material` : chaque notion avec ses fiches ; `exercises` : les exercices par niveau, domaine et statut) |
| `repositories/sheet-workshop-repository.ts` | le port `SheetWorkshopRepository` (`lackingSheets`, `takenKinds`, `addPending`, `pending`, `settle`, `countByStatus`, `refused`) |
| `repositories/student-repository.ts` | le port `StudentRepository` (`enroll`, `find`, `declareLevel`, `chooseFavouriteDomains`) |
| `types.ts` | le vocabulaire (`NOTION_LINK_KINDS`, `SHEET_KINDS`, `SHEET_STATUSES`), les types de l'atelier de fiches et de celui d'avancement, `NotionSlug`, `NotionLink`, `NotionSource` (une notion telle qu'on la définit), le contenu des fiches, les projections (`SheetSummary`, `NotionNeighbourhood`), les résultats d'une recherche (`SHEET_SECTIONS`, `SheetMatch`, `SheetHit`, `StudySearchResults`) et `Student` (le niveau auquel l'utilisateur s'identifie, ou aucun, et ses domaines préférés) |

Leurs implémentations Drizzle sont dans `packages/db/src/study/`. Les règles des fiches se testent en
mémoire (`tests/sheet.test.ts`, `tests/sheet-workshop.test.ts`, `tests/progress.test.ts`, `tests/search.test.ts`), sans base.

## Les décisions

- **Les entités sont des classes qui portent leurs règles** (#27). Elles étendent `Entity<T, F>`
  (ou `Aggregate<T, F>` pour la racine d'un agrégat : `Quiz`) de `@terramath/kernel`, où `T` est leur type
  `<Nom>Properties` (défini dans le fichier de l'entité) et `F` ce que renvoie leur `format()`. Leur constructeur est privé : `create` fabrique une entité nouvelle en vérifiant ses
  invariants, `restore` reconstruit une entité lue en base, où elle a été vérifiée à l'écriture. Leur état est
  dans `props`, **privé** : le dehors voit leur identité (`id`, `equals` compare la classe et l'identité), leur
  comportement, et `format()`, une version JSON-friendly où chaque entité décide ce qui reste dedans (une
  `AnthropicKey` ne se montre jamais ; une `Question` se montre entière, solution comprise : rien dans la banque n'est secret). Sont des
  entités `Notion` (identité : son slug), `Sheet` et `Question` ; l'agrégat est `Quiz`. Ne le sont pas :
  `NotionGraph` (une vue de lecture) et `UsageMeter` (un compteur), et les **objets valeur**, ci-dessous. Les projections de
  lecture (registre, page d'un quiz, voisinage d'une notion, rapport de consommation) restent des types : elles
  servent l'affichage et n'ont pas de comportement.
- **Les objets valeur étendent `ValueObject<T, F>`** (#61) : ce qui se définit par ses valeurs, sans identité, et
  ne change jamais (une nouvelle valeur remplace l'ancienne). `equals` compare les valeurs, `props` est privé
  et non énumérable (une clé n'apparaît jamais par accident dans un journal), `format()` dit ce qu'ils
  montrent. Comme une entité, un objet valeur a `create` (vérifie les règles) et `restore` (une valeur lue en
  base, où elle a été vérifiée). Ce sont `NotionSlug`, `AnthropicKey` et `QuizCriteria`. `Reference`, `Slot`
  et `UsageTotals` restent des types : ils ne portent aucune règle. Les identifiants (`SheetId`,
  `userId`…) restent des `string`, validés par Zod à la frontière. Dans les fichiers de notions, les liens et
  les URL, un slug voyage comme sa chaîne ; `sdk` valide la même forme avec `NOTION_SLUG_PATTERN`, défini
  une seule fois dans le domaine.
- **Les repositories sont des classes** qui implémentent les ports du domaine
  (`class DrizzleSheetRepository implements SheetRepository`). C'est la route qui convertit une entité vers le
  contrat de l'API (`sheetOut`, `notionOut`) : une entité garde son état privé, la route renvoie son `format()` : le domaine n'est pas le contrat.

- **La concurrence se règle à la sauvegarde, les règles sur les entités.** Un cas d'usage charge l'agrégat,
  le laisse décider, puis sauvegarde **sous condition** que l'état stocké soit encore celui qu'il a lu
  (un tour inséré sur une position encore libre, une réplique relancée seulement si elle est encore
  `failed`). Si rien n'est écrit, une autre requête est passée avant : `sendTutoringMessage` répond « réplique
  en cours », `retryTutoringReply` « rien à relancer ». Pas de colonne `version`, donc pas de migration.
- **Les transitions d'une génération restent dans le `GenerationRepository`** : la tâche de fond ne charge
  pas l'agrégat, elle n'a que l'id du quiz. Une génération qui aboutit passe le quiz à `ready` (`complete`),
  une génération qui échoue le passe à `failed` (`fail`, et `markInterrupted` au démarrage) : un quiz terminé
  ou échoué n'est jamais `generating`. `fail` et `markInterrupted` n'écrivent que sur un quiz encore en
  préparation ; `complete` n'a pas cette garde. Le `DrawRepository` d'un tirage suit le même modèle, et
  son `complete` a la garde : un tirage ne quitte `generating` qu'une fois.
- **Des repositories partout.** Toute lecture et toute écriture passent par un repository du domaine. Pour
  ne pas perdre les requêtes optimisées (le registre en une jointure, la carte des notions), un repository
  peut exposer, à côté de `load` et `save` pour un agrégat, des **méthodes de lecture qui renvoient des
  projections du domaine** (`QuizRepository.listRegistry(userId)`).
- **Claude est un adaptateur.** La génération et le tuteur vivent dans `@terramath/claude`, qui
  implémente des ports du domaine (`QuestionWriter`, `Tutor`, plus tard `SheetWriter` et
  `SheetReviewer`).
- **Une opération atomique = une méthode de repository.** La frontière de l'agrégat est celle de la
  transaction : `QuizRepository.compose` verrouille l'utilisateur, choisit, crée et place dans sa
  propre transaction, et le domaine lui passe la règle de choix (`planQuiz`). Le domaine n'ouvre
  jamais de transaction ; pas de port `UnitOfWork`.
- **La politique de vérification reste dans le domaine.** « Une question n'entre dans la banque qu'après
  une résolution indépendante qui confirme sa réponse, en 3 essais au plus » est une règle métier : la boucle
  vit dans `quiz/`, seules les étapes sont dans `@terramath/claude`.
- **Le coût est compté à chaque réponse, pas renvoyé avec le résultat.** On avait d'abord prévu que chaque
  port renvoie `{ result, usage }`. Mais une étape peut échouer *après* qu'Anthropic a facturé la réponse
  (un refus, une sortie illisible) : l'exception emporterait le coût, et un quiz échoué n'afficherait plus
  ce qu'il a coûté. Le domaine fournit donc un compteur, `UsageMeter` (`account`), que l'adaptateur Claude
  alimente dès qu'une réponse arrive (`priceCall` la chiffre au prix de son modèle) ; le cas d'usage
  enregistre les totaux à la fin, quoi qu'il arrive.

## L'ordre de migration

1. `packages/domain` et le vocabulaire, réexporté par `sdk`. Fait.
2. Le contexte `study` : `Notion`, `NotionGraph` (la validation du graphe), `Sheet` et sa visibilité,
   leurs repositories et leurs implémentations Drizzle. Fait.
3. `packages/claude` et le contexte `quiz` : la politique de vérification dans le domaine, les étapes
   Claude derrière des ports, le coût compté par réponse. Fait.
4. Le contexte `account` : la clé BYOK et la consommation. Fait.

Chaque étape garde le comportement identique, avec typage et tests au vert.

## Le contexte `account`

| Domaine (`packages/domain/src/account/`) | Contenu |
| --- | --- |
| `value-objects/anthropic-key.ts` | `AnthropicKey` (forme vérifiée par `create`, `lastFour` ; elle ne se montre jamais : journalisée, sérialisée ou interpolée, elle s'affiche masquée, et seul `reveal` donne le secret pour un appel à Anthropic), `InvalidAnthropicKeyError` |
| `entities/usage-meter.ts` | le compteur `UsageMeter` |
| `entities/time-zone.ts` | `isValidTimeZone` |
| `usecases/replace-key.ts` | `replaceKey` : une clé non vérifiée n'est jamais enregistrée |
| `repositories/anthropic-key-repository.ts` | le port `AnthropicKeyRepository` |
| `repositories/usage-repository.ts` | le port `UsageRepository` (`record` ne lève jamais d'erreur, `report`) |
| `repositories/profile-repository.ts` | le port `ProfileRepository` (`ensure`, à la première requête authentifiée) et `UnknownAccountError` |
| `types.ts` | `USAGE_PERIODS` et `USAGE_BUCKET_COUNTS` (réexportés par `sdk`), la projection `KeyStatus`, le port `KeyVerifier`, `CallUsage`, `UsageTotals`, `UsageTask` et les types du rapport de consommation |

Le chiffrement reste un choix d'infrastructure : `drizzleAnthropicKeyRepository(db, keyring)` scelle et
ouvre la clé (AES-256-GCM, `apps/api/src/byok/keyring.ts`), le domaine ne manipule que la clé en clair
et son statut. C'est la route qui transforme `KeyStatus` en indice masqué pour le contrat
(`maskAnthropicKey`).

## Le contexte `quiz` et `@terramath/claude`

| Domaine (`packages/domain/src/quiz/`) | Contenu |
| --- | --- |
| `entities/question.ts` | `Question` : `format()` la montre entière, solution comprise |
| `entities/quiz.ts` | l'agrégat `Quiz` : trois questions à lire avec leur corrigé ; `isOwnedBy` (seul l'auteur voit le coût), `isRemovable` (seulement un quiz échoué) |
| `entities/tutoring-session.ts` | l'agrégat `TutoringSession` : une séance de tutorat sur un exercice, ses tours (un message et sa réplique : `pending`, `ready` ou `failed`) ; `send` et `retry` décident (un tour à la fois, une réplique échouée se relance avant tout nouveau message), ou disent pourquoi c'est refusé ; `format()` ne montre ni son propriétaire ni la solution |
| `entities/generation-error.ts` | `GenerationError` |
| `value-objects/quiz-criteria.ts` | `QuizCriteria` : les domaines et les niveaux d'un quiz sur mesure (`create` en exige au moins un de chaque), `fromProfile` (les domaines préférés, le niveau de l'étudiant seul), `allows`, `InvalidQuizCriteriaError` |
| `entities/plan-quiz.ts` | `planQuiz` : les trois questions d'un quiz sur mesure, prises dans la banque autant que possible, puis le domaine et le niveau de celles à générer ; `QUIZ_SIZE` |
| `usecases/read-quiz.ts` | `readQuiz`, `readQuizBySlug` (page complète, avec le coût, pour l'auteur ; questions et solutions pour les autres) |
| `usecases/remove-quiz.ts` | charger l'agrégat, le laisser décider, supprimer sous condition |
| `usecases/compose-quiz.ts` | `composeQuiz` (sur des `QuizCriteria`, planifié par `planQuiz`), `todayInParis` |
| `usecases/discovery-quiz.ts` | `discoveryQuiz` : un quiz prêt lu par son slug, avec ses solutions, pour les visiteurs |
| `usecases/read-exercise.ts` | `readExercise` : une question de la banque lue comme un exercice, si elle est vérifiée |
| `usecases/generate-questions.ts` | la politique de vérification : `writeVerified` (une question : vérifiée, ou son dernier brouillon), `generateQuestions` (les questions manquantes d'un quiz), au plus `MAX_ATTEMPTS` brouillons par question, chaque rejet renvoyé au rédacteur |
| `usecases/run-generation.ts` | la tâche `runGeneration` : contexte, rédaction sous la politique de vérification, coût enregistré **avant** que le quiz quitte `generating`, questions déjà vérifiées gardées en banque si un niveau échoue |
| `usecases/draw-exercise.ts` | tirer un exercice sur une notion, hors d'un quiz : `startDraw` (un tirage à la fois, jamais sur une notion sans fiche), `startDomainDraw` (depuis un domaine, au niveau demandé : la notion choisie par `pickDrawNotion` parmi celles qui ont une fiche, rien sur un niveau sans notion), la tâche `runDraw` (la politique de vérification sur une question, coût enregistré avant la fin, dernier brouillon non vérifié gardé `pending`), `latestDraw` |
| `usecases/revise-question.ts` | `reviseQuestion` : une nouvelle formulation pour une question de la banque, remise en `pending` ; `revised`, `not_found`, `blank` ou `duplicate` ([Réviser une question](question-bank.md#réviser-une-question)) |
| `usecases/tutoring.ts` | le tutorat ([Tuteur conversationnel](tutoring.md)) : `readTutoring` (la séance la plus récente), `sendTutoringMessage` (ouvre une séance s'il n'y en a pas ; seulement sur un exercice vérifié), `retryTutoringReply`, `restartTutoring` (une nouvelle séance, les autres gardées), la tâche `runTutoringReply` (coût enregistré avant la réplique) |
| `repositories/quiz-repository.ts` | `QuizRepository` : `compose`, `listRegistry`, `summary`, `findById` (l'agrégat), `usage`, `remove` |
| `repositories/bank-repository.ts` | `BankRepository` : une question de la banque, son statut et ses notions, en lecture seule |
| `repositories/generation-repository.ts` | `GenerationRepository` |
| `repositories/revision-repository.ts` | `RevisionRepository` : `cellOf`, `statementTaken`, `revise` (formulation, statut `pending` et références données, en une transaction) ; `QuestionRevision` |
| `repositories/tutoring-repository.ts` | `TutoringRepository` : `latest`, `open`, `addExchange` (refusé si la position est prise : deux messages qui se croisent), `retry` seulement sur une réplique échouée, `saveReply` et `fail` seulement sur une réplique en attente, `markInterrupted` |
| `repositories/draw-repository.ts` | `DrawRepository` : `notion` (avec son nombre de fiches vérifiées), `candidates` (les notions d'un programme, leur nombre d'exercices et de fiches vérifiées), `open` (refusé si un tirage est en cours), `statementsToAvoid`, `complete` et `fail` seulement sur un tirage encore `generating`, `latest`, `markInterrupted` |
| `types.ts` | le vocabulaire (`QUIZ_STATUSES`, `GENERATION_FAILURES`, `REPLY_STATUSES`…), les ports vers Claude (`QuestionWriter` : `write`, `check`, `findReferences` ; `Tutor`, avec `TutoringInput`, `TutoringTurn` et `TutorReply`), `Slot`, `Draft`, `Reference`, `GeneratedQuestion` et les projections de lecture (`RegistryEntry`, `QuizPage`…), de simples types |

Les tâches reçoivent un `ClassifyFailure` : c'est l'adaptateur (`ClaudeModule.classifyFailure` de `@terramath/claude`)
qui sait traduire ses erreurs en raison d'échec du domaine. Elles se testent en mémoire (`tests/tasks.test.ts`, `tests/draw.test.ts`) :
l'ordre des écritures y est vérifié.

### `@terramath/claude` : un module par besoin métier

Le package n'exporte qu'**une classe**, `ClaudeModule` (et ses types). Elle prend sa configuration en
constructeur (`new ClaudeModule({ apiKey, meter })`, la clé de l'utilisateur et le compteur où chaque
réponse est chiffrée) et expose **une méthode par besoin métier**, qui rend le port du domaine qu'elle
implémente : `questionWriting()` → `QuestionWriter`, `tutoring()` → `Tutor`. Ce qui ne demande
pas de clé est statique : `verifyKey`, `classifyFailure`, `priceCall`.

Un besoin métier, c'est un **contexte de prompt** : son `system`, ce qu'on lui envoie, sa sortie. Chacun a
son dossier ; un module métier n'importe jamais un autre module métier, tous peuvent importer `anthropic/`.

| `packages/claude/src/` | Contenu |
| --- | --- |
| `claude-module.ts` | la façade `ClaudeModule` : elle assemble les modules sur une même passerelle |
| `question-writing/` | `ClaudeQuestionWriter` (rédaction, vérification à l'aveugle en deux tours, recherche web et filtre des URL vues), ses prompts, `references.ts` |
| `tutoring/` | `ClaudeTutor`, ses prompts, `conversation` (la séance telle que Claude la lit) |
| `anthropic/gateway.ts` | l'interface `AnthropicGateway` (`create`, `parse` : une réponse libre ou structurée, toujours chiffrée), `assertNotRefused` |
| `anthropic/sdk-gateway.ts` | `SdkAnthropicGateway` : la passerelle sur le SDK, le modèle et les réglages communs |
| `anthropic/key-verifier.ts` | une clé valide, refusée ou injoignable, sans consommer de tokens |
| `anthropic/failure.ts` | une erreur du SDK → la raison d'échec du domaine |
| `anthropic/pricing.ts` | les prix par modèle, `priceCall` |

**Deux inversions de dépendance.** Le domaine définit les ports (`QuestionWriter`, `Tutor`) et le
package les implémente : le métier ne connaît pas Claude. Dans le package, les classes métier reçoivent par
leur constructeur une `AnthropicGateway`, pas le SDK : leurs tests peuvent leur donner une fausse passerelle
(voir `question-writer.test.ts`), ou la vraie sur un `fetch` simulé (`test/anthropic.ts`).

`apps/api` dépend des ports (`createWriter`, `createTutor` dans `AppDeps`) : `index.ts` y branche
`new ClaudeModule({ apiKey, meter }).questionWriting()` et `.tutoring()` en production, les tests des faux. Le `QuizRepository` est implémenté avec Drizzle dans
`packages/db/src/quiz/` (le registre reste une seule jointure, groupée en mémoire), avec
`GenerationRepository`, `DrawRepository` et `TutoringRepository` ; le `UsageRepository` du contexte `account` dans
`packages/db/src/account/`. Au démarrage, `index.ts` appelle leur `markInterrupted`.
