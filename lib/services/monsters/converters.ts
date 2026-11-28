import { toFamilyOverview, toUser } from "@/lib/db/converters";
import {
  getMonsterArtworkUrl,
  type MonsterArtwork,
} from "@/lib/monster-artwork";
import { getPaperforgeEntry } from "@/lib/paperforge-catalog";
import { maybePeriod, showsActionDamage } from "@/lib/text";
import type { Ability, Action, FamilyOverview } from "@/lib/types";
import { attackMetadataSchema } from "@/lib/types/attack";
import { uuidToIdentifier } from "@/lib/utils/slug";
import type { MonsterClassifications } from "./classifications";
import type { MonsterDamageInteractions } from "./damage-types";
import { parseMembers } from "./members";
import { parseSaves } from "./saves";
import type {
  BestiaryEntry,
  BestiaryEntryMini,
  Monster,
  MonsterMini,
  MonsterTeamMember,
} from "./types";

const parseJsonField = <T>(value: unknown): T[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return [];
    }
  }
  return [];
};

interface MonsterRow extends MonsterClassifications, MonsterDamageInteractions {
  id: string;
  name: string;
  hp: number;
  hpPerHero: number | null;
  legendary: boolean | null;
  minion: boolean;
  hazard: boolean;
  level: string;
  levelInt: number;
  visibility: string | null;
  size: string;
  armor: string;
  paperforgeId: string | null;
  customArtwork?: MonsterArtwork | null;
  createdAt: string | null;
  kind: string;
  role: string | null;
  bloodied: string;
  lastStand: string;
  speed: number;
  fly: number;
  swim: number;
  climb: number;
  teleport: number;
  burrow: number;
  saves: string;
  updatedAt: string | null;
  abilities: unknown;
  actions: unknown;
  members: unknown;
  actionPreface: string | null;
  moreInfo: string | null;
  peaceful: string | null;
  deadly: string | null;
  remixedFromId: string | null;
  isOfficial: boolean | null;
  likeCount: number;
}

interface UserRow {
  id: string;
  discordId: string | null;
  username: string | null;
  displayName: string | null;
  imageUrl: string | null;
  avatar: string | null;
}

interface AwardRow {
  id: string;
  slug: string;
  name: string;
  abbreviation: string;
  description: string | null;
  url: string;
  color: string;
  icon: string;
  createdAt: string | null;
  updatedAt: string | null;
}

interface FamilyRow {
  id: string;
  name: string;
  description: string | null;
  abilities: unknown;
  visibility: string | null;
  creatorId: string;
  creator: UserRow;
}

interface MonsterWithRelations extends MonsterRow {
  creator: UserRow;
  source: {
    id: string;
    name: string;
    abbreviation: string;
    license: string;
    link: string;
    createdAt?: string | null;
    updatedAt?: string | null;
  } | null;
  monsterFamilies: Array<{ family: FamilyRow }>;
  monsterAwards?: Array<{ award: AwardRow }>;
  remixedFrom?: {
    id: string;
    name: string;
    hazard?: boolean;
    creator: UserRow;
  } | null;
}

export const toMonsterMini = (m: MonsterRow): MonsterMini => ({
  id: m.id,
  hp: m.hp,
  hpPerHero: m.hpPerHero ?? null,
  legendary: m.legendary || false,
  team: parseMembers(m.members).length > 0,
  minion: m.minion,
  hazard: false,
  level: m.level,
  levelInt: m.levelInt,
  name: m.name,
  visibility: (m.visibility ?? "public") as MonsterMini["visibility"],
  size: m.size as MonsterMini["size"],
  armor: (m.armor === "" || m.armor === "EMPTY_ENUM_VALUE"
    ? "none"
    : m.armor) as MonsterMini["armor"],
  paperforgeId: m.paperforgeId ?? undefined,
  customArtwork: m.customArtwork ?? undefined,
  createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
  role: m.role as MonsterMini["role"],
  isOfficial: m.isOfficial ?? false,
});

export const toBestiaryEntryMini = (m: MonsterRow): BestiaryEntryMini =>
  m.hazard
    ? {
        id: m.id,
        hazard: true,
        ...(m.hp > 0 ? { hp: m.hp } : {}),
        level: m.level,
        levelInt: m.levelInt,
        name: m.name,
        visibility: m.visibility === "private" ? "private" : "public",
        createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
        isOfficial: m.isOfficial ?? false,
      }
    : toMonsterMini(m);

export const toMonster = (m: MonsterWithRelations): Monster => {
  return {
    ...toMonsterMini(m),
    likeCount: m.likeCount,
    kind: m.kind,
    role: m.role as Monster["role"],
    creatureTypes: m.creatureTypes ?? [],
    creatureKinds: m.creatureKinds ?? [],
    environments: m.environments ?? [],
    vulnerabilities: m.vulnerabilities ?? [],
    resistances: m.resistances ?? [],
    immunities: m.immunities ?? [],
    bloodied: m.bloodied,
    lastStand: m.lastStand,
    speed: m.speed,
    fly: m.fly,
    swim: m.swim,
    climb: m.climb,
    teleport: m.teleport,
    burrow: m.burrow,
    saves: m.saves,
    updatedAt: m.updatedAt ? new Date(m.updatedAt) : new Date(),
    abilities: parseJsonField<Omit<Ability, "id">>(m.abilities).map(
      (ability) => ({
        name: ability.name,
        description: ability.description,
        id: crypto.randomUUID(),
      })
    ),
    actions: parseJsonField<Omit<Action, "id">>(m.actions).map((action) => ({
      ...action,
      id: crypto.randomUUID(),
    })),
    members: parseMembers(m.members),
    actionPreface: m.actionPreface || "",
    moreInfo: m.moreInfo || "",
    mild_encounter: m.peaceful || "",
    spicy_encounter: m.deadly || "",
    families: m.monsterFamilies
      .map((mf) => toFamilyOverview(mf.family))
      .filter((f): f is FamilyOverview => f !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name)),
    creator: toUser(m.creator),
    source: m.source
      ? {
          ...m.source,
          createdAt: m.source.createdAt
            ? new Date(m.source.createdAt)
            : new Date(),
          updatedAt: m.source.updatedAt
            ? new Date(m.source.updatedAt)
            : new Date(),
        }
      : undefined,
    awards:
      m.monsterAwards?.map((ma) => ({
        id: ma.award.id,
        slug: ma.award.slug,
        name: ma.award.name,
        abbreviation: ma.award.abbreviation,
        description: ma.award.description,
        url: ma.award.url,
        color: ma.award.color,
        icon: ma.award.icon,
        createdAt: ma.award.createdAt
          ? new Date(ma.award.createdAt)
          : new Date(),
        updatedAt: ma.award.updatedAt
          ? new Date(ma.award.updatedAt)
          : new Date(),
      })) || undefined,
    remixedFromId: m.remixedFromId || null,
    remixedFrom: m.remixedFrom
      ? m.remixedFrom.hazard
        ? {
            id: m.remixedFrom.id,
            name: m.remixedFrom.name,
            hazard: true,
            creator: toUser(m.remixedFrom.creator),
          }
        : {
            id: m.remixedFrom.id,
            name: m.remixedFrom.name,
            hazard: false,
            creator: toUser(m.remixedFrom.creator),
          }
      : null,
  };
};

const toZodMember = (member: MonsterTeamMember) => {
  let paperforgeImageUrl: string | undefined;
  if (member.paperforgeId) {
    const entry = getPaperforgeEntry(member.paperforgeId);
    if (entry) {
      paperforgeImageUrl = `/paperforge/${entry.folder}/portrait.png`;
    }
  }

  return {
    name: member.name,
    paperforgeId: member.paperforgeId || undefined,
    paperforgeImageUrl,
    ...(member.customArtwork && {
      customArtwork: {
        ...member.customArtwork,
        imageUrl: getMonsterArtworkUrl(member.customArtwork, 1600),
      },
    }),
    hp: member.hp,
    hpPerHero: member.hpPerHero ?? undefined,
    armor: member.armor === "none" ? ("none" as const) : member.armor,
    size: member.size,
    saves: member.saves ? parseSaves(member.saves) : undefined,
    abilities: member.abilities.map(({ name, description }) => ({
      name,
      description,
    })),
    actions: member.actions.map((a) => toJsonApiAction(a)),
    actionsInstructions: member.actionPreface || undefined,
  };
};

const toJsonApiAction = (a: Action, showDamage = true) => {
  // Invalid stored metadata is omitted rather than failing the whole response.
  const parsed = attackMetadataSchema.safeParse(a);
  const metadata = parsed.success ? parsed.data : undefined;
  let target = metadata?.target;
  // The stored text without anything repeated in structured fields, so
  // clients can build their own description.
  let plainDescription = a.description?.trim();
  const damagePrefix = `${maybePeriod(a.damage)} `;
  if (!showDamage && a.damage && plainDescription?.startsWith(damagePrefix)) {
    plainDescription = plainDescription.slice(damagePrefix.length);
  }
  if (!target) {
    const match = a.description?.match(/\((reach|range)\s+(\d+)\)/i);
    if (match) {
      const distance = Number.parseInt(match[2], 10);
      target =
        match[1].toLowerCase() === "reach"
          ? { reach: distance }
          : { range: distance };
      plainDescription = plainDescription?.replace(match[0], "").trim();
    }
  }
  return {
    ...metadata,
    name: a.name,
    // Public API contract: description is the full attack text, prefixed with
    // the damage roll and keeping any "(Reach N)" text. Structured fields are
    // additive and must not change it.
    description: showDamage
      ? [a.damage, a.description].filter(Boolean).join(". ")
      : a.description,
    ...(plainDescription ? { plainDescription } : {}),
    range: a.range,
    ...(a.damage ? { damage: { roll: a.damage } } : {}),
    ...(target ? { target } : {}),
  };
};

export const toZodMonster = (m: Monster) => {
  const movement = [];
  if (m.speed > 0) movement.push({ speed: m.speed });
  if (m.fly > 0) movement.push({ mode: "fly", speed: m.fly });
  if (m.swim > 0) movement.push({ mode: "swim", speed: m.swim });
  if (m.climb > 0) movement.push({ mode: "climb", speed: m.climb });
  if (m.burrow > 0) movement.push({ mode: "burrow", speed: m.burrow });
  if (m.teleport > 0) movement.push({ mode: "teleport", speed: m.teleport });

  const abilities = m.abilities.map(({ name, description }) => ({
    name,
    description,
  }));
  const actions = m.actions.map((a) =>
    toJsonApiAction(a, showsActionDamage(m))
  );

  const parsedLevel: number | "1/4" | "1/3" | "1/2" =
    m.level === "1/4" || m.level === "1/3" || m.level === "1/2"
      ? m.level
      : Number.parseInt(m.level, 10);

  let paperforgeImageUrl: string | undefined;
  if (m.paperforgeId) {
    const entry = getPaperforgeEntry(m.paperforgeId);
    if (entry) {
      paperforgeImageUrl = `/paperforge/${entry.folder}/portrait.png`;
    }
  }

  const base = {
    id: uuidToIdentifier(m.id),
    name: m.name,
    hazard: m.hazard,
    hp: m.hp,
    hpPerHero: m.hpPerHero ?? undefined,
    level: m.minion && m.level === "" ? undefined : parsedLevel,
    size: m.size,
    armor: m.armor === "none" ? ("none" as const) : m.armor,
    kind: m.kind || undefined,
    role: m.role || undefined,
    ...(m.creatureTypes?.length ? { creatureTypes: m.creatureTypes } : {}),
    ...(m.creatureKinds?.length ? { creatureKinds: m.creatureKinds } : {}),
    ...(m.environments?.length ? { environments: m.environments } : {}),
    ...(m.vulnerabilities?.length
      ? { vulnerabilities: m.vulnerabilities }
      : {}),
    ...(m.resistances?.length ? { resistances: m.resistances } : {}),
    ...(m.immunities?.length ? { immunities: m.immunities } : {}),
    movement: movement,
    abilities,
    actions,
    actionsInstructions: m.actionPreface,
    effects: [],
    description: m.moreInfo,
    mild_encounter: m.mild_encounter || undefined,
    spicy_encounter: m.spicy_encounter || undefined,
    paperforgeId: m.paperforgeId || undefined,
    paperforgeImageUrl,
    ...(m.customArtwork && {
      customArtwork: {
        ...m.customArtwork,
        imageUrl: getMonsterArtworkUrl(m.customArtwork, 1600),
      },
    }),
  };

  if (m.members && m.members.length > 0) {
    return {
      ...base,
      subtype: "team" as const,
      legendary: true as const,
      members: m.members.map(toZodMember),
      ...(m.bloodied ? { bloodied: { description: m.bloodied } } : {}),
      ...(m.lastStand ? { lastStand: { description: m.lastStand } } : {}),
    };
  }

  if (m.legendary) {
    return {
      ...base,
      subtype: "legendary" as const,
      legendary: true as const,
      bloodied: {
        description: m.bloodied,
      },
      lastStand: {
        description: m.lastStand,
      },
      saves: parseSaves(m.saves),
    };
  }

  return {
    ...base,
    subtype: (m.minion ? "minion" : "standard") as "minion" | "standard",
    legendary: false as const,
    minion: m.minion,
    ...(m.minion || !m.bloodied
      ? {}
      : { bloodied: { description: m.bloodied } }),
  };
};

export const toJsonApiMonster = (m: BestiaryEntry) => {
  if (m.hazard) {
    const id = uuidToIdentifier(m.id);
    return {
      type: "monsters",
      id,
      attributes: {
        name: m.name,
        hazard: true,
        ...(m.hp != null ? { hp: m.hp } : {}),
        level: m.level,
        levelInt: m.levelInt,
        abilities: m.abilities.map(({ name, description }) => ({
          name,
          description,
        })),
        actions: m.actions.map(({ id, ...action }) => action),
        actionsInstructions: m.actionPreface,
        description: m.moreInfo,
      },
      relationships: {
        creator: {
          data: { type: "users", id: uuidToIdentifier(m.creator.id) },
        },
      },
      links: { self: `/api/monsters/${id}` },
    };
  }
  const monsterData = toZodMonster(m);
  const { id, ...attributes } = monsterData;

  const families = m.families ?? [];

  const relationships: {
    creator: { data: { type: "users"; id: string } };
    families?: { data: Array<{ type: "families"; id: string }> };
  } = {
    creator: {
      data: {
        type: "users",
        id: uuidToIdentifier(m.creator.id),
      },
    },
  };

  if (families.length > 0) {
    relationships.families = {
      data: families.map((f) => ({
        type: "families",
        id: uuidToIdentifier(f.id),
      })),
    };
  }

  return {
    type: "monsters",
    id,
    attributes,
    relationships,
    links: {
      self: `/api/monsters/${id}`,
    },
  };
};
