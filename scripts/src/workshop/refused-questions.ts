/*
 * The latest questions the verification task of the question workshop refused
 * (docs/question-workshop.md), with their notions and their levels, and the reason, after the
 * count of questions by status.
 *
 *   pnpm refused-questions:dev [--limit n] [--contournable]    (dev)
 *   pnpm refused-questions:main [--limit n] [--contournable]   (main, where the workshop writes)
 *
 * `--contournable`: only the refusals whose reason starts with `Contournable :`, the questions to
 * rewrite (docs/question-workshop.md#le-motif-contournable-).
 *
 * Only the verdict writes `refused`, and a refused question stays in the bank. A question has no
 * verdict date: the list is ordered by writing date, the closest there is. Read-only.
 */
import { DrizzleWorkshopRepository } from '@terramath/db/quiz';
import {
  branch,
  formatCounts,
  formatDate,
  oneLine,
  readOnly,
  reportArgs,
} from './report.ts';

/**
 * Whether a reason carries the `Contournable :` prefix. The verifier is asked for it exactly; case,
 * spaces and the punctuation mark are tolerated, so a slight variant is not lost.
 */
const isBypassable = (reason: string | null) =>
  reason !== null && /^\s*contournable\s*[:—–-]/i.test(reason);

const target = branch();
const args = reportArgs(['contournable']);
const onlyBypassable = args.has('contournable');

const { counts, refused, levels } = await readOnly(target.url, async (tx) => {
  const workshop = new DrizzleWorkshopRepository(tx);
  // Refusals are few: with the filter, all of them are read, then the latest that match kept.
  const all = await workshop.refused(onlyBypassable ? Number.MAX_SAFE_INTEGER : args.limit);
  const kept = onlyBypassable ? all.filter((q) => isBypassable(q.reason)).slice(0, args.limit) : all;
  const levelOf = new Map((await workshop.links()).map((l) => [l.slug, l.notionLevel]));
  return { counts: await workshop.countByStatus(), refused: kept, levels: levelOf };
});

console.log(`Questions on ${target.name}: ${formatCounts(counts)}\n`);
if (refused.length === 0) {
  console.log(onlyBypassable ? 'No refusal starts with "Contournable :".' : 'No refused question.');
} else {
  for (const question of refused) {
    const notions =
      question.notions.length > 0
        ? question.notions.map((slug) => `${slug} (${levels.get(slug) ?? '?'})`).join(', ')
        : 'no notion';

    console.log(
      `${formatDate(question.writtenAt)}  ${question.level} ${question.domain}  ${question.id}`
    );

    console.log(`  notions: ${notions}`);
    console.log(`  statement: ${oneLine(question.statement, 160)}`);
    console.log(
      `  reason: ${question.reason ? oneLine(question.reason) : 'none recorded'}\n`
    );
  }
}
