import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeatureFlagsProvider } from "@/lib/contexts/FeatureFlagsContext";
import type { Item } from "@/lib/services/items";
import type { User } from "@/lib/types";
import { Card } from "./Card";

const cardFooterLayoutMock = vi.hoisted(() => vi.fn((_props: unknown) => null));

vi.mock("@/lib/hooks/useConditions", () => ({
  useConditions: () => ({ allConditions: [] }),
}));

vi.mock("@/components/EntityReactions", () => ({
  EntityReactions: () => null,
}));

vi.mock("@/components/shared/CardFooterLayout", () => ({
  CardFooterLayout: cardFooterLayoutMock,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const creator: User = {
  id: "creator",
  discordId: "",
  username: "creator",
  displayName: "Creator",
};

describe("Item Card", () => {
  it("preserves paragraph breaks in the description", () => {
    const item: Item = {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Instruction Manual",
      description: "First paragraph.\n\nSecond paragraph.",
      rarity: "common",
      visibility: "public",
      creator,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };

    const { container } = render(
      <Card item={item} creator={creator} link={false} hideActions />
    );

    const formattedText = container.querySelector(".formatted-text");
    const paragraphs = formattedText?.querySelectorAll("p");

    expect(formattedText).not.toHaveClass("formatted-text--inline");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs?.[0]).toHaveTextContent("First paragraph.");
    expect(paragraphs?.[1]).toHaveTextContent("Second paragraph.");
  });

  it("preserves the regular image proportions and rarity details when compact", () => {
    const item: Item = {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Legendary Relic",
      description: "Description",
      rarity: "legendary",
      visibility: "public",
      imageIcon: "game-icons:relic-blade",
      creator,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };

    const { container } = render(
      <Card item={item} creator={creator} link={false} hideActions compact />
    );

    const card = container.querySelector('[data-slot="card"]');
    expect(card).toHaveAttribute("data-rarity", "legendary");
    expect(container.querySelector(".max-w-56")).toBeInTheDocument();
    expect(container.querySelector('[class~="h-1/2"]')).toBeInTheDocument();
    expect(container.querySelector('[class~="w-1/2"]')).toBeInTheDocument();
    expect(cardFooterLayoutMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ attributionSize: "print" })
    );
  });

  describe("item-card-redesign", () => {
    const item: Item = {
      id: "00000000-0000-4000-8000-000000000003",
      name: "Ring of Trickery",
      description: "Hide a small object.",
      moreInfo: "Only works at night.",
      rarity: "rare",
      visibility: "public",
      imageIcon: "ring",
      imageBackdrop: "bare",
      creator,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };

    it("ignores trimDescription without the flag", () => {
      const { container, getByText } = render(
        <Card item={item} creator={creator} hideActions trimDescription />
      );
      expect(container.querySelector(".size-64")).toBeInTheDocument();
      expect(container.querySelector(".line-clamp-6")).toBeNull();
      expect(getByText("Only works at night.")).toBeInTheDocument();
    });

    it("puts the art after the title and trims on request", () => {
      const renderCard = (trimDescription: boolean) =>
        render(
          <FeatureFlagsProvider enabledFeatures={["item-card-redesign"]}>
            <Card
              item={item}
              creator={creator}
              hideActions
              trimDescription={trimDescription}
            />
          </FeatureFlagsProvider>
        );

      const full = renderCard(false);
      const header = full.container.querySelector('[data-slot="card-header"]');
      const art = header?.querySelector(".size-24");
      expect(art).toBeInTheDocument();
      expect(header?.lastElementChild).toBe(art);
      expect(full.container.querySelector(".size-64")).toBeNull();
      expect(full.getByText("Only works at night.")).toBeInTheDocument();
      expect(full.container.querySelector(".line-clamp-6")).toBeNull();
      cleanup();

      const trimmed = renderCard(true);
      expect(trimmed.queryByText("Only works at night.")).toBeNull();
      expect(
        trimmed.container.querySelector(".line-clamp-6")
      ).toHaveTextContent("Hide a small object.");
    });

    it("keeps the stacked print layout when compact", () => {
      const { container } = render(
        <FeatureFlagsProvider enabledFeatures={["item-card-redesign"]}>
          <Card item={item} creator={creator} hideActions compact />
        </FeatureFlagsProvider>
      );
      expect(container.querySelector(".max-w-56")).toBeInTheDocument();
    });
  });
});
