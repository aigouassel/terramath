# Exercices

Une question de la banque n'est plus seulement une pièce de quiz : c'est un **exercice**, qu'on peut lire à
l'avance, avec son corrigé, comme sur une feuille de TD. Les exercices se trouvent là où on étudie (la page
d'une notion) et sur une page qui les rassemble tous, avec les quiz.

> **En place.** Ce document décrit ce qui a été décidé le 16 décembre 2026, et construit depuis.
>
> | | Où ça en est |
> | --- | --- |
> | Abandonner la règle « jamais deux fois la même question » | fait ([#80](https://github.com/aigouassel/terramath/issues/80)) |
> | La page d'un exercice | fait ([#81](https://github.com/aigouassel/terramath/issues/81)) |
> | La section « Exercices » de la page d'une notion | fait ([#82](https://github.com/aigouassel/terramath/issues/82)) |
> | La page Exercices : la banque et les quiz | fait ([#83](https://github.com/aigouassel/terramath/issues/83)) |
> | Tirer un exercice depuis une notion | fait ([#84](https://github.com/aigouassel/terramath/issues/84)) |
> | Tirer un exercice depuis un domaine | fait ([#85](https://github.com/aigouassel/terramath/issues/85)), au niveau demandé ([#106](https://github.com/aigouassel/terramath/issues/106)) |
>
> Suivi : [#79](https://github.com/aigouassel/terramath/issues/79)

## Vocabulaire

| Terme | Sens |
| --- | --- |
| **Exercice** | Une question de la banque, vue par celui qui étudie : un énoncé et son corrigé, publics. C'est le mot de l'interface et de nos échanges ; `question` reste le nom dans le code et dans la base. |
| **Quiz** | Une sélection de trois exercices de la banque, lus avec leur corrigé. On n'y répond pas : voir [Quiz](quiz.md). |
| **Tirer un exercice** | Demander à Claude d'en **rédiger un nouveau**. Ce n'est pas piocher dans la banque : tous les exercices de la banque sont déjà visibles, il ne reste donc que la génération. |

## Ce qu'est un exercice

- **Il se lit à l'avance.** Son énoncé est public, et il peut revenir : dans un quiz, puis dans un autre.
- **Son corrigé est public aussi** : la solution de la banque s'affiche sur sa page, sans avoir à répondre.
- **Il touche une ou plusieurs notions.** C'est déjà le cas : la table `question_notion` relie une question à
  autant de notions qu'il faut ([modèle de données](notions.md#modèle-de-données)). Un même exercice apparaît
  donc sur la page de chacune de ses notions.
- **Seuls les exercices vérifiés se montrent**, partout : la règle du
  [statut d'une question](question-bank.md#le-statut-dune-question) ne change pas.
- **Il se travaille avec Claude, sur sa page.** Nulle part on n'écrit une réponse à faire noter : l'étudiant
  connecté travaille l'exercice en dialogue avec le [tuteur](tutoring.md), qui le guide sans donner la solution.

## Les pages

### La page d'un exercice

`/exercice/:questionId`, publique (`apps/web/src/pages/ExercisePage.tsx`). Sous un fil d'Ariane
« Domaines › son domaine › Exercice », elle affiche le titre « Exercice » avec les tags de son domaine et de
son niveau. Dessous, une ligne discrète nomme ses **notions**, en liens vers leurs pages (« Notions : … » ; une
notion d'un autre niveau ou d'un autre domaine le dit entre parenthèses ; pas de ligne pour un exercice sans
notion). Puis l'**énoncé**, le **corrigé** (la solution de la banque, **repliée** comme dans un
quiz : chercher d'abord est le choix par défaut) et, sous la solution, « ou bien » et le chemin vers le
[tuteur](tutoring.md#où-elle-se-trouve) pour un étudiant connecté (un visiteur voit à la place, après le corrigé,
une invitation à se connecter), puis **« Pour aller plus loin »**, ses lectures, visibles d'emblée, que le corrigé soit replié ou non. On n'y répond pas : on y travaille l'exercice avec Claude.

Elle lit `GET /api/exercises/:id`, sans compte (`Cache-Control: public, max-age=300`) :
`{ id, domain, level, statement, solution, explanation, references, notions: [{ slug, domain, level, title }] }`,
les notions triées par titre. `404 { "error": "exercise_not_found" }` pour une question inconnue, un
identifiant mal formé, ou une question qui n'est pas vérifiée : c'est `readExercise`
(`packages/domain/src/quiz/usecases/read-exercise.ts`) qui en décide, pas la requête.

On y arrive depuis l'onglet « Exercices » de la page d'une notion ; la page Exercices, ci-dessous, y
mènera aussi.

### L'onglet « Exercices » de la page d'une notion

La [page d'une notion](notions.md#la-page-notion) a un onglet « Exercices », à côté du cours et de la méthode : la liste des exercices
qui touchent la notion, chacun par son énoncé, dans un tableau comme celui de la bibliothèque, avec leur
décompte. Chaque ligne mène à la page de l'exercice. Le détail est décrit avec la page de la notion.

### La page Exercices

Publique : un visiteur et un étudiant connecté voient la même page (`apps/web/src/pages/ExercisesPage.tsx`),
sous le titre « Exercices » et le lien « Les exercices » du menu. Elle a **deux onglets, chacun à son
adresse** :

- **« Tous les exercices », à `/exercices`** : toute la banque, un énoncé par ligne (formules rendues), avec
  son domaine et son niveau ; la ligne mène à la page de l'exercice. Une colonne de filtres, comme dans la
  [bibliothèque](notions.md#la-bibliothèque) : une recherche dans les énoncés (sans tenir compte des accents
  ni des majuscules), les niveaux, les domaines, chaque option avec ce qu'elle donnerait. Les filtres vivent
  dans l'adresse (`?q=…&niveau=…&domaine=…`) ; ce qu'elle ne dit pas part du niveau et des domaines préférés
  de l'étudiant, qu'« Revenir à mes filtres » rétablit. Le tableau montre 30 exercices, puis 30 de plus à la
  demande.
- **« Quiz », à `/quiz`** : la liste des quiz, « Nouveau quiz », qui ouvre le
  [quiz sur mesure](quiz.md#le-quiz-sur-mesure), et en retrait le mode découverte ([Quiz](quiz.md#les-pages)).
  Un visiteur y lit ce qu'est un quiz, avec « Créer un compte » et « Essayer en mode découverte ».

La banque vient de `GET /api/exercises`, sans compte (`Cache-Control: public, max-age=300`) :
`{ exercises: [{ id, domain, level, statement }] }`, les questions vérifiées seulement, par niveau, puis par
domaine, puis de la plus ancienne à la plus récente. La liste arrive entière et le navigateur la filtre
(`apps/web/src/exercises/bank.ts`), comme la bibliothèque : la banque compte quelques centaines d'énoncés
courts. Une pagination côté serveur deviendra nécessaire si elle grandit beaucoup.

## Tirer un exercice

Tirer, c'est faire rédiger un nouvel exercice par Claude. Cela coûte une génération, sur la
[clé Anthropic](accounts.md#clé-api-anthropic-byok) de l'étudiant : il faut donc un compte et une clé.

- **Depuis la page d'une notion** : l'exercice porte sur cette notion, dans son domaine et à son niveau.
- **Depuis la page d'un domaine**, au niveau que la page montre, si ce niveau est
  [couvert](notions.md#le-programme-dun-domaine) par le domaine. Le code choisit alors une notion dans le
  programme de ce niveau, et l'exercice porte sur elle. Que le domaine soit préféré ou non n'y change rien.
- **Nulle part ailleurs.**

**Jamais sur une notion sans fiche** : Claude ne rédige un exercice que sur une notion qui a au moins une
fiche vérifiée, un cours ou une méthode (`canDrawOn`, `packages/domain/src/quiz/entities/pick-draw-notion.ts`).
Les deux routes refusent sinon par `409 no_sheet`.

**Toujours au niveau de sa notion** : le tirage demande l'exercice au niveau de la notion, et `drawnOn`
(`packages/domain/src/quiz/usecases/draw-exercise.ts`) refuse de ranger une question d'un autre niveau sur
elle ; le tirage échoue alors en `internal`, sans rien écrire ([la règle](question-bank.md#les-notions-dune-question)).

L'étudiant attend la génération **et** la vérification : un exercice tiré n'apparaît, pour lui comme pour les
autres, qu'une fois vérifié. Une fois vérifié, il rejoint la banque et sert à tout le monde.

### Depuis la page d'une notion

Dans l'onglet « Exercices » de la notion, sous la liste (`apps/web/src/exercises/DrawExercise.tsx`), si la
notion a une fiche ; sans fiche, l'onglet n'offre pas de tirage :

- **Un étudiant connecté, avec sa clé** voit le bouton « Tirer un exercice », et une phrase qui dit que le
  tirage utilise sa clé et que son coût s'affichera sur place.
- **Sans clé**, le bouton est inactif, sous un bandeau qui mène à Paramètres › Compte.
- **Un visiteur** lit en une phrase ce qu'un compte et une clé permettent, avec « Se connecter ».

**Pendant le tirage**, le bouton laisse place à « Claude rédige un exercice sur cette notion, puis le
vérifie ». L'étudiant reste sur la page, ou la quitte : la page redemande l'état du tirage toutes les trois
secondes tant qu'il est en cours, et le retrouve en revenant.

**Un tirage à la fois** par étudiant, toutes notions confondues (un quiz en préparation ne compte pas). Sur
une autre notion, la page dit sur quelle notion Claude rédige déjà, avec un lien, et n'offre pas de bouton.

**Quand il aboutit**, l'exercice rejoint la liste de la notion, et un bandeau « Ton exercice est prêt. »
donne son coût et le lien « Ouvrir l'exercice ». **Quand il échoue**, un bandeau dit pourquoi (les raisons
d'une [génération](quiz.md#génération-dun-quiz), dites pour un tirage), ce qu'il a coûté, et le bouton
devient « Réessayer ». Ces bandeaux ne s'affichent que pour un tirage que la page a vu en cours : un tirage
déjà terminé à l'ouverture de la page ne dit rien, son exercice est dans la liste et son coût dans la
[consommation](quiz.md#consommation), qui le compte avec les générations.

### Depuis la page d'un domaine

La page d'un domaine lue à un niveau ([Domaines en focus](domain-focus.md#le-tableau-de-bord-du-mode-focus)) a une section
« Exercices » : le tableau des exercices de la banque pour ce domaine, à ce niveau (un énoncé par ligne, la
ligne mène à la page de l'exercice), puis le même bouton « Tirer un exercice », qui se comporte comme sur une
notion. Trois différences :

- **Les deux conditions** : un compte, et un niveau que le domaine couvre. La page envoie le niveau
  qu'elle montre ; un niveau sans notion n'a pas de programme où choisir, et rien n'est tiré
  (`startDomainDraw`, `packages/domain/src/quiz/usecases/draw-exercise.ts`).
- **La notion est choisie par le code** (`pickDrawNotion`) : dans le programme du niveau, parmi les notions
  qui ont une fiche, une de celles qui ont le moins d'exercices (refusés mis à part), au hasard entre elles, pour que la banque se remplisse
  partout. Le tirage est ensuite exactement celui de cette notion ; la page dit sur laquelle Claude rédige,
  puis sur laquelle porte l'exercice.
- **C'est une action secondaire** de la page : la place d'action principale reste au
  [quiz du mode focus](https://github.com/aigouassel/terramath/issues/71).

`POST /api/domains/:domain/draws` (compte requis), avec le corps `{ "level": "L3" }` (`DomainDrawInput`),
répond comme la route d'une notion, et refuse en plus par `400 invalid_level` sans niveau valide,
`409 no_notion_at_level` si le domaine n'a aucune notion à ce niveau (un niveau qu'il ne couvre pas),
`409 no_sheet` si aucune notion du programme n'a encore de fiche (la page affiche alors l'erreur sous le bouton),
`404 domain_not_found` pour un domaine inconnu. Dans la réponse
comme dans `GET /api/draws/latest`, `notion` porte `{ slug, title, domain, level }`.

### Ce que fait un tirage

`POST /api/notions/:slug/draws` (compte requis) ouvre le tirage et répond `202` avec
`{ id, notion, status: "generating" }`, puis Claude travaille en tâche de fond, sur la clé de
l'étudiant. La route refuse par `409 anthropic_key_required` sans clé, `409 draw_in_progress` si un tirage
est déjà en cours, `409 no_sheet` pour une notion qui n'a pas encore de fiche, `404 notion_not_found` pour une
notion inconnue. `GET /api/draws/latest` donne le dernier
tirage de l'utilisateur, `{ draw }` (`null` s'il n'a jamais tiré) : `generating`, `ready` avec `exerciseId` et
`usage`, ou `failed` avec `failure` et `usage`.

Le tirage (`runDraw`, dans `packages/domain/src/quiz/usecases/draw-exercise.ts`) suit la politique de
vérification d'un quiz, sur une seule question :

1. **Ce que Claude évite** : au plus 20 énoncés de la banque, ceux de la notion d'abord, puis ceux de son
   domaine et de son niveau, du plus récent au plus ancien ; les questions refusées n'y figurent pas.
2. **Rédaction** dans le domaine et au niveau de la notion, dont le titre est donné à Claude : l'exercice
   doit **travailler** la notion, c'est-à-dire qu'elle y soit nécessaire (aucun chemin nettement plus simple
   vers la réponse) ou imposée par l'énoncé (« À l'aide du théorème des résidus, calculer… »). Rien dans
   l'app n'impose une méthode (le [tuteur](tutoring.md#ancré-sur-la-solution-de-la-banque) accepte toute
   méthode correcte), si bien qu'un exercice qui se contourne n'entraîne pas sa notion. C'est la règle que
   suivent aussi le rédacteur et le vérificateur de l'[atelier de questions](question-workshop.md).
3. **Vérification à l'aveugle**, trois brouillons au plus, chaque refus renvoyé au rédacteur.
4. **Le coût est enregistré** dans `claude_usage` (colonne `draw_id`), quelle que soit l'issue, avant que le
   tirage quitte `generating`.
5. **Vérifié** : l'exercice entre dans la banque `verified`, rattaché à sa notion (`question_notion`), avec
   ses références, et le tirage passe à `ready`, d'un seul tenant.
6. **Aucun brouillon ne passe la vérification** : le tirage échoue (`unverified`), mais le dernier brouillon
   n'est pas jeté. Il entre dans la banque `pending`, rattaché à sa notion et sans référence : personne ne le
   reçoit, et la tâche de vérification de l'[atelier](question-workshop.md#vérifier-à-laveugle) le reprendra,
   pour le valider ou le refuser.
7. **Tout autre échec** (clé refusée, crédit épuisé, Anthropic indisponible, refus de Claude) ne laisse rien
   dans la banque.

Un tirage vit dans la table `exercise_draw` : son étudiant, sa notion, son statut (les trois d'un quiz), sa
raison d'échec, et la question qu'il a donnée. Un index unique partiel garantit un seul tirage `generating`
par étudiant, même si deux clics se croisent. Au redémarrage de l'API, les tirages restés `generating`
passent `failed` / `interrupted`. Un tirage ne quitte `generating` qu'une fois : si un tirage interrompu
aboutit quand même, il reste échoué, et son exercice, vérifié et payé, rejoint la banque.

## Les quiz

Ils gardent leur fonctionnement, pour le visiteur (mode découverte) comme pour l'étudiant connecté. Une seule
règle a sauté : **« jamais deux fois la même question »**, abandonnée pour tous. Un quiz se compose à partir
des exercices vérifiés de la banque, par un hasard pur, qu'ils aient déjà été rencontrés ou non
([Composer un quiz](question-bank.md#composer-un-quiz)).

Une seconde règle a sauté avec la page d'un exercice : **« pas de solution avant une réponse »**. Dans un
quiz comme en mode découverte, la solution arrive avec l'énoncé et s'affiche repliée ; chercher d'abord est
le choix de celui qui étudie ([Quiz](quiz.md#les-pages), [Mode découverte](discovery-mode.md#la-solution-nattend-plus-de-réponse)).

Le [quiz sur mesure](quiz.md#le-quiz-sur-mesure), qui en dépendait, est venu ensuite
([#66](https://github.com/aigouassel/terramath/issues/66)).
