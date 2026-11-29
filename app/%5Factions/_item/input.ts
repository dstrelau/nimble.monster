import { z } from "zod";
import { ITEM_TYPES, RARITIES } from "@/lib/services/items";
import { isValidUUID } from "@/lib/utils/validation";

const uuid = z.string().refine(isValidUUID, "Invalid UUID");

export const itemInputSchema = z.object({
  name: z.string().trim().min(1, "Item name is required"),
  kind: z.string().optional(),
  description: z.string(),
  moreInfo: z.string().optional(),
  imageIcon: z.string().optional(),
  imageBgIcon: z.string().optional(),
  imageColor: z.string().optional(),
  imageBgColor: z.string().optional(),
  imageBackdrop: z.string().optional(),
  rarity: z.enum(RARITIES.map(({ value }) => value)).optional(),
  visibility: z.enum(["public", "private"]),
  type: z.enum(ITEM_TYPES.map(({ value }) => value)).optional(),
  damage: z.string().optional(),
  defense: z.string().optional(),
  charges: z.number().int().nonnegative().optional(),
  cost: z.string().optional(),
  slots: z.number().int().nonnegative().optional(),
});

export const createItemSchema = itemInputSchema.extend({
  remixedFromId: uuid.optional(),
});

export const updateItemSchema = z.object({
  id: uuid,
  input: itemInputSchema,
});
