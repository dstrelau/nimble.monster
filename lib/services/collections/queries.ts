import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  like,
  lt,
  max,
  ne,
  notInArray,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import {
  type SQLiteColumn,
  type SQLiteTable,
  unionAll,
} from "drizzle-orm/sqlite-core";
import { findClassesByIds } from "@/lib/db/class";
import {
  findCustomRulesByIds,
  listCustomRuleMinisByCollection,
} from "@/lib/db/custom-rule";
import { getDatabase } from "@/lib/db/drizzle";
import {
  findRandomTablesByIds,
  listRandomTableMinisByCollection,
} from "@/lib/db/random-table";
import {
  type AncestryRow,
  type AwardRow,
  ancestries,
  ancestriesCollections,
  awards,
  type BackgroundRow,
  backgrounds,
  backgroundsCollections,
  type ClassRow,
  type CompanionRow,
  type ConditionRow,
  classes,
  classesCollections,
  collections,
  companions,
  companionsCollections,
  conditions,
  customRules,
  customRulesCollections,
  type FamilyRow,
  families,
  type ItemRow,
  items,
  itemsAwards,
  itemsCollections,
  type MonsterRow,
  monsters,
  monstersAwards,
  monstersCollections,
  monstersConditions,
  monstersFamilies,
  randomTables,
  randomTablesCollections,
  type SourceRow,
  type SpellSchoolRow,
  type SubclassRow,
  sources,
  spellSchools,
  spellSchoolsCollections,
  spells,
  subclasses,
  subclassesCollections,
  type UserRow,
  users,
} from "@/lib/db/schema";
import { findSpellSchoolsByIds } from "@/lib/db/school";
import { findSubclassesByIds } from "@/lib/db/subclass";
import { findAncestriesByIds } from "@/lib/services/ancestries/repository";
import type { AncestryMini } from "@/lib/services/ancestries/types";
import { findBackgroundsByIds } from "@/lib/services/backgrounds/repository";
import type { BackgroundMini } from "@/lib/services/backgrounds/types";
import { findCompanionsByIds } from "@/lib/services/companions/repository";
import { toBestiaryEntryMini } from "@/lib/services/monsters/converters";
import { parseMembers } from "@/lib/services/monsters/members";
import type {
  Ability,
  Action,
  ClassMini,
  ClassVisibility,
  Collection,
  CollectionOverview,
  CompanionMini,
  FamilyOverview,
  Source,
  SpellSchoolMini,
  SubclassMini,
  User,
} from "@/lib/types";
import type { CursorData } from "@/lib/utils/cursor";
import { decodeCursor, encodeCursor } from "@/lib/utils/cursor";
import { isValidUUID } from "@/lib/utils/validation";
import { type ItemRemixSource, loadItemRemixSources } from "../items/loader";
import type { Item, ItemMini, ItemRarity } from "../items/types";
import type {
  BestiaryEntry,
  BestiaryEntryMini,
  MonsterRole,
} from "../monsters/types";

export type CollectionSortBy = "name" | "createdAt" | "likes";
export type CollectionSortDirection = "asc" | "desc";

export interface SearchCollectionsParams {
  searchTerm?: string;
  featuredCollection?: string;
  excludeLatest?: boolean;
  /** Leaves out every collection in this featured group. */
  excludeFeaturedCollection?: string;
  /** Limits results to these collections. */
  ids?: string[];
  sortBy: CollectionSortBy;
  sortDirection: CollectionSortDirection;
  limit: number;
  offset?: number;
}

export interface ListCollectionsParams {
  cursor?: string;
  limit?: number;
  sort?: "name" | "-name" | "createdAt" | "-createdAt";
}

// Helper converters
const toUserFromRow = (u: UserRow): User => ({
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

const toSourceFromRow = (s: SourceRow | null): Source | undefined => {
  if (!s) return undefined;
  return {
    id: s.id,
    name: s.name,
    license: s.license,
    link: s.link,
    abbreviation: s.abbreviation,
    createdAt: s.createdAt ? new Date(s.createdAt) : new Date(),
    updatedAt: s.updatedAt ? new Date(s.updatedAt) : new Date(),
  };
};

const toAwardFromRow = (a: AwardRow) => ({
  id: a.id,
  slug: a.slug,
  name: a.name,
  abbreviation: a.abbreviation,
  description: a.description,
  url: a.url,
  color: a.color,
  icon: a.icon,
  createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
  updatedAt: a.updatedAt ? new Date(a.updatedAt) : new Date(),
});

const toAbilitiesFromRow = (abilities: unknown): Ability[] => {
  return ((abilities as Omit<Ability, "id">[]) || []).map((ability) => ({
    name: ability.name,
    description: ability.description,
    id: crypto.randomUUID(),
  }));
};

const toActionsFromRow = (actions: unknown): Action[] => {
  return ((actions as Omit<Action, "id">[]) || []).map((action) => ({
    ...action,
    id: crypto.randomUUID(),
  }));
};

const toMonsterMiniFromRow = (m: MonsterRow): BestiaryEntryMini =>
  toBestiaryEntryMini(m);

const toItemMiniFromRow = (item: ItemRow): ItemMini => ({
  id: item.id,
  name: item.name,
  kind: item.kind || undefined,
  rarity: (item.rarity ?? "unspecified") as ItemRarity,
  visibility: (item.visibility ?? "public") as "public" | "private",
  imageIcon: item.imageIcon || undefined,
  imageBgIcon: item.imageBgIcon || undefined,
  imageColor: item.imageColor || undefined,
  imageBgColor: item.imageBgColor || undefined,
  imageBackdrop: item.imageBackdrop || undefined,
  createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
  updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
});

const toCompanionMiniFromRow = (c: CompanionRow): CompanionMini => ({
  id: c.id,
  name: c.name,
  hp_per_level: c.hpPerLevel,
  wounds: c.wounds,
  visibility: (c.visibility ?? "public") as "public" | "private",
});

const toAncestryMiniFromRow = (a: AncestryRow): AncestryMini => {
  const sizes =
    typeof a.size === "string" && a.size
      ? a.size.includes(",")
        ? a.size.split(",")
        : [a.size]
      : [];
  return {
    id: a.id,
    name: a.name,
    visibility: a.visibility === "private" ? "private" : "public",
    size: sizes as AncestryMini["size"],
    rarity: (a.rarity ?? "common") as AncestryMini["rarity"],
    createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
    updatedAt: a.updatedAt ? new Date(a.updatedAt) : new Date(),
  };
};

const toBackgroundMiniFromRow = (b: BackgroundRow): BackgroundMini => ({
  id: b.id,
  name: b.name,
  requirement: b.requirement ?? undefined,
  createdAt: b.createdAt ? new Date(b.createdAt) : new Date(),
  updatedAt: b.updatedAt ? new Date(b.updatedAt) : new Date(),
});

const toSubclassMiniFromRow = (s: SubclassRow): SubclassMini => ({
  id: s.id,
  name: s.name,
  className: s.className as SubclassMini["className"],
  namePreface: s.namePreface ?? undefined,
  tagline: s.tagline ?? undefined,
  visibility: (s.visibility ?? "public") as SubclassMini["visibility"],
  createdAt: s.createdAt ? new Date(s.createdAt) : new Date(),
  likeCount: s.likeCount,
});

const toClassMiniFromRow = (c: ClassRow): ClassMini => ({
  id: c.id,
  name: c.name,
  subclassNamePreface: c.subclassNamePreface,
  visibility: (c.visibility ?? "public") as ClassVisibility,
  createdAt: c.createdAt ? new Date(c.createdAt) : new Date(),
  likeCount: c.likeCount,
});

const toSpellSchoolMiniFromRow = (
  s: SpellSchoolRow,
  spellCount?: number
): SpellSchoolMini => ({
  id: s.id,
  name: s.name,
  visibility: (s.visibility ?? "public") as "public" | "private",
  spellCount,
  imageIcon: s.imageIcon ?? undefined,
  imageColor: s.imageColor ?? undefined,
  createdAt: s.createdAt ? new Date(s.createdAt) : new Date(),
  likeCount: s.likeCount,
});

async function loadCollectionEntityMinis(
  db: ReturnType<typeof getDatabase>,
  collectionIds: string[]
) {
  const [
    companionJoins,
    ancestryJoins,
    backgroundJoins,
    subclassJoins,
    schoolJoins,
    classJoins,
  ] = await Promise.all([
    db
      .select({
        collectionId: companionsCollections.collectionId,
        companion: companions,
      })
      .from(companionsCollections)
      .innerJoin(
        companions,
        eq(companionsCollections.companionId, companions.id)
      )
      .where(
        and(
          inArray(companionsCollections.collectionId, collectionIds),
          eq(companions.visibility, "public")
        )
      ),
    db
      .select({
        collectionId: ancestriesCollections.collectionId,
        ancestry: ancestries,
      })
      .from(ancestriesCollections)
      .innerJoin(
        ancestries,
        eq(ancestriesCollections.ancestryId, ancestries.id)
      )
      .where(
        and(
          inArray(ancestriesCollections.collectionId, collectionIds),
          eq(ancestries.visibility, "public")
        )
      ),
    db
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
          eq(backgrounds.visibility, "public")
        )
      ),
    db
      .select({
        collectionId: subclassesCollections.collectionId,
        subclass: subclasses,
      })
      .from(subclassesCollections)
      .innerJoin(
        subclasses,
        eq(subclassesCollections.subclassId, subclasses.id)
      )
      .where(
        and(
          inArray(subclassesCollections.collectionId, collectionIds),
          eq(subclasses.visibility, "public")
        )
      ),
    db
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
          eq(spellSchools.visibility, "public")
        )
      ),
    db
      .select({
        collectionId: classesCollections.collectionId,
        class: classes,
      })
      .from(classesCollections)
      .innerJoin(classes, eq(classesCollections.classId, classes.id))
      .where(
        and(
          inArray(classesCollections.collectionId, collectionIds),
          eq(classes.visibility, "public")
        )
      ),
  ]);

  const customRulesByCollection = await listCustomRuleMinisByCollection(
    collectionIds,
    null
  );
  const randomTablesByCollection = await listRandomTableMinisByCollection(
    collectionIds,
    null
  );

  // Spell counts
  const schoolIds = [...new Set(schoolJoins.map((l) => l.school.id))];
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

  // Group by collection
  const companionsByCollection = new Map<string, CompanionMini[]>();
  for (const row of companionJoins) {
    const existing = companionsByCollection.get(row.collectionId) || [];
    existing.push(toCompanionMiniFromRow(row.companion));
    companionsByCollection.set(row.collectionId, existing);
  }
  const ancestriesByCollection = new Map<string, AncestryMini[]>();
  for (const row of ancestryJoins) {
    const existing = ancestriesByCollection.get(row.collectionId) || [];
    existing.push(toAncestryMiniFromRow(row.ancestry));
    ancestriesByCollection.set(row.collectionId, existing);
  }
  const backgroundsByCollection = new Map<string, BackgroundMini[]>();
  for (const row of backgroundJoins) {
    const existing = backgroundsByCollection.get(row.collectionId) || [];
    existing.push(toBackgroundMiniFromRow(row.background));
    backgroundsByCollection.set(row.collectionId, existing);
  }
  const subclassesByCollection = new Map<string, SubclassMini[]>();
  for (const row of subclassJoins) {
    const existing = subclassesByCollection.get(row.collectionId) || [];
    existing.push(toSubclassMiniFromRow(row.subclass));
    subclassesByCollection.set(row.collectionId, existing);
  }
  const schoolsByCollection = new Map<string, SpellSchoolMini[]>();
  for (const row of schoolJoins) {
    const existing = schoolsByCollection.get(row.collectionId) || [];
    existing.push(
      toSpellSchoolMiniFromRow(row.school, spellCountMap.get(row.school.id))
    );
    schoolsByCollection.set(row.collectionId, existing);
  }
  const classesByCollection = new Map<string, ClassMini[]>();
  for (const row of classJoins) {
    const existing = classesByCollection.get(row.collectionId) || [];
    existing.push(toClassMiniFromRow(row.class));
    classesByCollection.set(row.collectionId, existing);
  }

  return {
    companionsByCollection,
    ancestriesByCollection,
    backgroundsByCollection,
    subclassesByCollection,
    schoolsByCollection,
    classesByCollection,
    customRulesByCollection,
    randomTablesByCollection,
  };
}

// Creators of each collection's public entities, most entities first.
async function loadCollectionContributors(
  db: ReturnType<typeof getDatabase>,
  collectionIds: string[]
): Promise<Map<string, User[]>> {
  const contributions = (
    link: SQLiteTable,
    linkCollectionId: SQLiteColumn,
    linkEntityId: SQLiteColumn,
    entity: SQLiteTable,
    entityId: SQLiteColumn,
    creatorId: SQLiteColumn,
    visibility: SQLiteColumn
  ) =>
    db
      .select({
        collectionId: sql<string>`${linkCollectionId}`,
        creatorId: sql<string>`${creatorId}`,
      })
      .from(link)
      .innerJoin(entity, eq(entityId, linkEntityId))
      .where(
        and(inArray(linkCollectionId, collectionIds), eq(visibility, "public"))
      );
  const rows = await unionAll(
    contributions(
      monstersCollections,
      monstersCollections.collectionId,
      monstersCollections.monsterId,
      monsters,
      monsters.id,
      monsters.creatorId,
      monsters.visibility
    ),
    contributions(
      itemsCollections,
      itemsCollections.collectionId,
      itemsCollections.itemId,
      items,
      items.id,
      items.creatorId,
      items.visibility
    ),
    contributions(
      companionsCollections,
      companionsCollections.collectionId,
      companionsCollections.companionId,
      companions,
      companions.id,
      companions.creatorId,
      companions.visibility
    ),
    contributions(
      ancestriesCollections,
      ancestriesCollections.collectionId,
      ancestriesCollections.ancestryId,
      ancestries,
      ancestries.id,
      ancestries.creatorId,
      ancestries.visibility
    ),
    contributions(
      backgroundsCollections,
      backgroundsCollections.collectionId,
      backgroundsCollections.backgroundId,
      backgrounds,
      backgrounds.id,
      backgrounds.creatorId,
      backgrounds.visibility
    ),
    contributions(
      classesCollections,
      classesCollections.collectionId,
      classesCollections.classId,
      classes,
      classes.id,
      classes.creatorId,
      classes.visibility
    ),
    contributions(
      subclassesCollections,
      subclassesCollections.collectionId,
      subclassesCollections.subclassId,
      subclasses,
      subclasses.id,
      subclasses.creatorId,
      subclasses.visibility
    ),
    contributions(
      spellSchoolsCollections,
      spellSchoolsCollections.collectionId,
      spellSchoolsCollections.spellSchoolId,
      spellSchools,
      spellSchools.id,
      spellSchools.creatorId,
      spellSchools.visibility
    ),
    contributions(
      customRulesCollections,
      customRulesCollections.collectionId,
      customRulesCollections.customRuleId,
      customRules,
      customRules.id,
      customRules.creatorId,
      customRules.visibility
    ),
    contributions(
      randomTablesCollections,
      randomTablesCollections.collectionId,
      randomTablesCollections.randomTableId,
      randomTables,
      randomTables.id,
      randomTables.creatorId,
      randomTables.visibility
    )
  );

  const userIds = [...new Set(rows.map((r) => r.creatorId))];
  const userRows = userIds.length
    ? await db.select().from(users).where(inArray(users.id, userIds))
    : [];
  const usersById = new Map(userRows.map((u) => [u.id, toUserFromRow(u)]));

  const tallies = new Map<string, Map<string, number>>();
  for (const { collectionId, creatorId } of rows) {
    const tally = tallies.get(collectionId) ?? new Map<string, number>();
    tally.set(creatorId, (tally.get(creatorId) ?? 0) + 1);
    tallies.set(collectionId, tally);
  }
  const result = new Map<string, User[]>();
  for (const [collectionId, tally] of tallies) {
    result.set(
      collectionId,
      [...tally]
        .sort(([, a], [, b]) => b - a)
        .flatMap(([id]) => usersById.get(id) ?? [])
    );
  }
  return result;
}

// Full monster data for collection detail view
interface MonsterFullData {
  monster: MonsterRow;
  creator: UserRow;
  source: SourceRow | null;
  awards: AwardRow[];
  families: Array<{ family: FamilyRow; creator: UserRow }>;
  conditions: Array<{ condition: ConditionRow; inline: boolean }>;
  remixedFrom: {
    id: string;
    name: string;
    hazard: boolean;
    creator: UserRow;
  } | null;
}

const toMonsterFromFullData = (data: MonsterFullData): BestiaryEntry => {
  if (data.monster.hazard) {
    return {
      ...toBestiaryEntryMini(data.monster),
      hazard: true,
      updatedAt: data.monster.updatedAt
        ? new Date(data.monster.updatedAt)
        : new Date(),
      abilities: toAbilitiesFromRow(data.monster.abilities),
      actions: toActionsFromRow(data.monster.actions),
      actionPreface: data.monster.actionPreface || "",
      moreInfo: data.monster.moreInfo || "",
      creator: toUserFromRow(data.creator),
      source: toSourceFromRow(data.source),
      awards: data.awards.map(toAwardFromRow),
      remixedFromId: data.monster.remixedFromId || null,
      remixedFrom: data.remixedFrom
        ? data.remixedFrom.hazard
          ? {
              id: data.remixedFrom.id,
              name: data.remixedFrom.name,
              hazard: true,
              creator: toUserFromRow(data.remixedFrom.creator),
            }
          : {
              id: data.remixedFrom.id,
              name: data.remixedFrom.name,
              hazard: false,
              creator: toUserFromRow(data.remixedFrom.creator),
            }
        : null,
    };
  }
  return {
    id: data.monster.id,
    hazard: false,
    hp: data.monster.hp,
    legendary: data.monster.legendary || false,
    minion: data.monster.minion,
    level: data.monster.level,
    levelInt: data.monster.levelInt,
    name: data.monster.name,
    visibility: (data.monster.visibility ?? "public") as "public" | "private",
    size: data.monster.size,
    armor: data.monster.armor === "" ? "none" : data.monster.armor,
    paperforgeId: data.monster.paperforgeId ?? undefined,
    customArtwork: data.monster.customArtwork ?? undefined,
    createdAt: data.monster.createdAt
      ? new Date(data.monster.createdAt)
      : new Date(),
    kind: data.monster.kind,
    role: data.monster.role as MonsterRole | null,
    creatureTypes: data.monster.creatureTypes,
    creatureKinds: data.monster.creatureKinds,
    environments: data.monster.environments,
    vulnerabilities: data.monster.vulnerabilities,
    resistances: data.monster.resistances,
    immunities: data.monster.immunities,
    bloodied: data.monster.bloodied,
    lastStand: data.monster.lastStand,
    speed: data.monster.speed,
    fly: data.monster.fly,
    swim: data.monster.swim,
    climb: data.monster.climb,
    teleport: data.monster.teleport,
    burrow: data.monster.burrow,
    saves: data.monster.saves,
    updatedAt: data.monster.updatedAt
      ? new Date(data.monster.updatedAt)
      : new Date(),
    abilities: toAbilitiesFromRow(data.monster.abilities),
    actions: toActionsFromRow(data.monster.actions),
    members: parseMembers(data.monster.members),
    actionPreface: data.monster.actionPreface || "",
    moreInfo: data.monster.moreInfo || "",
    families: data.families
      .map((f) => ({
        id: f.family.id,
        name: f.family.name,
        description: f.family.description ?? undefined,
        abilities: toAbilitiesFromRow(f.family.abilities),
        visibility: f.family.visibility ?? "public",
        creatorId: f.creator.discordId,
        creator: toUserFromRow(f.creator),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)) as FamilyOverview[],
    creator: toUserFromRow(data.creator),
    source: toSourceFromRow(data.source),
    awards: data.awards.map(toAwardFromRow),
    remixedFromId: data.monster.remixedFromId || null,
    remixedFrom: data.remixedFrom
      ? {
          id: data.remixedFrom.id,
          name: data.remixedFrom.name,
          hazard: data.remixedFrom.hazard,
          creator: toUserFromRow(data.remixedFrom.creator),
        }
      : null,
  };
};

// Full item data for collection detail view
interface ItemFullData {
  item: ItemRow;
  creator: UserRow;
  source: SourceRow | null;
  awards: AwardRow[];
  remixedFrom: ItemRemixSource | null;
}

const toItemFromFullData = (data: ItemFullData): Item => ({
  id: data.item.id,
  name: data.item.name,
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
  creator: toUserFromRow(data.creator),
  source: toSourceFromRow(data.source),
  awards: data.awards.map(toAwardFromRow),
  remixedFromId: data.item.remixedFromId,
  remixedFrom: data.remixedFrom && {
    id: data.remixedFrom.id,
    name: data.remixedFrom.name,
    creator: toUserFromRow(data.remixedFrom.creator),
  },
});

export const listPublicCollections = async ({
  cursor,
  limit = 100,
  sort = "name",
}: ListCollectionsParams): Promise<{
  collections: CollectionOverview[];
  nextCursor: string | null;
}> => {
  const cursorData = cursor ? decodeCursor(cursor) : null;

  if (cursorData && cursorData.sort !== sort) {
    throw new Error(
      `Cursor sort mismatch: cursor has '${cursorData.sort}' but request has '${sort}'`
    );
  }

  const isDesc = sort.startsWith("-");
  const sortField = isDesc ? sort.slice(1) : sort;

  const db = await getDatabase();

  // Build where conditions
  const whereConditions = [eq(collections.visibility, "public")];

  if (cursorData) {
    const op = isDesc ? lt : gt;
    if (sortField === "name") {
      const condition = or(
        op(collections.name, cursorData.value as string),
        and(
          eq(collections.name, cursorData.value as string),
          gt(collections.id, cursorData.id)
        )
      );
      if (condition) whereConditions.push(condition);
    } else if (sortField === "createdAt") {
      const condition = or(
        op(collections.createdAt, cursorData.value as string),
        and(
          eq(collections.createdAt, cursorData.value as string),
          gt(collections.id, cursorData.id)
        )
      );
      if (condition) whereConditions.push(condition);
    }
  }

  // Build order by
  const orderBy =
    sortField === "name"
      ? [
          isDesc ? desc(collections.name) : asc(collections.name),
          asc(collections.id),
        ]
      : [
          isDesc ? desc(collections.createdAt) : asc(collections.createdAt),
          asc(collections.id),
        ];

  // Query collections with creators
  const collectionRows = await db
    .select()
    .from(collections)
    .innerJoin(users, eq(collections.creatorId, users.id))
    .where(and(...whereConditions))
    .orderBy(...orderBy)
    .limit(limit + 1);

  const collectionIds = collectionRows
    .slice(0, limit)
    .map((r) => r.collections.id);

  if (collectionIds.length === 0) {
    return { collections: [], nextCursor: null };
  }

  // Fetch public monsters in these collections
  const monsterJoins = await db
    .select({
      collectionId: monstersCollections.collectionId,
      monster: monsters,
    })
    .from(monstersCollections)
    .innerJoin(monsters, eq(monstersCollections.monsterId, monsters.id))
    .where(
      and(
        inArray(monstersCollections.collectionId, collectionIds),
        eq(monsters.visibility, "public")
      )
    );

  // Fetch public items in these collections
  const itemJoins = await db
    .select({
      collectionId: itemsCollections.collectionId,
      item: items,
    })
    .from(itemsCollections)
    .innerJoin(items, eq(itemsCollections.itemId, items.id))
    .where(
      and(
        inArray(itemsCollections.collectionId, collectionIds),
        eq(items.visibility, "public")
      )
    );

  // Load new entity types
  const entityMinis = await loadCollectionEntityMinis(db, collectionIds);

  // Group by collection
  const monstersByCollection = new Map<string, MonsterRow[]>();
  for (const row of monsterJoins) {
    const existing = monstersByCollection.get(row.collectionId) || [];
    existing.push(row.monster);
    monstersByCollection.set(row.collectionId, existing);
  }

  const itemsByCollection = new Map<string, ItemRow[]>();
  for (const row of itemJoins) {
    const existing = itemsByCollection.get(row.collectionId) || [];
    existing.push(row.item);
    itemsByCollection.set(row.collectionId, existing);
  }

  // Filter to collections that have content
  const filteredRows = collectionRows.filter((r) => {
    const cid = r.collections.id;
    return (
      (monstersByCollection.get(cid)?.length ?? 0) > 0 ||
      (itemsByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.companionsByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.ancestriesByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.backgroundsByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.subclassesByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.schoolsByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.customRulesByCollection.get(cid)?.length ?? 0) > 0 ||
      (entityMinis.randomTablesByCollection.get(cid)?.length ?? 0) > 0
    );
  });

  const hasMore = filteredRows.length > limit;
  const resultRows = hasMore ? filteredRows.slice(0, limit) : filteredRows;

  // Build results
  const results: CollectionOverview[] = resultRows.map((row) => {
    const cid = row.collections.id;
    const collectionMonsters = monstersByCollection.get(cid) || [];
    const collectionItems = itemsByCollection.get(cid) || [];
    const legendaryCount = collectionMonsters.filter((m) => m.legendary).length;

    return {
      id: cid,
      creator: toUserFromRow(row.users),
      description: row.collections.description ?? undefined,
      legendaryCount,
      monsters: collectionMonsters
        .map(toMonsterMiniFromRow)
        .sort((a, b) => a.name.localeCompare(b.name)),
      name: row.collections.name,
      standardCount: collectionMonsters.length - legendaryCount,
      visibility:
        row.collections.visibility === "private" ? "private" : "public",
      createdAt: row.collections.createdAt
        ? new Date(row.collections.createdAt)
        : undefined,
      items: collectionItems
        .map(toItemMiniFromRow)
        .sort((a, b) => a.name.localeCompare(b.name)),
      itemCount: collectionItems.length,
      companions: entityMinis.companionsByCollection.get(cid) ?? [],
      ancestries: entityMinis.ancestriesByCollection.get(cid) ?? [],
      backgrounds: entityMinis.backgroundsByCollection.get(cid) ?? [],
      subclasses: entityMinis.subclassesByCollection.get(cid) ?? [],
      classes: entityMinis.classesByCollection.get(cid) ?? [],
      customRules: entityMinis.customRulesByCollection.get(cid) ?? [],
      randomTables: entityMinis.randomTablesByCollection.get(cid) ?? [],
      spellSchools: entityMinis.schoolsByCollection.get(cid) ?? [],
    };
  });

  // Build next cursor
  let nextCursor: string | null = null;
  if (hasMore && resultRows.length > 0) {
    const lastRow = resultRows[resultRows.length - 1];
    const cursorData: CursorData = {
      sort: sort as "name" | "-name" | "createdAt" | "-createdAt",
      value:
        sortField === "name"
          ? lastRow.collections.name
          : (lastRow.collections.createdAt ?? new Date().toISOString()),
      id: lastRow.collections.id,
    };
    nextCursor = encodeCursor(cursorData);
  }

  return { collections: results, nextCursor };
};

// Highest sequence first. SQLite sorts NULL last in descending order, so
// unsequenced collections fall back to newest-first after the numbered ones.
const featuredOrder = [
  desc(collections.featuredSequence),
  desc(collections.createdAt),
  asc(collections.id),
];

export const searchPublicCollections = async ({
  searchTerm,
  featuredCollection,
  excludeLatest,
  excludeFeaturedCollection,
  ids,
  sortBy,
  sortDirection = "asc",
  limit,
  offset,
}: SearchCollectionsParams): Promise<CollectionOverview[]> => {
  const db = await getDatabase();

  // Build where conditions
  const whereConditions = [eq(collections.visibility, "public")];

  if (featuredCollection) {
    const featuredFilter = eq(
      collections.featuredCollection,
      featuredCollection
    );
    whereConditions.push(featuredFilter);
    if (excludeLatest) {
      whereConditions.push(
        notInArray(
          collections.id,
          db
            .select({ id: collections.id })
            .from(collections)
            .where(and(eq(collections.visibility, "public"), featuredFilter))
            .orderBy(...featuredOrder)
            .limit(1)
        )
      );
    }
  }

  if (ids) whereConditions.push(inArray(collections.id, ids));

  if (excludeFeaturedCollection) {
    const notFeatured = or(
      isNull(collections.featuredCollection),
      ne(collections.featuredCollection, excludeFeaturedCollection)
    );
    if (notFeatured) whereConditions.push(notFeatured);
  }

  if (searchTerm) {
    const searchCondition = or(
      like(collections.name, `%${searchTerm}%`),
      like(collections.description, `%${searchTerm}%`)
    );
    if (searchCondition) whereConditions.push(searchCondition);
  }

  // Build order by
  const sortColumn =
    sortBy === "name"
      ? collections.name
      : sortBy === "likes"
        ? collections.likeCount
        : collections.createdAt;
  const orderBy = sortDirection === "desc" ? desc(sortColumn) : asc(sortColumn);

  // Query collections with creators
  const collectionRows = await db
    .select()
    .from(collections)
    .innerJoin(users, eq(collections.creatorId, users.id))
    .where(and(...whereConditions))
    .orderBy(
      ...(featuredCollection ? featuredOrder : [orderBy, asc(collections.id)])
    )
    .limit(limit)
    .offset(offset ?? 0);

  const collectionIds = collectionRows.map((r) => r.collections.id);

  if (collectionIds.length === 0) {
    return [];
  }

  // Fetch public monsters in these collections
  const monsterJoins = await db
    .select({
      collectionId: monstersCollections.collectionId,
      monster: monsters,
    })
    .from(monstersCollections)
    .innerJoin(monsters, eq(monstersCollections.monsterId, monsters.id))
    .where(
      and(
        inArray(monstersCollections.collectionId, collectionIds),
        eq(monsters.visibility, "public")
      )
    );

  // Fetch public items in these collections
  const itemJoins = await db
    .select({
      collectionId: itemsCollections.collectionId,
      item: items,
    })
    .from(itemsCollections)
    .innerJoin(items, eq(itemsCollections.itemId, items.id))
    .where(
      and(
        inArray(itemsCollections.collectionId, collectionIds),
        eq(items.visibility, "public")
      )
    );

  // Load new entity types
  const [entityMinis, contributors] = await Promise.all([
    loadCollectionEntityMinis(db, collectionIds),
    featuredCollection
      ? loadCollectionContributors(db, collectionIds)
      : undefined,
  ]);

  // Group by collection
  const monstersByCollection = new Map<string, MonsterRow[]>();
  for (const row of monsterJoins) {
    const existing = monstersByCollection.get(row.collectionId) || [];
    existing.push(row.monster);
    monstersByCollection.set(row.collectionId, existing);
  }

  const itemsByCollection = new Map<string, ItemRow[]>();
  for (const row of itemJoins) {
    const existing = itemsByCollection.get(row.collectionId) || [];
    existing.push(row.item);
    itemsByCollection.set(row.collectionId, existing);
  }

  // Filter and map results
  return collectionRows
    .filter((r) => {
      const cid = r.collections.id;
      return (
        !!featuredCollection ||
        (monstersByCollection.get(cid)?.length ?? 0) > 0 ||
        (itemsByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.companionsByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.ancestriesByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.backgroundsByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.subclassesByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.schoolsByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.customRulesByCollection.get(cid)?.length ?? 0) > 0 ||
        (entityMinis.randomTablesByCollection.get(cid)?.length ?? 0) > 0
      );
    })
    .map((row) => {
      const cid = row.collections.id;
      const collectionMonsters = monstersByCollection.get(cid) || [];
      const collectionItems = itemsByCollection.get(cid) || [];
      const legendaryCount = collectionMonsters.filter(
        (m) => m.legendary
      ).length;

      return {
        id: cid,
        likeCount: row.collections.likeCount,
        creator: toUserFromRow(row.users),
        description: row.collections.description ?? undefined,
        legendaryCount,
        monsters: collectionMonsters
          .map(toMonsterMiniFromRow)
          .sort((a, b) => a.name.localeCompare(b.name)),
        name: row.collections.name,
        standardCount: collectionMonsters.length - legendaryCount,
        visibility:
          row.collections.visibility === "private" ? "private" : "public",
        createdAt: row.collections.createdAt
          ? new Date(row.collections.createdAt)
          : undefined,
        items: collectionItems
          .map(toItemMiniFromRow)
          .sort((a, b) => a.name.localeCompare(b.name)),
        itemCount: collectionItems.length,
        companions: entityMinis.companionsByCollection.get(cid) ?? [],
        ancestries: entityMinis.ancestriesByCollection.get(cid) ?? [],
        backgrounds: entityMinis.backgroundsByCollection.get(cid) ?? [],
        subclasses: entityMinis.subclassesByCollection.get(cid) ?? [],
        classes: entityMinis.classesByCollection.get(cid) ?? [],
        customRules: entityMinis.customRulesByCollection.get(cid) ?? [],
        randomTables: entityMinis.randomTablesByCollection.get(cid) ?? [],
        spellSchools: entityMinis.schoolsByCollection.get(cid) ?? [],
        contributors: contributors && (contributors.get(cid) ?? []),
      };
    });
};

export const MONSTERY_MONDAY = "monstery monday";

const monsteryMondayFilter = and(
  eq(collections.visibility, "public"),
  eq(collections.featuredCollection, MONSTERY_MONDAY)
);

/** Leaves out Monstery Monday collections where the archive has its own page. */
export function notMonsteryMonday() {
  return or(
    isNull(collections.featuredCollection),
    ne(collections.featuredCollection, MONSTERY_MONDAY)
  );
}

/** Whether the user has made any public Monstery Monday collection. */
export async function hasMonsteryMondayCollections(creatorId: string) {
  const [row] = await getDatabase()
    .select({ id: collections.id })
    .from(collections)
    .where(and(monsteryMondayFilter, eq(collections.creatorId, creatorId)))
    .limit(1);
  return !!row;
}

/**
 * The archive totals the Monstery Monday banner shows. Counts the same
 * monsters and creators as the overview without loading the full archive.
 */
export async function getMonsteryMondayBannerStats() {
  "use cache";
  const [[monsterStats], itemCount] = await Promise.all([
    getDatabase()
      .select({
        monsters: countDistinct(monsters.id),
        creators: countDistinct(monsters.creatorId),
      })
      .from(collections)
      .innerJoin(
        monstersCollections,
        eq(monstersCollections.collectionId, collections.id)
      )
      .innerJoin(monsters, eq(monsters.id, monstersCollections.monsterId))
      .where(
        and(
          monsteryMondayFilter,
          eq(monsters.visibility, "public"),
          eq(monsters.hazard, false)
        )
      ),
    countMonsteryMondayEntities(
      itemsCollections,
      itemsCollections.collectionId,
      itemsCollections.itemId,
      items,
      items.id,
      items.visibility
    ),
  ]);
  return {
    monsters: monsterStats?.monsters ?? 0,
    items: itemCount,
    creators: monsterStats?.creators ?? 0,
  };
}

// Distinct public entities of one type across the archive, so an entity
// featured in several weeks counts once.
async function countMonsteryMondayEntities(
  link: SQLiteTable,
  linkCollectionId: SQLiteColumn,
  linkEntityId: SQLiteColumn,
  entity: SQLiteTable,
  entityId: SQLiteColumn,
  visibility: SQLiteColumn,
  filter?: SQL
): Promise<number> {
  const [row] = await getDatabase()
    .select({ count: countDistinct(entityId) })
    .from(collections)
    .innerJoin(link, eq(linkCollectionId, collections.id))
    .innerJoin(entity, eq(entityId, linkEntityId))
    .where(and(monsteryMondayFilter, eq(visibility, "public"), filter));
  return row?.count ?? 0;
}

export async function getMonsteryMondayOverview() {
  const db = getDatabase();
  const monsterCount = countDistinct(monsters.id);
  const entityCounts = Promise.all([
    countMonsteryMondayEntities(
      monstersCollections,
      monstersCollections.collectionId,
      monstersCollections.monsterId,
      monsters,
      monsters.id,
      monsters.visibility,
      eq(monsters.hazard, true)
    ),
    countMonsteryMondayEntities(
      itemsCollections,
      itemsCollections.collectionId,
      itemsCollections.itemId,
      items,
      items.id,
      items.visibility
    ),
    countMonsteryMondayEntities(
      companionsCollections,
      companionsCollections.collectionId,
      companionsCollections.companionId,
      companions,
      companions.id,
      companions.visibility
    ),
    countMonsteryMondayEntities(
      ancestriesCollections,
      ancestriesCollections.collectionId,
      ancestriesCollections.ancestryId,
      ancestries,
      ancestries.id,
      ancestries.visibility
    ),
    countMonsteryMondayEntities(
      backgroundsCollections,
      backgroundsCollections.collectionId,
      backgroundsCollections.backgroundId,
      backgrounds,
      backgrounds.id,
      backgrounds.visibility
    ),
    countMonsteryMondayEntities(
      classesCollections,
      classesCollections.collectionId,
      classesCollections.classId,
      classes,
      classes.id,
      classes.visibility
    ),
    countMonsteryMondayEntities(
      subclassesCollections,
      subclassesCollections.collectionId,
      subclassesCollections.subclassId,
      subclasses,
      subclasses.id,
      subclasses.visibility
    ),
    countMonsteryMondayEntities(
      spellSchoolsCollections,
      spellSchoolsCollections.collectionId,
      spellSchoolsCollections.spellSchoolId,
      spellSchools,
      spellSchools.id,
      spellSchools.visibility
    ),
    countMonsteryMondayEntities(
      customRulesCollections,
      customRulesCollections.collectionId,
      customRulesCollections.customRuleId,
      customRules,
      customRules.id,
      customRules.visibility
    ),
    countMonsteryMondayEntities(
      randomTablesCollections,
      randomTablesCollections.collectionId,
      randomTablesCollections.randomTableId,
      randomTables,
      randomTables.id,
      randomTables.visibility
    ),
  ]);
  const [
    [
      hazards,
      itemsCount,
      companionsCount,
      ancestriesCount,
      backgroundsCount,
      classesCount,
      subclassesCount,
      spellSchoolsCount,
      rulesCount,
      randomTablesCount,
    ],
    creatorRows,
    latest,
  ] = await Promise.all([
    entityCounts,
    // Each monster has one creator, so per-creator counts sum to the archive
    // total. Most prolific creators come first for the spotlight.
    db
      .select({ user: users, monsters: monsterCount })
      .from(collections)
      .innerJoin(
        monstersCollections,
        eq(monstersCollections.collectionId, collections.id)
      )
      .innerJoin(monsters, eq(monsters.id, monstersCollections.monsterId))
      .innerJoin(users, eq(users.id, monsters.creatorId))
      .where(
        and(
          monsteryMondayFilter,
          eq(monsters.visibility, "public"),
          eq(monsters.hazard, false)
        )
      )
      .groupBy(users.id)
      .orderBy(desc(monsterCount), asc(users.username)),
    searchPublicCollections({
      featuredCollection: MONSTERY_MONDAY,
      sortBy: "createdAt",
      sortDirection: "desc",
      limit: 1,
    }),
  ]);
  return {
    counts: {
      monsters: creatorRows.reduce((sum, row) => sum + row.monsters, 0),
      hazards,
      items: itemsCount,
      companions: companionsCount,
      ancestries: ancestriesCount,
      backgrounds: backgroundsCount,
      classes: classesCount,
      subclasses: subclassesCount,
      spellSchools: spellSchoolsCount,
      rules: rulesCount,
      randomTables: randomTablesCount,
    },
    creators: creatorRows.map((row) => toUserFromRow(row.user)),
    latest: latest[0] ?? null,
  };
}

export interface FeaturedCollectionAdminRow {
  id: string;
  name: string;
  visibility: string | null;
  createdAt: string | null;
  sequence: number | null;
  creator: User;
}

// Includes private collections so admins can see every tagged collection,
// even ones the public page hides.
export async function listFeaturedCollections(
  featuredCollection: string
): Promise<FeaturedCollectionAdminRow[]> {
  const rows = await getDatabase()
    .select()
    .from(collections)
    .innerJoin(users, eq(collections.creatorId, users.id))
    .where(eq(collections.featuredCollection, featuredCollection))
    .orderBy(...featuredOrder);
  return rows.map((row) => ({
    id: row.collections.id,
    name: row.collections.name,
    visibility: row.collections.visibility,
    createdAt: row.collections.createdAt,
    sequence: row.collections.featuredSequence,
    creator: toUserFromRow(row.users),
  }));
}

export interface FeaturedMembership {
  featured: boolean;
  /** The collection's own sequence, or else the next one after the highest. */
  sequence: number;
}

export async function getFeaturedMembership(
  collectionId: string | undefined,
  featuredCollection: string
): Promise<FeaturedMembership> {
  const db = getDatabase();
  const [[highest], [own]] = await Promise.all([
    db
      .select({ value: max(collections.featuredSequence) })
      .from(collections)
      .where(eq(collections.featuredCollection, featuredCollection)),
    collectionId
      ? db
          .select({ sequence: collections.featuredSequence })
          .from(collections)
          .where(
            and(
              eq(collections.id, collectionId),
              eq(collections.featuredCollection, featuredCollection)
            )
          )
          .limit(1)
      : [],
  ]);
  return {
    featured: !!own,
    sequence: own?.sequence ?? (highest?.value ?? 0) + 1,
  };
}

/** Whether a collection other than `collectionId` already holds `sequence`. */
export async function isFeaturedSequenceTaken(
  featuredCollection: string,
  sequence: number,
  collectionId: string | undefined
): Promise<boolean> {
  const [row] = await getDatabase()
    .select({ id: collections.id })
    .from(collections)
    .where(
      and(
        eq(collections.featuredCollection, featuredCollection),
        eq(collections.featuredSequence, sequence),
        collectionId ? ne(collections.id, collectionId) : undefined
      )
    )
    .limit(1);
  return !!row;
}

/**
 * Adds or removes one featured group's tag. A collection tagged for a
 * different group is left unchanged and reported as a conflict. Removing the
 * tag clears the sequence; adding it without a sequence keeps the current one.
 */
export async function setCollectionFeatured(
  collectionId: string,
  featuredCollection: string,
  featured: boolean,
  sequence?: number
): Promise<"updated" | "not-found" | "conflict"> {
  const db = getDatabase();
  const updated = await db
    .update(collections)
    .set(
      featured
        ? { featuredCollection, featuredSequence: sequence }
        : { featuredCollection: null, featuredSequence: null }
    )
    .where(
      and(
        eq(collections.id, collectionId),
        or(
          isNull(collections.featuredCollection),
          eq(collections.featuredCollection, featuredCollection)
        )
      )
    )
    .returning({ id: collections.id });
  if (updated.length > 0) return "updated";
  const [existing] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);
  return existing ? "conflict" : "not-found";
}

export const findPublicCollectionById = async (
  id: string
): Promise<Collection | null> => {
  if (!isValidUUID(id)) return null;

  const db = await getDatabase();

  // Get collection with creator
  const collectionResult = await db
    .select()
    .from(collections)
    .innerJoin(users, eq(collections.creatorId, users.id))
    .where(and(eq(collections.id, id), eq(collections.visibility, "public")))
    .limit(1);

  if (collectionResult.length === 0) return null;

  const collectionRow = collectionResult[0];

  // Get public monster IDs in this collection
  const monsterJoins = await db
    .select({ monsterId: monstersCollections.monsterId })
    .from(monstersCollections)
    .innerJoin(monsters, eq(monstersCollections.monsterId, monsters.id))
    .where(
      and(
        eq(monstersCollections.collectionId, id),
        eq(monsters.visibility, "public")
      )
    );

  const monsterIds = monsterJoins.map((r) => r.monsterId);

  // Get public item IDs in this collection
  const itemJoins = await db
    .select({ itemId: itemsCollections.itemId })
    .from(itemsCollections)
    .innerJoin(items, eq(itemsCollections.itemId, items.id))
    .where(
      and(eq(itemsCollections.collectionId, id), eq(items.visibility, "public"))
    );

  const itemIds = itemJoins.map((r) => r.itemId);

  // Load full monster data
  const monstersData: BestiaryEntry[] = [];
  if (monsterIds.length > 0) {
    // Get base monster data
    const monsterRows = await db
      .select()
      .from(monsters)
      .innerJoin(users, eq(monsters.creatorId, users.id))
      .leftJoin(sources, eq(monsters.sourceId, sources.id))
      .where(inArray(monsters.id, monsterIds));

    // Get families
    const familyJoins = await db
      .select({
        monsterId: monstersFamilies.monsterId,
        family: families,
        creator: users,
      })
      .from(monstersFamilies)
      .innerJoin(families, eq(monstersFamilies.familyId, families.id))
      .innerJoin(users, eq(families.creatorId, users.id))
      .where(inArray(monstersFamilies.monsterId, monsterIds));

    const familiesByMonster = new Map<
      string,
      Array<{ family: FamilyRow; creator: UserRow }>
    >();
    for (const row of familyJoins) {
      const existing = familiesByMonster.get(row.monsterId) || [];
      existing.push({ family: row.family, creator: row.creator });
      familiesByMonster.set(row.monsterId, existing);
    }

    // Get conditions
    const conditionJoins = await db
      .select({
        monsterId: monstersConditions.monsterId,
        condition: conditions,
        inline: monstersConditions.inline,
      })
      .from(monstersConditions)
      .innerJoin(conditions, eq(monstersConditions.conditionId, conditions.id))
      .where(inArray(monstersConditions.monsterId, monsterIds));

    const conditionsByMonster = new Map<
      string,
      Array<{ condition: ConditionRow; inline: boolean }>
    >();
    for (const row of conditionJoins) {
      const existing = conditionsByMonster.get(row.monsterId) || [];
      existing.push({ condition: row.condition, inline: row.inline });
      conditionsByMonster.set(row.monsterId, existing);
    }

    // Get awards
    const awardJoins = await db
      .select({ monsterId: monstersAwards.monsterId, award: awards })
      .from(monstersAwards)
      .innerJoin(awards, eq(monstersAwards.awardId, awards.id))
      .where(inArray(monstersAwards.monsterId, monsterIds));

    const awardsByMonster = new Map<string, AwardRow[]>();
    for (const row of awardJoins) {
      const existing = awardsByMonster.get(row.monsterId) || [];
      existing.push(row.award);
      awardsByMonster.set(row.monsterId, existing);
    }

    // Get remixed from data
    const remixedFromIds = monsterRows
      .map((r) => r.monsters.remixedFromId)
      .filter((id): id is string => id !== null);

    const remixedFromMap = new Map<
      string,
      { id: string; name: string; hazard: boolean; creator: UserRow }
    >();
    if (remixedFromIds.length > 0) {
      const remixedFromRows = await db
        .select()
        .from(monsters)
        .innerJoin(users, eq(monsters.creatorId, users.id))
        .where(inArray(monsters.id, remixedFromIds));

      for (const row of remixedFromRows) {
        remixedFromMap.set(row.monsters.id, {
          id: row.monsters.id,
          name: row.monsters.name,
          hazard: row.monsters.hazard,
          creator: row.users,
        });
      }
    }

    // Convert to Monster objects
    for (const row of monsterRows) {
      const fullData: MonsterFullData = {
        monster: row.monsters,
        creator: row.users,
        source: row.sources,
        awards: awardsByMonster.get(row.monsters.id) || [],
        families: familiesByMonster.get(row.monsters.id) || [],
        conditions: conditionsByMonster.get(row.monsters.id) || [],
        remixedFrom: row.monsters.remixedFromId
          ? remixedFromMap.get(row.monsters.remixedFromId) || null
          : null,
      };
      monstersData.push(toMonsterFromFullData(fullData));
    }
  }

  // Load full item data
  const itemsData: Item[] = [];
  if (itemIds.length > 0) {
    const itemRows = await db
      .select()
      .from(items)
      .innerJoin(users, eq(items.creatorId, users.id))
      .leftJoin(sources, eq(items.sourceId, sources.id))
      .where(inArray(items.id, itemIds));

    // Get awards for items
    const itemAwardJoins = await db
      .select({ itemId: itemsAwards.itemId, award: awards })
      .from(itemsAwards)
      .innerJoin(awards, eq(itemsAwards.awardId, awards.id))
      .where(inArray(itemsAwards.itemId, itemIds));

    const awardsByItem = new Map<string, AwardRow[]>();
    for (const row of itemAwardJoins) {
      const existing = awardsByItem.get(row.itemId) || [];
      existing.push(row.award);
      awardsByItem.set(row.itemId, existing);
    }

    const remixSources = await loadItemRemixSources(
      db,
      itemRows.map((row) => row.items.remixedFromId)
    );

    for (const row of itemRows) {
      const fullData: ItemFullData = {
        item: row.items,
        creator: row.users,
        source: row.sources,
        awards: awardsByItem.get(row.items.id) || [],
        remixedFrom: row.items.remixedFromId
          ? (remixSources.get(row.items.remixedFromId) ?? null)
          : null,
      };
      itemsData.push(toItemFromFullData(fullData));
    }
  }

  // Load new entity IDs
  const [
    companionJoins,
    ancestryJoins,
    backgroundJoins,
    subclassJoins,
    classJoins,
    schoolJoins,
    customRuleJoins,
    randomTableJoins,
  ] = await Promise.all([
    db
      .select({ companionId: companionsCollections.companionId })
      .from(companionsCollections)
      .innerJoin(
        companions,
        eq(companionsCollections.companionId, companions.id)
      )
      .where(
        and(
          eq(companionsCollections.collectionId, id),
          eq(companions.visibility, "public")
        )
      ),
    db
      .select({ ancestryId: ancestriesCollections.ancestryId })
      .from(ancestriesCollections)
      .innerJoin(
        ancestries,
        eq(ancestriesCollections.ancestryId, ancestries.id)
      )
      .where(
        and(
          eq(ancestriesCollections.collectionId, id),
          eq(ancestries.visibility, "public")
        )
      ),
    db
      .select({ backgroundId: backgroundsCollections.backgroundId })
      .from(backgroundsCollections)
      .innerJoin(
        backgrounds,
        eq(backgroundsCollections.backgroundId, backgrounds.id)
      )
      .where(
        and(
          eq(backgroundsCollections.collectionId, id),
          eq(backgrounds.visibility, "public")
        )
      ),
    db
      .select({ subclassId: subclassesCollections.subclassId })
      .from(subclassesCollections)
      .innerJoin(
        subclasses,
        eq(subclassesCollections.subclassId, subclasses.id)
      )
      .where(
        and(
          eq(subclassesCollections.collectionId, id),
          eq(subclasses.visibility, "public")
        )
      ),
    db
      .select({ classId: classesCollections.classId })
      .from(classesCollections)
      .innerJoin(classes, eq(classesCollections.classId, classes.id))
      .where(
        and(
          eq(classesCollections.collectionId, id),
          eq(classes.visibility, "public")
        )
      ),
    db
      .select({ schoolId: spellSchoolsCollections.spellSchoolId })
      .from(spellSchoolsCollections)
      .innerJoin(
        spellSchools,
        eq(spellSchoolsCollections.spellSchoolId, spellSchools.id)
      )
      .where(
        and(
          eq(spellSchoolsCollections.collectionId, id),
          eq(spellSchools.visibility, "public")
        )
      ),
    db
      .select({ customRuleId: customRulesCollections.customRuleId })
      .from(customRulesCollections)
      .innerJoin(
        customRules,
        eq(customRulesCollections.customRuleId, customRules.id)
      )
      .where(
        and(
          eq(customRulesCollections.collectionId, id),
          eq(customRules.visibility, "public")
        )
      ),
    db
      .select({ randomTableId: randomTablesCollections.randomTableId })
      .from(randomTablesCollections)
      .innerJoin(
        randomTables,
        eq(randomTablesCollections.randomTableId, randomTables.id)
      )
      .where(
        and(
          eq(randomTablesCollections.collectionId, id),
          eq(randomTables.visibility, "public")
        )
      ),
  ]);

  const [
    companionsData,
    ancestriesData,
    backgroundsData,
    subclassesData,
    classesData,
    schoolsData,
    customRulesData,
    randomTablesData,
  ] = await Promise.all([
    findCompanionsByIds(companionJoins.map((r) => r.companionId)),
    findAncestriesByIds(ancestryJoins.map((r) => r.ancestryId)),
    findBackgroundsByIds(backgroundJoins.map((r) => r.backgroundId)),
    findSubclassesByIds(subclassJoins.map((r) => r.subclassId)),
    findClassesByIds(classJoins.map((r) => r.classId)),
    findSpellSchoolsByIds(schoolJoins.map((r) => r.schoolId)),
    findCustomRulesByIds(customRuleJoins.map((r) => r.customRuleId)),
    findRandomTablesByIds(randomTableJoins.map((r) => r.randomTableId)),
  ]);

  const legendaryCount = monstersData.filter(
    (m) => !m.hazard && m.legendary
  ).length;

  return {
    id: collectionRow.collections.id,
    name: collectionRow.collections.name,
    description: collectionRow.collections.description ?? undefined,
    visibility:
      collectionRow.collections.visibility === "private" ? "private" : "public",
    createdAt: collectionRow.collections.createdAt
      ? new Date(collectionRow.collections.createdAt)
      : undefined,
    legendaryCount,
    standardCount: monstersData.length - legendaryCount,
    creator: toUserFromRow(collectionRow.users),
    monsters: monstersData.sort((a, b) => a.name.localeCompare(b.name)),
    items: itemsData.sort((a, b) => a.name.localeCompare(b.name)),
    itemCount: itemsData.length,
    companions: companionsData,
    ancestries: ancestriesData,
    backgrounds: backgroundsData,
    subclasses: subclassesData,
    classes: classesData,
    customRules: customRulesData,
    randomTables: randomTablesData,
    spellSchools: schoolsData,
  };
};
