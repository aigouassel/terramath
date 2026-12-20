import type { Level } from "@terramath/domain/curriculum";
import type { BankCell, QuestionRevision, RevisionRepository } from "@terramath/domain/quiz";
import { and, eq, ne } from "drizzle-orm";
import type { Db } from "../client.ts";
import { notion, question, questionNotion, reference } from "../schema.ts";

/** The bank as a revision rewrites it, in Postgres with Drizzle. */
export class DrizzleRevisionRepository implements RevisionRepository {
  constructor(private readonly db: Db) {}

  async cellOf(questionId: string): Promise<BankCell | null> {
    const [found] = await this.db
      .select({ level: question.level, domain: question.domain })
      .from(question)
      .where(eq(question.id, questionId));
    return found ?? null;
  }

  async statementTaken(cell: BankCell, statement: string, exceptId: string): Promise<boolean> {
    const [taken] = await this.db
      .select({ id: question.id })
      .from(question)
      .where(
        and(eq(question.level, cell.level), eq(question.domain, cell.domain), eq(question.statement, statement), ne(question.id, exceptId)),
      )
      .limit(1);
    return taken !== undefined;
  }

  async revise(questionId: string, { statement, solution, explanation, references }: QuestionRevision): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const revised = await tx
        .update(question)
        .set({ statement, solution, explanation, status: "pending" })
        .where(eq(question.id, questionId))
        .returning({ id: question.id });
      if (revised.length === 0) return false;
      if (references) {
        await tx.delete(reference).where(eq(reference.questionId, questionId));
        await tx.insert(reference).values(references.map((r) => ({ questionId, ...r })));
      }
      return true;
    });
  }

  async statementOf(questionId: string): Promise<string | null> {
    const [found] = await this.db.select({ statement: question.statement }).from(question).where(eq(question.id, questionId));
    return found?.statement ?? null;
  }

  async notionLevelsOf(questionId: string): Promise<Level[]> {
    const rows = await this.db
      .select({ level: notion.level })
      .from(questionNotion)
      .innerJoin(notion, eq(notion.id, questionNotion.notionId))
      .where(eq(questionNotion.questionId, questionId));
    return rows.map((r) => r.level);
  }

  async move(questionId: string, level: Level): Promise<boolean> {
    const moved = await this.db
      .update(question)
      .set({ level, status: "pending" })
      .where(eq(question.id, questionId))
      .returning({ id: question.id });
    return moved.length > 0;
  }
}
