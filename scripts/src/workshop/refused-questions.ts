/*
 * The latest questions the verification task of the question workshop refused
 * (docs/question-workshop.md), with their notions and the reason, after the count of questions
 * by status.
 *
 *   pnpm refused-questions:dev [--limit n]    (dev)
 *   pnpm refused-questions:main [--limit n]   (main, where the workshop writes)
 *
 * Only the verdict writes `refused`, and a refused question stays in the bank. A question has no
 * verdict date: the list is ordered by writing date, the closest there is. Read-only.
 */
import { DrizzleWorkshopRepository } from '@terramath/db/quiz';
import {
  branch,
  formatCounts,
  formatDate,
  limit,
  oneLine,
  readOnly,
} from './report.ts';

const target = branch();
const max = limit();

const { counts, refused } = await readOnly(target.url, async (tx) => {
  const workshop = new DrizzleWorkshopRepository(tx);
  return {
    counts: await workshop.countByStatus(),
    refused: await workshop.refused(max),
  };
});

console.log(`Questions on ${target.name}: ${formatCounts(counts)}\n`);
if (refused.length === 0) {
  console.log('No refused question.');
} else {
  for (const question of refused) {
    const notions =
      question.notions.length > 0 ? question.notions.join(', ') : 'no notion';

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
