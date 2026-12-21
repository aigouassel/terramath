-- Written by hand: the search configuration (docs/search.md), before what uses it. French
-- stems, with accents removed first, so "dérivée" and "derivee" give the same lexeme.
CREATE EXTENSION IF NOT EXISTS unaccent;--> statement-breakpoint
CREATE TEXT SEARCH CONFIGURATION french_unaccent (COPY = french);--> statement-breakpoint
ALTER TEXT SEARCH CONFIGURATION french_unaccent ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;--> statement-breakpoint
ALTER TABLE "sheet" ADD COLUMN "search_vector" "tsvector" GENERATED ALWAYS AS (setweight(jsonb_to_tsvector('french_unaccent', jsonb_path_query_array(content, '$.definitions[*].term') || jsonb_path_query_array(content, '$.theorems[*].name') || jsonb_path_query_array(content, '$.steps[*].title') || jsonb_path_query_array(content, '$.goal'), '["string"]'), 'A') || setweight(jsonb_to_tsvector('french_unaccent', content, '["string"]'), 'B')) STORED NOT NULL;--> statement-breakpoint
CREATE INDEX "notion_title_search_idx" ON "notion" USING gin (to_tsvector('french_unaccent', "title"));--> statement-breakpoint
CREATE INDEX "sheet_search_idx" ON "sheet" USING gin ("search_vector");