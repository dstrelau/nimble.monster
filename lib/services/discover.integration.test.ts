import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Client, createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterAll, expect, it, vi } from "vitest";

const clientHolder = vi.hoisted((): { client: Client | null } => ({
  client: null,
}));

vi.mock("next/cache", () => ({ cacheTag: vi.fn() }));
vi.mock("@/lib/db/client", () => ({
  getClient: () => {
    if (!clientHolder.client) throw new Error("Test client is not initialized");
    return clientHolder.client;
  },
}));

import { OFFICIAL_USER_ID } from "@/lib/services/monsters/official";
import { listDiscoverEntries } from "./discover";

let temporaryDirectory: string | null = null;

afterAll(async () => {
  clientHolder.client?.close();
  if (temporaryDirectory) {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});

const ruleId = (prefix: number, n: number) =>
  `00000000-0000-4000-800${prefix}-${String(n).padStart(12, "0")}`;

it("mixes 20 official picks with the 20 most-liked public homebrew", async () => {
  temporaryDirectory = await mkdtemp(join(tmpdir(), "nimble-discover-"));
  clientHolder.client = createClient({
    url: `file:${join(temporaryDirectory, "test.db")}`,
  });
  await migrate(drizzle(clientHolder.client), {
    migrationsFolder: "migrations",
  });
  const client = clientHolder.client;
  await client.batch([
    {
      sql: "INSERT OR IGNORE INTO users (id, username) VALUES (?, ?)",
      args: [OFFICIAL_USER_ID, "nimble-co"],
    },
    {
      sql: "INSERT INTO users (id, username) VALUES (?, ?)",
      args: ["user-1", "homebrewer"],
    },
  ]);
  const insert = (
    id: string,
    userId: string,
    likes: number,
    visibility = "public"
  ) => ({
    sql: `INSERT INTO custom_rules (id, user_id, name, keywords, content, visibility, like_count)
          VALUES (?, ?, ?, '', 'Text.', ?, ?)`,
    args: [id, userId, id, visibility, likes],
  });
  await client.batch([
    // More official content than fits, so only 20 are picked.
    ...Array.from({ length: 25 }, (_, n) =>
      insert(ruleId(1, n), OFFICIAL_USER_ID, 0)
    ),
    // Homebrew liked 0..29 times; only the top 20 (likes 10..29) qualify.
    ...Array.from({ length: 30 }, (_, n) => insert(ruleId(2, n), "user-1", n)),
    // The most-liked rule of all is private and must never appear.
    insert(ruleId(3, 0), "user-1", 1000, "private"),
  ]);

  const entries = await listDiscoverEntries();

  const ids = entries.map((entry) => entry.entity.id);
  expect(new Set(ids).size).toBe(40);
  expect(ids).not.toContain(ruleId(3, 0));
  expect(ids.filter((id) => id.includes("-8001-"))).toHaveLength(20);
  expect(ids.filter((id) => id.includes("-8002-")).sort()).toEqual(
    Array.from({ length: 20 }, (_, n) => ruleId(2, n + 10)).sort()
  );
});
