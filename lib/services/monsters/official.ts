import { isDeepStrictEqual } from "node:util";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { JSONAPIFamily, JSONAPIMonster } from "@/lib/api/monsters";
import { getDatabase } from "@/lib/db/drizzle";
import { families } from "@/lib/db/schema";
import {
  type OfficialSource,
  validateOfficialSource,
} from "@/lib/services/validate-source";
import { prefixDamage, showsActionDamage } from "@/lib/text";
import { attackMetadataSchema } from "@/lib/types/attack";
import { MonsterClassificationsSchema } from "./classifications";
import { MonsterDamageInteractionsSchema } from "./damage-types";
import type { OfficialMonsterInput } from "./types";

export const OFFICIAL_USER_ID = "00000000-0000-0000-0000-000000000000";

const importedAbilitySchema = z.strictObject({
  name: z.string(),
  description: z.string(),
});
const importedActionSchema = attackMetadataSchema.safeExtend({
  name: z.string(),
  description: z.string().optional(),
  range: z.string().optional(),
  damage: z
    .object({ roll: z.string().optional(), kind: z.string().optional() })
    .optional(),
});

export async function findOrCreateOfficialFamily(
  name: string,
  description: string | undefined,
  abilities: JSONAPIFamily["attributes"]["abilities"]
): Promise<string> {
  const db = await getDatabase();

  const existingFamily = await db
    .select({
      id: families.id,
      description: families.description,
      abilities: families.abilities,
    })
    .from(families)
    .where(
      and(eq(families.name, name), eq(families.creatorId, OFFICIAL_USER_ID))
    )
    .limit(1);

  const abilitiesData = abilities.map((a) => ({
    name: a.name,
    description: a.description,
  }));

  if (existingFamily.length > 0) {
    const existing = existingFamily[0];
    if (
      existing.description !== (description ?? null) ||
      !isDeepStrictEqual(existing.abilities, abilitiesData)
    ) {
      await db
        .update(families)
        .set({
          description: description ?? null,
          abilities: abilitiesData,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(families.id, existing.id));
    }
    return existing.id;
  }

  const newFamilyId = crypto.randomUUID();
  await db.insert(families).values({
    id: newFamilyId,
    name,
    description: description ?? null,
    abilities: abilitiesData,
    visibility: "public",
    creatorId: OFFICIAL_USER_ID,
  });

  return newFamilyId;
}

function savesObjectToArray(saves: {
  all?: number;
  str?: number;
  dex?: number;
  int?: number;
  wil?: number;
}): string[] {
  const result: string[] = [];
  const modifierToString = (n: number) =>
    n > 0 ? "+".repeat(n) : "-".repeat(-n);

  // If all saves are the same, use ALL format
  if (saves.all && !saves.str && !saves.dex && !saves.int && !saves.wil) {
    result.push(`ALL${modifierToString(saves.all)}`);
    return result;
  }

  // Otherwise list individual saves
  if (saves.str) result.push(`STR${modifierToString(saves.str)}`);
  if (saves.dex) result.push(`DEX${modifierToString(saves.dex)}`);
  if (saves.int) result.push(`INT${modifierToString(saves.int)}`);
  if (saves.wil) result.push(`WIL${modifierToString(saves.wil)}`);

  return result;
}

export function parseJSONAPIMonster(
  data: JSONAPIMonster
): OfficialMonsterInput {
  const attrs = data.attributes;

  const speeds = {
    speed: 6,
    fly: 0,
    swim: 0,
    climb: 0,
    burrow: 0,
    teleport: 0,
  };

  attrs.movement.forEach(
    (m: { speed: number } | { mode: string; speed: number }) => {
      if ("mode" in m) {
        speeds[m.mode as keyof typeof speeds] = m.speed;
      } else {
        speeds.speed = m.speed;
      }
    }
  );

  const actions = attrs.actions.map(({ damage, ...action }) => ({
    ...action,
    id: crypto.randomUUID(),
    damage: damage?.roll,
    description: showsActionDamage(attrs)
      ? action.description
      : prefixDamage(damage?.roll, action.description),
  }));

  const abilities = attrs.abilities.map((a) => ({
    id: crypto.randomUUID(),
    name: a.name,
    description: a.description,
  }));

  const levelInt =
    attrs.level === undefined
      ? 0
      : typeof attrs.level === "number"
        ? attrs.level
        : attrs.level === "1/4"
          ? -4
          : attrs.level === "1/3"
            ? -3
            : attrs.level === "1/2"
              ? -2
              : 1;

  return {
    name: attrs.name,
    sourceEdition: attrs.sourceEdition,
    sourcePage: attrs.sourcePage,
    hp: attrs.hp,
    hpPerHero: attrs.hpPerHero ?? null,
    level: String(attrs.level ?? ""),
    levelInt,
    size: attrs.size as OfficialMonsterInput["size"],
    armor:
      attrs.armor === "none"
        ? ""
        : (attrs.armor as OfficialMonsterInput["armor"]),
    kind: attrs.kind,
    ...MonsterClassificationsSchema.parse(attrs),
    ...MonsterDamageInteractionsSchema.parse(attrs),
    legendary: attrs.legendary,
    minion: attrs.minion ?? false,
    visibility: "public",
    paperforgeId: attrs.paperforgeId || null,
    ...speeds,
    abilities,
    actions,
    actionPreface: attrs.actionsInstructions || "",
    moreInfo: attrs.description,
    mild_encounter: attrs.mild_encounter,
    spicy_encounter: attrs.spicy_encounter,
    bloodied: attrs.bloodied,
    lastStand: attrs.lastStand,
    saves: attrs.saves ? savesObjectToArray(attrs.saves) : undefined,
  };
}

export type { OfficialSource as OfficialMonstersSource } from "@/lib/services/validate-source";

export function validateOfficialMonstersJSON(data: unknown): {
  monsters: JSONAPIMonster[];
  families: Map<string, JSONAPIFamily>;
  source?: OfficialSource;
} {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid JSON: expected an object");
  }

  if (!("data" in data)) {
    throw new Error("Invalid JSON: missing 'data' field");
  }

  const dataField = (data as { data: unknown }).data;
  const source = validateOfficialSource((data as { source?: unknown }).source);

  if (!Array.isArray(dataField)) {
    throw new Error("Invalid JSON: 'data' must be an array");
  }

  if (dataField.length === 0) {
    throw new Error("Invalid JSON: 'data' array is empty");
  }

  const includedField = (data as { included?: unknown }).included;
  const familiesMap = new Map<string, JSONAPIFamily>();

  if (includedField) {
    if (!Array.isArray(includedField)) {
      throw new Error("Invalid JSON: 'included' must be an array if present");
    }

    for (const [index, item] of includedField.entries()) {
      if (!item || typeof item !== "object") {
        throw new Error(
          `Invalid included item at index ${index}: expected an object`
        );
      }

      if (!("type" in item) || item.type !== "families") {
        throw new Error(
          `Invalid included item at index ${index}: type must be "families"`
        );
      }

      if (!("id" in item) || typeof item.id !== "string") {
        throw new Error(
          `Invalid family at index ${index}: missing or invalid id`
        );
      }

      if (!("attributes" in item) || typeof item.attributes !== "object") {
        throw new Error(
          `Invalid family at index ${index}: missing or invalid attributes`
        );
      }

      const attrs = item.attributes as Record<string, unknown>;

      if (!attrs.name || typeof attrs.name !== "string") {
        throw new Error(
          `Invalid family at index ${index}: missing or invalid name`
        );
      }

      const abilities = z
        .array(importedAbilitySchema)
        .safeParse(attrs.abilities);
      if (!abilities.success) {
        throw new Error(
          `Invalid family at index ${index}: abilities: ${abilities.error.message}`
        );
      }

      familiesMap.set(item.id as string, item as JSONAPIFamily);
    }
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  for (const [index, item] of dataField.entries()) {
    if (!item || typeof item !== "object") {
      throw new Error(`Invalid monster at index ${index}: expected an object`);
    }

    if (!("type" in item) || item.type !== "monsters") {
      throw new Error(
        `Invalid monster at index ${index}: type must be "monsters"`
      );
    }

    if ("id" in item && item.id !== undefined) {
      if (typeof item.id !== "string") {
        throw new Error(
          `Invalid monster at index ${index}: id must be a string if provided`
        );
      }

      if (!uuidRegex.test(item.id as string)) {
        throw new Error(
          `Invalid monster at index ${index} ("${(item as { attributes?: { name?: string } }).attributes?.name || "unknown"}"): id must be a valid UUID (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx), got "${item.id}"`
        );
      }
    }

    if (!("attributes" in item) || typeof item.attributes !== "object") {
      throw new Error(
        `Invalid monster at index ${index}: missing or invalid attributes`
      );
    }

    const attrs = item.attributes as Record<string, unknown>;

    if (!attrs.name || typeof attrs.name !== "string") {
      throw new Error(
        `Invalid monster at index ${index}: missing or invalid name`
      );
    }

    MonsterClassificationsSchema.parse(attrs);
    MonsterDamageInteractionsSchema.parse(attrs);

    if (attrs.hazard !== undefined && typeof attrs.hazard !== "boolean") {
      throw new Error(
        `Invalid monster at index ${index} ("${attrs.name}"): hazard must be a boolean if provided`
      );
    }

    if (typeof attrs.hp !== "number") {
      throw new Error(
        `Invalid monster at index ${index} ("${attrs.name}"): missing or invalid hp`
      );
    }

    if (
      attrs.hpPerHero !== undefined &&
      attrs.hpPerHero !== null &&
      typeof attrs.hpPerHero !== "number"
    ) {
      throw new Error(
        `Invalid monster at index ${index} ("${attrs.name}"): hpPerHero must be a number if provided`
      );
    }

    if (
      typeof attrs.level !== "number" &&
      attrs.level !== "1/4" &&
      attrs.level !== "1/3" &&
      attrs.level !== "1/2" &&
      !(attrs.minion === true && attrs.level === undefined)
    ) {
      throw new Error(
        `Invalid monster at index ${index} ("${attrs.name}"): missing or invalid level`
      );
    }

    for (const [field, schema] of [
      ["actions", z.array(importedActionSchema)],
      ["abilities", z.array(importedAbilitySchema)],
      ["sourceEdition", z.string().regex(/\S/).nullish()],
      ["sourcePage", z.int().positive().nullish()],
    ] satisfies Array<[string, z.ZodType]>) {
      const result = schema.safeParse(attrs[field]);
      if (!result.success) {
        throw new Error(
          `Invalid monster at index ${index} ("${attrs.name}"): ${field}: ${result.error.message}`
        );
      }
    }

    if ("relationships" in item && item.relationships) {
      const rels = item.relationships as Record<string, unknown>;
      if ("family" in rels && rels.family) {
        const familyRel = rels.family as Record<string, unknown>;
        if ("data" in familyRel && familyRel.data) {
          const familyData = familyRel.data as Record<string, unknown>;
          if (
            "id" in familyData &&
            typeof familyData.id === "string" &&
            !familiesMap.has(familyData.id)
          ) {
            throw new Error(
              `Invalid monster at index ${index} ("${attrs.name}"): references family "${familyData.id}" which is not in included array`
            );
          }
        }
      }
    }
  }

  const result = dataField as JSONAPIMonster[];

  for (const item of result) {
    if (!item.id) {
      item.id = crypto.randomUUID();
    }
  }

  return { monsters: result, families: familiesMap, source };
}
