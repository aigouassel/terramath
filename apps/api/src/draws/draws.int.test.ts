import { ClaudeModule } from "@terramath/claude";
import { DrizzleAnthropicKeyRepository } from "@terramath/db/account";
import { addToBank, DrizzleDrawRepository } from "@terramath/db/quiz";
import { claudeUsage, exerciseDraw, notion, question, questionNotion, sheet, student, studentDomainLevel, userProfile } from "@terramath/db/schema";
import { AnthropicKey, type UsageMeter } from "@terramath/domain/account";
import { GenerationError, MAX_ATTEMPTS, type Slot } from "@terramath/domain/quiz";
import { DRAW_ERRORS, LatestDraw, NOTION_ERRORS, NotionDetail } from "@terramath/sdk";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { backgroundTasks, createTestApp, fakeWriter, testKeyring } from "../../test/app.ts";
import { clearHistory, inRolledBackTransaction, TEST_EMAIL, testAccountId } from "../../test/db.ts";
import { createTestIssuer } from "../../test/jwt.ts";
import type { AppDeps } from "../app.ts";
import { sqlClient, type Db } from "../db/client.ts";

/*
 * Drawing an exercise through the API, against the real database (Neon dev branch, notions
 * synced by db:seed-notions), with fake writing steps: no call to Claude. Each test runs in a
 * rolled-back transaction.
 */

const USER_KEY = "sk-ant-api03-draw-test-key-0123456789";
const SLUG = "diagonalization";

let issuer: Awaited<ReturnType<typeof createTestIssuer>>;
let testUserId: string;

beforeAll(async () => {
  issuer = await createTestIssuer();
  testUserId = await testAccountId();
});

afterAll(async () => {
  await sqlClient.end();
});

/** The test account without any draw and, unless told otherwise, with a saved key. */
async function resetTestAccount(tx: Db, { withKey = true } = {}) {
  await tx.insert(userProfile).values({ id: testUserId }).onConflictDoNothing();
  await clearHistory(tx, testUserId);
  if (withKey) await new DrizzleAnthropicKeyRepository(tx, testKeyring).save(testUserId, AnthropicKey.create(USER_KEY));
}

async function call(tx: Db, method: string, path: string, overrides: Partial<AppDeps> = {}) {
  const app = createTestApp(tx, issuer, overrides);
  const token = await issuer.sign(testUserId, { email: TEST_EMAIL });
  return app.request(`/api${path}`, { method, headers: { Authorization: `Bearer ${token}` } });
}

const latest = async (tx: Db) => LatestDraw.parse(await (await call(tx, "GET", "/draws/latest")).json()).draw;

async function theNotion(tx: Db) {
  const [found] = await tx.select().from(notion).where(eq(notion.slug, SLUG));
  if (!found) throw new Error(`Notion ${SLUG} missing from the dev branch: run db:seed-notions.`);
  return found;
}

/** Takes the notions' sheets out of the verified ones (back to `pending`): as if they had none yet. */
async function withoutSheets(tx: Db, notionIds: string[]) {
  await tx.update(sheet).set({ status: "pending" }).where(inArray(sheet.notionId, notionIds));
}

/** The notions, among these, that have a verified sheet. */
async function withSheets(tx: Db, notionIds: string[]): Promise<Set<string>> {
  const rows = await tx
    .selectDistinct({ notionId: sheet.notionId })
    .from(sheet)
    .where(and(inArray(sheet.notionId, notionIds), eq(sheet.status, "verified")));
  return new Set(rows.map((r) => r.notionId));
}

/** The questions on the notion, whatever their status. */
function questionsOn(tx: Db, notionId: string) {
  return tx
    .select({ id: question.id, status: question.status, statement: question.statement, domain: question.domain, level: question.level })
    .from(questionNotion)
    .innerJoin(question, eq(question.id, questionNotion.questionId))
    .where(eq(questionNotion.notionId, notionId));
}

describe("POST /api/notions/:slug/draws", () => {
  it("answers 202 with a draw generating, then stores the verified exercise on its notion", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const target = await theNotion(tx);
      const before = (await questionsOn(tx, target.id)).map((q) => q.id);
      const background = backgroundTasks();
      const write = vi.fn(async () => ({ statement: "Drawn statement", solution: "Solution", explanation: "Explanation" }));
      // Each priced call lands on the meter of the draw, as with Claude.
      const createWriter = (_key: string, meter: UsageMeter) => {
        meter.record(ClaudeModule.priceCall({ model: "claude-opus-5-5", usage: { input_tokens: 1_000, output_tokens: 2_000 } }));
        return fakeWriter({ write });
      };

      const res = await call(tx, "POST", `/notions/${SLUG}/draws`, { createWriter, runInBackground: background.runInBackground });

      expect(res.status).toBe(202);
      const started = (await res.json()) as { id: string };
      expect(started).toEqual({
        id: started.id,
        notion: { slug: SLUG, title: target.title, domain: target.domain, level: target.level },
        status: "generating",
      });

      await background.settle();

      // Written on the notion, in its domain and at its level.
      expect(write).toHaveBeenCalledWith({ domain: target.domain, level: target.level, notion: target.title }, expect.any(Array), [], expect.anything());
      const [drawn] = (await questionsOn(tx, target.id)).filter((q) => !before.includes(q.id));
      expect(drawn).toMatchObject({ status: "verified", statement: "Drawn statement", domain: target.domain, level: target.level });

      const draw = await latest(tx);
      expect(draw).toMatchObject({ id: started.id, status: "ready", exerciseId: drawn!.id });
      expect(draw?.status === "ready" && draw.usage?.costUsd).toBeGreaterThan(0);
      const [spent] = await tx.select().from(claudeUsage).where(eq(claudeUsage.drawId, started.id));
      expect(spent).toMatchObject({ userId: testUserId, quizId: null, purpose: "generation" });

      // The notion's page lists it, and it has its own page.
      const detail = NotionDetail.parse(await (await createTestApp(tx, issuer).request(`/api/notions/${SLUG}`)).json());
      expect(detail.exercises.map((e) => e.id)).toContain(drawn!.id);
      expect((await createTestApp(tx, issuer).request(`/api/exercises/${drawn!.id}`)).status).toBe(200);
    });
  });

  it("shows the writer the notion's own statements first, among those of its domain and level", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const target = await theNotion(tx);
      const base = { domain: target.domain, level: target.level, solution: "S", explanation: "E" };
      const [onNotion] = await addToBank(tx, [{ ...base, statement: "On the notion" }], "verified");
      await tx.update(question).set({ createdAt: new Date("2020-01-01T00:00:00Z") }).where(eq(question.id, onNotion!));
      await tx.insert(questionNotion).values({ questionId: onNotion!, notionId: target.id });
      await addToBank(tx, [{ ...base, statement: "Refused" }], "refused");
      const write = vi.fn(async (_slot: Slot, _avoid: readonly string[]) => ({ statement: "Drawn statement", solution: "Solution", explanation: "Explanation" }));

      const background = backgroundTasks();

      await call(tx, "POST", `/notions/${SLUG}/draws`, { createWriter: () => fakeWriter({ write }), runInBackground: background.runInBackground });
      await background.settle();

      const avoid = write.mock.calls[0]?.[1] ?? [];
      // However old, a statement of the notion comes before the rest of the domain.
      expect(avoid.indexOf("On the notion")).toBeGreaterThanOrEqual(0);
      expect(avoid.indexOf("On the notion")).toBeLessThan(await tx.$count(questionNotion, eq(questionNotion.notionId, target.id)));
      expect(avoid).not.toContain("Refused");
    });
  });

  it("keeps the last draft pending when no attempt passes the check: the draw fails as unverified", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const target = await theNotion(tx);
      const before = (await questionsOn(tx, target.id)).map((q) => q.id);
      let written = 0;
      const writer = fakeWriter({
        write: async () => ({ statement: `Draft ${++written}`, solution: "Solution", explanation: "Explanation" }),
        check: async () => ({ agrees: false, issue: "Wrong answer" }),
      });

      const res = await call(tx, "POST", `/notions/${SLUG}/draws`, { createWriter: () => writer });

      expect(res.status).toBe(202);
      await vi.waitFor(async () => expect((await latest(tx))?.status).toBe("failed"));
      expect(await latest(tx)).toMatchObject({ status: "failed", failure: "unverified" });

      const kept = (await questionsOn(tx, target.id)).filter((q) => !before.includes(q.id));
      expect(kept).toEqual([expect.objectContaining({ status: "pending", statement: `Draft ${MAX_ATTEMPTS}` })]);
      // Pending: nobody is served it.
      const detail = NotionDetail.parse(await (await createTestApp(tx, issuer).request(`/api/notions/${SLUG}`)).json());
      expect(detail.exercises.map((e) => e.id)).not.toContain(kept[0]!.id);
    });
  });

  it("leaves nothing in the bank when Claude itself fails", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const target = await theNotion(tx);
      const before = await questionsOn(tx, target.id);
      const writer = fakeWriter({ write: async () => Promise.reject(new GenerationError("insufficient_credit")) });

      await call(tx, "POST", `/notions/${SLUG}/draws`, { createWriter: () => writer });

      await vi.waitFor(async () => expect((await latest(tx))?.status).toBe("failed"));
      expect(await latest(tx)).toMatchObject({ status: "failed", failure: "insufficient_credit", usage: null });
      expect(await questionsOn(tx, target.id)).toHaveLength(before.length);
    });
  });

  it("refuses a second draw while one is generating, on any notion", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const background = backgroundTasks();
      // The first draw never ends within the test.
      const overrides = { createWriter: () => fakeWriter({ write: () => new Promise<never>(() => {}) }), runInBackground: background.runInBackground };

      expect((await call(tx, "POST", `/notions/${SLUG}/draws`, overrides)).status).toBe(202);
      const second = await call(tx, "POST", "/notions/eigenvalues/draws", overrides);

      expect(second.status).toBe(409);
      expect(await second.json()).toEqual({ error: DRAW_ERRORS.inProgress });
      expect(await tx.$count(exerciseDraw, eq(exerciseDraw.userId, testUserId))).toBe(1);
    });
  });

  it("asks for an Anthropic key, and opens nothing without one", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx, { withKey: false });

      const res = await call(tx, "POST", `/notions/${SLUG}/draws`);

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: DRAW_ERRORS.keyRequired });
      expect(await latest(tx)).toBeNull();
    });
  });

  it("refuses a notion that has no sheet yet, and opens nothing", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      await withoutSheets(tx, [(await theNotion(tx)).id]);

      const res = await call(tx, "POST", `/notions/${SLUG}/draws`);

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: DRAW_ERRORS.noSheet });
      expect(await latest(tx)).toBeNull();
    });
  });

  it("answers 404 for a notion that does not exist, and 401 without an account", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);

      const unknown = await call(tx, "POST", "/notions/no-such-notion/draws");
      expect(unknown.status).toBe(404);
      expect(await unknown.json()).toEqual({ error: NOTION_ERRORS.notFound });

      const anonymous = await createTestApp(tx, issuer).request(`/api/notions/${SLUG}/draws`, { method: "POST" });
      expect(anonymous.status).toBe(401);
      expect((await createTestApp(tx, issuer).request("/api/draws/latest")).status).toBe(401);
    });
  });
});

describe("POST /api/domains/:domain/draws", () => {
  const DOMAIN = "linear-algebra";

  /** The test student: what they favour, their own level, and the level kept for the domain. */
  async function asStudent(tx: Db, favourites: ("linear-algebra" | "groups")[], level: "L1-L2" | "L3" | "M1" | null, domainLevel?: "L1-L2" | "L3" | "M1") {
    await tx
      .insert(student)
      .values({ id: testUserId, level, favouriteDomains: favourites })
      .onConflictDoUpdate({ target: student.id, set: { level, favouriteDomains: favourites } });
    await tx.delete(studentDomainLevel).where(eq(studentDomainLevel.studentId, testUserId));
    if (domainLevel) await tx.insert(studentDomainLevel).values({ studentId: testUserId, domain: DOMAIN, level: domainLevel });
  }

  /** Asks for a draw from a domain's page, with this body. */
  async function drawFrom(tx: Db, domain: string, body: unknown, overrides: Partial<AppDeps> = {}) {
    const app = createTestApp(tx, issuer, overrides);
    const token = await issuer.sign(testUserId, { email: TEST_EMAIL });
    return app.request(`/api/domains/${domain}/draws`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("draws on a notion of the domain at the level asked, one with the fewest exercises, whatever the student favours", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      // Neither a favourite, nor the student's level, nor the one kept for the domain: the level asked decides.
      await asStudent(tx, ["groups"], "M1", "L3");
      const programme = await tx.select().from(notion).where(and(eq(notion.domain, DOMAIN), eq(notion.level, "L1-L2")));
      // Every notion of the programme but one with a sheet gets an exercise more than it.
      const sheeted = await withSheets(tx, programme.map((n) => n.id));
      const spared = programme.find((n) => sheeted.has(n.id));
      if (!spared) throw new Error(`No ${DOMAIN} notion of L1-L2 has a verified sheet on the dev branch: run db:seed-sheets.`);
      const others = programme.filter((n) => n !== spared);
      const linked = await tx.select({ notionId: questionNotion.notionId }).from(questionNotion).where(inArray(questionNotion.notionId, programme.map((n) => n.id)));
      const count = (id: string) => linked.filter((l) => l.notionId === id).length;
      const most = Math.max(...programme.map((n) => count(n.id)));
      for (const n of programme) {
        const missing = most + (n === spared ? 0 : 1) - count(n.id);
        const ids = await addToBank(tx, Array.from({ length: missing }, (_, i) => ({ domain: DOMAIN, level: "L1-L2" as const, statement: `Filler ${n.slug} ${i}`, solution: "S", explanation: "E" })), "pending");
        if (ids.length > 0) await tx.insert(questionNotion).values(ids.map((questionId) => ({ questionId, notionId: n.id })));
      }
      expect(others.length).toBeGreaterThan(0);
      const background = backgroundTasks();

      const res = await drawFrom(tx, DOMAIN, { level: "L1-L2" }, { runInBackground: background.runInBackground });

      expect(res.status).toBe(202);
      expect(await res.json()).toMatchObject({ status: "generating", notion: { slug: spared.slug, domain: DOMAIN, level: "L1-L2" } });
      await background.settle();
      const draw = await latest(tx);
      expect(draw).toMatchObject({ status: "ready", notion: { slug: spared.slug } });
      const onSpared = await questionsOn(tx, spared.id);
      expect(onSpared.some((q) => draw?.status === "ready" && q.id === draw.exerciseId && q.status === "verified")).toBe(true);
    });
  });

  it("never draws on a notion without a sheet, and refuses a programme where none has one", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const programme = await tx.select().from(notion).where(and(eq(notion.domain, DOMAIN), eq(notion.level, "L1-L2")));
      await withoutSheets(tx, programme.map((n) => n.id));

      const res = await drawFrom(tx, DOMAIN, { level: "L1-L2" });

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: DRAW_ERRORS.noSheet });
      expect(await latest(tx)).toBeNull();
    });
  });

  it("refuses a level the domain does not cover, and a body without a level", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const realAnalysisM1 = await tx.select().from(notion).where(and(eq(notion.domain, "real-analysis"), eq(notion.level, "M1")));
      expect(realAnalysisM1).toEqual([]);

      const uncovered = await drawFrom(tx, "real-analysis", { level: "M1" });
      expect(uncovered.status).toBe(409);
      expect(await uncovered.json()).toEqual({ error: DRAW_ERRORS.noNotion });

      for (const body of [{}, { level: "M3" }, null]) {
        const invalid = await drawFrom(tx, DOMAIN, body);
        expect(invalid.status).toBe(400);
        expect(await invalid.json()).toEqual({ error: DRAW_ERRORS.invalidLevel });
      }
      expect(await latest(tx)).toBeNull();
    });
  });

  it("asks for a key, and answers 404 for a domain that does not exist", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx, { withKey: false });
      await asStudent(tx, [DOMAIN], "L3");

      const noKey = await drawFrom(tx, DOMAIN, { level: "L3" });
      expect(noKey.status).toBe(409);
      expect(await noKey.json()).toEqual({ error: DRAW_ERRORS.keyRequired });
      expect((await drawFrom(tx, "alchemy", { level: "L3" })).status).toBe(404);
    });
  });
});

describe("a draw that ends late", () => {
  it("keeps a draw interrupted in the meantime failed, and its verified exercise in the bank", async () => {
    await inRolledBackTransaction(async (tx) => {
      await resetTestAccount(tx);
      const target = await theNotion(tx);
      const before = (await questionsOn(tx, target.id)).map((q) => q.id);
      const draws = new DrizzleDrawRepository(tx);
      const drawId = await draws.open(testUserId, target.id);

      // Another process started: what was generating is marked interrupted. Then the old one ends.
      expect(await draws.markInterrupted()).toBeGreaterThanOrEqual(1);
      await draws.complete(drawId!, {
        notionId: target.id,
        question: { domain: target.domain, level: target.level, statement: "Late", solution: "S", explanation: "E", references: [] },
      });

      expect(await latest(tx)).toMatchObject({ id: drawId, status: "failed", failure: "interrupted" });
      const kept = (await questionsOn(tx, target.id)).filter((q) => !before.includes(q.id));
      expect(kept).toEqual([expect.objectContaining({ status: "verified", statement: "Late" })]);
    });
  });
});
