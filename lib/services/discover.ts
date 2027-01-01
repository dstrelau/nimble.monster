import "server-only";

import { cacheTag } from "next/cache";
import {
  type AdventureOverview,
  findPublicAdventuresByIds,
} from "@/lib/db/adventures";
import { findClassesByIds } from "@/lib/db/class";
import { getClient } from "@/lib/db/client";
import { type CustomRule, findCustomRulesByIds } from "@/lib/db/custom-rule";
import { findEncounterOverviewsByIds } from "@/lib/db/encounter";
import { findSpellSchoolsByIds } from "@/lib/db/school";
import { findSubclassesByIds } from "@/lib/db/subclass";
import { findAncestriesByIds } from "@/lib/services/ancestries/repository";
import type { Ancestry } from "@/lib/services/ancestries/types";
import { findBackgroundsByIds } from "@/lib/services/backgrounds/repository";
import type { Background } from "@/lib/services/backgrounds/types";
import { searchPublicCollections } from "@/lib/services/collections/queries";
import { findCompanionsByIds } from "@/lib/services/companions/repository";
import { findItemsByIds, type Item } from "@/lib/services/items";
import {
  type BestiaryEntry,
  findBestiaryEntriesByIds,
} from "@/lib/services/monsters";
import { OFFICIAL_USER_ID } from "@/lib/services/monsters/official";
import type {
  Class,
  CollectionOverview,
  Companion,
  EncounterOverview,
  SpellSchool,
  Subclass,
} from "@/lib/types";

export type DiscoverEntry =
  | { type: "monster"; entity: BestiaryEntry }
  | { type: "item"; entity: Item }
  | { type: "companion"; entity: Companion }
  | { type: "ancestry"; entity: Ancestry }
  | { type: "background"; entity: Background }
  | { type: "class"; entity: Class }
  | { type: "subclass"; entity: Subclass }
  | { type: "spellSchool"; entity: SpellSchool }
  | { type: "customRule"; entity: CustomRule }
  | { type: "collection"; entity: CollectionOverview }
  | { type: "encounter"; entity: EncounterOverview }
  | { type: "adventure"; entity: AdventureOverview };

type DiscoverType = DiscoverEntry["type"];

// Every public, likeable entity. Hazards live in `monsters` and load with them.
const PUBLIC_ENTITIES = (
  [
    ["monster", "monsters"],
    ["item", "items"],
    ["companion", "companions"],
    ["ancestry", "ancestries"],
    ["background", "backgrounds"],
    ["class", "classes"],
    ["subclass", "subclasses"],
    ["spellSchool", "spell_schools"],
    ["customRule", "custom_rules"],
    ["collection", "collections"],
    ["encounter", "encounters"],
    ["adventure", "adventures"],
  ] as const
)
  .map(
    ([type, table]) =>
      `SELECT '${type}' AS type, id, user_id, like_count, created_at FROM ${table} WHERE COALESCE(visibility, 'public') = 'public'`
  )
  .join("\nUNION ALL ");

async function pickIds(
  where: string,
  orderBy: string,
  limit: number
): Promise<{ type: DiscoverType; id: string }[]> {
  const { rows } = await getClient().execute({
    sql: `SELECT type, id FROM (${PUBLIC_ENTITIES}) WHERE ${where} ORDER BY ${orderBy} LIMIT ?`,
    args: [OFFICIAL_USER_ID, limit],
  });
  return rows.map((row) => ({
    type: String(row.type) as DiscoverType,
    id: String(row.id),
  }));
}

async function loadEntries(
  type: DiscoverType,
  ids: string[]
): Promise<DiscoverEntry[]> {
  if (ids.length === 0) return [];
  switch (type) {
    case "monster":
      return (await findBestiaryEntriesByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "item":
      return (await findItemsByIds(ids)).map((entity) => ({ type, entity }));
    case "companion":
      return (await findCompanionsByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "ancestry":
      return (await findAncestriesByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "background":
      return (await findBackgroundsByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "class":
      return (await findClassesByIds(ids)).map((entity) => ({ type, entity }));
    case "subclass":
      return (await findSubclassesByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "spellSchool":
      return (await findSpellSchoolsByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "customRule":
      return (await findCustomRulesByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "collection":
      return (
        await searchPublicCollections({
          ids,
          sortBy: "name",
          sortDirection: "asc",
          limit: ids.length,
        })
      ).map((entity) => ({ type, entity }));
    case "encounter":
      return (await findEncounterOverviewsByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
    case "adventure":
      return (await findPublicAdventuresByIds(ids)).map((entity) => ({
        type,
        entity,
      }));
  }
}

/**
 * Random official content mixed with the most-liked community content,
 * across every likeable entity type, in random order.
 *
 * Cached for every visitor: the community query scans each entity table, and
 * the picks are the same for everyone. It refreshes (with a new random draw)
 * about every 15 minutes, the default cache lifetime.
 */
export async function listDiscoverEntries(
  perGroup = 20
): Promise<DiscoverEntry[]> {
  "use cache";
  cacheTag("supporter-recognition");
  const [official, community] = await Promise.all([
    pickIds("user_id = ?", "RANDOM()", perGroup),
    pickIds(
      "user_id != ?",
      "like_count DESC, created_at DESC, id ASC",
      perGroup
    ),
  ]);
  const picked = [...official, ...community];
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  const types = [...new Set(picked.map(({ type }) => type))];
  const loaded = new Map<string, DiscoverEntry>();
  for (const entries of await Promise.all(
    types.map((type) =>
      loadEntries(
        type,
        picked.filter((p) => p.type === type).map((p) => p.id)
      )
    )
  )) {
    for (const entry of entries)
      loaded.set(`${entry.type}:${entry.entity.id}`, entry);
  }
  return picked.flatMap(({ type, id }) => loaded.get(`${type}:${id}`) ?? []);
}
