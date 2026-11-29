import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Item } from "@/lib/services/items";
import { ItemMiniCard } from "./ItemMiniCard";

vi.mock("@/lib/hooks/useConditions", () => ({
  useConditions: () => ({ allConditions: [] }),
}));
vi.mock("@/components/EntityReactions", () => ({
  EntityReactions: () => null,
}));

afterEach(cleanup);

const item: Item = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Ring of Trickery",
  kind: "wondrous item",
  description: "First paragraph.\n\nSecond paragraph.",
  rarity: "very_rare",
  visibility: "public",
  imageIcon: "ring",
  creator: {
    id: "creator",
    discordId: "",
    username: "creator",
    displayName: "Creator",
  },
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

it("links the name and shows rarity, kind, art, and the description", () => {
  const { container } = render(<ItemMiniCard item={item} />);
  expect(
    screen.getByRole("link", { name: "Ring of Trickery" })
  ).toHaveAttribute(
    "href",
    expect.stringMatching(/^\/items\/ring-of-trickery-/)
  );
  expect(screen.getByText("Very Rare")).toBeInTheDocument();
  expect(screen.getByText("wondrous item")).toBeInTheDocument();
  expect(container.querySelector(".size-24")).toBeInTheDocument();
  expect(screen.getByText("Second paragraph.")).toBeInTheDocument();
});

it("shows More Info by default and drops it when trimmed", () => {
  const withMoreInfo = { ...item, moreInfo: "Only works at night." };
  const full = render(<ItemMiniCard item={withMoreInfo} />);
  expect(screen.getByText("Only works at night.")).toBeInTheDocument();
  expect(full.container.querySelector(".line-clamp-6")).toBeNull();
  cleanup();

  const { container } = render(
    <ItemMiniCard item={withMoreInfo} trimDescription />
  );
  expect(screen.queryByText("Only works at night.")).not.toBeInTheDocument();
  expect(container.querySelector(".line-clamp-6")).toHaveTextContent(
    "Second paragraph."
  );
});
