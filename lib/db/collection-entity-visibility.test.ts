import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Client, createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDatabase } from "@/lib/db/drizzle";
import * as relations from "@/lib/db/relations";
import * as schema from "@/lib/db/schema";
import {
  getCollection,
  listCollectionsWithMonstersForUser,
} from "./collection";

vi.mock("@/lib/db/drizzle", () => ({ getDatabase: vi.fn() }));

const session: { user: { id: string } | null } = { user: null };
vi.mock("@/lib/auth", () => ({ auth: async () => session.user && session }));

const ownerId = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
const collectionId = "99999999-9999-4999-8999-999999999999";

// Each entity type: entity table, collection link table, link column, extra
// required columns, and the Collection field it is returned in.
const types = [
  [
    "monsters",
    schema.monsters,
    schema.monstersCollections,
    "monsterId",
    { level: "1", levelInt: 1, hp: 10, armor: "" as const },
  ],
  ["items", schema.items, schema.itemsCollections, "itemId", {}],
  [
    "companions",
    schema.companions,
    schema.companionsCollections,
    "companionId",
    { hpPerLevel: "1" },
  ],
  [
    "ancestries",
    schema.ancestries,
    schema.ancestriesCollections,
    "ancestryId",
    { description: "d" },
  ],
  [
    "backgrounds",
    schema.backgrounds,
    schema.backgroundsCollections,
    "backgroundId",
    { description: "d" },
  ],
  [
    "subclasses",
    schema.subclasses,
    schema.subclassesCollections,
    "subclassId",
    { className: "X" },
  ],
  [
    "classes",
    schema.classes,
    schema.classesCollections,
    "classId",
    { description: "d", hitDie: "d6", startingHp: 5 },
  ],
  [
    "spellSchools",
    schema.spellSchools,
    schema.spellSchoolsCollections,
    "spellSchoolId",
    {},
  ],
  [
    "customRules",
    schema.customRules,
    schema.customRulesCollections,
    "customRuleId",
    {},
  ],
  [
    "randomTables",
    schema.randomTables,
    schema.randomTablesCollections,
    "randomTableId",
    {},
  ],
] as const;

let client: Client;
let directory: string;

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), "collection-visibility-"));
  client = createClient({ url: `file:${join(directory, "test.db")}` });
  const db = drizzle(client, { schema: { ...schema, ...relations } });
  await migrate(db, { migrationsFolder: "migrations" });
  vi.mocked(getDatabase).mockReturnValue(db);

  await db.insert(schema.users).values([
    { id: ownerId, username: "owner", discordId: "owner" },
    { id: otherId, username: "other", discordId: "other" },
  ]);
  await db.insert(schema.collections).values({
    id: collectionId,
    name: "C",
    creatorId: ownerId,
    visibility: "public",
  });

  // Every entity is public when linked; the changes happen afterwards.
  let n = 0;
  for (const [field, table, link, column, extra] of types) {
    const add = async (label: string, creatorId: string) => {
      const id = `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
      await db
        .insert(table)
        .values({ id, name: `${field}:${label}`, creatorId, ...extra });
      await db.insert(link).values({ [column]: id, collectionId });
      return id;
    };
    await add("public", otherId);
    const otherPrivate = await add("otherPrivate", otherId);
    const ownerPrivate = await add("ownerPrivate", ownerId);
    const deleted = await add("deleted", otherId);
    for (const id of [otherPrivate, ownerPrivate]) {
      await db
        .update(table)
        .set({ visibility: "private" })
        .where(eq(table.id, id));
    }
    await db.delete(table).where(eq(table.id, deleted));
  }
});

afterEach(() => {
  client.close();
  rmSync(directory, { recursive: true, force: true });
});

const namesIn = (
  collection: Awaited<ReturnType<typeof getCollection>> | undefined
) =>
  Object.fromEntries(
    types.map(([field]) => [
      field,
      (collection?.[field] ?? []).map((e) => e.name).sort(),
    ])
  );

describe("entities that change after joining a public collection", () => {
  it("hides private entities from public viewers and drops deleted ones", async () => {
    session.user = null;
    expect(namesIn(await getCollection(collectionId))).toEqual(
      Object.fromEntries(types.map(([f]) => [f, [`${f}:public`]]))
    );
  });

  it("shows the owner only their own private entities", async () => {
    session.user = { id: ownerId };
    expect(namesIn(await getCollection(collectionId, "owner"))).toEqual(
      Object.fromEntries(
        types.map(([f]) => [f, [`${f}:ownerPrivate`, `${f}:public`]])
      )
    );
  });

  it("applies the same rule to the owner's library overview", async () => {
    session.user = { id: ownerId };
    const [overview] = await listCollectionsWithMonstersForUser("owner");
    expect(namesIn(overview as never)).toEqual(
      Object.fromEntries(
        types.map(([f]) => [f, [`${f}:ownerPrivate`, `${f}:public`]])
      )
    );
  });
});
