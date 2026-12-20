import { AnimatedLogo, CardGrid, CardGridItem, Divider, LinkButton, Page, PageTitle, Proof, Prose, Section, Statement, TableOfContents, Tag } from "@terramath/ui";
import { useCurrentUser } from "../../auth/useCurrentUser.ts";
import { Md } from "../../math/Md.tsx";
import styles from "./Lemon.module.css";
import {
  BERRY_HANNAY,
  EUCLID_I_1,
  GAUSS_BONNET_WIKIPEDIA,
  GULDIN_WIKIPEDIA,
  LEMON_WIKIPEDIA,
  LemonReferences,
  POINCARE_HOPF_WIKIPEDIA,
  VESICA_WIKIPEDIA,
} from "./blocks.tsx";

/**
 * /citron, open to everyone: the lemon as a remarkable mathematical object. Statements in
 * textbook frames with folded proofs, named theorems, light humour in the titles only, the
 * third person throughout. A floating table of contents follows the reading.
 */
/* The sections, in order, then the further reading: their anchors (#volume…) and titles,
   shared by the page and its table of contents. */
const SECTIONS = {
  definition: { id: "definition", title: "Un fruit défini au compas" },
  family: { id: "famille", title: "De la bille à l’aiguille" },
  vesica: { id: "vesica-piscis", title: "Les bâtisseurs l’avaient vu venir" },
  volume: { id: "volume", title: "Un arc sinus dans le jus" },
  curvature: { id: "courbure", title: "Où se cache la courbure" },
  umbilics: { id: "ombilics", title: "Un citron sans citron" },
  topology: { id: "topologie", title: "Un trou qui change tout" },
} as const;

const REFERENCES = { id: "pour-aller-plus-loin", title: "Pour aller plus loin" } as const;

const TOC = [...Object.values(SECTIONS), REFERENCES].map(({ id, title }) => ({ id, label: title }));

/** The family of lemons, from the sphere to the spindle (the "De la bille à l’aiguille" cards). */
const FAMILY = [
  {
    tag: "a = 0",
    title: "La bille",
    text: "L’arc est un demi-cercle, les pointes s’effacent : c’est la sphère.",
  },
  {
    tag: "a = r/2",
    title: "Le vitrail",
    text: String.raw`Le profil devient la vesica piscis (voir plus bas).`,
  },
  {
    tag: "a → r",
    title: "L’aiguille",
    text: String.raw`Le rapport largeur / longueur $\sqrt{(r-a)/(r+a)}$ tend vers $0$ : à longueur fixée, le citron devient un segment.`,
  },
];

/** The lemon as a mathematical object. Kept in the code but no longer routed: "/citron" leads home. */
export function LemonPage() {
  const visitor = useCurrentUser().current.kind === "visitor";
  return (
    <Page className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroText}>
          <PageTitle
            meta={
              <span className={styles.tags}>
                <Tag tone="geometry">géométrie</Tag>
                <Tag tone="analysis">analyse</Tag>
                <Tag>topologie</Tag>
              </span>
            }
          >
            Le citron, un objet mathématique remarquable
          </PageTitle>
          <Prose>
            <p>
              Une surface qui se construit au compas, dont le volume, la courbure et la topologie se
              calculent exactement, et que l’on retrouve d’Euclide aux cathédrales gothiques jusqu’à la
              physique contemporaine. Six énoncés, preuves comprises.
            </p>
          </Prose>
        </div>
        <div className={styles.heroLogo}>
          <AnimatedLogo size={180} />
        </div>
      </div>

      <TableOfContents items={TOC} />

      <Section variant="study" {...SECTIONS.definition}>
        <Statement>
          <Md>{String.raw`**Définition.** Le *citron* est la surface de révolution engendrée par un arc de cercle, strictement plus petit qu’un demi-cercle, tournant autour de sa corde.`}</Md>
        </Statement>
        <Md>{String.raw`En faisant tourner un cercle entier autour d’un axe qui le traverse, on obtient un **tore à fuseau**, dont le tube se recoupe sur l’axe. Le citron en est la partie intérieure ; la partie extérieure s’appelle la **pomme**.`}</Md>
      </Section>

      <Section variant="study" {...SECTIONS.family}>
        <Md>{String.raw`Soit un cercle de rayon $r$ dont le centre est à distance $a$ de l’axe, avec $0 \le a < r$. Les deux pointes sont à distance $\ell = \sqrt{r^2 - a^2}$ du centre du citron, et la section à l’abscisse $x$ est un disque de rayon

$$\rho(x) = \sqrt{r^2 - x^2} - a, \qquad |x| \le \ell.$$

Un seul paramètre, le rapport $a/r$, décide de l’allure :`}</Md>
        <CardGrid>
          {FAMILY.map(({ tag, title, text }) => (
            <CardGridItem key={title} title={title} tags={<Tag tone="geometry">{tag}</Tag>}>
              <Md>{text}</Md>
            </CardGridItem>
          ))}
        </CardGrid>
        <Statement>
          <Md>{String.raw`**Proposition.** Les pointes du citron forment un angle de $2\arccos(a/r)$.`}</Md>
        </Statement>
        <Proof title="Preuve" label="Preuve de l’angle des pointes">
          <Md>{String.raw`Soit $C$ le centre du cercle, $H$ son projeté sur l’axe et $T$ une pointe : le triangle $CHT$ est rectangle en $H$, avec $CH = a$, $HT = \ell$ et $CT = r$. La tangente au cercle en $T$ est perpendiculaire au rayon $CT$ ; l’angle $\theta$ qu’elle fait avec l’axe est donc le complémentaire de $\widehat{HTC}$, d’où $\cos\theta = \sin\widehat{HTC} = a/r$. Par symétrie, l’angle de la pointe vaut $2\theta$. $\square$`}</Md>
        </Proof>
      </Section>

      <Section variant="study" {...SECTIONS.vesica}>
        <Md>{String.raw`Deux cercles de même rayon, chacun passant par le centre de l’autre : c’est la **première figure des Éléments d’Euclide**, qui s’en sert pour construire un triangle équilatéral (livre I, proposition 1). Leur partie commune, la **vesica piscis**, est devenue la mandorle des vitraux et des tympans. L’arc brisé équilatéral des cathédrales gothiques en est la moitié supérieure.`}</Md>
        <Statement>
          <Md>{String.raw`**Proposition.** Pour $a = r/2$, le profil du citron est une vesica piscis : sa longueur vaut $\sqrt{3}$ fois sa largeur, et ses pointes forment un angle de $120^\circ$.`}</Md>
        </Statement>
        <Proof title="Preuve" label="Preuve de la vesica piscis">
          <Md>{String.raw`Les deux arcs du profil appartiennent à des cercles de rayon $r$ dont les centres $O_1$ et $O_2$, symétriques par rapport à l’axe, sont distants de $2a = r$ : chaque cercle passe par le centre de l’autre. Une pointe $T$ est à distance $r$ de $O_1$ et de $O_2$, donc le triangle $O_1 O_2 T$ est équilatéral, de hauteur $\ell = \frac{\sqrt{3}}{2}\,r$. La longueur vaut $2\ell = \sqrt{3}\,r$, la largeur $2(r - a) = r$. Enfin $2\arccos(1/2) = 120^\circ$. $\square$`}</Md>
        </Proof>
      </Section>

      <Section variant="study" {...SECTIONS.volume}>
        <Statement>
          <Md>{String.raw`**Proposition.** Le volume du citron vaut $$V = \frac{2\pi}{3}\,\ell\,(2r^2 + a^2) - 2\pi a r^2 \arcsin\frac{\ell}{r}.$$`}</Md>
        </Statement>
        <Proof title="Preuve" label="Preuve du volume">
          <Md>{String.raw`On somme les disques de rayon $\rho(x)$ :

$$V = \int_{-\ell}^{\ell} \pi\,\rho(x)^2\,dx, \qquad \rho^2 = r^2 + a^2 - x^2 - 2a\sqrt{r^2 - x^2}.$$

Tout s’intègre à vue, sauf la racine, qui fait apparaître l’arc sinus :

$$\int_{-\ell}^{\ell} \sqrt{r^2 - x^2}\,dx = a\ell + r^2 \arcsin\frac{\ell}{r}.$$

On regroupe avec $\ell^2 = r^2 - a^2$. Vérification : pour $a = 0$, on a $\ell = r$ et l’on retrouve $\frac{4}{3}\pi r^3$, le volume de la boule. $\square$`}</Md>
        </Proof>
        <Md>{String.raw`Le **théorème de Guldin** offre une autre voie : le volume est l’aire du segment circulaire qui engendre le citron, multipliée par la distance que parcourt son centre de gravité. Le calcul est laissé au lecteur.`}</Md>
      </Section>

      <Section variant="study" {...SECTIONS.curvature}>
        <Md>{String.raw`D’après le **théorème de Gauss-Bonnet**, toute surface fermée lisse qui a la topologie d’une sphère a une courbure totale de $4\pi$. Le citron n’est pas lisse en ses pointes, et sa partie lisse en porte moins.`}</Md>
        <Statement>
          <Md>{String.raw`**Proposition.** Sur la partie lisse du citron (privé de ses pointes), $$\iint K\,dA = 4\pi\,\frac{\ell}{r}.$$`}</Md>
        </Statement>
        <Proof title="Preuve" label="Preuve de la courbure totale">
          <Md>{String.raw`Pour une surface de révolution dont le profil $\rho(s)$ est paramétré par l’abscisse curviligne, $K = -\rho''/\rho$ et $dA = 2\pi\rho\,ds$, d’où $\iint K\,dA = 2\pi\big[\rho'(s_0) - \rho'(s_1)\big]$. Aux pointes, $\rho' = \pm\sin\theta$ avec $\cos\theta = a/r$ (voir l’angle des pointes), soit $\rho' = \pm \ell/r$. $\square$`}</Md>
        </Proof>
        <Md>{String.raw`Le reste, $4\pi\,(1 - \ell/r)$, est concentré dans les deux pointes, cônes de défaut angulaire $2\pi\,(1 - \ell/r)$ chacun : le total vaut bien $4\pi$.`}</Md>
      </Section>

      <Section variant="study" {...SECTIONS.umbilics}>
        <Md>{String.raw`Un **ombilic** est un point où une surface se courbe autant dans toutes les directions. Autour d’un ombilic générique, les lignes de courbure ne s’organisent que de trois façons, que Michael Berry et John Hannay ont baptisées en 1977 le **citron**, l’**étoile** et le **monstar**. Le citron et le monstar ont l’indice $+\tfrac{1}{2}$, l’étoile l’indice $-\tfrac{1}{2}$.

Le citron lui-même n’en a pourtant aucun.`}</Md>
        <Statement>
          <Md>{String.raw`**Proposition.** Pour $a > 0$, la partie lisse du citron n’a aucun ombilic.`}</Md>
        </Statement>
        <Proof title="Preuve" label="Preuve de l’absence d’ombilic">
          <Md>{String.raw`Les lignes de courbure d’une surface de révolution sont les méridiens et les parallèles. Le long d’un méridien, arc d’un cercle de rayon $r$, la courbure normale vaut $1/r$. Le long d’un parallèle, cercle de rayon $\rho$, elle vaut $(\rho + a)/(r\rho)$, la projection de sa courbure $1/\rho$ sur la normale. Ces deux courbures principales ne sont égales que si $a = 0$. $\square$`}</Md>
        </Proof>
        <Md>{String.raw`Sur une surface lisse de genre $0$, le **théorème de Poincaré-Hopf** impose que les indices des lignes de courbure totalisent $\chi = 2$. Le citron n’étant pas lisse en ses pointes, le théorème ne s’applique pas tel quel, mais le bilan s’y retrouve : autour de chaque pointe, les parallèles forment des cercles concentriques, d’indice $+1$. Comme la courbure, l’indice se concentre dans les pointes.`}</Md>
      </Section>

      <Section variant="study" {...SECTIONS.topology}>
        <Md>{String.raw`Pour un topologue, une tasse et un donut sont équivalents : l’un se déforme en l’autre sans déchirure. Seul compte le nombre de trous, le **genre**. Le citron n’en a aucun, comme la sphère : genre $0$. Percé de part en part, le citron plein devient un tore plein, dont le bord est de genre $1$. Le tore à fuseau dont il est issu n’est pas, lui, un tore topologique : son tube se recoupe sur l’axe.

Le logo de TerraMath raconte ce passage : animé, il se construit au compas, se perce, puis se remplit de vingt rectangles de Riemann, chacun de demi-hauteur $\sqrt{r^2 - x^2} - a$ : l’intégrande du volume calculé plus haut.`}</Md>
      </Section>

      <LemonReferences
        {...REFERENCES}
        references={[
          EUCLID_I_1,
          VESICA_WIKIPEDIA,
          GULDIN_WIKIPEDIA,
          GAUSS_BONNET_WIKIPEDIA,
          POINCARE_HOPF_WIKIPEDIA,
          BERRY_HANNAY,
          LEMON_WIKIPEDIA,
        ]}
      />

      {/* The invitation to try a quiz is for visitors: a signed-in reader has their registry.
          Hidden while the session loads, so it never flashes for them. */}
      {visitor && (
        <>
          <Divider />
          <div className={styles.cta}>
            <Prose>
              <p>Place aux questions.</p>
            </Prose>
            <LinkButton variant="primary" href="/decouverte">
              Essayer un quiz
            </LinkButton>
          </div>
        </>
      )}
    </Page>
  );
}
