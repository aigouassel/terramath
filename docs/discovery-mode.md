# Mode découverte

Le mode découverte permet d'essayer TerraMath **sans compte** : un quiz existant, celui de
quelqu'un, tiré au hasard, sans Claude, et sans rien enregistrer. On en voit les énoncés et leurs solutions,
jamais ce qu'il a coûté à son auteur.

## Parcours

1. Depuis la page Exercices ou la page du citron, un lien vers le mode découverte mène à `/decouverte`, qui tire un quiz prêt
   au hasard puis remplace l'adresse par `/decouverte/:slug` (le titre du quiz en minuscules et tirets) :
   on peut la partager, elle rouvre le même quiz. La page est aussi ouverte aux utilisateurs connectés : sur
   l'onglet [Quiz](quiz.md#les-pages) de la page Exercices, une phrase la leur propose, en retrait sous
   « Nouveau quiz », le quiz sur mesure restant l'action mise en avant.
   C'est une page distincte de `/quiz/:slug`, la page du quiz de son auteur.
2. **Nav bar** (visiteur sans compte) : comme sur l'accueil, le logo ; à droite, le thème,
   « Se connecter » et un bouton principal « Créer un compte ». Sur un écran étroit (moins de 544 px),
   « Se connecter » disparaît : il mène à la même page que « Créer un compte ».
3. **Une ligne d'information**, discrète, au-dessus des questions : rien n'est enregistré. Pour un visiteur
   sans compte, un lien « Créer un compte ». Pour tout le monde, un lien « tires-en un ici » tire un autre
   quiz et l'ouvre (nouvelle adresse).
4. Le titre du quiz, avec son jour en petit, puis ses trois cartes de questions, repliables comme sur la
   [page d'un quiz](quiz.md#les-pages), qui montrent la même chose : l'énoncé, et sous lui la **solution de
   référence**, repliée (solution, explication, références). **Rien à remplir.** Le lien « Voir l'exercice »
   de chaque question mène à sa [page d'exercice](exercises.md#la-page-dun-exercice), où un étudiant connecté
   la travaille avec le [tuteur](tutoring.md).

## Règles produit

| Règle                             | Choix                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| Claude                            | jamais appelé                                                                             |
| Quel quiz                         | un quiz **prêt** existant, de n'importe quel utilisateur, tiré au hasard                  |
| Ce qu'on en voit                  | titre, jour, énoncés et solutions : **jamais** le coût du quiz pour son auteur            |
| La solution                       | envoyée avec l'énoncé, repliée : solution, explication, références                        |
| Limite d'accès                    | **aucune** : la banque est de fait publique                                               |
| Inscription après la découverte   | rien n'est gardé de la découverte : le compte démarre sans quiz                           |

## API

Deux routes **publiques**, sans authentification (la lecture dans `discoveryQuiz` dans `packages/domain/src/quiz/usecases/discovery-quiz.ts`, les quiz dans `packages/db/src/quiz/quiz-repository.ts`) :

- **`GET /api/discovery`** : `{ slug }`, celui d'un quiz prêt tiré au hasard ; `404 discovery_quiz_not_found`
  quand aucun quiz n'est encore prêt.
- **`GET /api/discovery/:slug`** : `{ title, slug, date, questions: [{ id, position, domain, level, statement, reveal }] }`,
  `reveal` étant `{ solution, explanation, references }`. **Jamais le coût du quiz** ;
  `404 discovery_quiz_not_found` pour un slug inconnu, mal formé ou un quiz pas prêt.

**Lecture seule** : aucune de ces routes n'écrit en base (ni quiz, ni consommation).

Côté front : `apps/web/src/pages/DiscoveryPage.tsx` et `apps/web/src/quiz/useDiscovery.ts`. Les appels
passent par `publicRequest` (`apps/web/src/api.ts`), qui n'envoie jamais de jeton, même connecté.

### La solution n'attend plus de réponse

Jusqu'au 16 décembre 2026, une route `POST /api/discovery/questions/:id/reveal` ne donnait la solution
qu'en échange d'une réponse : un contrat d'usage, pas une protection. Depuis que le corrigé d'une question
est public sur [sa page](exercises.md#la-page-dun-exercice), ce contrat n'a plus d'objet : la route a été
retirée, et la solution arrive avec l'énoncé. Le brouillon de réponse qui restait a suivi les quiz, qui ne se
répondent plus ([#95](https://github.com/aigouassel/terramath/issues/95)).

## Tests

`apps/api/src/discovery/discovery.int.test.ts`, contre la branche Neon dev, sans jeton :

- le tirage donne le slug d'un quiz prêt ;
- la lecture par slug donne titre, jour, énoncés et solutions, sans le coût du quiz, et 404 pour un slug inconnu ou mal formé ;
- aucune route n'écrit en base (comptage des tables avant et après).
