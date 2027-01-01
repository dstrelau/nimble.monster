import type { CustomRule, CustomRuleMini } from "@/lib/db/custom-rule";
import type { Ancestry, AncestryMini } from "@/lib/services/ancestries/types";
import type {
  Background,
  BackgroundMini,
} from "@/lib/services/backgrounds/types";
import type { Item, ItemMini } from "@/lib/services/items";
import type {
  BestiaryEntry,
  BestiaryEntryMini,
  Monster,
  MonsterSize,
} from "@/lib/services/monsters";
import type { SupporterStyle } from "@/lib/support";
import type { AttackMetadata } from "@/lib/types/attack";

export const CollectionVisibility = {
  PUBLIC: "public",
  PRIVATE: "private",
  SECRET: "secret",
} as const;

export const ValidCollectionVisibilities = [
  CollectionVisibility.PUBLIC,
  CollectionVisibility.PRIVATE,
] as const;
export type CollectionVisibilityType =
  (typeof ValidCollectionVisibilities)[number];

export const ValidCollectionDisplayOrders = ["alphabetical", "type"] as const;
export type CollectionDisplayOrderType =
  (typeof ValidCollectionDisplayOrders)[number];

export const TAILWIND_COLORS = [
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
] as const;

export const COLOR_VARIANTS = [200, 400, 600] as const;

export type TailwindColor = (typeof TAILWIND_COLORS)[number];
export type ColorVariant = (typeof COLOR_VARIANTS)[number];

export const FAMILY_VISIBILITY = [
  { value: "public", label: "Public" },
  { value: "secret", label: "Secret" },
  { value: "private", label: "Private" },
] as const;
export type FamilyVisibility = (typeof FAMILY_VISIBILITY)[number]["value"];

export interface FamilyOverview {
  id: string;
  name: string;
  description?: string;
  abilities: Ability[];
  visibility?: FamilyVisibility;
  monsterCount?: number;
  creatorId: string;
  creator: User;
}

export interface Family extends FamilyOverview {
  monsters: Monster[];
}

export const COMPANION_STATS = [
  { value: "STR+", label: "STR+" },
  { value: "DEX+", label: "DEX+" },
  { value: "CON+", label: "CON+" },
  { value: "INT+", label: "INT+" },
  { value: "WIS+", label: "WIS+" },
  { value: "WIL+", label: "WIL+" },
  { value: "CHA+", label: "CHA+" },
] as const;
export type CompanionStat = (typeof COMPANION_STATS)[number]["value"];

export interface CompanionMini {
  id: string;
  name: string;
  hp_per_level: string;
  wounds: number;
  visibility: "public" | "private";
}

export interface Companion extends CompanionMini {
  kind: string;
  class: string;
  size: MonsterSize;
  likeCount?: number;
  saves: string;
  abilities: Ability[];
  actions: Action[];
  actionPreface: string;
  dyingRule: string;
  moreInfo?: string;
  creator: User;
  source?: Source;
  awards?: Award[];
  updatedAt: Date;
  imageUrl?: string;
  paperforgeId?: string;
}

export interface Condition {
  id: string;
  name: string;
  description: string;
  official: boolean;
}

export interface Ability {
  id: string;
  name: string;
  description: string;
}

export interface Action extends AttackMetadata {
  id: string;
  name: string;
  damage?: string;
  range?: string;
  description?: string;
}

export interface Collection extends CollectionOverview {
  monsters: BestiaryEntry[];
  items: Item[];
  companions: Companion[];
  ancestries: Ancestry[];
  backgrounds: Background[];
  subclasses: Subclass[];
  spellSchools: SpellSchool[];
  classes: Class[];
  customRules: CustomRule[];
  randomTables: RandomTable[];
}

export interface CollectionOverview {
  id: string;
  creator: User;
  likeCount?: number;
  // Creators of the collection's public entities; only loaded for featured
  // collections.
  contributors?: User[];
  description?: string;
  legendaryCount: number;
  monsters: BestiaryEntryMini[];
  name: string;
  standardCount: number;
  items: ItemMini[];
  itemCount: number;
  companions: CompanionMini[];
  ancestries: AncestryMini[];
  backgrounds: BackgroundMini[];
  subclasses: SubclassMini[];
  spellSchools: SpellSchoolMini[];
  classes: ClassMini[];
  customRules: CustomRuleMini[];
  randomTables: RandomTableMini[];
  visibility: CollectionVisibilityType;
  // Missing means type; only loaded where a collection is displayed.
  displayOrder?: CollectionDisplayOrderType;
  createdAt?: Date;
}

export interface EncounterMonsterEntry {
  monster: BestiaryEntryMini;
  quantity: number;
  isPerHero: boolean;
  heroesPerMonster?: number;
}

export interface EncounterOverview {
  id: string;
  creator: User;
  name: string;
  likeCount?: number;
  description?: string;
  visibility: CollectionVisibilityType;
  heroCount: number;
  heroLevel: number;
  monsters: EncounterMonsterEntry[];
  createdAt?: Date;
}

export interface EncounterMonsterEntryFull {
  monster: BestiaryEntry;
  quantity: number;
  isPerHero: boolean;
  heroesPerMonster?: number;
}

export interface Encounter extends Omit<EncounterOverview, "monsters"> {
  monsters: EncounterMonsterEntryFull[];
  unavailableMonsterIds?: string[];
}

export interface SubtableColumn {
  id: string;
  name: string;
}

export interface SubtableRow {
  id?: string;
  cells: Record<string, string>;
}

export interface Subtable {
  id?: string;
  title: string;
  columns: SubtableColumn[];
  rows: SubtableRow[];
}

export interface RandomTableMini {
  id: string;
  name: string;
  visibility: CollectionVisibilityType;
  creator: User;
}

export interface RandomTable extends RandomTableMini {
  source?: Source;
  description?: string;
  subtables: Subtable[];
  createdAt?: Date;
}

export const UNKNOWN_USER: User = {
  id: "",
  discordId: "",
  username: "",
  displayName: "",
  imageUrl: "",
};

export interface User extends SupporterStyle {
  id: string;
  discordId: string;
  username: string;
  displayName: string;
  imageUrl?: string;
  bannerDismissed?: boolean;
}

export const SUBCLASS_VISIBILITY = [
  { value: "public", label: "Public" },
  { value: "private", label: "Private" },
] as const;
export type SubclassVisibility = (typeof SUBCLASS_VISIBILITY)[number]["value"];

export const SUBCLASS_CLASSES = [
  { value: "Artificer", label: "Artificer" },
  { value: "Berserker", label: "Berserker" },
  { value: "The Cheat", label: "Cheat, The" },
  { value: "Commander", label: "Commander" },
  { value: "Hexbinder", label: "Hexbinder" },
  { value: "Hunter", label: "Hunter" },
  { value: "Mage", label: "Mage" },
  { value: "Oathsworn", label: "Oathsworn" },
  { value: "Shadowmancer", label: "Shadowmancer" },
  { value: "Shepherd", label: "Shepherd" },
  { value: "Songweaver", label: "Songweaver" },
  { value: "Stormshifter", label: "Stormshifter" },
  { value: "Zephyr", label: "Zephyr" },
] as const;
export type SubclassClass = (typeof SUBCLASS_CLASSES)[number]["value"];

export const SUBCLASS_NAME_PREFIXES: Record<SubclassClass, string> = {
  Artificer: "",
  Berserker: "Path of the",
  "The Cheat": "Tools of the",
  Commander: "Champion of the",
  Hexbinder: "Coven of",
  Hunter: "Keeper of the",
  Mage: "Invoker of",
  Oathsworn: "Oath of",
  Shadowmancer: "Pact of the",
  Shepherd: "Luminary of",
  Songweaver: "Herald of",
  Stormshifter: "Circle of",
  Zephyr: "Way of",
};

export interface SubclassAbility {
  id: string;
  name: string;
  description: string;
}

export interface SubclassLevel {
  level: number;
  abilities: SubclassAbility[];
}

export interface SubclassMini {
  id: string;
  name: string;
  classId?: string | null;
  className: string;
  namePreface?: string;
  tagline?: string;
  visibility: SubclassVisibility;
  createdAt: Date;
  likeCount?: number;
}

export interface Subclass extends SubclassMini {
  description?: string;
  levels: SubclassLevel[];
  abilityLists: ClassAbilityList[];
  creator: User;
  source?: Source;
  awards?: Award[];
  updatedAt: Date;
}

export interface SubclassAbilityDb {
  id: string;
  subclassId: string;
  level: number;
  name: string;
  description: string;
  orderIndex: number;
}

export type SubclassSortOption =
  | "name-asc"
  | "name-desc"
  | "created-asc"
  | "created-desc"
  | "likes-desc";

export const CLASS_VISIBILITY = [
  { value: "public", label: "Public" },
  { value: "private", label: "Private" },
] as const;
export type ClassVisibility = (typeof CLASS_VISIBILITY)[number]["value"];

export const HIT_DIE_SIZES = ["d4", "d6", "d8", "d10", "d12", "d20"] as const;
export type HitDieSize = (typeof HIT_DIE_SIZES)[number];

export const STAT_TYPES = ["STR", "DEX", "INT", "WIL"] as const;
export type StatType = (typeof STAT_TYPES)[number];

export const ARMOR_TYPES = [
  "cloth",
  "leather",
  "mail",
  "plate",
  "shields",
] as const;
export type ArmorType = (typeof ARMOR_TYPES)[number];

export type WeaponSpec =
  | { kind: "blade" | "stave" | "wand" }
  | { type: "STR" | "DEX" }
  | { range: "melee" | "ranged" };

export interface ClassAbility {
  id: string;
  name: string;
  description: string;
}

export interface ClassLevel {
  level: number;
  abilities: ClassAbility[];
}

export interface ClassAbilityItem {
  id: string;
  name: string;
  description: string;
}

export interface ClassAbilityList {
  id: string;
  name: string;
  description: string;
  characterClass?: string;
  items: ClassAbilityItem[];
  creator: User;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassAbilityListMini {
  id: string;
  name: string;
  description: string;
  characterClass?: string;
  createdAt: Date;
}

export interface ClassMini {
  id: string;
  name: string;
  subclassNamePreface: string;
  visibility: ClassVisibility;
  createdAt: Date;
  likeCount?: number;
}

export interface Class extends ClassMini {
  description: string;
  keyStats: StatType[];
  hitDie: HitDieSize;
  startingHp: number;
  saves: Record<StatType, number>;
  armor: ArmorType[];
  weapons: WeaponSpec[];
  startingGear: string[];
  levels: ClassLevel[];
  abilityLists: ClassAbilityList[];
  creator: User;
  source?: Source;
  awards?: Award[];
  updatedAt: Date;
}

export interface ClassAbilityDb {
  id: string;
  classId: string;
  level: number;
  name: string;
  description: string;
  orderIndex: number;
}

export interface ClassAbilityListDb {
  id: string;
  name: string;
  description: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassAbilityItemDb {
  id: string;
  classAbilityListId: string;
  name: string;
  description: string;
  orderIndex: number;
}

export type ClassSortOption =
  | "name-asc"
  | "name-desc"
  | "created-asc"
  | "created-desc"
  | "likes-desc";

export type SpellSchoolVisibility = "public" | "private";

export type SpellTarget =
  | { type: "self" }
  | {
      type: "single" | "single+" | "multi" | "special";
      kind: "range" | "reach";
      distance?: number;
    }
  | {
      type: "aoe";
      kind: "range" | "reach" | "line" | "cone";
      distance?: number;
    };

export interface SpellMini {
  id: string;
  name: string;
  tier: number;
  version?: number;
  actions: number;
  target?: SpellTarget;
  utility?: boolean;
}

export interface Spell extends SpellMini {
  schoolId: string;
  reaction: boolean;
  damage?: string;
  description?: string;
  highLevels?: string;
  concentration?: string;
  upcast?: string;
  createdAt: Date;
  updatedAt: Date;
  school?: SpellSchool;
}

export interface SpellSchoolMini {
  id: string;
  name: string;
  visibility: SpellSchoolVisibility;
  spellCount?: number;
  imageIcon?: string;
  imageColor?: string;
  createdAt: Date;
  likeCount?: number;
}

export interface SpellSchool extends SpellSchoolMini {
  description?: string;
  spells: Spell[];
  creator: User;
  source?: Source;
  awards?: Award[];
  updatedAt: Date;
}

export type SpellSchoolSortOption =
  | "name-asc"
  | "name-desc"
  | "created-asc"
  | "created-desc"
  | "likes-desc";

export interface Source {
  id: string;
  name: string;
  license: string;
  link: string;
  abbreviation: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Award {
  id: string;
  slug: string;
  name: string;
  abbreviation: string;
  description?: string | null;
  url: string;
  color: string;
  icon: string;
  createdAt: Date;
  updatedAt: Date;
}
