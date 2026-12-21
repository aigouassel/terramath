# Feuille de route

L'avancement est désormais suivi dans le projet GitHub [TerraMath](https://github.com/users/aigouassel/projects/5) ; ce fichier en garde la vue d'ensemble.

- [x] Squelette : accueil (hero « Nouveau quiz », registre), bascule de thème ([#1](https://github.com/aigouassel/terramath/issues/1))
- [x] Persistance : Neon + Drizzle, utilisateurs, registre servi depuis la base ([#2](https://github.com/aigouassel/terramath/issues/2))
- [x] Authentification : Neon Auth (code email + Google), landing page, JWT vérifié par l'API ([#3](https://github.com/aigouassel/terramath/issues/3))
- [x] BYOK : l'utilisateur fournit sa clé API Anthropic, vérifiée puis stockée chiffrée côté API ([#4](https://github.com/aigouassel/terramath/issues/4))
- [x] Génération d'un quiz par Claude : tâche de fond, vérification à l'aveugle, références via web search ([#5](https://github.com/aigouassel/terramath/issues/5))
- [x] Coût de chaque quiz : tokens et coût figé, affichés dans le registre et sur la page du quiz ([#6](https://github.com/aigouassel/terramath/issues/6))
- [x] Page d'un quiz : énoncés en LaTeX (KaTeX), réponse avec aperçu, solution révélée après réponse ([#7](https://github.com/aigouassel/terramath/issues/7))
- [x] Correction par Claude : verdict court et correction détaillée, adaptés à la réponse ([#8](https://github.com/aigouassel/terramath/issues/8))
- [x] Consommation : total depuis la création du compte, histogramme par jour, semaine ou mois ([#9](https://github.com/aigouassel/terramath/issues/9))
- [x] Banque de questions partagée : un quiz reprend les questions jamais vues, Claude ne génère que le reste ([#10](https://github.com/aigouassel/terramath/issues/10))
- [x] Mode découverte : sans compte, un quiz tiré de la banque, avec ses solutions ([#11](https://github.com/aigouassel/terramath/issues/11))
- [x] Le citron mathématique : `/citron`, le citron comme objet mathématique, énoncés et preuves ([#12](https://github.com/aigouassel/terramath/issues/12))
- [x] Affichage : thème, contraste, animations, taille du texte, couleurs pour daltoniens, gardés sur l'appareil ([#13](https://github.com/aigouassel/terramath/issues/13))
- [ ] Citron interactif : un curseur sur $a/r$ qui redessine le profil, de la sphère au fuseau ([#14](https://github.com/aigouassel/terramath/issues/14))
- ~~Approfondissements : fil de questions de suivi sous chaque correction~~ : abandonné, remplacé par le [tuteur](tutoring.md#les-approfondissements) ([#15](https://github.com/aigouassel/terramath/issues/15))
- [x] Notions : 347 notions reliées en graphe (prérequis, « à explorer »), questions de la banque rattachées ([notions](notions.md)) ([#16](https://github.com/aigouassel/terramath/issues/16))
- [x] Carte des notions : `/carte`, publique, zoom sémantique (domaines puis notions), filtres par niveau et domaine, vue liste ([#17](https://github.com/aigouassel/terramath/issues/17))
- [x] Fiches en banque : contenu structuré, pages `/fiches/:id`, 94 fiches écrites à la main (cours et méthode de 45 notions, trois par domaine, avec deux questions chacune) ([#18](https://github.com/aigouassel/terramath/issues/18))
- [x] Fiches des fondations de L1-L2 : cours et méthode de 50 notions de plus, les plus reliées du graphe, chaque lot relu ([#57](https://github.com/aigouassel/terramath/issues/57))
- [x] Fiches de M1 : cours et méthode des 60 notions de M1 sans fiche, chacune relue ; 316 fiches en banque, 158 notions sur 347 ([#63](https://github.com/aigouassel/terramath/issues/63))
- [x] Atelier de fiches : deux tâches Claude planifiées rédigent et vérifient les fiches des 189 notions qui n'en ont pas, domaine par domaine ([atelier](sheet-workshop.md)) ([#100](https://github.com/aigouassel/terramath/issues/100))
- [x] Atelier d'avancement : deux tâches Claude planifiées rendent dans leur session l'avancement des fiches de cours et celui des exercices, par niveau et par domaine ([atelier](progress-workshop.md)) ([#115](https://github.com/aigouassel/terramath/issues/115))
- ~~Plusieurs tentatives par question : nouvelle réponse sans écraser la précédente, carrousel des tentatives~~ : abandonné, on ne répond plus dans un quiz ([#28](https://github.com/aigouassel/terramath/issues/28))
- [ ] Revoir la carte des notions : rendu, clic sur une notion, relecture du graphe, fiches au dernier palier de zoom ([#30](https://github.com/aigouassel/terramath/issues/30))
- [ ] Lexique : sur une fiche, « Activer le lexique » permet de survoler un terme pour revoir sa définition ([#31](https://github.com/aigouassel/terramath/issues/31))
- [x] Bibliothèque : une ligne par notion, cochée pour chaque type de fiche, sans filtre par type ([#33](https://github.com/aigouassel/terramath/issues/33))
- [x] Accueil visiteur : pitch « étudier les maths » (explorer, étudier, s'entraîner) ; le registre devient « Les quiz » sur `/quiz` ([#38](https://github.com/aigouassel/terramath/issues/38))
- [x] Page des quiz : regroupés par jour, chaque quiz avec un titre faker ([#39](https://github.com/aigouassel/terramath/issues/39))
- [x] Carte « Terra incognita » : domaines en grille, trois niveaux de vue (Continent, Région, Lieu), fiche d'une notion au survol, brume sur les notions voilées ([#34](https://github.com/aigouassel/terramath/issues/34))
- [x] Niveau de l'utilisateur : déclaré dans une modale d'accueil ou les paramètres, stocké par étudiant, la carte voile les notions des autres niveaux ([#25](https://github.com/aigouassel/terramath/issues/25))
- [x] Filtres de la carte : panneau sur la carte, plusieurs niveaux et domaines, voiler ou masquer, focus sur une notion ; la vue liste et la barre d'outils retirées ([#51](https://github.com/aigouassel/terramath/issues/51))
- [x] Bibliothèque : les filtres partent du niveau et des domaines préférés des paramètres, « Revenir à mes filtres » les remet ([#37](https://github.com/aigouassel/terramath/issues/37))
- [x] Paramètres en sections (Profil, Compte, Consommation), menu du compte allégé, la carte dans la barre ([#53](https://github.com/aigouassel/terramath/issues/53))
- [x] Une seule page par notion : la fiche de cours sur `/notions/:slug`, la méthode en onglet, le graphe en panneau ; plus de `/fiches/:id` ([#55](https://github.com/aigouassel/terramath/issues/55))
- [x] Filtres de la carte réglés par défaut : domaines préférés de l'étudiant (Paramètres › Profil), voilé ou masqué et portée du focus (Paramètres › Carte, dans le navigateur) ([#56](https://github.com/aigouassel/terramath/issues/56))
- [x] Pages des domaines : l'index en trois colonnes sans en-tête ; un domaine avec ses trois programmes côte à côte et un bouton vers la carte ([#54](https://github.com/aigouassel/terramath/issues/54))
- [ ] Page « L'approche » : publique, présente les notions, les règles de leurs relations et les fiches de cours et de méthode ([#64](https://github.com/aigouassel/terramath/issues/64))
- [x] Domaines en focus : la page d'un domaine préféré s'ouvre sur un seul niveau, en tableau de bord ; un niveau par domaine ; l'index des domaines devient l'accueil de l'étudiant connecté ([conception](domain-focus.md)) ([#67](https://github.com/aigouassel/terramath/issues/67))
- [x] Exercices : une question de la banque devient un exercice public avec son corrigé, listé sur sa notion et sur une page Exercices qui accueille aussi les quiz ; tirer un exercice ; fin de la règle « jamais deux fois » ([conception](exercises.md)) ([#79](https://github.com/aigouassel/terramath/issues/79))
- [x] Quiz sur mesure : l'étudiant choisit ses domaines et ses niveaux, à partir de son profil ; le mode découverte proposé en retrait ([quiz](quiz.md#le-quiz-sur-mesure)) ([#66](https://github.com/aigouassel/terramath/issues/66))
- [x] Tuteur conversationnel : sur la page d'un exercice, une séance avec Claude qui guide par des questions et des indices ; le quiz n'affiche plus que l'énoncé et le corrigé ([conception](tutoring.md)) ([#23](https://github.com/aigouassel/terramath/issues/23))
- [x] Un domaine lu à un niveau : l'index des domaines filtré par niveau, la page d'un domaine limitée aux niveaux qu'il couvre et en focus sur le niveau demandé, pour tous ; plus de niveau par domaine dans le profil ; le quiz sur mesure part du niveau seul ([conception](domain-focus.md)) ([#102](https://github.com/aigouassel/terramath/issues/102))
- [x] Niveau M2 : le niveau dans le code, 71 notions sur quatorze domaines dont trois nouveaux (géométrie algébrique, EDP, calcul stochastique) ; leurs fiches et leurs questions par les ateliers ([suivi](m2.md)) ([#98](https://github.com/aigouassel/terramath/issues/98))
- [x] L'index des domaines devient l'accueil de tous, sur `/` ; la landing page disparaît ([conception](domain-focus.md#laccueil-et-lindex-des-domaines)) ([#122](https://github.com/aigouassel/terramath/issues/122))
- [x] Recherche globale : depuis l'en-tête (⌘K / Ctrl K) et sur `/recherche`, les notions par leur titre et les fiches par leur texte, en plein texte Postgres ([recherche](search.md)) ([#126](https://github.com/aigouassel/terramath/issues/126))
- [x] La page du citron n'est plus proposée : l'adresse `/citron` n'existe plus, son code reste ([#123](https://github.com/aigouassel/terramath/issues/123))
- [ ] Page d'une notion : sa place dans le programme de son domaine, avec la notion précédente et la suivante, pour tous (pas d'issue pour l'instant)

## Épopées à investiguer

Les idées mises de côté dans [ideas.md](ideas.md), chacune suivie comme une épopée :

- Répétition espacée ([#21](https://github.com/aigouassel/terramath/issues/21))

La mise en place du domaine (DDD) et de `@terramath/claude` est suivie dans [#20](https://github.com/aigouassel/terramath/issues/20) ([architecture](architecture.md)), les entités et repositories en classes dans [#27](https://github.com/aigouassel/terramath/issues/27).
