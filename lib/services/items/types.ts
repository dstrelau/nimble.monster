import type { Award, Source, User } from "@/lib/types";

export const RARITIES = [
  { value: "unspecified", label: "Unspecified" },
  { value: "common", label: "Common" },
  { value: "uncommon", label: "Uncommon" },
  { value: "rare", label: "Rare" },
  { value: "very_rare", label: "Very Rare" },
  { value: "legendary", label: "Legendary" },
] as const;

export type ItemRarity = (typeof RARITIES)[number]["value"];
export type ItemRarityFilter = "all" | ItemRarity;

export const ITEM_TYPES = [
  { value: "unspecified", label: "Unspecified" },
  { value: "weapon", label: "Weapon" },
  { value: "armor", label: "Armor" },
  { value: "shield", label: "Shield" },
  { value: "consumable", label: "Consumable" },
  { value: "other", label: "Other" },
] as const;

export type ItemType = (typeof ITEM_TYPES)[number]["value"];

/** The numbers shown in the item card's stat band. */
export interface ItemStats {
  type?: ItemType;
  damage?: string;
  defense?: string;
  charges?: number;
  cost?: string;
  slots?: number;
}

export interface ItemMini {
  id: string;
  name: string;
  kind?: string;
  rarity: ItemRarity;
  visibility: "public" | "private";
  imageIcon?: string;
  imageBgIcon?: string;
  imageColor?: string;
  imageBgColor?: string;
  imageBackdrop?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Item extends ItemMini, ItemStats {
  likeCount?: number;
  description: string;
  moreInfo?: string;
  creator: User;
  source?: Source;
  awards?: Award[];
  remixedFromId?: string | null;
  remixedFrom?: { id: string; name: string; creator: User } | null;
}

export type ItemSortBy = "name" | "createdAt" | "likes";
export type ItemSortDirection = "asc" | "desc";

export const PaginateItemsSortOptions = [
  "createdAt",
  "-createdAt",
  "name",
  "-name",
  "-likes",
] as const;

export type PaginateItemsSortOption = (typeof PaginateItemsSortOptions)[number];

export interface PaginateItemsParams {
  cursor?: string;
  limit?: number;
  sort?: PaginateItemsSortOption;
  search?: string;
  rarity?: ItemRarityFilter;
  creatorId?: string;
  source?: string;
}

export interface SearchItemsParams {
  searchTerm?: string;
  rarity?: ItemRarityFilter;
  creatorId?: string;
  source?: string;
  sortBy?: ItemSortBy;
  sortDirection?: ItemSortDirection;
  limit?: number;
}

export interface CreateItemInput extends ItemStats {
  name: string;
  kind?: string;
  description: string;
  moreInfo?: string;
  imageIcon?: string;
  imageBgIcon?: string;
  imageColor?: string;
  imageBgColor?: string;
  imageBackdrop?: string;
  rarity?: ItemRarity;
  visibility: "public" | "private";
  remixedFromId?: string;
}

export interface UpdateItemInput extends ItemStats {
  name: string;
  kind?: string;
  description: string;
  moreInfo?: string;
  imageIcon?: string;
  imageBgIcon?: string;
  imageColor?: string;
  imageBgColor?: string;
  imageBackdrop?: string;
  rarity?: ItemRarity;
  visibility: "public" | "private";
}
