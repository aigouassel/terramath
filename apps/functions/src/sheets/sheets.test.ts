import type { SheetWorkshopRepository } from '@terramath/domain/study';
import { describe, expect, it } from 'vitest';
import { caller, testBank } from '../../test/bank.ts';

const SHEET = '00000000-0000-4000-8000-000000000011';
const limit = {
  slug: 'limit',
  title: 'Limite',
  level: 'L1-L2' as const,
  domain: 'real-analysis' as const,
};
const courseContent = {
  intro: 'Ce que dit $x$.',
  definitions: [{ term: 'T', statement: 'S' }],
  theorems: [],
  examples: [],
};

/** A bank with one notion lacking both sheets, and one pending sheet. */
const workshop: SheetWorkshopRepository = {
  lackingSheets: async () => [
    {
      ...limit,
      missing: ['course', 'method'],
      prerequisites: [],
      refusals: [],
    },
  ],
  takenKinds: async (slugs) =>
    new Map(slugs.filter((s) => s === 'limit').map((s) => [s, []])),
  addPending: async (submitted) => submitted.map((_, i) => `sheet-${i}`),
  pending: async () => [
    {
      id: SHEET,
      notion: limit,
      prerequisites: [],
      kind: 'course',
      content: courseContent,
    },
  ],
  settle: async (id) => id === SHEET,
  countByStatus: async () => ({ pending: 1, verified: 0, refused: 0 }),
  refused: async () => [],
};

const call = caller(testBank({ sheets: { workshop } }));

describe('the sheet workshop', () => {
  it('gives the writer its brief: the notions to write for', async () => {
    const res = await call('GET', '/sheets/brief', 'writer-key');

    expect(await res.json()).toEqual({
      domain: 'real-analysis',
      notions: [
        {
          ...limit,
          missing: ['course', 'method'],
          prerequisites: [],
          refusals: [],
        },
      ],
    });
  });

  it('refuses a body outside the contract: a content that does not match its kind, too many sheets', async () => {
    const wrongKind = {
      notion: 'limit',
      kind: 'method',
      content: courseContent,
    };
    const course = { notion: 'limit', kind: 'course', content: courseContent };

    for (const body of [
      { sheets: [wrongKind] },
      { sheets: [course, course, course] },
      { sheets: [] },
    ]) {
      const res = await call('POST', '/sheets', 'writer-key', body);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe('invalid_body');
    }
  });

  it('answers sheet by sheet', async () => {
    const res = await call('POST', '/sheets', 'writer-key', {
      sheets: [
        { notion: 'limit', kind: 'course', content: courseContent },
        { notion: 'nope', kind: 'course', content: courseContent },
      ],
    });

    expect(await res.json()).toEqual({
      results: [
        { accepted: true, id: 'sheet-0' },
        { accepted: false, reason: 'unknown_notion', detail: 'nope' },
      ],
    });
  });

  it('lists pending sheets whole, and takes a verdict', async () => {
    const pending = await (
      await call('GET', '/sheets/pending', 'verifier-key')
    ).json();
    expect(pending).toEqual({
      sheets: [
        {
          id: SHEET,
          notion: limit,
          prerequisites: [],
          kind: 'course',
          content: courseContent,
        },
      ],
    });

    const res = await call(
      'POST',
      `/sheets/pending/${SHEET}/verdict`,
      'verifier-key',
      { agrees: false, reason: 'Faux.' }
    );
    expect(await res.json()).toEqual({ status: 'refused' });
  });

  it('takes a detailed reason, up to 10,000 characters', async () => {
    const verdict = (reason: string) =>
      call('POST', `/sheets/pending/${SHEET}/verdict`, 'verifier-key', {
        agrees: false,
        reason,
      });
    expect((await verdict('x'.repeat(10_000))).status).toBe(200);
    expect((await verdict('x'.repeat(10_001))).status).toBe(400);
  });

  it('requires a reason to refuse, and knows no sheet under an id that is not pending, or not an id', async () => {
    expect(
      (
        await call('POST', `/sheets/pending/${SHEET}/verdict`, 'verifier-key', {
          agrees: false,
          reason: ' ',
        })
      ).status
    ).toBe(400);
    const other = '00000000-0000-4000-8000-000000000012';
    for (const id of [other, 'not-an-id']) {
      const res = await call(
        'POST',
        `/sheets/pending/${id}/verdict`,
        'verifier-key',
        { agrees: true }
      );
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'sheet_not_pending' });
    }
  });
});
