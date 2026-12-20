-- Written by hand: a refusal the previous bank function wrote into the column after 0029 moves to
-- the history first, unless the history already holds a refusal of that sheet from then on.
INSERT INTO "sheet_verification" ("sheet_id", "outcome", "reason", "created_at")
SELECT "id", 'refused', "refusal_reason", "updated_at"
FROM "sheet"
WHERE "status" = 'refused' AND "refusal_reason" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "sheet_verification" v
    WHERE v."sheet_id" = "sheet"."id" AND v."outcome" = 'refused' AND v."created_at" >= "sheet"."updated_at"
  );--> statement-breakpoint
ALTER TABLE "sheet" DROP COLUMN "refusal_reason";