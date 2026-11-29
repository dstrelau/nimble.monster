import { and, eq, inArray, or, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { toUser } from "@/lib/db/converters";
import { getDatabase } from "@/lib/db/drizzle";
import {
  adventures,
  ancestries,
  awards,
  backgrounds,
  classes,
  collections,
  companions,
  customRules,
  encounters,
  families,
  items,
  monsters,
  randomTables,
  spellSchools,
  subclasses,
  users,
} from "@/lib/db/schema";
import { getRule } from "@/lib/rules/filesystem";
import { ruleUrl, variantParentUrl } from "@/lib/rules/rule-index";
import {
  type EntityReference,
  type EntityReferenceRequest,
  type EntityType,
  isSlugEntityType,
} from "@/lib/types/entity-links";
import { deslugify } from "@/lib/utils/slug";
import { getMonsterUrl } from "@/lib/utils/url";

const tables = {
  monster: monsters,
  item: items,
  companion: companions,
  family: families,
  collection: collections,
  school: spellSchools,
  class: classes,
  subclass: subclasses,
  ancestry: ancestries,
  background: backgrounds,
  rule: customRules,
  adventure: adventures,
  encounter: encounters,
  table: randomTables,
};

// Public content resolves for everyone; private content only for its creator.
function visibleTo(
  table: { visibility: SQLiteColumn; creatorId: SQLiteColumn },
  viewerId: string | undefined
): SQL | undefined {
  const isPublic = eq(table.visibility, "public");
  return viewerId ? or(isPublic, eq(table.creatorId, viewerId)) : isPublic;
}

// Reference names never need full entities or relationships.
export async function resolveEntityReferences(
  requests: readonly EntityReferenceRequest[],
  viewerId?: string
): Promise<EntityReference[]> {
  const resolved = new Map<string, EntityReference>();
  const groups = new Map<Exclude<EntityType, "award" | "user">, Set<string>>();
  const slugs = { award: new Set<string>(), user: new Set<string>() };
  for (const { type, id } of requests) {
    if (isSlugEntityType(type)) {
      slugs[type].add(id.toLowerCase());
      continue;
    }
    if (type === "rule") {
      const rule = getRule(id);
      if (rule) {
        resolved.set(`${type}:${rule.slug}`, {
          id: rule.slug,
          name: rule.title,
          type,
          href: rule.variantOf
            ? variantParentUrl(rule.variantOf, rule.slug)
            : ruleUrl(rule.slug),
        });
        continue;
      }
    }
    const uuid = deslugify(id)?.toLowerCase();
    if (!uuid) continue;
    const ids = groups.get(type) ?? new Set<string>();
    ids.add(uuid);
    groups.set(type, ids);
  }

  const db = getDatabase();
  await Promise.all([
    (async () => {
      if (slugs.award.size === 0) return;
      const rows = await db
        .select({ slug: awards.slug, name: awards.name })
        .from(awards)
        .where(inArray(awards.slug, [...slugs.award]));
      for (const { slug, name } of rows) {
        resolved.set(`award:${slug}`, {
          id: slug,
          name,
          type: "award",
          href: `/awards/${slug}`,
        });
      }
    })(),
    // Profiles are public pages; expose only what they already show.
    (async () => {
      if (slugs.user.size === 0) return;
      const rows = await db
        .select({
          id: users.id,
          discordId: users.discordId,
          username: users.username,
          displayName: users.displayName,
          imageUrl: users.imageUrl,
          avatar: users.avatar,
        })
        .from(users)
        .where(inArray(users.username, [...slugs.user]));
      for (const row of rows) {
        const { username, displayName, imageUrl } = toUser(row);
        if (!username) continue;
        resolved.set(`user:${username}`, {
          id: username,
          name: displayName,
          type: "user",
          href: `/u/${username}`,
          imageUrl,
        });
      }
    })(),
    ...Array.from(groups, async ([type, ids]) => {
      if (type === "monster") {
        const rows = await db
          .select({
            id: monsters.id,
            name: monsters.name,
            hazard: monsters.hazard,
          })
          .from(monsters)
          .where(
            and(inArray(monsters.id, [...ids]), visibleTo(monsters, viewerId))
          );
        for (const row of rows) {
          resolved.set(`${type}:${row.id}`, {
            id: row.id,
            name: row.name,
            type,
            href: getMonsterUrl(row),
          });
        }
      } else {
        const table = tables[type];
        const rows = await db
          .select({ id: table.id, name: table.name })
          .from(table)
          .where(and(inArray(table.id, [...ids]), visibleTo(table, viewerId)));
        for (const row of rows) {
          resolved.set(`${type}:${row.id}`, { ...row, type });
        }
      }
    }),
  ]);
  return [...resolved.values()];
}
