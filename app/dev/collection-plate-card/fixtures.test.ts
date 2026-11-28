import { describe, expect, it } from "vitest";
import { getCollectionUrl } from "@/lib/utils/url";
import { PLATE_CARD_FIXTURES } from "./fixtures";

describe("collection plate card fixtures", () => {
  it("uses unique UUIDs, which the card needs to build its links", () => {
    const ids = PLATE_CARD_FIXTURES.map(({ collection }) => collection.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const { collection } of PLATE_CARD_FIXTURES) {
      expect(() => getCollectionUrl(collection)).not.toThrow();
    }
  });
});
