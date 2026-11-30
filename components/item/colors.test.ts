import { describe, expect, it } from "vitest";
import { ITEM_COLOR_KEYS, resolveItemColor } from "./colors";

describe("resolveItemColor", () => {
  it("keeps every palette color as is", () => {
    for (const key of ITEM_COLOR_KEYS) expect(resolveItemColor(key)).toBe(key);
  });

  it.each([
    ["green-700", "lime-700"],
    ["amber-600", "amber-500"],
    ["yellow-600", "amber-500"],
    ["indigo-700", "blue-600"],
    ["stone-500", "olive-600"],
    ["slate-400", "olive-600"],
    ["amber-400", "amber-500"],
  ])("maps retired color %s to %s", (old, current) => {
    expect(resolveItemColor(old)).toBe(current);
    expect(ITEM_COLOR_KEYS).toContain(current);
  });

  it("ignores unknown colors", () => {
    expect(resolveItemColor("not-a-color")).toBeUndefined();
  });
});
