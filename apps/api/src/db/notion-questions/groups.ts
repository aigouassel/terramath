import { exo7, wp } from "../references.ts";
import type { NotionQuestion } from "./define.ts";

const r = String.raw;

export const GROUPS_QUESTIONS: NotionQuestion[] = [
  // ── lagrange-theorem ──
  {
    notions: ["lagrange-theorem", "modular-arithmetic"],
    level: "L1-L2",
    domain: "groups",
    statement: r`Quel est le reste de la division euclidienne de $5^{2026}$ par $13$ ?`,
    solution: r`$12$`,
    explanation: r`Dans le groupe $(\mathbb{Z}/13\mathbb{Z})^\times$, d'ordre $12$, l'ordre de $\bar{5}$ divise $12$. Ici $5^2 = 25 \equiv -1 \pmod{13}$, donc $5^4 \equiv 1$ et $\bar{5}$ est d'ordre $4$. Comme $2026 = 4 \times 506 + 2$, $5^{2026} \equiv 5^2 \equiv -1 \equiv 12 \pmod{13}$.`,
    references: [
      wp("Théorème de Lagrange sur les groupes", "topic", "L'ordre d'un élément d'un groupe fini divise l'ordre du groupe, et ses conséquences arithmétiques (Fermat, Euler)."),
      wp("Petit théorème de Fermat", "question", "Pour $p$ premier ne divisant pas $a$, $a^{p-1} \\equiv 1 \\pmod p$ : ici $5^{12} \\equiv 1 \\pmod{13}$."),
    ],
  },
  {
    notions: ["lagrange-theorem"],
    level: "L1-L2",
    domain: "groups",
    statement: r`Le groupe alterné $\mathfrak{A}_4$, d'ordre $12$, possède-t-il un sous-groupe d'ordre $6$ ?`,
    solution: r`Non.`,
    explanation: r`Un sous-groupe $H$ d'ordre $6$ serait d'indice $2$, et contiendrait alors le carré de tout élément : si $g \notin H$ et $g^2 \notin H$, on aurait $g^2 \in gH$, donc $g \in H$. Or chacun des huit $3$-cycles est le carré d'un $3$-cycle : $H$ contiendrait au moins huit éléments. C'est le contre-exemple classique à la réciproque du théorème de Lagrange.`,
    references: [
      wp("Théorème de Lagrange sur les groupes", "topic", "Le théorème et la discussion de sa réciproque, fausse en général."),
      exo7("groupes", "Groupes (cours Exo7)", "Cours de L1-L2 : sous-groupes, ordre d'un élément, théorème de Lagrange."),
    ],
  },

  // ── sylow-theorems ──
  {
    notions: ["sylow-theorems"],
    level: "L3",
    domain: "groups",
    statement: r`Combien le groupe symétrique $\mathfrak{S}_4$ a-t-il de $3$-sous-groupes de Sylow ?`,
    solution: r`$4$`,
    explanation: r`$|\mathfrak{S}_4| = 24 = 2^3 \times 3$ : les $3$-Sylow sont d'ordre $3$, donc engendrés par un $3$-cycle. Il y a $8$ trois-cycles, et chaque sous-groupe d'ordre $3$ en contient deux : $n_3 = 4$. C'est cohérent avec $n_3 \equiv 1 \pmod 3$ et $n_3 \mid 8$.`,
    references: [
      wp("Théorèmes de Sylow", "topic", "Énoncés des théorèmes de Sylow : existence, conjugaison, et contraintes $n_p \\equiv 1 \\pmod p$ et $n_p \\mid m$."),
    ],
  },
  {
    notions: ["sylow-theorems"],
    level: "L3",
    domain: "groups",
    statement: r`Un groupe d'ordre $56$ peut-il être simple ?`,
    solution: r`Non.`,
    explanation: r`$56 = 2^3 \times 7$ et $n_7 \in \{1, 8\}$. Si $n_7 = 8$, les $7$-Sylow, d'ordre premier, se coupent trivialement et fournissent $8 \times 6 = 48$ éléments d'ordre $7$. Il reste $8$ éléments, qui forment nécessairement l'unique $2$-Sylow (d'ordre $8$), alors distingué. Dans tous les cas, un Sylow est distingué.`,
    references: [
      wp("Théorèmes de Sylow", "topic", "Les théorèmes de Sylow et leur usage pour montrer qu'un groupe d'ordre donné n'est pas simple."),
      wp("Groupe simple", "question", "Définition d'un groupe simple ; un sous-groupe de Sylow distingué, propre et non trivial, empêche la simplicité."),
    ],
  },

  // ── simple-groups ──
  {
    notions: ["simple-groups"],
    level: "M1",
    domain: "groups",
    statement: r`Combien le groupe alterné $\mathfrak{A}_5$ a-t-il de classes de conjugaison ?`,
    solution: r`$5$`,
    explanation: r`L'identité ($1$ élément), les $3$-cycles ($20$), les doubles transpositions ($15$), et les $5$-cycles, qui se scindent en deux classes de $12$ : le centralisateur d'un $5$-cycle dans $\mathfrak{S}_5$ est d'ordre $5$, contenu dans $\mathfrak{A}_5$. Ces cardinaux, $1 + 20 + 15 + 12 + 12 = 60$, sont à la base de la preuve de la simplicité de $\mathfrak{A}_5$.`,
    references: [
      wp("Groupe alterné", "topic", "Le groupe alterné, ses classes de conjugaison et sa simplicité pour $n \\ge 5$."),
      wp("Groupe simple", "question", "Les groupes simples, dont $\\mathfrak{A}_5$ est le plus petit exemple non abélien."),
    ],
  },
  {
    notions: ["simple-groups"],
    level: "M1",
    domain: "groups",
    statement: r`Un groupe d'ordre $48$ peut-il être simple ?`,
    solution: r`Non.`,
    explanation: r`$48 = 2^4 \times 3$ et $n_2 \in \{1, 3\}$. Si $n_2 = 1$, le $2$-Sylow est distingué. Si $n_2 = 3$, l'action par conjugaison sur les trois $2$-Sylow donne un morphisme non trivial $G \to \mathfrak{S}_3$, qui n'est pas injectif puisque $48 > 6$ : son noyau est un sous-groupe distingué propre et non trivial.`,
    references: [
      wp("Groupe simple", "topic", "Définition et exemples de groupes simples."),
      wp("Théorèmes de Sylow", "question", "Les contraintes sur $n_2$ et l'action par conjugaison sur les sous-groupes de Sylow."),
    ],
  },
  {
    notions: ["simple-groups"],
    level: "M1",
    domain: "groups",
    statement: r`Quel est le plus petit indice d'un sous-groupe propre du groupe alterné $\mathfrak{A}_6$, d'ordre $360$ ?`,
    solution: r`$6$`,
    explanation: r`Un sous-groupe $H$ d'indice $k \ge 2$ donne, par l'action de $\mathfrak{A}_6$ sur les $k$ classes à gauche, un morphisme non trivial $\mathfrak{A}_6 \to \mathfrak{S}_k$. Son noyau est un sous-groupe distingué propre ; comme $\mathfrak{A}_6$ est simple, il est trivial, et le morphisme est injectif : $360 \le k!$, donc $k \ge 6$ puisque $5! = 120$. L'indice $6$ est atteint par le stabilisateur d'un point, isomorphe à $\mathfrak{A}_5$.`,
    references: [
      wp("Groupe alterné", "topic", "Le groupe alterné et sa simplicité pour $n \\ge 5$."),
      wp("Groupe simple", "question", "Les groupes simples : un morphisme non trivial issu d'un groupe simple est injectif."),
    ],
    pending: true,
  },
];
