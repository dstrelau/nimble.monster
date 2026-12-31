import { eq } from "drizzle-orm";
import { getDatabase } from "@/lib/db/drizzle";
import { monstersFamilies } from "@/lib/db/schema";

export async function syncMonsterFamilies(
  monsterId: string,
  familyIds: string[]
): Promise<void> {
  const db = await getDatabase();

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ familyId: monstersFamilies.familyId })
      .from(monstersFamilies)
      .where(eq(monstersFamilies.monsterId, monsterId));
    const wanted = new Set(familyIds);
    if (
      existing.length === wanted.size &&
      existing.every(({ familyId }) => wanted.has(familyId))
    ) {
      return;
    }

    await tx
      .delete(monstersFamilies)
      .where(eq(monstersFamilies.monsterId, monsterId));

    if (wanted.size > 0) {
      await tx
        .insert(monstersFamilies)
        .values(Array.from(wanted, (familyId) => ({ monsterId, familyId })));
    }
  });
}
