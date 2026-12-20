import { describe, expect, it } from "vitest";
import { apiError, json, message, scriptedFetch, type Scripted } from "../../test/anthropic.ts";
import { UsageMeter } from "@terramath/domain/account";
import { classifyFailure } from "../anthropic/failure.ts";
import { SdkAnthropicGateway } from "../anthropic/sdk-gateway.ts";
import { ClaudeQuestionWriter } from "./question-writer.ts";
import { GenerationError, type Draft, type Slot } from "@terramath/domain/quiz";

/* claude.ts against a fake Anthropic (test/anthropic.ts): no network, no real key. */

function fakeAnthropic(...responses: Scripted[]) {
  const { fetch, requests } = scriptedFetch(...responses);
  const meter = new UsageMeter();
  const steps = new ClaudeQuestionWriter(new SdkAnthropicGateway("sk-ant-test", meter, { fetch, maxRetries: 0 }));
  return { steps, requests, meter };
}

const SLOT: Slot = { domain: "series", level: "L1-L2" };
const DRAFT: Draft = {
  statement: "La série $\\sum 1/n^2$ converge-t-elle ?",
  solution: "SECRET-ANSWER : oui.",
  explanation: "SECRET-PROOF : série de Riemann.",
};
const signal = () => new AbortController().signal;

describe("write", () => {
  it("asks Opus 5.5 at high effort, with the safety fallback, and returns the parsed draft", async () => {
    const { steps, requests } = fakeAnthropic(json(DRAFT));

    expect(await steps.write(SLOT, [], [], signal())).toEqual(DRAFT);
    expect(requests[0]).toMatchObject({ model: "claude-opus-5-5", fallbacks: "default", output_config: { effort: "high" } });
  });

  it("names the notion a drawn exercise must work on, and only then", async () => {
    const { steps, requests } = fakeAnthropic(json(DRAFT), json(DRAFT));

    await steps.write({ ...SLOT, notion: "Séries de Riemann" }, [], [], signal());
    await steps.write(SLOT, [], [], signal());

    const [drawn, plain] = requests.map((r) => JSON.stringify(r));
    expect(drawn).toContain("Notion: Séries de Riemann.");
    expect(drawn).toContain("must work on this notion");
    expect(drawn).toContain("noticeably simpler path");
    expect(plain).not.toContain("Notion:");
  });

  it("fails as \"refused\" when Claude declines, and still records the billed call", async () => {
    const { steps, meter } = fakeAnthropic(message([], "refusal"));

    await expect(steps.write(SLOT, [], [], signal())).rejects.toEqual(new GenerationError("refused"));
    expect(meter.totals).toMatchObject({ calls: 1, inputTokens: 100, outputTokens: 1_000 });
  });
});

describe("check", () => {
  it("solves blind first: the answer is only revealed in the second request", async () => {
    const solved = [{ type: "text", text: "Oui, c'est une série de Riemann convergente." }];
    const { steps, requests } = fakeAnthropic(message(solved), json({ verdict: "agree", issue: "" }));

    expect(await steps.check(SLOT, DRAFT, signal())).toEqual({ agrees: true });

    const [blind, compare] = requests.map((r) => JSON.stringify(r));
    expect(blind).toContain("converge-t-elle");
    expect(blind).not.toContain("SECRET-ANSWER");
    expect(blind).not.toContain("SECRET-PROOF");
    expect(compare).toContain("SECRET-ANSWER");
    // The checker's own solution is sent back unchanged before the comparison.
    expect(requests[1]!.messages).toMatchObject([{ role: "user" }, { role: "assistant", content: solved }, { role: "user" }]);
  });

  it("reports the issue when the checker disagrees", async () => {
    const { steps, meter } = fakeAnthropic(
      message([{ type: "text", text: "…" }]),
      json({ verdict: "disagree", issue: "Diverge." }),
    );

    expect(await steps.check(SLOT, DRAFT, signal())).toEqual({ agrees: false, issue: "Diverge." });
    // Both turns of the check are billed.
    expect(meter.totals).toMatchObject({ calls: 2, inputTokens: 200, outputTokens: 2_000 });
  });
});

describe("findReferences", () => {
  it("resumes a paused search and keeps only the URLs Anthropic actually returned", async () => {
    const seenUrl = "https://fr.wikipedia.org/wiki/Série_de_Riemann";
    const { steps, requests } = fakeAnthropic(
      message(
        [
          { type: "server_tool_use", id: "srvtoolu_1", name: "web_fetch", input: { url: seenUrl } },
          {
            type: "web_fetch_tool_result",
            tool_use_id: "srvtoolu_1",
            content: { type: "web_fetch_result", url: seenUrl, retrieved_at: null, content: {} },
          },
        ],
        "pause_turn",
      ),
      message(
        [
          {
            type: "tool_use",
            id: "toolu_1",
            name: "submit_references",
            input: {
              references: [
                { title: "Série de Riemann", url: seenUrl, source: "Wikipédia", scope: "topic", note: "Le cours." },
                { title: "Inventée", url: "https://invented.example/x", source: "?", scope: "question", note: "?" },
              ],
            },
          },
        ],
        "tool_use",
      ),
    );

    const references = await steps.findReferences(SLOT, DRAFT, signal());

    expect(references.map((r) => r.url)).toEqual([seenUrl]);
    // The paused turn was sent back as is for the server to continue.
    expect(requests[1]!.messages).toMatchObject([{ role: "user" }, { role: "assistant" }]);
  });
});

describe("classifyFailure, on errors raised by the SDK", () => {
  it.each([
    [apiError(401, "authentication_error"), "key_rejected"],
    // What Anthropic actually answers for an account without credit (seen in dev, 2026-12-11).
    [
      apiError(
        400,
        "invalid_request_error",
        "Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.",
      ),
      "insufficient_credit",
    ],
    [apiError(400, "billing_error"), "insufficient_credit"],
    [apiError(429, "rate_limit_error"), "unavailable"],
    [apiError(529, "overloaded_error"), "unavailable"],
    [apiError(400, "invalid_request_error"), "internal"],
  ] as const)("%o → %s", async (response, failure) => {
    const { steps } = fakeAnthropic(response);

    const error = await steps.write(SLOT, [], [], signal()).catch((e: unknown) => e);

    expect(classifyFailure(error)).toBe(failure);
  });
});
