import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, it, vi } from "vitest";
import gmg from "@/data/official/gmg/bestiary.json";
import { getDatabase } from "@/lib/db/drizzle";
import * as relations from "@/lib/db/relations";
import * as schema from "@/lib/db/schema";
import { ensureOfficialUser } from "@/lib/services/ensure-official-user";
import { compareMonsters } from "./diff";
import { importOfficialMonsters } from "./import-official";
import { OFFICIAL_USER_ID, validateOfficialMonstersJSON } from "./official";
import { findOfficialMonstersByNames } from "./repository";

vi.mock("@/lib/db/drizzle", () => ({ getDatabase: vi.fn() }));

it("backfills the GMG in place without touching another book or rewriting unchanged rows", async () => {
  const client = createClient({ url: "file::memory:" });
  try {
    const db = drizzle(client, { schema: { ...schema, ...relations } });
    await migrate(db, { migrationsFolder: "migrations" });
    vi.mocked(getDatabase).mockReturnValue(db);
    await ensureOfficialUser();
    await db.insert(schema.sources).values({
      ...gmg.source,
      id: "another-book",
      name: "Another Book",
    });
    const legacy = {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Wax Golem",
      creatorId: OFFICIAL_USER_ID,
      isOfficial: true,
      hp: 10,
      armor: "",
      level: "1",
    } satisfies typeof schema.monsters.$inferInsert;
    await db.insert(schema.monsters).values([
      {
        ...legacy,
        id: "other-wax",
        sourceId: "another-book",
        sourcePage: 12,
      },
      legacy,
    ]);
    const importGmg = (data = structuredClone(gmg)) =>
      importOfficialMonsters(validateOfficialMonstersJSON(data));
    await importGmg();

    const waxGolems = await db
      .select()
      .from(schema.monsters)
      .where(eq(schema.monsters.name, "Wax Golem"));
    expect(waxGolems).toHaveLength(2);
    expect(waxGolems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: legacy.id,
          sourceEdition: "3.0",
          sourcePage: 91,
          hp: 22,
        }),
        expect.objectContaining({ id: "other-wax", sourcePage: 12, hp: 10 }),
      ])
    );
    expect(
      await db.query.monsters.findFirst({
        where: eq(schema.monsters.name, "Treant"),
      })
    ).toMatchObject({ sourceEdition: "2.0.3", sourcePage: 38 });

    const countWrites = async () =>
      Number(
        (await client.execute("SELECT total_changes() AS writes")).rows[0]
          .writes
      );
    const before = await countWrites();
    await importGmg();
    expect(await countWrites()).toBe(before);

    const beforeCorrection = await db
      .select()
      .from(schema.monsters)
      .orderBy(schema.monsters.id);
    const corrected = structuredClone(gmg);
    const wax = corrected.data.find(
      ({ attributes }) => attributes.name === "Wax Golem"
    );
    if (!wax) throw new Error("Missing Wax Golem fixture");
    wax.attributes.sourcePage = 92;
    const preview = (
      await findOfficialMonstersByNames([legacy.name], gmg.source.name)
    ).get(legacy.name);
    if (!preview) throw new Error("Missing existing GMG Wax Golem");
    expect(preview).toMatchObject({ id: legacy.id, sourcePage: 91 });
    expect(compareMonsters({ ...preview, sourcePage: 92 }, preview)).toBe(
      "updated"
    );
    await importGmg(corrected);
    const afterCorrection = await db
      .select()
      .from(schema.monsters)
      .orderBy(schema.monsters.id);
    expect(afterCorrection.filter(({ id }) => id !== legacy.id)).toEqual(
      beforeCorrection.filter(({ id }) => id !== legacy.id)
    );
    expect(afterCorrection.find(({ id }) => id === legacy.id)).toMatchObject({
      sourceEdition: "3.0",
      sourcePage: 92,
      hp: 22,
    });
  } finally {
    client.close();
  }
});
