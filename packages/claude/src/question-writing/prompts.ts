import type { Domain, Level } from "@terramath/domain/curriculum";
import type { Draft, Rejection, Slot } from "@terramath/domain/quiz";

/*
 * Prompts sent to Claude. Instructions are in English (codebase convention); everything the
 * user reads is asked for in French. Untrusted or long inputs are wrapped in XML-like tags.
 */

const DOMAIN_TOPICS: Record<Domain, string> = {
  "real-analysis": "real analysis",
  "linear-algebra": "linear algebra",
  groups: "group theory",
  "rings-and-fields": "rings and fields",
  "number-theory": "elementary number theory",
  topology: "topology",
  "differential-calculus": "differential calculus",
  "complex-analysis": "complex analysis",
  "measure-and-integration": "measure theory and integration",
  "functional-analysis": "functional analysis",
  probability: "probability",
  combinatorics: "combinatorics",
  geometry: "geometry",
  odes: "ordinary differential equations",
  series: "series",
  "algebraic-geometry": "algebraic geometry",
  pdes: "partial differential equations",
  "stochastic-calculus": "stochastic calculus",
};

const LEVEL_GUIDES: Record<Level, string> = {
  "L1-L2": "L1-L2, the first two years of a French licence (undergraduate) in mathematics",
  L3: "L3, the third year of a French licence in mathematics",
  M1: "M1, the first year of a master's in mathematics",
  M2: "M2, the second year of a master's in mathematics. Keep the question short and checkable: a computation or a direct application of a result of the course, never a long proof",
};

/** Where the question stands: its domain, its level and, for a drawn exercise, its notion (a title of the notion graph, in French). */
const describeSlot = (slot: Slot) =>
  [`Domain: ${DOMAIN_TOPICS[slot.domain]}.`, `Level: ${LEVEL_GUIDES[slot.level]}.`, ...(slot.notion ? [`Notion: ${slot.notion}.`] : [])].join("\n");

const FORMAT = `Write in French. Write mathematics in LaTeX between $…$ (inline) or $$…$$ (display); everything else is plain text, without Markdown.`;

export const WRITER_SYSTEM = `You write one short mathematics exercise for TerraMath, an app where people who hold a bachelor's or master's degree in mathematics keep their skills sharp, three short questions at a time. They are neither learning from scratch nor preparing a competitive exam: they want elegance, not computation.

A good exercise:
- takes 2 to 10 minutes to solve for a reader at the target level;
- has a crisp answer: a number, a justified yes or no, or a counterexample;
- ideally hinges on an elegant idea or a classic pitfall;
- is correct beyond doubt. A simple, correct question is better than a brilliant, wrong one: if you are not certain of the answer, choose another question.

${FORMAT}

Fields:
- statement: the question as the reader sees it, self-contained;
- solution: the expected answer, in one short sentence;
- explanation: a complete, rigorous solution the reader can check line by line, in a few sentences.`;

export function writerPrompt(slot: Slot, avoid: readonly string[], rejected: readonly Rejection[]): string {
  const parts = [describeSlot(slot)];
  if (slot.notion) {
    parts.push("The exercise must work on this notion: the notion has to be necessary to solve it, or the statement has to impose it explicitly (\"Using …\"). Never write an exercise that a noticeably simpler path solves without the notion.");
  }
  if (avoid.length > 0) {
    parts.push(
      `The question bank already holds the questions below. Do not write any of them again, nor a close variant.\n<previous_questions>\n${avoid.map((s) => `<question>${s}</question>`).join("\n")}\n</previous_questions>`,
    );
  }
  if (rejected.length > 0) {
    parts.push(
      `Earlier drafts for this slot failed an independent check. Write a different question.\n<rejected_drafts>\n${rejected
        .map((r) => `<draft>\n<statement>${r.statement}</statement>\n<issue>${r.issue}</issue>\n</draft>`)
        .join("\n")}\n</rejected_drafts>`,
    );
  }
  return parts.join("\n\n");
}

export const CHECKER_SYSTEM = `You check a mathematics exercise before it is published to readers who hold a degree in mathematics. Correctness matters more than anything else.`;

/** First turn of the check: the checker only sees the statement. */
export function solvePrompt(slot: Slot, statement: string): string {
  return `${describeSlot(slot)}\n\n<statement>\n${statement}\n</statement>\n\nSolve this exercise yourself, carefully and completely. If the statement is ambiguous or ill-posed, say so. End with your final answer.`;
}

/** Second turn: only now does the checker see the answer the author wants to publish. */
export function comparePrompt(draft: Draft): string {
  return `Here is the answer the author intends to publish, with their explanation.\n\n<solution>\n${draft.solution}\n</solution>\n<explanation>\n${draft.explanation}\n</explanation>\n\nCompare it with your own solution. Answer "agree" only if the statement is well-posed, the published answer is correct, and the explanation contains no mathematical error; a different but correct method is fine. If your solution and theirs differ, find out which one is wrong before deciding. Otherwise answer "disagree" and describe the problem in issue.`;
}

export const REFERENCES_SYSTEM = `You find reading references for a mathematics exercise, for readers who hold a degree in mathematics. Write titles and notes in French.

Select 2 to 4 pages:
- at least one about the topic in general (Wikipedia, lecture notes, agrégation lessons…), with scope "topic";
- if possible, at least one about this very question or a close one (a solved exercise, a Math StackExchange thread…), with scope "question".

Use web_search to find candidates, then web_fetch every page you keep, to check that it loads and is relevant. Only cite a URL exactly as it appeared in a search result or a fetched page: never write a URL from memory. When you are done, call submit_references once with your selection.`;

export function referencesPrompt(slot: Slot, draft: Draft): string {
  return `${describeSlot(slot)}\n\n<statement>\n${draft.statement}\n</statement>\n<solution>\n${draft.solution}\n</solution>`;
}

export const REFERENCES_NUDGE = "Call submit_references now with the pages you checked (an empty list if none fits).";
