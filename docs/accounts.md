# Comptes : connexion, étudiant, clé Anthropic

Ce que porte un compte TerraMath : une identité (Neon Auth), un **étudiant** (son niveau, ses domaines
préférés) et une **clé Anthropic** qu'il fournit lui-même (BYOK). La carte, les domaines, les notions et les
fiches se lisent sans compte ; les quiz en demandent un.

Le code : `apps/api/src/auth.ts`, `apps/api/src/student/`, `apps/api/src/byok/` côté API ;
`apps/web/src/auth/`, `apps/web/src/student/`, `apps/web/src/byok/` côté front ; les règles dans
`packages/domain/src/account/` et, pour l'étudiant, `packages/domain/src/study/`.

## Authentification

[Neon Auth](https://neon.com/docs/auth/overview) (Managed Better Auth), provisionné par branche Neon :

- le front se connecte par **code à usage unique par email** ou par **Google** (`@neon/neon-js`) ;
- il envoie à l'API le JWT de session (`Authorization: Bearer`, valable 15 min) ;
- l'API vérifie la signature avec le JWKS de la branche (`jose`, EdDSA), sans appel réseau par requête ;
- `user_profile.id` = `neon_auth.user.id` : le profil applicatif est créé à la première requête authentifiée.

Le compte de test de la branche `dev` et l'activation de Neon Auth sur une branche sont décrits dans le
[README de l'API](../apps/api/README.md).

### Visiteur ou connecté

Pour l'interface, celui qui utilise l'app est dans l'un de trois états : la session est **en cours de lecture**,
c'est un **visiteur**, ou il est **connecté** (avec l'id et l'adresse de sa session). L'étudiant (niveau, domaines
préférés) est une autre lecture, faite seulement pour un utilisateur connecté. Comment le front le sait :
[README du web](../apps/web/README.md#lutilisateur-connecté).

### Le retour après la connexion

La connexion ramène à la page d'où l'on vient. Une page réservée aux utilisateurs connectés (`/parametres`) envoie un visiteur vers `/connexion?retour=<page demandée>` ; « Se connecter » et « Créer un
compte », dans le menu burger de la barre du haut et en mode découverte, portent de la même façon la page courante. Une fois
connecté, par code ou par Google, on arrive sur cette page ; sans `retour` (depuis l'accueil), sur l'accueil. Seul un chemin de l'app est suivi : une adresse qui mène ailleurs est ignorée, et on
arrive sur l'accueil.

### La session qui expire

Quand l'API refuse la session (`401 authentication_required` ou `invalid_token`), le front la relit :

- si elle est toujours valide, rien ne change : l'action échoue avec son message ;
- si elle a disparu, l'interface repasse en visiteur, les données du compte quittent le cache, et un bandeau
  « Ta session a expiré » propose de se reconnecter, avec retour à la même page.

La page n'est pas quittée d'office. Une page réservée aux utilisateurs connectés, elle, renvoie à la connexion
comme pour tout visiteur. Une séance avec le tuteur est retrouvée après la reconnexion ; un message qui n'était
pas encore envoyé est perdu. Une déconnexion voulue n'affiche pas ce bandeau.

## L'étudiant : son niveau, ses domaines préférés

Chaque utilisateur est aussi un **étudiant** (table `student`, une ligne par profil, créée avec lui), qui porte le
**niveau auquel il s'identifie** : L1–L2, L3, M1 ou M2. C'est une déclaration, pas une mesure tirée des quiz.

- **Où il se déclare** : une **modale d'accueil** le demande, sans obliger à répondre (« Plus tard »). Elle
  s'affiche si et seulement si elle n'a jamais été fermée dans ce navigateur (clé `TerraMath:student-welcome` du
  `localStorage`), et s'ouvre sur le niveau déjà déclaré s'il y en a un. Ensuite, la section **Profil** des Paramètres
  (`/parametres/profil`) permet de le choisir ou de le changer.
- **Il se change, il ne se retire pas.** Tant qu'aucun niveau n'est déclaré, rien n'est personnalisé.
- **Ce qu'il change** : sur `/carte` et dans `/bibliotheque`, le filtre par niveau part de ce niveau, donc les
  notions des autres niveaux sont écartées à l'arrivée ; on l'élargit sur place
  ([Notions](notions.md#la-carte)). Les autres pages ne s'en servent pas encore
  ([#52](https://github.com/aigouassel/terramath/issues/52)).
- **Ses domaines préférés** : l'étudiant peut en cocher autant qu'il veut dans la section **Profil**, aucun par
  défaut. Ils sont stockés avec lui (colonne `favourite_domains`) et sont la valeur de départ du filtre
  « Domaines » de la carte et de la bibliothèque, qu'on élargit sur place. Un domaine préféré porte le
  citron dans l'index des domaines ; il ne change pas la vue de sa page ([Domaines en focus](domain-focus.md)).
- **Le niveau d'un domaine** ne se règle plus dans l'interface : la section **Profil** ne propose que le
  niveau global, et l'app ne lit que celui-là. Le reste est gardé, sans être affiché : la table
  `student_domain_level` (étudiant, domaine, niveau ; pas de ligne veut dire « suit le niveau de
  l'étudiant »), la route qui la remplit, la règle `levelOf` (`packages/domain/src/study/entities/student.ts`)
  et le champ `DomainLevelsField` du web. Le détail : [Domaines en focus](domain-focus.md#le-niveau-dun-domaine).
- **API** : `GET /api/student` renvoie `{ level, favouriteDomains, domainLevels }` (`null` sans niveau, liste
  vide sans domaine, objet vide sans niveau choisi pour un domaine) ; les trois `PUT` renvoient la même chose.
  `PUT /api/student/level` avec `{ level }` déclare ou change le niveau (`400 invalid_level` sinon) ;
  `PUT /api/student/domains` avec `{ domains }` remplace les domaines préférés, une liste vide les retire
  (`400 invalid_domains` sinon) ; `PUT /api/student/domains/:domain/level` avec `{ level }` choisit le niveau
  d'un domaine, `null` le remettant sur celui de l'étudiant (`404 domain_not_found` pour un domaine inconnu,
  `400 invalid_level` sinon).

## Les paramètres

`/parametres` a une adresse par section, et mène au Profil :

| Adresse | Ce qu'on y règle |
| --- | --- |
| `/parametres/profil` | le niveau auquel on s'identifie, les domaines préférés |
| `/parametres/carte` | comment la carte des notions s'ouvre : voilé ou masqué, portée d'un focus (gardé dans le navigateur, voir [Notions](notions.md#la-carte)) |
| `/parametres/compte` | l'adresse de connexion, l'accès aux réglages d'affichage, la clé Anthropic |
| `/parametres/consommation` | ce que les appels à Claude ont coûté (voir [Quiz](quiz.md#consommation)) |

## Clé API Anthropic (BYOK)

Chaque utilisateur fournit sa propre clé API Anthropic, dans la section **Compte** des Paramètres
(`/parametres/compte`). Les appels à Claude sont facturés sur son compte Anthropic.

- **Vérifiée avant d'être enregistrée** : l'API appelle `GET /v1/models` avec la clé (aucun token consommé). Une
  clé refusée (401/403) ou invérifiable (réseau, 429, 5xx) n'est jamais stockée.
- **Chiffrée** en AES-256-GCM (`apps/api/src/byok/keyring.ts`), avec l'id de l'utilisateur comme donnée
  authentifiée : une clé chiffrée recopiée sur la ligne d'un autre utilisateur ne se déchiffre pas.
- **Jamais renvoyée**, même à son propriétaire : l'API n'expose que `sk-ant-…abcd` et la date de vérification.
- **Clé maîtresse** : `BYOK_MASTER_KEYS` dans `apps/api/.env`, au format `version:base64`, séparées par des
  virgules ; la version la plus haute chiffre, les autres restent lisibles.

```zsh
echo "BYOK_MASTER_KEYS=1:$(openssl rand -base64 32)" >> apps/api/.env
```

> Perdre la clé maîtresse rend les clés enregistrées illisibles (les utilisateurs devront les ressaisir).
> Rotation : ajouter `,2:<nouvelle clé>` ; les nouvelles clés sont chiffrées en v2, les anciennes restent lisibles
> en v1.
