import { findOrCreateSource } from "@/lib/db/source";
import { ensureOfficialUser } from "@/lib/services/ensure-official-user";
import {
  findOrCreateOfficialFamily,
  parseJSONAPIMonster,
  type validateOfficialMonstersJSON,
} from "./official";
import { upsertOfficialMonster } from "./repository";

export async function importOfficialMonsters({
  monsters,
  families,
  source,
}: ReturnType<typeof validateOfficialMonstersJSON>): Promise<number> {
  await ensureOfficialUser();
  const sourceId = source ? await findOrCreateSource(source) : undefined;

  const familyIds = new Map<string, string>();
  for (const [refId, { attributes }] of families) {
    const id = await findOrCreateOfficialFamily(
      attributes.name,
      attributes.description,
      attributes.abilities
    );
    familyIds.set(refId, id);
  }

  for (const monster of monsters) {
    const input = parseJSONAPIMonster(monster);
    const familyRef = monster.relationships?.family?.data?.id;
    const familyId = familyRef ? familyIds.get(familyRef) : undefined;
    await upsertOfficialMonster(
      { ...input, sourceId, families: familyId ? [{ id: familyId }] : [] },
      monster.id
    );
  }

  return monsters.length;
}
