import {
  ANTHROPIC_KEY_ERRORS,
  DISCOVERY_ERRORS,
  EXERCISE_ERRORS,
  DomainDrawInput,
  DRAW_ERRORS,
  Exercise,
  type Draw,
  type LatestDraw,
  type ExerciseList,
  Domain,
  AnthropicKeyInput,
  type AnthropicKeyStatus,
  maskAnthropicKey,
  QuizInput,
  NOTION_ERRORS,
  NotionSlug,
  QUIZ_ERRORS,
  SEARCH_ERRORS,
  SearchParams,
  type SearchResults,
  SHEET_ERRORS,
  SheetId,
  QuizId,
  type DiscoveryDraw,
  type DiscoveryQuiz,
  QuizSlug,
  type QuizBySlug,
  type QuizSummary,
  type NotionDetail,
  type NotionGraph as NotionGraphOut,
  type NotionNode,
  type SheetDetail,
  type SheetLibrary,
  STUDENT_ERRORS,
  StudentDomainLevelInput,
  StudentDomainsInput,
  StudentLevelInput,
  type StudentOut,
  TUTORING_ERRORS,
  TutoringMessageInput,
  type TutoringState,
  USAGE_ERRORS,
  UsagePeriod,
} from "@terramath/sdk";
import { ClaudeModule } from "@terramath/claude";
import { AnthropicKey, isValidTimeZone, replaceKey, UsageMeter, type KeyStatus, type KeyVerifier } from "@terramath/domain/account";
import {
  composeQuiz,
  QuizCriteria,
  discoveryQuiz,
  latestDraw,
  listExercises,
  readExercise,
  readQuiz,
  readQuizBySlug,
  removeQuiz,
  runDraw,
  runGeneration,
  readTutoring,
  restartTutoring,
  retryTutoringReply,
  runTutoringReply,
  sendTutoringMessage,
  startDomainDraw,
  startDraw,
  type DrawJob,
  type DrawRefusal,
  type QuestionWriter,
  type QuizUnavailable,
  type Tutor,
  type TutoringJob,
  type TutoringRefusal,
} from "@terramath/domain/quiz";
import {
  listLibrary,
  NotionSlug as NotionSlugValue,
  searchStudy,
  type Notion,
  type NotionGraph,
  type NotionNeighbourhood,
  type Sheet,
  type SheetHit,
  type SheetSummary,
  type StudySearchResults,
} from "@terramath/domain/study";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { authenticate, identify, type AuthEnv, type VerifyToken } from "./auth.ts";
import type { Keyring } from "./byok/keyring.ts";
import type { Db } from "./db/client.ts";
import { DrizzleAnthropicKeyRepository, DrizzleProfileRepository, DrizzleUsageRepository } from "@terramath/db/account";
import {
  DrizzleBankRepository,
  DrizzleDrawRepository,
  DrizzleGenerationRepository,
  DrizzleQuizRepository,
  DrizzleTutoringRepository,
  slugOf,
} from "@terramath/db/quiz";
import { DrizzleNotionRepository, DrizzleSearchRepository, DrizzleSheetRepository, DrizzleStudentRepository } from "@terramath/db/study";

export type AppDeps = {
  db: Db;
  verifyToken: VerifyToken;
  ping: () => Promise<unknown>;
  keyring: Keyring;
  verifyAnthropicKey: KeyVerifier;
  /** Writes questions on the user's own key (Claude in production), pricing each call on `meter`. */
  createWriter: (apiKey: string, meter: UsageMeter) => QuestionWriter;
  /** The same, for the tutor's replies. */
  createTutor: (apiKey: string, meter: UsageMeter) => Tutor;
  /** Starts a task the response does not wait for (a generation takes minutes). */
  runInBackground: (task: () => Promise<void>) => void;
};

/**
 * Builds the app without side effects (no port, no connection opened here):
 * dependencies are injected, so it can be tested with `app.request(...)`.
 */
export function createApp(deps: AppDeps) {
  const app = new Hono<AuthEnv>().basePath("/api");
  // The study context's repositories, on the app's database.
  const notions = new DrizzleNotionRepository(deps.db);
  const sheets = new DrizzleSheetRepository(deps.db);
  const search = new DrizzleSearchRepository(deps.db);
  const students = new DrizzleStudentRepository(deps.db);
  // The quiz context's.
  const quizzes = new DrizzleQuizRepository(deps.db);
  const bank = new DrizzleBankRepository(deps.db);
  const draws = new DrizzleDrawRepository(deps.db);
  const generations = new DrizzleGenerationRepository(deps.db);
  const tutoring = new DrizzleTutoringRepository(deps.db);
  // The account context's.
  const usage = new DrizzleUsageRepository(deps.db);
  const keys = new DrizzleAnthropicKeyRepository(deps.db, deps.keyring);
  const profiles = new DrizzleProfileRepository(deps.db);

  app.get("/health", async (c) => {
    await deps.ping();
    return c.json({ ok: true, db: true });
  });

  // Discovery mode, public (no account): someone's ready quiz, drawn at random, then read by
  // its slug (the page puts it in its URL). Its questions and solutions, never what the quiz cost its owner.
  app.get("/discovery", async (c) => {
    const slug = await quizzes.randomReadySlug();
    return slug ? c.json({ slug } satisfies DiscoveryDraw) : c.json({ error: DISCOVERY_ERRORS.quizNotFound }, 404);
  });

  app.get("/discovery/:slug", async (c) => {
    const slug = QuizSlug.safeParse(c.req.param("slug"));
    const quiz = slug.success ? await discoveryQuiz(quizzes, slug.data) : null;
    return quiz ? c.json(quiz satisfies DiscoveryQuiz) : c.json({ error: DISCOVERY_ERRORS.quizNotFound }, 404);
  });

  // The exercises, public: the verified questions of the bank, as a list (statements only) and
  // one by one (statement and solution). The bank changes little: a browser may keep them a few minutes.
  app.get("/exercises", async (c) => {
    c.header("Cache-Control", "public, max-age=300");
    return c.json({ exercises: await listExercises(bank) } satisfies ExerciseList);
  });

  app.get("/exercises/:id", async (c) => {
    const id = Exercise.shape.id.safeParse(c.req.param("id"));
    const exercise = id.success ? await readExercise(bank, id.data) : null;
    if (!exercise) return c.json({ error: EXERCISE_ERRORS.notFound }, 404);
    c.header("Cache-Control", "public, max-age=300");
    return c.json(exercise satisfies Exercise);
  });

  // The notion graph, public (the map at /carte). It changes only when the graph is synced: a
  // browser may keep it a few minutes.
  app.get("/notions", async (c) => {
    c.header("Cache-Control", "public, max-age=300");
    return c.json(graphOut(await notions.graph()));
  });

  app.get("/notions/:slug", async (c) => {
    const slug = NotionSlug.safeParse(c.req.param("slug"));
    const detail = slug.success ? await notions.neighbourhood(NotionSlugValue.restore(slug.data)) : null;
    if (!detail) return c.json({ error: NOTION_ERRORS.notFound }, 404);
    c.header("Cache-Control", "public, max-age=300");
    return c.json(neighbourhoodOut(detail));
  });

  // The library: every bank sheet, without content.
  app.get("/sheets", async (c) => {
    c.header("Cache-Control", "public, max-age=300");
    return c.json({ sheets: libraryOut(await listLibrary(sheets)) } satisfies SheetLibrary);
  });

  // Public: every sheet is in the bank.
  app.get("/sheets/:id", async (c) => {
    const id = SheetId.safeParse(c.req.param("id"));
    const found = id.success ? await sheets.findById(id.data) : null;
    if (!found) return c.json({ error: SHEET_ERRORS.notFound }, 404);
    c.header("Cache-Control", "public, max-age=300");
    return c.json(sheetOut(found));
  });

  // The search, public (docs/search.md): notions by their title, verified sheets by their text.
  // It reads the bank, which changes little: a browser may keep an answer a few minutes.
  app.get("/search", async (c) => {
    const params = SearchParams.safeParse({ q: c.req.query("q"), limit: c.req.query("limit") });
    if (!params.success) return c.json({ error: SEARCH_ERRORS.invalidQuery }, 400);
    c.header("Cache-Control", "public, max-age=300");
    return c.json(searchOut(await searchStudy(search, params.data.q, params.data.limit)));
  });

  // A user's first authenticated request creates their profile, and enrolls them as a student.
  const authenticated = authenticate(deps.verifyToken, async (id) => {
    if (await profiles.ensure(id)) await students.enroll(id);
  });

  app.get("/quizzes", authenticated, async (c) => c.json(await quizzes.listRegistry(c.get("identity").userId)));

  // Drawing an exercise: Claude writes a new one on the notion, with the user's own key, in the
  // background. One draw at a time per user; the page follows it with GET /draws/latest.
  app.post("/notions/:slug/draws", authenticated, async (c) => {
    const slug = NotionSlug.safeParse(c.req.param("slug"));
    if (!slug.success) return c.json({ error: NOTION_ERRORS.notFound }, 404);
    const { userId } = c.get("identity");
    const apiKey = await keys.load(userId);
    if (!apiKey) return c.json({ error: DRAW_ERRORS.keyRequired }, 409);

    return launchDraw(c, apiKey.reveal(), await startDraw(draws, userId, slug.data));
  });

  // The same from a domain's page, at the level it shows: the code chooses the notion in the
  // programme of that level, which must be one the domain covers.
  app.post("/domains/:domain/draws", authenticated, async (c) => {
    const domain = Domain.safeParse(c.req.param("domain"));
    if (!domain.success) return c.json({ error: STUDENT_ERRORS.domainNotFound }, 404);
    const body = DomainDrawInput.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: DRAW_ERRORS.invalidLevel }, 400);
    const { userId } = c.get("identity");
    const apiKey = await keys.load(userId);
    if (!apiKey) return c.json({ error: DRAW_ERRORS.keyRequired }, 409);

    return launchDraw(c, apiKey.reveal(), await startDomainDraw(draws, userId, { domain: domain.data, level: body.data.level }));
  });

  /** Answers a draw that could not start, or runs it in the background and answers 202. */
  function launchDraw(c: Context<AuthEnv>, apiKey: string, job: DrawJob | DrawRefusal) {
    if (job === "unknown_notion") return c.json({ error: NOTION_ERRORS.notFound }, 404);
    if (job === "no_notion") return c.json({ error: DRAW_ERRORS.noNotion }, 409);
    if (job === "no_sheet") return c.json({ error: DRAW_ERRORS.noSheet }, 409);
    if (job === "draw_in_progress") return c.json({ error: DRAW_ERRORS.inProgress }, 409);

    const meter = new UsageMeter();
    const writer = deps.createWriter(apiKey, meter);
    deps.runInBackground(() => runDraw({ writer, draws, usage, meter, classify: ClaudeModule.classifyFailure }, job));
    const { id: _, ...notion } = job.notion;
    return c.json({ id: job.drawId, notion, status: "generating" } satisfies Draw, 202);
  }

  // The user's most recent draw, with what it cost: generating, ready (its exercise) or failed.
  app.get("/draws/latest", authenticated, async (c) => {
    return c.json({ draw: await latestDraw(draws, c.get("identity").userId) } satisfies LatestDraw);
  });

  // Working on an exercise with the tutor (docs/tutoring.md): the student's most recent session,
  // its messages, and the tutor's replies, written in the background on the student's own key.
  // Every route answers with the session as it now stands; the page polls while a reply is pending.
  const tutoringRefusals = {
    exercise_not_found: [TUTORING_ERRORS.notFound, 404],
    empty_message: [TUTORING_ERRORS.invalidMessage, 400],
    reply_in_progress: [TUTORING_ERRORS.replyInProgress, 409],
    reply_failed: [TUTORING_ERRORS.replyFailed, 409],
    nothing_to_retry: [TUTORING_ERRORS.nothingToRetry, 409],
  } as const;

  const tutoringState = async (userId: string, questionId: string): Promise<TutoringState> => ({
    session: await readTutoring(tutoring, userId, questionId),
  });

  /** Answers a reply that could not start, or runs it in the background and answers 202 with the session. */
  async function launchReply(c: Context<AuthEnv>, apiKey: string, questionId: string, job: TutoringJob | TutoringRefusal) {
    if (typeof job === "string") {
      const [error, status] = tutoringRefusals[job];
      return c.json({ error }, status);
    }
    const meter = new UsageMeter();
    const tutor = deps.createTutor(apiKey, meter);
    deps.runInBackground(() => runTutoringReply({ tutor, tutoring, usage, meter, classify: ClaudeModule.classifyFailure }, job));
    return c.json((await tutoringState(job.userId, questionId)) satisfies TutoringState, 202);
  }

  app.get("/exercises/:id/tutoring", authenticated, async (c) => {
    const id = Exercise.shape.id.safeParse(c.req.param("id"));
    if (!id.success) return c.json({ error: TUTORING_ERRORS.notFound }, 404);
    return c.json((await tutoringState(c.get("identity").userId, id.data)) satisfies TutoringState);
  });

  app.post(
    "/exercises/:id/tutoring/messages",
    authenticated,
    // A guard for the server, not a limit of the session: far above any message a student writes.
    bodyLimit({ maxSize: 128 * 1024, onError: (c) => c.json({ error: TUTORING_ERRORS.invalidMessage }, 413) }),
    async (c) => {
      const id = Exercise.shape.id.safeParse(c.req.param("id"));
      if (!id.success) return c.json({ error: TUTORING_ERRORS.notFound }, 404);
      const input = TutoringMessageInput.safeParse(await c.req.json().catch(() => null));
      if (!input.success) return c.json({ error: TUTORING_ERRORS.invalidMessage }, 400);
      const { userId } = c.get("identity");
      const apiKey = await keys.load(userId);
      if (!apiKey) return c.json({ error: TUTORING_ERRORS.keyRequired }, 409);

      const job = await sendTutoringMessage({ bank, tutoring }, userId, id.data, input.data.message, new Date());
      return launchReply(c, apiKey.reveal(), id.data, job);
    },
  );

  // Runs again the reply that failed, on the same message.
  app.post("/exercises/:id/tutoring/retry", authenticated, async (c) => {
    const id = Exercise.shape.id.safeParse(c.req.param("id"));
    if (!id.success) return c.json({ error: TUTORING_ERRORS.notFound }, 404);
    const { userId } = c.get("identity");
    const apiKey = await keys.load(userId);
    if (!apiKey) return c.json({ error: TUTORING_ERRORS.keyRequired }, 409);

    return launchReply(c, apiKey.reveal(), id.data, await retryTutoringReply(tutoring, userId, id.data));
  });

  // A new, empty session; the earlier ones are kept, no longer shown. No key needed: nothing is asked of Claude.
  app.post("/exercises/:id/tutoring/restart", authenticated, async (c) => {
    const id = Exercise.shape.id.safeParse(c.req.param("id"));
    if (!id.success) return c.json({ error: TUTORING_ERRORS.notFound }, 404);
    const session = await restartTutoring({ bank, tutoring }, c.get("identity").userId, id.data);
    if (session === "exercise_not_found") return c.json({ error: TUTORING_ERRORS.notFound }, 404);
    return c.json({ session } satisfies TutoringState, 201);
  });

  // A new quiz on the criteria of the body, or, without a body, on the student's profile: taken
  // from the bank as far as it fits (201, ready at once), the rest generated by Claude (202,
  // `generating`: the registry shows it `ready` or `failed` when the background generation is over).
  app.post("/quizzes", authenticated, async (c) => {
    const { userId } = c.get("identity");
    const body = await c.req.text();
    let criteria: QuizCriteria;
    if (body.trim() === "") {
      criteria = QuizCriteria.fromProfile(await students.find(userId));
    } else {
      const input = QuizInput.safeParse(parseJson(body));
      if (!input.success) return c.json({ error: QUIZ_ERRORS.invalidCriteria }, 400);
      criteria = QuizCriteria.create(input.data);
    }
    const apiKey = await keys.load(userId);
    if (!apiKey) return c.json({ error: QUIZ_ERRORS.keyRequired }, 409);

    const composed = await composeQuiz(quizzes, userId, criteria);
    if (!composed) return c.json({ error: QUIZ_ERRORS.generationInProgress }, 409);

    // Entirely from the bank: ready at once, nothing to pay.
    if (composed.missing.length === 0) return c.json(await quizzes.summary(userId, composed.id), 201);

    const meter = new UsageMeter();
    const writer = deps.createWriter(apiKey.reveal(), meter);
    const job = { quizId: composed.id, userId, missing: composed.missing };
    deps.runInBackground(() => runGeneration({ writer, generations, usage, meter, classify: ClaudeModule.classifyFailure }, job));
    return c.json({ id: composed.id, date: composed.date, title: composed.title, slug: slugOf(composed.title), status: "generating" } satisfies QuizSummary, 202);
  });

  const unavailable = { not_found: [QUIZ_ERRORS.notFound, 404], not_ready: [QUIZ_ERRORS.notReady, 409] } as const;
  const refuse = (c: Context<AuthEnv>, reason: QuizUnavailable) =>
    c.json({ error: unavailable[reason][0] }, unavailable[reason][1]);

  // A ready quiz by its slug, its shared URL: public. Its owner gets the full page (with its
  // cost), anyone else, signed in or not, the statements and their solutions.
  app.get("/quizzes/by-slug/:slug", identify(deps.verifyToken), async (c) => {
    const slug = QuizSlug.safeParse(c.req.param("slug"));
    if (!slug.success) return c.json({ error: QUIZ_ERRORS.notFound }, 404);
    const page = await readQuizBySlug(quizzes, c.get("viewerId"), slug.data);
    if (page === "not_found") return c.json({ error: QUIZ_ERRORS.notFound }, 404);
    if (page === "not_ready") return c.json({ error: QUIZ_ERRORS.notReady }, 409);
    return c.json(page satisfies QuizBySlug);
  });

  // A ready quiz for its owner's page: its statements, their solutions and its cost.
  app.get("/quizzes/:id", authenticated, async (c) => {
    const id = QuizId.safeParse(c.req.param("id"));
    if (!id.success) return refuse(c, "not_found");
    const detail = await readQuiz(quizzes, c.get("identity").userId, id.data);
    return typeof detail === "string" ? refuse(c, detail) : c.json(detail);
  });

  // Removes a failed quiz from the registry. A quiz with questions keeps its history.
  app.delete("/quizzes/:id", authenticated, async (c) => {
    const { userId } = c.get("identity");
    const id = QuizId.safeParse(c.req.param("id"));
    if (!id.success) return c.json({ error: QUIZ_ERRORS.notFound }, 404);

    const removed = await removeQuiz(quizzes, userId, id.data);
    if (removed === "removed") return c.body(null, 204);
    return removed === "not_removable" ? c.json({ error: QUIZ_ERRORS.notRemovable }, 409) : c.json({ error: QUIZ_ERRORS.notFound }, 404);
  });

  // BYOK: the key is never sent back, only its status and a masked hint.
  app.get("/anthropic-key", authenticated, async (c) => c.json(keyStatusOut(await keys.status(c.get("identity").userId))));

  app.put(
    "/anthropic-key",
    authenticated,
    // An API key is ~100 bytes: refuse anything big before parsing it.
    bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json({ error: ANTHROPIC_KEY_ERRORS.invalidFormat }, 413) }),
    async (c) => {
      const parsed = AnthropicKeyInput.safeParse(await c.req.json().catch(() => null));
      if (!parsed.success) return c.json({ error: ANTHROPIC_KEY_ERRORS.invalidFormat }, 400);

      // Verified before saving: an unverified key is never stored.
      const key = AnthropicKey.create(parsed.data.key);
      const result = await replaceKey(keys, deps.verifyAnthropicKey, c.get("identity").userId, key);
      if (result === "rejected") return c.json({ error: ANTHROPIC_KEY_ERRORS.rejected }, 422);
      if (result === "unavailable") return c.json({ error: ANTHROPIC_KEY_ERRORS.unavailable }, 503);
      return c.json(keyStatusOut(result));
    },
  );

  app.delete("/anthropic-key", authenticated, async (c) => {
    await keys.remove(c.get("identity").userId);
    return c.body(null, 204);
  });

  // The student: the level the user identifies with, `null` until they declare one (once
  // declared it can be changed, not withdrawn), and the domains they prefer, none by default.
  app.get("/student", authenticated, async (c) => c.json(await students.find(c.get("identity").userId) satisfies StudentOut));

  app.put("/student/level", authenticated, async (c) => {
    const parsed = StudentLevelInput.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: STUDENT_ERRORS.invalidLevel }, 400);
    return c.json((await students.declareLevel(c.get("identity").userId, parsed.data.level)) satisfies StudentOut);
  });

  app.put("/student/domains", authenticated, async (c) => {
    const parsed = StudentDomainsInput.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: STUDENT_ERRORS.invalidDomains }, 400);
    return c.json((await students.chooseFavouriteDomains(c.get("identity").userId, parsed.data.domains)) satisfies StudentOut);
  });

  // The level of one domain, apart from the student's own; `null` lets it follow theirs again.
  app.put("/student/domains/:domain/level", authenticated, async (c) => {
    const domain = Domain.safeParse(c.req.param("domain"));
    if (!domain.success) return c.json({ error: STUDENT_ERRORS.domainNotFound }, 404);
    const parsed = StudentDomainLevelInput.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: STUDENT_ERRORS.invalidLevel }, 400);
    return c.json((await students.setDomainLevel(c.get("identity").userId, domain.data, parsed.data.level)) satisfies StudentOut);
  });

  // Claude usage, per day / week / month in the caller's time zone, plus the all-time total.
  app.get("/usage", authenticated, async (c) => {
    const period = UsagePeriod.safeParse(c.req.query("period") ?? "day");
    if (!period.success) return c.json({ error: USAGE_ERRORS.invalidPeriod }, 400);
    const timeZone = c.req.query("tz") ?? "UTC";
    if (!isValidTimeZone(timeZone)) return c.json({ error: USAGE_ERRORS.invalidTimeZone }, 400);

    // The profile exists: `authenticated` creates it before any route runs.
    const report = await usage.report(c.get("identity").userId, period.data, timeZone);
    if (!report) throw new Error("Profile missing after authentication");
    return c.json(report);
  });

  return app;
}

/** The key's status as the API shows it: a masked hint, never the key. */
/** A request body read as JSON; `null` when it isn't JSON (the schema then refuses it). */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function keyStatusOut(status: KeyStatus): AnthropicKeyStatus {
  if (!status.present) return { present: false };
  return { present: true, hint: maskAnthropicKey(status.lastFour), verifiedAt: status.verifiedAt.toISOString() };
}

/*
 * Entities keep their state to themselves: what leaves is their `format()`, checked here against
 * the contract of @terramath/sdk (a route never serialises an entity as it is).
 */

/** A notion as the API shows it. */
function notionOut(notion: Notion): NotionNode {
  return notion.format();
}

/** The whole notion graph as the API shows it. */
function graphOut(graph: NotionGraph): NotionGraphOut {
  return { notions: graph.notions.map(notionOut), links: graph.links };
}

/** A notion and its neighbours as the API shows them. */
function neighbourhoodOut(detail: NotionNeighbourhood): NotionDetail {
  return {
    notion: notionOut(detail.notion),
    prerequisites: detail.prerequisites.map(notionOut),
    leadsTo: detail.leadsTo.map(notionOut),
    related: detail.related.map(notionOut),
    exercises: detail.exercises,
    sheets: detail.sheets,
  };
}

/** The library as the API shows it: each sheet's kind and notion, not its content. */
function libraryOut(summaries: SheetSummary[]): SheetLibrary["sheets"] {
  return summaries.map(({ id, kind, notion }) => ({ id, kind, notion: notionOut(notion) }));
}

/** What a search found, as the API shows it: notions, and sheets with the item that holds the words. */
function searchOut(results: StudySearchResults): SearchResults {
  return {
    notions: results.notions.map(notionOut),
    sheets: results.sheets.map(({ id, kind, notion, match }: SheetHit) => ({ id, kind, notion: notionOut(notion), match })),
  };
}

/** A sheet as the API shows it: its notion and its content. The owner stays inside the domain. */
function sheetOut(sheet: Sheet): SheetDetail {
  return sheet.format();
}
