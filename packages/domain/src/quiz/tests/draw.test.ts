import { describe, expect, it, vi } from "vitest";
import { UsageMeter } from "../../account/entities/usage-meter.ts";
import type { UsageRepository } from "../../account/repositories/usage-repository.ts";
import { GenerationError } from "../entities/generation-error.ts";
import type { DrawRepository } from "../repositories/draw-repository.ts";
import type { Draft, DrawNotion, QuestionWriter } from "../types.ts";
import { canDrawOn, pickDrawNotion } from "../entities/pick-draw-notion.ts";
import { NotionLevelMismatch } from "../entities/notion-level.ts";
import { drawnOn, runDraw, startDomainDraw, startDraw } from "../usecases/draw-exercise.ts";
import { MAX_ATTEMPTS } from "../usecases/generate-questions.ts";

/* Drawing an exercise, with in-memory repositories: what is stored, and in which order. */

const NOTION: DrawNotion = { id: "n1", slug: "riemann-series", title: "Séries de Riemann", domain: "series", level: "L1-L2" };
const OTHER: DrawNotion = { id: "n2", slug: "alternating-series", title: "Séries alternées", domain: "series", level: "L1-L2" };
const BARE: DrawNotion = { id: "n3", slug: "abel-summation", title: "Transformation d'Abel", domain: "series", level: "L1-L2" };
const PRICED_CALL = { inputTokens: 10, outputTokens: 20, cacheReadTokens: 0, cacheWriteTokens: 0, webSearches: 0, costMicroUsd: 500 };
const classify = (e: unknown) => (e instanceof GenerationError ? e.failure : "internal");
const draft = (n: number): Draft => ({ statement: `Statement ${n}`, solution: "Solution", explanation: "Explanation" });

/** Every write lands in `log`, in order, so a test can check what happened before what. */
function memory({ generating = false } = {}) {
  const log: string[] = [];
  const usage: UsageRepository = {
    record: vi.fn(async (task, totals) => {
      log.push(`usage:${"drawId" in task ? task.drawId : "?"}:${totals.costMicroUsd}`);
    }),
    report: async () => null,
  };
  const draws: DrawRepository = {
    notion: async (slug) => (slug === NOTION.slug ? { ...NOTION, sheets: 2 } : slug === BARE.slug ? { ...BARE, sheets: 0 } : null),
    // BARE has the fewest exercises, but no sheet: it is never drawn. In L3, only notions without a sheet.
    candidates: async (_domain, level) =>
      level === "L1-L2"
        ? [{ ...OTHER, exercises: 4, sheets: 1 }, { ...NOTION, exercises: 1, sheets: 2 }, { ...BARE, exercises: 0, sheets: 0 }]
        : level === "L3"
          ? [{ ...BARE, level: "L3", exercises: 0, sheets: 0 }]
          : [],
    open: vi.fn(async () => (generating ? null : "d1")),
    statementsToAvoid: vi.fn(async () => ["Already in the bank"]),
    complete: vi.fn(async (_id, drawn) => {
      log.push(`complete:${drawn.question.statement}`);
    }),
    fail: vi.fn(async (_id, reason, kept) => {
      log.push(kept ? `fail:${reason}:kept ${kept.question.statement}` : `fail:${reason}`);
    }),
    latest: async () => null,
    markInterrupted: async () => 0,
  };
  return { log, usage, draws };
}

/** A writer whose drafts are numbered, and whose check agrees from the given attempt on. */
function writer(agreesFrom: number, overrides: Partial<QuestionWriter> = {}): QuestionWriter {
  let written = 0;
  return {
    write: vi.fn(async () => draft(++written)),
    check: vi.fn(async () => (written >= agreesFrom ? { agrees: true as const } : { agrees: false as const, issue: "Wrong answer" })),
    findReferences: async () => [],
    ...overrides,
  };
}

const JOB = { drawId: "d1", userId: "u1", notion: NOTION };

describe("startDraw", () => {
  it("opens a draw on the notion and hands the job to run", async () => {
    const { draws } = memory();

    expect(await startDraw(draws, "u1", "riemann-series")).toEqual(JOB);
    expect(draws.open).toHaveBeenCalledWith("u1", "n1");
  });

  it("refuses an unknown notion, without opening anything", async () => {
    const { draws } = memory();

    expect(await startDraw(draws, "u1", "nowhere")).toBe("unknown_notion");
    expect(draws.open).not.toHaveBeenCalled();
  });

  it("refuses a second draw while one is generating", async () => {
    expect(await startDraw(memory({ generating: true }).draws, "u1", "riemann-series")).toBe("draw_in_progress");
  });

  it("refuses a notion that has no sheet yet, without opening anything", async () => {
    const { draws } = memory();

    expect(await startDraw(draws, "u1", "abel-summation")).toBe("no_sheet");
    expect(draws.open).not.toHaveBeenCalled();
  });
});

describe("canDrawOn", () => {
  it("lets Claude write on a notion once it has a sheet, a course or a method", () => {
    expect(canDrawOn({ sheets: 0 })).toBe(false);
    expect(canDrawOn({ sheets: 1 })).toBe(true);
    expect(canDrawOn({ sheets: 2 })).toBe(true);
  });
});

describe("pickDrawNotion", () => {
  const candidate = (id: string, exercises: number) => ({ ...NOTION, id, exercises, sheets: 1 });

  it("takes a notion among those with the fewest exercises, at random", () => {
    const candidates = [candidate("a", 3), candidate("b", 0), candidate("c", 0), candidate("d", 1)];

    expect(pickDrawNotion(candidates, () => 0)?.id).toBe("b");
    expect(pickDrawNotion(candidates, () => 0.99)?.id).toBe("c");
  });

  it("takes nothing from an empty programme", () => {
    expect(pickDrawNotion([], () => 0)).toBeNull();
  });
});

describe("startDomainDraw", () => {
  it("opens a draw on the notion of the programme that has the fewest exercises, among those with a sheet", async () => {
    const { draws } = memory();

    expect(await startDomainDraw(draws, "u1", { domain: "series", level: "L1-L2" })).toEqual(JOB);
    expect(draws.open).toHaveBeenCalledWith("u1", "n1");
  });

  it("refuses a level where the domain has no notion, and a second draw", async () => {
    const { draws } = memory();

    expect(await startDomainDraw(draws, "u1", { domain: "series", level: "M1" })).toBe("no_notion");
    expect(draws.open).not.toHaveBeenCalled();
    expect(await startDomainDraw(memory({ generating: true }).draws, "u1", { domain: "series", level: "L1-L2" })).toBe("draw_in_progress");
  });

  it("refuses a programme where no notion has a sheet yet", async () => {
    const { draws } = memory();

    expect(await startDomainDraw(draws, "u1", { domain: "series", level: "L3" })).toBe("no_sheet");
    expect(draws.open).not.toHaveBeenCalled();
  });
});

describe("runDraw", () => {
  it("writes on the notion, in its domain and at its level, away from what the bank holds", async () => {
    const { draws, usage } = memory();
    const steps = writer(1);

    await runDraw({ writer: steps, draws, usage, meter: new UsageMeter(), classify }, JOB);

    expect(steps.write).toHaveBeenCalledWith(
      { domain: "series", level: "L1-L2", notion: "Séries de Riemann" },
      ["Already in the bank"],
      [],
      expect.anything(),
    );
  });

  it("records the cost, then completes the draw with the verified exercise on its notion", async () => {
    const { log, draws, usage } = memory();
    const meter = new UsageMeter();
    meter.record(PRICED_CALL);

    await runDraw({ writer: writer(2), draws, usage, meter, classify }, JOB);

    expect(log).toEqual(["usage:d1:500", "complete:Statement 2"]);
    expect(draws.complete).toHaveBeenCalledWith("d1", {
      notionId: "n1",
      question: { domain: "series", level: "L1-L2", notion: "Séries de Riemann", ...draft(2), references: [] },
    });
  });

  it("keeps the last draft when no attempt passes the check: the draw fails as unverified", async () => {
    const { log, draws, usage } = memory();
    const steps = writer(Infinity);
    const meter = new UsageMeter();
    meter.record(PRICED_CALL);

    await runDraw({ writer: steps, draws, usage, meter, classify }, JOB);

    expect(steps.write).toHaveBeenCalledTimes(MAX_ATTEMPTS);
    expect(log).toEqual(["usage:d1:500", `fail:unverified:kept Statement ${MAX_ATTEMPTS}`]);
    expect(draws.complete).not.toHaveBeenCalled();
  });

  it("still fails the draw when the last draft cannot be kept", async () => {
    const { log, draws, usage } = memory();
    vi.mocked(draws.fail).mockRejectedValueOnce(new Error("bank unreachable"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await runDraw({ writer: writer(Infinity), draws, usage, meter: new UsageMeter(), classify }, JOB);

    expect(log).toEqual(["usage:d1:0", "fail:unverified"]);
    vi.restoreAllMocks();
  });

  it("leaves nothing in the bank when Claude itself fails, and still records what was spent", async () => {
    const { log, draws, usage } = memory();
    const meter = new UsageMeter();
    meter.record(PRICED_CALL);
    const steps = writer(1, { write: async () => Promise.reject(new GenerationError("insufficient_credit")) });

    await runDraw({ writer: steps, draws, usage, meter, classify }, JOB);

    expect(log).toEqual(["usage:d1:500", "fail:insufficient_credit"]);
  });

  it("fails the draw when its exercise cannot be stored", async () => {
    const { log, draws, usage } = memory();
    vi.mocked(draws.complete).mockRejectedValueOnce(new Error("database gone"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await runDraw({ writer: writer(1), draws, usage, meter: new UsageMeter(), classify }, JOB);

    expect(log).toEqual(["usage:d1:0", "fail:internal"]);
    vi.restoreAllMocks();
  });
});

describe("drawnOn", () => {
  const exercise = { domain: "series" as const, statement: "S", solution: "Sol", explanation: "E" };

  it("puts the exercise on its notion when both are at the same level", () => {
    expect(drawnOn(NOTION, { ...exercise, level: "L1-L2" })).toEqual({ notionId: "n1", question: { ...exercise, level: "L1-L2" } });
  });

  it("refuses to store an exercise on a notion of another level", () => {
    expect(() => drawnOn(NOTION, { ...exercise, level: "M1" })).toThrow(NotionLevelMismatch);
  });
});
