import type { LucideIcon } from "lucide-react";
import {
  Award,
  BookOpen,
  BookUser,
  Box,
  CircleUserRound,
  Drama,
  HandFist,
  HeartHandshake,
  Map as MapIcon,
  NotebookPen,
  Scroll,
  Shield,
  Sparkles,
  Swords,
  Table2,
  TriangleAlert,
  Users,
  WandSparkles,
} from "lucide-react";
import { Goblin } from "@/components/icons/goblin";
import type { MyLibraryCounts } from "@/lib/db/my-library";
import { deslugify } from "@/lib/utils/slug";

export const ENTITY_TYPES = [
  "monster",
  "item",
  "companion",
  "family",
  "collection",
  "school",
  "class",
  "subclass",
  "ancestry",
  "background",
  "rule",
  "adventure",
  "encounter",
  "table",
  "award",
  "user",
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export function isEntityType(value: string): value is EntityType {
  return ENTITY_TYPES.some((type) => type === value);
}

export interface EntityReference {
  id: string;
  name: string;
  type: EntityType;
  href?: string;
  /** User references only. */
  imageUrl?: string;
}

export interface EntityReferenceRequest {
  type: EntityType;
  id: string;
}

export const ENTITY_REFERENCE_BATCH_SIZE = 50;

// Awards and users are addressed by slug and username, never by UUID.
export function isSlugEntityType(type: EntityType): type is "award" | "user" {
  return type === "award" || type === "user";
}

export function normalizeEntityReferenceId(
  type: EntityType,
  id: string
): string {
  if (isSlugEntityType(type)) return id.toLowerCase();
  return deslugify(id)?.toLowerCase() ?? id;
}

export const ENTITY_TYPE_ICONS: Record<EntityType, LucideIcon> = {
  monster: Goblin,
  item: Shield,
  companion: HeartHandshake,
  family: Users,
  collection: Box,
  school: WandSparkles,
  class: BookUser,
  subclass: HandFist,
  ancestry: Scroll,
  background: Drama,
  rule: NotebookPen,
  adventure: MapIcon,
  encounter: Swords,
  table: Table2,
  award: Award,
  user: CircleUserRound,
};

export const ENTITY_TYPE_PATHS: Record<EntityType, string> = {
  monster: "monsters",
  item: "items",
  companion: "companions",
  family: "families",
  collection: "collections",
  school: "spell-schools",
  class: "classes",
  subclass: "subclasses",
  ancestry: "ancestries",
  background: "backgrounds",
  rule: "custom-rules",
  adventure: "adventures",
  encounter: "encounters",
  table: "tables",
  award: "awards",
  user: "u",
};

export type SiteNavigationItemKey =
  | "monsters"
  | "hazards"
  | "companions"
  | "ancestries"
  | "backgrounds"
  | "classes"
  | "subclasses"
  | "spell-schools"
  | "items"
  | "adventures"
  | "encounters"
  | "rules"
  | "random-tables";

export interface SiteNavigationItem {
  key: SiteNavigationItemKey;
  label: string;
  icon: LucideIcon;
}

export interface SiteNavigationGroup {
  id: "bestiary" | "heroes" | "gear" | "play";
  label: string;
  items: SiteNavigationItem[];
}

export const SITE_NAVIGATION_GROUPS: SiteNavigationGroup[] = [
  {
    id: "bestiary",
    label: "Bestiary",
    items: [
      {
        key: "monsters",
        label: "Monsters",
        icon: ENTITY_TYPE_ICONS.monster,
      },
      { key: "hazards", label: "Hazards", icon: TriangleAlert },
      {
        key: "companions",
        label: "Companions",
        icon: ENTITY_TYPE_ICONS.companion,
      },
    ],
  },
  {
    id: "heroes",
    label: "Heroes",
    items: [
      {
        key: "ancestries",
        label: "Ancestries",
        icon: ENTITY_TYPE_ICONS.ancestry,
      },
      {
        key: "backgrounds",
        label: "Backgrounds",
        icon: ENTITY_TYPE_ICONS.background,
      },
      {
        key: "classes",
        label: "Classes",
        icon: ENTITY_TYPE_ICONS.class,
      },
      {
        key: "subclasses",
        label: "Subclasses",
        icon: ENTITY_TYPE_ICONS.subclass,
      },
      {
        key: "spell-schools",
        label: "Spells",
        icon: ENTITY_TYPE_ICONS.school,
      },
    ],
  },
  {
    id: "gear",
    label: "Gear",
    items: [{ key: "items", label: "Items", icon: ENTITY_TYPE_ICONS.item }],
  },
  {
    id: "play",
    label: "Play",
    items: [
      { key: "adventures", label: "Adventures", icon: MapIcon },
      { key: "encounters", label: "Encounters", icon: Swords },
      { key: "rules", label: "Rules", icon: BookOpen },
      { key: "random-tables", label: "Reference Tables", icon: Table2 },
    ],
  },
];

export interface MyLibraryItem {
  href: string;
  label: string;
  icon: LucideIcon;
  key: keyof MyLibraryCounts;
}

export const MY_LIBRARY_GROUPS: {
  label?: string;
  items: MyLibraryItem[];
}[] = [
  ...SITE_NAVIGATION_GROUPS.map((group) => {
    const items = group.items
      .filter((item) => item.key !== "random-tables")
      .map((item): MyLibraryItem => {
        if (item.key === "rules") {
          return {
            href: "/my/rules",
            label: "Custom Rules",
            icon: NotebookPen,
            key: "rules",
          };
        }

        return {
          href: `/my/${item.key}`,
          label: item.label,
          icon: item.icon,
          key: item.key,
        };
      });
    const familyItem: MyLibraryItem = {
      href: "/my/families",
      label: "Families",
      icon: ENTITY_TYPE_ICONS.family,
      key: "families",
    };

    return {
      label: group.label,
      items:
        group.id === "bestiary"
          ? [...items.slice(0, 2), familyItem, ...items.slice(2)]
          : items,
    };
  }),
  {
    items: [
      {
        href: "/my/collections",
        label: "Collections",
        icon: ENTITY_TYPE_ICONS.collection,
        key: "collections",
      },
    ],
  },
];

export const MY_LIBRARY_ITEMS = MY_LIBRARY_GROUPS.flatMap(
  (group) => group.items
);

/** Library sections shown only to the owner, appended to the Play group. */
export const MY_LIBRARY_PRIVATE_ITEMS: MyLibraryItem[] = [
  {
    href: "/my/tables",
    label: "Reference Tables",
    icon: Table2,
    key: "random-tables",
  },
  {
    href: "/my/conditions",
    label: "Conditions",
    icon: Sparkles,
    key: "conditions",
  },
];
