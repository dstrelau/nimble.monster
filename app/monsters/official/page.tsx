import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getDatabase } from "@/lib/db/drizzle";
import { monsters, sources } from "@/lib/db/schema";
import { SITE_NAME } from "@/lib/utils/branding";
import { OfficialMonsterIndex } from "./OfficialMonsterIndex";

export const metadata: Metadata = {
  title: `Official Monsters - ${SITE_NAME}`,
};

export default async function OfficialMonstersPage() {
  // The index renders from the request's ?group value, including on first paint.
  await connection();
  const entries = await getDatabase()
    .select({
      id: monsters.id,
      name: monsters.name,
      level: monsters.level,
      levelInt: monsters.levelInt,
      minion: monsters.minion,
      legendary: monsters.legendary,
      environments: monsters.environments,
      sourceEdition: monsters.sourceEdition,
      sourcePage: monsters.sourcePage,
      source: {
        id: sources.id,
        name: sources.name,
        abbreviation: sources.abbreviation,
      },
    })
    .from(monsters)
    .leftJoin(sources, eq(monsters.sourceId, sources.id))
    .where(
      and(
        eq(monsters.isOfficial, true),
        eq(monsters.visibility, "public"),
        eq(monsters.hazard, false)
      )
    );

  return (
    <div className="space-y-4">
      <header className="rounded-lg bg-primary px-5 py-4 text-primary-foreground sm:px-6">
        <h1 className="text-2xl font-bold">Official Monsters</h1>
      </header>
      <OfficialMonsterIndex entries={entries} />
    </div>
  );
}
