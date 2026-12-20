CREATE TABLE "sheet_verification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sheet_id" uuid NOT NULL,
	"outcome" "verdict_outcome" NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sheet_verification_reason_check" CHECK (("sheet_verification"."reason" is not null) = ("sheet_verification"."outcome" = 'refused'))
);
--> statement-breakpoint
ALTER TABLE "sheet" DROP CONSTRAINT "sheet_refusal_reason_check";--> statement-breakpoint
ALTER TABLE "sheet_verification" ADD CONSTRAINT "sheet_verification_sheet_id_sheet_id_fk" FOREIGN KEY ("sheet_id") REFERENCES "public"."sheet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sheet_verification_sheet_idx" ON "sheet_verification" USING btree ("sheet_id","created_at");--> statement-breakpoint
-- Written by hand: the reasons of the sheets refused now move to the history, dated by the
-- verdict, which stamped updated_at. Verified sheets get no line: the hand-written ones were never
-- checked by the workshop (db:seed-sheets), and no history is made up.
INSERT INTO "sheet_verification" ("sheet_id", "outcome", "reason", "created_at")
SELECT "id", 'refused', "refusal_reason", "updated_at"
FROM "sheet"
WHERE "status" = 'refused' AND "refusal_reason" IS NOT NULL;
