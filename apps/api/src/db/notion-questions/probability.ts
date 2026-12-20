import { wp } from "../references.ts";
import type { NotionQuestion } from "./define.ts";

const r = String.raw;

export const PROBABILITY_QUESTIONS: NotionQuestion[] = [
  {
    level: "L1-L2",
    domain: "probability",
    notions: ["conditional-probability"],
    statement: r`Une urne contient $3$ boules blanches et $2$ noires. On tire une boule, on la remet avec une boule supplémentaire de la même couleur, puis on tire une deuxième boule. Sachant que la deuxième boule est blanche, quelle est la probabilité que la première l'ait été ?`,
    solution: r`$\dfrac{2}{3}$`,
    explanation: r`Avec $B_k$ « la $k$-ième boule est blanche » : $P(B_1 \cap B_2) = \frac{3}{5} \cdot \frac{4}{6} = \frac{2}{5}$ et $P(\overline{B_1} \cap B_2) = \frac{2}{5} \cdot \frac{3}{6} = \frac{1}{5}$. Par les probabilités totales, $P(B_2) = \frac{3}{5}$, et Bayes donne $P(B_1 \mid B_2) = \frac{2/5}{3/5} = \frac{2}{3}$.`,
    references: [
      wp("Théorème de Bayes", "topic", "La formule de Bayes, qui inverse un conditionnement à l'aide de la formule des probabilités totales."),
      wp("Urne de Pólya", "question", "Le modèle d'urne où l'on remet la boule tirée avec une boule de même couleur ; la proportion de blanches y est une martingale, d'où $P(B_2) = P(B_1) = \\frac{3}{5}$."),
    ],
  },
  {
    level: "L1-L2",
    domain: "probability",
    notions: ["conditional-probability"],
    statement: r`Une maladie touche une personne sur $1\,000$. Un test est positif chez $99\,\%$ des malades et chez $2\,\%$ des personnes saines. Quelle est la probabilité qu'une personne dont le test est positif soit malade ?`,
    solution: r`$\dfrac{11}{233} \approx 4{,}7\,\%$`,
    explanation: r`Avec $M$ « malade » et $T$ « test positif », les probabilités totales donnent $P(T) = 0{,}99 \times 0{,}001 + 0{,}02 \times 0{,}999 = 0{,}02097$, et Bayes $P(M \mid T) = \frac{0{,}00099}{0{,}02097} = \frac{99}{2097} = \frac{11}{233}$. Les faux positifs, issus d'une population saine mille fois plus nombreuse, dominent.`,
    references: [
      wp("Théorème de Bayes", "topic", "Énoncé de la formule de Bayes et son application classique aux tests de dépistage."),
      wp("Probabilité conditionnelle", "topic", "Définition de $P(A \\mid B)$ et formule des probabilités totales."),
    ],
  },
  {
    level: "L3",
    domain: "probability",
    notions: ["continuous-random-variables"],
    statement: r`Pour quelle valeur de $c$ la fonction $f(x) = c\,x(1 - x)$ sur $[0, 1]$, nulle ailleurs, est-elle une densité de probabilité ? Quelle est alors la variance d'une variable $X$ de densité $f$ ?`,
    solution: r`$c = 6$ et $V(X) = \dfrac{1}{20}$.`,
    explanation: r`$\int_0^1 x(1 - x)\,dx = \frac{1}{2} - \frac{1}{3} = \frac{1}{6}$, donc $c = 6$ (et $f \geq 0$). Par symétrie de $f$ autour de $\frac{1}{2}$, $E[X] = \frac{1}{2}$. Par transfert, $E[X^2] = 6\int_0^1 x^3(1 - x)\,dx = 6\left(\frac{1}{4} - \frac{1}{5}\right) = \frac{3}{10}$, d'où $V(X) = \frac{3}{10} - \frac{1}{4} = \frac{1}{20}$.`,
    references: [
      wp("Densité de probabilité", "topic", "Définition d'une densité, normalisation et calcul des moments par intégration."),
      wp("Loi bêta", "question", "$f$ est la densité de la loi bêta de paramètres $(2, 2)$, de variance $\\frac{\\alpha\\beta}{(\\alpha + \\beta)^2(\\alpha + \\beta + 1)} = \\frac{1}{20}$."),
    ],
  },
  {
    level: "L3",
    domain: "probability",
    notions: ["continuous-random-variables"],
    statement: r`Soit $U$ de loi uniforme sur $]0, 1[$ et $Y = \dfrac{1}{U}$. Quelle est la densité de $Y$ ? $Y$ admet-elle une espérance ?`,
    solution: r`$f_Y(y) = \dfrac{1}{y^2}$ pour $y > 1$, $0$ sinon ; $Y$ n'a pas d'espérance.`,
    explanation: r`$Y$ prend ses valeurs dans $]1, +\infty[$. Pour $y > 1$, $F_Y(y) = P(U \geq \frac{1}{y}) = 1 - \frac{1}{y}$, d'où $f_Y(y) = \frac{1}{y^2}$. Comme $\int_1^{+\infty} y \cdot \frac{dy}{y^2} = +\infty$, $Y$ n'admet pas d'espérance (de même, $E[1/U] = \int_0^1 \frac{du}{u} = +\infty$ par transfert).`,
    references: [
      wp("Densité de probabilité", "topic", "Densité et fonction de répartition, et lien entre les deux par dérivation."),
      wp("Espérance mathématique", "topic", "Définition de l'espérance d'une variable à densité, qui exige la convergence absolue de l'intégrale."),
    ],
  },
  {
    level: "M1",
    domain: "probability",
    notions: ["central-limit-theorem"],
    statement: r`Déterminer $\displaystyle\lim_{n \to +\infty} e^{-n} \sum_{k=0}^{n} \frac{n^k}{k!}$.`,
    solution: r`$\dfrac{1}{2}$`,
    explanation: r`La somme vaut $P(S_n \leq n)$, où $S_n$ suit la loi de Poisson de paramètre $n$, qui est la loi d'une somme de $n$ variables indépendantes de loi de Poisson de paramètre $1$ (espérance et variance $1$). Par le théorème central limite, $P(S_n \leq n) = P\left(\frac{S_n - n}{\sqrt{n}} \leq 0\right) \to \Phi(0) = \frac{1}{2}$.`,
    references: [
      wp("Théorème central limite", "topic", "Énoncé du théorème pour une suite de variables indépendantes de même loi de variance finie."),
      wp("Loi de Poisson", "topic", "La loi de Poisson, son espérance et sa variance, et la stabilité par somme de variables indépendantes."),
    ],
  },
  {
    level: "M1",
    domain: "probability",
    notions: ["central-limit-theorem"],
    statement: r`D'après le théorème central limite (en prenant $\Phi(1{,}96) = 0{,}975$), combien de fois faut-il lancer une pièce équilibrée pour que la fréquence de piles soit comprise entre $0{,}49$ et $0{,}51$ avec une probabilité d'environ $95\,\%$ ?`,
    solution: r`$n = 9\,604$`,
    explanation: r`La fréquence $\overline{X}_n$ a pour espérance $\frac{1}{2}$ et pour écart type $\frac{\sigma}{\sqrt{n}}$ avec $\sigma = \frac{1}{2}$. Par le théorème central limite, $P\left(|\overline{X}_n - \frac{1}{2}| \leq 1{,}96\frac{\sigma}{\sqrt{n}}\right) \approx 0{,}95$. On veut $1{,}96 \times \frac{1}{2\sqrt{n}} = 0{,}01$, soit $\sqrt{n} = 98$ et $n = 9\,604$.`,
    references: [
      wp("Théorème central limite", "topic", "Le théorème et son usage pour approcher la loi d'une moyenne empirique."),
      wp("Intervalle de confiance", "question", "Les intervalles de confiance asymptotiques, de demi-largeur $1{,}96\\,\\sigma/\\sqrt{n}$ au niveau $95\\,\\%$."),
    ],
  },
];
