import { wp } from "../references.ts";
import type { NotionQuestion } from "./define.ts";

const r = String.raw;

export const COMBINATORICS_QUESTIONS: NotionQuestion[] = [
  {
    level: "L1-L2",
    domain: "combinatorics",
    notions: ["inclusion-exclusion"],
    statement: r`Combien de mots de longueur $5$ sur l'alphabet $\{a, b, c, d\}$ contiennent chacune des quatre lettres au moins une fois ?`,
    solution: r`$240$`,
    explanation: r`Soit $A_\ell$ l'ensemble des mots sans la lettre $\ell$ : un mot qui évite $k$ lettres fixées s'écrit avec les $4 - k$ autres, il y en a $(4 - k)^5$. La forme complémentaire du crible donne $4^5 - 4 \times 3^5 + 6 \times 2^5 - 4 \times 1^5 + 0 = 1024 - 972 + 192 - 4 = 240$. Contrôle : une lettre apparaît deux fois, d'où $4 \times \binom{5}{2} \times 3! = 240$.`,
    references: [
      wp("Principe d'inclusion-exclusion", "topic", "La formule du crible et sa forme complémentaire, avec l'application au dénombrement des surjections."),
      wp("Surjection", "question", "Un mot de longueur $5$ qui utilise les quatre lettres est une surjection de $\\{1, \\dots, 5\\}$ sur l'alphabet."),
    ],
  },
  {
    level: "L1-L2",
    domain: "combinatorics",
    notions: ["inclusion-exclusion", "euler-totient"],
    statement: r`Combien d'entiers compris entre $1$ et $210$ sont premiers avec $210$ ?`,
    solution: r`$48$`,
    explanation: r`$210 = 2 \times 3 \times 5 \times 7$. Un entier est premier avec $210$ s'il n'est multiple d'aucun de ces quatre premiers ; par inclusion-exclusion, leur nombre est $210\left(1 - \frac{1}{2}\right)\left(1 - \frac{1}{3}\right)\left(1 - \frac{1}{5}\right)\left(1 - \frac{1}{7}\right) = 1 \times 2 \times 4 \times 6 = 48$.`,
    references: [
      wp("Indicatrice d'Euler", "topic", "La formule $\\varphi(n) = n \\prod_{p \\mid n} \\left(1 - \\frac{1}{p}\\right)$, qui se démontre par le principe d'inclusion-exclusion."),
      wp("Principe d'inclusion-exclusion", "topic", "Le crible de Poincaré, appliqué ici aux multiples de $2$, $3$, $5$ et $7$."),
    ],
  },
  {
    level: "L3",
    domain: "combinatorics",
    notions: ["generating-series"],
    statement: r`De combien de façons peut-on payer $10$ euros avec des pièces de $1$ et $2$ euros et des billets de $5$ euros, sans tenir compte de l'ordre ?`,
    solution: r`$10$`,
    explanation: r`C'est le coefficient de $x^{10}$ dans $\frac{1}{(1 - x)(1 - x^2)(1 - x^5)}$. Le coefficient de $x^m$ dans $\frac{1}{(1 - x)(1 - x^2)}$ vaut $\lfloor m/2 \rfloor + 1$ ; selon le nombre de billets ($0$, $1$ ou $2$), il reste $m = 10$, $5$ ou $0$ euros à payer en pièces, d'où $6 + 3 + 1 = 10$.`,
    references: [
      wp("Série génératrice", "topic", "Définition des séries génératrices et leur usage en dénombrement : un produit de séries code une décomposition en morceaux indépendants."),
    ],
  },
  {
    level: "L3",
    domain: "combinatorics",
    notions: ["generating-series"],
    statement: r`À l'aide de sa série génératrice, déterminer le terme général de la suite définie par $a_0 = 1$ et $a_{n+1} = 3a_n + 2^n$ pour $n \geq 0$.`,
    solution: r`$a_n = 2 \cdot 3^n - 2^n$`,
    explanation: r`Avec $A(x) = \sum a_n x^n$, la récurrence donne $A(x) - 1 = 3xA(x) + \frac{x}{1 - 2x}$, d'où $A(x) = \frac{1 - x}{(1 - 3x)(1 - 2x)} = \frac{2}{1 - 3x} - \frac{1}{1 - 2x}$. On lit $a_n = 2 \cdot 3^n - 2^n$ ; contrôle : $a_1 = 4$ et $a_2 = 14$.`,
    references: [
      wp("Série génératrice", "topic", "Traduction d'une récurrence linéaire en équation sur la série génératrice, puis décomposition en éléments simples."),
      wp("Suite récurrente linéaire", "topic", "Les suites récurrentes linéaires à coefficients constants et la forme de leur terme général."),
    ],
  },
  {
    level: "M1",
    domain: "combinatorics",
    notions: ["probabilistic-method"],
    statement: r`Pour un hypergraphe $10$-uniforme (toutes les arêtes ont $10$ sommets), quel est le plus grand nombre d'arêtes $m$ pour lequel la borne de l'union, appliquée à une coloration aléatoire uniforme des sommets en deux couleurs, garantit l'existence d'une coloration sans arête monochrome ?`,
    solution: r`$m = 511$`,
    explanation: r`Une arête donnée est monochrome avec probabilité $2 \cdot 2^{-10} = 2^{-9}$. La borne de l'union conclut si $m \cdot 2^{-9} < 1$, c'est-à-dire $m < 512$ : le plus grand $m$ est $511 = 2^9 - 1$.`,
    references: [
      wp("Méthode probabiliste", "topic", "Le principe : montrer qu'un objet aléatoire a la propriété voulue avec une probabilité strictement positive."),
      wp("Hypergraphe", "topic", "Définition des hypergraphes et des hypergraphes uniformes."),
    ],
  },
  {
    level: "M1",
    domain: "combinatorics",
    notions: ["probabilistic-method"],
    statement: r`On colorie chaque arête du graphe complet $K_{10}$ en rouge ou en bleu, uniformément et indépendamment. Quelle est l'espérance du nombre de triangles monochromes ? Qu'en déduit-on ?`,
    solution: r`$30$ ; il existe donc une coloration de $K_{10}$ avec au plus $30$ triangles monochromes.`,
    explanation: r`Chacun des $\binom{10}{3} = 120$ triangles est monochrome avec probabilité $2 \cdot 2^{-3} = \frac{1}{4}$. Par linéarité de l'espérance (sans indépendance), le nombre moyen de triangles monochromes est $\frac{120}{4} = 30$, et une coloration au moins fait aussi bien que la moyenne.`,
    references: [
      wp("Méthode probabiliste", "topic", "L'argument par l'espérance : une variable aléatoire prend au moins une fois une valeur inférieure ou égale à sa moyenne."),
      wp("Espérance mathématique", "topic", "La linéarité de l'espérance, valable sans hypothèse d'indépendance."),
    ],
  },
];
