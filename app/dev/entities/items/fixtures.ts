import { BACKDROP_OPTIONS, ITEM_COLOR_KEYS } from "@/components/item/colors";
import type { Item } from "@/lib/services/items";
import { RARITIES } from "@/lib/services/items";
import { ITEM_EXAMPLES } from "@/lib/services/items/examples";
import type { Award, Source, User } from "@/lib/types";

const FIXTURE_DATE = new Date("2026-01-15T12:00:00.000Z");

function fixtureId(sequence: number): string {
  return `00000000-0000-4000-8000-${sequence.toString().padStart(12, "0")}`;
}

const ITEM_LAB_CREATOR: User = {
  id: "item-lab-creator",
  discordId: "",
  username: "fixture-maker",
  displayName: "Fixture Maker",
};

const ITEM_LAB_ORIGINAL_CREATOR: User = {
  id: "item-lab-original-creator",
  discordId: "item-lab-original",
  username: "original-maker",
  displayName: "Original Maker",
};

const ITEM_LAB_SOURCE: Source = {
  id: "item-lab-source",
  name: "The Fixture Compendium",
  abbreviation: "TFC",
  license: "CC BY 4.0",
  link: "https://example.com/fixture-compendium",
  createdAt: FIXTURE_DATE,
  updatedAt: FIXTURE_DATE,
};

const ITEM_LAB_AWARD: Award = {
  id: "item-lab-award",
  slug: "fixture-favorite",
  name: "Fixture Favorite",
  abbreviation: "FF",
  description: "Award fixture",
  url: "https://example.com/fixture-favorite",
  color: "amber",
  icon: "award",
  createdAt: FIXTURE_DATE,
  updatedAt: FIXTURE_DATE,
};

export function createItem(overrides: Partial<Item>): Item {
  return {
    id: fixtureId(1),
    name: "Adventuring Gear",
    description: "A representative item description.",
    rarity: "unspecified",
    visibility: "public",
    creator: ITEM_LAB_CREATOR,
    createdAt: FIXTURE_DATE,
    updatedAt: FIXTURE_DATE,
    ...overrides,
  };
}

export const ITEM_RARITY_FIXTURES = RARITIES.map((rarity, index) => ({
  label: rarity.label,
  item: createItem({
    id: fixtureId(index + 1),
    name: `${rarity.label} Item`,
    kind: "Wondrous object",
    rarity: rarity.value,
  }),
}));

export const ITEM_BACKDROP_FIXTURES = BACKDROP_OPTIONS.map(
  (backdrop, index) => ({
    label: backdrop.label,
    item: createItem({
      id: fixtureId(index + 10),
      name: `${backdrop.label} Backdrop`,
      kind: "Arcane focus",
      rarity: "rare",
      imageIcon: "emerald",
      imageBgIcon: backdrop.value === "icon" ? "sparkles" : undefined,
      imageColor: "violet-600",
      imageBgColor: "amber-500",
      imageBackdrop: backdrop.value,
    }),
  })
);

export const ITEM_CONTENT_FIXTURES = [
  {
    label: "Minimal fields",
    description: "No kind, image, rarity label, more info, source, or award.",
    item: createItem({
      id: fixtureId(20),
      name: "Rope",
      description: "A sturdy length of rope.",
    }),
  },
  {
    label: "Formatting stress test",
    description: "Actions, emphasis, dice, conditions, links, and a list.",
    item: createItem({
      id: fixtureId(21),
      name: "Manual of Extremely Specific Instructions",
      kind: "Wondrous object (requires patience)",
      rarity: "rare",
      description:
        "_Follow instructions to the letter or suffer the consequences._\n\n**_ACTION_**. Choose one effect:\n\n- Roll **2d6+4** and regain that much HP.\n- Become [[Dazed|dazed]] until the end of your next turn.\n- Read the *fine print* in the [rules](https://example.com/rules).",
      moreInfo:
        "If the result is **12 or higher**, the item also emits bright light for 1 minute.",
    }),
  },
  {
    label: "Long content",
    description: "Wrapping and vertical rhythm under unusually long content.",
    item: createItem({
      id: fixtureId(22),
      name: "The Improbably Long-Named Clockwork Key to the Last Unopened Door",
      kind: "Unique legendary clockwork wondrous object with an unusually descriptive kind",
      rarity: "legendary",
      imageIcon: "emerald",
      imageColor: "amber-700",
      imageBackdrop: "glow",
      description:
        "This key rearranges itself whenever it is observed from a different angle. While carrying it, you can hear a quiet mechanism counting down toward an event whose date, purpose, and consequences have been carefully omitted from every surviving record.",
      moreInfo:
        "The key cannot be duplicated, willingly discarded, or placed inside an extradimensional container. Attempts to do so return it to the owner's pocket at the next dramatically appropriate moment.",
    }),
  },
  {
    label: "Complete footer",
    description: "Creator attribution, source badge, and award badge.",
    item: createItem({
      id: fixtureId(23),
      name: "Prizewinner's Compass",
      kind: "Navigation tool",
      rarity: "very_rare",
      imageIcon: "emerald",
      imageBgIcon: "sparkles",
      imageColor: "blue-600",
      imageBgColor: "amber-500",
      imageBackdrop: "icon",
      source: ITEM_LAB_SOURCE,
      awards: [ITEM_LAB_AWARD],
    }),
  },
  {
    label: "Remixed from another creator",
    description: "The remix line names the original item and its creator.",
    item: createItem({
      id: fixtureId(24),
      name: "Moonlit Compass",
      kind: "Navigation tool",
      rarity: "uncommon",
      imageIcon: "emerald",
      imageBackdrop: "bare",
      description: "Points toward the nearest open door after dark.",
      remixedFromId: fixtureId(25),
      remixedFrom: {
        id: fixtureId(25),
        name: "Wayfinder's Compass",
        creator: ITEM_LAB_ORIGINAL_CREATOR,
      },
    }),
  },
  {
    label: "Remixed from own item",
    description: "The remix line omits the creator when it matches the card's.",
    item: createItem({
      id: fixtureId(26),
      name: "Rope, Improved",
      description: "A sturdy length of rope that ties itself.",
      remixedFromId: fixtureId(20),
      remixedFrom: {
        id: fixtureId(20),
        name: "Rope",
        creator: ITEM_LAB_CREATOR,
      },
    }),
  },
  ...Object.entries(ITEM_EXAMPLES)
    .filter(([label]) => label !== "Empty")
    .map(([label, item], index) => ({
      label: `Builder example: ${label}`,
      description: "Shared with the item builder's example loader.",
      item: createItem({ ...item, id: fixtureId(index + 30) }),
    })),
];

// Icon and color pairings taken from popular public items, plus the most
// common foreground and background icons, across every backdrop.
const ICON_MIX: [
  name: string,
  backdrop: string,
  icon: string,
  color: string,
  bgIcon?: string,
  bgColor?: string,
][] = [
  [
    "Rampant Mixture",
    "icon",
    "fire-bottle",
    "lime-700",
    "muscle-up",
    "red-700",
  ],
  ["Amulet of Fire", "icon", "necklace", "", "celebration-fire", "red-600"],
  [
    "Storm-Catcher",
    "icon",
    "stone-spear",
    "blue-600",
    "lightning-helix",
    "amber-500",
  ],
  ["Wand of Web", "icon", "orb-wand", "", "spider-web", "neutral-200"],
  ["Goblin Axe", "icon", "wood-axe", "stone-800", "goblin", "lime-700"],
  [
    "Camping Supplies",
    "icon",
    "camping-tent",
    "stone-800",
    "desert-camp",
    "olive-600",
  ],
  [
    "Starlit Tome",
    "icon",
    "scroll-quill",
    "violet-600",
    "round-star",
    "amber-500",
  ],
  ["Heartfelt Draught", "icon", "round-potion", "red-700", "hearts", "red-600"],
  ["Tidecaller", "icon", "lunar-wand", "blue-600", "waves", "teal-700"],
  ["Dreamer's Robe", "icon", "robe", "violet-600", "night-sleep", "blue-600"],
  [
    "Watcher's Ring",
    "icon",
    "ring",
    "amber-500",
    "semi-closed-eye",
    "violet-600",
  ],
  [
    "Spellbook Blade",
    "icon",
    "broadsword",
    "stone-800",
    "book-cover",
    "olive-600",
  ],
  ["Ring", "bare", "ring", "stone-800"],
  ["Wizard Staff", "bare", "wizard-staff", "teal-700"],
  ["Two-Handed Sword", "bare", "two-handed-sword", "stone-800"],
  ["Cloak", "bare", "cloak", "olive-600"],
  ["Belt Armor", "bare", "belt-armor", "stone-800"],
  ["Sacrificial Dagger", "bare", "sacrificial-dagger", "red-700"],
  ["Crystal Wand", "glow", "crystal-wand", "teal-700", undefined, "teal-700"],
  ["Potion Ball", "glow", "potion-ball", "lime-700", undefined, "amber-500"],
  ["Emerald", "sunburst", "emerald", "lime-700", undefined, "amber-500"],
  [
    "Standing Potion",
    "sunburst",
    "standing-potion",
    "blue-600",
    undefined,
    "blue-600",
  ],
  ["Nimbrew", "motes", "beer-stein", "amber-500", undefined, "red-700"],
  ["Orb Wand", "motes", "orb-wand", "violet-600", undefined, "violet-600"],
];

export const ITEM_ICON_MIX_FIXTURES = ICON_MIX.map(
  ([name, backdrop, icon, color, bgIcon, bgColor], index) => ({
    label: `${name} (${backdrop})`,
    item: createItem({
      id: fixtureId(index + 100),
      name,
      kind: "Wondrous item",
      rarity: "uncommon",
      imageIcon: icon,
      imageColor: color || undefined,
      imageBgIcon: bgIcon,
      imageBgColor: bgColor,
      imageBackdrop: backdrop,
    }),
  })
);

// One card per palette color, with just the foreground image.
export const ITEM_COLOR_FIXTURES = ITEM_COLOR_KEYS.map((color, index) => ({
  label: color,
  item: createItem({
    id: fixtureId(300 + index),
    name: color,
    kind: "Foreground color",
    imageIcon: "tiger",
    imageColor: color,
    imageBackdrop: "bare",
  }),
}));

// Values follow the official equipment tables and common homebrew phrasing.
export const ITEM_FIELD_FIXTURES: {
  label: string;
  item: Item;
}[] = [
  {
    label: "Weapon",
    item: createItem({
      id: fixtureId(200),
      name: "Moonlit Greatsword",
      kind: "Greatsword",
      rarity: "rare",
      imageIcon: "two-handed-sword",
      imageColor: "blue-600",
      imageBgColor: "blue-600",
      imageBackdrop: "glow",
      description:
        "In darkness the blade sheds dim light. **On crit:** the target is [[Blinded]] until the end of its next turn.",
      type: "weapon",
      damage: "2d6+STR slashing",
      cost: "1,200 gp",
      slots: 2,
    }),
  },
  {
    label: "Armor",
    item: createItem({
      id: fixtureId(201),
      name: "Mithril Chain Shirt",
      kind: "Mail armor",
      rarity: "uncommon",
      imageIcon: "chain-mail",
      imageColor: "olive-600",
      imageBackdrop: "bare",
      description:
        "Light as a cotton shirt. Mithril removes the STR requirement and can be worn under clothes.",
      type: "armor",
      defense: "9+DEX (max 2)",
      cost: "800 gp",
      slots: 1,
    }),
  },
  {
    label: "Shield",
    item: createItem({
      id: fixtureId(202),
      name: "Spiked Shield",
      kind: "Shield",
      rarity: "common",
      imageIcon: "spiked-shield",
      imageColor: "stone-800",
      imageBackdrop: "bare",
      description:
        "**Shield Bash.** Counts as a light weapon: 1d4+STR piercing.",
      type: "shield",
      defense: "+2",
      cost: "90 gp",
      slots: 1,
    }),
  },
  {
    label: "Item with uses",
    item: createItem({
      id: fixtureId(203),
      name: "Wand of Healing",
      kind: "Wand",
      rarity: "uncommon",
      imageIcon: "lunar-wand",
      imageColor: "teal-700",
      imageBgIcon: "hearts",
      imageBgColor: "red-600",
      imageBackdrop: "icon",
      description:
        "**Action, 1 use:** a creature within Range 3 heals 2d4+4 HP.",
      type: "consumable",
      charges: 3,
      cost: "250 gp",
    }),
  },
  {
    label: "Consumable",
    item: createItem({
      id: fixtureId(204),
      name: "Greater Healing Potion",
      kind: "Potion",
      rarity: "uncommon",
      imageIcon: "round-potion",
      imageColor: "red-700",
      imageBackdrop: "sunburst",
      imageBgColor: "amber-500",
      description: "**Action:** drink to heal 3d6+6 HP.",
      type: "consumable",
      cost: "150 gp",
    }),
  },
  {
    label: "No stats",
    item: createItem({
      id: fixtureId(205),
      name: "Ring of Trickery",
      kind: "Wondrous item",
      rarity: "common",
      imageIcon: "ring",
      imageColor: "stone-800",
      imageBackdrop: "bare",
      description:
        "You can cause a small object you're holding to become invisible for as long as you hold it in the hand wearing the ring.",
      type: "other",
    }),
  },
  {
    label: "Very rare with stats",
    item: createItem({
      id: fixtureId(206),
      name: "Staff of the Tempest",
      kind: "Staff",
      rarity: "very_rare",
      imageIcon: "orb-wand",
      imageColor: "violet-600",
      imageBgColor: "violet-600",
      imageBackdrop: "glow",
      description:
        "**Action, 1 use:** a storm erupts in a Range 4 area, dealing 4d8 lightning damage.",
      type: "consumable",
      damage: "4d8+INT lightning",
      charges: 3,
      cost: "5,000 gp",
      slots: 2,
    }),
  },
  {
    label: "Legendary with stats",
    item: createItem({
      id: fixtureId(207),
      name: "Dragonscale Plate",
      kind: "Plate armor",
      rarity: "legendary",
      imageIcon: "chain-mail",
      imageColor: "amber-500",
      imageBgColor: "amber-500",
      imageBackdrop: "glow",
      description:
        "You are immune to fire damage. **Reaction:** when hit by an attack, halve the damage.",
      type: "armor",
      defense: "15 (max 0)",
      cost: "20,000 gp",
      slots: 3,
    }),
  },
];
