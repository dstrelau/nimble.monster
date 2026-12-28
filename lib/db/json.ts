import type { Ability, Action } from "@/lib/types";

export const parseJsonField = <T>(value: unknown): T[] => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const toAbilitiesFromRow = (value: unknown): Ability[] =>
  parseJsonField<Omit<Ability, "id">>(value).map(({ name, description }) => ({
    name,
    description,
    id: crypto.randomUUID(),
  }));

export const toActionsFromRow = (value: unknown): Action[] =>
  parseJsonField<Omit<Action, "id">>(value).map((action) => ({
    ...action,
    id: crypto.randomUUID(),
  }));
