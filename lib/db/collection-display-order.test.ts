import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Client, createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDatabase } from "@/lib/db/drizzle";
import * as relations from "@/lib/db/relations";
import * as schema from "@/lib/db/schema";
import {
  createCollection,
  getCollection,
  getPublicCollectionByIdWithMonstersItems,
  updateCollection,
} from "./collection";

vi.mock("@/lib/db/drizzle", () => ({ getDatabase: vi.fn() }));

let client: Client;
let directory: string;

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), "collection-display-order-"));
  client = createClient({ url: `file:${join(directory, "test.db")}` });
  const db = drizzle(client, { schema: { ...schema, ...relations } });
  await migrate(db, { migrationsFolder: "migrations" });
  vi.mocked(getDatabase).mockReturnValue(db);
  await db
    .insert(schema.users)
    .values({ id: crypto.randomUUID(), username: "owner", discordId: "owner" });
});

afterEach(() => {
  client.close();
  rmSync(directory, { recursive: true, force: true });
});

describe("collection display order", () => {
  it("defaults to type and persists changes across saves", async () => {
    const created = await createCollection({
      name: "C",
      visibility: "public",
      discordId: "owner",
    });
    expect((await getCollection(created.id, "owner"))?.displayOrder).toBe(
      "type"
    );

    const save = (displayOrder?: "type" | "alphabetical") =>
      updateCollection({
        id: created.id,
        name: "C",
        visibility: "public",
        displayOrder,
        discordId: "owner",
      });

    await save("alphabetical");
    expect((await getCollection(created.id, "owner"))?.displayOrder).toBe(
      "alphabetical"
    );
    expect(
      (await getPublicCollectionByIdWithMonstersItems(created.id))?.displayOrder
    ).toBe("alphabetical");

    // Omitting it leaves the stored value alone.
    await save();
    expect((await getCollection(created.id, "owner"))?.displayOrder).toBe(
      "alphabetical"
    );

    await save("type");
    expect((await getCollection(created.id, "owner"))?.displayOrder).toBe(
      "type"
    );
  });
});
