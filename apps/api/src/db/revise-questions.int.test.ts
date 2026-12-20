import { addToBank, DrizzleRevisionRepository } from "@terramath/db/quiz";
import { notion, question, questionNotion, questionVerification, reference } from "@terramath/db/schema";
import { moveQuestion, reviseQuestion } from "@terramath/domain/quiz";
import { asc, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { inRolledBackTransaction } from "../../test/db.ts";
import { sqlClient, type Db } from "./client.ts";

/*
 * Revising a bank question (db:revise-questions) against the real database (Neon dev branch):
 * what changes, and what stays. Each test runs in a rolled-back transaction.
 */

afterAll(async () => {
  await sqlClient.end();
});

const SYLOW = {
  title: "Théorèmes de Sylow",
  url: "https://fr.wikipedia.org/wiki/Th%C3%A9or%C3%A8mes_de_Sylow",
  source: "Wikipédia",
  scope: "topic" as const,
};
const LEMMA = { title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "question" as const };

const REVISION = {
  statement: "Revision test: montrer qu'un groupe d'ordre 15 est cyclique.",
  solution: "Il est isomorphe à Z/15Z.",
  explanation: "Ses sous-groupes de Sylow sont uniques, donc distingués.",
};

/** A question refused once, with a notion and a reference, as the verifier leaves it. */
async function refusedQuestion(tx: Db) {
  const [someNotion] = await tx.select().from(notion).orderBy(asc(notion.slug)).limit(1);
  if (!someNotion) throw new Error("no notion: run db:seed-notions");
  const [id] = await addToBank(
    tx,
    [
      {
        level: someNotion.level,
        domain: someNotion.domain,
        statement: "Revision test: combien de 5-Sylow a un groupe d'ordre 15 ?",
        solution: "1",
        explanation: "Par les théorèmes de Sylow.",
        references: [SYLOW],
      },
    ],
    "refused",
  );
  if (!id) throw new Error("The test question was not stored");
  await tx.insert(questionNotion).values({ questionId: id, notionId: someNotion.id });
  await tx
    .insert(questionVerification)
    .values({ questionId: id, level: someNotion.level, outcome: "refused", reason: "Contournable : un calcul direct suffit." });
  return { id, notion: someNotion };
}

describe("revising a bank question against the database", () => {
  it("rewrites it and makes it pending, keeping its id, cell, notions, references and verdicts", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { id, notion: itsNotion } = await refusedQuestion(tx);

      expect(await reviseQuestion(new DrizzleRevisionRepository(tx), id, REVISION)).toBe("revised");

      const [revised] = await tx.select().from(question).where(eq(question.id, id));
      expect(revised).toMatchObject({ ...REVISION, status: "pending", level: itsNotion.level, domain: itsNotion.domain });
      expect(await tx.select({ notionId: questionNotion.notionId }).from(questionNotion).where(eq(questionNotion.questionId, id))).toEqual([
        { notionId: itsNotion.id },
      ]);
      const references = await tx.select().from(reference).where(eq(reference.questionId, id));
      expect(references).toMatchObject([SYLOW]);
      const verdicts = await tx.select().from(questionVerification).where(eq(questionVerification.questionId, id));
      expect(verdicts).toMatchObject([{ outcome: "refused", reason: "Contournable : un calcul direct suffit." }]);
    });
  });

  it("replaces every reference when the revision gives some", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { id } = await refusedQuestion(tx);

      expect(await reviseQuestion(new DrizzleRevisionRepository(tx), id, { ...REVISION, references: [LEMMA] })).toBe("revised");

      const references = await tx.select().from(reference).where(eq(reference.questionId, id));
      expect(references).toEqual([{ id: expect.any(String), questionId: id, ...LEMMA, note: null }]);
    });
  });

  it("writes nothing for an unknown id, a blank field, or the statement of another question of the cell", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { id, notion: itsNotion } = await refusedQuestion(tx);
      const [other] = await addToBank(
        tx,
        [{ level: itsNotion.level, domain: itsNotion.domain, statement: REVISION.statement, solution: "x", explanation: "y" }],
        "verified",
      );
      const bank = new DrizzleRevisionRepository(tx);
      const [before] = await tx.select().from(question).where(eq(question.id, id));

      expect(await reviseQuestion(bank, "00000000-0000-4000-8000-000000000000", REVISION)).toBe("not_found");
      expect(await reviseQuestion(bank, id, { ...REVISION, solution: " " })).toBe("blank");
      expect(await reviseQuestion(bank, id, REVISION)).toBe("duplicate");

      expect(await tx.select().from(question).where(eq(question.id, id))).toEqual([before]);
      // Its own statement is no duplicate: the other question may be revised to keep it.
      expect(await reviseQuestion(bank, other!, { ...REVISION, solution: "z" })).toBe("revised");
    });
  });
});

describe("moving a bank question to another level against the database", () => {
  it("moves it onto the level of its notions and makes it pending, keeping its wording, notions and verdicts", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { id, notion: itsNotion } = await refusedQuestion(tx);
      const other = itsNotion.level === "M2" ? "M1" : "M2";
      // As the old relevelling left it: at another level than its notion.
      await tx.update(question).set({ level: other, status: "verified" }).where(eq(question.id, id));

      expect(await moveQuestion(new DrizzleRevisionRepository(tx), id, itsNotion.level)).toBe("moved");

      const [moved] = await tx.select().from(question).where(eq(question.id, id));
      expect(moved).toMatchObject({ level: itsNotion.level, status: "pending", statement: "Revision test: combien de 5-Sylow a un groupe d'ordre 15 ?" });
      expect(await tx.select({ notionId: questionNotion.notionId }).from(questionNotion).where(eq(questionNotion.questionId, id))).toEqual([
        { notionId: itsNotion.id },
      ]);
      expect(await tx.select().from(questionVerification).where(eq(questionVerification.questionId, id))).toHaveLength(1);
    });
  });

  it("writes nothing for a level other than its notions'", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { id, notion: itsNotion } = await refusedQuestion(tx);
      const [before] = await tx.select().from(question).where(eq(question.id, id));

      expect(await moveQuestion(new DrizzleRevisionRepository(tx), id, itsNotion.level === "M2" ? "M1" : "M2")).toBe("notion_level_mismatch");
      expect(await tx.select().from(question).where(eq(question.id, id))).toEqual([before]);
    });
  });
});
