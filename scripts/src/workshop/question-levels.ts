/*
 * Every link between a bank question and a notion of another level (docs/question-bank.md: every
 * notion of a question is at its level), grouped by domain, with a total. Exits with 1 when there
 * is any, 0 otherwise.
 *
 *   pnpm question-levels:dev    (dev)
 *   pnpm question-levels:main   (main, where the workshop writes)
 *
 * Read-only: the links come from the workshop repository, the rule from the domain.
 */
import { DrizzleWorkshopRepository } from '@terramath/db/quiz';
import { misleveledLinks, type QuestionNotionLink } from '@terramath/domain/quiz';
import { branch, readOnly } from './report.ts';

const target = branch();

const links = await readOnly(target.url, (tx) =>
  new DrizzleWorkshopRepository(tx).links()
);
const misleveled = misleveledLinks(links);

if (misleveled.length === 0) {
  console.log(
    `Every notion of a question is at its level on ${target.name} (${links.length} links).`
  );
  process.exit(0);
}

const byDomain = new Map<string, QuestionNotionLink[]>();
for (const link of misleveled) {
  byDomain.set(link.domain, [...(byDomain.get(link.domain) ?? []), link]);
}

console.log(`Question–notion links of different levels on ${target.name}:\n`);
for (const [domain, domainLinks] of byDomain) {
  console.log(`${domain} (${domainLinks.length})`);
  for (const l of domainLinks) {
    console.log(
      `  ${l.questionId}  ${l.questionLevel} ${l.status}  → ${l.slug} (${l.notionLevel})`
    );
  }
  console.log('');
}
const questions = new Set(misleveled.map((l) => l.questionId)).size;
console.log(
  `Total: ${misleveled.length} link(s) of different levels, on ${questions} question(s), out of ${links.length} links.`
);
process.exit(1);
