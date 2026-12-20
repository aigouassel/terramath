import { NotionDetail, SheetDetail, SheetLibrary, type SheetStatus } from "@terramath/sdk";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp } from "../../test/app.ts";
import { inRolledBackTransaction } from "../../test/db.ts";
import { createTestIssuer } from "../../test/jwt.ts";
import type { Db } from "../db/client.ts";
import { sqlClient } from "../db/client.ts";
import { notion, sheet } from "@terramath/db/schema";
import { TAYLOR_EXPANSIONS_METHOD } from "../db/sheets/taylor-expansions.ts";

/* Bank sheets, public, against the real database (Neon dev branch); each test inserts its own. */

let issuer: Awaited<ReturnType<typeof createTestIssuer>>;

beforeAll(async () => {
  issuer = await createTestIssuer();
});

afterAll(async () => {
  await sqlClient.end();
});

type Target = { id: string; slug: string };

/**
 * A notion with no sheet at all, so the test owns its slots: inserted in the test's transaction,
 * since the bank of the dev branch may hold a sheet of every kind for every notion.
 */
let freeNotions = 0;
async function freeNotion(tx: Db): Promise<Target> {
  freeNotions += 1;
  const [target] = await tx
    .insert(notion)
    .values({ slug: `sheet-test-notion-${freeNotions}`, domain: "real-analysis", level: "L1-L2", title: "Notion de test des fiches" })
    .returning({ id: notion.id, slug: notion.slug });
  if (!target) throw new Error("Could not insert the test notion");
  return target;
}

/** A method sheet on the target notion, verified unless said otherwise. */
async function insertSheet(tx: Db, target: Target, status: SheetStatus = "verified") {
  const [row] = await tx
    .insert(sheet)
    .values({
      notionId: target.id,
      kind: "method",
      content: TAYLOR_EXPANSIONS_METHOD.content,
      status,
    })
    .returning({ id: sheet.id });
  return row!.id;
}

describe("GET /api/sheets", () => {
  it("lists every sheet with its notion, without an account", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await freeNotion(tx);
      const bank = await insertSheet(tx, target);

      const res = await createTestApp(tx, issuer).request("/api/sheets");
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("public, max-age=300");
      const { sheets } = SheetLibrary.parse(await res.json());

      const ids = sheets.map((s) => s.id);
      expect(ids).toContain(bank);
      expect(sheets).toHaveLength(await tx.$count(sheet, eq(sheet.status, "verified")));
      const titles = sheets.map((s) => s.notion.title);
      expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, "fr")));
    });
  });
});

describe("GET /api/sheets/:id", () => {
  it("serves a bank sheet with its notion, without an account", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await freeNotion(tx);
      const id = await insertSheet(tx, target);
      const res = await createTestApp(tx, issuer).request(`/api/sheets/${id}`);

      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("public, max-age=300");
      const detail = SheetDetail.parse(await res.json());
      expect(detail).toMatchObject({ id, kind: "method", notion: { slug: target.slug } });
      expect(detail.content).toEqual(TAYLOR_EXPANSIONS_METHOD.content);
    });
  });

  it("lists sheets on their notion's page", async () => {
    await inRolledBackTransaction(async (tx) => {
      const target = await freeNotion(tx);
      const app = createTestApp(tx, issuer);

      const detail = NotionDetail.parse(await (await app.request(`/api/notions/${target.slug}`)).json());
      expect(detail.sheets).toEqual([]);

      const shared = await insertSheet(tx, target);
      const again = NotionDetail.parse(await (await app.request(`/api/notions/${target.slug}`)).json());
      expect(again.sheets).toEqual([{ id: shared, kind: "method" }]);
    });
  });

  it("serves only verified sheets: a pending or refused one is nowhere to be read", async () => {
    await inRolledBackTransaction(async (tx) => {
      const app = createTestApp(tx, issuer);
      for (const status of ["pending", "refused"] as const) {
        const target = await freeNotion(tx);
        const id = await insertSheet(tx, target, status);

        expect((await app.request(`/api/sheets/${id}`)).status).toBe(404);
        const { sheets } = SheetLibrary.parse(await (await app.request("/api/sheets")).json());
        expect(sheets.map((s) => s.id)).not.toContain(id);
        const detail = NotionDetail.parse(await (await app.request(`/api/notions/${target.slug}`)).json());
        expect(detail.sheets).toEqual([]);
      }
    });
  });

  it("answers 404 for an unknown or malformed id", async () => {
    await inRolledBackTransaction(async (tx) => {
      for (const id of ["00000000-0000-4000-8000-000000000000", "not-a-uuid"]) {
        const res = await createTestApp(tx, issuer).request(`/api/sheets/${id}`);
        expect(res.status).toBe(404);
        expect(await res.json()).toEqual({ error: "sheet_not_found" });
      }
    });
  });
});
