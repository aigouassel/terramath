import { describe, expect, it, vi } from "vitest";
import { retryDelay, urlAnswerWith, urlLoadsWith } from "./url-loads.ts";

/**
 * A fetch that answers the given statuses in turn (`"down"`: the network fails); `[status, retryAfter]`
 * also sends a `Retry-After` header.
 */
function answering(...answers: (number | "down" | [number, string])[]) {
  const queue = [...answers];
  return vi.fn(async () => {
    const next = queue.shift();
    if (next === undefined || next === "down") throw new TypeError("fetch failed");
    const [status, retryAfter] = Array.isArray(next) ? next : [next, undefined];
    return new Response(null, { status, headers: retryAfter ? { "retry-after": retryAfter } : {} });
  });
}

const check = (fetch: ReturnType<typeof answering>) => urlLoadsWith({ fetch, sleep: async () => {} });

describe("urlLoads", () => {
  it("accepts a link that answers 200", async () => {
    expect(await check(answering(200))("https://fr.wikipedia.org/wiki/Lemme")).toBe(true);
  });

  it("refuses a link that is not https, without loading it", async () => {
    const fetch = answering(200);

    expect(await check(fetch)("http://example.org/notes.pdf")).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("calls a 404 dead at once: the document is gone", async () => {
    const fetch = answering(404, 200);

    expect(await check(fetch)("https://example.org/gone.pdf")).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("tries again after no answer, a server error or too many requests", async () => {
    expect(await check(answering("down", 200))("https://example.org/a.pdf")).toBe(true);
    expect(await check(answering(503, 200))("https://example.org/b.pdf")).toBe(true);
    expect(await check(answering(429, 200))("https://example.org/c.pdf")).toBe(true);
  });

  it("calls a link dead when the second attempt fails too", async () => {
    const fetch = answering("down", 502);

    expect(await check(fetch)("https://example.org/slow.pdf")).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("waits as long as a 429 asks before the second attempt, within a cap", async () => {
    const sleep = vi.fn(async () => {});
    const answer = urlAnswerWith({ fetch: answering([429, "3"], 200), sleep });

    expect(await answer("https://fr.wikipedia.org/wiki/Lemme")).toBe(200);
    expect(sleep).toHaveBeenCalledWith(3000);
  });
});

describe("urlAnswer", () => {
  const answer = (fetch: ReturnType<typeof answering>) => urlAnswerWith({ fetch, sleep: async () => {} });

  it("gives the status of the last attempt, so a script can say why a link fails", async () => {
    expect(await answer(answering(404))("https://example.org/gone.pdf")).toBe(404);
    expect(await answer(answering(429, 429))("https://fr.wikipedia.org/wiki/Lemme")).toBe(429);
  });

  it("tells no answer and a link that is not https apart", async () => {
    expect(await answer(answering("down", "down"))("https://example.org/slow.pdf")).toBe("no_answer");
    expect(await answer(answering(200))("http://example.org/notes.pdf")).toBe("not_https");
  });
});

describe("retryDelay", () => {
  it("waits one second when the site says nothing, or something unreadable", () => {
    expect(retryDelay(null)).toBe(1000);
    expect(retryDelay("soon")).toBe(1000);
  });

  it("reads seconds or an HTTP date, and never waits more than five seconds", () => {
    expect(retryDelay("2")).toBe(2000);
    expect(retryDelay("120")).toBe(5000);
    const now = Date.parse("Sun, 20 Dec 2026 10:00:00 GMT");
    expect(retryDelay("Sun, 20 Dec 2026 10:00:04 GMT", now)).toBe(4000);
  });
});
