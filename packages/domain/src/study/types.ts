import type { Domain, Level } from "../curriculum.ts";
import type { Notion } from "./entities/notion.ts";

/*
 * The study context: notions, the graph between them, and the sheets written for them.
 */

/**
 * How two notions are linked (see docs/notions.md):
 *   prerequisite  oriented: `from` must be known before `to` ("from leads to to")
 *   related       lateral, "to explore": no dependency, stored once per pair
 */
export const NOTION_LINK_KINDS = ["prerequisite", "related"] as const;
export type NotionLinkKind = (typeof NOTION_LINK_KINDS)[number];

/** A course sheet (definitions, theorems, examples) or a method sheet (steps, pitfalls). */
export const SHEET_KINDS = ["course", "method"] as const;
export type SheetKind = (typeof SHEET_KINDS)[number];

/** An edge of the graph, by slug: see NOTION_LINK_KINDS for its direction. */
export type NotionLink = { from: string; to: string; kind: NotionLinkKind };

/**
 * A notion as it is defined, with its links named by slug (apps/api/src/db/notions/ writes
 * them; db:seed-notions checks them with validateNotions, then stores them).
 */
export type NotionSource = {
  slug: string;
  domain: Domain;
  level: Level;
  /** User-facing, in French. */
  title: string;
  /** Notions to know before this one: each gives a `prerequisite` link from it to this notion. */
  prerequisites?: string[];
  /** Notions to explore alongside: a `related` link, without dependency. */
  related?: string[];
};

/** Bank question id → slugs of the notions it works on. */
export type QuestionNotions = Record<string, string[]>;

/** An edge being built from the source files (same shape as a stored link). */
export type NotionEdge = NotionLink;

/** An exercise as a notion's page lists it: its statement, and where it stands. */
export type NotionExercise = { id: string; domain: Domain; level: Level; statement: string };

/** A notion with its neighbours in the graph, as its page shows it. */
export type NotionNeighbourhood = {
  notion: Notion;
  /** Notions to know first (incoming `prerequisite` links), by title. */
  prerequisites: Notion[];
  /** Notions it is a prerequisite of (outgoing `prerequisite` links), by title. */
  leadsTo: Notion[];
  /** Notions to explore alongside (`related` links), by title. */
  related: Notion[];
  /** The verified bank questions that touch it, read as exercises: by level, then oldest first. */
  exercises: NotionExercise[];
  /** Its verified bank sheets, course before method. */
  sheets: { id: SheetId; kind: SheetKind }[];
};

/*
 * Study sheets (see docs/study-sheets.md): written for one notion, in one of two kinds. Every
 * text is Markdown with LaTeX between $…$ and $$…$$. The content is structured: a review can
 * reject one item, and the app renders each item in its own frame.
 */

export type CourseContent = {
  /** One or two sentences: what the notion is about, what it is for. */
  intro: string;
  definitions: { term: string; statement: string }[];
  theorems: { name: string; statement: string; proofIdea?: string | undefined }[];
  examples: { statement: string; explanation: string }[];
};

export type MethodContent = {
  /** What the method achieves: "montrer qu'une matrice est diagonalisable". */
  goal: string;
  /** The signs that call for it. */
  whenToUse: string;
  steps: { title: string; detail: string }[];
  pitfalls: { statement: string; counterexample?: string | undefined }[];
  workedExample: { statement: string; solution: string };
};

/** A sheet's kind with the content of that kind. */
export type SheetBody = { kind: "course"; content: CourseContent } | { kind: "method"; content: MethodContent };

export type SheetId = string;

/** A sheet as a list shows it (a read projection): its kind and its notion, not its content. */
export type SheetSummary = { id: SheetId; kind: SheetKind; notion: Notion };

/*
 * The search (see docs/search.md): notions by their title, verified sheets by their text.
 */

/** The parts of a sheet a search can find, in the order of the sheet (course, then method). */
export const SHEET_SECTIONS = [
  "intro",
  "definitions",
  "theorems",
  "examples",
  "goal",
  "whenToUse",
  "steps",
  "pitfalls",
  "workedExample",
] as const;
export type SheetSection = (typeof SHEET_SECTIONS)[number];

/**
 * The item of a sheet where a search found its words: its section, its position in a list
 * section (`null` for a single text), and its heading when it has one (a defined term, the name
 * of a theorem, the title of a step), in Markdown with LaTeX.
 */
export type SheetMatch = { section: SheetSection; index: number | null; heading: string | null };

/**
 * A sheet a search found: its kind, its notion, and the item that holds the words. `match` is
 * `null` when no single item holds them all (the words are spread over the sheet).
 */
export type SheetHit = SheetSummary & { match: SheetMatch | null };

/** What a search finds, each list from the most relevant. */
export type StudySearchResults = { notions: Notion[]; sheets: SheetHit[] };

/**
 * Where a sheet of the bank stands (see docs/sheet-workshop.md). Only a `verified` sheet is
 * served. A hand-written sheet is `verified` when synced; one from the sheet workshop enters
 * `pending`, until the verifying task makes it `verified` or `refused`.
 */
export const SHEET_STATUSES = ["pending", "verified", "refused"] as const;
export type SheetStatus = (typeof SHEET_STATUSES)[number];

/*
 * The sheet workshop: sheets written outside the API (a scheduled Claude task) enter the bank
 * `pending`, and another task checks them. The Neon Function `bank` is their door (apps/functions).
 */

/** A notion as the sheet workshop names it. */
export type WorkshopNotion = { slug: string; title: string; level: Level; domain: Domain };

/**
 * A notion that lacks a sheet: the kinds it has neither verified nor pending, its prerequisites
 * (whose sheets it builds on), and why a sheet of it was refused, if one was.
 */
export type NotionLackingSheets = WorkshopNotion & {
  missing: SheetKind[];
  prerequisites: WorkshopNotion[];
  refusals: { kind: SheetKind; reason: string }[];
};

/** What the writing task reads before writing. */
export type SheetBrief = {
  /** The domain being covered: the first of the workshop's order with a notion lacking a sheet. */
  domain: Domain | null;
  /** The notions of that domain to write for, prerequisites before what builds on them. */
  notions: NotionLackingSheets[];
};

/** A sheet as the writing task submits it: its notion's slug, its kind and its content. */
export type SubmittedSheet = { notion: string } & SheetBody;

/** Why the workshop refuses a submitted sheet. */
export const SHEET_SUBMISSION_REJECTIONS = [
  /** The slug names no notion. */
  "unknown_notion",
  /** The notion already has a sheet of this kind, verified or pending (or earlier in the batch). */
  "already_written",
  /** A text leaves a formula open (an odd number of `$`). */
  "unclosed_formula",
] as const;
export type SheetSubmissionRejection = (typeof SHEET_SUBMISSION_REJECTIONS)[number];

/** What became of each submitted sheet, in the order they were sent. */
export type SheetSubmissionResult =
  | { accepted: true; id: SheetId }
  | { accepted: false; reason: SheetSubmissionRejection; detail?: string };

/** A pending sheet as the verifier reads it: all of it, with its notion and that notion's prerequisites. */
export type PendingSheet = { id: SheetId; notion: WorkshopNotion; prerequisites: WorkshopNotion[] } & SheetBody;

/** The verifier's judgement on a sheet. A refusal says why, for the writer's next attempt. */
export type SheetVerdict = { agrees: true } | { agrees: false; reason: string };

/** How many sheets of the bank are at each status. */
export type SheetStatusCounts = Record<SheetStatus, number>;

/** A sheet the verifier refused, as a report lists it: its notion, the reason, when it was refused. */
export type RefusedSheet = { id: SheetId; kind: SheetKind; notion: WorkshopNotion; reason: string; refusedAt: Date };

/**
 * A user as someone who studies, by what they tell of themselves: the level they identify with
 * (`null` when they declared none: the app is then not tailored to a level), and the domains
 * they prefer (none by default: no domain is then put forward). Declarations, not measures.
 */
/**
 * A user as someone who studies. `level` is the level they identify with, everywhere (`null`:
 * none declared); `favouriteDomains` the domains they study at the moment; `domainLevels` the
 * level they set for a domain, apart from their own. A domain without one follows `level`.
 */
export type Student = { level: Level | null; favouriteDomains: Domain[]; domainLevels: Partial<Record<Domain, Level>> };

/*
 * The progress report: where the bank stands, level by level and domain by domain. A scheduled
 * Claude task reads it from the Neon Function `bank` and gives it (docs/progress-workshop.md).
 */

/** A notion as the bank holds it: the status of each sheet it has. */
export type NotionMaterial = WorkshopNotion & { sheets: Partial<Record<SheetKind, SheetStatus>> };

/**
 * The exercises (questions of the bank) of a level and a domain, by status: `pending` written and
 * awaiting their check, `verified` served by the app, `refused` turned down by the check.
 */
export type ExerciseCounts = { pending: number; verified: number; refused: number };

/** How many exercises of a level and a domain have a status. */
export type ExerciseTally = { level: Level; domain: Domain; status: keyof ExerciseCounts; count: number };

/**
 * A domain at one level. Only the course is counted: the workshop writes a notion's course and
 * method together.
 */
export type DomainProgress = {
  domain: Domain;
  notions: number;
  courses: {
    /** Courses never written. */
    missing: number;
    /** Courses written and refused: the workshop writes them again. */
    refused: number;
    /** Courses written and awaiting their check; neither the missing nor the refused ones. */
    unverified: number;
  };
  /** The exercises of this level and this domain, by status. */
  exercises: ExerciseCounts;
};

/** A level: its domains, those with at least one notion at it, in the sheet workshop's order. */
export type LevelProgress = { level: Level; domains: DomainProgress[] };

export type ProgressReport = {
  /** The domain the sheet workshop is covering, as its brief gives it; `null` when every notion has its sheets. */
  current: Domain | null;
  /** In the order of the levels, without those with no notion. */
  levels: LevelProgress[];
};
