import { ApiError } from "@terramath/sdk";
import {
  ANTHROPIC_KEY_ERRORS,
  STUDENT_ERRORS,
  DISCOVERY_ERRORS,
  DRAW_ERRORS,
  EXERCISE_ERRORS,
  NOTION_ERRORS,
  QUIZ_ERRORS,
  TUTORING_ERRORS,
  type Domain,
  type GenerationFailure,
  type Level,
  type SheetKind,
} from "@terramath/sdk";

/*
 * French display labels for the stable English keys of the data contract.
 * The only place where domain values become user-facing text.
 */

export const DOMAIN_LABELS: Record<Domain, string> = {
  "real-analysis": "analyse réelle",
  "linear-algebra": "algèbre linéaire",
  groups: "groupes",
  "rings-and-fields": "anneaux et corps",
  "number-theory": "arithmétique",
  topology: "topologie",
  "differential-calculus": "calcul différentiel",
  "complex-analysis": "analyse complexe",
  "measure-and-integration": "mesure et intégration",
  "functional-analysis": "analyse fonctionnelle",
  probability: "probabilités",
  combinatorics: "combinatoire",
  geometry: "géométrie",
  odes: "EDO",
  series: "séries",
  "algebraic-geometry": "géométrie algébrique",
  pdes: "EDP",
  "stochastic-calculus": "calcul stochastique",
};

/** A domain inside a sentence, with its article: "Tu travailles les probabilités en ce moment ?". */
export const DOMAIN_LABELS_WITH_ARTICLE: Record<Domain, string> = {
  "real-analysis": "l'analyse réelle",
  "linear-algebra": "l'algèbre linéaire",
  groups: "les groupes",
  "rings-and-fields": "les anneaux et les corps",
  "number-theory": "l'arithmétique",
  topology: "la topologie",
  "differential-calculus": "le calcul différentiel",
  "complex-analysis": "l'analyse complexe",
  "measure-and-integration": "la mesure et l'intégration",
  "functional-analysis": "l'analyse fonctionnelle",
  probability: "les probabilités",
  combinatorics: "la combinatoire",
  geometry: "la géométrie",
  odes: "les EDO",
  series: "les séries",
  "algebraic-geometry": "la géométrie algébrique",
  pdes: "les EDP",
  "stochastic-calculus": "le calcul stochastique",
};

/**
 * Two sentences per domain, at the top of its page (/domaines/:domain): the question the domain
 * asks and what it gives, not a list of its chapters (its programme is right below).
 */
export const DOMAIN_DESCRIPTIONS: Record<Domain, string> = {
  "real-analysis":
    "Ce qui se passe quand on s'approche d'un point sans jamais l'atteindre. On y apprend à dire précisément « tendre vers », et tout le reste de l'analyse s'appuie dessus.",
  "linear-algebra":
    "Tout ce qui s'additionne et se multiplie par un nombre se ressemble : vecteurs, fonctions, suites. On apprend à y choisir le bon point de vue, celui où un problème compliqué devient simple.",
  groups:
    "L'étude de la symétrie. Retourner un carré, permuter des objets, ajouter des entiers : la même structure revient partout, et la comprendre une fois sert dans tous ces cas.",
  "rings-and-fields":
    "Jusqu'où peut-on calculer comme avec les entiers ou les polynômes ? On y découvre ce qui rend la division et la factorisation possibles, et pourquoi certaines équations n'ont pas de formule.",
  "number-theory":
    "Les entiers, que l'on croit connaître, et leurs questions faciles à poser et difficiles à résoudre. Les nombres premiers en sont les briques.",
  topology:
    "Que veut dire « proche » quand on n'a plus de distance sous la main ? La topologie garde l'essentiel de la continuité et s'applique bien au-delà des nombres réels.",
  "differential-calculus":
    "Près d'un point, une fonction de plusieurs variables ressemble à une application linéaire. On s'en sert pour l'approcher, l'inverser localement, et trouver où elle est la plus grande ou la plus petite.",
  "complex-analysis":
    "Être dérivable au sens complexe est une exigence étonnamment forte : la fonction est alors déterminée par très peu de choses. De cette rigidité sortent des calculs d'intégrales inaccessibles autrement.",
  "measure-and-integration":
    "L'intégrale du lycée ne suffit plus quand les fonctions deviennent irrégulières. On reprend tout par le commencement : mesurer des ensembles, pour pouvoir passer à la limite sous l'intégrale sans crainte.",
  "functional-analysis":
    "Les fonctions deviennent des points d'un espace, et l'on fait de la géométrie avec elles. C'est l'algèbre linéaire en dimension infinie, là où l'intuition demande à être réapprise.",
  probability:
    "Donner un sens précis au hasard, puis comprendre pourquoi il devient prévisible quand on répète l'expérience un grand nombre de fois.",
  combinatorics:
    "L'art de compter sans énumérer. Combien de façons, combien de chemins, combien de cas : de bonnes idées remplacent de longs calculs.",
  geometry:
    "Les figures, vues à travers les transformations qui les conservent. On y relie le dessin et le calcul, du plan aux courbes et aux surfaces.",
  odes:
    "Une équation qui lie une fonction à sa vitesse de variation décrit presque tout ce qui évolue. On la résout rarement par une formule ; on apprend à savoir qu'une solution existe et à quoi elle ressemble.",
  series:
    "Additionner une infinité de termes et obtenir malgré tout un nombre, ou une fonction. La question est toujours la même : est-ce que cela converge, et vers quoi ?",
  "algebraic-geometry":
    "Les solutions d'équations polynomiales forment des figures, et l'algèbre des polynômes en dit la forme. On y passe sans cesse d'un idéal à une courbe, et d'une courbe à un idéal.",
  pdes:
    "Une équation qui lie une fonction de plusieurs variables à ses dérivées partielles décrit la chaleur, les ondes, l'équilibre. On cherche le bon espace où une solution existe, puis ce qu'elle hérite des données.",
  "stochastic-calculus":
    "Le mouvement brownien n'est dérivable nulle part, et pourtant on sait intégrer contre lui. On y apprend un calcul différentiel où le hasard ajoute un terme, celui de la formule d'Itô.",
};

export const LEVEL_LABELS: Record<Level, string> = { "L1-L2": "L1–L2", L3: "L3", M1: "M1", M2: "M2" };

/** The two sheets of a notion, as the tabs of its page. */
export const SHEET_KIND_LABELS: Record<SheetKind, string> = { course: "Cours", method: "Méthode" };

/** Why Claude could not prepare a quiz, shown on the failed row of the registry. */
export const GENERATION_FAILURE_LABELS: Record<GenerationFailure, string> = {
  key_rejected: "Anthropic a refusé ta clé API : remplace-la dans les paramètres.",
  insufficient_credit:
    "Ta clé est valide, mais ton compte API Anthropic n'a pas de crédit. L'API se paie à part de l'abonnement Claude (Pro, Max).",
  unavailable: "Anthropic était indisponible ou saturé. Réessaie dans un moment.",
  refused: "Claude a refusé de générer ce quiz.",
  unverified: "Aucune question n'a passé la vérification indépendante, même après plusieurs essais.",
  interrupted: "La génération a été interrompue (redémarrage du serveur).",
  internal: "Erreur inattendue pendant la génération.",
};

/** Why the draw of an exercise failed: the same reasons as a generation, said for a draw. */
export const DRAW_FAILURE_LABELS: Record<GenerationFailure, string> = {
  ...GENERATION_FAILURE_LABELS,
  refused: "Claude a refusé de rédiger cet exercice.",
  unverified:
    "Aucun brouillon n'a passé la vérification indépendante, même après plusieurs essais. Le dernier est gardé de côté : il sera vérifié de nouveau plus tard.",
  interrupted: "Le tirage a été interrompu (redémarrage du serveur).",
  internal: "Erreur inattendue pendant le tirage.",
};

/** Why the tutor's reply failed: the same reasons as a generation, said for a reply. */
export const TUTORING_FAILURE_LABELS: Record<GenerationFailure, string> = {
  ...GENERATION_FAILURE_LABELS,
  refused: "Claude a refusé de répondre à ce message.",
  unverified: "La réplique n'a pas pu aboutir.",
  interrupted: "La réplique a été interrompue (redémarrage du serveur).",
  internal: "Erreur inattendue pendant la réplique.",
};

/** What the student reads when their message is off topic: the app's own refusal, never the model's words. */
export const TUTORING_OFF_TOPIC =
  "Ce message ne porte pas sur l'exercice. Dis-moi où tu en es, ou pose une question sur les notions qu'il mobilise.";

/** French message for an API error code (AUTH_ERRORS in apps/api/src/auth.ts, the others in shared). */
export function apiErrorMessage(code: string | undefined, status: number): string {
  switch (code) {
    case ANTHROPIC_KEY_ERRORS.invalidFormat:
      return "Ce n'est pas une clé API Anthropic : elle commence par « sk-ant- ».";
    case ANTHROPIC_KEY_ERRORS.rejected:
      return "Anthropic a refusé cette clé : vérifie qu'elle est active et complète.";
    case ANTHROPIC_KEY_ERRORS.unavailable:
      return "Impossible de vérifier la clé auprès d'Anthropic pour l'instant. Rien n'a été enregistré : réessaie dans un moment.";
    case STUDENT_ERRORS.invalidLevel:
      return "Ce niveau n'existe pas.";
    case STUDENT_ERRORS.domainNotFound:
      return "Ce domaine n'existe pas.";
    case QUIZ_ERRORS.invalidCriteria:
      return "Choisis au moins un domaine et un niveau.";
    case QUIZ_ERRORS.keyRequired:
      return "Ajoute d'abord ta clé API Anthropic dans les paramètres.";
    case DRAW_ERRORS.inProgress:
      return "Claude rédige déjà un exercice : attends qu'il ait fini.";
    case DRAW_ERRORS.noNotion:
      return "Ce domaine n'a pas encore de notion à ce niveau.";
    case DRAW_ERRORS.noSheet:
      return "Pas encore de fiche ici : Claude ne rédige un exercice que sur une notion qui a sa fiche.";
    case QUIZ_ERRORS.generationInProgress:
      return "Claude prépare déjà un quiz : attends qu'il soit prêt.";
    case QUIZ_ERRORS.notFound:
      return "Ce quiz n'existe plus.";
    case EXERCISE_ERRORS.notFound:
      return "Cet exercice n'existe pas.";
    case NOTION_ERRORS.notFound:
      return "Cette notion n'existe pas.";
    case QUIZ_ERRORS.notReady:
      return "Ce quiz n'a pas (encore) de questions.";
    case TUTORING_ERRORS.invalidMessage:
      return "Ton message est vide.";
    case TUTORING_ERRORS.replyInProgress:
      return "Claude répond encore à ton message précédent.";
    case TUTORING_ERRORS.replyFailed:
      return "La dernière réplique a échoué : réessaie-la, ou recommence.";
    case TUTORING_ERRORS.nothingToRetry:
      return "Il n'y a pas de réplique à relancer.";
    case QUIZ_ERRORS.notRemovable:
      return "Seul un quiz en échec peut être retiré.";
    case "authentication_required":
    case "invalid_token":
      return "Ta session a expiré : reconnecte-toi.";
    case "unknown_account":
      return "Ce compte n'existe plus.";
    default:
      return `Erreur inattendue (HTTP ${status}).`;
  }
}

/** French message for any failure of an API call: its error code when the API sent one. */
export function errorMessage(err: unknown): string {
  return err instanceof ApiError ? apiErrorMessage(err.code, err.status) : "Réponse inattendue du serveur.";
}
