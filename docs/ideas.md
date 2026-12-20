# Idées

Fonctionnalités évoquées puis **mises de côté**. Rien ici n'est décidé ni planifié : c'est un réservoir,
pour ne rien perdre. Le jalon en cours est décrit dans [Fiches et notions](study-sheets.md).

Chaque idée est suivie comme une épopée (issue `[EPIC]`) dans le projet GitHub [TerraMath](https://github.com/users/aigouassel/projects/5).

## Étudier

Les cinq pistes envisagées pour passer de l'évaluation à l'étude. Les pistes 1 (remédiation) et 5
(fiches) forment le premier jalon. Le parcours par notion est abandonné, le tuteur conversationnel décidé ; la répétition espacée reste ouverte.

- **Répétition espacée** : l'app retient les questions ratées et les repropose au bon moment, à la
  manière d'Anki, mais pour des exercices.
- **Parcours par notion** (abandonné) : un niveau de maîtrise par notion, calculé à partir des réponses,
  et une progression qui suit le graphe des prérequis.
- **Tuteur conversationnel** (décidé) : travailler un exercice en dialogue, Claude guidant par des
  questions plutôt qu'en donnant la réponse. Sorti des idées : voir [Tuteur conversationnel](tutoring.md).

Suivi : [#21](https://github.com/aigouassel/terramath/issues/21), [#23](https://github.com/aigouassel/terramath/issues/23) (une épopée par piste) ; [#22](https://github.com/aigouassel/terramath/issues/22), fermée, pour le parcours par notion.

## Session intense (abandonnée)

Un mode de révision avant un partiel, **indépendant du profil** de l'utilisateur : une session
concentrée sur un ensemble de notions, sur une période courte.

Suivi : [#24](https://github.com/aigouassel/terramath/issues/24), fermée.

## Niveau de l'utilisateur

Demander à l'utilisateur à quel **niveau** il s'identifie (L1–L2, L3, M1, M2), et s'en servir pour mettre en
avant ce qui est de son niveau, le reste restant visible, en retrait. Sans niveau connu, tout est montré
de la même façon.

**En place** : le niveau se déclare dans une modale d'accueil à la première connexion ou dans les
paramètres, il est stocké par étudiant (table `student`), et le filtre par niveau de la carte des notions part de ce niveau
(on y coche d'autres niveaux pour l'élargir), comme celui de la bibliothèque ; le quiz sur mesure part de ce
niveau seul ([#66](https://github.com/aigouassel/terramath/issues/66)). **À venir** : s'en
servir ailleurs (programme d'un domaine ; [#52](https://github.com/aigouassel/terramath/issues/52)).

Cette idée remplace celle des **personas** (distinguer l'étudiant de la personne en reprise), jugée
disproportionnée : un niveau déclaré suffit pour savoir à qui on s'adresse.

Suivi : [#25](https://github.com/aigouassel/terramath/issues/25) (fermée : le niveau est en place), puis [#52](https://github.com/aigouassel/terramath/issues/52) pour la suite.

## Fiches publiques et auteurs (abandonnée)

Une fiche privée pourrait être **rendue publique** par son auteur :

- elle reste **la fiche de son auteur**, accessible sur son **profil**, sans entrer dans la banque ;
- pour entrer dans la **banque**, elle doit être **vérifiée** (valide et non dupliquée), sur la clé
  BYOK de l'auteur. Elle reste alors attachée à son auteur.

Questions que ça soulève : que deviennent les lecteurs si l'auteur dépublie ? Faut-il revérifier
une fiche modifiée après publication ? Combien de fiches publiques par notion et par type ?

Reporté parce que ça ouvre la porte à une dimension sociale (profils, utilisateurs qui se
connaissent et se suivent) qui dépasse le premier jalon.

Suivi : [#26](https://github.com/aigouassel/terramath/issues/26), fermée.

## Exercices qui s'appuient sur une notion

L'onglet Exercices d'une notion ne montre que les questions liées directement à elle, toutes de son niveau
([une question n'est liée qu'à des notions de son niveau](question-bank.md#les-notions-dune-question)). Une
notion de L1–L2 pourrait montrer aussi, à part, **les exercices des niveaux suivants qui s'appuient sur
elle** : ceux dont une notion l'a parmi ses prérequis, en remontant le [graphe](notions.md).

Rien à lier de plus : l'information est déjà dans le graphe des prérequis, elle se calcule.

Questions que ça soulève : jusqu'où remonter (prérequis directs, ou toute la chaîne) ? Combien d'exercices
montrer, et dans quel ordre ? Où les placer sans brouiller l'onglet Exercices (une section « Pour aller plus
loin », un lien) ?
