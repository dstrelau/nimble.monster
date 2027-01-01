import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Item } from "@/lib/services/items";
import type { User } from "@/lib/types";
import { getItemUrl } from "@/lib/utils/url";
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

  describe("remix attribution", () => {
    const original = {
      id: "00000000-0000-4000-8000-000000000004",
      name: "Ring of Truth",
      creator: {
        id: "original-creator",
        discordId: "1234",
        username: "original",
        displayName: "Original Author",
      },
    };
    const remix: Item = {
      id: "00000000-0000-4000-8000-000000000005",
      name: "Ring of Lies",
      description: "Description",
      rarity: "rare",
      visibility: "public",
      creator,
      remixedFrom: original,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };

    it("links the original item and its creator when they differ", () => {
      const { getByText, getByRole } = render(
        <Card item={remix} creator={creator} hideActions />
      );
      expect(getByText(/remixed from/)).toBeInTheDocument();
      expect(getByRole("link", { name: "Ring of Truth" })).toHaveAttribute(
        "href",
        getItemUrl(original)
      );
      expect(
        getByRole("link", { name: /Original Author$/ })
      ).toBeInTheDocument();
    });

    it("includes the original creator's opted-in tier in the accessible credit", () => {
      const { getByRole } = render(
        <Card
          item={{
            ...remix,
            remixedFrom: {
              ...original,
              creator: { ...original.creator, supporterBadge: "legendary" },
            },
          }}
          creator={creator}
          hideActions
        />
      );
      expect(
        getByRole("link", { name: /Original Author.*Legendary Supporter/ })
      ).toBeInTheDocument();
    });

    it("omits the creator when remixing your own item", () => {
      const { queryByText, getByText } = render(
        <Card
          item={{ ...remix, remixedFrom: { ...original, creator } }}
          creator={creator}
          hideActions
        />
      );
      expect(getByText("Ring of Truth")).toBeInTheDocument();
      expect(queryByText("Creator")).toBeNull();
    });

    it.each([
      ["compact", { compact: true }],
      ["noInteractive", { noInteractive: true }],
      ["selectable", { selectable: true }],
    ])("is hidden when %s", (_name, props) => {
      const { queryByText } = render(
        <Card item={remix} creator={creator} hideActions {...props} />
      );
      expect(queryByText(/remixed from/)).toBeNull();
    });
  });

  describe("layout", () => {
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

    it("puts the art after the title and trims on request", () => {
      const full = render(<Card item={item} creator={creator} hideActions />);
      const header = full.container.querySelector('[data-slot="card-header"]');
      const art = header?.querySelector(".size-24");
      expect(art).toBeInTheDocument();
      expect(header?.lastElementChild).toBe(art);
      expect(full.container.querySelector(".size-64")).toBeNull();
      expect(full.getByText("Only works at night.")).toBeInTheDocument();
      expect(full.container.querySelector(".line-clamp-6")).toBeNull();
      cleanup();

      const trimmed = render(
        <Card item={item} creator={creator} hideActions trimDescription />
      );
      expect(trimmed.queryByText("Only works at night.")).toBeNull();
      expect(
        trimmed.container.querySelector(".line-clamp-6")
      ).toHaveTextContent("Hide a small object.");
    });

    it("keeps the stacked print layout when compact", () => {
      const { container } = render(
        <Card item={item} creator={creator} hideActions compact />
      );
      expect(container.querySelector(".max-w-56")).toBeInTheDocument();
    });
  });
});
