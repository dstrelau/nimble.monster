import type { CustomRuleMini } from "@/lib/db/custom-rule";
import type { AncestryMini } from "@/lib/services/ancestries/types";
import type { BackgroundMini } from "@/lib/services/backgrounds/types";
import type { ItemMini, ItemRarity } from "@/lib/services/items/types";
import type { HazardMini, MonsterMini } from "@/lib/services/monsters";
import type {
  ClassMini,
  CollectionOverview,
  CompanionMini,
  RandomTableMini,
  SpellSchoolMini,
  SubclassMini,
  User,
} from "@/lib/types";

// Entity links need real UUIDs, so ids are deterministic and unique.
let counter = 0;
const uuid = () =>
  `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;

const createdAt = new Date("2026-10-20T00:00:00Z");

const user = (username: string, displayName = username): User => ({
  id: uuid(),
  discordId: "",
  username,
  displayName,
});

const curator = user("fixture-maker", "Fixture Maker");

const monster = (
  name: string,
  level: string,
  overrides: Partial<MonsterMini> = {}
): MonsterMini => ({
  id: uuid(),
  name,
  level,
  levelInt: Number.parseInt(level, 10) || 0,
  visibility: "public",
  createdAt,
  hazard: false,
  hp: 20,
  legendary: false,
  minion: false,
  size: "medium",
  armor: "none",
  ...overrides,
});

const hazard = (name: string, level = "2"): HazardMini => ({
  id: uuid(),
  name,
  level,
  levelInt: Number.parseInt(level, 10) || 0,
  visibility: "public",
  createdAt,
  hazard: true,
});

const item = (
  name: string,
  rarity: ItemRarity = "unspecified",
  overrides: Partial<ItemMini> = {}
): ItemMini => ({
  id: uuid(),
  name,
  rarity,
  visibility: "public",
  createdAt,
  updatedAt: createdAt,
  ...overrides,
});

const subclass = (
  name: string,
  className: string,
  namePreface?: string
): SubclassMini => ({
  id: uuid(),
  name,
  className,
  namePreface,
  visibility: "public",
  createdAt,
});

const klass = (name: string): ClassMini => ({
  id: uuid(),
  name,
  subclassNamePreface: "",
  visibility: "public",
  createdAt,
});

const ancestry = (name: string): AncestryMini => ({
  id: uuid(),
  name,
  visibility: "public",
  size: ["medium"],
  rarity: "common",
  createdAt,
  updatedAt: createdAt,
});

const background = (name: string): BackgroundMini => ({
  id: uuid(),
  name,
  createdAt,
  updatedAt: createdAt,
});

const school = (name: string, spellCount?: number): SpellSchoolMini => ({
  id: uuid(),
  name,
  spellCount,
  visibility: "public",
  createdAt,
});

const companion = (name: string): CompanionMini => ({
  id: uuid(),
  name,
  hp_per_level: "5",
  wounds: 3,
  visibility: "public",
});

const rule = (name: string): CustomRuleMini => ({
  id: uuid(),
  name,
  visibility: "public",
  creator: curator,
});

const table = (name: string): RandomTableMini => ({
  id: uuid(),
  name,
  visibility: "public",
  creator: curator,
});

const collection = (
  name: string,
  overrides: Partial<CollectionOverview> = {}
): CollectionOverview => ({
  id: uuid(),
  name,
  creator: curator,
  visibility: "public",
  legendaryCount: 0,
  standardCount: 0,
  monsters: [],
  items: [],
  itemCount: overrides.items?.length ?? 0,
  companions: [],
  ancestries: [],
  backgrounds: [],
  subclasses: [],
  spellSchools: [],
  classes: [],
  customRules: [],
  randomTables: [],
  likeCount: 0,
  ...overrides,
});

const contributors = (count: number): User[] =>
  Array.from({ length: count }, (_, i) =>
    user(`contributor-${i + 1}`, `Contributor ${i + 1}`)
  );

// Portraits come from paperforge ids that exist in the monster-card fixtures.
const PAPERFORGE_IDS = ["526", "364", "17e", "325"];
const withArt = (name: string, level: string, i: number, extra = {}) =>
  monster(name, level, {
    paperforgeId: PAPERFORGE_IDS[i % PAPERFORGE_IDS.length],
    ...extra,
  });

const manyMonsters = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    withArt(`Monster ${i + 1}`, String((i % 20) + 1), i)
  );

const manyItems = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    item(`Item ${i + 1}`, "common", { imageIcon: "emerald" })
  );

export interface PlateCardFixture {
  label: string;
  note: string;
  collection: CollectionOverview;
}

export const PLATE_CARD_FIXTURES: PlateCardFixture[] = [
  {
    label: "Every monster row type",
    note: "Standard, fractional, legendary (crown), team (people), minion, level 0 (no detail), hazard. Rows sort by level; only 6 rows show.",
    collection: collection("Monstery Monday Week 1 - Row Types", {
      monsters: [
        monster("Standard", "4"),
        monster("Fractional", "1/2"),
        monster("Legendary", "9", { legendary: true }),
        monster("Team Duo", "7", { legendary: true, team: true }),
        monster("Minion", "0", { minion: true }),
        monster("Level Zero", "0"),
        hazard("Glyph of Warning"),
      ],
    }),
  },
  {
    label: "Legendary and team crowded together",
    note: "Six rows, all crown or people icon, to check icon alignment against plain levels.",
    collection: collection("Icons Everywhere", {
      monsters: [
        monster("Legendary A", "3", { legendary: true }),
        monster("Legendary B", "12", { legendary: true }),
        monster("Team A", "5", { legendary: true, team: true }),
        monster("Team B", "10", { team: true }),
        monster("Legendary Fractional", "1/2", { legendary: true }),
        monster("Plain", "6"),
      ],
    }),
  },
  {
    label: "One of every entity type (header counts)",
    note: "Only 6 rows fit; the header shows a count for each of the 11 types. See the next two cards for the rows.",
    collection: collection("Monstery Monday Week 2 - Everything", {
      monsters: [monster("Goblin", "1"), hazard("Spike Pit")],
      items: [item("Ring of Mild Warmth", "rare")],
      classes: [klass("Oathsworn")],
      subclasses: [subclass("the Coin Shepherd", "Oathsworn", "Luminary of")],
      ancestries: [ancestry("Skyfolk")],
      backgrounds: [background("Cartographer")],
      spellSchools: [school("Acid", 10)],
      companions: [companion("Loyal Hound")],
      customRules: [rule("Chase Rules")],
      randomTables: [table("Weather")],
    }),
  },
  {
    label: "Non-monster rows, part 1",
    note: "Class, subclass (with preface; should link), ancestry, background, spell school (count), companion.",
    collection: collection("Hero Options", {
      classes: [klass("Oathsworn")],
      subclasses: [subclass("the Coin Shepherd", "Oathsworn", "Luminary of")],
      ancestries: [ancestry("Skyfolk")],
      backgrounds: [background("Cartographer")],
      spellSchools: [school("Acid", 10)],
      companions: [companion("Loyal Hound")],
    }),
  },
  {
    label: "Non-monster rows, part 2",
    note: "Rule, reference table, spell school with 1 spell and with none, subclass without preface.",
    collection: collection("Reference Material", {
      customRules: [rule("Chase Rules")],
      randomTables: [table("Weather")],
      spellSchools: [school("Frost", 1), school("Void", 0)],
      subclasses: [subclass("Stormcaller", "Magic")],
    }),
  },
  {
    label: "Item rarities",
    note: "Every rarity, including unspecified (no detail), with and without item icons in the lineup.",
    collection: collection("Treasure Hoard", {
      items: [
        item("Plain Dagger", "unspecified"),
        item("Common Cloak", "common", { imageIcon: "emerald" }),
        item("Uncommon Boots", "uncommon", { imageIcon: "emerald" }),
        item("Rare Ring", "rare", {
          imageIcon: "emerald",
          imageBgIcon: "sparkles",
        }),
        item("Very Rare Staff", "very_rare", { imageIcon: "emerald" }),
        item("Legendary Blade", "legendary", { imageIcon: "emerald" }),
      ],
    }),
  },
  {
    label: "Empty collection",
    note: "No entities: no counts, no lineup, no rows.",
    collection: collection("Monstery Monday Week 3 - Nothing"),
  },
  {
    label: "Single monster, no portrait",
    note: "One row; header stays compact without a lineup.",
    collection: collection("Just One", {
      monsters: [monster("Lonely Ogre", "5")],
    }),
  },
  {
    label: "Lineup: one portrait",
    note: "A single overlapping portrait.",
    collection: collection("One Portrait", {
      monsters: [withArt("Portrait", "3", 0), monster("No Art", "2")],
    }),
  },
  {
    label: "Lineup: more portraits than fit",
    note: "12 monsters and 12 items with art; only 6 portraits show, in a row that must not overflow.",
    collection: collection("Monstery Monday Week 4 - Crowd", {
      monsters: manyMonsters(12),
      items: manyItems(12),
    }),
  },
  {
    label: "Overflow: 120 monsters, 40 items",
    note: "Large counts in the header; list truncated to 6 rows.",
    collection: collection("Monstery Monday Week 100 - Bestiary", {
      monsters: manyMonsters(120),
      items: manyItems(40),
      standardCount: 120,
      itemCount: 40,
    }),
  },
  {
    label: "Header: many entity types with big counts",
    note: "All 11 count chips at once to check wrapping.",
    collection: collection("Total Chaos", {
      monsters: [...manyMonsters(88), hazard("Pit"), hazard("Gas")],
      items: manyItems(1234),
      classes: [klass("A"), klass("B")],
      subclasses: Array.from({ length: 12 }, (_, i) =>
        subclass(`Sub ${i}`, "A")
      ),
      ancestries: [ancestry("Skyfolk")],
      backgrounds: [background("Cartographer")],
      spellSchools: [school("Acid", 10), school("Frost", 5)],
      companions: [companion("Hound")],
      customRules: [rule("Chase")],
      randomTables: [table("Weather")],
    }),
  },
  {
    label: "Long names and details",
    note: "Row names must truncate; long details (class name, spell count) must not push names out.",
    collection: collection(
      "Monstery Monday Week 50 - An Extraordinarily Long Theme Title That Keeps Going And Going",
      {
        monsters: [
          monster(
            "The Unspeakably Ancient and Terrible Wyrm of the Sunken Obsidian Citadel",
            "20",
            { legendary: true }
          ),
          monster(
            "Supercalifragilisticexpialidocious_Unbroken_Single_Word_Monster_Name",
            "3"
          ),
          hazard(
            "A Hazard With A Remarkably Verbose And Descriptive Name Indeed"
          ),
        ],
        items: [
          item(
            "The Sword of a Thousand Truths and Other Overly Long Names",
            "very_rare"
          ),
        ],
        subclasses: [
          subclass(
            "the Everburning Lantern of Distant Shores",
            "Keeper of the Long Forgotten Roads and Highways",
            "Disciple of the Many-Handed Guild"
          ),
        ],
        spellSchools: [school("The Arcane Art of Reality Warping", 1234)],
      }
    ),
  },
  {
    label: "Title variants: week number shapes",
    note: "Single-digit week, 3-digit week, and tricky separators.",
    collection: collection("Monstery Monday Week 7 – En Dash", {
      monsters: [monster("Test", "1")],
    }),
  },
  {
    label: "Title: 3-digit week, no spaces around dash",
    note: "Regex edge: 'Week 123: Colon'.",
    collection: collection("Monstery Monday Week 123: Colon", {
      monsters: [monster("Test", "1")],
    }),
  },
  {
    label: "Title: no week, long unbroken word",
    note: "Check whether the title wraps or breaks inside the card.",
    collection: collection(
      "Pneumonoultramicroscopicsilicovolcanoconiosis-Pneumonoultramicroscopicsilicovolcanoconiosis",
      { monsters: [monster("Test", "1")] }
    ),
  },
  {
    label: "Title: emoji, accents, quotes",
    note: "Unicode and punctuation.",
    collection: collection("Ünïcödé 🐉 “Quotes” & <Tags> — Ñandú", {
      monsters: [monster("Dräkön 🐲", "5", { legendary: true })],
    }),
  },
  {
    label: "Private collection",
    note: "Private badge in the footer.",
    collection: collection("Secret Plans", {
      visibility: "private",
      monsters: [monster("Hidden", "2")],
    }),
  },
  {
    label: "Footer: many contributors, high like count",
    note: "12 contributors collapse to 9 + '+3'; like count 12,345.",
    collection: collection("Monstery Monday Week 10 - Community", {
      monsters: [monster("Test", "1")],
      contributors: contributors(12),
      likeCount: 12345,
    }),
  },
  {
    label: "Footer: very long creator name",
    note: "Check how a very long creator name affects the footer and reactions.",
    collection: collection("Long Creator", {
      monsters: [monster("Test", "1")],
      creator: user(
        "a-creator-with-an-extremely-long-username-that-never-ends",
        "A Creator With An Extremely Long Display Name That Never Ends"
      ),
    }),
  },
  {
    label: "Private + contributors + long name",
    note: "Worst-case footer: badge, contributor stack, long creator.",
    collection: collection("Footer Squeeze", {
      visibility: "private",
      monsters: [monster("Test", "1")],
      contributors: contributors(4),
      creator: user("x", "A Creator With An Extremely Long Display Name"),
    }),
  },
];
