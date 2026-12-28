import { eq, inArray } from "drizzle-orm";
import { toAward, toUser } from "@/lib/db/converters";
import type { Database } from "@/lib/db/drizzle";
import type { AwardRow, SourceRow, UserRow } from "@/lib/db/schema";
import { awards, items, itemsAwards, sources, users } from "@/lib/db/schema";
import { toSource } from "@/lib/db/source";
import { toItemStats } from "./converters";
import type { Item, ItemRarity } from "./types";

export interface ItemRemixSource {
  id: string;
  name: string;
  creator: UserRow;
}

export interface ItemFullData {
  item: typeof items.$inferSelect;
  creator: UserRow;
  source: SourceRow | null;
  awards: AwardRow[];
  remixedFrom: ItemRemixSource | null;
}

// Loads the items that the given items were remixed from, keyed by item id.
export async function loadItemRemixSources(
  db: Database,
  remixedFromIds: Array<string | null>
): Promise<Map<string, ItemRemixSource>> {
  const ids = [...new Set(remixedFromIds.filter((id) => id !== null))];
  if (!ids.length) return new Map();
  const rows = await db
    .select({ id: items.id, name: items.name, creator: users })
    .from(items)
    .innerJoin(users, eq(items.creatorId, users.id))
    .where(inArray(items.id, ids));
  return new Map(rows.map((row) => [row.id, row]));
}

export const toItemFromFullData = (data: ItemFullData): Item => ({
  id: data.item.id,
  name: data.item.name,
  likeCount: data.item.likeCount,
  kind: data.item.kind || undefined,
  rarity: (data.item.rarity ?? "unspecified") as ItemRarity,
  visibility: (data.item.visibility ?? "public") as "public" | "private",
  imageIcon: data.item.imageIcon || undefined,
  imageBgIcon: data.item.imageBgIcon || undefined,
  imageColor: data.item.imageColor || undefined,
  imageBgColor: data.item.imageBgColor || undefined,
  createdAt: data.item.createdAt ? new Date(data.item.createdAt) : new Date(),
  updatedAt: data.item.updatedAt ? new Date(data.item.updatedAt) : new Date(),
  description: data.item.description,
  moreInfo: data.item.moreInfo || undefined,
  imageBackdrop: data.item.imageBackdrop || undefined,
  ...toItemStats(data.item),
  creator: toUser(data.creator),
  source: toSource(data.source),
  awards: data.awards.map(toAward),
  remixedFromId: data.item.remixedFromId,
  remixedFrom: data.remixedFrom && {
    id: data.remixedFrom.id,
    name: data.remixedFrom.name,
    creator: toUser(data.remixedFrom.creator),
  },
});

export async function loadItemFullData(
  db: Database,
  itemIds: string[]
): Promise<Map<string, ItemFullData>> {
  if (!itemIds.length) return new Map();
  const itemRows = await db
    .select()
    .from(items)
    .innerJoin(users, eq(items.creatorId, users.id))
    .leftJoin(sources, eq(items.sourceId, sources.id))
    .where(inArray(items.id, itemIds));
  const awardRows = await db
    .select({ itemId: itemsAwards.itemId, award: awards })
    .from(itemsAwards)
    .innerJoin(awards, eq(itemsAwards.awardId, awards.id))
    .where(inArray(itemsAwards.itemId, itemIds));
  const awardsByItem = new Map<string, AwardRow[]>();
  for (const row of awardRows) {
    const existing = awardsByItem.get(row.itemId) || [];
    existing.push(row.award);
    awardsByItem.set(row.itemId, existing);
  }
  const remixSources = await loadItemRemixSources(
    db,
    itemRows.map((row) => row.items.remixedFromId)
  );
  const result = new Map<string, ItemFullData>();
  for (const row of itemRows)
    result.set(row.items.id, {
      item: row.items,
      creator: row.users,
      source: row.sources,
      awards: awardsByItem.get(row.items.id) || [],
      remixedFrom: row.items.remixedFromId
        ? (remixSources.get(row.items.remixedFromId) ?? null)
        : null,
    });
  return result;
}
