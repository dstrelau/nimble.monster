import type { CustomRuleMini } from "@/lib/db/custom-rule";
import type { ItemMini } from "@/lib/services/items/types";
import type { HazardMini, MonsterMini } from "@/lib/services/monsters";
import type {
  CollectionOverview,
  CompanionMini,
  RandomTableMini,
  User,
} from "@/lib/types";

export const ENTITY_NAME = "Dev's Bandit Minion";
export const ENTITY_LABEL = "monster";

export const COLLECTION_COUNTS = [0, 4, 40, 111] as const;
export type CollectionCount = (typeof COLLECTION_COUNTS)[number];

let counter = 0;
const uuid = () =>
  `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;

const createdAt = new Date("2026-10-20T00:00:00Z");

const owner: User = {
  id: uuid(),
  discordId: "",
  username: "dev",
  displayName: "Dev User",
};

const monster = (legendary: boolean): MonsterMini => ({
  id: uuid(),
  name: "Fixture monster",
  level: "3",
  levelInt: 3,
  visibility: "public",
  createdAt,
  hazard: false,
  hp: 20,
  legendary,
  minion: false,
  size: "medium",
  armor: "none",
});

const hazard = (): HazardMini => ({
  id: uuid(),
  name: "Fixture hazard",
  level: "2",
  levelInt: 2,
  visibility: "public",
  createdAt,
  hazard: true,
});

const item = (): ItemMini => ({
  id: uuid(),
  name: "Fixture item",
  rarity: "unspecified",
  visibility: "public",
  createdAt,
  updatedAt: createdAt,
});

const companion = (): CompanionMini => ({
  id: uuid(),
  name: "Fixture companion",
  hp_per_level: "5",
  wounds: 3,
  visibility: "public",
});

const rule = (): CustomRuleMini => ({
  id: uuid(),
  name: "Fixture rule",
  visibility: "public",
  creator: owner,
});

const table = (): RandomTableMini => ({
  id: uuid(),
  name: "Fixture table",
  visibility: "public",
  creator: owner,
});

const many = <T>(count: number, make: () => T): T[] =>
  Array.from({ length: count }, make);

interface Contents {
  monsters?: number;
  legendary?: number;
  hazards?: number;
  items?: number;
  companions?: number;
  rules?: number;
  tables?: number;
}

const collection = (
  name: string,
  contents: Contents,
  overrides: Partial<CollectionOverview> = {}
): CollectionOverview => {
  const monsters = [
    ...many(contents.monsters ?? 0, () => monster(false)),
    ...many(contents.legendary ?? 0, () => monster(true)),
    ...many(contents.hazards ?? 0, hazard),
  ];
  const items = many(contents.items ?? 0, item);
  return {
    id: uuid(),
    name,
    creator: owner,
    visibility: "public",
    legendaryCount: contents.legendary ?? 0,
    standardCount: contents.monsters ?? 0,
    monsters,
    items,
    itemCount: items.length,
    companions: many(contents.companions ?? 0, companion),
    ancestries: [],
    backgrounds: [],
    subclasses: [],
    spellSchools: [],
    classes: [],
    customRules: many(contents.rules ?? 0, rule),
    randomTables: many(contents.tables ?? 0, table),
    likeCount: 0,
    ...overrides,
  };
};

const HANDCRAFTED: CollectionOverview[] = [
  collection(
    "Dev's Collection",
    { monsters: 11, legendary: 1, hazards: 2, items: 4 },
    { likeCount: 3, createdAt: new Date("2026-03-04T00:00:00Z") }
  ),
  collection(
    "Dev's Magic Items",
    { items: 18 },
    {
      visibility: "private",
      createdAt: new Date("2026-06-18T00:00:00Z"),
    }
  ),
  collection(
    "Goblin Warrens and Other Handouts for Session Zero",
    { monsters: 22, legendary: 2, companions: 3, rules: 1 },
    { likeCount: 11, createdAt: new Date("2026-09-02T00:00:00Z") }
  ),
  collection(
    "Session 14 prep",
    { monsters: 5, tables: 2 },
    {
      visibility: "private",
      createdAt: new Date("2026-11-29T00:00:00Z"),
    }
  ),
];

const PLACES = [
  "Ashen Road",
  "Sunken Vault",
  "Gloomwood",
  "Saltmarsh",
  "Iron Keep",
  "Emberfall",
  "Hollow Peak",
  "Moonlit Fen",
];
const KINDS = [
  "ambushes",
  "boss fights",
  "loot",
  "one-shot",
  "minions",
  "NPCs",
  "random encounters",
  "session notes",
];

function generated(index: number): CollectionOverview {
  const place = PLACES[index % PLACES.length];
  const kind = KINDS[Math.floor(index / PLACES.length) % KINDS.length];
  const round = Math.floor(index / (PLACES.length * KINDS.length));
  return collection(
    `${place} ${kind}${round > 0 ? ` ${round + 1}` : ""}`,
    {
      monsters: (index * 7) % 19,
      legendary: index % 5 === 0 ? 1 : 0,
      hazards: index % 4 === 0 ? 1 : 0,
      items: index % 3 === 2 ? (index * 3) % 14 : 0,
    },
    {
      visibility: index % 4 === 1 ? "private" : "public",
      likeCount: index % 6 === 0 ? index % 13 : 0,
      createdAt: new Date(Date.UTC(2026, (index * 5) % 12, 1 + (index % 27))),
    }
  );
}

export function makeCollections(count: number): CollectionOverview[] {
  const all = [
    ...HANDCRAFTED,
    ...Array.from({ length: Math.max(0, count - HANDCRAFTED.length) }, (_, i) =>
      generated(i)
    ),
  ];
  return all.slice(0, count);
}

// Which collections already hold the monster: the first and third (the
// handcrafted ones), then every ninth generated collection.
export function initialContainingIds(
  collections: CollectionOverview[]
): Set<string> {
  return new Set(
    collections
      .filter((_, i) => i === 0 || i === 2 || (i > 3 && i % 9 === 0))
      .map((c) => c.id)
  );
}
