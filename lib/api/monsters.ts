import { fetchApi } from "@/lib/api";
import type { MonsterArtwork } from "@/lib/monster-artwork";
import {
  type MonsterClassifications,
  MonsterClassificationsSchema,
} from "@/lib/services/monsters/classifications";
import {
  type MonsterDamageInteractions,
  MonsterDamageInteractionsSchema,
} from "@/lib/services/monsters/damage-types";
import type { Monster } from "@/lib/services/monsters/types";
import type { Ability, Action } from "@/lib/types";
import { randomUUID } from "@/lib/utils";

export interface JSONAPIFamily {
  type: "families";
  id: string;
  attributes: {
    name: string;
    description?: string;
    abilities: Omit<Ability, "id">[];
  };
}

export interface JSONAPIMonster {
  type: "monsters";
  id?: string;
  attributes: MonsterClassifications &
    MonsterDamageInteractions & {
      name: string;
      sourceEdition?: string | null;
      sourcePage?: number | null;
      hazard?: boolean;
      hp: number;
      hpPerHero?: number;
      // Official validation requires a level unless minion is true.
      level?: number | string;
      size: string;
      armor: string;
      kind?: string;
      role?: string;
      movement: Array<{ speed: number } | { mode: string; speed: number }>;
      abilities: Omit<Ability, "id">[];
      actions: Array<
        Omit<Action, "id" | "damage"> & {
          damage?: { roll?: string; kind?: string };
        }
      >;
      actionsInstructions: string;
      description?: string;
      mild_encounter?: string;
      spicy_encounter?: string;
      legendary: boolean;
      minion?: boolean;
      bloodied?: string;
      lastStand?: string;
      saves?: {
        all?: number;
        str?: number;
        dex?: number;
        int?: number;
        wil?: number;
      };
      paperforgeId?: string;
      paperforgeImageUrl?: string;
      customArtwork?: MonsterArtwork & { imageUrl: string };
    };
  relationships?: {
    family?: {
      data: {
        type: "families";
        id: string;
      };
    };
  };
}

interface JSONAPIResponse {
  data: JSONAPIMonster[];
  links?: {
    next: string;
  };
}

interface JSONAPISingleResponse {
  data: JSONAPIMonster;
}

export interface MonsterSearchResult {
  data: Monster[];
  nextCursor?: string;
}

function parseMonster(data: JSONAPIMonster): Monster {
  const attrs = data.attributes;

  const speeds = {
    speed: 6,
    fly: 0,
    swim: 0,
    climb: 0,
    burrow: 0,
    teleport: 0,
  };

  attrs.movement.forEach((m) => {
    if ("mode" in m) {
      speeds[m.mode as keyof typeof speeds] = m.speed;
    } else {
      speeds.speed = m.speed;
    }
  });

  const actions = attrs.actions.map(({ damage, ...action }) => ({
    ...action,
    id: randomUUID(),
    damage: damage?.roll,
  }));

  const abilities = attrs.abilities.map((a) => ({
    name: a.name,
    description: a.description,
    id: crypto.randomUUID(),
  }));

  const parsedLevel = Number.parseInt(String(attrs.level), 10);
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
              : Number.isNaN(parsedLevel)
                ? 1
                : parsedLevel;

  return {
    id: data.id || crypto.randomUUID(),
    name: attrs.name,
    hp: attrs.hp,
    level: String(attrs.level ?? ""),
    levelInt,
    size: attrs.size as Monster["size"],
    armor: attrs.armor as Monster["armor"],
    kind: attrs.kind,
    ...MonsterClassificationsSchema.parse(attrs),
    ...MonsterDamageInteractionsSchema.parse(attrs),
    role: (attrs.role as Monster["role"]) ?? undefined,
    legendary: attrs.legendary,
    minion: attrs.minion ?? false,
    hazard: false,
    visibility: "public",
    paperforgeId: attrs.paperforgeId,
    customArtwork: attrs.customArtwork,
    createdAt: new Date(),
    ...speeds,
    abilities,
    actions,
    actionPreface: attrs.actionsInstructions || "",
    moreInfo: attrs.description,
    mild_encounter: attrs.mild_encounter,
    spicy_encounter: attrs.spicy_encounter,
    bloodied: attrs.bloodied,
    lastStand: attrs.lastStand,
    families: [],
    creator: {
      id: "",
      discordId: "",
      username: "",
      displayName: "",
    },
    updatedAt: new Date(),
    imageUrl: attrs.paperforgeImageUrl,
  };
}

export async function searchMonsters(
  searchTerm?: string,
  cursor?: string
): Promise<MonsterSearchResult> {
  const params = new URLSearchParams();
  if (searchTerm) params.set("search", searchTerm);
  if (cursor) params.set("cursor", cursor);
  params.set("limit", "20");

  const response = await fetchApi<JSONAPIResponse>(
    `/api/monsters?${params.toString()}`
  );

  const monsters = response.data.map(parseMonster);

  let nextCursor: string | undefined;
  if (response.links?.next) {
    try {
      const nextUrl = new URL(response.links.next, window.location.origin);
      nextCursor = nextUrl.searchParams.get("cursor") || undefined;
    } catch {
      nextCursor = undefined;
    }
  }

  return { data: monsters, nextCursor };
}

export async function getMonster(id: string): Promise<Monster> {
  const response = await fetchApi<JSONAPISingleResponse>(`/api/monsters/${id}`);
  return parseMonster(response.data);
}
