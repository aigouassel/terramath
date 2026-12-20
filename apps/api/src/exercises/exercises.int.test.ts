import { EXERCISE_ERRORS, LEVELS, type Level, type QuestionStatus } from "@terramath/sdk";
import { asc } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp } from "../../test/app.ts";
import { inRolledBackTransaction } from "../../test/db.ts";
import { createTestIssuer } from "../../test/jwt.ts";
import { sqlClient, type Db } from "../db/client.ts";
import { notion, questionNotion } from "@terramath/db/schema";
import { addToBank } from "@terramath/db/quiz";

/*
 * The page of an exercise through the API, against the real database (Neon dev branch): a
 * public route, called without any token. Each test runs in a rolled-back transaction.
 */

let issuer: Awaited<ReturnType<typeof createTestIssuer>>;

beforeAll(async () => {
  issuer = await createTestIssuer();
});

afterAll(async () => {
  await sqlClient.end();
});

/** An anonymous request: no Authorization header. */
function call(tx: Db, path: string) {
  return createTestApp(tx, issuer).request(`/api${path}`);
}

const REFERENCE = { title: "Lemme", url: "https://fr.wikipedia.org/wiki/Lemme", source: "Wikipédia", scope: "topic" as const, note: "Note" };

/** A bank question with one reference, standing where `status` says. */
async function bankQuestion(tx: Db, status: QuestionStatus) {
  const [id] = await addToBank(
    tx,
    [{ level: "L3", domain: "groups", statement: "Exercise statement", solution: "The solution", explanation: "The proof", references: [REFERENCE] }],
    status,
  );
  return id!;
}

describe("GET /api/exercises/:id", () => {
  it("shows, without an account, a verified question whole, with the notions it touches", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await bankQuestion(tx, "verified");
      // Two notions of the graph, whichever: the page lists them by title.
      const two = await tx.select().from(notion).orderBy(asc(notion.slug)).limit(2);
      await tx.insert(questionNotion).values(two.map((n) => ({ questionId: id, notionId: n.id })));

      const res = await call(tx, `/exercises/${id}`);

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
      const body = await res.json();
      expect(body).toMatchObject({
        id,
        level: "L3",
        domain: "groups",
        statement: "Exercise statement",
        solution: "The solution",
        explanation: "The proof",
        references: [REFERENCE],
      });
      expect(body.notions.map((n: { slug: string }) => n.slug).sort()).toEqual(two.map((n) => n.slug).sort());
      expect(Object.keys(body.notions[0]).sort()).toEqual(["domain", "level", "slug", "title"]);
    });
  });

  it("shows an exercise without notions", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await bankQuestion(tx, "verified");

      expect((await (await call(tx, `/exercises/${id}`)).json()).notions).toEqual([]);
    });
  });

  it("answers 404 for a pending or refused question, an unknown one, and a malformed id", async () => {
    await inRolledBackTransaction(async (tx) => {
      const ids = [await bankQuestion(tx, "pending"), await bankQuestion(tx, "refused"), "00000000-0000-4000-8000-000000000000", "not-a-uuid"];

      for (const id of ids) {
        const res = await call(tx, `/exercises/${id}`);
        expect(res.status).toBe(404);
        expect(await res.json()).toEqual({ error: EXERCISE_ERRORS.notFound });
      }
    });
  });
});

describe("GET /api/exercises", () => {
  it("lists, without an account, the verified questions of the bank by their statement, and no other", async () => {
    await inRolledBackTransaction(async (tx) => {
      const verified = await bankQuestion(tx, "verified");
      const hidden = [await bankQuestion(tx, "pending"), await bankQuestion(tx, "refused")];

      const res = await call(tx, "/exercises");

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
      const { exercises } = (await res.json()) as { exercises: { id: string; level: Level }[] };
      expect(exercises.find((e) => e.id === verified)).toEqual({ id: verified, level: "L3", domain: "groups", statement: "Exercise statement" });
      expect(exercises.filter((e) => hidden.includes(e.id))).toEqual([]);
      // By level: the order of the programme, every level of it.
      const levels = exercises.map((e) => LEVELS.indexOf(e.level));
      expect(levels).not.toContain(-1);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
    });
  });
});
