import { exo7, wp } from "../references.ts";
import type { NotionQuestion } from "./define.ts";

const r = String.raw;

export const RINGS_AND_FIELDS_QUESTIONS: NotionQuestion[] = [
  // ── polynomials ──
  {
    notions: ["polynomials"],
    level: "L1-L2",
    domain: "rings-and-fields",
    statement: r`Quel est le reste de la division euclidienne de $X^{100}$ par $X^2 - 3X + 2$ ?`,
    solution: r`$(2^{100} - 1)X + 2 - 2^{100}$`,
    explanation: r`Le reste est de degré au plus $1$ : $R = aX + b$. Comme $X^2 - 3X + 2 = (X - 1)(X - 2)$, l'évaluation de $X^{100} = (X - 1)(X - 2)Q + R$ en $1$ et en $2$ donne $a + b = 1$ et $2a + b = 2^{100}$, d'où $a = 2^{100} - 1$ et $b = 2 - 2^{100}$.`,
    references: [
      exo7("polynomes", "Polynômes (cours Exo7)", "Cours de L1 : division euclidienne, racines et factorisation des polynômes."),
      wp("Division d'un polynôme", "topic", "La division euclidienne des polynômes : existence et unicité du quotient et du reste."),
    ],
  },
  {
    notions: ["polynomials"],
    level: "L1-L2",
    domain: "rings-and-fields",
    statement: r`Pour quelles valeurs du réel $a$ le polynôme $X^3 - 3X + a$ a-t-il une racine multiple ?`,
    solution: r`$a = 2$ ou $a = -2$.`,
    explanation: r`Une racine multiple $x$ de $P = X^3 - 3X + a$ annule aussi $P' = 3X^2 - 3$, donc $x = \pm 1$. Or $P(1) = a - 2$ et $P(-1) = a + 2$ : il faut $a = 2$ (racine double $1$, $P = (X - 1)^2(X + 2)$) ou $a = -2$ (racine double $-1$, $P = (X + 1)^2(X - 2)$).`,
    references: [
      exo7("polynomes", "Polynômes (cours Exo7)", "Racines multiples et caractérisation par les dérivées successives."),
      wp("Racine multiple", "question", "Une racine est multiple si et seulement si elle annule le polynôme et sa dérivée."),
    ],
  },

  // ── finite-fields ──
  {
    notions: ["finite-fields"],
    level: "L3",
    domain: "rings-and-fields",
    statement: r`Combien le corps $\mathbb{F}_{64}$ a-t-il de sous-corps (lui-même compris) ?`,
    solution: r`$4$`,
    explanation: r`$64 = 2^6$, et les sous-corps de $\mathbb{F}_{2^6}$ sont exactement les $\mathbb{F}_{2^d}$ pour $d$ divisant $6$, un par diviseur : $\mathbb{F}_2$, $\mathbb{F}_4$, $\mathbb{F}_8$ et $\mathbb{F}_{64}$.`,
    references: [
      wp("Corps fini", "topic", "Structure des corps finis : cardinal, existence et unicité, sous-corps et automorphismes de Frobenius."),
    ],
  },
  {
    notions: ["finite-fields"],
    level: "L3",
    domain: "rings-and-fields",
    statement: r`Combien le groupe multiplicatif $\mathbb{F}_{49}^\times$ a-t-il de générateurs ?`,
    solution: r`$16$`,
    explanation: r`$\mathbb{F}_{49}^\times$ est cyclique d'ordre $48$ ; un groupe cyclique d'ordre $n$ a $\varphi(n)$ générateurs. Ici $\varphi(48) = \varphi(16)\,\varphi(3) = 8 \times 2 = 16$.`,
    references: [
      wp("Corps fini", "topic", "Le groupe multiplicatif d'un corps fini est cyclique."),
      wp("Indicatrice d'Euler", "question", "$\\varphi(n)$ compte les générateurs d'un groupe cyclique d'ordre $n$ ; elle est multiplicative."),
    ],
  },

  // ── galois-correspondence ──
  {
    notions: ["galois-correspondence"],
    level: "M1",
    domain: "rings-and-fields",
    statement: r`Combien l'extension $\mathbb{Q}(\sqrt{2}, \sqrt{3}, \sqrt{5})/\mathbb{Q}$ a-t-elle de corps intermédiaires, $\mathbb{Q}$ et l'extension elle-même compris ?`,
    solution: r`$16$`,
    explanation: r`L'extension est galoisienne de degré $8$, de groupe $(\mathbb{Z}/2\mathbb{Z})^3$. Par la correspondance de Galois, on compte ses sous-groupes, c'est-à-dire les sous-espaces de $\mathbb{F}_2^3$ : $1$ de dimension $0$, $7$ de dimension $1$, $7$ de dimension $2$ et $1$ de dimension $3$, soit $16$.`,
    references: [
      wp("Théorème fondamental de la théorie de Galois", "topic", "La bijection entre corps intermédiaires d'une extension galoisienne finie et sous-groupes de son groupe de Galois."),
    ],
  },
  {
    notions: ["galois-correspondence"],
    level: "M1",
    domain: "rings-and-fields",
    statement: r`Combien le corps $\mathbb{Q}(e^{2i\pi/13})$ a-t-il de sous-corps, $\mathbb{Q}$ et lui-même compris ?`,
    solution: r`$6$`,
    explanation: r`$\mathbb{Q}(\zeta_{13})/\mathbb{Q}$ est galoisienne, de groupe $(\mathbb{Z}/13\mathbb{Z})^\times$, cyclique d'ordre $12$. Un groupe cyclique d'ordre $12$ a exactement un sous-groupe par diviseur de $12$, soit $6$ sous-groupes ; par la correspondance de Galois, il y a $6$ sous-corps, de degrés $1, 2, 3, 4, 6, 12$ sur $\mathbb{Q}$.`,
    references: [
      wp("Théorème fondamental de la théorie de Galois", "topic", "Correspondance entre sous-groupes du groupe de Galois et corps intermédiaires."),
      wp("Polynôme cyclotomique", "question", "Irréductibilité de $\\Phi_n$ sur $\\mathbb{Q}$ et groupe de Galois $(\\mathbb{Z}/n\\mathbb{Z})^\\times$ de l'extension cyclotomique."),
    ],
  },
];
