/*
 * The latest sheets the verification task of the sheet workshop refused (docs/sheet-workshop.md),
 * with their notion and the reason, after the count of sheets by status.
 *
 *   pnpm refused-sheets:dev [--limit n]    (dev)
 *   pnpm refused-sheets:main [--limit n]   (main, where the workshop writes)
 *
 * Only the verdict writes `refused`. A refused sheet the workshop writes again goes back to
 * `pending`: its refusal stays in `sheet_verification`, but the list holds the sheets refused now,
 * with their latest reason, not every past refusal.
 * Read-only.
 */
import { DrizzleSheetWorkshopRepository } from '@terramath/db/study';
import {
  branch,
  formatCounts,
  formatDate,
  reportArgs,
  oneLine,
  readOnly,
} from './report.ts';

const target = branch();
const max = reportArgs().limit;

const { counts, refused } = await readOnly(target.url, async (tx) => {
  const workshop = new DrizzleSheetWorkshopRepository(tx);
  return {
    counts: await workshop.countByStatus(),
    refused: await workshop.refused(max),
  };
});

console.log(`Sheets on ${target.name}: ${formatCounts(counts)}\n`);

if (refused.length === 0) {
  console.log('No refused sheet.');
} else {
  for (const sheet of refused) {
    console.log(
      `${formatDate(sheet.refusedAt)}  ${sheet.kind}  ${sheet.notion.slug} (${sheet.notion.title})`
    );
    console.log(`  ${oneLine(sheet.reason)}\n`);
  }
}
