import type {
  BankCell,
  BriefNotion,
  CellCoverage,
  KnownStatement,
  PendingQuestion,
  QuestionNotionLink,
  QuestionStatusCounts,
  ReferenceAnswer,
  RefusedQuestion,
  SubmittedQuestion,
  Verdict,
  WorkshopRepository,
} from "@terramath/domain/quiz";
import type { Level } from "@terramath/domain/curriculum";
import { and, asc, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { Db } from "../client.ts";
import { notion, question, questionNotion, questionVerification } from "../schema.ts";
import { addToBank } from "./bank.ts";

/** The bank as the question workshop uses it, in Postgres with Drizzle. */
export class DrizzleWorkshopRepository implements WorkshopRepository {
  constructor(private readonly db: Db) {}

  async coverage(): Promise<CellCoverage[]> {
    const [cells, counts] = await Promise.all([
      this.db.selectDistinct({ level: notion.level, domain: notion.domain }).from(notion),
      this.db
        .select({
          level: question.level,
          domain: question.domain,
          verified: sql<number>`(count(*) filter (where ${question.status} = 'verified'))::int`,
          pending: sql<number>`(count(*) filter (where ${question.status} = 'pending'))::int`,
        })
        .from(question)
        .groupBy(question.level, question.domain),
    ]);
    const held = new Map(counts.map((c) => [`${c.level}/${c.domain}`, c]));
    return cells
      .map((cell) => held.get(`${cell.level}/${cell.domain}`) ?? { ...cell, verified: 0, pending: 0 })
      .sort((a, b) => a.domain.localeCompare(b.domain) || a.level.localeCompare(b.level));
  }

  async notionsOf(cells: BankCell[]): Promise<(BriefNotion & { questions: number })[]> {
    if (cells.length === 0) return [];
    return this.db
      .select({
        slug: notion.slug,
        title: notion.title,
        level: notion.level,
        domain: notion.domain,
        questions: count(questionNotion.questionId),
      })
      .from(notion)
      .leftJoin(questionNotion, eq(questionNotion.notionId, notion.id))
      .where(or(...cells.map((c) => and(eq(notion.level, c.level), eq(notion.domain, c.domain)))))
      .groupBy(notion.id)
      .orderBy(asc(notion.slug));
  }

  async statementsOf(cells: BankCell[]): Promise<KnownStatement[]> {
    if (cells.length === 0) return [];
    return this.db
      .select({ level: question.level, domain: question.domain, statement: question.statement })
      .from(question)
      .where(or(...cells.map((c) => and(eq(question.level, c.level), eq(question.domain, c.domain)))))
      .orderBy(asc(question.createdAt));
  }

  async notionLevels(slugs: string[]): Promise<{ slug: string; level: Level }[]> {
    if (slugs.length === 0) return [];
    return this.db.select({ slug: notion.slug, level: notion.level }).from(notion).where(inArray(notion.slug, slugs));
  }

  async addPending(questions: SubmittedQuestion[]): Promise<string[]> {
    if (questions.length === 0) return [];
    return this.db.transaction(async (tx) => {
      const ids = await addToBank(
        tx,
        questions.map(({ notions: _, ...q }) => q),
        "pending",
      );
      const slugs = [...new Set(questions.flatMap((q) => q.notions))];
      const notions = await tx.select({ id: notion.id, slug: notion.slug }).from(notion).where(inArray(notion.slug, slugs));
      const idOf = new Map(notions.map((n) => [n.slug, n.id]));
      await tx.insert(questionNotion).values(
        questions.flatMap((q, i) =>
          [...new Set(q.notions)].map((slug) => {
            const notionId = idOf.get(slug);
            // The use case refuses unknown slugs first: reaching this is a bug, and rolls back.
            if (!notionId) throw new Error(`Unknown notion: ${slug}`);
            return { questionId: ids[i]!, notionId };
          }),
        ),
      );
      return ids;
    });
  }

  async pending(): Promise<PendingQuestion[]> {
    const questions = await this.db
      .select({ id: question.id, level: question.level, domain: question.domain, statement: question.statement })
      .from(question)
      .where(eq(question.status, "pending"))
      .orderBy(asc(question.createdAt), asc(question.id));
    if (questions.length === 0) return [];
    const links = await this.db
      .select({
        questionId: questionNotion.questionId,
        slug: notion.slug,
        title: notion.title,
        level: notion.level,
        domain: notion.domain,
      })
      .from(questionNotion)
      .innerJoin(notion, eq(notion.id, questionNotion.notionId))
      .where(
        inArray(
          questionNotion.questionId,
          questions.map((q) => q.id),
        ),
      )
      .orderBy(asc(notion.slug));
    const notionsOf = new Map<string, PendingQuestion["notions"]>();
    for (const { questionId, ...n } of links) notionsOf.set(questionId, [...(notionsOf.get(questionId) ?? []), n]);
    return questions.map((q) => ({ ...q, notions: notionsOf.get(q.id) ?? [] }));
  }

  async referenceAnswer(questionId: string): Promise<(ReferenceAnswer & { level: Level; statement: string }) | null> {
    const [found] = await this.db
      .select({
        solution: question.solution,
        explanation: question.explanation,
        level: question.level,
        statement: question.statement,
      })
      .from(question)
      .where(and(eq(question.id, questionId), eq(question.status, "pending")));
    return found ?? null;
  }

  async settle(questionId: string, verdict: Verdict): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      // One statement: two verdicts on the same question cannot both find it pending.
      const [settled] = await tx
        .update(question)
        .set({ status: verdict.agrees ? "verified" : "refused" })
        .where(and(eq(question.id, questionId), eq(question.status, "pending")))
        .returning({ id: question.id, level: question.level });
      if (!settled) return false;
      await tx.insert(questionVerification).values({
        questionId,
        level: settled.level,
        ...(verdict.agrees ? { outcome: "verified" } : { outcome: "refused", reason: verdict.reason }),
      });
      return true;
    });
  }

  links(): Promise<QuestionNotionLink[]> {
    return this.db
      .select({
        questionId: question.id,
        domain: question.domain,
        status: question.status,
        questionLevel: question.level,
        slug: notion.slug,
        notionLevel: notion.level,
      })
      .from(questionNotion)
      .innerJoin(question, eq(question.id, questionNotion.questionId))
      .innerJoin(notion, eq(notion.id, questionNotion.notionId))
      .orderBy(asc(question.domain), asc(question.id), asc(notion.slug));
  }

  async countByStatus(): Promise<QuestionStatusCounts> {
    const rows = await this.db.select({ status: question.status, count: count() }).from(question).groupBy(question.status);
    // Every status present, at 0 when no question has it; a new status fails to typecheck here.
    const counts: QuestionStatusCounts = { pending: 0, verified: 0, refused: 0 };
    for (const row of rows) counts[row.status] = row.count;
    return counts;
  }

  async refused(limit: number, cells?: BankCell[]): Promise<RefusedQuestion[]> {
    if (cells?.length === 0) return [];
    const inCells = cells && or(...cells.map((c) => and(eq(question.level, c.level), eq(question.domain, c.domain))));
    return this.db
      .select({
        id: question.id,
        level: question.level,
        domain: question.domain,
        statement: question.statement,
        // A question with no notion gets an empty list, not `{NULL}`.
        notions: sql<string[]>`coalesce(array_agg(${notion.slug} order by ${notion.slug}) filter (where ${notion.slug} is not null), '{}')`,
        // The reason of its latest refusal.
        reason: sql<string | null>`(
          select ${questionVerification.reason} from ${questionVerification}
          where ${questionVerification.questionId} = ${question.id} and ${questionVerification.outcome} = 'refused'
          order by ${questionVerification.createdAt} desc limit 1)`,
        writtenAt: question.createdAt,
      })
      .from(question)
      .leftJoin(questionNotion, eq(questionNotion.questionId, question.id))
      .leftJoin(notion, eq(notion.id, questionNotion.notionId))
      .where(and(eq(question.status, "refused"), inCells))
      .groupBy(question.id)
      .orderBy(desc(question.createdAt), desc(question.id))
      .limit(limit);
  }
}
