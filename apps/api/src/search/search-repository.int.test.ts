import { DrizzleSearchRepository } from "@terramath/db/study";
import { notion, sheet } from "@terramath/db/schema";
import { SearchQuery, type CourseContent, type MethodContent, type SheetStatus } from "@terramath/domain/study";
import { afterAll, describe, expect, it } from "vitest";
import { inRolledBackTransaction } from "../../test/db.ts";
import { sqlClient, type Db } from "../db/client.ts";

/*
 * The search against the real database (Neon dev branch), on notions and sheets each test
 * inserts, with invented words that no sheet of the bank holds.
 */

afterAll(async () => {
  await sqlClient.end();
});

let notions = 0;
async function insertNotion(tx: Db, title: string) {
  notions += 1;
  const [row] = await tx
    .insert(notion)
    .values({ slug: `search-test-notion-${notions}`, domain: "groups", level: "L3", title })
    .returning({ id: notion.id, slug: notion.slug });
  if (!row) throw new Error("Could not insert the test notion");
  return row;
}

const COURSE: CourseContent = {
  intro: "Une notion inventée pour les tests de la recherche.",
  definitions: [
    { term: "Ensemble zéphyrin", statement: "Un ensemble $E$ est dit zéphyrin s'il est non vide." },
    { term: "Partie calme", statement: "Une partie $A \\subset E$ sans propriété particulière." },
  ],
  theorems: [{ name: "Théorème de Brumivolte", statement: "Tout ensemble est fini ou non.", proofIdea: "Par l'absurde." }],
  examples: [{ statement: "On applique le critère de Folquinade à $\\mathbb{N}$.", explanation: "Il s'applique." }],
};

const METHOD: MethodContent = {
  goal: "Montrer qu'un groupe est commutatif",
  whenToUse: "Quand la loi semble symétrique.",
  steps: [
    { title: "Appliquer le critère de Folquinade", detail: "On vérifie la condition." },
    { title: "Conclure", detail: "Le groupe est commutatif." },
  ],
  pitfalls: [{ statement: "Oublier le neutre." }],
  workedExample: { statement: "Le groupe $\\mathbb{Z}$.", solution: "Il est commutatif." },
};

async function insertSheet(tx: Db, notionId: string, body: { kind: "course"; content: CourseContent } | { kind: "method"; content: MethodContent }, status: SheetStatus = "verified") {
  const [row] = await tx.insert(sheet).values({ notionId, kind: body.kind, content: body.content, status }).returning({ id: sheet.id });
  if (!row) throw new Error("Could not insert the test sheet");
  return row.id;
}

const search = (tx: Db, text: string, limit = 10) => new DrizzleSearchRepository(tx).search(SearchQuery.create(text), limit);

describe("DrizzleSearchRepository: notions", () => {
  it("finds a notion by its title, whatever the case and the accents, the last word by its start", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await insertNotion(tx, "Lemme du quarnifex étoilé");

      for (const text of ["quarnifex", "QUARNIFEX etoile", "lemme quarnif", "quarnifex éto"]) {
        const { notions } = await search(tx, text);
        expect(notions.map((n) => n.format().slug), text).toContain(target.slug);
      }
      expect((await search(tx, "quarnifex absent")).notions).toEqual([]);
    });
  });

  it("finds a notion by a word in another form, through its stem", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await insertNotion(tx, "Suites quarnifexiennes convergentes");
      const { notions } = await search(tx, "convergence quarnifexiennes");
      expect(notions.map((n) => n.format().slug)).toEqual([target.slug]);
    });
  });
});

describe("DrizzleSearchRepository: sheets", () => {
  it("finds a verified sheet by its text, and the item that holds the words", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await insertNotion(tx, "Notion de test de la recherche");
      const id = await insertSheet(tx, target.id, { kind: "course", content: COURSE });

      const theorem = await search(tx, "brumivolte");
      expect(theorem.sheets).toHaveLength(1);
      expect(theorem.sheets[0]).toMatchObject({ id, kind: "course", match: { section: "theorems", index: 0, heading: "Théorème de Brumivolte" } });
      expect(theorem.sheets[0]?.notion.format().slug).toBe(target.slug);

      // A definition: its term and its statement are matched together.
      const definition = await search(tx, "zephyrin vide");
      expect(definition.sheets[0]?.match).toEqual({ section: "definitions", index: 0, heading: "Ensemble zéphyrin" });

      // An item without a heading.
      const example = await search(tx, "folquinade");
      expect(example.sheets[0]?.match).toEqual({ section: "examples", index: 0, heading: null });
    });
  });

  it("finds a sheet whose words are spread over several items, without an item", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await insertNotion(tx, "Notion de test de la recherche");
      const id = await insertSheet(tx, target.id, { kind: "course", content: COURSE });
      const { sheets } = await search(tx, "brumivolte zéphyrin");
      expect(sheets).toEqual([expect.objectContaining({ id, match: null })]);
    });
  });

  it("ranks a word in a heading before the same word in the text, and keeps the limit", async () => {
    await inRolledBackTransaction(async (tx) => {
      const first = await insertNotion(tx, "Notion de test de la recherche A");
      const second = await insertNotion(tx, "Notion de test de la recherche B");
      const inText = await insertSheet(tx, first.id, { kind: "course", content: COURSE });
      const inHeading = await insertSheet(tx, second.id, { kind: "method", content: METHOD });

      const { sheets } = await search(tx, "folquinade");
      expect(sheets.map((s) => s.id)).toEqual([inHeading, inText]);
      expect(sheets[0]?.match).toEqual({ section: "steps", index: 0, heading: "Appliquer le critère de Folquinade" });

      expect((await search(tx, "folquinade", 1)).sheets.map((s) => s.id)).toEqual([inHeading]);
    });
  });

  it("never finds a sheet that is not verified", async () => {
    await inRolledBackTransaction(async (tx) => {
      const pending = await insertNotion(tx, "Notion de test de la recherche A");
      const refused = await insertNotion(tx, "Notion de test de la recherche B");
      await insertSheet(tx, pending.id, { kind: "course", content: COURSE }, "pending");
      await insertSheet(tx, refused.id, { kind: "course", content: COURSE }, "refused");
      expect((await search(tx, "brumivolte")).sheets).toEqual([]);
    });
  });

  it("reads no character of the text as an operator", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await insertNotion(tx, "Notion de test de la recherche");
      await insertSheet(tx, target.id, { kind: "course", content: COURSE });
      const { sheets } = await search(tx, "brumivolte' & ! | :* (");
      expect(sheets).toHaveLength(1);
    });
  });
});
