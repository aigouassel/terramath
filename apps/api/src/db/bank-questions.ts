import type { NewQuestion } from "@terramath/db/quiz";
import { exo7, wp } from "./references.ts";

/*
 * Hand-written questions for the shared bank: 20 per level, with domains suited to each level.
 * Inserted by `pnpm db:seed-bank` (dev branch), then copied to main by `pnpm db:copy-bank`.
 *
 * Every reference URL is checked by the script before anything is inserted (HTTP 200): the
 * product never shows a link that does not load. Content stays in French: it is user-facing.
 */

const r = String.raw;

export const BANK_QUESTIONS: NewQuestion[] = [
  // ───────────────────────────── L1–L2 ─────────────────────────────
  {
    level: "L1-L2",
    domain: "real-analysis",
    statement: r`Déterminer $\displaystyle\lim_{x \to 0} \frac{\sin x - x}{x^3}$.`,
    solution: r`$-\dfrac{1}{6}$`,
    explanation: r`Le développement limité $\sin x = x - \frac{x^3}{6} + o(x^3)$ donne $\frac{\sin x - x}{x^3} = -\frac{1}{6} + o(1)$.`,
    references: [
      exo7("dl", "Développements limités (cours Exo7)", "Cours de L1 : formule de Taylor-Young et développements usuels, dont celui de $\\sin$ à l'ordre 3."),
      wp("Développement limité", "topic", "Définition, opérations sur les développements limités et liste des développements usuels en 0."),
    ],
  },
  {
    level: "L1-L2",
    domain: "real-analysis",
    statement: r`Une fonction continue $f : [0,1] \to [0,1]$ admet-elle toujours un point fixe ?`,
    solution: r`Oui.`,
    explanation: r`Posons $g(x) = f(x) - x$, continue sur $[0,1]$. On a $g(0) = f(0) \geq 0$ et $g(1) = f(1) - 1 \leq 0$ : par le théorème des valeurs intermédiaires, $g$ s'annule, c'est-à-dire qu'il existe $c$ avec $f(c) = c$.`,
    references: [
      wp("Théorème des valeurs intermédiaires", "topic", "L'énoncé du théorème et ses applications classiques, dont l'existence d'un point fixe pour une fonction continue de $[0,1]$ dans lui-même."),
      wp("Théorème du point fixe de Brouwer", "question", "La généralisation en dimension quelconque : toute application continue d'une boule fermée dans elle-même a un point fixe ; le cas de la dimension 1 est exactement cet exercice."),
    ],
  },
  {
    level: "L1-L2",
    domain: "real-analysis",
    statement: r`Soit $f : \mathbb{R} \to \mathbb{R}$ dérivable, de dérivée bornée. $f$ est-elle uniformément continue ?`,
    solution: r`Oui : elle est même lipschitzienne.`,
    explanation: r`Si $|f'| \leq M$, l'inégalité des accroissements finis donne $|f(x) - f(y)| \leq M |x - y|$ pour tous $x, y$. Une fonction lipschitzienne est uniformément continue : prendre $\delta = \varepsilon / M$.`,
    references: [
      exo7("derivee", "Dérivée d'une fonction (cours Exo7)", "Théorème des accroissements finis et inégalité des accroissements finis, avec leurs conséquences."),
      wp("Continuité uniforme", "topic", "Définition de la continuité uniforme et lien avec les fonctions lipschitziennes."),
    ],
  },
  {
    level: "L1-L2",
    domain: "real-analysis",
    statement: r`La suite $u_n = \displaystyle\sum_{k=1}^{n} \frac{1}{n+k}$ converge-t-elle ? Si oui, vers quelle limite ?`,
    solution: r`Oui, vers $\ln 2$.`,
    explanation: r`On écrit $u_n = \frac{1}{n} \sum_{k=1}^{n} \frac{1}{1 + k/n}$ : c'est une somme de Riemann de $x \mapsto \frac{1}{1+x}$ sur $[0,1]$. Elle tend vers $\int_0^1 \frac{dx}{1+x} = \ln 2$.`,
    references: [
      wp("Somme de Riemann", "topic", "Définition des sommes de Riemann et leur convergence vers l'intégrale pour une fonction continue sur un segment."),
      exo7("suites", "Suites (cours Exo7)", "Cours de L1 sur les suites réelles, utile pour revoir les notions de convergence et de limite."),
    ],
  },
  {
    level: "L1-L2",
    domain: "series",
    statement: r`Quelle est la nature de la série $\displaystyle\sum_{n \geq 1} \sin\!\left(\frac{1}{n^2}\right)$ ?`,
    solution: r`Elle converge.`,
    explanation: r`Ses termes sont positifs et $\sin\!\left(\frac{1}{n^2}\right) \sim \frac{1}{n^2}$. La série de Riemann $\sum \frac{1}{n^2}$ converge, donc la série converge par comparaison de séries à termes positifs.`,
    references: [
      exo7("series", "Séries (cours Exo7)", "Critères de comparaison pour les séries à termes positifs, dont la règle des équivalents."),
      wp("Série de Riemann", "topic", "Les séries $\\sum 1/n^\\alpha$, qui convergent si et seulement si $\\alpha > 1$ : la référence de comparaison de cet exercice."),
    ],
  },
  {
    level: "L1-L2",
    domain: "series",
    statement: r`Calculer $\displaystyle\sum_{n=1}^{+\infty} \frac{1}{n(n+1)}$.`,
    solution: r`$1$`,
    explanation: r`On décompose $\frac{1}{n(n+1)} = \frac{1}{n} - \frac{1}{n+1}$. La somme partielle télescopique vaut $1 - \frac{1}{N+1}$, qui tend vers $1$.`,
    references: [
      exo7("series", "Séries (cours Exo7)", "Définition de la somme d'une série et exemples de calcul par télescopage."),
      wp("Série télescopique", "question", "Le principe du télescopage, avec cet exemple classique $\\sum \\frac{1}{n(n+1)} = 1$."),
    ],
  },
  {
    level: "L1-L2",
    domain: "series",
    statement: r`Quelle est la nature de la série $\displaystyle\sum_{n \geq 1} \frac{n!}{n^n}$ ?`,
    solution: r`Elle converge.`,
    explanation: r`Avec $u_n = \frac{n!}{n^n}$, on a $\frac{u_{n+1}}{u_n} = \left(\frac{n}{n+1}\right)^n = \left(1 + \frac{1}{n}\right)^{-n} \to \frac{1}{e} < 1$. La règle de d'Alembert conclut.`,
    references: [
      wp("Règle de d'Alembert", "topic", "Le critère du quotient pour les séries à termes positifs, et ses limites (cas où le rapport tend vers 1)."),
      exo7("series", "Séries (cours Exo7)", "Cours de référence sur les séries numériques et leurs critères de convergence."),
    ],
  },
  {
    level: "L1-L2",
    domain: "linear-algebra",
    statement: r`Soit $A \in M_n(\mathbb{R})$ telle que $A^2 = A$. Quel lien y a-t-il entre la trace et le rang de $A$ ?`,
    solution: r`$\operatorname{tr}(A) = \operatorname{rg}(A)$.`,
    explanation: r`$A$ est la matrice d'un projecteur : $\mathbb{R}^n = \operatorname{Im} A \oplus \ker A$, et $A$ agit comme l'identité sur $\operatorname{Im} A$ et comme $0$ sur $\ker A$. Dans une base adaptée, $A$ est diagonale avec $\operatorname{rg}(A)$ coefficients égaux à $1$ et les autres nuls, d'où $\operatorname{tr}(A) = \operatorname{rg}(A)$.`,
    references: [
      wp("Projecteur (mathématiques)", "topic", "Définition des projecteurs, décomposition $E = \\operatorname{Im} p \\oplus \\ker p$ et égalité entre trace et rang."),
      exo7("matrices", "Matrices (cours Exo7)", "Cours de L1 sur le calcul matriciel, la trace et le rang."),
    ],
  },
  {
    level: "L1-L2",
    domain: "linear-algebra",
    statement: r`Les vecteurs $(1,1,0)$, $(1,0,1)$ et $(0,1,1)$ forment-ils une base de $\mathbb{R}^3$ ?`,
    solution: r`Oui.`,
    explanation: r`Le déterminant de la matrice dont ce sont les colonnes vaut $\begin{vmatrix} 1 & 1 & 0 \\ 1 & 0 & 1 \\ 0 & 1 & 1 \end{vmatrix} = -2 \neq 0$. Trois vecteurs de $\mathbb{R}^3$ dont le déterminant est non nul forment une base.`,
    references: [
      exo7("determinants", "Déterminants (cours Exo7)", "Calcul des déterminants $3 \\times 3$ et caractérisation des bases par un déterminant non nul."),
      wp("Base (algèbre linéaire)", "topic", "Définition d'une base, de la liberté et du caractère générateur d'une famille de vecteurs."),
    ],
  },
  {
    level: "L1-L2",
    domain: "linear-algebra",
    statement: r`Calculer $A^n$ pour tout $n \geq 1$, où $A = \begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}$.`,
    solution: r`$A^n = \begin{pmatrix} 1 & n \\ 0 & 1 \end{pmatrix}$.`,
    explanation: r`On écrit $A = I_2 + N$ avec $N = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}$ et $N^2 = 0$. Comme $I_2$ et $N$ commutent, la formule du binôme donne $A^n = I_2 + nN$.`,
    references: [
      exo7("matrices", "Matrices (cours Exo7)", "Puissances de matrices et formule du binôme pour deux matrices qui commutent."),
      wp("Matrice nilpotente", "topic", "Les matrices dont une puissance est nulle, qui rendent la formule du binôme finie."),
    ],
  },
  {
    level: "L1-L2",
    domain: "number-theory",
    statement: r`Quel est le reste de la division euclidienne de $2^{100}$ par $7$ ?`,
    solution: r`$2$`,
    explanation: r`$2^3 = 8 \equiv 1 \pmod 7$. Comme $100 = 3 \times 33 + 1$, on obtient $2^{100} = (2^3)^{33} \times 2 \equiv 2 \pmod 7$.`,
    references: [
      wp("Congruence sur les entiers", "topic", "Les congruences modulo $n$ et leur compatibilité avec la multiplication, qui permet de réduire les puissances."),
      wp("Petit théorème de Fermat", "topic", "Pour $p$ premier ne divisant pas $a$, $a^{p-1} \\equiv 1 \\pmod p$ : une autre façon de réduire l'exposant."),
    ],
  },
  {
    level: "L1-L2",
    domain: "number-theory",
    statement: r`L'entier $n^3 - n$ est-il divisible par $6$ pour tout entier $n$ ?`,
    solution: r`Oui.`,
    explanation: r`$n^3 - n = (n-1)n(n+1)$ est le produit de trois entiers consécutifs. Parmi eux, l'un est pair et l'un est multiple de $3$ ; comme $2$ et $3$ sont premiers entre eux, le produit est divisible par $6$.`,
    references: [
      wp("Divisibilité", "topic", "Définition de la divisibilité et de ses propriétés de base."),
      wp("Nombres premiers entre eux", "topic", "Les entiers premiers entre eux et la propriété clé : si deux entiers premiers entre eux divisent $n$, leur produit divise $n$."),
    ],
  },
  {
    level: "L1-L2",
    domain: "combinatorics",
    statement: r`Combien le mot MISSISSIPPI a-t-il d'anagrammes (y compris lui-même) ?`,
    solution: r`$34\,650$`,
    explanation: r`Le mot a $11$ lettres : $1$ M, $4$ I, $4$ S et $2$ P. Le nombre d'anagrammes est le coefficient multinomial $\frac{11!}{1!\,4!\,4!\,2!} = 34\,650$.`,
    references: [
      wp("Coefficient multinomial", "topic", "Le nombre de façons de répartir des objets identiques par groupes, qui compte les anagrammes d'un mot avec lettres répétées."),
      wp("Anagramme", "topic", "L'anagramme comme permutation des lettres d'un mot."),
    ],
  },
  {
    level: "L1-L2",
    domain: "combinatorics",
    statement: r`Calculer $\displaystyle\sum_{k=0}^{n} \binom{n}{k}^2$.`,
    solution: r`$\dbinom{2n}{n}$`,
    explanation: r`Comme $\binom{n}{k} = \binom{n}{n-k}$, la somme vaut $\sum_k \binom{n}{k}\binom{n}{n-k}$ : c'est le nombre de façons de choisir $n$ éléments parmi $2n$ en en prenant $k$ dans une première moitié et $n-k$ dans l'autre. C'est la formule de Vandermonde.`,
    references: [
      wp("Identité de Vandermonde", "question", "L'identité $\\sum_k \\binom{m}{k}\\binom{n}{p-k} = \\binom{m+n}{p}$, dont cet exercice est le cas $m = p = n$."),
      wp("Coefficient binomial", "topic", "Définition, symétrie $\\binom{n}{k} = \\binom{n}{n-k}$ et principales identités."),
    ],
  },
  {
    level: "L1-L2",
    domain: "probability",
    statement: r`On lance trois fois une pièce équilibrée. Sachant qu'on a obtenu au moins un pile, quelle est la probabilité d'avoir obtenu trois piles ?`,
    solution: r`$\dfrac{1}{7}$`,
    explanation: r`L'événement « au moins un pile » a probabilité $1 - \frac{1}{8} = \frac{7}{8}$ et contient « trois piles », de probabilité $\frac{1}{8}$. Donc $P(\text{3 piles} \mid \text{au moins un}) = \frac{1/8}{7/8} = \frac{1}{7}$.`,
    references: [
      wp("Probabilité conditionnelle", "topic", "Définition $P(A \\mid B) = P(A \\cap B) / P(B)$ et exemples."),
      wp("Équiprobabilité", "topic", "Le calcul de probabilités par dénombrement quand toutes les issues ont la même probabilité."),
    ],
  },
  {
    level: "L1-L2",
    domain: "probability",
    statement: r`Soit $X$ une variable aléatoire de loi géométrique de paramètre $p \in \,]0,1[$ sur $\mathbb{N}^*$, c'est-à-dire $P(X = k) = (1-p)^{k-1} p$. Calculer $E[X]$.`,
    solution: r`$E[X] = \dfrac{1}{p}$`,
    explanation: r`$E[X] = p \sum_{k \geq 1} k (1-p)^{k-1}$. En dérivant $\sum_{k \geq 0} x^k = \frac{1}{1-x}$ pour $|x| < 1$, on obtient $\sum_{k \geq 1} k x^{k-1} = \frac{1}{(1-x)^2}$ ; avec $x = 1 - p$, $E[X] = p \cdot \frac{1}{p^2} = \frac{1}{p}$.`,
    references: [
      wp("Loi géométrique", "topic", "Définition, espérance $1/p$ et variance de la loi géométrique."),
      wp("Série géométrique", "topic", "La somme $\\sum x^k = \\frac{1}{1-x}$ et sa dérivation terme à terme, utilisée dans le calcul."),
    ],
  },
  {
    level: "L1-L2",
    domain: "odes",
    statement: r`Résoudre sur $\mathbb{R}$ l'équation différentielle $y' + 2y = e^{-2x}$.`,
    solution: r`$y(x) = (x + C)\,e^{-2x}$, avec $C \in \mathbb{R}$.`,
    explanation: r`Les solutions de l'équation homogène sont $Ce^{-2x}$. Par variation de la constante, $y = C(x)e^{-2x}$ donne $C'(x) = 1$, donc $C(x) = x + C$.`,
    references: [
      exo7("equadiff", "Équations différentielles (cours Exo7)", "Résolution des équations linéaires du premier ordre et méthode de variation de la constante."),
      wp("Méthode de variation des constantes", "topic", "La méthode pour trouver une solution particulière à partir des solutions de l'équation homogène."),
    ],
  },
  {
    level: "L1-L2",
    domain: "odes",
    statement: r`Résoudre $y'' - 3y' + 2y = 0$ avec $y(0) = 0$ et $y'(0) = 1$.`,
    solution: r`$y(x) = e^{2x} - e^{x}$`,
    explanation: r`L'équation caractéristique $r^2 - 3r + 2 = 0$ a pour racines $1$ et $2$ : $y = Ae^x + Be^{2x}$. Les conditions donnent $A + B = 0$ et $A + 2B = 1$, soit $B = 1$ et $A = -1$.`,
    references: [
      exo7("equadiff", "Équations différentielles (cours Exo7)", "Équations linéaires du second ordre à coefficients constants et équation caractéristique."),
      wp("Équation différentielle linéaire d'ordre deux", "topic", "La résolution des équations linéaires d'ordre deux à coefficients constants, selon le signe du discriminant."),
    ],
  },
  {
    level: "L1-L2",
    domain: "geometry",
    statement: r`Dans le plan, quelle est l'aire du triangle de sommets $(0,0)$, $(3,1)$ et $(1,2)$ ?`,
    solution: r`$\dfrac{5}{2}$`,
    explanation: r`L'aire vaut $\frac{1}{2}\left|\det\begin{pmatrix} 3 & 1 \\ 1 & 2 \end{pmatrix}\right| = \frac{1}{2}\,|3 \times 2 - 1 \times 1| = \frac{5}{2}$.`,
    references: [
      wp("Aire d'un triangle", "topic", "Les différentes formules de l'aire d'un triangle, dont celle par le déterminant des coordonnées."),
      exo7("determinants", "Déterminants (cours Exo7)", "Interprétation du déterminant $2 \\times 2$ comme aire orientée d'un parallélogramme."),
    ],
  },
  {
    level: "L1-L2",
    domain: "differential-calculus",
    statement: r`Déterminer les points critiques de $f(x,y) = x^2 + xy + y^2 - 3x$ sur $\mathbb{R}^2$ et leur nature.`,
    solution: r`Un seul point critique, $(2,-1)$ : c'est un minimum global, $f(2,-1) = -3$.`,
    explanation: r`$\nabla f = (2x + y - 3,\; x + 2y)$ s'annule seulement en $(2,-1)$. La hessienne $\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$ est définie positive (valeurs propres $1$ et $3$), donc $f$ est strictement convexe et ce point critique est son minimum global.`,
    references: [
      wp("Point critique (mathématiques)", "topic", "Définition des points critiques d'une fonction de plusieurs variables."),
      wp("Matrice hessienne", "topic", "La hessienne et son usage pour déterminer la nature d'un point critique."),
    ],
  },

  // ───────────────────────────── L3 ─────────────────────────────
  {
    level: "L3",
    domain: "groups",
    statement: r`Le groupe $(\mathbb{Z}/8\mathbb{Z})^\times$ des inversibles de $\mathbb{Z}/8\mathbb{Z}$ est-il cyclique ?`,
    solution: r`Non : il est isomorphe à $(\mathbb{Z}/2\mathbb{Z})^2$.`,
    explanation: r`$(\mathbb{Z}/8\mathbb{Z})^\times = \{1, 3, 5, 7\}$ et $3^2 = 9 \equiv 1$, $5^2 = 25 \equiv 1$, $7^2 = 49 \equiv 1 \pmod 8$. Aucun élément n'est d'ordre $4$, donc ce groupe d'ordre $4$ n'est pas cyclique : c'est le groupe de Klein.`,
    references: [
      wp("Groupe des unités", "topic", "Le groupe des éléments inversibles d'un anneau, et le cas de $\\mathbb{Z}/n\\mathbb{Z}$."),
      wp("Groupe de Klein", "question", "Le groupe non cyclique d'ordre 4, auquel $(\\mathbb{Z}/8\\mathbb{Z})^\\times$ est isomorphe."),
    ],
  },
  {
    level: "L3",
    domain: "groups",
    statement: r`Combien le groupe symétrique $\mathfrak{S}_4$ a-t-il d'éléments d'ordre $2$ ?`,
    solution: r`$9$`,
    explanation: r`Un élément d'ordre $2$ est un produit de transpositions à supports disjoints : les $\binom{4}{2} = 6$ transpositions, et les $3$ doubles transpositions $(12)(34)$, $(13)(24)$, $(14)(23)$.`,
    references: [
      wp("Groupe symétrique", "topic", "Structure de $\\mathfrak{S}_n$, décomposition en cycles à supports disjoints et ordre d'une permutation."),
      exo7("groupes", "Groupes (cours Exo7)", "Cours d'introduction aux groupes, avec le groupe symétrique et l'ordre d'un élément."),
    ],
  },
  {
    level: "L3",
    domain: "groups",
    statement: r`Un groupe d'ordre $15$ est-il nécessairement cyclique ?`,
    solution: r`Oui.`,
    explanation: r`Par les théorèmes de Sylow, le nombre $n_3$ de $3$-Sylow divise $5$ et vaut $1$ modulo $3$, donc $n_3 = 1$ ; de même $n_5$ divise $3$ et vaut $1$ modulo $5$, donc $n_5 = 1$. Les deux Sylow sont distingués, d'intersection triviale, donc $G \simeq \mathbb{Z}/3\mathbb{Z} \times \mathbb{Z}/5\mathbb{Z} \simeq \mathbb{Z}/15\mathbb{Z}$.`,
    references: [
      wp("Théorèmes de Sylow", "topic", "Les trois théorèmes de Sylow et leurs applications à la classification des groupes d'ordre donné."),
      wp("Théorème des restes chinois", "topic", "L'isomorphisme $\\mathbb{Z}/3\\mathbb{Z} \\times \\mathbb{Z}/5\\mathbb{Z} \\simeq \\mathbb{Z}/15\\mathbb{Z}$, qui conclut."),
    ],
  },
  {
    level: "L3",
    domain: "rings-and-fields",
    statement: r`L'anneau $\mathbb{Z}[i]$ des entiers de Gauss est-il principal ?`,
    solution: r`Oui.`,
    explanation: r`$\mathbb{Z}[i]$ est euclidien pour la norme $N(a + ib) = a^2 + b^2$ : pour $z, w \neq 0$, on arrondit $z/w$ au point de $\mathbb{Z}[i]$ le plus proche, ce qui donne un reste de norme $\leq \frac{1}{2} N(w) < N(w)$. Tout anneau euclidien est principal.`,
    references: [
      wp("Entier de Gauss", "question", "L'anneau $\\mathbb{Z}[i]$, sa division euclidienne et son caractère principal."),
      wp("Anneau euclidien", "topic", "Définition des anneaux euclidiens et preuve qu'ils sont principaux."),
    ],
  },
  {
    level: "L3",
    domain: "rings-and-fields",
    statement: r`Le polynôme $X^3 - 2$ est-il irréductible sur $\mathbb{Q}$ ?`,
    solution: r`Oui.`,
    explanation: r`Un polynôme de degré $3$ réductible sur $\mathbb{Q}$ a une racine rationnelle. Les seules candidates sont $\pm 1, \pm 2$ et aucune n'est racine. (Le critère d'Eisenstein en $p = 2$ conclut aussi.)`,
    references: [
      wp("Critère d'Eisenstein", "topic", "Un critère d'irréductibilité sur $\\mathbb{Q}$, qui s'applique ici avec $p = 2$."),
      exo7("polynomes", "Polynômes (cours Exo7)", "Racines, factorisation et irréductibilité des polynômes."),
    ],
  },
  {
    level: "L3",
    domain: "rings-and-fields",
    statement: r`Quel est le degré de l'extension $\mathbb{Q}(\sqrt{2}, \sqrt{3})$ sur $\mathbb{Q}$ ?`,
    solution: r`$4$`,
    explanation: r`$[\mathbb{Q}(\sqrt 2) : \mathbb{Q}] = 2$. Si $\sqrt 3 = a + b\sqrt 2$ avec $a, b \in \mathbb{Q}$, en élevant au carré on obtient $ab = 0$, puis $\sqrt 3$ ou $\sqrt{3/2}$ rationnel : absurde. Donc $\sqrt 3 \notin \mathbb{Q}(\sqrt 2)$ et, par la multiplicativité des degrés, le degré vaut $2 \times 2 = 4$.`,
    references: [
      wp("Degré d'une extension", "topic", "Le degré d'une extension de corps et la formule de multiplicativité des degrés."),
      wp("Extension de corps", "topic", "Définitions générales sur les extensions de corps et les extensions algébriques."),
    ],
  },
  {
    level: "L3",
    domain: "topology",
    statement: r`L'ensemble $\mathbb{Q}$, muni de la topologie induite par $\mathbb{R}$, est-il connexe ?`,
    solution: r`Non : il est même totalement discontinu.`,
    explanation: r`Pour un irrationnel $\alpha$, $\mathbb{Q} \cap \,]-\infty, \alpha[$ et $\mathbb{Q} \cap \,]\alpha, +\infty[$ sont deux ouverts disjoints non vides qui recouvrent $\mathbb{Q}$. Le même argument montre que ses composantes connexes sont des singletons.`,
    references: [
      wp("Connexité (mathématiques)", "topic", "Définition d'un espace connexe et caractérisation des connexes de $\\mathbb{R}$ comme intervalles."),
      wp("Espace totalement discontinu", "question", "Les espaces dont les composantes connexes sont des singletons, avec $\\mathbb{Q}$ comme exemple."),
    ],
  },
  {
    level: "L3",
    domain: "topology",
    statement: r`Le groupe $GL_n(\mathbb{R})$ est-il connexe ?`,
    solution: r`Non : il a deux composantes connexes.`,
    explanation: r`Le déterminant est continu et envoie $GL_n(\mathbb{R})$ sur $\mathbb{R}^*$, qui n'est pas connexe ; l'image continue d'un connexe serait connexe. Ses composantes connexes sont $\{\det > 0\}$ et $\{\det < 0\}$.`,
    references: [
      wp("Groupe général linéaire", "topic", "Le groupe $GL_n$, sa topologie et ses deux composantes connexes dans le cas réel."),
      wp("Connexité (mathématiques)", "topic", "L'image d'un connexe par une application continue est connexe : l'argument clé."),
    ],
  },
  {
    level: "L3",
    domain: "topology",
    statement: r`Le groupe orthogonal $O_n(\mathbb{R})$ est-il compact ?`,
    solution: r`Oui.`,
    explanation: r`$O_n(\mathbb{R}) = \{A : A^\top A = I_n\}$ est fermé, comme image réciproque d'un point par une application continue. Il est borné : les colonnes de $A$ sont de norme $1$, donc la norme de Frobenius de $A$ vaut $\sqrt n$. En dimension finie, fermé et borné équivaut à compact.`,
    references: [
      wp("Groupe orthogonal", "topic", "Le groupe $O_n(\\mathbb{R})$ et ses propriétés topologiques, dont la compacité."),
      wp("Théorème de Borel-Lebesgue", "topic", "Dans $\\mathbb{R}^n$, les compacts sont exactement les fermés bornés."),
    ],
  },
  {
    level: "L1-L2",
    domain: "differential-calculus",
    statement: r`La fonction $f(x,y) = \dfrac{xy}{x^2 + y^2}$, prolongée par $f(0,0) = 0$, est-elle continue en $(0,0)$ ?`,
    solution: r`Non.`,
    explanation: r`Sur la droite $y = x$, $f(x, x) = \frac{1}{2}$ pour $x \neq 0$, qui ne tend pas vers $f(0,0) = 0$. Pourtant $f$ admet des dérivées partielles nulles en $(0,0)$ : l'existence des dérivées partielles n'entraîne pas la continuité.`,
    references: [
      wp("Dérivée partielle", "topic", "Les dérivées partielles et l'exemple classique $\\frac{xy}{x^2+y^2}$ d'une fonction non continue qui en admet."),
      wp("Fonction continue", "topic", "Définition de la continuité, y compris pour les fonctions de plusieurs variables."),
    ],
  },
  {
    level: "L3",
    domain: "differential-calculus",
    statement: r`Quelle est la différentielle de l'application $\det : M_n(\mathbb{R}) \to \mathbb{R}$ en $I_n$ ?`,
    solution: r`$d(\det)_{I_n}(H) = \operatorname{tr}(H)$.`,
    explanation: r`$\det(I_n + tH)$ est un polynôme en $t$ dont le coefficient de $t$ est la somme des coefficients diagonaux de $H$ (développement de $\prod (1 + t\lambda_i)$, ou de la formule de Leibniz). Donc $\det(I_n + H) = 1 + \operatorname{tr}(H) + o(\|H\|)$.`,
    references: [
      wp("Déterminant (mathématiques)", "topic", "Propriétés du déterminant, dont sa différentiabilité : la différentielle en $I_n$ est la trace."),
      wp("Différentielle", "topic", "La notion de différentielle d'une application entre espaces vectoriels normés."),
    ],
  },
  {
    level: "L3",
    domain: "differential-calculus",
    statement: r`Quelle est la différentielle de l'application $A \mapsto A^2$ sur $M_n(\mathbb{R})$ ?`,
    solution: r`$H \mapsto AH + HA$.`,
    explanation: r`$(A + H)^2 = A^2 + AH + HA + H^2$ et $\|H^2\| \leq \|H\|^2 = o(\|H\|)$ pour une norme d'algèbre. Attention : $AH + HA \neq 2AH$ en général, car le produit matriciel n'est pas commutatif.`,
    references: [
      wp("Différentielle", "topic", "Définition de la différentielle et calcul par développement à l'ordre 1."),
      wp("Norme d'opérateur", "topic", "Les normes sous-multiplicatives sur les matrices, qui donnent $\\|H^2\\| \\leq \\|H\\|^2$."),
    ],
  },
  {
    level: "L3",
    domain: "measure-and-integration",
    statement: r`Calculer $\displaystyle\lim_{n \to +\infty} \int_0^{+\infty} \frac{dx}{\left(1 + \frac{x}{n}\right)^n}$.`,
    solution: r`$1$`,
    explanation: r`Pour $x \geq 0$, $\left(1 + \frac{x}{n}\right)^n$ croît vers $e^x$, donc l'intégrande tend vers $e^{-x}$ et, pour $n \geq 2$, est majoré par $\left(1 + \frac{x}{2}\right)^{-2}$, intégrable. Par convergence dominée, la limite vaut $\int_0^{+\infty} e^{-x}\,dx = 1$.`,
    references: [
      wp("Théorème de convergence dominée", "topic", "Le théorème de Lebesgue pour échanger limite et intégrale sous une hypothèse de domination."),
      wp("Fonction exponentielle", "topic", "La limite $\\left(1 + \\frac{x}{n}\\right)^n \\to e^x$ et sa monotonie en $n$."),
    ],
  },
  {
    level: "L3",
    domain: "measure-and-integration",
    statement: r`Calculer $\displaystyle\int_0^{+\infty} e^{-x^2}\,dx$.`,
    solution: r`$\dfrac{\sqrt{\pi}}{2}$`,
    explanation: r`Si $I$ est l'intégrale sur $\mathbb{R}$, Fubini donne $I^2 = \iint_{\mathbb{R}^2} e^{-(x^2+y^2)}\,dx\,dy$. En coordonnées polaires, cela vaut $\int_0^{2\pi}\int_0^{+\infty} e^{-r^2} r\,dr\,d\theta = \pi$. Donc $I = \sqrt\pi$ et, par parité, l'intégrale sur $[0, +\infty[$ vaut $\frac{\sqrt\pi}{2}$.`,
    references: [
      wp("Intégrale de Gauss", "question", "Le calcul de $\\int e^{-x^2} dx = \\sqrt\\pi$, notamment par le passage en coordonnées polaires."),
      wp("Théorème de Fubini", "topic", "L'échange de l'ordre d'intégration pour les fonctions positives ou intégrables."),
    ],
  },
  {
    level: "L3",
    domain: "complex-analysis",
    statement: r`Soit $f$ une fonction entière telle que $|f(z)| \leq 1 + |z|$ pour tout $z \in \mathbb{C}$. Que peut-on dire de $f$ ?`,
    solution: r`$f$ est affine : $f(z) = az + b$.`,
    explanation: r`Les inégalités de Cauchy sur le cercle de rayon $R$ donnent $|f''(0)| \leq \frac{2(1 + R)}{R^2} \to 0$, et de même pour toutes les dérivées d'ordre $\geq 2$. Le développement en série entière de $f$ s'arrête donc au degré $1$.`,
    references: [
      wp("Théorème de Liouville (variable complexe)", "topic", "Une fonction entière bornée est constante ; la même méthode montre qu'une fonction entière à croissance polynomiale est un polynôme."),
      wp("Formule intégrale de Cauchy", "topic", "La formule intégrale de Cauchy, d'où découlent les inégalités de Cauchy sur les dérivées."),
    ],
  },
  {
    level: "L3",
    domain: "complex-analysis",
    statement: r`Calculer $\displaystyle\oint_{|z| = 2} \frac{dz}{z^2 + 1}$, le cercle étant parcouru une fois dans le sens direct.`,
    solution: r`$0$`,
    explanation: r`Les pôles $\pm i$ sont à l'intérieur du cercle. Les résidus valent $\frac{1}{2i}$ en $i$ et $-\frac{1}{2i}$ en $-i$ : leur somme est nulle, donc l'intégrale aussi, par le théorème des résidus.`,
    references: [
      wp("Théorème des résidus", "topic", "Le théorème des résidus et le calcul des résidus en un pôle simple."),
      wp("Résidu (analyse complexe)", "topic", "Définition du résidu et formule $\\operatorname{Res}(f, a) = g(a)/h'(a)$ pour un pôle simple de $g/h$."),
    ],
  },
  {
    level: "L3",
    domain: "number-theory",
    statement: r`Pour quels nombres premiers $p$ la congruence $x^2 \equiv -1 \pmod p$ a-t-elle une solution ?`,
    solution: r`Pour $p = 2$ et pour les $p \equiv 1 \pmod 4$.`,
    explanation: r`Pour $p$ impair, $(\mathbb{Z}/p\mathbb{Z})^\times$ est cyclique d'ordre $p - 1$. Une solution $x$ vérifie $x^4 = 1$ et $x^2 \neq 1$, donc $x$ est d'ordre $4$, ce qui exige $4 \mid p - 1$. Réciproquement, si $4 \mid p - 1$, un générateur $g$ donne $x = g^{(p-1)/4}$. (Pour $p = 2$, $x = 1$ convient.)`,
    references: [
      wp("Résidu quadratique", "topic", "Les carrés modulo $p$ et le critère d'Euler, qui donne aussi ce résultat."),
      wp("Théorème des deux carrés de Fermat", "question", "Un premier impair est somme de deux carrés si et seulement si $p \\equiv 1 \\pmod 4$ : la preuve utilise exactement que $-1$ est alors un carré modulo $p$."),
    ],
  },
  {
    level: "L3",
    domain: "probability",
    statement: r`Soient $X$ et $Y$ indépendantes, de loi exponentielle de paramètre $1$. Quelle est la loi de $\min(X, Y)$ ?`,
    solution: r`La loi exponentielle de paramètre $2$.`,
    explanation: r`Pour $t \geq 0$, par indépendance, $P(\min(X,Y) > t) = P(X > t)\,P(Y > t) = e^{-t} e^{-t} = e^{-2t}$ : c'est la fonction de survie de la loi $\mathcal{E}(2)$.`,
    references: [
      wp("Loi exponentielle", "topic", "Définition, fonction de survie $e^{-\\lambda t}$ et propriété du minimum de lois exponentielles indépendantes."),
      wp("Indépendance (probabilités)", "topic", "La définition de l'indépendance, qui permet de factoriser $P(X > t, Y > t)$."),
    ],
  },
  {
    level: "L3",
    domain: "probability",
    statement: r`Soit $X$ de loi normale centrée réduite. Calculer $E[X^4]$.`,
    solution: r`$3$`,
    explanation: r`Par intégration par parties, $E[X^{k+2}] = (k+1)\,E[X^k]$ (c'est $\int x^{k+1} \cdot x\,\varphi(x)\,dx$ avec $\varphi' = -x\varphi$). Donc $E[X^4] = 3\,E[X^2] = 3$.`,
    references: [
      wp("Loi normale", "topic", "Les moments de la loi normale : $E[X^{2k}] = (2k-1)!! = 1 \\cdot 3 \\cdots (2k-1)$ pour la loi centrée réduite."),
      wp("Moment (probabilités)", "topic", "Définition des moments d'une variable aléatoire."),
    ],
  },
  {
    level: "L3",
    domain: "linear-algebra",
    statement: r`Toute matrice de $M_n(\mathbb{C})$ est-elle semblable à sa transposée ?`,
    solution: r`Oui.`,
    explanation: r`Par la réduction de Jordan, il suffit de le voir pour un bloc de Jordan $J$. Avec la matrice de permutation $P$ qui renverse l'ordre de la base, on a $P J P^{-1} = J^\top$. (Le résultat vaut sur tout corps, via les invariants de similitude : $A$ et $A^\top$ ont les mêmes.)`,
    references: [
      wp("Réduction de Jordan", "topic", "La forme de Jordan d'une matrice et ses blocs."),
      wp("Matrices semblables", "question", "La relation de similitude et ses invariants ; une matrice est toujours semblable à sa transposée."),
    ],
  },

  // ───────────────────────────── M1 ─────────────────────────────
  {
    level: "M1",
    domain: "functional-analysis",
    statement: r`La boule unité fermée de $\ell^2(\mathbb{N})$ est-elle compacte pour la norme ?`,
    solution: r`Non.`,
    explanation: r`La suite $(e_n)$ de la base canonique est dans la boule, mais $\|e_n - e_m\| = \sqrt 2$ pour $n \neq m$ : elle n'a aucune sous-suite de Cauchy. Plus généralement, par le théorème de Riesz, la boule unité fermée d'un espace normé est compacte si et seulement si l'espace est de dimension finie.`,
    references: [
      wp("Théorème de compacité de Riesz", "topic", "La boule unité fermée d'un espace vectoriel normé est compacte si et seulement si l'espace est de dimension finie."),
      wp("Espace de Hilbert", "topic", "Les espaces de Hilbert, leurs bases hilbertiennes et l'exemple de $\\ell^2$."),
    ],
  },
  {
    level: "L3",
    domain: "functional-analysis",
    statement: r`L'espace $C([0,1])$ des fonctions continues, muni de la norme $\|f\|_1 = \int_0^1 |f|$, est-il complet ?`,
    solution: r`Non.`,
    explanation: r`Les fonctions continues $f_n$ valant $0$ sur $[0, \frac12]$, $1$ sur $[\frac12 + \frac1n, 1]$ et affines entre les deux forment une suite de Cauchy pour $\|\cdot\|_1$. Sa limite dans $L^1$ est l'indicatrice de $]\frac12, 1]$, qui n'a pas de représentant continu : la suite ne converge pas dans $C([0,1])$.`,
    references: [
      wp("Espace complet", "topic", "Définition des espaces complets et exemples d'espaces normés qui ne le sont pas."),
      wp("Espace Lp", "topic", "L'espace $L^1$, complété de $C([0,1])$ pour la norme $\\|\\cdot\\|_1$."),
    ],
  },
  {
    level: "M1",
    domain: "functional-analysis",
    statement: r`Sur $\ell^2(\mathbb{N})$, l'opérateur de décalage à droite $S(x_0, x_1, \dots) = (0, x_0, x_1, \dots)$ a-t-il des valeurs propres ?`,
    solution: r`Non.`,
    explanation: r`Si $Sx = \lambda x$, la première coordonnée donne $\lambda x_0 = 0$, puis $\lambda x_{k+1} = x_k$. Si $\lambda \neq 0$, on obtient de proche en proche $x = 0$ ; si $\lambda = 0$, $Sx = 0$ entraîne $x = 0$ car $S$ est une isométrie. Pourtant, son spectre est le disque unité fermé.`,
    references: [
      wp("Opérateur de décalage", "question", "Les opérateurs de décalage (shift) sur $\\ell^2$, leurs valeurs propres et leur spectre."),
      wp("Spectre d'un opérateur linéaire", "topic", "La différence entre spectre et valeurs propres en dimension infinie."),
    ],
  },
  {
    level: "M1",
    domain: "functional-analysis",
    statement: r`Toutes les normes sur $\mathbb{R}[X]$ sont-elles équivalentes ?`,
    solution: r`Non.`,
    explanation: r`Pour $P = \sum a_k X^k$, posons $N_1(P) = \sum |a_k|$ et $N_\infty(P) = \max |a_k|$. Avec $P_n = 1 + X + \dots + X^n$, on a $N_1(P_n) = n + 1$ et $N_\infty(P_n) = 1$ : aucune constante $C$ ne vérifie $N_1 \leq C N_\infty$. L'équivalence des normes n'est garantie qu'en dimension finie.`,
    references: [
      wp("Norme équivalente", "topic", "Définition des normes équivalentes et théorème d'équivalence en dimension finie."),
      wp("Espace vectoriel normé", "topic", "Les espaces vectoriels normés et les phénomènes propres à la dimension infinie."),
    ],
  },
  {
    level: "L3",
    domain: "measure-and-integration",
    statement: r`Une fonction continue $f \in L^1(\mathbb{R})$ tend-elle nécessairement vers $0$ en $+\infty$ ?`,
    solution: r`Non.`,
    explanation: r`Plaçons en chaque entier $n \geq 2$ un « pic » triangulaire de hauteur $1$ et de base $\frac{1}{n^2}$, et $0$ ailleurs. La fonction obtenue est continue, d'intégrale $\sum \frac{1}{2n^2} < +\infty$, et vaut $1$ en chaque entier : elle ne tend pas vers $0$.`,
    references: [
      wp("Intégrale de Lebesgue", "topic", "Le cadre de l'intégrale de Lebesgue et de l'espace $L^1$."),
      wp("Espace Lp", "topic", "Les espaces $L^p$ et leurs propriétés ; l'intégrabilité n'impose aucune décroissance ponctuelle."),
    ],
  },
  {
    level: "L3",
    domain: "measure-and-integration",
    statement: r`L'ensemble triadique de Cantor est-il de mesure de Lebesgue nulle ? Est-il dénombrable ?`,
    solution: r`Il est de mesure nulle et non dénombrable.`,
    explanation: r`À l'étape $n$, il reste $2^n$ intervalles de longueur $3^{-n}$, de mesure totale $(2/3)^n \to 0$. Il est en bijection avec $\{0, 2\}^{\mathbb{N}}$ (développements en base $3$ sans chiffre $1$), qui a la puissance du continu.`,
    references: [
      wp("Ensemble de Cantor", "question", "La construction de l'ensemble triadique de Cantor, sa mesure nulle et son cardinal."),
      wp("Mesure de Lebesgue", "topic", "La mesure de Lebesgue sur $\\mathbb{R}$ et les ensembles négligeables."),
    ],
  },
  {
    level: "M1",
    domain: "measure-and-integration",
    statement: r`Si $f_n \to f$ dans $L^1([0,1])$, la suite $(f_n)$ converge-t-elle vers $f$ presque partout ?`,
    solution: r`Pas nécessairement ; mais une sous-suite converge presque partout.`,
    explanation: r`La « machine à écrire » parcourt $[0,1]$ par des indicatrices d'intervalles dyadiques de longueur $2^{-k}$ : elle tend vers $0$ dans $L^1$, mais en chaque point elle vaut $1$ une infinité de fois, donc ne converge nulle part. En revanche, la réciproque partielle de Riesz-Fischer donne une sous-suite convergeant presque partout.`,
    references: [
      wp("Convergence de variables aléatoires", "topic", "Les différents modes de convergence et leurs implications, avec des contre-exemples."),
      wp("Théorème de Riesz-Fischer", "topic", "La complétude de $L^p$ et l'extraction d'une sous-suite convergeant presque partout."),
    ],
  },
  {
    level: "L3",
    domain: "complex-analysis",
    statement: r`Calculer $\displaystyle\int_0^{+\infty} \frac{\sin x}{x}\,dx$ (intégrale impropre).`,
    solution: r`$\dfrac{\pi}{2}$`,
    explanation: r`On intègre $\frac{e^{iz}}{z}$ sur un demi-cercle indenté en $0$. Le grand arc donne une contribution nulle (lemme de Jordan) et le petit demi-cercle une contribution $-i\pi$. Il reste $\int_{-\infty}^{+\infty} \frac{\sin x}{x}\,dx = \pi$, puis la parité donne $\frac{\pi}{2}$.`,
    references: [
      wp("Intégrale de Dirichlet", "question", "Le calcul de $\\int_0^\\infty \\frac{\\sin x}{x} dx = \\frac{\\pi}{2}$ par plusieurs méthodes, dont les résidus."),
      wp("Lemme de Jordan", "topic", "Le lemme qui annule la contribution du grand arc de cercle."),
    ],
  },
  {
    level: "M1",
    domain: "complex-analysis",
    statement: r`Combien le polynôme $z^5 + 3z + 1$ a-t-il de zéros dans le disque ouvert $|z| < 1$ ?`,
    solution: r`Un seul.`,
    explanation: r`Sur le cercle $|z| = 1$, $|z^5 + 1| \leq 2 < 3 = |3z|$. Par le théorème de Rouché, $z^5 + 3z + 1$ a autant de zéros dans le disque que $3z$, c'est-à-dire un seul.`,
    references: [
      wp("Théorème de Rouché", "question", "Le théorème de Rouché et son usage pour compter les zéros d'un polynôme dans un disque."),
      wp("Principe de l'argument", "topic", "Le principe de l'argument, dont le théorème de Rouché est une conséquence."),
    ],
  },
  {
    level: "M1",
    domain: "complex-analysis",
    statement: r`Une fonction entière injective $f : \mathbb{C} \to \mathbb{C}$ est-elle forcément affine ?`,
    solution: r`Oui : $f(z) = az + b$ avec $a \neq 0$.`,
    explanation: r`Si $f$ n'était pas un polynôme, $g(z) = f(1/z)$ aurait une singularité essentielle en $0$ ; par Casorati-Weierstrass, $f(\{|z| > 1\})$ serait dense, et rencontrerait l'ouvert $f(\{|z| < 1\})$, contredisant l'injectivité. Donc $f$ est un polynôme, et un polynôme injectif de $\mathbb{C}$ est de degré $1$ : sinon $f - f(z_0)$ aurait plusieurs racines ou une racine multiple, ce qui contredit l'injectivité (théorème de l'application ouverte).`,
    references: [
      wp("Théorème de Weierstrass-Casorati", "topic", "Au voisinage d'une singularité essentielle, une fonction holomorphe prend des valeurs denses."),
      wp("Fonction entière", "topic", "Les fonctions entières, leurs singularités à l'infini et la caractérisation des polynômes."),
    ],
  },
  {
    level: "M1",
    domain: "probability",
    statement: r`Soit $(X_n)$ une suite i.i.d. de loi uniforme sur $[0,1]$. Quelle est la loi limite de $n \min(X_1, \dots, X_n)$ ?`,
    solution: r`La loi exponentielle de paramètre $1$.`,
    explanation: r`Pour $t \geq 0$ et $n > t$, $P(n \min_k X_k > t) = P(X_1 > t/n)^n = \left(1 - \frac{t}{n}\right)^n \to e^{-t}$. C'est la fonction de survie de la loi $\mathcal{E}(1)$ : convergence en loi.`,
    references: [
      wp("Convergence de variables aléatoires", "topic", "La convergence en loi et sa caractérisation par les fonctions de répartition."),
      wp("Loi exponentielle", "topic", "La loi exponentielle, limite classique des minima renormalisés."),
    ],
  },
  {
    level: "M1",
    domain: "probability",
    statement: r`La convergence en probabilité entraîne-t-elle la convergence presque sûre ?`,
    solution: r`Non.`,
    explanation: r`Soient $(X_n)$ indépendantes avec $P(X_n = 1) = \frac1n$ et $P(X_n = 0) = 1 - \frac1n$. Alors $X_n \to 0$ en probabilité, mais $\sum \frac1n = +\infty$ et le second lemme de Borel-Cantelli donne $X_n = 1$ infiniment souvent presque sûrement.`,
    references: [
      wp("Lemme de Borel-Cantelli", "question", "Les deux lemmes de Borel-Cantelli ; le second, pour des événements indépendants, fournit le contre-exemple."),
      wp("Convergence de variables aléatoires", "topic", "Les modes de convergence et le fait que la convergence en probabilité n'entraîne pas la convergence presque sûre."),
    ],
  },
  {
    level: "M1",
    domain: "probability",
    statement: r`La marche aléatoire simple symétrique sur $\mathbb{Z}$, partant de $0$, est-elle récurrente ?`,
    solution: r`Oui.`,
    explanation: r`$P(S_{2n} = 0) = \binom{2n}{n} 4^{-n} \sim \frac{1}{\sqrt{\pi n}}$ par Stirling. La série de ces probabilités diverge, donc le nombre moyen de retours en $0$ est infini, ce qui caractérise la récurrence.`,
    references: [
      wp("Marche aléatoire", "topic", "Les marches aléatoires sur $\\mathbb{Z}^d$ et le théorème de Pólya : récurrentes en dimension 1 et 2, transientes au-delà."),
      wp("Formule de Stirling", "topic", "L'équivalent de $n!$, qui donne celui de $\\binom{2n}{n}$."),
    ],
  },
  {
    level: "M1",
    domain: "rings-and-fields",
    statement: r`Quel est le groupe de Galois du polynôme $X^3 - 2$ sur $\mathbb{Q}$ ?`,
    solution: r`Le groupe symétrique $\mathfrak{S}_3$.`,
    explanation: r`Le corps de décomposition est $\mathbb{Q}(\sqrt[3]{2}, j)$. Il contient $\mathbb{Q}(\sqrt[3]2)$, de degré $3$, et $\mathbb{Q}(j)$, de degré $2$, donc il est de degré $6$. Le groupe de Galois s'injecte dans $\mathfrak{S}_3$ (il permute les trois racines) et a $6$ éléments : c'est $\mathfrak{S}_3$.`,
    references: [
      wp("Théorie de Galois", "topic", "Les groupes de Galois, la correspondance de Galois et des exemples, dont $X^3 - 2$."),
      wp("Corps de décomposition", "topic", "Le corps de décomposition d'un polynôme et son degré."),
    ],
  },
  {
    level: "M1",
    domain: "rings-and-fields",
    statement: r`Soit $p$ premier. Combien y a-t-il de polynômes unitaires irréductibles de degré $2$ sur $\mathbb{F}_p$ ?`,
    solution: r`$\dfrac{p^2 - p}{2}$`,
    explanation: r`Il y a $p^2$ polynômes unitaires de degré $2$. Les réductibles sont $(X - a)(X - b)$ : $p$ avec $a = b$ et $\binom{p}{2}$ avec $a \neq b$. Il reste $p^2 - p - \frac{p(p-1)}{2} = \frac{p(p-1)}{2}$.`,
    references: [
      wp("Corps fini", "topic", "La structure des corps finis et le dénombrement des polynômes irréductibles sur $\\mathbb{F}_p$."),
      wp("Polynôme irréductible", "topic", "Définition des polynômes irréductibles ; en degré 2 ou 3, irréductible équivaut à sans racine."),
    ],
  },
  {
    level: "L3",
    domain: "groups",
    statement: r`Combien le groupe alterné $\mathfrak{A}_5$ a-t-il de $5$-sous-groupes de Sylow ?`,
    solution: r`$6$`,
    explanation: r`$\mathfrak{A}_5$ contient les $24$ cycles de longueur $5$, qui sont ses éléments d'ordre $5$. Chaque $5$-Sylow est cyclique d'ordre $5$ et en contient $4$, et deux Sylow distincts n'ont que l'identité en commun : il y en a $24 / 4 = 6$.`,
    references: [
      wp("Groupe alterné", "topic", "Le groupe alterné $\\mathfrak{A}_n$ et la simplicité de $\\mathfrak{A}_5$."),
      wp("Théorèmes de Sylow", "topic", "Les sous-groupes de Sylow et les contraintes sur leur nombre."),
    ],
  },
  {
    level: "L3",
    domain: "topology",
    statement: r`Le cercle $S^1$ et le segment $[0,1]$ sont-ils homéomorphes ?`,
    solution: r`Non.`,
    explanation: r`Retirer un point intérieur, par exemple $\frac12$, déconnecte $[0,1]$. En revanche, $S^1$ privé de n'importe quel point reste connexe (il est homéomorphe à un intervalle ouvert). Un homéomorphisme préserverait cette propriété.`,
    references: [
      wp("Homéomorphisme", "topic", "Définition des homéomorphismes et des invariants topologiques utilisés pour distinguer deux espaces."),
      wp("Connexité (mathématiques)", "topic", "La connexité, invariant topologique au cœur de l'argument."),
    ],
  },
  {
    level: "L3",
    domain: "topology",
    statement: r`Un espace métrique compact est-il séparable ?`,
    solution: r`Oui.`,
    explanation: r`Pour chaque $n \geq 1$, la compacité donne un nombre fini de boules de rayon $\frac1n$ qui recouvrent l'espace. La réunion de leurs centres, pour tous les $n$, est dénombrable et dense.`,
    references: [
      wp("Espace séparable", "topic", "Définition des espaces séparables et exemples, dont les espaces métriques compacts."),
      wp("Espace compact", "topic", "La compacité et la précompacité des espaces métriques (recouvrements finis par des boules)."),
    ],
  },
  {
    level: "M1",
    domain: "odes",
    statement: r`Le problème de Cauchy $y' = \sqrt{|y|}$, $y(0) = 0$, a-t-il une unique solution sur $\mathbb{R}$ ?`,
    solution: r`Non.`,
    explanation: r`La fonction nulle est solution, mais aussi $y(x) = \frac{x^2}{4}$ pour $x \geq 0$ et $y(x) = 0$ pour $x < 0$. Le théorème de Cauchy-Lipschitz ne s'applique pas : $y \mapsto \sqrt{|y|}$ n'est pas lipschitzienne au voisinage de $0$.`,
    references: [
      wp("Théorème de Cauchy-Lipschitz", "topic", "Le théorème d'existence et d'unicité, et le rôle de l'hypothèse lipschitzienne."),
      wp("Théorème de Cauchy-Peano-Arzelà", "topic", "L'existence sans unicité pour un second membre seulement continu, avec ce type de contre-exemple."),
    ],
  },
  {
    level: "M1",
    domain: "geometry",
    statement: r`Combien de points compte le plan projectif $\mathbb{P}^2(\mathbb{F}_q)$ sur le corps fini à $q$ éléments ?`,
    solution: r`$q^2 + q + 1$`,
    explanation: r`Les points sont les droites vectorielles de $\mathbb{F}_q^3$. Il y a $q^3 - 1$ vecteurs non nuls, et chaque droite en contient $q - 1$. Il y a donc $\frac{q^3 - 1}{q - 1} = q^2 + q + 1$ points.`,
    references: [
      wp("Plan projectif", "topic", "Le plan projectif sur un corps, ses points et ses droites, et le cas des corps finis."),
      wp("Espace projectif", "topic", "Les espaces projectifs comme ensembles de droites vectorielles."),
    ],
  },
];
