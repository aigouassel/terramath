import {
  SHEET_SECTIONS,
  type NotionFormat,
  type SearchQuery,
  type SearchRepository,
  type SheetHit,
  type SheetKind,
  type SheetMatch,
  type SheetSection,
  type StudySearchResults,
} from "@terramath/domain/study";
import { sql, type SQL } from "drizzle-orm";
import type { Db } from "../client.ts";
import { restoreNotion } from "./restore-notion.ts";

/*
 * The search on Postgres full-text search (docs/search.md), configuration `french_unaccent`
 * (migration 0031_search.sql): French stems, case and accents ignored. A notion is matched on
 * its title, a sheet on its `search_vector`, through their GIN indexes.
 */

/**
 * The query of a search, as a `tsquery`. Every complete word, stemmed. The last word, maybe
 * still being typed, either stemmed whole ("dérivée") or as the start of a word, unstemmed: the
 * stemmer would shorten a word cut short ("déri" → "der"), and its prefix would match far too
 * much. A stop word ("de") is dropped by Postgres. The words hold only letters and digits
 * (SearchQuery), and travel as parameters: none can act as an operator.
 */
function tsquery(query: SearchQuery): SQL {
  const last = query.last;
  if (last === null) throw new Error("An empty search query reached the repository");
  const complete = query.complete.map((word) => sql`to_tsquery('french_unaccent', ${word})`);
  const typed = sql`(to_tsquery('french_unaccent', ${last}) || to_tsquery('simple', unaccent(${last}) || ':*'))`;
  return sql.join([...complete, typed], sql` && `);
}

type SheetRow = { id: string; kind: SheetKind; notion: NotionFormat };
type MatchRow = { sheet_id: string; section: SheetSection; index: number | null; heading: string | null };

/**
 * The items of a sheet that a search can point to, with the text each is matched on, in the
 * order of the sheet. A list item is matched on its heading and its texts together.
 */
const sheetItems = sql`
  select 'intro' as section, null::int as index, null as heading, s.content->>'intro' as body
  union all select 'definitions', (o - 1)::int, e->>'term', concat_ws(' ', e->>'term', e->>'statement')
    from jsonb_array_elements(coalesce(s.content->'definitions', '[]')) with ordinality as d(e, o)
  union all select 'theorems', (o - 1)::int, e->>'name', concat_ws(' ', e->>'name', e->>'statement', e->>'proofIdea')
    from jsonb_array_elements(coalesce(s.content->'theorems', '[]')) with ordinality as d(e, o)
  union all select 'examples', (o - 1)::int, null, concat_ws(' ', e->>'statement', e->>'explanation')
    from jsonb_array_elements(coalesce(s.content->'examples', '[]')) with ordinality as d(e, o)
  union all select 'goal', null, null, s.content->>'goal'
  union all select 'whenToUse', null, null, s.content->>'whenToUse'
  union all select 'steps', (o - 1)::int, e->>'title', concat_ws(' ', e->>'title', e->>'detail')
    from jsonb_array_elements(coalesce(s.content->'steps', '[]')) with ordinality as d(e, o)
  union all select 'pitfalls', (o - 1)::int, null, concat_ws(' ', e->>'statement', e->>'counterexample')
    from jsonb_array_elements(coalesce(s.content->'pitfalls', '[]')) with ordinality as d(e, o)
  union all select 'workedExample', null, null, concat_ws(' ', s.content->'workedExample'->>'statement', s.content->'workedExample'->>'solution')
`;

/** Where a section comes in a sheet, for SQL: the order of SHEET_SECTIONS. */
const sectionOrder = sql.raw(`array[${SHEET_SECTIONS.map((s) => `'${s}'`).join(", ")}]`);

/** The search in Postgres, with Drizzle: notions by title, verified sheets by their text. */
export class DrizzleSearchRepository implements SearchRepository {
  constructor(private readonly db: Db) {}

  async search(query: SearchQuery, limit: number): Promise<StudySearchResults> {
    const q = tsquery(query);
    const [notions, sheets] = await Promise.all([this.notions(q, limit), this.sheets(q, limit)]);
    return { notions, sheets };
  }

  private async notions(q: SQL, limit: number) {
    // The same expression as the index notion_title_search_idx, so that the index serves.
    const rows = await this.db.execute<NotionFormat>(sql`
      select n.slug, n.domain, n.level, n.title
      from notion n, (select ${q} as q) query
      where to_tsvector('french_unaccent', n.title) @@ query.q
      order by ts_rank(to_tsvector('french_unaccent', n.title), query.q) desc, n.title collate "fr-x-icu", n.slug
      limit ${limit}
    `);
    return rows.map(restoreNotion);
  }

  private async sheets(q: SQL, limit: number): Promise<SheetHit[]> {
    const rows = await this.db.execute<SheetRow>(sql`
      select s.id, s.kind, json_build_object('slug', n.slug, 'domain', n.domain, 'level', n.level, 'title', n.title) as notion
      from sheet s join notion n on n.id = s.notion_id, (select ${q} as q) query
      where s.status = 'verified' and s.search_vector @@ query.q
      order by ts_rank(s.search_vector, query.q) desc, n.title collate "fr-x-icu", s.kind
      limit ${limit}
    `);
    if (rows.length === 0) return [];
    const matches = await this.matches(
      q,
      rows.map((r) => r.id),
    );
    return rows.map((r) => ({ id: r.id, kind: r.kind, notion: restoreNotion(r.notion), match: matches.get(r.id) ?? null }));
  }

  /**
   * For each sheet, its item that holds every word, the most relevant (a word in the heading
   * counts more), then the first in the sheet; none when no single item holds them all.
   */
  private async matches(q: SQL, ids: string[]): Promise<Map<string, SheetMatch>> {
    const rows = await this.db.execute<MatchRow>(sql`
      select distinct on (s.id) s.id as sheet_id, i.section, i.index, i.heading
      from sheet s, (select ${q} as q) query, lateral (${sheetItems}) i
      where s.id in (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})
        and to_tsvector('french_unaccent', coalesce(i.body, '')) @@ query.q
      order by s.id,
        ts_rank(setweight(to_tsvector('french_unaccent', coalesce(i.heading, '')), 'A') || setweight(to_tsvector('french_unaccent', i.body), 'B'), query.q) desc,
        array_position(${sectionOrder}, i.section),
        i.index
    `);
    return new Map(rows.map((r) => [r.sheet_id, { section: r.section, index: r.index, heading: r.heading }]));
  }
}
