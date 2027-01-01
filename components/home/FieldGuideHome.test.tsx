import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FieldGuideHome } from "./FieldGuideHome";

vi.mock("@/lib/services/discover", () => ({
  listDiscoverEntries: async () => [],
}));

afterEach(cleanup);

it("offers real destinations even without previews", async () => {
  render(await FieldGuideHome({ signedIn: false }));
  expect(
    screen.getByRole("link", { name: "Build an encounter" })
  ).toHaveAttribute("href", "/encounters/new");
  expect(
    screen.getByRole("link", { name: "Look up conditions" })
  ).toHaveAttribute("href", "/rules/conditions");
  expect(
    screen.getByRole("button", { name: /Login to Create/ })
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Create" })
  ).not.toBeInTheDocument();
  const banner = within(
    screen.getByRole("region", { name: "Help keep Nexus free" })
  );
  expect(banner.getByRole("link", { name: "Toss a Coin" })).toHaveAttribute(
    "href",
    "/toss-a-coin"
  );
});

it("takes signed-in visitors to their library to create", async () => {
  render(await FieldGuideHome({ signedIn: true }));
  expect(screen.getByRole("link", { name: "Create" })).toHaveAttribute(
    "href",
    "/my/library"
  );
  expect(
    screen.queryByRole("button", { name: /Login to Create/ })
  ).not.toBeInTheDocument();
});
