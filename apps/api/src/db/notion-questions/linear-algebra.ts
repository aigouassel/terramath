import { exo7, wp } from "../references.ts";
import type { NotionQuestion } from "./define.ts";

const r = String.raw;

export const LINEAR_ALGEBRA_QUESTIONS: NotionQuestion[] = [
  // ── rank-nullity ──
  {
    notions: ["rank-nullity"],
    level: "L1-L2",
    domain: "linear-algebra",
    statement: r`Soit $u$ l'endomorphisme de $\mathbb{R}_3[X]$ défini par $u(P) = P(X+1) - P(X)$. Quel est le rang de $u$ ?`,
    solution: r`$3$`,
    explanation: r`Si $P(X+1) = P(X)$, le polynôme $P - P(0)$ s'annule en tous les entiers naturels, donc $P$ est constant : $\ker u = \mathbb{R}_0[X]$, de dimension $1$. Le théorème du rang donne $\operatorname{rg} u = 4 - 1 = 3$ ; en fait $\operatorname{Im} u = \mathbb{R}_2[X]$, puisque $u$ abaisse le degré d'au moins un.`,
    references: [
      wp("Théorème du rang", "topic", "Énoncé et démonstration du théorème du rang : la dimension de la source est la somme de celles du noyau et de l'image."),
      exo7("dimension", "Dimension finie (cours Exo7)", "Cours de L1 : bases, dimension, et rang d'une famille de vecteurs."),
    ],
  },
  {
    notions: ["rank-nullity"],
    level: "L1-L2",
    domain: "linear-algebra",
    statement: r`Existe-t-il un endomorphisme $u$ de $\mathbb{R}^3$ tel que $\ker u = \operatorname{Im} u$ ?`,
    solution: r`Non.`,
    explanation: r`Si $\ker u = \operatorname{Im} u$, ces deux sous-espaces ont la même dimension $d$, et le théorème du rang donne $3 = d + d = 2d$, ce qui est impossible. En dimension paire, en revanche, c'est possible : $u(x, y) = (y, 0)$ sur $\mathbb{R}^2$ convient.`,
    references: [
      wp("Théorème du rang", "question", "La formule $\\dim E = \\dim \\ker u + \\operatorname{rg} u$, qui suffit à trancher par un argument de parité."),
    ],
  },

  // ── spectral-theorem ──
  {
    notions: ["spectral-theorem"],
    level: "L3",
    domain: "linear-algebra",
    statement: r`La matrice symétrique $A = \begin{pmatrix} 1 & i \\ i & -1 \end{pmatrix} \in \mathcal{M}_2(\mathbb{C})$ est-elle diagonalisable ?`,
    solution: r`Non.`,
    explanation: r`On calcule $A^2 = 0$ : $A$ est nilpotente et non nulle. Si elle était diagonalisable, sa seule valeur propre serait $0$ et elle serait nulle. Le théorème spectral ne s'applique qu'aux matrices symétriques **réelles** (ou, sur $\mathbb{C}$, aux matrices hermitiennes).`,
    references: [
      wp("Théorème spectral", "topic", "Les énoncés du théorème spectral, pour les matrices symétriques réelles et pour les matrices hermitiennes."),
      wp("Matrice symétrique", "question", "Propriétés des matrices symétriques réelles, et le fait qu'une matrice symétrique complexe n'est pas toujours diagonalisable."),
    ],
  },
  {
    notions: ["spectral-theorem", "bilinear-forms"],
    level: "L3",
    domain: "linear-algebra",
    statement: r`Quelle est la valeur minimale de $q(x, y) = 5x^2 + 4xy + 2y^2$ sur le cercle unité $x^2 + y^2 = 1$ ?`,
    solution: r`$1$`,
    explanation: r`$q(X) = X^T S X$ avec $S = \begin{pmatrix} 5 & 2 \\ 2 & 2 \end{pmatrix}$, de trace $7$ et de déterminant $6$ : ses valeurs propres sont $1$ et $6$. Dans une base orthonormée de vecteurs propres, $q = \lambda_1 y_1^2 + \lambda_2 y_2^2$, donc le minimum sur le cercle unité est la plus petite valeur propre, $1$, atteint en $\pm \frac{1}{\sqrt{5}}(1, -2)$.`,
    references: [
      wp("Théorème spectral", "topic", "Diagonalisation d'une matrice symétrique réelle dans une base orthonormée, qui ramène une forme quadratique à une somme pondérée de carrés."),
      wp("Quotient de Rayleigh", "question", "Les extremums de $X^T S X / X^T X$ sont la plus petite et la plus grande valeur propre de $S$."),
    ],
  },

  // ── similarity-invariants ──
  {
    notions: ["similarity-invariants"],
    level: "M1",
    domain: "linear-algebra",
    statement: r`Quels sont les invariants de similitude de $A = \mathrm{diag}(2, 2, 2, 3) \in \mathcal{M}_4(\mathbb{Q})$ ?`,
    solution: r`$X - 2$, $X - 2$, $(X - 2)(X - 3)$.`,
    explanation: r`Le dernier invariant est le polynôme minimal $(X - 2)(X - 3)$, et leur produit est $\chi_A = (X - 2)^3 (X - 3)$. Le nombre d'invariants est $\dim \ker(A - 2I_4) = 3$ : il reste deux facteurs de produit $(X - 2)^2$, chacun divisant le suivant, donc $X - 2$ et $X - 2$.`,
    references: [
      wp("Invariants de similitude", "topic", "Définition des invariants de similitude et réduction de Frobenius d'une matrice."),
      wp("Matrice compagnon", "question", "Les blocs de la réduite de Frobenius : la matrice compagnon d'un polynôme unitaire, dont il est à la fois le polynôme caractéristique et le polynôme minimal."),
    ],
  },
  {
    notions: ["similarity-invariants"],
    level: "M1",
    domain: "linear-algebra",
    statement: r`Deux matrices nilpotentes de $\mathcal{M}_4(\mathbb{C})$ de même rang sont-elles nécessairement semblables ?`,
    solution: r`Non.`,
    explanation: r`Une matrice nilpotente de rang $2$ peut avoir des blocs de Jordan de tailles $(3, 1)$ ou $(2, 2)$, c'est-à-dire des invariants de similitude $(X, X^3)$ ou $(X^2, X^2)$. Les deux ont le rang $2$, mais le carré de la première est de rang $1$ et celui de la seconde est nul : elles ne sont pas semblables.`,
    references: [
      wp("Endomorphisme nilpotent", "topic", "Réduction des endomorphismes nilpotents en blocs de Jordan, dont les tailles forment une partition de la dimension."),
      wp("Invariants de similitude", "question", "Deux matrices sont semblables si et seulement si elles ont les mêmes invariants de similitude."),
    ],
  },
  {
    notions: ["similarity-invariants"],
    level: "M1",
    domain: "linear-algebra",
    statement: r`Soit $K$ un corps commutatif quelconque, non nécessairement algébriquement clos. Toute matrice $A \in \mathcal{M}_n(K)$ est-elle semblable, dans $\mathcal{M}_n(K)$, à sa transposée $A^\top$ ?`,
    solution: r`Oui.`,
    explanation: r`La réduction de Jordan ne s'applique pas ici, faute de polynôme caractéristique scindé. Mais les invariants de similitude de $A$ sont les facteurs invariants de la matrice $XI_n - A$ de $\mathcal{M}_n(K[X])$, et ceux-ci se lisent sur les pgcd $d_k$ de ses mineurs d'ordre $k$. Or $XI_n - A^\top = (XI_n - A)^\top$ a exactement les mêmes mineurs, transposés : $A$ et $A^\top$ ont les mêmes invariants de similitude, donc sont semblables sur $K$.`,
    references: [
      wp("Invariants de similitude", "topic", "Définition des invariants de similitude et réduction de Frobenius, valable sur tout corps."),
      wp("Matrices semblables", "question", "La relation de similitude et ses invariants ; une matrice est toujours semblable à sa transposée."),
    ],
    pending: true,
  },
];
