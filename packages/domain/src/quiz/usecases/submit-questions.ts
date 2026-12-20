import { mayLinkNotion } from "../entities/notion-level.ts";
import type { WorkshopRepository } from "../repositories/workshop-repository.ts";
import type { BankCell, SubmissionResult, SubmittedQuestion } from "../types.ts";

/** Whether a reference URL loads. The application decides how (an HTTP request). */
export type CheckUrl = (url: string) => Promise<boolean>;

/** Two questions are the same when level, domain and statement are: the bank's own rule. */
const keyOf = (q: BankCell & { statement: string }) => `${q.level}\n${q.domain}\n${q.statement.trim()}`;

/**
 * Takes a batch from the writing task. Each question is judged on its own, so one bad question
 * does not lose the others: the task reads why each was refused and sends a fixed batch again.
 * Accepted questions enter the bank `pending`, never served until the verifier agrees. Every notion
 * a question names is at its level (`mayLinkNotion`).
 */
export async function submitQuestions(
  workshop: WorkshopRepository,
  checkUrl: CheckUrl,
  questions: SubmittedQuestion[],
): Promise<SubmissionResult[]> {
  const cells = [...new Map(questions.map((q) => [`${q.level}/${q.domain}`, { level: q.level, domain: q.domain }])).values()];
  const [known, notionLevels] = await Promise.all([
    workshop.statementsOf(cells),
    workshop.notionLevels([...new Set(questions.flatMap((q) => q.notions))]),
  ]);
  const taken = new Set(known.map(keyOf));
  const levelOf = new Map(notionLevels.map((n) => [n.slug, n.level]));

  // Sequential: a question of the batch is a duplicate of the ones before it.
  const verdicts: (SubmissionResult | { accepted: true; question: SubmittedQuestion })[] = [];
  for (const q of questions) {
    const unknownNotion = q.notions.find((slug) => !levelOf.has(slug));
    const otherLevel = q.notions.find((slug) => {
      const level = levelOf.get(slug);
      return level !== undefined && !mayLinkNotion(q.level, level);
    });
    if (taken.has(keyOf(q))) {
      verdicts.push({ accepted: false, reason: "duplicate" });
    } else if (unknownNotion) {
      verdicts.push({ accepted: false, reason: "unknown_notion", detail: unknownNotion });
    } else if (otherLevel) {
      verdicts.push({ accepted: false, reason: "notion_level_mismatch", detail: otherLevel });
    } else {
      const broken = await firstBroken(q.references.map((r) => r.url), checkUrl);
      if (broken) {
        verdicts.push({ accepted: false, reason: "broken_reference", detail: broken });
      } else {
        taken.add(keyOf(q));
        verdicts.push({ accepted: true, question: q });
      }
    }
  }

  const accepted = verdicts.flatMap((v) => ("question" in v ? [v.question] : []));
  const ids = await workshop.addPending(accepted);
  let next = 0;
  return verdicts.map((v) => ("question" in v ? { accepted: true, id: ids[next++]! } : v));
}

async function firstBroken(urls: string[], checkUrl: CheckUrl): Promise<string | undefined> {
  const loads = await Promise.all(urls.map(checkUrl));
  return urls.find((_, i) => !loads[i]);
}
