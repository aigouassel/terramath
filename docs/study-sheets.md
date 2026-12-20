# Fiches et notions (conception)

> **Statut : implémenté pour ce qui est retenu.** Les notions, leur graphe, la page notion et les fiches en
> banque (table `sheet`, lues sur la page de leur notion) existent : écrites à la main, ou par l'[atelier de
> fiches](sheet-workshop.md), deux tâches Claude planifiées qui rédigent et vérifient ([#100](https://github.com/aigouassel/terramath/issues/100)). La génération
> des fiches par Claude sur la clé de l'utilisateur, et les fiches privées sur mesure, sont abandonnées ([#19](https://github.com/aigouassel/terramath/issues/19)). Ce document
> consigne les décisions prises et les questions encore ouvertes.

## Dans l'app aujourd'hui

Une **fiche** est écrite pour une notion, en deux types : la **fiche de cours** (définitions, théorèmes avec
l'idée de leur preuve, exemples) et la **fiche méthode** (quand l'utiliser, étapes, pièges, exemple traité).

- Son contenu est **structuré** (`packages/sdk/src/sheet.ts`), chaque texte en Markdown avec LaTeX.
- La banque en garde **une par notion et par type**. Elle a deux sources :
  - **à la main**, dans `apps/api/src/db/sheets/`, un fichier par notion, synchronisées par `db:seed-sheets`
    puis `db:seed-sheets:main` (validées : schéma du type, notion connue, une par type, formules fermées) ;
  - **l'[atelier de fiches](sheet-workshop.md)**, pour les notions qui n'en ont pas : une tâche Claude rédige,
    une autre vérifie, et la fonction Neon `bank` écrit directement sur `main`.
- Une fiche a un **statut** : seule une fiche `verified` est servie. Une fiche écrite à la main l'est
  d'emblée ; une fiche de l'atelier entre `pending`, jusqu'au verdict de la vérification
  ([Le statut d'une fiche](sheet-workshop.md#le-statut-dune-fiche)).
- Une fiche se lit sur la page de sa notion (`/notions/:slug`, voir [Notions](notions.md#la-page-notion)), qui
  la charge par `GET /api/sheets/:id` (publique) ; elle n'a pas de page à elle.
- La [bibliothèque](notions.md#la-bibliothèque) cherche parmi les notions qui ont une fiche vérifiée.
- Les fiches ne sont ni générées à la demande d'un utilisateur ni faites sur mesure : ce projet est abandonné
  ([#19](https://github.com/aigouassel/terramath/issues/19)). L'atelier de fiches écrit en banque, pour tout le monde.

## Pourquoi

Aujourd'hui, TerraMath **évalue** : trois questions, une réponse, une correction. L'objectif est qu'elle
aide aussi à **étudier**, c'est-à-dire à comprendre une erreur, revoir le cours et savoir quoi retravailler.

Premier jalon : deux pistes, retenues parmi cinq (les autres sont dans [Idées](ideas.md)).

1. **Diagnostic, puis remédiation** : après une erreur, comprendre pourquoi et retravailler le point.
2. **Fiches** : des fiches de cours et de méthode, reliées aux questions.

**Pour qui.** Pas de personas : un niveau déclaré par l'utilisateur suffira ([#25](https://github.com/aigouassel/terramath/issues/25)). La première utilisatrice est une personne qui
**reprend les maths** après ses études. On construit pour cet usage, et on verra ensuite ce qui doit
s'adapter au niveau.

## Contraintes

- **BYOK conservé** : chaque appel à Claude est payé sur la clé de l'utilisateur.
- **Aucune expérience existante n'est bouleversée** : quiz, banque de questions, correction, découverte.
  Les entités existantes (`question`, `quiz`, `answer`…) ne changent pas. Le nouveau modèle **s'ajoute** à côté.

## Décisions

### La notion est l'unité d'étude

Le domaine (`linear-algebra`, 18 au total) est trop large pour une fiche : c'est un cours entier. Une
question seule est trop étroite. L'échelle retenue est la **notion** : « diagonalisation », « théorème
des valeurs intermédiaires »…

Les notions forment un **vocabulaire partagé**, comme les domaines : un utilisateur n'en crée pas.
Le graphe est écrit à la main dans le dépôt (418 notions, de L1 à M2) : voir [Notions](notions.md).

Le **slug** d'une notion est unique dans tout le graphe, et figé une fois synchronisé : il doit être assez
précis pour ne jamais devenir ambigu (`open-mapping-banach` et `open-mapping-holomorphic` pour deux
théorèmes homonymes). Une unicité par domaine a été écartée : chaque lien entre domaines devrait alors
préciser le domaine. À reconsidérer si les homonymes se multiplient.

### Le graphe relie des notions, pas des fiches

« La diagonalisation mène à la trigonalisation » est une relation entre **notions**. Relier des fiches
multiplierait les liens (un par paire de types de fiche) et obligerait à refaire les liens de chaque
nouvelle fiche. Avec un lien entre notions, toutes les fiches de la notion en profitent.

Deux types de liens :

| Type           | Sens                                  | Remarque                                                                |
| -------------- | ------------------------------------- | ----------------------------------------------------------------------- |
| `prerequisite` | orienté : A est un prérequis de B     | « B mène à… » est le sens inverse, il n'est pas stocké une seconde fois |
| `related`      | latéral : « à explorer »              | pas de dépendance entre les deux notions                                |

Les liens `prerequisite` forment un **graphe orienté sans cycle**. La base refuse un lien d'une notion
vers elle-même (`check`). Un cycle plus long est refusé par l'application.

Un lien vers une notion **sans fiche** est normal.

### Deux types de fiches rédigées, et une page notion calculée

| Type     | Contenu                                                                                         |
| -------- | ----------------------------------------------------------------------------------------------- |
| `course` | définitions, énoncés des théorèmes, idées des preuves                                           |
| `method` | comment traiter un type d'exercice : étapes, pièges classiques, contre-exemple                  |

La **page notion** joue le rôle de « carte ». Elle n'est pas une fiche stockée, parce que l'essentiel de
son contenu se **calcule** :

- prérequis, « mène à », « à explorer » : depuis le graphe ;
- questions de la banque sur la notion, et celles réussies par l'utilisateur : depuis ses réponses ;
- liens vers les fiches de la notion.

Seule une petite partie demande d'être rédigée : « erreurs fréquentes » et « ce qu'on te demandera ».
Où la stocker reste une question ouverte. Avantages : moins de contenu à générer et à payer, et une page
toujours à jour.

Exemple de référence pour les trois formats : la diagonalisation (L2), avec la matrice
$\begin{pmatrix}1&1\\0&1\end{pmatrix}$ comme piège classique.

### Toutes les fiches sont en banque

Une fiche écrite et relue une fois sert à tout le monde. Elle n'a pas d'auteur, et elle est publique.
Les fiches privées, faites sur mesure à la demande d'un utilisateur et visibles par lui seul, sont
abandonnées ([#19](https://github.com/aigouassel/terramath/issues/19)), comme l'idée de rendre une fiche privée publique (voir [Idées](ideas.md)).

### Une fiche a une seule notion, pour commencer

Une fiche est rattachée à **au moins une notion** : c'est ce qui la rend
trouvable depuis une page notion. On commence par **exactement une** (colonne `sheet.notion_id`).

Une demande qui chevauche deux notions (« compare diagonalisation et trigonalisation ») s'attache à
l'une, et le lien `related` mène à l'autre. Le choix est réversible : passer à une table de liaison
`sheet_notion` est une migration simple, qui ne fait qu'ajouter.

### L'ordre de construction

1. **La page notion** (`/notions/:slug`, publique) : sans elle, une fiche n'a nulle part où vivre. Fait.
2. **La table `sheet`** et l'affichage d'une fiche en banque, sur la page de sa notion. Fait.
3. **Quelques fiches écrites à la main** dans le dépôt (cours et méthode de la diagonalisation, et deux ou
   trois autres notions), comme les 60 premières questions : elles calent le format et le rendu avant le pipeline.
   Fait : cours et méthode de la diagonalisation, cours du théorème des valeurs intermédiaires, méthode des
   développements limités (`apps/api/src/db/sheets/`). Puis 45 notions de plus, trois par domaine, chacune
   avec sa fiche de cours, sa fiche méthode et deux questions de quiz.
   Puis les fondations de L1-L2 : les 50 notions sans fiche dont le plus d'autres notions dépendent dans le
   graphe, chacune avec son cours et sa méthode (sans question de quiz), et les deux fiches qui manquaient
   (méthode du théorème des valeurs intermédiaires, cours des développements limités). Chaque lot a été
   relu par un second rédacteur, calculs refaits.
   Puis le M1 : les 60 notions de M1 sans fiche, chacune avec son cours et sa méthode (sans question de quiz),
   chaque fiche relue par un second rédacteur, calculs refaits : 316 fiches en banque au total, pour 158 notions
   sur 347, dont les 74 de M1.
4. **L'[atelier de fiches](sheet-workshop.md)** ([#100](https://github.com/aigouassel/terramath/issues/100)) : deux tâches Claude planifiées écrivent et vérifient les
   fiches des 189 notions qui n'en ont pas, domaine par domaine, puis celles des notions à venir.

La génération d'une fiche en banque sur la clé de l'utilisateur et les fiches privées sur mesure sont
abandonnées ([#19](https://github.com/aigouassel/terramath/issues/19)).

Une première remédiation vient presque gratuitement : après une réponse fausse, un lien vers la page des
notions de la question (`question_notion`).

### Un contenu structuré

Une fiche n'est pas un Markdown libre : c'est un contenu **découpé en éléments**, chacun en Markdown avec
LaTeX. Par exemple, pour `course` : des définitions, des théorèmes (énoncé et idée de preuve), des exemples ;
pour `method` : quand l'utiliser, les étapes, les pièges, un contre-exemple. Le schéma est dans
`packages/sdk/src/sheet.ts`.

La raison : l'interface rend chaque élément avec les composants du DS qui existent déjà (`Statement`, `Proof`).

### Relire une fiche

Une question a une réponse : on la résout à l'aveugle et on compare. Une fiche n'en a pas, c'est une suite
d'affirmations. Chaque fiche écrite à la main est donc **relue par un second rédacteur**, calculs refaits :
chaque définition, chaque énoncé, chaque piège est-il exact et bien posé ? Pour une fiche de l'atelier, ce
second rédacteur est la tâche de vérification, qui accepte la fiche ou la refuse avec un motif
([Vérifier](sheet-workshop.md#vérifier)).

## Modèle de données

```
notion           id, slug, domain, level, title        vocabulaire partagé
notion_link      from_notion_id → to_notion_id, kind   le graphe (prerequisite | related)
question_notion  question_id ↔ notion_id               une question touche plusieurs notions
sheet               id, notion_id, kind, content (jsonb), status, created_at, updated_at
sheet_verification  id, sheet_id, outcome, reason, created_at   l'historique des verdicts de l'atelier
```

- `content` suit le schéma partagé de son type (`packages/sdk/src/sheet.ts`, `SheetBody`) : la base ne sait
  que c'est du JSON, l'API le valide à chaque écriture et à chaque lecture.
- La banque garde **une fiche par notion et par type**, quel que soit son statut : index unique sur
  `(notion_id, kind)`. Une notion qui a des fiches ne peut pas être supprimée (`ON DELETE RESTRICT`).
- `status` (`pending`, `verified`, `refused`) vaut `pending` par défaut : une écriture qui l'oublie ne sert
  rien.
- **Chaque verdict de l'atelier est gardé** dans `sheet_verification` : la fiche, `verified` ou `refused`, et
  le motif d'un refus, un texte libre (obligatoire pour un refus, absent sinon : contrainte
  `sheet_verification_reason_check`). Le statut de la fiche est l'état courant ; cette table en est
  l'historique. Une fiche refusée est réécrite sur place : les lignes d'une même fiche jugent ses contenus
  successifs, et seul le dernier est gardé. Pas de niveau : c'est celui de la notion. Les refus d'avant
  cette table y ont été repris, datés de leur verdict ; les fiches déjà vérifiées n'y ont pas de ligne.
- Aucune table existante n'est modifiée.

## Questions ouvertes

1. **Quelle remédiation construire en premier ?** Après une erreur, qu'est-ce qui manque le plus :
   comprendre l'erreur, voir la méthode, revoir le cours, ou s'entraîner sur une question proche ?
   Ce qui existe déjà : `verdict` et `feedback` de la correction, `explanation` et références de la
   question, possibilité de modifier sa réponse (la correction est alors effacée).
2. **Où vivent « erreurs fréquentes » et « ce qu'on te demandera »** de la page notion : dans `notion`,
   ou dans une petite fiche dédiée ?
3. **Comment une question générée reçoit-elle ses notions ?** Le graphe et le rattachement des questions
   existantes sont écrits à la main ([Notions](notions.md)). Une question générée par Claude n'a pas de
   notion : faut-il que le pipeline de génération choisisse ses notions dans le graphe, et vérifie ce choix ?
