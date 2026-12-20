import {
  openSolution,
  settleQuestion,
  submitQuestions,
  writeBrief,
  type CheckUrl,
  type VerdictTicket,
  type WorkshopRepository,
} from '@terramath/domain/quiz';
import {
  BlindAnswer,
  Submission,
  VerdictBody,
  WORKSHOP_ERRORS,
} from '@terramath/sdk';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Guard } from '../auth.ts';

/** What the question workshop needs. */
export type QuestionDeps = {
  workshop: WorkshopRepository;
  checkUrl: CheckUrl;
  tickets: VerdictTicket;
};

const QuestionId = z.uuid();

/**
 * The question workshop (docs/question-workshop.md): the writer reads its brief and submits
 * questions; the verifier answers each pending question blind, then gives its verdict.
 */
export function questionRoutes(
  { workshop, checkUrl, tickets }: QuestionDeps,
  only: Guard
) {
  const app = new Hono();

  app.get('/brief', only('writer'), async (c) =>
    c.json(await writeBrief(workshop))
  );

  app.post('/questions', only('writer'), async (c) => {
    const body = Submission.safeParse(await c.req.json().catch(() => null));
    if (!body.success)
      return c.json(
        {
          error: WORKSHOP_ERRORS.invalidBody,
          issues: z.treeifyError(body.error),
        },
        400
      );
    const results = await submitQuestions(
      workshop,
      checkUrl,
      body.data.questions
    );
    console.log(
      `submission: ${results.filter((r) => r.accepted).length} accepted of ${results.length}`
    );
    return c.json({ results });
  });

  app.get('/pending', only('verifier'), async (c) =>
    c.json({ questions: await workshop.pending() })
  );

  app.post('/pending/:id/answer', only('verifier'), async (c) => {
    const id = QuestionId.safeParse(c.req.param('id'));
    const body = BlindAnswer.safeParse(await c.req.json().catch(() => null));
    if (!id.success) return c.json({ error: WORKSHOP_ERRORS.notPending }, 404);
    if (!body.success)
      return c.json({ error: WORKSHOP_ERRORS.invalidBody }, 400);
    const opened = await openSolution(
      workshop,
      tickets,
      id.data,
      body.data.answer
    );
    if (opened === 'blank_answer')
      return c.json({ error: WORKSHOP_ERRORS.invalidBody }, 400);
    if (opened === 'not_pending')
      return c.json({ error: WORKSHOP_ERRORS.notPending }, 404);
    return c.json(opened);
  });

  app.post('/pending/:id/verdict', only('verifier'), async (c) => {
    const id = QuestionId.safeParse(c.req.param('id'));
    const body = VerdictBody.safeParse(await c.req.json().catch(() => null));
    if (!id.success) return c.json({ error: WORKSHOP_ERRORS.notPending }, 404);
    if (!body.success)
      return c.json({ error: WORKSHOP_ERRORS.invalidBody }, 400);
    const { ticket, ...verdict } = body.data;
    const settlement = await settleQuestion(
      workshop,
      tickets,
      id.data,
      ticket,
      verdict
    );
    if (settlement === 'invalid_ticket')
      return c.json({ error: WORKSHOP_ERRORS.invalidTicket }, 403);
    if (settlement === 'reason_required')
      return c.json({ error: WORKSHOP_ERRORS.invalidBody }, 400);
    if (settlement === 'not_pending')
      return c.json({ error: WORKSHOP_ERRORS.notPending }, 404);
    console.log(
      `verdict: ${id.data} ${verdict.agrees ? 'verified' : 'refused'}`
    );
    return c.json({ status: verdict.agrees ? 'verified' : 'refused' });
  });

  return app;
}
