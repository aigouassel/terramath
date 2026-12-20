import type { Domain, Level } from "../curriculum.ts";
import type { Question, QuestionFormat } from "./entities/question.ts";

/*
 * The quiz context: bank questions, quizzes of three questions, tutoring sessions.
 */

/** Whether a reference covers the whole topic or this question only. */
export const REFERENCE_SCOPES = ["topic", "question"] as const;
export type ReferenceScope = (typeof REFERENCE_SCOPES)[number];

/**
 * Where a bank question stands. Only a `verified` question is ever served: one written outside
 * the API's own blind check arrives `pending`, and an independent solver then makes it
 * `verified`, or `refused` with a reason.
 */
export const QUESTION_STATUSES = ["pending", "verified", "refused"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

/** What a verdict on a question can be: the statuses a pending question leaves for. */
export const VERDICT_OUTCOMES = ["verified", "refused"] as const;
export type VerdictOutcome = (typeof VERDICT_OUTCOMES)[number];

/**
 * Lifecycle of a quiz. Its missing questions are generated in the background: the quiz exists
 * as soon as the user asks for it (`generating`), then gets its questions (`ready`) or a failure
 * reason (`failed`).
 */
export const QUIZ_STATUSES = ["generating", "ready", "failed"] as const;
export type QuizStatus = (typeof QUIZ_STATUSES)[number];

/** Why a generation failed. Stable keys: the web app shows a French message for each. */
export const GENERATION_FAILURES = [
  /** Anthropic refused the user's key (revoked since it was saved). */
  "key_rejected",
  /** The user's Anthropic account has no credit left. */
  "insufficient_credit",
  /** Anthropic was unreachable, overloaded or rate-limited the key. */
  "unavailable",
  /** Claude declined the request (safety stop). */
  "refused",
  /** No question survived the independent check, even after regenerating. */
  "unverified",
  /** The API stopped during the generation (restart, crash). */
  "interrupted",
  /** Anything else: a bug on our side. */
  "internal",
] as const;
export type GenerationFailure = (typeof GENERATION_FAILURES)[number];

/*
 * Generating a question: the port between the verification policy (verification.ts) and
 * whoever writes (@terramath/claude, or a fake in tests). The policy only knows these three
 * steps.
 */

/** A reading reference shown with a question's solution. Its URL was seen, never invented. */
export type Reference = { title: string; url: string; source: string; scope: ReferenceScope; note?: string | undefined };

/**
 * A question to write: its domain and level are chosen by code, not by Claude. A drawn exercise
 * also names the notion it must work on, by its title.
 */
export type Slot = { domain: Domain; level: Level; notion?: string };

/** A question as Claude writes it, before any check. Plain text with LaTeX between `$…$`. */
export type Draft = { statement: string; solution: string; explanation: string };

/** A draft the independent check refused, fed back to the writer so it doesn't repeat it. */
export type Rejection = { statement: string; issue: string };

export type CheckResult = { agrees: true } | { agrees: false; issue: string };

export type QuestionWriter = {
  /** Writes a new question for the slot, avoiding questions the bank already holds and rejected drafts. */
  write(slot: Slot, avoid: readonly string[], rejected: readonly Rejection[], signal: AbortSignal): Promise<Draft>;
  /** Solves the statement without seeing the draft's answer, then compares. */
  check(slot: Slot, draft: Draft, signal: AbortSignal): Promise<CheckResult>;
  /** Finds 2 to 4 reading references with a real web search. Only URLs actually seen are kept. */
  findReferences(slot: Slot, draft: Draft, signal: AbortSignal): Promise<Reference[]>;
};

export type GeneratedQuestion = Slot & Draft & { references: Reference[] };

/** How writing one question ended: verified by the blind check, or its last draft, refused like the others. */
export type WritingOutcome = { verified: GeneratedQuestion } | { unverified: Draft };

/**
 * What a generation produced: the questions completed (written, verified, referenced), in
 * slot order, and the first failure if a slot failed. A failed generation can still have
 * completed questions: they are worth keeping in the bank, the user has paid for them.
 */
export type GenerationOutcome = { generated: GeneratedQuestion[]; failure?: unknown };

/** A quiz question as a visitor sees it: its statement and its solution, readable at once. */
export type DiscoveryQuestion = { id: string; position: number; domain: Domain; level: Level; statement: string; reveal: Solution };

/** A quiz as discovery shows it: its title, its day and its questions. */
export type DiscoveryQuiz = { title: string; slug: string; date: string; questions: DiscoveryQuestion[] };

/** The solution of a bank question: public, like its statement. */
export type Solution = { solution: string; explanation: string; references: Reference[] };

/** A notion an exercise touches, as its page links to it. */
export type ExerciseNotion = { slug: string; domain: Domain; level: Level; title: string };

/** An exercise as a list shows it: its statement, and where it stands. */
export type ExerciseSummary = { id: string; domain: Domain; level: Level; statement: string };

/** A verified bank question read as an exercise: all of it, and its notions. */
export type Exercise = QuestionFormat & { notions: ExerciseNotion[] };

/*
 * Drawing an exercise: a student has Claude write a new one on a notion. A generation of its
 * own, outside any quiz, with the same three states and the same failures.
 */

/** The notion a draw works on. */
export type DrawNotion = { id: string; slug: string; title: string; domain: Domain; level: Level };

/** A notion a draw is asked on, with how many sheets it has (verified ones, those anyone reads). */
export type DrawTarget = DrawNotion & { sheets: number };

/** What the background task of a draw needs. */
export type DrawJob = { drawId: string; userId: string; notion: DrawNotion };

/**
 * A notion of the programme a draw from a domain's page chooses in, with how many exercises
 * already work on it (refused ones aside) and how many sheets it has (verified ones).
 */
export type DrawCandidate = DrawTarget & { exercises: number };

/**
 * Why a draw can't start. `no_notion`: the domain has no notion at this level. `no_sheet`: the
 * notion has no sheet yet, or, from a domain, no notion of the programme has one.
 */
export type DrawRefusal = "unknown_notion" | "no_notion" | "no_sheet" | "draw_in_progress";

/** A question for the bank with the notion it works on. */
export type DrawnQuestion = { notionId: string; question: Slot & Draft & { references?: Reference[] } };

/** A draw as its user sees it. `ready`: the exercise is verified, in the bank, on its notion. */
export type DrawView = { id: string; notion: Omit<DrawNotion, "id"> } & (
  | { status: "generating" }
  | { status: "ready"; exerciseId: string; usage: QuizUsage | null }
  | { status: "failed"; failure: GenerationFailure; usage: QuizUsage | null }
);

/** A verified bank question, a candidate for a quiz. */
export type BankCandidate = { id: string; level: Level; domain: Domain };

/** A new quiz, and the questions Claude still has to write, by domain and level (none: the quiz is ready). */
export type Composition = { id: string; date: string; title: string; missing: Slot[] };

/**
 * One turn of a tutoring session, as the tutor reads it back: what the student wrote, or what
 * the tutor answered. An off-topic reply carries no text of the tutor's: the app shows its own
 * refusal.
 */
export type TutoringTurn = { role: "student"; text: string } | { role: "tutor"; offTopic: false; text: string } | { role: "tutor"; offTopic: true };

/** What the tutor reads: the exercise with its checked solution, and the session so far, ending with the student's message. */
export type TutoringInput = {
  domain: Domain;
  level: Level;
  statement: string;
  solution: string;
  explanation: string;
  turns: TutoringTurn[];
};

/** The tutor's reply to the last message: a reply, or off topic (the app then shows its own refusal). */
export type TutorReply = { offTopic: false; text: string } | { offTopic: true };

/**
 * Replies to a student working on an exercise: a port, implemented with Claude by
 * @terramath/claude and by a fake in tests. It throws a GenerationError for a known failure
 * (a refusal).
 */
export type Tutor = { reply(input: TutoringInput): Promise<TutorReply> };

/** Where the tutor's reply to a message stands. */
export const REPLY_STATUSES = ["pending", "ready", "failed"] as const;
export type ReplyStatus = (typeof REPLY_STATUSES)[number];

/** The tutor's reply to one message: being written, written (a reply or off topic), or failed with its reason. */
export type ExchangeReply =
  | { status: "pending" }
  | { status: "ready"; offTopic: false; text: string; repliedAt: Date }
  | { status: "ready"; offTopic: true; repliedAt: Date }
  | { status: "failed"; failure: GenerationFailure };

/** One turn of a session: the student's message, and the tutor's reply to it. Positions start at 1. */
export type TutoringExchange = { position: number; message: string; sentAt: Date; reply: ExchangeReply };

/** A tutor's reply ready to run: whose session, which turn, and what the tutor will read. */
export type TutoringJob = { userId: string; sessionId: string; position: number; input: TutoringInput };

/** Why a message can't be sent, or a reply retried. */
export type TutoringRefusal = "exercise_not_found" | "empty_message" | "reply_in_progress" | "reply_failed" | "nothing_to_retry";

/** Maps whatever stopped a task to the reason shown to the user (the adapter knows its errors). */
export type ClassifyFailure = (e: unknown) => GenerationFailure;

/*
 * Read projections: a quiz as the user sees it, in the registry (one line per quiz) and on
 * its own page. Plain types without behaviour; the rules live on the entities (Quiz, Question).
 * Dates are ISO strings (`YYYY-MM-DD` for a quiz's day, full date-times otherwise).
 */

/** What Claude calls cost the quiz's owner, all tasks together. Cached tokens count as input. */
export type QuizUsage = { costUsd: number; inputTokens: number; outputTokens: number; webSearches: number };

/** One line of the registry. Every quiz has a title, drawn at creation, to tell apart a day's quizzes. */
export type RegistryEntry =
  | { id: string; date: string; title: string; slug: string; status: "generating" }
  | {
      id: string;
      date: string;
      title: string;
      slug: string;
      status: "ready";
      usage: QuizUsage | null;
      /** How many of its questions came from the bank (free) rather than generated for it. */
      fromBank: number;
      domains: Domain[];
    }
  | { id: string; date: string; title: string; slug: string; status: "failed"; failure: GenerationFailure; usage: QuizUsage | null };

/** A question of a quiz page: its statement and its solution, nothing else. */
export type QuestionPage = {
  /** The question's id: its page as an exercise, where the student works on it with the tutor. */
  id: string;
  position: number;
  domain: Domain;
  level: Level;
  statement: string;
  /** The solution, there from the start: searching first is the user's choice. */
  reveal: Solution;
};

/** One slot of a quiz as it shows itself: its question. */
export type QuizSlotFormat = { position: number; fromBank: boolean; question: QuestionFormat };

/** A ready quiz, for its owner's page. */
export type QuizPage = {
  id: string;
  title: string;
  slug: string;
  date: string;
  usage: QuizUsage | null;
  fromBank: number;
  questions: QuestionPage[];
};

/** A ready quiz as anyone but its owner sees it: its questions and their solutions, never its cost. */
export type PublicQuizPage = { title: string; slug: string; date: string; questions: QuestionPage[] };

/** A quiz page found by its slug: the owner's full page, or the public one. */
export type QuizPageBySlug = { access: "owner"; quiz: QuizPage } | { access: "public"; quiz: PublicQuizPage };

/** Why a quiz page can't be served: not this user's quiz, or no questions (generating / failed). */
export type QuizUnavailable = "not_found" | "not_ready";

/** One question of a quiz, in its slot (1 to 3, those taken from the bank first). */
export type QuizSlot = {
  position: number;
  question: Question;
  /** Taken from the bank (free) rather than generated for this quiz. */
  fromBank: boolean;
};

/*
 * The question workshop: questions written outside the API (a scheduled Claude task) enter the
 * bank `pending`, and a second, independent solver makes each of them `verified` or `refused`.
 */

/** A cell of the bank: one level of one domain. */
export type BankCell = { level: Level; domain: Domain };

/** How many questions a cell of the curriculum holds: served ones, and those awaiting their check. */
export type CellCoverage = BankCell & { verified: number; pending: number };

/** A notion as the brief names it, for the writer to pick from. */
export type BriefNotion = BankCell & { slug: string; title: string };

/** A statement already in the bank, whatever its status: the writer must not write it again. */
export type KnownStatement = BankCell & { statement: string };

/** A refused question as the writer reads it: what was wrong, so as not to make the same mistake. */
export type BriefRefusal = KnownStatement & { notions: string[]; reason: string | null };

/** What the writer reads before writing: where the bank is thin, and what is already there. */
export type Brief = {
  coverage: CellCoverage[];
  /** The thinnest cells, the ones to write for first. */
  thinnest: BankCell[];
  /** The notions of the thinnest cells, those without any question first. */
  notions: (BriefNotion & { questions: number })[];
  /** Every statement of the thinnest cells. */
  statements: KnownStatement[];
  /** The latest refused questions of the thinnest cells, with why, most recently written first. */
  refusals: BriefRefusal[];
};

/** A link between a bank question and one of its notions, with both levels (see `misleveledLinks`). */
export type QuestionNotionLink = {
  questionId: string;
  domain: Domain;
  status: QuestionStatus;
  questionLevel: Level;
  slug: string;
  notionLevel: Level;
};

/** A question as the writing task submits it: with its references and the notions it works on. */
export type SubmittedQuestion = GeneratedQuestion & { notions: string[] };

/** Why a submitted question was not accepted. Stable keys: the task reads them and fixes its batch. */
export const SUBMISSION_REJECTIONS = [
  /** Same level, domain and statement as a question of the bank, or of this batch. */
  "duplicate",
  /** One of its notion slugs does not exist. */
  "unknown_notion",
  /** One of its notions is of another level than the question: a lower tool is a prerequisite in the graph. */
  "notion_level_mismatch",
  /** One of its reference URLs does not load. */
  "broken_reference",
] as const;
export type SubmissionRejection = (typeof SUBMISSION_REJECTIONS)[number];

/** What became of each submitted question, in the order they were sent. */
export type SubmissionResult =
  | { accepted: true; id: string }
  | { accepted: false; reason: SubmissionRejection; detail?: string };

/**
 * A pending question as the verifier first sees it: no solution, but the notions it works on,
 * whose levels are those of TerraMath's programme, against which its own level is judged.
 */
export type PendingQuestion = BankCell & { id: string; statement: string; notions: BriefNotion[] };

/** The reference answer of a pending question, shown to the verifier once it has answered. */
export type ReferenceAnswer = { solution: string; explanation: string };

/** The verifier's judgement, after comparing its own answer with the reference. */
export type Verdict = { agrees: true } | { agrees: false; reason: string };

/** How many questions of the bank are at each status. */
export type QuestionStatusCounts = Record<QuestionStatus, number>;

/**
 * A question the verifier refused, as a report lists it: its notions by slug, and the reason
 * (the column allows none, a verdict always gives one). A question has no verdict date: `writtenAt`
 * is the closest there is.
 */
export type RefusedQuestion = BankCell & {
  id: string;
  statement: string;
  notions: string[];
  reason: string | null;
  writtenAt: Date;
};
