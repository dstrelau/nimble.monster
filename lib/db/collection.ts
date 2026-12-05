import { and, asc, count, eq, inArray, or } from "drizzle-orm";
import { findClassesByIds } from "@/lib/db/class";
import {
  toClassMini,
  toCompanionMini,
  toSpellSchoolMini,
  toSubclassMini,
} from "@/lib/db/converters";
import {
  findCustomRulesByIds,
  listCustomRuleMinisByCollection,
} from "@/lib/db/custom-rule";
import {
  findRandomTablesByIds,
  listRandomTableMinisByCollection,
} from "@/lib/db/random-table";
import { findSpellSchoolsByIds } from "@/lib/db/school";
import { findSubclassesByIds } from "@/lib/db/subclass";
import { toAncestryMini } from "@/lib/services/ancestries/converters";
import { findAncestriesByIds } from "@/lib/services/ancestries/repository";
import { toBackgroundMini } from "@/lib/services/backgrounds/converters";
import { findBackgroundsByIds } from "@/lib/services/backgrounds/repository";
import { notMonsteryMonday } from "@/lib/services/collections/queries";
import { findCompanionsByIds } from "@/lib/services/companions/repository";
import { findItemsByIds } from "@/lib/services/items";
import type { ItemMini } from "@/lib/services/items/types";
import { findBestiaryEntriesByIds } from "@/lib/services/monsters";
import { parseMembers } from "@/lib/services/monsters/members";
import type { BestiaryEntryMini } from "@/lib/services/monsters/types";
import type { Collection, CollectionOverview, User } from "@/lib/types";
import { isValidUUID } from "@/lib/utils/validation";
import { getDatabase } from "./drizzle";
import {
  type AncestryRow,
  ancestries,
  ancestriesCollections,
  type BackgroundRow,
  backgrounds,
  backgroundsCollections,
  type ClassRow,
  type CollectionDisplayOrder,
  type CollectionRow,
  type CompanionRow,
  classes,
  classesCollections,
  collections,
  companions,
  companionsCollections,
  customRules,
  customRulesCollections,
  type ItemRow,
  items,
  itemsCollections,
  type MonsterRow,
  monsters,
  monstersCollections,
  randomTables,
  randomTablesCollections,
  type SpellSchoolRow,
  type SubclassRow,
  spellSchools,
  spellSchoolsCollections,
  spells,
  subclasses,
  subclassesCollections,
  type UserRow,
  users,
} from "./schema";

const toUser = (u: UserRow): User => ({
  id: u.id,
  discordId: u.discordId ?? "",
  username: u.username ?? "",
  displayName: u.displayName || u.username || "",
  imageUrl:
    u.imageUrl ||
    (u.avatar
      ? `https://cdn.discordapp.com/avatars/${u.discordId}/${u.avatar}.png`
      : "https://cdn.discordapp.com/embed/avatars/0.png"),
});

const toMonsterMini = (m: MonsterRow): BestiaryEntryMini =>
  m.hazard
    ? {
        id: m.id,
        hazard: true,
        level: m.level,
        levelInt: m.levelInt,
        name: m.name,
        visibility: m.visibility === "private" ? "private" : "public",
        createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
      }
    : {
        id: m.id,
        hazard: false,
        hp: m.hp,
        legendary: m.legendary || false,
        team: parseMembers(m.members).length > 0,
        minion: m.minion,
        level: m.level,
        levelInt: m.levelInt,
        name: m.name,
        visibility: (m.visibility ?? "public") as "public" | "private",
        size: m.size,
        armor: m.armor === "" ? "none" : m.armor,
        paperforgeId: m.paperforgeId ?? undefined,
        customArtwork: m.customArtwork ?? undefined,
        createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
        role: m.role,
      };

const toItemMini = (i: ItemRow): ItemMini => ({
  id: i.id,
  name: i.name,
  kind: i.kind || undefined,
  rarity: (i.rarity ?? "unspecified") as ItemMini["rarity"],
  visibility: (i.visibility ?? "public") as "public" | "private",
  imageIcon: i.imageIcon || undefined,
  imageBgIcon: i.imageBgIcon || undefined,
  imageColor: i.imageColor || undefined,
  imageBgColor: i.imageBgColor || undefined,
  createdAt: i.createdAt ? new Date(i.createdAt) : new Date(),
  updatedAt: i.updatedAt ? new Date(i.updatedAt) : new Date(),
});

export const listCollectionsWithMonstersForUser = async (
  discordId: string
): Promise<CollectionOverview[]> => {
  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, discordId))
    .limit(1);

  if (userResult.length === 0) return [];
  const user = userResult[0];

  const collectionRows = await db
    .select()
    .from(collections)
    .where(eq(collections.creatorId, user.id))
    .orderBy(asc(collections.name));

  if (collectionRows.length === 0) return [];

  const collectionIds = collectionRows.map((c) => c.id);

  // Get monsters for each collection
  const monsterLinks = await db
    .select({
      collectionId: monstersCollections.collectionId,
      monster: monsters,
    })
    .from(monstersCollections)
    .innerJoin(monsters, eq(monstersCollections.monsterId, monsters.id))
    .where(
      and(
        inArray(monstersCollections.collectionId, collectionIds),
        or(eq(monsters.visibility, "public"), eq(monsters.creatorId, user.id))
      )
    );

  // Get items for each collection
  const itemLinks = await db
    .select({
      collectionId: itemsCollections.collectionId,
      item: items,
    })
    .from(itemsCollections)
    .innerJoin(items, eq(itemsCollections.itemId, items.id))
    .where(
      and(
        inArray(itemsCollections.collectionId, collectionIds),
        or(eq(items.visibility, "public"), eq(items.creatorId, user.id))
      )
    );

  // Get spell schools for each collection
  const schoolLinks = await db
    .select({
      collectionId: spellSchoolsCollections.collectionId,
      school: spellSchools,
    })
    .from(spellSchoolsCollections)
    .innerJoin(
      spellSchools,
      eq(spellSchoolsCollections.spellSchoolId, spellSchools.id)
    )
    .where(
      and(
        inArray(spellSchoolsCollections.collectionId, collectionIds),
        or(
          eq(spellSchools.visibility, "public"),
          eq(spellSchools.creatorId, user.id)
        )
      )
    );

  // Get spell counts for schools in these collections
  const schoolIds = [...new Set(schoolLinks.map((l) => l.school.id))];
  const spellCountMap = new Map<string, number>();
  if (schoolIds.length > 0) {
    const spellCounts = await db
      .select({ schoolId: spells.schoolId, count: count() })
      .from(spells)
      .where(inArray(spells.schoolId, schoolIds))
      .groupBy(spells.schoolId);
    for (const row of spellCounts) {
      spellCountMap.set(row.schoolId, row.count);
    }
  }

  // Get companions for each collection
  const companionLinks = await db
    .select({
      collectionId: companionsCollections.collectionId,
      companion: companions,
    })
    .from(companionsCollections)
    .innerJoin(companions, eq(companionsCollections.companionId, companions.id))
    .where(
      and(
        inArray(companionsCollections.collectionId, collectionIds),
        or(
          eq(companions.visibility, "public"),
          eq(companions.creatorId, user.id)
        )
      )
    );

  // Get ancestries for each collection
  const ancestryLinks = await db
    .select({
      collectionId: ancestriesCollections.collectionId,
      ancestry: ancestries,
    })
    .from(ancestriesCollections)
    .innerJoin(ancestries, eq(ancestriesCollections.ancestryId, ancestries.id))
    .where(
      and(
        inArray(ancestriesCollections.collectionId, collectionIds),
        or(
          eq(ancestries.visibility, "public"),
          eq(ancestries.creatorId, user.id)
        )
      )
    );

  // Get backgrounds for each collection
  const backgroundLinks = await db
    .select({
      collectionId: backgroundsCollections.collectionId,
      background: backgrounds,
    })
    .from(backgroundsCollections)
    .innerJoin(
      backgrounds,
      eq(backgroundsCollections.backgroundId, backgrounds.id)
    )
    .where(
      and(
        inArray(backgroundsCollections.collectionId, collectionIds),
        or(
          eq(backgrounds.visibility, "public"),
          eq(backgrounds.creatorId, user.id)
        )
      )
    );

  // Get subclasses for each collection
  const subclassLinks = await db
    .select({
      collectionId: subclassesCollections.collectionId,
      subclass: subclasses,
    })
    .from(subclassesCollections)
    .innerJoin(subclasses, eq(subclassesCollections.subclassId, subclasses.id))
    .where(
      and(
        inArray(subclassesCollections.collectionId, collectionIds),
        or(
          eq(subclasses.visibility, "public"),
          eq(subclasses.creatorId, user.id)
        )
      )
    );

  // Get classes for each collection
  const classLinks = await db
    .select({
      collectionId: classesCollections.collectionId,
      class: classes,
    })
    .from(classesCollections)
    .innerJoin(classes, eq(classesCollections.classId, classes.id))
    .where(
      and(
        inArray(classesCollections.collectionId, collectionIds),
        or(eq(classes.visibility, "public"), eq(classes.creatorId, user.id))
      )
    );

  const customRulesByCollection = await listCustomRuleMinisByCollection(
    collectionIds,
    user.id
  );
  const randomTablesByCollection = await listRandomTableMinisByCollection(
    collectionIds,
    user.id
  );

  // Group by collection
  const monstersByCollection = new Map<string, MonsterRow[]>();
  for (const link of monsterLinks) {
    const existing = monstersByCollection.get(link.collectionId) || [];
    existing.push(link.monster);
    monstersByCollection.set(link.collectionId, existing);
  }

  const itemsByCollection = new Map<string, ItemRow[]>();
  for (const link of itemLinks) {
    const existing = itemsByCollection.get(link.collectionId) || [];
    existing.push(link.item);
    itemsByCollection.set(link.collectionId, existing);
  }

  const schoolsByCollection = new Map<string, SpellSchoolRow[]>();
  for (const link of schoolLinks) {
    const existing = schoolsByCollection.get(link.collectionId) || [];
    existing.push(link.school);
    schoolsByCollection.set(link.collectionId, existing);
  }

  const companionsByCollection = new Map<string, CompanionRow[]>();
  for (const link of companionLinks) {
    const existing = companionsByCollection.get(link.collectionId) || [];
    existing.push(link.companion);
    companionsByCollection.set(link.collectionId, existing);
  }

  const ancestriesByCollection = new Map<string, AncestryRow[]>();
  for (const link of ancestryLinks) {
    const existing = ancestriesByCollection.get(link.collectionId) || [];
    existing.push(link.ancestry);
    ancestriesByCollection.set(link.collectionId, existing);
  }

  const backgroundsByCollection = new Map<string, BackgroundRow[]>();
  for (const link of backgroundLinks) {
    const existing = backgroundsByCollection.get(link.collectionId) || [];
    existing.push(link.background);
    backgroundsByCollection.set(link.collectionId, existing);
  }

  const subclassesByCollection = new Map<string, SubclassRow[]>();
  for (const link of subclassLinks) {
    const existing = subclassesByCollection.get(link.collectionId) || [];
    existing.push(link.subclass);
    subclassesByCollection.set(link.collectionId, existing);
  }

  const classesByCollection = new Map<string, ClassRow[]>();
  for (const link of classLinks) {
    const existing = classesByCollection.get(link.collectionId) || [];
    existing.push(link.class);
    classesByCollection.set(link.collectionId, existing);
  }

  return collectionRows.map((c) => {
    const collectionMonsters = monstersByCollection.get(c.id) || [];
    const collectionItems = itemsByCollection.get(c.id) || [];
    const collectionSchools = schoolsByCollection.get(c.id) || [];
    const collectionCompanions = companionsByCollection.get(c.id) || [];
    const collectionAncestries = ancestriesByCollection.get(c.id) || [];
    const collectionBackgrounds = backgroundsByCollection.get(c.id) || [];
    const collectionSubclasses = subclassesByCollection.get(c.id) || [];
    const collectionClasses = classesByCollection.get(c.id) || [];

    const legendaryCount = collectionMonsters.filter((m) => m.legendary).length;
    const standardCount = collectionMonsters.filter(
      (m) => !m.legendary && !m.minion
    ).length;

    return {
      id: c.id,
      name: c.name,
      likeCount: c.likeCount,
      description: c.description || undefined,
      visibility: c.visibility as "public" | "private",
      creator: toUser(user),
      monsters: collectionMonsters.map(toMonsterMini),
      items: collectionItems.map(toItemMini),
      itemCount: collectionItems.length,
      companions: collectionCompanions.map(toCompanionMini),
      ancestries: collectionAncestries.map(toAncestryMini),
      backgrounds: collectionBackgrounds.map(toBackgroundMini),
      subclasses: collectionSubclasses.map(toSubclassMini),
      classes: collectionClasses.map(toClassMini),
      customRules: customRulesByCollection.get(c.id) || [],
      randomTables: randomTablesByCollection.get(c.id) || [],
      spellSchools: collectionSchools.map((s) => ({
        ...toSpellSchoolMini(s),
        spellCount: spellCountMap.get(s.id),
      })),
      legendaryCount,
      standardCount,
      createdAt: c.createdAt ? new Date(c.createdAt) : undefined,
    };
  });
};

export const listCollectionsWithMonstersAndItemsForUser = async (
  discordId: string
): Promise<CollectionOverview[]> => {
  return listCollectionsWithMonstersForUser(discordId);
};

export const getCollectionByIdWithMonstersItems = async (
  id: string,
  discordId: string
): Promise<Collection | null> => {
  if (!isValidUUID(id)) return null;

  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, discordId))
    .limit(1);

  if (userResult.length === 0) return null;
  const user = userResult[0];

  const collectionResult = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, id), eq(collections.creatorId, user.id)))
    .limit(1);

  if (collectionResult.length === 0) return null;
  const collection = collectionResult[0];

  return loadCollectionFull(db, collection, user);
};

export const getCollectionOverviewByIdWithMonstersItems = async (
  id: string,
  discordId: string
): Promise<CollectionOverview | null> => {
  if (!isValidUUID(id)) return null;

  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, discordId))
    .limit(1);

  if (userResult.length === 0) return null;
  const user = userResult[0];

  const collectionResult = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, id), eq(collections.creatorId, user.id)))
    .limit(1);

  if (collectionResult.length === 0) return null;

  return loadCollectionOverview(db, collectionResult[0], user);
};

export const getPublicCollectionByIdWithMonstersItems = async (
  id: string
): Promise<Collection | null> => {
  if (!isValidUUID(id)) return null;

  const db = getDatabase();

  const collectionResult = await db
    .select({ collection: collections, creator: users })
    .from(collections)
    .innerJoin(users, eq(collections.creatorId, users.id))
    .where(and(eq(collections.id, id), eq(collections.visibility, "public")))
    .limit(1);

  if (collectionResult.length === 0) return null;

  return loadCollectionFull(
    db,
    collectionResult[0].collection,
    collectionResult[0].creator,
    true
  );
};

export const getUserPublicCollectionsCount = async (
  username: string
): Promise<number> => {
  const db = getDatabase();

  const userResult = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  if (userResult.length === 0) return 0;

  const result = await db
    .select({ count: count() })
    .from(collections)
    .where(
      and(
        eq(collections.creatorId, userResult[0].id),
        eq(collections.visibility, "public")
      )
    );

  return result[0]?.count || 0;
};

export interface CreateCollectionInput {
  name: string;
  description?: string;
  visibility: "public" | "private";
  displayOrder?: CollectionDisplayOrder;
  monsterIds?: string[];
  discordId: string;
}

export interface UpdateCollectionInput extends CreateCollectionInput {
  id: string;
  itemIds?: string[];
  companionIds?: string[];
  ancestryIds?: string[];
  backgroundIds?: string[];
  subclassIds?: string[];
  spellSchoolIds?: string[];
  classIds?: string[];
  customRuleIds?: string[];
  randomTableIds?: string[];
}

export const createCollection = async (
  input: CreateCollectionInput
): Promise<CollectionOverview> => {
  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, input.discordId))
    .limit(1);

  if (userResult.length === 0) {
    throw new Error("User not found");
  }
  const user = userResult[0];

  const collectionId = crypto.randomUUID();

  await db.insert(collections).values({
    id: collectionId,
    name: input.name,
    description: input.description || undefined,
    visibility: input.visibility,
    displayOrder: input.displayOrder,
    creatorId: user.id,
  });

  // Add monsters if provided
  if (input.monsterIds && input.monsterIds.length > 0) {
    await db.insert(monstersCollections).values(
      input.monsterIds.map((monsterId) => ({
        collectionId,
        monsterId,
      }))
    );
  }

  const collectionResult = await db
    .select()
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);

  return loadCollectionOverview(db, collectionResult[0], user);
};

export const updateCollection = async (
  input: UpdateCollectionInput
): Promise<CollectionOverview> => {
  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, input.discordId))
    .limit(1);

  if (userResult.length === 0) {
    throw new Error("User not found");
  }
  const user = userResult[0];

  // Verify ownership
  const existingCollection = await db
    .select()
    .from(collections)
    .where(
      and(eq(collections.id, input.id), eq(collections.creatorId, user.id))
    )
    .limit(1);

  if (existingCollection.length === 0) {
    throw new Error("Collection not found");
  }

  // Update collection
  await db
    .update(collections)
    .set({
      name: input.name,
      description: input.description || undefined,
      visibility: input.visibility,
      displayOrder: input.displayOrder,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(collections.id, input.id));

  // Sync monsters (filtered to accessible: public or owned by user)
  if (input.monsterIds) {
    await db
      .delete(monstersCollections)
      .where(eq(monstersCollections.collectionId, input.id));

    if (input.monsterIds.length > 0) {
      const accessible = await db
        .select({ id: monsters.id })
        .from(monsters)
        .where(
          and(
            inArray(monsters.id, input.monsterIds),
            or(
              eq(monsters.visibility, "public"),
              eq(monsters.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db
          .insert(monstersCollections)
          .values(
            accessible.map((m) => ({ collectionId: input.id, monsterId: m.id }))
          );
      }
    }
  }

  // Sync items
  if (input.itemIds) {
    await db
      .delete(itemsCollections)
      .where(eq(itemsCollections.collectionId, input.id));

    if (input.itemIds.length > 0) {
      const accessible = await db
        .select({ id: items.id })
        .from(items)
        .where(
          and(
            inArray(items.id, input.itemIds),
            or(eq(items.visibility, "public"), eq(items.creatorId, user.id))
          )
        );
      if (accessible.length > 0) {
        await db
          .insert(itemsCollections)
          .values(
            accessible.map((i) => ({ collectionId: input.id, itemId: i.id }))
          );
      }
    }
  }

  // Sync spell schools
  if (input.spellSchoolIds) {
    await db
      .delete(spellSchoolsCollections)
      .where(eq(spellSchoolsCollections.collectionId, input.id));

    if (input.spellSchoolIds.length > 0) {
      const accessible = await db
        .select({ id: spellSchools.id })
        .from(spellSchools)
        .where(
          and(
            inArray(spellSchools.id, input.spellSchoolIds),
            or(
              eq(spellSchools.visibility, "public"),
              eq(spellSchools.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(spellSchoolsCollections).values(
          accessible.map((s) => ({
            collectionId: input.id,
            spellSchoolId: s.id,
          }))
        );
      }
    }
  }

  // Sync companions
  if (input.companionIds) {
    await db
      .delete(companionsCollections)
      .where(eq(companionsCollections.collectionId, input.id));

    if (input.companionIds.length > 0) {
      const accessible = await db
        .select({ id: companions.id })
        .from(companions)
        .where(
          and(
            inArray(companions.id, input.companionIds),
            or(
              eq(companions.visibility, "public"),
              eq(companions.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(companionsCollections).values(
          accessible.map((c) => ({
            collectionId: input.id,
            companionId: c.id,
          }))
        );
      }
    }
  }

  // Sync ancestries
  if (input.ancestryIds) {
    await db
      .delete(ancestriesCollections)
      .where(eq(ancestriesCollections.collectionId, input.id));

    if (input.ancestryIds.length > 0) {
      const accessible = await db
        .select({ id: ancestries.id })
        .from(ancestries)
        .where(
          and(
            inArray(ancestries.id, input.ancestryIds),
            or(
              eq(ancestries.visibility, "public"),
              eq(ancestries.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(ancestriesCollections).values(
          accessible.map((a) => ({
            collectionId: input.id,
            ancestryId: a.id,
          }))
        );
      }
    }
  }

  // Sync backgrounds
  if (input.backgroundIds) {
    await db
      .delete(backgroundsCollections)
      .where(eq(backgroundsCollections.collectionId, input.id));

    if (input.backgroundIds.length > 0) {
      const accessible = await db
        .select({ id: backgrounds.id })
        .from(backgrounds)
        .where(
          and(
            inArray(backgrounds.id, input.backgroundIds),
            or(
              eq(backgrounds.visibility, "public"),
              eq(backgrounds.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(backgroundsCollections).values(
          accessible.map((b) => ({
            collectionId: input.id,
            backgroundId: b.id,
          }))
        );
      }
    }
  }

  // Sync subclasses
  if (input.subclassIds) {
    await db
      .delete(subclassesCollections)
      .where(eq(subclassesCollections.collectionId, input.id));

    if (input.subclassIds.length > 0) {
      const accessible = await db
        .select({ id: subclasses.id })
        .from(subclasses)
        .where(
          and(
            inArray(subclasses.id, input.subclassIds),
            or(
              eq(subclasses.visibility, "public"),
              eq(subclasses.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(subclassesCollections).values(
          accessible.map((s) => ({
            collectionId: input.id,
            subclassId: s.id,
          }))
        );
      }
    }
  }

  // Sync classes
  if (input.classIds) {
    await db
      .delete(classesCollections)
      .where(eq(classesCollections.collectionId, input.id));

    if (input.classIds.length > 0) {
      const accessible = await db
        .select({ id: classes.id })
        .from(classes)
        .where(
          and(
            inArray(classes.id, input.classIds),
            or(eq(classes.visibility, "public"), eq(classes.creatorId, user.id))
          )
        );
      if (accessible.length > 0) {
        await db.insert(classesCollections).values(
          accessible.map((c) => ({
            collectionId: input.id,
            classId: c.id,
          }))
        );
      }
    }
  }

  // Sync custom rules
  if (input.customRuleIds) {
    await db
      .delete(customRulesCollections)
      .where(eq(customRulesCollections.collectionId, input.id));

    if (input.customRuleIds.length > 0) {
      const accessible = await db
        .select({ id: customRules.id })
        .from(customRules)
        .where(
          and(
            inArray(customRules.id, input.customRuleIds),
            or(
              eq(customRules.visibility, "public"),
              eq(customRules.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(customRulesCollections).values(
          accessible.map((r) => ({
            collectionId: input.id,
            customRuleId: r.id,
          }))
        );
      }
    }
  }

  // Sync reference tables
  if (input.randomTableIds) {
    await db
      .delete(randomTablesCollections)
      .where(eq(randomTablesCollections.collectionId, input.id));

    if (input.randomTableIds.length > 0) {
      const accessible = await db
        .select({ id: randomTables.id })
        .from(randomTables)
        .where(
          and(
            inArray(randomTables.id, input.randomTableIds),
            or(
              eq(randomTables.visibility, "public"),
              eq(randomTables.creatorId, user.id)
            )
          )
        );
      if (accessible.length > 0) {
        await db.insert(randomTablesCollections).values(
          accessible.map((t) => ({
            collectionId: input.id,
            randomTableId: t.id,
          }))
        );
      }
    }
  }

  const collectionResult = await db
    .select()
    .from(collections)
    .where(eq(collections.id, input.id))
    .limit(1);

  return loadCollectionOverview(db, collectionResult[0], user);
};

export const deleteCollection = async (input: {
  id: string;
  discordId: string;
}): Promise<boolean> => {
  if (!isValidUUID(input.id)) return false;

  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, input.discordId))
    .limit(1);

  if (userResult.length === 0) return false;

  const result = await db
    .delete(collections)
    .where(
      and(
        eq(collections.id, input.id),
        eq(collections.creatorId, userResult[0].id)
      )
    );

  return result.rowsAffected > 0;
};

export const deleteMonsterFromCollection = async (
  collectionId: string,
  monsterId: string,
  discordId: string
): Promise<boolean> => {
  if (!isValidUUID(collectionId) || !isValidUUID(monsterId)) return false;

  const db = getDatabase();

  // Verify ownership
  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.discordId, discordId))
    .limit(1);

  if (userResult.length === 0) return false;

  const collectionCheck = await db
    .select({ id: collections.id })
    .from(collections)
    .where(
      and(
        eq(collections.id, collectionId),
        eq(collections.creatorId, userResult[0].id)
      )
    )
    .limit(1);

  if (collectionCheck.length === 0) return false;

  const result = await db
    .delete(monstersCollections)
    .where(
      and(
        eq(monstersCollections.collectionId, collectionId),
        eq(monstersCollections.monsterId, monsterId)
      )
    );

  return result.rowsAffected > 0;
};

export const getCollection = async (
  id: string,
  discordId?: string
): Promise<Collection | null> => {
  if (!isValidUUID(id)) return null;

  const db = getDatabase();

  // If discordId provided, include private collections for that user
  if (discordId) {
    const userResult = await db
      .select()
      .from(users)
      .where(eq(users.discordId, discordId))
      .limit(1);

    if (userResult.length > 0) {
      // Try to get as owner first
      const ownedCollection = await db
        .select({ collection: collections, creator: users })
        .from(collections)
        .innerJoin(users, eq(collections.creatorId, users.id))
        .where(
          and(
            eq(collections.id, id),
            eq(collections.creatorId, userResult[0].id)
          )
        )
        .limit(1);

      if (ownedCollection.length > 0) {
        return loadCollectionFull(
          db,
          ownedCollection[0].collection,
          ownedCollection[0].creator
        );
      }
    }
  }

  // Fall back to public collection
  return getPublicCollectionByIdWithMonstersItems(id);
};

export const addMonsterToCollection = async (input: {
  monsterId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  // Check if already exists
  const existing = await db
    .select()
    .from(monstersCollections)
    .where(
      and(
        eq(monstersCollections.collectionId, input.collectionId),
        eq(monstersCollections.monsterId, input.monsterId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(monstersCollections).values({
      collectionId: input.collectionId,
      monsterId: input.monsterId,
    });
  }
};

export const addItemToCollection = async (input: {
  itemId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(itemsCollections)
    .where(
      and(
        eq(itemsCollections.collectionId, input.collectionId),
        eq(itemsCollections.itemId, input.itemId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(itemsCollections).values({
      collectionId: input.collectionId,
      itemId: input.itemId,
    });
  }
};

export const addSpellSchoolToCollection = async (input: {
  spellSchoolId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(spellSchoolsCollections)
    .where(
      and(
        eq(spellSchoolsCollections.collectionId, input.collectionId),
        eq(spellSchoolsCollections.spellSchoolId, input.spellSchoolId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(spellSchoolsCollections).values({
      collectionId: input.collectionId,
      spellSchoolId: input.spellSchoolId,
    });
  }
};

export const addCompanionToCollection = async (input: {
  companionId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(companionsCollections)
    .where(
      and(
        eq(companionsCollections.collectionId, input.collectionId),
        eq(companionsCollections.companionId, input.companionId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(companionsCollections).values({
      collectionId: input.collectionId,
      companionId: input.companionId,
    });
  }
};

export const addAncestryToCollection = async (input: {
  ancestryId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(ancestriesCollections)
    .where(
      and(
        eq(ancestriesCollections.collectionId, input.collectionId),
        eq(ancestriesCollections.ancestryId, input.ancestryId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(ancestriesCollections).values({
      collectionId: input.collectionId,
      ancestryId: input.ancestryId,
    });
  }
};

export const addBackgroundToCollection = async (input: {
  backgroundId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(backgroundsCollections)
    .where(
      and(
        eq(backgroundsCollections.collectionId, input.collectionId),
        eq(backgroundsCollections.backgroundId, input.backgroundId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(backgroundsCollections).values({
      collectionId: input.collectionId,
      backgroundId: input.backgroundId,
    });
  }
};

export const addCustomRuleToCollection = async (input: {
  customRuleId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(customRulesCollections)
    .where(
      and(
        eq(customRulesCollections.collectionId, input.collectionId),
        eq(customRulesCollections.customRuleId, input.customRuleId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(customRulesCollections).values({
      collectionId: input.collectionId,
      customRuleId: input.customRuleId,
    });
  }
};

export const addRandomTableToCollection = async (input: {
  randomTableId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(randomTablesCollections)
    .where(
      and(
        eq(randomTablesCollections.collectionId, input.collectionId),
        eq(randomTablesCollections.randomTableId, input.randomTableId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(randomTablesCollections).values({
      collectionId: input.collectionId,
      randomTableId: input.randomTableId,
    });
  }
};

export const addSubclassToCollection = async (input: {
  subclassId: string;
  collectionId: string;
}): Promise<void> => {
  const db = getDatabase();

  const existing = await db
    .select()
    .from(subclassesCollections)
    .where(
      and(
        eq(subclassesCollections.collectionId, input.collectionId),
        eq(subclassesCollections.subclassId, input.subclassId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    await db.insert(subclassesCollections).values({
      collectionId: input.collectionId,
      subclassId: input.subclassId,
    });
  }
};

export const listPublicCollectionsForUser = async (
  creatorId: string
): Promise<CollectionOverview[]> => {
  const db = getDatabase();

  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.id, creatorId))
    .limit(1);

  if (userResult.length === 0) return [];
  const user = userResult[0];

  const collectionRows = await db
    .select()
    .from(collections)
    .where(
      and(
        eq(collections.creatorId, creatorId),
        eq(collections.visibility, "public"),
        notMonsteryMonday()
      )
    )
    .orderBy(asc(collections.name));

  if (collectionRows.length === 0) return [];

  const results: CollectionOverview[] = [];
  for (const c of collectionRows) {
    const overview = await loadCollectionOverview(db, c, user, true);
    results.push(overview);
  }

  return results;
};

export const findSpellSchoolCollections = async (
  schoolId: string
): Promise<CollectionOverview[]> => {
  if (!isValidUUID(schoolId)) return [];

  const db = getDatabase();

  const collectionLinks = await db
    .select({ collectionId: spellSchoolsCollections.collectionId })
    .from(spellSchoolsCollections)
    .where(eq(spellSchoolsCollections.spellSchoolId, schoolId));

  if (collectionLinks.length === 0) return [];

  const collectionIds = collectionLinks.map((l) => l.collectionId);

  const collectionRows = await db
    .select({ collection: collections, creator: users })
    .from(collections)
    .innerJoin(users, eq(collections.creatorId, users.id))
    .where(
      and(
        inArray(collections.id, collectionIds),
        eq(collections.visibility, "public")
      )
    )
    .orderBy(asc(collections.name));

  const results: CollectionOverview[] = [];
  for (const row of collectionRows) {
    const overview = await loadCollectionOverview(
      db,
      row.collection,
      row.creator
    );
    results.push(overview);
  }

  return results;
};

// Helper function for overview (MonsterMini)
async function loadCollectionOverview(
  db: ReturnType<typeof getDatabase>,
  collection: CollectionRow,
  creator: UserRow,
  publicOnly = false
): Promise<CollectionOverview> {
  const [
    monsterLinks,
    itemLinks,
    schoolLinks,
    companionLinks,
    ancestryLinks,
    backgroundLinks,
    subclassLinks,
    classLinks,
  ] = await Promise.all([
    db
      .select({ monster: monsters })
      .from(monstersCollections)
      .innerJoin(monsters, eq(monstersCollections.monsterId, monsters.id))
      .where(
        publicOnly
          ? and(
              eq(monstersCollections.collectionId, collection.id),
              eq(monsters.visibility, "public")
            )
          : eq(monstersCollections.collectionId, collection.id)
      ),
    db
      .select({ item: items })
      .from(itemsCollections)
      .innerJoin(items, eq(itemsCollections.itemId, items.id))
      .where(
        publicOnly
          ? and(
              eq(itemsCollections.collectionId, collection.id),
              eq(items.visibility, "public")
            )
          : eq(itemsCollections.collectionId, collection.id)
      ),
    db
      .select({ school: spellSchools })
      .from(spellSchoolsCollections)
      .innerJoin(
        spellSchools,
        eq(spellSchoolsCollections.spellSchoolId, spellSchools.id)
      )
      .where(
        publicOnly
          ? and(
              eq(spellSchoolsCollections.collectionId, collection.id),
              eq(spellSchools.visibility, "public")
            )
          : eq(spellSchoolsCollections.collectionId, collection.id)
      ),
    db
      .select({ companion: companions })
      .from(companionsCollections)
      .innerJoin(
        companions,
        eq(companionsCollections.companionId, companions.id)
      )
      .where(
        publicOnly
          ? and(
              eq(companionsCollections.collectionId, collection.id),
              eq(companions.visibility, "public")
            )
          : eq(companionsCollections.collectionId, collection.id)
      ),
    db
      .select({ ancestry: ancestries })
      .from(ancestriesCollections)
      .innerJoin(
        ancestries,
        eq(ancestriesCollections.ancestryId, ancestries.id)
      )
      .where(
        and(
          eq(ancestriesCollections.collectionId, collection.id),
          publicOnly
            ? eq(ancestries.visibility, "public")
            : or(
                eq(ancestries.visibility, "public"),
                eq(ancestries.creatorId, creator.id)
              )
        )
      ),
    db
      .select({ background: backgrounds })
      .from(backgroundsCollections)
      .innerJoin(
        backgrounds,
        eq(backgroundsCollections.backgroundId, backgrounds.id)
      )
      .where(
        publicOnly
          ? and(
              eq(backgroundsCollections.collectionId, collection.id),
              eq(backgrounds.visibility, "public")
            )
          : eq(backgroundsCollections.collectionId, collection.id)
      ),
    db
      .select({ subclass: subclasses })
      .from(subclassesCollections)
      .innerJoin(
        subclasses,
        eq(subclassesCollections.subclassId, subclasses.id)
      )
      .where(
        publicOnly
          ? and(
              eq(subclassesCollections.collectionId, collection.id),
              eq(subclasses.visibility, "public")
            )
          : eq(subclassesCollections.collectionId, collection.id)
      ),
    db
      .select({ class: classes })
      .from(classesCollections)
      .innerJoin(classes, eq(classesCollections.classId, classes.id))
      .where(
        publicOnly
          ? and(
              eq(classesCollections.collectionId, collection.id),
              eq(classes.visibility, "public")
            )
          : eq(classesCollections.collectionId, collection.id)
      ),
  ]);

  const collectionMonsters = monsterLinks.map((l) => l.monster);
  const collectionItems = itemLinks.map((l) => l.item);
  const collectionSchools = schoolLinks.map((l) => l.school);
  const collectionCustomRules = (
    await listCustomRuleMinisByCollection(
      [collection.id],
      publicOnly ? null : creator.id
    )
  ).get(collection.id);
  const collectionRandomTables = (
    await listRandomTableMinisByCollection(
      [collection.id],
      publicOnly ? null : creator.id
    )
  ).get(collection.id);

  const overviewSchoolIds = collectionSchools.map((s) => s.id);
  const overviewSpellCountMap = new Map<string, number>();
  if (overviewSchoolIds.length > 0) {
    const spellCounts = await db
      .select({ schoolId: spells.schoolId, count: count() })
      .from(spells)
      .where(inArray(spells.schoolId, overviewSchoolIds))
      .groupBy(spells.schoolId);
    for (const row of spellCounts) {
      overviewSpellCountMap.set(row.schoolId, row.count);
    }
  }

  const legendaryCount = collectionMonsters.filter(
    (m) => !m.hazard && m.legendary
  ).length;
  const standardCount = collectionMonsters.filter(
    (m) => !m.hazard && !m.legendary && !m.minion
  ).length;

  return {
    id: collection.id,
    name: collection.name,
    likeCount: collection.likeCount,
    description: collection.description || undefined,
    visibility: collection.visibility as "public" | "private",
    displayOrder: collection.displayOrder,
    creator: toUser(creator),
    monsters: collectionMonsters.map(toMonsterMini),
    items: collectionItems.map(toItemMini),
    itemCount: collectionItems.length,
    companions: companionLinks.map((l) => toCompanionMini(l.companion)),
    ancestries: ancestryLinks.map((l) => toAncestryMini(l.ancestry)),
    backgrounds: backgroundLinks.map((l) => toBackgroundMini(l.background)),
    subclasses: subclassLinks.map((l) => toSubclassMini(l.subclass)),
    classes: classLinks.map((l) => toClassMini(l.class)),
    customRules: collectionCustomRules ?? [],
    randomTables: collectionRandomTables ?? [],
    spellSchools: collectionSchools.map((s) => ({
      ...toSpellSchoolMini(s),
      spellCount: overviewSpellCountMap.get(s.id),
    })),
    legendaryCount,
    standardCount,
    createdAt: collection.createdAt
      ? new Date(collection.createdAt)
      : undefined,
  };
}

// Helper function for full collection (full Monster data)
async function loadCollectionFull(
  db: ReturnType<typeof getDatabase>,
  collection: CollectionRow,
  creator: UserRow,
  publicOnly = false
): Promise<Collection> {
  const [
    monsterLinks,
    itemLinks,
    schoolLinks,
    companionLinks,
    ancestryLinks,
    backgroundLinks,
    subclassLinks,
    classLinks,
    customRuleLinks,
    randomTableLinks,
  ] = await Promise.all([
    db
      .select({ monsterId: monstersCollections.monsterId })
      .from(monstersCollections)
      .where(eq(monstersCollections.collectionId, collection.id)),
    db
      .select({ itemId: itemsCollections.itemId })
      .from(itemsCollections)
      .where(eq(itemsCollections.collectionId, collection.id)),
    db
      .select({ schoolId: spellSchoolsCollections.spellSchoolId })
      .from(spellSchoolsCollections)
      .where(eq(spellSchoolsCollections.collectionId, collection.id)),
    db
      .select({ companionId: companionsCollections.companionId })
      .from(companionsCollections)
      .where(eq(companionsCollections.collectionId, collection.id)),
    db
      .select({ ancestryId: ancestriesCollections.ancestryId })
      .from(ancestriesCollections)
      .where(eq(ancestriesCollections.collectionId, collection.id)),
    db
      .select({ backgroundId: backgroundsCollections.backgroundId })
      .from(backgroundsCollections)
      .innerJoin(
        backgrounds,
        eq(backgroundsCollections.backgroundId, backgrounds.id)
      )
      .where(
        and(
          eq(backgroundsCollections.collectionId, collection.id),
          // Background has no visibility field, so filter on the row here.
          publicOnly
            ? eq(backgrounds.visibility, "public")
            : or(
                eq(backgrounds.visibility, "public"),
                eq(backgrounds.creatorId, creator.id)
              )
        )
      ),
    db
      .select({ subclassId: subclassesCollections.subclassId })
      .from(subclassesCollections)
      .where(eq(subclassesCollections.collectionId, collection.id)),
    db
      .select({ classId: classesCollections.classId })
      .from(classesCollections)
      .where(eq(classesCollections.collectionId, collection.id)),
    db
      .select({ customRuleId: customRulesCollections.customRuleId })
      .from(customRulesCollections)
      .where(eq(customRulesCollections.collectionId, collection.id)),
    db
      .select({ randomTableId: randomTablesCollections.randomTableId })
      .from(randomTablesCollections)
      .where(eq(randomTablesCollections.collectionId, collection.id)),
  ]);

  // Entities can turn private after being linked. Public viewers only see
  // public ones; the collection's owner also sees their own private ones.
  const visible = <E extends { visibility: string; creator: { id: string } }>(
    entities: E[]
  ) =>
    entities.filter(
      (e) =>
        e.visibility === "public" ||
        (!publicOnly && e.creator.id === creator.id)
    );

  const [
    collectionMonsters,
    collectionItems,
    collectionSchools,
    collectionCompanions,
    collectionAncestries,
    collectionBackgrounds,
    collectionSubclasses,
    collectionClasses,
    collectionCustomRules,
    collectionRandomTables,
  ] = await Promise.all([
    findBestiaryEntriesByIds(monsterLinks.map((l) => l.monsterId)).then(
      visible
    ),
    findItemsByIds(itemLinks.map((l) => l.itemId)).then(visible),
    findSpellSchoolsByIds(schoolLinks.map((l) => l.schoolId)).then(visible),
    findCompanionsByIds(companionLinks.map((l) => l.companionId)).then(visible),
    findAncestriesByIds(ancestryLinks.map((l) => l.ancestryId)).then(visible),
    findBackgroundsByIds(backgroundLinks.map((l) => l.backgroundId)),
    findSubclassesByIds(subclassLinks.map((l) => l.subclassId)).then(visible),
    findClassesByIds(classLinks.map((l) => l.classId)).then(visible),
    findCustomRulesByIds(customRuleLinks.map((l) => l.customRuleId)).then(
      visible
    ),
    findRandomTablesByIds(randomTableLinks.map((l) => l.randomTableId)).then(
      visible
    ),
  ]);

  const legendaryCount = collectionMonsters.filter(
    (m) => !m.hazard && m.legendary
  ).length;
  const standardCount = collectionMonsters.filter(
    (m) => !m.hazard && !m.legendary && !m.minion
  ).length;

  return {
    id: collection.id,
    name: collection.name,
    likeCount: collection.likeCount,
    description: collection.description || undefined,
    visibility: collection.visibility as "public" | "private",
    displayOrder: collection.displayOrder,
    creator: toUser(creator),
    monsters: collectionMonsters,
    items: collectionItems,
    itemCount: collectionItems.length,
    companions: collectionCompanions,
    ancestries: collectionAncestries,
    backgrounds: collectionBackgrounds,
    subclasses: collectionSubclasses,
    classes: collectionClasses,
    customRules: collectionCustomRules,
    randomTables: collectionRandomTables,
    spellSchools: collectionSchools,
    legendaryCount,
    standardCount,
    createdAt: collection.createdAt
      ? new Date(collection.createdAt)
      : undefined,
  };
}
