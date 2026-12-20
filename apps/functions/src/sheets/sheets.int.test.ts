import type { Db } from '@terramath/db';
import { notion, sheet, sheetVerification } from '@terramath/db/schema';
import { DrizzleSheetWorkshopRepository } from '@terramath/db/study';
import type { SheetKind } from '@terramath/sdk';
import { asc, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { bankOn, inRolledBackTransaction } from '../../test/db.ts';

/** The verdicts on a sheet, oldest first. */
const historyOf = (tx: Db, sheetId: string) =>
  tx
    .select({
      outcome: sheetVerification.outcome,
      reason: sheetVerification.reason,
    })
    .from(sheetVerification)
    .where(eq(sheetVerification.sheetId, sheetId))
    .orderBy(asc(sheetVerification.createdAt), asc(sheetVerification.id));

/**
 * A notion without any sheet, in the first domain the workshop covers: the brief always has a
 * notion to offer, even once every notion of the dev branch has its sheets.
 */
const aNotionToWrite = (tx: Db) =>
  tx.insert(notion).values({
    slug: 'workshop-test-notion',
    domain: 'real-analysis',
    level: 'L1-L2',
    title: 'Notion de test de l’atelier',
  });

/** A sound sheet of this kind for this notion. */
const sheetOf = (
  notion: string,
  kind: SheetKind,
  intro = 'Workshop test sheet, never in the bank.'
) =>
  kind === 'course'
    ? {
        notion,
        kind,
        content: {
          intro,
          definitions: [{ term: 'T', statement: '$x$' }],
          theorems: [],
          examples: [],
        },
      }
    : {
        notion,
        kind,
        content: {
          goal: intro,
          whenToUse: 'Quand',
          steps: [
            { title: 'Un', detail: 'D' },
            { title: 'Deux', detail: 'D' },
          ],
          pitfalls: [],
          workedExample: { statement: 'E', solution: 'S' },
        },
      };

describe('the sheet workshop against the database', () => {
  it('takes a sheet from the brief to the verifier: refused with its reason, written again, then verified, each verdict kept', async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      await aNotionToWrite(tx);

      const brief = await (
        await call('GET', '/sheets/brief', 'writer-key')
      ).json();
      expect(brief.domain).not.toBeNull();
      const target = brief.notions[0];
      expect(target.domain).toBe(brief.domain);
      const kind: SheetKind = target.missing[0];

      const first = await (
        await call('POST', '/sheets', 'writer-key', {
          sheets: [sheetOf(target.slug, kind)],
        })
      ).json();
      expect(first.results[0].accepted).toBe(true);
      const id: string = first.results[0].id;
      const [stored] = await tx.select().from(sheet).where(eq(sheet.id, id));
      expect(stored).toMatchObject({ kind, status: 'pending' });
      expect(await historyOf(tx, id)).toEqual([]);

      const pending = await (
        await call('GET', '/sheets/pending', 'verifier-key')
      ).json();
      expect(pending.sheets).toContainEqual(
        expect.objectContaining({
          id,
          kind,
          notion: expect.objectContaining({ slug: target.slug }),
          prerequisites: target.prerequisites,
        })
      );
      // Pending: the kind is taken, and leaves the brief.
      const again = await (
        await call('POST', '/sheets', 'writer-key', {
          sheets: [sheetOf(target.slug, kind)],
        })
      ).json();
      expect(again.results).toEqual([
        { accepted: false, reason: 'already_written' },
      ]);

      const refused = await call(
        'POST',
        `/sheets/pending/${id}/verdict`,
        'verifier-key',
        { agrees: false, reason: 'Le théorème est faux.' }
      );
      expect(await refused.json()).toEqual({ status: 'refused' });
      expect(await historyOf(tx, id)).toEqual([
        { outcome: 'refused', reason: 'Le théorème est faux.' },
      ]);
      const afterRefusal = await (
        await call('GET', '/sheets/brief', 'writer-key')
      ).json();
      expect(
        afterRefusal.notions.find(
          (n: { slug: string }) => n.slug === target.slug
        ).refusals
      ).toEqual([{ kind, reason: 'Le théorème est faux.' }]);

      const rewritten = await (
        await call('POST', '/sheets', 'writer-key', {
          sheets: [sheetOf(target.slug, kind, 'Mieux.')],
        })
      ).json();
      expect(rewritten.results).toEqual([{ accepted: true, id }]);
      const [replaced] = await tx.select().from(sheet).where(eq(sheet.id, id));
      expect(replaced!.status).toBe('pending');
      // Written again: the refusal stays in the history, but no longer in the brief.
      expect(await historyOf(tx, id)).toHaveLength(1);
      const afterRewrite = await (
        await call('GET', '/sheets/brief', 'writer-key')
      ).json();
      expect(
        afterRewrite.notions.find(
          (n: { slug: string }) => n.slug === target.slug
        )?.refusals ?? []
      ).not.toContainEqual(expect.objectContaining({ kind }));

      const verified = await call(
        'POST',
        `/sheets/pending/${id}/verdict`,
        'verifier-key',
        { agrees: true }
      );
      expect(await verified.json()).toEqual({ status: 'verified' });
      const [settled] = await tx.select().from(sheet).where(eq(sheet.id, id));
      expect(settled!.status).toBe('verified');
      // Postgres's now() is the transaction's: both verdicts share a date, the id orders them
      // only by chance. Compare as a set.
      expect(await historyOf(tx, id)).toEqual(
        expect.arrayContaining([
          { outcome: 'refused', reason: 'Le théorème est faux.' },
          { outcome: 'verified', reason: null },
        ])
      );
      // Settled once: it is no longer pending.
      expect(
        (
          await call('POST', `/sheets/pending/${id}/verdict`, 'verifier-key', {
            agrees: true,
          })
        ).status
      ).toBe(404);
    });
  });

  it('lists the refusals that stand, latest first, and counts the sheets by status', async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const workshop = new DrizzleSheetWorkshopRepository(tx);
      await aNotionToWrite(tx);
      const brief = await (
        await call('GET', '/sheets/brief', 'writer-key')
      ).json();
      const target = brief.notions[0];
      const kind: SheetKind = target.missing[0];
      const before = await workshop.countByStatus();

      const { results } = await (
        await call('POST', '/sheets', 'writer-key', {
          sheets: [sheetOf(target.slug, kind)],
        })
      ).json();
      const id: string = results[0].id;
      await call('POST', `/sheets/pending/${id}/verdict`, 'verifier-key', {
        agrees: false,
        reason: 'Le théorème est faux.',
      });

      expect(await workshop.countByStatus()).toEqual({
        ...before,
        refused: before.refused + 1,
      });
      const [latest] = await workshop.refused(1);
      expect(latest).toMatchObject({
        id,
        kind,
        notion: { slug: target.slug, title: target.title },
        reason: 'Le théorème est faux.',
      });

      // Written again, it is pending: no longer a refusal that stands.
      await call('POST', '/sheets', 'writer-key', {
        sheets: [sheetOf(target.slug, kind, 'Mieux.')],
      });
      const standing = await workshop.refused(before.refused + 1);
      expect(standing.map((s) => s.id)).not.toContain(id);
    });
  });

  it('refuses an unknown notion, and a kind a hand-written sheet already holds', async () => {
    await inRolledBackTransaction(async (tx) => {
      const call = bankOn(tx);
      const [written] = await tx
        .select({ slug: notion.slug, kind: sheet.kind })
        .from(sheet)
        .innerJoin(notion, eq(notion.id, sheet.notionId))
        .where(eq(sheet.status, 'verified'))
        .limit(1);

      const { results } = await (
        await call('POST', '/sheets', 'writer-key', {
          sheets: [
            sheetOf('no-such-notion-in-the-graph', 'course'),
            sheetOf(written!.slug, written!.kind),
          ],
        })
      ).json();

      expect(results).toEqual([
        {
          accepted: false,
          reason: 'unknown_notion',
          detail: 'no-such-notion-in-the-graph',
        },
        { accepted: false, reason: 'already_written' },
      ]);
    });
  });
});
