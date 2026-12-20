# Le citron, objet mathématique

*Ce qui se cache derrière le logo de TerraMath, le citron troué.*

## 1. Une définition précise

En géométrie, le **citron** est la surface engendrée par la rotation d'un arc de cercle plus petit qu'un demi-cercle autour de sa corde.

C'est exactement la **partie intérieure d'un tore à fuseau**, ce tore dont le tube est si gros qu'il se recoupe lui-même sur l'axe de révolution. La partie extérieure de ce même tore s'appelle, en écho, la **pomme**.

## 2. Une famille qui va de la sphère au segment

On fait tourner un cercle de rayon $r$ dont le centre est à distance $a$ de l'axe, avec $0 \le a < r$. On note

$$\ell = \sqrt{r^2 - a^2}$$

la demi-longueur du citron, c'est-à-dire la distance du centre à chaque pointe.

- $a = 0$ : le citron est une **sphère** (cas limite : l'arc est alors un demi-cercle).
- $a \to r$ : il s'**effile**. Son rapport largeur / longueur, $\sqrt{(r-a)/(r+a)}$, tend vers $0$ : à longueur fixée, il tend vers un **segment**.
- Entre les deux, les pointes forment un angle de $2\arccos(a/r)$.

## 3. Un volume qui mêle algèbre et trigonométrie

$$V = \frac{2\pi}{3}\,\ell\,(2r^2 + a^2) \;-\; 2\pi\, a\, r^2 \arcsin\!\left(\frac{\ell}{r}\right)$$

Vérification : pour $a = 0$, on a $\ell = r$ et on retrouve $V = \frac{4}{3}\pi r^3$.

## 4. Une courbure totale en une ligne (Gauss-Bonnet)

Le citron est convexe et lisse partout, sauf en ses deux pointes, qui sont des points coniques où une partie de la courbure se concentre.

- Pour une sphère, la courbure de Gauss intégrée vaut $4\pi$.
- Pour le citron, privé de ses pointes :

$$\iint K \, dA = 4\pi\,\frac{\ell}{r}$$

Le reste, $4\pi\,(1 - \ell/r)$, est logé dans les deux pointes.

## 5. La vesica piscis comme cas particulier

Quand $a = r/2$, chaque arc du profil passe par le centre de l'autre. Le profil est alors la **vesica piscis**, la mandorle des bâtisseurs :

- rapport longueur / largeur exactement égal à $\sqrt{3}$ ;
- pointes à $120^\circ$.

## 6. Un nom de la recherche : citron, étoile, monstar

Près d'un **point ombilic** d'une surface, là où les deux courbures principales sont égales, les lignes de courbure s'organisent génériquement de trois façons seulement. Michael Berry et John Hannay les ont baptisées le **citron** (*lemon*), l'**étoile** (*star*) et le **monstar**.

Le citron et le monstar ont tous deux l'indice $+\tfrac{1}{2}$, l'étoile l'indice $-\tfrac{1}{2}$. Ce qui sépare le citron du monstar, c'est le nombre de lignes de courbure droites qui aboutissent à l'ombilic : une seule pour le citron, trois pour le monstar comme pour l'étoile. D'où le nom : le monstar a l'indice du citron et l'allure de l'étoile (*lemon-star*).

Source : M. V. Berry et J. H. Hannay, *Umbilic points on Gaussian random surfaces*, J. Phys. A 10 (1977). Les mêmes noms servent en optique pour les singularités de polarisation.

## 7. Pourquoi un citron troué

- Un citron est topologiquement une **sphère** : genre 0.
- Percé de part en part, le citron **plein** devient un tore plein, dont le bord est un **tore** : genre 1. (Retirer un simple disque à la surface ne suffirait pas : on obtiendrait un disque.)

Le logo raconte en une image le passage d'une topologie à l'autre. Ironie du §1 : le citron est la partie intérieure d'un tore à fuseau, le tore était donc là dès le départ. Mais ce tore à fuseau n'est pas un tore topologique, son tube se recoupe sur l'axe : il faut un vrai trou pour atteindre le genre 1.

Le logo animé (`AnimatedLogo` du design system), en 2D, rejoue la construction du §2 :

- au compas, deux cercles de même rayon $r$, dont les centres sont à distance $a$ de l'axe, de part et d'autre : leurs deux arcs dessinent le profil du citron (ici $a/r \approx 0{,}31$, des pointes à environ $144^\circ$) ;
- puis le trou ;
- puis vingt rectangles de Riemann remplissent l'anneau. Chacun a pour demi-hauteur $\sqrt{r^2 - x^2} - a$ : c'est exactement le rayon de la section du citron à l'abscisse $x$.

Le logo dessine donc, rectangle après rectangle, l'intégrale qui donne le volume du §3 :

$$V = \int_{-\ell}^{\ell} \pi\,\Big(\sqrt{r^2 - x^2} - a\Big)^2\,dx$$

## La page du citron

La page n'est plus proposée ([#123](https://github.com/aigouassel/terramath/issues/123)) : aucune route ne la
sert, et l'adresse `/citron` redirige vers l'accueil. Son code reste dans le dépôt, prêt à être rebranché.

Elle présente le citron comme objet mathématique remarquable : définition, angle des pointes, vesica piscis,
volume, courbure totale (Gauss-Bonnet), ombilics et topologie. Chaque énoncé est encadré, sa preuve repliée.

- **Code** : `apps/web/src/pages/lemon/`. Sections, énoncés et preuves sont des composants du design system
  (`Section`, `Statement`, `Proof`, `CardGrid`), avec un sommaire flottant (`TableOfContents`).
- Cette note reste la référence, indépendante de la page.
