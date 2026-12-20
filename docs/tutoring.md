# Tuteur conversationnel

Travailler un exercice **en dialogue avec Claude** : l'étudiant cherche, écrit où il en est, pose ses
questions, et Claude le guide par des questions et des indices plutôt qu'en lui donnant la réponse. C'est
la piste la plus riche pour passer de l'évaluation à l'étude ([Idées](ideas.md#étudier)).

> **Construit.** Ce document décrit ce qui a été décidé le 16 décembre 2026 : le tuteur est en place, et le quiz
> n'a plus de correction ([#95](https://github.com/aigouassel/terramath/issues/95)).
>
> | | Où ça en est |
> | --- | --- |
> | Conception (ce document) | fait |
> | Le tuteur dans `@terramath/claude` : prompt | fait ([#89](https://github.com/aigouassel/terramath/issues/89)) |
> | La séance dans le domaine : règles, cas d'usage | fait ([#90](https://github.com/aigouassel/terramath/issues/90)) |
> | La base : séances, répliques, coût | fait ([#91](https://github.com/aigouassel/terramath/issues/91)) |
> | L'API et le contrat | fait ([#92](https://github.com/aigouassel/terramath/issues/92)) |
> | Le fil de conversation dans le design system | fait ([#93](https://github.com/aigouassel/terramath/issues/93)) |
> | La section « Travailler avec Claude » sur la page d'un exercice | fait ([#94](https://github.com/aigouassel/terramath/issues/94)) |
> | Le quiz sans correction : l'énoncé et le corrigé, rien d'autre | fait ([#95](https://github.com/aigouassel/terramath/issues/95)) |
> | La conversation en colonne sur la page d'un exercice | fait ([#101](https://github.com/aigouassel/terramath/issues/101)) |
> | Borner et montrer le coût d'une séance | plus tard ([#96](https://github.com/aigouassel/terramath/issues/96)) |
>
> Suivi : [#23](https://github.com/aigouassel/terramath/issues/23)

## Vocabulaire

| Terme | Sens |
| --- | --- |
| **Séance** | Une conversation entre un étudiant et Claude sur un exercice. Dans le code : `tutoring session`. |
| **Message** | Ce que l'étudiant écrit dans une séance : une tentative, une question, « je bloque ». |
| **Réplique** | Ce que Claude répond à un message. Un message et sa réplique forment un **tour**. |

## Ce qu'est une séance

- **Elle porte sur un exercice vérifié** de la banque. Un exercice `pending` ou refusé ne se travaille pas.
- **Elle appartient à l'étudiant** : personne d'autre ne la lit. Elle demande un compte et une
  [clé Anthropic](accounts.md#clé-api-anthropic-byok) ; chaque réplique est payée sur cette clé et comptée
  dans la [Consommation](quiz.md#consommation), où le tutorat a sa part.
- **La plus récente s'affiche.** Revenir sur l'exercice rouvre la dernière séance là où elle en était.
  « Recommencer » ouvre une nouvelle séance, vide ; les précédentes sont gardées, mais ne s'affichent pas.
- **Un tour à la fois** : tant que Claude rédige sa réplique, l'étudiant ne peut pas envoyer un autre
  message.

## Où elle se trouve

Sur la [page d'un exercice](exercises.md#la-page-dun-exercice), dans la section du corrigé, sous la solution de
référence : « ou bien », puis le chemin vers Claude (`apps/web/src/exercises/TutoringEntry.tsx`).

- **Un étudiant connecté, avec sa clé**, y trouve un bouton discret, « Travailler avec Claude », ou « Reprendre
  avec Claude » quand une séance a déjà commencé. Le bouton ouvre la conversation et ramène la page sur l'énoncé : elle passe en mode
  conversation, `?claude=open` dans l'adresse, qu'un rechargement garde et que le bouton retour du navigateur
  referme (`apps/web/src/exercises/StudentExercise.tsx`). La page ne s'ouvre jamais d'elle-même dans ce mode.
- **En mode conversation**, la page s'élargit sur deux colonnes : l'exercice à gauche (énoncé, corrigé,
  lectures), la solution de référence dépliée si elle ne l'était pas, la conversation à droite, dans un panneau « Travailler avec Claude » qui reste à l'écran pendant
  que l'exercice défile. Le fil défile seul dans le panneau, s'ouvre sur le dernier message et suit les
  nouveaux ; le champ reste en bas. « Fermer » ramène à la vue par défaut. Sous 960 px de large (un téléphone),
  il n'y a pas la place pour deux colonnes : la conversation occupe seule la page, et « Revoir l'exercice »,
  dans l'en-tête du panneau, ouvre l'énoncé et la solution par-dessus, le brouillon gardé. Dans le panneau, sous son titre, une phrase dit que Claude guide par des questions
  et des indices, sans donner la réponse ; puis le fil de la séance (vide au départ), un champ pour écrire
  (« Où en es-tu ? », puis « Ton message » ; formules en LaTeX), qui commence à deux lignes et grandit
  avec le texte, et « Envoyer ». Dès que le message contient une formule, son aperçu rendu apparaît dans le
  même cadre, sous un trait pointillé. Le panneau a la hauteur de l'écran ; un long message l'allonge plutôt que
  de masquer le fil, qui garde toujours l'équivalent de huit lignes de réplique visibles, et il reprend sa
  hauteur une fois le message envoyé. Dans le fil, ses messages
  sont signés « Toi », à l'encre bleue, et les répliques « Claude » (`apps/web/src/exercises/Tutoring.tsx`,
  sur le composant `Conversation` du design system). « Recommencer » apparaît dès le premier message. Si la
  clé vient à manquer, le champ devient inactif, sous un bandeau qui mène à Paramètres › Compte.
- **Sans clé**, à la place du bouton, un bandeau « Ajoute ta clé API Anthropic. » dit ce que Claude apporte,
  avec « Ajouter ma clé », qui ouvre Paramètres › Compte dans un nouvel onglet. Quand l'étudiant revient sur
  l'onglet de l'exercice, le statut de sa clé est relu : la clé qu'il vient d'ajouter fait apparaître le bouton,
  sans recharger la page (comme toute donnée du compte, voir
  le cache des lectures dans [`packages/sdk`](../packages/sdk/README.md)).
- **Un visiteur** n'a rien sous la solution : après le corrigé, une carte dit en une phrase ce qu'un compte
  et une clé permettent, avec le lien « Se connecter » en fin de phrase (`apps/web/src/exercises/VisitorExercise.tsx`).

**C'est le seul endroit où Claude accompagne un exercice.** Un quiz n'affiche que les énoncés et leurs
corrigés ; on n'y répond pas et Claude n'y corrige rien ([Quiz](quiz.md#les-pages)). Le lien « Voir l'exercice »
de chaque question mène à sa page, où l'étudiant le travaille avec Claude.

**Pendant une réplique**, le fil montre « Claude réfléchit… » et le champ est inactif ; la page redemande l'état de la séance toutes
les trois secondes, et le retrouve si l'étudiant revient plus tard. **Une réplique qui échoue** le dit (les
raisons d'une [génération](quiz.md#génération-dun-quiz) : clé refusée, crédit épuisé, Anthropic
indisponible…), avec le lien qui y remédie quand il y en a un (remplacer la clé, ajouter du crédit), et propose
« Réessayer », qui renvoie le même message ; le champ reste inactif jusque-là. Quand une réplique arrive, la
[Consommation](quiz.md#consommation) se met à jour.

## Ce que fait le tuteur

### Ancré sur la solution de la banque

Le tuteur reçoit l'énoncé, la solution et l'explication de la banque, déjà vérifiées par une résolution
indépendante. Il s'en sert comme référence, pas comme seul chemin : une méthode différente et correcte de
l'étudiant est suivie, pas ramenée de force à celle de la banque. Il refait lui-même chaque calcul de
l'étudiant avant de dire qu'il est juste.

Quand l'énoncé impose une méthode (« À l'aide de… », c'est ainsi qu'un exercice peut
[travailler une notion](exercises.md#ce-que-fait-un-tirage) qu'un autre chemin contournerait), le tuteur
oriente l'étudiant vers elle. S'il prend un autre chemin correct, le tuteur continue de l'aider sur ce
chemin : il rappelle au plus une fois que l'énoncé demande la méthode imposée, sans jamais le bloquer ni le
déclarer faux pour cette raison. Son rôle est d'aider l'étudiant, pas de faire respecter la consigne.

### Guider sans donner la réponse

- **Par paliers** : d'abord une question qui fait avancer (« que sais-tu d'un idéal premier ? »), puis un
  indice, puis un indice plus précis. Il ne donne jamais la solution complète.
- **Une erreur se montre, sans se corriger à la place de l'étudiant** : le tuteur dit où le raisonnement
  casse et pourquoi, puis laisse l'étudiant reprendre.
- **Une demande de rappel est toujours servie** : une définition, l'énoncé d'un théorème, un point du
  cours. Ce n'est pas la réponse, c'est ce qu'il faut pour la chercher.
- **Si l'étudiant demande la solution**, le tuteur le renvoie au corrigé de la page, replié juste en
  dessous. Le corrigé est déjà public ([Exercices](exercises.md#ce-quest-un-exercice)) : il n'y a pas de
  secret à garder, seulement une pédagogie à tenir.

L'app ne mesure pas la réussite de l'étudiant : une séance n'a ni note, ni statut « résolu ».

### Hors sujet

Ce qui n'a rien à voir avec l'exercice ni avec les mathématiques qu'il mobilise reçoit un refus **fixé par
l'app**, jamais rédigé par Claude : la réplique est enregistrée « hors sujet », sans texte, et la page
affiche le refus.

## L'API

Les routes de la séance demandent un compte ; elles répondent toutes par l'état de la séance,
`{ session }` (`TutoringState` dans `packages/sdk/src/tutoring.ts`), `null` avant le premier message.
Une séance donne son `id`, son exercice (`questionId`), sa date et ses tours ; chaque tour, sa position (à
partir de 1), son message, sa date et sa réplique : `pending`, `ready` avec son texte (ou `offTopic: true`,
sans texte), ou `failed` avec sa raison. Ni le propriétaire ni la solution n'y figurent.

| Route | Ce qu'elle fait |
| --- | --- |
| `GET /api/exercises/:id/tutoring` | La séance la plus récente de l'étudiant sur l'exercice. |
| `POST /api/exercises/:id/tutoring/messages` | Envoie `{ message }` (une séance s'ouvre s'il n'y en a pas) : `202`, la réplique s'écrit en tâche de fond, sur la clé de l'étudiant. |
| `POST /api/exercises/:id/tutoring/retry` | Relance la réplique qui a échoué, sur le même message : `202`. |
| `POST /api/exercises/:id/tutoring/restart` | Ouvre une nouvelle séance, vide : `201`. Sans clé : rien n'est demandé à Claude. |

Les refus (`TUTORING_ERRORS`) : `404 exercise_not_found` pour un exercice inconnu ou non vérifié,
`409 anthropic_key_required` sans clé, `400 invalid_message` pour un message vide ou un corps mal formé,
`409 reply_in_progress` tant que la dernière réplique s'écrit, `409 reply_failed` tant qu'une réplique
échouée n'est pas relancée, `409 nothing_to_retry` pour relancer une réplique qui n'a pas échoué. Un corps
de plus de 128 Ko est refusé (`413`) : une protection du serveur, pas une limite de la séance.

Chaque réplique est comptée dans `claude_usage` (`purpose = 'tutoring'`, colonne `tutoring_session_id`)
avant d'être enregistrée, qu'elle aboutisse ou non. Au redémarrage de l'API, une réplique restée en
attente passe `failed` / `interrupted`.

## Les approfondissements

Les [approfondissements](https://github.com/aigouassel/terramath/issues/15) prévoyaient un fil de questions
de suivi sous la correction d'une réponse de quiz. Le quiz ne corrigeant plus, ils n'ont plus de point de
départ : **le tuteur les remplace**. Poser une question de suivi sur un exercice, c'est le travailler avec
Claude sur sa page.

## Plus tard

- **Borner et montrer le coût d'une séance** : pour l'instant, une séance n'a aucune limite (ni nombre de
  messages, ni longueur, ni plafond de sortie), et son coût ne se lit que dans la Consommation. Les leviers
  (cache de prompt, profondeur, plafonds) et l'affichage du coût sous le fil sont un sujet à part.
- **Le streaming** : afficher la réplique au fur et à mesure qu'elle s'écrit. La séance commence comme le
  tirage, en tâche de fond avec un état redemandé ; le streaming demanderait un mécanisme nouveau dans l'API
  et le web.
- **Revoir ses anciennes séances** : elles sont gardées, seule la plus récente s'affiche.
