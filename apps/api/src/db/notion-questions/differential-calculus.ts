import { wp } from "../references.ts";
import type { NotionQuestion } from "./define.ts";

const r = String.raw;

export const DIFFERENTIAL_CALCULUS_QUESTIONS: NotionQuestion[] = [
  // ── hessian ──
  {
    notions: ["hessian", "critical-points"],
    level: "L1-L2",
    domain: "differential-calculus",
    statement: r`Pour quelles valeurs du réel $a$ le point $(0, 0)$ est-il un minimum local **strict** de $f(x, y) = x^2 + 2a\,xy + y^2$ ?`,
    solution: r`Pour $|a| < 1$.`,
    explanation: r`$(0, 0)$ est critique et la hessienne y vaut $\begin{pmatrix} 2 & 2a \\ 2a & 2 \end{pmatrix}$, avec $rt - s^2 = 4(1 - a^2)$ et $r = 2 > 0$. Si $|a| < 1$, elle est définie positive : minimum local strict. Si $|a| > 1$, $rt - s^2 < 0$ : point col. Si $|a| = 1$, $f(x, y) = (x \pm y)^2$ s'annule sur toute une droite : minimum, mais pas strict.`,
    references: [
      wp("Matrice hessienne", "topic", "Définition de la hessienne et son usage pour classer les points critiques (minimum, maximum, point selle)."),
      wp("Point selle", "question", "Le point col, cas où la hessienne a des valeurs propres de signes opposés, comme ici pour $|a| > 1$."),
    ],
  },
  {
    notions: ["hessian", "critical-points"],
    level: "L1-L2",
    domain: "differential-calculus",
    statement: r`La fonction $f(x, y) = x^2 - y^4$ a une hessienne $\begin{pmatrix} 2 & 0 \\ 0 & 0 \end{pmatrix}$ au point critique $(0, 0)$. Ce point est-il un extremum local de $f$ ?`,
    solution: r`Non.`,
    explanation: r`Le déterminant de la hessienne est nul : le critère d'ordre $2$ ne conclut pas, il faut revenir à $f$. Or $f(x, 0) = x^2 > 0$ pour $x \neq 0$ et $f(0, y) = -y^4 < 0$ pour $y \neq 0$ : $f$ prend des valeurs des deux signes dans tout voisinage de $(0, 0)$, où elle vaut $0$.`,
    references: [
      wp("Matrice hessienne", "topic", "Conditions du second ordre et leurs limites quand la hessienne n'est pas inversible."),
      wp("Point critique (mathématiques)", "topic", "Points critiques d'une fonction de plusieurs variables et classification par le second ordre."),
    ],
  },
  // ── implicit-function-theorem ──
  {
    notions: ["implicit-function-theorem"],
    level: "L3",
    domain: "differential-calculus",
    statement: r`L'équation $x\,e^{y} + y = 1$ définit, au voisinage du point $(1, 0)$, $y$ comme fonction $C^1$ de $x$ : $y = \varphi(x)$. Que vaut $\varphi'(1)$ ?`,
    solution: r`$\varphi'(1) = -\dfrac{1}{2}$`,
    explanation: r`Avec $f(x, y) = x e^y + y - 1$ : $f(1, 0) = 0$, $\frac{\partial f}{\partial y}(1, 0) = 1 \cdot e^0 + 1 = 2 \neq 0$ et $\frac{\partial f}{\partial x}(1, 0) = e^0 = 1$. Le théorème des fonctions implicites donne $\varphi'(1) = -\frac{1}{2}$.`,
    references: [
      wp("Théorème des fonctions implicites", "topic", "Énoncé du théorème et formule de la dérivée de la fonction implicite."),
    ],
  },
  {
    notions: ["implicit-function-theorem"],
    level: "L3",
    domain: "differential-calculus",
    statement: r`L'équation $\sin(xy) + x + y = 0$ définit, au voisinage de $(0, 0)$, $y = \varphi(x)$ avec $\varphi(0) = 0$. Donner le développement limité de $\varphi$ à l'ordre $2$ en $0$.`,
    solution: r`$\varphi(x) = -x + x^2 + o(x^2)$`,
    explanation: r`$f(x, y) = \sin(xy) + x + y$ vérifie $\frac{\partial f}{\partial y}(0, 0) = 1 \neq 0$. Dériver $f(x, \varphi(x)) = 0$ donne $\cos(x\varphi)(\varphi + x\varphi') + 1 + \varphi' = 0$, d'où $\varphi'(0) = -1$. En dérivant encore et en évaluant en $0$ : $2\varphi'(0) + \varphi''(0) = 0$, d'où $\varphi''(0) = 2$, et le terme d'ordre $2$ vaut $\frac{\varphi''(0)}{2} x^2 = x^2$.`,
    references: [
      wp("Théorème des fonctions implicites", "topic", "Existence et régularité de la fonction implicite, qui est $C^\\infty$ quand l'équation l'est."),
      wp("Développement limité", "topic", "Formule de Taylor-Young, qui donne le développement à partir des dérivées en $0$."),
    ],
  },
  // ── submanifolds ──
  {
    notions: ["submanifolds"],
    level: "M1",
    domain: "differential-calculus",
    statement: r`Quelle est la dimension de la sous-variété $O_n(\mathbb{R})$ de $\mathcal{M}_n(\mathbb{R})$, et quel est son espace tangent en $I_n$ ?`,
    solution: r`Dimension $\dfrac{n(n-1)}{2}$ ; l'espace tangent en $I_n$ est l'espace des matrices antisymétriques.`,
    explanation: r`$O_n(\mathbb{R}) = g^{-1}(I_n)$ avec $g(M) = M^T M$, à valeurs dans les matrices symétriques (dimension $\frac{n(n+1)}{2}$), et $I_n$ est valeur régulière : $Dg(M)\, H = M^T H + H^T M$ est surjective sur $O_n(\mathbb{R})$. La dimension vaut $n^2 - \frac{n(n+1)}{2} = \frac{n(n-1)}{2}$, et $T_{I_n} = \ker Dg(I_n) = \{ H : H + H^T = 0 \}$.`,
    references: [
      wp("Sous-variété", "topic", "Définitions équivalentes d'une sous-variété de $\\mathbb{R}^n$ et espace tangent."),
      wp("Groupe orthogonal", "question", "Le groupe $O_n(\\mathbb{R})$, groupe de Lie de dimension $n(n-1)/2$ dont l'algèbre de Lie est celle des matrices antisymétriques."),
    ],
  },
  {
    notions: ["submanifolds"],
    level: "M1",
    domain: "differential-calculus",
    statement: r`Pour quelles valeurs du réel $c$ l'ensemble $M_c = \{ (x, y, z) \in \mathbb{R}^3 : x^2 + y^2 - z^2 = c \}$ est-il une sous-variété de $\mathbb{R}^3$ ?`,
    solution: r`Pour $c \neq 0$.`,
    explanation: r`Avec $g(x, y, z) = x^2 + y^2 - z^2$, $\nabla g = 2(x, y, -z)$ ne s'annule qu'à l'origine, qui appartient à $M_c$ si et seulement si $c = 0$. Pour $c \neq 0$, $c$ est valeur régulière et $M_c$ (un hyperboloïde, non vide) est une sous-variété de dimension $2$. Pour $c = 0$, $M_0$ est un cône : en son sommet, les directions de ses droites sont tangentes et engendrent $\mathbb{R}^3$ : une sous-variété y serait de dimension $3$, donc contiendrait un voisinage de l'origine, ce que le cône ne fait pas.`,
    references: [
      wp("Valeur régulière", "topic", "Valeurs régulières d'une application différentiable et théorème des submersions : la préimage d'une valeur régulière est une sous-variété."),
      wp("Hyperboloïde", "question", "Les hyperboloïdes à une nappe ($c > 0$) et à deux nappes ($c < 0$), séparés par le cône asymptote ($c = 0$)."),
    ],
  },
];
