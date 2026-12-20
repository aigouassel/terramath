import type { QuestionNotions } from "@terramath/domain/study";

/*
 * The notions each bank question works on, by question id. Ids are the same on dev and main
 * (`db:copy-bank` keeps them). The comment recalls the statement.
 */
export const QUESTION_NOTIONS: QuestionNotions = {
  // ───────────────────────────── L1–L2 ─────────────────────────────
  "30e01bc1-1dfe-4e8d-b831-6083c1e2b0da": ["taylor-expansions"], // lim (sin x − x)/x³
  "42269eb8-b3b3-43bd-a72b-04e844bc1034": ["intermediate-value-theorem"], // point fixe de f : [0,1] → [0,1]
  "d93f031d-d7d5-459e-ae22-f68993929bce": ["uniform-continuity", "rolle-mean-value"], // dérivée bornée ⇒ unif. continue ?
  "eeea2cee-c733-44c4-bc32-cb9872f69405": ["riemann-sums"], // Σ 1/(n+k)
  "84977b14-4b4a-4d11-9d81-7110578099ec": ["nilpotent-endomorphisms", "rank-nullity"], // A² = 0, rang maximal
  "e78134b4-ed5d-479d-9f87-dccfc9cdfadb": ["matrix-powers-binomial", "nilpotent-endomorphisms"], // Aⁿ, A = [[1,1],[0,1]]
  "1d24faec-054a-4584-b27a-f211ef7dc1a1": ["linear-independence", "determinant"], // base de ℝ³ ?
  "1b0db9cf-e225-473b-96f8-f9080b969a90": ["projectors", "trace"], // A² = A : trace et rang
  "d94afc21-e582-4dd8-aba8-897134078d01": ["modular-arithmetic"], // chiffre des unités de 7²⁰²⁶
  "5138c19d-762a-48df-9bef-6f0e3bbd36cd": ["modular-arithmetic", "divisibility"], // 6 | n³ − n
  "4bf148e1-5856-41a4-9dcd-2da5be090271": ["modular-arithmetic", "fermat-little-theorem"], // 2¹⁰⁰ mod 7
  "b40a95b4-6a2a-4d1d-9dae-d135109f70e0": ["critical-points", "hessian"], // points critiques de x² + xy + y² − 3x
  "b6ab1d42-919c-4bae-8e0d-dc2bc66e94e9": ["usual-discrete-laws", "expectation-variance"], // E[X], loi géométrique
  "d253a673-9268-4fe3-a69a-271bdfa080ea": ["conditional-probability"], // trois piles sachant au moins un
  "d4363749-de9d-4caa-afa8-b18fa7f804cd": ["vandermonde-identity"], // Σ C(n,k)²
  "6e54ecec-f52b-465a-8cfc-d051a199c413": ["multinomial-coefficients"], // anagrammes de MISSISSIPPI
  "73a53faf-0820-4757-a2e1-10e5335bed47": ["determinant-area"], // aire d'un triangle
  "503734cd-a8ba-4a6a-8fc1-21a0a978a3e5": ["functional-equations-to-odes", "second-order-constant-coefficients"], // f'(x) = f(−x)
  "c5566d89-a53a-4211-a108-7345c2486b3d": ["first-order-linear-odes", "variation-of-constants"], // y' + 2y = e^{−2x}
  "64a5f11c-72e5-4528-b90b-d8d2814f743e": ["second-order-constant-coefficients"], // y'' − 3y' + 2y = 0
  "162f2992-5838-47cc-a581-e94fa96d8dd5": ["bertrand-series", "series-integral-comparison"], // Σ 1/(n ln n)
  "994e5f54-c65f-4287-8a1b-992bd57100d4": ["telescoping-series"], // Σ 1/(n(n+1))
  "b1d8b464-8de3-4db5-8eb8-6ec3df71038f": ["positive-series-comparison", "riemann-series"], // Σ sin(1/n²)
  "43c4438d-88c1-4fcc-9db8-a6492445e8c0": ["ratio-test"], // Σ n!/nⁿ
  "763fa7fd-67ff-46f8-ac25-5a829bb0770d": ["multivariable-continuity", "polar-coordinates"], // xy/(x² + y²) continue en 0 ?
  "c57e6459-bf87-46f6-96ce-ee6dac3bd4ec": ["asymptotic-expansion-of-terms", "alternating-series"], // Σ (−1)ⁿ/(√n + (−1)ⁿ)

  // ───────────────────────────── L3 ─────────────────────────────
  "03ae8a53-4379-45ad-bd67-ca35f4b28bf7": ["p-groups"], // groupe d'ordre p²
  "e89a6e2c-3aa6-40d8-9221-127989b15e61": ["sylow-theorems"], // groupe d'ordre 15
  "b23e30e7-3261-464e-a69a-dd638c7e9a58": ["unit-group-mod-n"], // (ℤ/8ℤ)^× cyclique ?
  "66b7ef9c-d449-48b6-bb1a-33a25a216b3e": ["gaussian-integers", "principal-ideal-domains"], // ℤ[i] principal ?
  "0d693654-1d85-4f77-8745-bfaf0a8c42bd": ["irreducible-polynomials"], // X³ − 2 irréductible sur ℚ
  "ea8752f9-fb3a-46df-bade-80b35340eac9": ["tower-law"], // [ℚ(√2, √3) : ℚ]
  "53baf070-79a8-4488-a466-9088ce898d3b": ["quadratic-residues"], // x² ≡ −1 (mod p)
  "b2378486-5f7c-493a-a154-2bac3be7d3c2": ["connectedness"], // parties ouvertes et fermées de ℝ
  "527b437c-b1ad-415b-8030-afb61ddb4098": ["matrix-groups-topology", "compact-subsets-rn"], // Oₙ(ℝ) compact ?
  "113e4031-bd48-4369-af3f-82602324e560": ["connectedness", "induced-product-topology"], // ℚ connexe ?
  "982856c8-d1cc-46e6-9ab8-5db796a6aa6b": ["matrix-groups-topology", "connectedness"], // GLₙ(ℝ) connexe ?
  "88eeb974-a3c4-44fb-9cd2-f63f04826c44": ["differentials-of-matrix-maps", "differential-of-a-map"], // différentielle de A ↦ A²
  "9529c653-247a-43e8-841f-02d1ab8d4d08": ["differentials-of-matrix-maps"], // différentielle de det en Iₙ
  "983a247f-fc44-4f71-9744-0d94dcf25de5": ["real-integrals-by-residues"], // ∫ dx/(1 + x⁴)
  "8ae5ef26-b1a9-49fd-a4bd-f4d62e24b9b4": ["residue-theorem"], // ∮ dz/(z² + 1) sur |z| = 2
  "b46249bb-005c-4a47-8c68-194f6e02fd94": ["liouville-theorem"], // f entière, |f(z)| ≤ 1 + |z|
  "ac6041a6-4963-4508-922e-a7ab08522e64": ["dominated-convergence"], // lim ∫ (1 + x/n)^{−n}
  "3448c97c-2b6b-45b4-b8c9-34587b69bdad": ["gaussian-integral", "fubini-tonelli"], // ∫ e^{−x²}
  "a6e9fd8b-843f-4ef8-9cda-2b54a3878890": ["min-max-of-independent", "usual-continuous-laws"], // min de deux exponentielles
  "1e0e41cc-33b8-4d55-8882-705ff8a63ec7": ["sylow-theorems", "alternating-group"], // 5-Sylow de A₅
  "25e024fc-337f-43f4-8a96-d72c57731343": ["trigonalization"], // diag(−1, −1) et diag(−1, −2) carrés dans M₂(ℝ) ?
  "352ef519-2696-4718-8dd0-7028e16a861e": ["banach-spaces"], // C([0,1]), ‖·‖₁ complet ?
  "8585f19d-41e6-43af-892c-c59441f55d92": ["real-integrals-by-residues", "jordan-lemma"], // ∫ sin x / x
  "9212e396-999d-43dd-b1c5-aceb123bce7c": ["annihilating-polynomials"], // A³ = A + I ⇒ det > 0 ?
  "9753ea0c-8dbc-4ff7-b9a8-5c7887771c0f": ["conjugacy-in-symmetric-group"], // éléments d'ordre 2 de S₄
  "9ef4f9b0-cbd4-44cf-ac59-8a238b71f1c9": ["lebesgue-integral"], // f continue intégrable tend vers 0 ?
  "aedaf410-e069-4fb0-b323-afd6918e79fa": ["jordan-reduction"], // A semblable à sa transposée ?
  "c56cd5a8-c976-4e13-9893-b0c69ee8e3ad": ["lebesgue-measure", "density-separability"], // ouvert dense de petite mesure
  "ceadd266-12df-4f5e-9a2c-4797fa4d3dc6": ["cantor-set"], // ensemble de Cantor
  "e1308097-4e1a-482b-a5ab-029e249086a9": ["density-separability", "compactness"], // compact métrique séparable ?
  "ed30fec5-1659-4aaa-8047-15d9f89ce47e": ["connectedness", "topological-continuity"], // S¹ et [0,1] homéomorphes ?
  "fb54919a-72d7-4ed5-a2c0-c39c545badf4": ["usual-continuous-laws"], // E[X⁴], X normale

  // ───────────────────────────── M1 ─────────────────────────────
  "84d9dfc1-229b-40fd-83da-f4a9e4080042": ["galois-group-of-polynomial"], // groupe de Galois de X³ − 2
  "ff32f8fd-7dc9-45b6-a4c9-f92881351781": ["rouche-theorem"], // zéros de z⁵ + 3z + 1 dans |z| < 1
  "dc45c1f9-7074-4d5c-baa4-84343200c445": ["essential-singularities"], // entière injective ⇒ affine ?
  "491289de-df22-4cbe-bbf2-d04250929d42": ["modes-of-convergence"], // L¹ ⇒ presque partout ?
  "95b3516f-e3cd-4b71-a522-23f614e20e3e": ["weak-convergence", "hilbert-bases"], // (eₙ) dans ℓ²
  "bfce6850-4770-4370-a4d0-788a2547359d": ["infinite-dimension"], // normes sur ℝ[X]
  "87c985b0-a89e-4acc-9960-8b3b132b2632": ["infinite-dimension", "sequence-spaces"], // boule unité de ℓ² compacte ?
  "6150f111-66d8-4b18-99f7-d3191d661506": ["shift-operators", "operator-spectrum"], // décalage à droite : valeurs propres ?
  "be2d1e65-a0dd-40d1-857e-3a2fe588e278": ["convergence-in-probability"], // en probabilité ⇒ presque sûre ?
  "21aee024-7f01-4849-af33-a54324b7ffb7": ["random-walks", "recurrence-transience"], // marche simple sur ℤ récurrente ?
  "aff40035-bfab-4aba-b914-5b00955fc149": ["projective-geometry-finite-fields"], // points de ℙ²(𝔽_q)
  "7cbf120c-ad87-41db-8fa4-491c48cc1019": ["counting-irreducible-polynomials"], // irréductibles de degré 2 sur 𝔽ₚ
  "9e9921e5-1f85-4a6f-abe4-3f82bbf9f882": ["characteristic-functions"], // moyenne de lois de Cauchy
  "a5895897-8e49-4705-85ad-c4683531c234": ["convergence-in-law"], // n min(X₁, …, Xₙ)
  "bd3e53ec-a527-4c41-9be1-26da0c156304": ["peano-theorem"], // y' = √|y|, y(0) = 0
  "c2d8a042-b702-4d0f-bf25-afb471aacd0c": ["tychonoff-theorem"], // {0,1}^[0,1] compact ? séquentiellement compact ?
};
