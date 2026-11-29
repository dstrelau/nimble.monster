import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FieldGuideHome } from "./FieldGuideHome";

const stats = vi.hoisted(() => ({ monsters: 0, items: 0, creators: 0 }));

vi.mock("@/lib/services/discover", () => ({
  listDiscoverEntries: async () => [],
}));
vi.mock("@/lib/services/collections/queries", () => ({
  getMonsteryMondayBannerStats: async () => ({ ...stats }),
}));

afterEach(() => {
  cleanup();
  Object.assign(stats, { monsters: 0, items: 0, creators: 0 });
});

it("credits the artist and offers real destinations even without previews", async () => {
  render(await FieldGuideHome({ signedIn: false }));
  expect(
    screen.getByText(
      /Some artwork copyright Daniel F. Walthall, used with permission/
    )
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "CC BY 4.0 license" })
  ).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/");
  expect(
    screen.getByRole("link", { name: "Build an encounter" })
  ).toHaveAttribute("href", "/encounters/new");
  expect(
    screen.getByRole("link", { name: "Look up conditions" })
  ).toHaveAttribute("href", "/rules/conditions");
  expect(
    screen.getByRole("link", { name: "Share your creation" })
  ).toHaveAttribute("href", "/my/library");
  expect(screen.getByText("Sign in to publish.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
    "href",
    "/monstery-monday"
  );
});

it("rounds the banner's archive totals down", async () => {
  Object.assign(stats, { monsters: 599, items: 147, creators: 43 });
  render(await FieldGuideHome({ signedIn: true }));
  // Every number rounds down: 599 is not yet "over 600".
  expect(
    screen.getByText(
      "Over 590 themed monsters, 140 items, and more from 40 creators."
    )
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
    "href",
    "/monstery-monday"
  );
  expect(screen.queryByText("Sign in to publish.")).not.toBeInTheDocument();
});
