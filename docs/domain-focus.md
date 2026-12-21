# Domaines en focus

La page d'un domaine se lit **à un niveau**. Un domaine ne couvre pas tous les niveaux : l'analyse réelle
n'a que du L1–L2, l'analyse complexe commence plus haut, et seuls deux domaines ont du M2. Plutôt que de
supposer que chaque domaine a tous les niveaux, on lit un domaine à un niveau qu'il couvre : c'est le **mode focus**, un tableau de bord pour
travailler ce domaine à ce niveau, ouvert à tous.

Les **domaines préférés** restent ceux que l'étudiant travaille en ce moment : une marque (le citron), qui
ne décide plus de la vue de leur page.

> **En place.** Tout ce que ce document décrit est construit ; les chiffres restent pour plus tard
> ([Plus tard : les chiffres](#plus-tard--les-chiffres)).
>
> | | Où ça en est |
> | --- | --- |
> | Le mode focus de la page d'un domaine | en place ([#68](https://github.com/aigouassel/terramath/issues/68)) ; demandé par le niveau, pour tous ([#108](https://github.com/aigouassel/terramath/issues/108)) |
> | Ajouter et retirer un domaine depuis sa page | en place ([#69](https://github.com/aigouassel/terramath/issues/69)) |
> | Le niveau par domaine | retiré de l'interface ([#105](https://github.com/aigouassel/terramath/issues/105)), après [#70](https://github.com/aigouassel/terramath/issues/70) |
> | Le quiz du mode focus | en place ([#71](https://github.com/aigouassel/terramath/issues/71)) |
> | L'index des domaines, qui devient l'accueil de l'étudiant connecté | en place ([#73](https://github.com/aigouassel/terramath/issues/73)) ; lu à un niveau ([#107](https://github.com/aigouassel/terramath/issues/107)) |
>
> Suivi : [#67](https://github.com/aigouassel/terramath/issues/67), puis [#102](https://github.com/aigouassel/terramath/issues/102) (un domaine qui ne couvre pas tous les niveaux)

## Vocabulaire

| Terme | Sens |
| --- | --- |
| **Domaine préféré** | Un domaine que l'étudiant a coché parce qu'il le travaille en ce moment. Il porte le citron dans l'index, et la carte comme la bibliothèque s'ouvrent sur lui. « Préféré » (`favourite`) est aussi le nom dans le code. |
| **Niveaux couverts** | Les niveaux où un domaine a au moins une notion ([couverture](notions.md#le-programme-dun-domaine)). |
| **Niveau global** | Le niveau auquel l'étudiant s'identifie (L1–L2, L3, M1, M2), déclaré une fois pour tout. |
| **Niveau d'un domaine** | Le niveau auquel l'étudiant travaillait un domaine donné, réglé à part du niveau global. Il n'est plus proposé ([Le niveau d'un domaine](#le-niveau-dun-domaine)). |
| **Mode normal** | La page d'un domaine sans niveau : elle présente chacun des niveaux qu'il couvre. |
| **Mode focus** | La page d'un domaine à un niveau qu'il couvre, avec de quoi le travailler. |

## Les deux modes de la page d'un domaine

`/domaines/:domain` a deux présentations, **les mêmes pour tout le monde**, visiteur compris. Ce qui les
sépare tient dans l'adresse : **sans niveau, le mode normal ; avec un niveau couvert, le mode focus**
(`/domaines/probability?niveau=L3`).

| | Mode normal | Mode focus |
| --- | --- | --- |
| Son adresse | `/domaines/probability` | `/domaines/probability?niveau=L3` |
| Ce qu'il montre | le programme à chaque niveau couvert, côte à côte | ce niveau, et de quoi le travailler |
| La question à laquelle il répond | « qu'est-ce que ce domaine ? » | « qu'est-ce qu'il me faut pour le travailler ? » |

- **Seuls les niveaux couverts existent.** Le mode normal n'a de colonne que pour eux, et seuls eux
  s'ouvrent en focus. Un niveau que le domaine ne couvre pas, ou qui n'existe pas, dans l'adresse donne le
  mode normal : la page ne dit pas d'erreur, elle montre ce que le domaine a.
- **On y entre par l'index ou par une colonne.** L'index des domaines lu à un niveau mène au focus de ce
  niveau ; en mode normal, chaque colonne a « Travailler ce niveau ».
- **On en sort par le bas de page** : « Voir tout le domaine » ramène au mode normal, et chaque autre niveau
  couvert a son « Passer en … ».
- **Un lien vers la colonne d'un niveau** (`#L3`, celui du fil d'Ariane d'une notion) ouvre le mode normal
  sur cette colonne.
- **Le domaine préféré ne change pas la vue.** L'ajouter ou le retirer change la marque et le surtitre
  (« Domaine préféré » au lieu de « Domaine »), jamais ce que la page montre.

Le choix de la vue (`domainView`) est dans `apps/web/src/notions/domainProgramme.ts`.

## Le niveau d'un domaine

**Il ne se règle plus dans l'interface** ([#105](https://github.com/aigouassel/terramath/issues/105)) :
Paramètres › Profil ne propose que le niveau global. Un domaine se lit au niveau demandé dans l'adresse,
choisi sur place ([#102](https://github.com/aigouassel/terramath/issues/102)), plutôt qu'à un niveau réglé une
fois pour toutes. Le niveau global sert de point de départ à l'index des domaines.

- **Ce qui était réglé reste enregistré, sans servir.** Un niveau choisi pour un domaine (« comme mon niveau
  global », ou un niveau) était une ligne de la table `student_domain_level`. La table, la route qui la
  remplit, la règle `levelOf` et le champ du web (`DomainLevelsField`) sont gardés, pour le jour où il
  reviendrait ; seul l'affichage a disparu. Les routes et la table sont dans
  [Comptes](accounts.md#létudiant--son-niveau-ses-domaines-préférés).

## Le tableau de bord du mode focus

Le mode focus est un tableau de bord au sens « tout ce qu'il me faut pour travailler ce domaine », pas au
sens « des chiffres sur ce que j'ai fait ». Il ne mesure rien : il rassemble ce qui existe déjà, cadré sur
un niveau. Il est donc utile dès la première visite, sans aucun quiz fait.

Le fil d'Ariane y gagne le niveau : Domaines › Probabilités › L3. La page se lit de haut en bas, comme une
séance de travail :

1. **L'en-tête** : à gauche, le niveau dans un cadre (« Niveau ») ; puis le surtitre (« Domaine », ou
   « Domaine préféré ») et le nom du domaine, en grand ; dessous, la présentation du domaine en chapeau
   (`DOMAIN_DESCRIPTIONS`). En face du titre, pour un étudiant connecté, « Ajouter à mes domaines préférés »
   ou « Retirer des préférés ». Sur un téléphone, tout s'empile.
2. **« Le programme »** : les notions du niveau, numérotées dans l'ordre des prérequis
   ([Le programme d'un domaine](notions.md#le-programme-dun-domaine)), chacune liée à sa page. Aucune
   pastille de fiche : les fiches de cours et de méthode se lisent sur la page de la notion.
3. **« Avant de commencer » : ce que ce programme suppose.** Les prérequis qui viennent d'un niveau
   antérieur ou d'un autre domaine, groupés par provenance (le même domaine à un niveau antérieur, puis
   chaque autre domaine), chacun lié à sa page. Le calcul du programme les tient pour connus sans les
   montrer ; en se concentrant sur un seul niveau, le focus cache ses fondations, donc il les nomme. Sur un
   écran large, ce bloc se place à côté du programme, pour qu'on les voie ensemble ; sur un écran étroit, il
   le suit.
4. **« Pour travailler »** : deux entrées, la bibliothèque et la carte ouvertes sur ce domaine à ce niveau,
   puis « Vérifier ce que tu as compris » : un quiz sur ce domaine, à ce niveau seulement. « Composer le
   quiz » ouvre le [quiz sur mesure](quiz.md#le-quiz-sur-mesure) pré-rempli avec ce domaine et ce niveau
   (`/quiz?domaine=…&niveau=…`), que l'étudiant peut encore changer. C'est la seule action principale de la
   page, et son coût est dit sur place : les questions que la banque a déjà sont gratuites, les autres sont
   rédigées par Claude sur la clé de l'étudiant, et le quiz affiche ce qu'il a coûté. Sans clé Anthropic, le
   bloc le dit et mène à l'endroit où l'ajouter, au lieu du bouton. **Un visiteur** lit ce qu'un compte et
   une clé permettent, avec « Se connecter ».
5. **« Exercices » : ceux du niveau.** Le tableau des exercices de la banque pour ce domaine, à ce niveau,
   chacun par son énoncé, la ligne menant à sa page ; dessous, « Tirer un exercice », une action secondaire,
   qui fait rédiger par Claude un nouvel exercice sur une notion du programme
   ([Exercices](exercises.md#depuis-la-page-dun-domaine)). Un visiteur y lit, là aussi, ce qu'un compte
   permet.
6. **« Pour prendre du recul » : voir tout le domaine.** « Voir tout le domaine » ramène au mode normal, et
   chaque autre niveau couvert a son lien (« Passer en M1 »). Un domaine qui ne couvre qu'un niveau le dit.

Chaque bloc est une `Section variant="default"` du design system : son titre est le surtitre du prototype
(« Avant de commencer »), son sous-titre dit ce qu'il contient (« Ce que ce programme suppose. »).

Chaque bloc mène à une action : ouvrir une notion, lancer un quiz, ouvrir un exercice ou en tirer un, ouvrir
la carte. Un bloc qui ne mène à rien n'a pas sa place.

Ce que le programme suppose se calcule à partir du graphe, comme le programme
([Le programme d'un domaine](notions.md#le-programme-dun-domaine)).

## Le mode normal

Son en-tête est celui du mode focus, sans le niveau : le surtitre (« Domaine », ou « Domaine préféré »), le
nom en grand, la présentation en chapeau et, en face d'elle, « Voir ce domaine sur la carte » (et, pour un
domaine préféré, « Retirer des préférés »). Puis le programme à chaque niveau couvert, une colonne par
niveau, de même largeur quel que soit leur nombre ; chacune commence par « Travailler ce niveau », qui
ouvre son focus, puis ses notions numérotées. Comme en mode focus, une notion n'y porte aucune pastille
de fiche.

Pour un étudiant connecté dont le domaine n'est pas préféré, un encart s'y ajoute, sous l'en-tête : « Tu
travailles les probabilités en ce moment ? », qui propose d'ajouter le domaine à ses domaines préférés et
dit ce que ça change (le citron dans l'index, la carte et la bibliothèque ouvertes sur lui). Un visiteur ne
le voit pas.

## Ajouter un domaine à ses préférés

Un domaine s'ajoute à ses domaines préférés, ou s'en retire, **depuis sa page**, dans les deux modes :
l'encart du mode normal ou le lien de l'en-tête du focus l'ajoutent, « Retirer des préférés » le retire. La
vue ne change pas, seuls la marque et le surtitre changent. Paramètres › Profil garde la liste complète.

## D'où vient cette page

Un prototype d'expérience fait avec Figma Make, sans le design system, a fixé l'ordre des blocs, leurs
surtitres et leurs textes. La page se construit avec le design system « Carnet » : le prototype est une
référence d'expérience, pas une maquette.

## L'accueil et l'index des domaines

Il n'y a pas de tableau de bord qui rassemble les domaines préférés : sans mesure, il n'aurait été qu'une
liste de liens vers des pages que l'index montre déjà. **L'accueil de tous, visiteur comme étudiant connecté,
est l'index des domaines** ([#122](https://github.com/aigouassel/terramath/issues/122)).

- **`/`** est l'adresse de l'index, publique : la landing page qui présentait l'app aux visiteurs a disparu.
  Un visiteur y trouve « Se connecter » et « Créer un compte » dans le menu burger de la barre du haut.
- **`/domaines`** redirige vers `/`, en gardant le niveau (`?niveau=`) : les anciens liens mènent toujours
  à l'index.

L'index est une grille des domaines, **lue à un niveau** ([#107](https://github.com/aigouassel/terramath/issues/107)).
Entre le titre et la grille, un segmented control propose « Tous », L1–L2, L3, M1 et M2.

- **Le niveau est gardé dans l'adresse** (`/?niveau=L3`, `?niveau=all` pour « Tous »), comme les
  filtres de la carte ; le changer remplace l'adresse sans ajouter d'entrée à l'historique. Sans paramètre,
  l'index s'ouvre au niveau global de l'étudiant, sinon sur « Tous » (un visiteur, un étudiant sans niveau).
- **À un niveau, un domaine qui ne le couvre pas n'est pas affiché** (sa
  [couverture](notions.md#le-programme-dun-domaine)) : en M1, l'analyse réelle et les séries disparaissent.
  Chaque cellule montre le nombre de notions du domaine **à ce niveau** et son nom, et mène à la page du
  domaine à ce niveau (`/domaines/probability?niveau=L3`), pour tout le monde.
- **Sur « Tous »**, tous les domaines, chacun avec toutes ses notions, et la cellule mène à la page du
  domaine sans niveau.
- **L'ordre est alphabétique pour tous**, et ne change pas : préférer un domaine ne le déplace pas.
- **Un domaine préféré porte le citron du logo**, avec l'infobulle « Domaine préféré », que lit aussi un
  lecteur d'écran. Il ne porte pas de niveau : le niveau se lit dans le segmented control.

Le calcul (le niveau lu dans l'adresse, les cellules) est dans `apps/web/src/notions/domainProgramme.ts`
(`indexLevelFrom`, `indexRows`).
- **Aucun ajout depuis l'index** : c'est le rôle de la page du domaine, qui explique ce que l'ajout change.
- **Un étudiant connecté sans domaine préféré** lit, dans l'en-tête, une phrase qui dit ce qu'est un domaine
  préféré et qu'il s'ajoute depuis la page d'un domaine. Il n'y a pas de bouton.

L'expérience vient d'un [prototype Figma Make](https://pencil-rust-70999616.figma.site/) ; la page se
construit avec « Carnet », et on n'en a gardé ni la phrase de présentation ni le décompte par niveau dans
chaque cellule. Un second prototype, celui d'un tableau de bord d'accueil, a été écarté.

## Ce que ça ne change pas

- **La page d'une notion** : montrer sa place dans le programme (la précédente, la suivante) ne dépend ni
  du compte ni du focus. Ce n'est pas dans cette épopée.
- **La carte et la bibliothèque** restent comme elles sont : leur filtre par niveau part du niveau global,
  leur filtre par domaine des domaines préférés.
- **Le nombre de domaines préférés n'est pas plafonné** : l'étudiant en coche autant qu'il veut.
- **Le libellé dans l'interface** : le titre reste « Domaines préférés » dans les Paramètres.
- **Le nom dans le code** : `favourite_domains`, `favouriteDomains`, `PUT /api/student/domains`.

## Plus tard : les chiffres

Le tableau de bord pourrait porter des mesures (notions rencontrées, réussies, à revoir), calculées à
partir de son activité. Elles devaient venir avec le **parcours par notion**, abandonné
([#22](https://github.com/aigouassel/terramath/issues/22), [Idées](ideas.md#étudier)) : rien ne les
prévoit plus. Elles ne font pas partie de cette épopée, pour trois raisons :

- un tableau de bord fait de mesures est vide tant que l'étudiant n'a rien fait ;
- les seules mesures viennent des quiz, et une banque encore mince pour un domaine et un niveau fait générer
  sur la clé de l'étudiant : une jauge à remplir pousse à dépenser ;
- un état par notion, c'est déjà le parcours par notion.
