import type { Domain, Level } from "@terramath/domain/curriculum";
import type { DrawCandidate, DrawNotion, DrawRepository, DrawTarget, DrawView, DrawnQuestion, GenerationFailure, QuestionStatus } from "@terramath/domain/quiz";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import type { Db } from "../client.ts";
import { claudeUsage, exerciseDraw, notion, question, questionNotion, sheet } from "../schema.ts";
import { addToBank } from "./bank.ts";

/**
 * How many verified sheets the notion has, those anyone reads on its page: over a left join on
 * `sheet`, grouped by notion. Distinct, since the join may repeat a sheet (one row per question).
 */
const verifiedSheets = sql<number>`(count(distinct ${sheet.id}) filter (where ${sheet.status} = 'verified'))::int`;

/** The draws of exercises, in Postgres with Drizzle. */
export class DrizzleDrawRepository implements DrawRepository {
  constructor(private readonly db: Db) {}

  async notion(slug: string): Promise<DrawTarget | null> {
    const [found] = await this.db
      .select({ id: notion.id, slug: notion.slug, title: notion.title, domain: notion.domain, level: notion.level, sheets: verifiedSheets })
      .from(notion)
      .leftJoin(sheet, eq(sheet.notionId, notion.id))
      .where(eq(notion.slug, slug))
      .groupBy(notion.id);
    return found ?? null;
  }

  candidates(domain: Domain, level: Level): Promise<DrawCandidate[]> {
    return this.db
      .select({
        id: notion.id,
        slug: notion.slug,
        title: notion.title,
        domain: notion.domain,
        level: notion.level,
        // Pending ones count: an exercise awaiting its check already works on the notion.
        exercises: sql<number>`(count(distinct ${question.id}) filter (where ${question.status} <> 'refused'))::int`,
        sheets: verifiedSheets,
      })
      .from(notion)
      .leftJoin(questionNotion, eq(questionNotion.notionId, notion.id))
      .leftJoin(question, eq(question.id, questionNotion.questionId))
      .leftJoin(sheet, eq(sheet.notionId, notion.id))
      .where(and(eq(notion.domain, domain), eq(notion.level, level)))
      .groupBy(notion.id)
      .orderBy(notion.slug);
  }

  async open(userId: string, notionId: string): Promise<string | null> {
    const [opened] = await this.db
      .insert(exerciseDraw)
      .values({ userId, notionId, status: "generating" })
      // The partial unique index `exercise_draw_one_generating_per_user_idx`: of two clicks
      // that race, one inserts nothing.
      .onConflictDoNothing({ target: exerciseDraw.userId, where: sql`${exerciseDraw.status} = 'generating'` })
      .returning({ id: exerciseDraw.id });
    return opened?.id ?? null;
  }

  async statementsToAvoid(target: DrawNotion, limit: number): Promise<string[]> {
    const onNotion = sql<boolean>`exists (select 1 from ${questionNotion} where ${questionNotion.questionId} = ${question.id} and ${questionNotion.notionId} = ${target.id})`;
    const rows = await this.db
      .select({ statement: question.statement })
      .from(question)
      .where(and(eq(question.domain, target.domain), eq(question.level, target.level), ne(question.status, "refused")))
      .orderBy(desc(onNotion), desc(question.createdAt))
      .limit(limit);
    return rows.map((r) => r.statement);
  }

  async complete(drawId: string, drawn: DrawnQuestion): Promise<void> {
    await this.db.transaction(async (tx) => {
      const questionId = await addOnNotion(tx, drawn, "verified");
      // Only a draw still generating: one interrupted since stays failed, its exercise is kept.
      await tx
        .update(exerciseDraw)
        .set({ status: "ready", questionId })
        .where(and(eq(exerciseDraw.id, drawId), eq(exerciseDraw.status, "generating")));
    });
  }

  async fail(drawId: string, reason: GenerationFailure, kept?: DrawnQuestion): Promise<void> {
    await this.db.transaction(async (tx) => {
      // No check agreed with it: `pending`, never served until the workshop's verifier does.
      const questionId = kept ? await addOnNotion(tx, kept, "pending") : null;
      await tx
        .update(exerciseDraw)
        .set({ status: "failed", failure: reason, questionId })
        .where(and(eq(exerciseDraw.id, drawId), eq(exerciseDraw.status, "generating")));
    });
  }

  async latest(userId: string): Promise<DrawView | null> {
    // Summed first: one row per draw. Postgres returns `sum` as numeric (a string): mapped to
    // numbers. Cached tokens count as input.
    const usage = this.db
      .select({
        drawId: claudeUsage.drawId,
        costMicroUsd: sql<number>`sum(${claudeUsage.costMicroUsd})`.mapWith(Number).as("cost_micro_usd"),
        inputTokens: sql<number>`sum(${claudeUsage.inputTokens} + ${claudeUsage.cacheReadTokens} + ${claudeUsage.cacheWriteTokens})`
          .mapWith(Number)
          .as("input_tokens"),
        outputTokens: sql<number>`sum(${claudeUsage.outputTokens})`.mapWith(Number).as("output_tokens"),
        webSearches: sql<number>`sum(${claudeUsage.webSearches})`.mapWith(Number).as("web_searches"),
      })
      .from(claudeUsage)
      .groupBy(claudeUsage.drawId)
      .as("usage");
    const [row] = await this.db
      .select({
        id: exerciseDraw.id,
        status: exerciseDraw.status,
        failure: exerciseDraw.failure,
        questionId: exerciseDraw.questionId,
        slug: notion.slug,
        title: notion.title,
        domain: notion.domain,
        level: notion.level,
        costMicroUsd: usage.costMicroUsd,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        webSearches: usage.webSearches,
      })
      .from(exerciseDraw)
      .innerJoin(notion, eq(notion.id, exerciseDraw.notionId))
      .leftJoin(usage, eq(usage.drawId, exerciseDraw.id))
      .where(eq(exerciseDraw.userId, userId))
      .orderBy(desc(exerciseDraw.createdAt), desc(exerciseDraw.id))
      .limit(1);
    if (!row) return null;

    const base = { id: row.id, notion: { slug: row.slug, title: row.title, domain: row.domain, level: row.level } };
    if (row.status === "generating") return { ...base, status: "generating" };
    const cost =
      row.costMicroUsd === null
        ? null
        : {
            costUsd: row.costMicroUsd / 1_000_000,
            inputTokens: row.inputTokens ?? 0,
            outputTokens: row.outputTokens ?? 0,
            webSearches: row.webSearches ?? 0,
          };
    // `exercise_draw_ready_check`: a ready draw has its exercise.
    if (row.status === "ready" && row.questionId) return { ...base, status: "ready", exerciseId: row.questionId, usage: cost };
    return { ...base, status: "failed", failure: row.failure ?? "internal", usage: cost };
  }

  async markInterrupted(): Promise<number> {
    const rows = await this.db
      .update(exerciseDraw)
      .set({ status: "failed", failure: "interrupted" })
      .where(eq(exerciseDraw.status, "generating"))
      .returning({ id: exerciseDraw.id });
    return rows.length;
  }
}

/** Adds a question to the bank at `status`, on its notion; its id. */
async function addOnNotion(db: Db, { notionId, question: q }: DrawnQuestion, status: QuestionStatus): Promise<string> {
  const { domain, level, statement, solution, explanation, references = [] } = q;
  const [questionId] = await addToBank(db, [{ domain, level, statement, solution, explanation, references }], status);
  if (!questionId) throw new Error("The drawn question was not stored");
  await db.insert(questionNotion).values({ questionId, notionId });
  return questionId;
}
