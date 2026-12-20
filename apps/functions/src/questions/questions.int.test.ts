import { DrizzleWorkshopRepository } from "@terramath/db/quiz";
import { notion, question, questionNotion, questionVerification, reference } from "@terramath/db/schema";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { bankOn, inRolledBackTransaction } from "../../test/db.ts";

describe("the question workshop against the database", () => {
  it("takes a question from the writer to the verifier: pending, then verified, with its notion and reference", async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const [someNotion] = await tx.select().from(notion).limit(1);
      const submitted = {
        level: someNotion!.level,
        domain: someNotion!.domain,
        statement: "Workshop test statement, never in the bank",
        solution: "42",
        explanation: "Because.",
        references: [{ title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" }],
        notions: [someNotion!.slug],
      };

      const brief = await (await call("GET", "/brief", "writer-key")).json();
      expect(brief.thinnest.length).toBeGreaterThan(0);

      const { results } = await (await call("POST", "/questions", "writer-key", { questions: [submitted, submitted] })).json();
      expect(results[0].accepted).toBe(true);
      expect(results[1]).toEqual({ accepted: false, reason: "duplicate" });
      const id: string = results[0].id;

      const [stored] = await tx.select().from(question).where(eq(question.id, id));
      expect(stored).toMatchObject({ status: "pending" });
      expect(await tx.select().from(reference).where(eq(reference.questionId, id))).toHaveLength(1);
      expect(await tx.select().from(questionNotion).where(eq(questionNotion.questionId, id))).toEqual([
        { questionId: id, notionId: someNotion!.id },
      ]);

      const pending = await (await call("GET", "/pending", "verifier-key")).json();
      expect(pending.questions).toContainEqual({
        id,
        level: submitted.level,
        domain: submitted.domain,
        statement: submitted.statement,
        notions: [{ slug: someNotion!.slug, title: someNotion!.title, level: someNotion!.level, domain: someNotion!.domain }],
      });

      const opened = await (await call("POST", `/pending/${id}/answer`, "verifier-key", { answer: "42" })).json();
      expect(opened).toMatchObject({ solution: "42", explanation: "Because." });
      const verdict = await call("POST", `/pending/${id}/verdict`, "verifier-key", { agrees: true, ticket: opened.ticket });
      expect(await verdict.json()).toEqual({ status: "verified" });

      const [settled] = await tx.select().from(question).where(eq(question.id, id));
      expect(settled!.status).toBe("verified");
      expect(await tx.select().from(questionVerification).where(eq(questionVerification.questionId, id))).toEqual([
        expect.objectContaining({ level: submitted.level, outcome: "verified", reason: null }),
      ]);
      // Settled once: it is no longer pending.
      expect((await call("POST", `/pending/${id}/answer`, "verifier-key", { answer: "42" })).status).toBe(404);
    });
  });

  it("keeps the reason of a refusal, and rejects a notion that does not exist or is of another level", async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const [someNotion] = await tx.select().from(notion).limit(1);
      const base = {
        level: someNotion!.level,
        domain: someNotion!.domain,
        solution: "S",
        explanation: "E",
        references: [{ title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" }],
      };

      const { results } = await (
        await call("POST", "/questions", "writer-key", {
          questions: [
            { ...base, statement: "Workshop test, unknown notion", notions: ["no-such-notion-in-the-graph"] },
            { ...base, statement: "Workshop test, to refuse", notions: [someNotion!.slug] },
            {
              ...base,
              level: someNotion!.level === "L3" ? "M1" : "L3",
              statement: "Workshop test, notion of another level",
              notions: [someNotion!.slug],
            },
          ],
        })
      ).json();
      expect(results[0]).toEqual({ accepted: false, reason: "unknown_notion", detail: "no-such-notion-in-the-graph" });
      expect(results[2]).toEqual({ accepted: false, reason: "notion_level_mismatch", detail: someNotion!.slug });
      const id: string = results[1].id;

      const opened = await (await call("POST", `/pending/${id}/answer`, "verifier-key", { answer: "T" })).json();
      await call("POST", `/pending/${id}/verdict`, "verifier-key", { agrees: false, ticket: opened.ticket, reason: "I find T, not S" });

      const [refused] = await tx.select().from(question).where(eq(question.id, id));
      expect(refused).toMatchObject({ status: "refused" });
      // The verdict is kept in the history, with the level the question was judged at.
      expect(await tx.select().from(questionVerification).where(eq(questionVerification.questionId, id))).toEqual([
        expect.objectContaining({ level: someNotion!.level, outcome: "refused", reason: "I find T, not S" }),
      ]);
    });
  });

  it("lists the latest refusals with their notions, and counts the questions by status", async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const workshop = new DrizzleWorkshopRepository(tx);
      const [someNotion] = await tx.select().from(notion).limit(1);
      const before = await workshop.countByStatus();

      const { results } = await (
        await call("POST", "/questions", "writer-key", {
          questions: [
            {
              level: someNotion!.level,
              domain: someNotion!.domain,
              statement: "Workshop test, to refuse and list",
              solution: "S",
              explanation: "E",
              references: [{ title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" }],
              notions: [someNotion!.slug],
            },
          ],
        })
      ).json();
      const id: string = results[0].id;
      expect(await workshop.countByStatus()).toEqual({ ...before, pending: before.pending + 1 });
      // Every link, with both levels: the question-levels report reads them.
      expect((await workshop.links()).filter((l) => l.questionId === id)).toEqual([
        {
          questionId: id,
          domain: someNotion!.domain,
          status: "pending",
          questionLevel: someNotion!.level,
          slug: someNotion!.slug,
          notionLevel: someNotion!.level,
        },
      ]);

      const opened = await (await call("POST", `/pending/${id}/answer`, "verifier-key", { answer: "T" })).json();
      await call("POST", `/pending/${id}/verdict`, "verifier-key", { agrees: false, ticket: opened.ticket, reason: "I find T, not S" });

      expect(await workshop.countByStatus()).toEqual({ ...before, refused: before.refused + 1 });
      // Written in this transaction, after every question of the bank: the latest.
      expect(await workshop.refused(1)).toEqual([
        {
          id,
          level: someNotion!.level,
          domain: someNotion!.domain,
          statement: "Workshop test, to refuse and list",
          notions: [someNotion!.slug],
          reason: "I find T, not S",
          writtenAt: expect.any(Date),
        },
      ]);
      // Asked for its cell, the refusal is there; asked for another cell, it is not.
      const [ofItsCell] = await workshop.refused(1, [{ level: someNotion!.level, domain: someNotion!.domain }]);
      expect(ofItsCell?.id).toBe(id);
      const otherLevel = someNotion!.level === "L3" ? "M1" : "L3";
      const ofAnother = await workshop.refused(1000, [{ level: otherLevel, domain: someNotion!.domain }]);
      expect(ofAnother.map((q) => q.id)).not.toContain(id);
      expect(await workshop.refused(1000, [])).toEqual([]);
    });
  });

  it("sends a pending question without notions with an empty list", async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const [someNotion] = await tx.select().from(notion).limit(1);
      const { results } = await (
        await call("POST", "/questions", "writer-key", {
          questions: [
            {
              level: someNotion!.level,
              domain: someNotion!.domain,
              statement: "Workshop test, without notions",
              solution: "S",
              explanation: "E",
              references: [{ title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" }],
              notions: [someNotion!.slug],
            },
          ],
        })
      ).json();
      const id: string = results[0].id;
      await tx.delete(questionNotion).where(eq(questionNotion.questionId, id));

      const pending = await (await call("GET", "/pending", "verifier-key")).json();
      expect(pending.questions.find((q: { id: string }) => q.id === id)?.notions).toEqual([]);
    });
  });

  it("keeps a refusal that names another level as an ordinary refusal: the question stays at its level", async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const [someNotion] = await tx.select().from(notion).limit(1);
      const level = someNotion!.level;
      const other = level === "L3" ? "M1" : "L3";
      const { results } = await (
        await call("POST", "/questions", "writer-key", {
          questions: [
            {
              level,
              domain: someNotion!.domain,
              statement: "Workshop test, said to be at another level",
              solution: "S",
              explanation: "E",
              references: [{ title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" }],
              notions: [someNotion!.slug],
            },
          ],
        })
      ).json();
      const id: string = results[0].id;

      const opened = await (await call("POST", `/pending/${id}/answer`, "verifier-key", { answer: "T" })).json();
      const res = await call("POST", `/pending/${id}/verdict`, "verifier-key", { agrees: false, ticket: opened.ticket, reason: `BAD_LEVEL: ${other}` });
      expect(await res.json()).toEqual({ status: "refused" });

      const [refused] = await tx.select().from(question).where(eq(question.id, id));
      expect(refused).toMatchObject({ level, status: "refused" });
    });
  });
});
