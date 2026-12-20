import type { CheckUrl } from "@terramath/domain/quiz";

/** How long one attempt may take: a PDF on a slow university server needs more than a page. */
const ATTEMPT_TIMEOUT_MS = 15_000;
/** The pause before the second attempt, when the site does not say how long to wait. */
const RETRY_DELAY_MS = 1_000;
/** The longest wait a site's `Retry-After` may ask for: past it, the second attempt goes anyway. */
const MAX_RETRY_DELAY_MS = 5_000;

/** What a link finally answered: its HTTP status, no answer at all (network failure, timeout), or not https. */
export type UrlAnswer = number | "no_answer" | "not_https";

/** One attempt: the status and the `Retry-After` header, or no answer. */
type Attempt = { status: number; retryAfter: string | null } | "no_answer";

/** Whether an attempt is worth trying again: no answer, a server error, or too many requests. */
const transient = (attempt: Attempt) =>
  attempt === "no_answer" || attempt.status === 429 || attempt.status >= 500;

/**
 * How long to wait before the second attempt. A 429 or 503 may say so in `Retry-After`, as seconds
 * or as an HTTP date (RFC 9110, §10.2.3): Wikipedia, where most references point, answers 429 to
 * checks that come too fast. The wait is capped, so a site cannot hold the check for minutes.
 */
export function retryDelay(retryAfter: string | null, now: number = Date.now()): number {
  if (retryAfter === null) return RETRY_DELAY_MS;
  const seconds = Number(retryAfter);
  const ms = Number.isFinite(seconds) && retryAfter.trim() !== "" ? seconds * 1000 : Date.parse(retryAfter) - now;
  if (Number.isNaN(ms)) return RETRY_DELAY_MS;
  return Math.min(Math.max(ms, RETRY_DELAY_MS), MAX_RETRY_DELAY_MS);
}

/** Whether a final answer means the link loads: 2xx, redirects followed. */
export const loads = (answer: UrlAnswer) => typeof answer === "number" && answer >= 200 && answer < 300;

/**
 * What a reference URL finally answers, over https, redirects followed. An answer that may pass (no
 * answer, 5xx, 429) gets a second attempt, after the wait the site asks for, before it is final; any
 * other answer, a 404 first of all, is final at once.
 *
 * @param deps injectable for tests: `fetch`, and the pause between the two attempts
 */
export function urlAnswerWith(deps: {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}): (url: string) => Promise<UrlAnswer> {
  const attempt = async (url: string): Promise<Attempt> => {
    try {
      const response = await deps.fetch(url, {
        redirect: "follow",
        headers: { "user-agent": "terramath-bank-check/1.0" },
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      await response.body?.cancel();
      return { status: response.status, retryAfter: response.headers.get("retry-after") };
    } catch {
      return "no_answer";
    }
  };

  return async (url) => {
    if (!url.startsWith("https://")) return "not_https";
    let result = await attempt(url);
    if (transient(result)) {
      await deps.sleep(retryDelay(result === "no_answer" ? null : result.retryAfter));
      result = await attempt(url);
    }
    return result === "no_answer" ? result : result.status;
  };
}

/**
 * Whether a reference URL loads: its final answer is 2xx. The rule of the bank function and of
 * `db:seed-bank`: the product never shows a link that does not work.
 */
export function urlLoadsWith(deps: { fetch: typeof fetch; sleep: (ms: number) => Promise<void> }): CheckUrl {
  const answer = urlAnswerWith(deps);
  return async (url) => loads(await answer(url));
}

const network = {
  fetch: (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => fetch(input, init),
  sleep: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
};

/** What a link answers, against the real network: the scripts print it next to a link that fails. */
export const urlAnswer = urlAnswerWith(network);

/** The check against the real network. */
export const urlLoads: CheckUrl = urlLoadsWith(network);
