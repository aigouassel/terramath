import { notion, sheet } from "@terramath/db/schema";
import { SEARCH_ERRORS, SEARCH_MAX_LIMIT, SearchResults } from "@terramath/sdk";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp } from "../../test/app.ts";
import { inRolledBackTransaction } from "../../test/db.ts";
import { createTestIssuer } from "../../test/jwt.ts";
import { sqlClient, type Db } from "../db/client.ts";
import { TAYLOR_EXPANSIONS_METHOD } from "../db/sheets/taylor-expansions.ts";

/*
 * GET /api/search, public, against the real database (Neon dev branch). The search itself is
 * tested on the repository (search-repository.int.test.ts); here, the route: its contract, its
 * validation, its cache.
 */

let issuer: Awaited<ReturnType<typeof createTestIssuer>>;

beforeAll(async () => {
  issuer = await createTestIssuer();
});

afterAll(async () => {
  await sqlClient.end();
});

/** A notion with an invented word in its title, and a verified method sheet on it with another. */
async function insertMaterial(tx: Db) {
  const [target] = await tx
    .insert(notion)
    .values({ slug: "search-route-test-notion", domain: "real-analysis", level: "L1-L2", title: "Développements ornivaques" })
    .returning({ id: notion.id });
  if (!target) throw new Error("Could not insert the test notion");
  const content = { ...TAYLOR_EXPANSIONS_METHOD.content, goal: "Calculer un développement selon la règle de Vimbrelle" };
  const [row] = await tx.insert(sheet).values({ notionId: target.id, kind: "method", content, status: "verified" }).returning({ id: sheet.id });
  return row!.id;
}

describe("GET /api/search", () => {
  it("finds notions and sheets, without an account", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await insertMaterial(tx);
      const app = createTestApp(tx, issuer);

      const res = await app.request("/api/search?q=ornivaques");
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("public, max-age=300");
      const found = SearchResults.parse(await res.json());
      expect(found.notions).toEqual([{ slug: "search-route-test-notion", domain: "real-analysis", level: "L1-L2", title: "Développements ornivaques" }]);

      const { sheets } = SearchResults.parse(await (await app.request("/api/search?q=vimbrelle")).json());
      expect(sheets).toEqual([
        {
          id,
          kind: "method",
          notion: { slug: "search-route-test-notion", domain: "real-analysis", level: "L1-L2", title: "Développements ornivaques" },
          match: { section: "goal", index: null, heading: null },
        },
      ]);
    });
  });

  it("finds nothing in a text without a word to search on", async () => {
    await inRolledBackTransaction(async (tx) => {
      const res = await createTestApp(tx, issuer).request(`/api/search?q=${encodeURIComponent(" & ! ")}`);
      expect(res.status).toBe(200);
      expect(SearchResults.parse(await res.json())).toEqual({ notions: [], sheets: [] });
    });
  });

  it("keeps to the limit asked", async () => {
    await inRolledBackTransaction(async (tx) => {
      const app = createTestApp(tx, issuer);
      const { notions, sheets } = SearchResults.parse(await (await app.request("/api/search?q=th&limit=2")).json());
      expect(notions.length).toBeLessThanOrEqual(2);
      expect(sheets.length).toBeLessThanOrEqual(2);
    });
  });

  it("refuses a missing or too long text, and a limit out of bounds", async () => {
    await inRolledBackTransaction(async (tx) => {
      const app = createTestApp(tx, issuer);
      for (const query of ["", "?limit=5", `?q=${"a".repeat(201)}`, "?q=groupe&limit=0", `?q=groupe&limit=${SEARCH_MAX_LIMIT + 1}`, "?q=groupe&limit=deux"]) {
        const res = await app.request(`/api/search${query}`);
        expect(res.status, query).toBe(400);
        expect(await res.json()).toEqual({ error: SEARCH_ERRORS.invalidQuery });
      }
    });
  });
});
