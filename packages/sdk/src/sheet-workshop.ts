import { SHEET_SUBMISSION_REJECTIONS } from "@terramath/domain/study";
import { z } from "zod";
import { SheetBody } from "./sheet.ts";

export { SHEET_SUBMISSION_REJECTIONS } from "@terramath/domain/study";

/*
 * Contract of the sheet workshop: the routes of the Neon Function `bank` through which scheduled
 * Claude tasks write sheets and check them (docs/sheet-workshop.md). Not called by the web app.
 * Its error codes are the function's: WORKSHOP_ERRORS (./workshop.ts).
 */

/** How many sheets one submission may carry: the course and the method of one notion. */
export const MAX_SHEET_SUBMISSION = 2;

/** A sheet as the writing task submits it: its notion's slug, its kind and its content. */
export const SubmittedSheet = z.intersection(z.object({ notion: z.string().trim().min(1) }), SheetBody);
export type SubmittedSheet = z.infer<typeof SubmittedSheet>;

export const SheetSubmission = z.object({ sheets: z.array(SubmittedSheet).min(1).max(MAX_SHEET_SUBMISSION) });
export type SheetSubmission = z.infer<typeof SheetSubmission>;

export const SheetSubmissionRejection = z.enum(SHEET_SUBMISSION_REJECTIONS);
export type SheetSubmissionRejection = z.infer<typeof SheetSubmissionRejection>;

/** The verifier's verdict on a sheet. No ticket: a sheet has no answer to give first. A refusal says why. */
export const SheetVerdictBody = z.discriminatedUnion("agrees", [
  z.object({ agrees: z.literal(true) }),
  z.object({ agrees: z.literal(false), reason: z.string().trim().min(1).max(10_000) }),
]);
export type SheetVerdictBody = z.infer<typeof SheetVerdictBody>;
