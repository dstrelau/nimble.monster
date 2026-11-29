import { describe, expect, it } from "vitest";
import type { Item } from "@/lib/services/items/types";
import { itemToMarkdown } from "./markdown";

const baseItem: Item = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  name: "Spiked Shield",
  kind: "Shield",
  rarity: "common",
  visibility: "public",
  description: "Counts as a light weapon.",
  creator: {
    id: "12345678-1234-1234-1234-1234567890ab",
    discordId: "user123",
    username: "testuser",
    displayName: "Test User",
  },
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("itemToMarkdown", () => {
  it("exports item stats in frontmatter and a stat line", () => {
    const markdown = itemToMarkdown({
      ...baseItem,
      type: "shield",
      defense: '+2 "spiked"',
      charges: 0,
      cost: "90 gp",
      slots: 1,
    });

    expect(markdown).toContain(
      [
        'kind: "Shield"',
        "rarity: common",
        "type: shield",
        'defense: "+2 \\"spiked\\""',
        "charges: 0",
        'cost: "90 gp"',
        "slots: 1",
        "visibility: public",
      ].join("\n")
    );
    expect(markdown).toContain(
      [
        "*Common Shield*",
        "",
        '**Type:** Shield | **Defense:** +2 "spiked" | **Charges:** 0 | **Cost:** 90 gp | **Slots:** 1',
        "",
        "Counts as a light weapon.",
      ].join("\n")
    );
  });

  it("omits stats an item does not have", () => {
    const markdown = itemToMarkdown({ ...baseItem, type: "unspecified" });

    expect(markdown).toContain("*Common Shield*\n\nCounts as a light weapon.");
    expect(markdown).not.toMatch(/^type:/m);
    expect(markdown).not.toContain("**Type:**");
  });
});
