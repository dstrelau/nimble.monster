import type { MonsterArtwork } from "@/lib/monster-artwork";
import type {
  Ability,
  Action,
  Award,
  FamilyOverview,
  Source,
  User,
} from "@/lib/types";
import type { MonsterClassifications } from "./classifications";
import type { MonsterDamageInteractions } from "./damage-types";

export const SIZES = [
  {
    value: "tiny",
    label: "Tiny",
    description: "Fits in a pocket (many per space).",
  },
  {
    value: "small",
    label: "Small",
    description: "Fits in a backpack (2 per space).",
  },
  {
    value: "medium",
    label: "Medium",
    description: "Human-sized (1 per space).",
  },
  { value: "large", label: "Large", description: "Bear-sized (2×2 area)." },
  {
    value: "huge",
    label: "Huge",
    description: "Small house-sized (3×3 area).",
  },
  {
    value: "gargantuan",
    label: "Gargantuan",
    description: "Fortress or bigger (4×4+ area).",
  },
] as const;
export type MonsterSize = (typeof SIZES)[number]["value"];

export const MONSTER_LEVELS = [
  { value: 0, label: "-" },
  { value: -4, label: "1/4" },
  { value: -3, label: "1/3" },
  { value: -2, label: "1/2" },
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
  { value: 6, label: "6" },
  { value: 7, label: "7" },
  { value: 8, label: "8" },
  { value: 9, label: "9" },
  { value: 10, label: "10" },
  { value: 11, label: "11" },
  { value: 12, label: "12" },
  { value: 13, label: "13" },
  { value: 14, label: "14" },
  { value: 15, label: "15" },
  { value: 16, label: "16" },
  { value: 17, label: "17" },
  { value: 18, label: "18" },
  { value: 19, label: "19" },
  { value: 20, label: "20" },
  { value: 21, label: "21" },
  { value: 22, label: "22" },
  { value: 23, label: "23" },
  { value: 24, label: "24" },
  { value: 25, label: "25" },
  { value: 26, label: "26" },
  { value: 27, label: "27" },
  { value: 28, label: "28" },
  { value: 29, label: "29" },
  { value: 30, label: "30+" },
] as const;

export const LEGENDARY_MONSTER_LEVELS = MONSTER_LEVELS.filter(
  (level) => level.value > 0
);
export const ALL_MONSTER_LEVELS = MONSTER_LEVELS;

export const ARMORS = [
  { value: "none", label: "None" },
  { value: "medium", label: "Medium" },
  { value: "heavy", label: "Heavy" },
] as const;
export type MonsterArmor = (typeof ARMORS)[number]["value"];

export const MONSTER_ROLES = [
  { value: "ambusher", label: "Ambusher" },
  { value: "aoe", label: "AoE" },
  { value: "controller", label: "Controller" },
  { value: "defender", label: "Defender" },
  { value: "melee", label: "Melee" },
  { value: "ranged", label: "Ranged" },
  { value: "skirmisher", label: "Skirmisher" },
  { value: "striker", label: "Striker" },
  { value: "summoner", label: "Summoner" },
  { value: "support", label: "Support" },
] as const;
export type MonsterRole = (typeof MONSTER_ROLES)[number]["value"];

export const MonsterRoleOptions = [
  "ambusher",
  "aoe",
  "controller",
  "defender",
  "melee",
  "ranged",
  "skirmisher",
  "striker",
  "summoner",
  "support",
] as const;

interface BestiaryEntryMiniBase {
  id: string;
  level: string;
  levelInt: number;
  name: string;
  visibility: "public" | "private";
  createdAt: Date;
  isOfficial?: boolean;
}

export interface MonsterMini extends BestiaryEntryMiniBase {
  hazard: false;
  hp: number;
  hpPerHero?: number | null;
  kind?: string;
  legendary: boolean;
  /** True for a team ("legendary duo") stat block, which has members. */
  team?: boolean;
  minion: boolean;
  size: MonsterSize;
  armor: MonsterArmor;
  paperforgeId?: string;
  customArtwork?: MonsterArtwork | null;
  role?: MonsterRole | null;
}

export interface HazardMini extends BestiaryEntryMiniBase {
  hazard: true;
  hp?: number;
}

export type CreatureMonsterMini = MonsterMini;

/** A deliberately mixed, strictly discriminated bestiary result. */
export type BestiaryEntryMini = HazardMini | CreatureMonsterMini;

// A single member of a "team" (legendary duo) stat block. Each member carries
// its own combat stats and abilities/actions; the shared name, level, kind,
// bloodied, last stand, and team-wide abilities live on the parent Monster.
export interface MonsterTeamMember {
  id: string;
  name: string;
  paperforgeId?: string;
  customArtwork?: MonsterArtwork | null;
  hp: number;
  hpPerHero?: number | null;
  armor: MonsterArmor;
  size: MonsterSize;
  saves?: string;
  actionPreface?: string;
  abilities: Ability[];
  actions: Action[];
}

interface BestiaryEntryBase {
  likeCount?: number;
  abilities: Ability[];
  actions: Action[];
  actionPreface: string;
  moreInfo?: string;
  mild_encounter?: string;
  spicy_encounter?: string;
  creator: User;
  source?: Source;
  awards?: Award[];
  updatedAt: Date;
  imageUrl?: string;
  remixedFromId?: string | null;
  remixedFrom?:
    | (
        | {
            id: string;
            name: string;
            hazard: false;
            creator: User;
          }
        | {
            id: string;
            name: string;
            hazard: true;
            creator: User;
          }
      )
    | null;
  isOfficial?: boolean;
}

export interface Monster
  extends MonsterMini,
    BestiaryEntryBase,
    MonsterClassifications,
    MonsterDamageInteractions {
  families: FamilyOverview[];
  members?: MonsterTeamMember[];
  sourceEdition?: string | null;
  sourcePage?: number | null;
  saves?: string;
  bloodied?: string;
  lastStand?: string;
  speed: number;
  fly: number;
  swim: number;
  climb: number;
  teleport: number;
  burrow: number;
  size: MonsterSize;
}

export interface Hazard extends HazardMini, BestiaryEntryBase {
  hazard: true;
}

export type CreatureMonster = Monster;

/** Full record for code that intentionally handles both creatures and hazards. */
export type BestiaryEntry = Hazard | CreatureMonster;

/** Storage-shaped state used only by the shared creature/hazard editor UI. */
export type MonsterFormState = Omit<Monster, "hazard"> & { hazard: boolean };

export const MonsterTypeOptions = [
  "all",
  "standard",
  "legendary",
  "minion",
  "teams",
  "hazard",
] as const;
export type MonsterTypeOption = (typeof MonsterTypeOptions)[number];
export const CreatureTypeOptions = [
  "all",
  "standard",
  "legendary",
  "minion",
  "teams",
] as const;
export type CreatureTypeOption = (typeof CreatureTypeOptions)[number];

export const PaginateMonstersSortOptions = [
  "createdAt",
  "-createdAt",
  "level",
  "-level",
  "name",
  "-name",
  "-likes",
] as const;
export type PaginateMonstersSortOption =
  (typeof PaginateMonstersSortOptions)[number];

export interface CreateMonsterInput
  extends MonsterClassifications,
    MonsterDamageInteractions {
  name: string;
  kind?: string;
  level: string;
  levelInt: number;
  hp: number;
  hpPerHero?: number | null;
  armor: MonsterArmor | "";
  size: MonsterSize;
  speed: number;
  fly: number;
  swim: number;
  climb: number;
  burrow: number;
  teleport: number;
  families?: { id: string }[];
  actions: Action[];
  abilities: Ability[];
  members?: MonsterTeamMember[];
  actionPreface: string;
  moreInfo?: string;
  mild_encounter?: string;
  spicy_encounter?: string;
  visibility: "public" | "private";
  legendary?: boolean;
  minion?: boolean;
  bloodied?: string;
  lastStand?: string;
  saves?: string[];
  role?: MonsterRole | null;
  paperforgeId?: string | null;
  customArtwork?: MonsterArtwork | null;
  remixedFromId?: string;
}

export interface OfficialMonsterInput extends CreateMonsterInput {
  sourceId?: string;
  sourceEdition?: string | null;
  sourcePage?: number | null;
}

export interface UpdateMonsterInput
  extends MonsterClassifications,
    MonsterDamageInteractions {
  id: string;
  name: string;
  level: string;
  levelInt: number;
  hp: number;
  hpPerHero?: number | null;
  armor: MonsterArmor;
  size: MonsterSize;
  speed: number;
  fly?: number;
  swim?: number;
  climb?: number;
  teleport?: number;
  burrow?: number;
  actions: Action[];
  abilities: Ability[];
  members?: MonsterTeamMember[];
  legendary: boolean;
  minion: boolean;
  bloodied: string;
  lastStand: string;
  saves: string[];
  kind: string;
  visibility: "public" | "private";
  actionPreface: string;
  moreInfo: string;
  mild_encounter?: string;
  spicy_encounter?: string;
  families?: { id: string }[];
  role?: MonsterRole | null;
  paperforgeId?: string | null;
  customArtwork?: MonsterArtwork | null;
}

export interface CreateHazardInput {
  name: string;
  level: string;
  levelInt: number;
  hp?: number;
  actions: Action[];
  abilities: Ability[];
  actionPreface: string;
  moreInfo?: string;
  mild_encounter?: string;
  spicy_encounter?: string;
  visibility: "public" | "private";
  remixedFromId?: string;
}

export interface UpdateHazardInput extends CreateHazardInput {
  id: string;
  moreInfo: string;
}
