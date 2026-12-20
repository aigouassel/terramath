import { DrizzleProgressRepository } from '@terramath/db/study';
import { notion, question, sheet } from '@terramath/db/schema';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { bankOn, inRolledBackTransaction } from '../../test/db.ts';

type Row = {
  domain: string;
  notions: number;
  courses: { missing: number; refused: number; unverified: number };
  exercises: { pending: number; verified: number; refused: number };
};
type Report = { levels: { level: string; domains: Row[] }[] };

const rowOf = (report: Report, level: string, domain: string) =>
  report.levels.find((l) => l.level === level)?.domains.find((d) => d.domain === domain);

describe('the progress report against the database', () => {
  it('counts the courses and the exercises by status of a level and domain, every notion in it once', async () => {
    await inRolledBackTransaction(async (tx) => {
      const [target] = await tx
        .select({ id: notion.id, level: notion.level, domain: notion.domain })
        .from(notion)
        .limit(1);
      if (!target) throw new Error('The dev graph has no notion');
      const call = bankOn(tx);
      const get = async (): Promise<Report> =>
        (await call('GET', '/progress', 'verifier-key')).json();

      // A known course for this notion: none, then a refused one.
      await tx
        .delete(sheet)
        .where(and(eq(sheet.notionId, target.id), eq(sheet.kind, 'course')));
      const before = rowOf(await get(), target.level, target.domain);
      if (!before) throw new Error('The notion is not in the report');
      await tx.insert(sheet).values({
        notionId: target.id,
        kind: 'course',
        status: 'refused',
        content: {
          intro: 'Progress test.',
          definitions: [{ term: 'T', statement: 'S' }],
          theorems: [],
          examples: [],
        },
      });
      await tx.insert(question).values({
        level: target.level,
        domain: target.domain,
        statement: 'Progress test question, never in the bank.',
        solution: '1',
        explanation: 'E',
        status: 'verified',
      });

      const report = await get();
      const after = rowOf(report, target.level, target.domain);
      // The course, missing before, is now refused; it awaits no check.
      expect(after).toEqual({
        ...before,
        courses: {
          missing: before.courses.missing - 1,
          refused: before.courses.refused + 1,
          unverified: before.courses.unverified,
        },
        exercises: { ...before.exercises, verified: before.exercises.verified + 1 },
      });

      const total = report.levels
        .flatMap((l) => l.domains)
        .reduce((sum, d) => sum + d.notions, 0);
      expect(total).toBe(await tx.$count(notion));
    });
  });
});
