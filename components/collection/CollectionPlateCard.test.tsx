import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HazardMini, MonsterMini } from "@/lib/services/monsters";
import type { CollectionOverview, SpellSchoolMini } from "@/lib/types";

vi.mock("@/components/EntityReactions", () => ({
  EntityReactions: () => null,
}));
vi.mock("@/components/icons/GameIcon", () => ({ GameIcon: () => null }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ data: null }) }));
vi.mock("@/lib/hooks/useConditions", () => ({
  useConditions: () => ({ allConditions: [] }),
}));

import { FeatureFlagsProvider } from "@/lib/contexts/FeatureFlagsContext";
import { CollectionCard } from "./CollectionCard";
import { CollectionPlateCard } from "./CollectionPlateCard";

afterEach(cleanup);

const createdAt = new Date("2026-10-20T00:00:00Z");

const monster = (id: string, name: string, levelInt: number): MonsterMini => ({
  id: `00000000-0000-4000-8000-00000000000${id}`,
  name,
  level: String(levelInt),
  levelInt,
  visibility: "public",
  createdAt,
  hazard: false,
  hp: 10,
  legendary: false,
  minion: false,
  size: "medium",
  armor: "none",
});

const hazard: HazardMini = {
  id: "00000000-0000-4000-8000-000000000009",
  name: "Glyph of Warning",
  level: "2",
  levelInt: 2,
  visibility: "public",
  createdAt,
  hazard: true,
};

const school: SpellSchoolMini = {
  id: "00000000-0000-4000-8000-00000000000a",
  name: "Acid",
  visibility: "public",
  spellCount: 10,
  createdAt,
};

const collection = (
  name: string,
  overrides: Partial<CollectionOverview> = {}
): CollectionOverview => ({
  id: "0000aaaa-2bc3-44bb-a9e7-000000000095",
  name,
  creator: {
    id: "u1",
    discordId: "d1",
    username: "sanity",
    displayName: "Sanity",
  },
  visibility: "public",
  legendaryCount: 0,
  standardCount: 0,
  monsters: [],
  items: [],
  itemCount: 0,
  companions: [],
  ancestries: [],
  backgrounds: [],
  subclasses: [],
  spellSchools: [],
  classes: [],
  customRules: [],
  randomTables: [],
  ...overrides,
});

describe("CollectionPlateCard", () => {
  it("splits a weekly name and counts hazards apart from monsters", () => {
    render(
      <CollectionPlateCard
        collection={collection("Monstery Monday Week 95 - Contrast", {
          monsters: [
            monster("1", "Duo", 1),
            monster("2", "Black Knight", 6),
            hazard,
          ],
          spellSchools: [school],
        })}
      />
    );

    expect(screen.getByText("Week 95")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Contrast" })).toBeTruthy();
    const counts = screen.getByRole("list", { name: "Contents" });
    expect(
      within(counts)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(["2 monsters", "1 hazard", "1 spell school"]);
    expect(screen.getByText("10 spells")).toBeTruthy();
  });

  it("shows a legendary monster's level with a crown", () => {
    render(
      <CollectionPlateCard
        collection={collection("Monstery Monday Week 95 - Contrast", {
          monsters: [{ ...monster("1", "Dragon", 4), legendary: true }],
        })}
      />
    );

    const row = screen.getByText("Dragon").closest("li");
    expect(row?.textContent).toContain("Lvl 4");
    expect(within(row as HTMLElement).getByLabelText("Legendary")).toBeTruthy();
    expect(screen.queryByText("Legendary")).toBeNull();
  });

  it("shows a team's level with the team icon instead of a crown", () => {
    render(
      <CollectionPlateCard
        collection={collection("Monstery Monday Week 95 - Contrast", {
          monsters: [
            { ...monster("1", "Duo", 5), legendary: true, team: true },
          ],
        })}
      />
    );

    const row = screen.getByText("Duo").closest("li") as HTMLElement;
    expect(row.textContent).toContain("Lvl 5");
    expect(within(row).getByLabelText("Team")).toBeTruthy();
    expect(within(row).queryByLabelText("Legendary")).toBeNull();
  });

  it.each<[string, string, Partial<CollectionOverview>, string]>([
    [
      "monster",
      "Goblin",
      { monsters: [monster("1", "Goblin", 1)] },
      "/monsters/goblin-",
    ],
    [
      "item",
      "Ring",
      {
        items: [
          {
            id: "00000000-0000-4000-8000-000000000101",
            name: "Ring",
            rarity: "rare",
            visibility: "public",
            createdAt,
            updatedAt: createdAt,
          },
        ],
      },
      "/items/ring-",
    ],
    [
      "class",
      "Oathsworn",
      {
        classes: [
          {
            id: "00000000-0000-4000-8000-000000000102",
            name: "Oathsworn",
            subclassNamePreface: "",
            visibility: "public",
            createdAt,
          },
        ],
      },
      "/classes/oathsworn-",
    ],
    [
      "subclass",
      "Luminary of the Coin Shepherd",
      {
        subclasses: [
          {
            id: "00000000-0000-4000-8000-000000000103",
            name: "the Coin Shepherd",
            namePreface: "Luminary of",
            className: "Oathsworn",
            visibility: "public",
            createdAt,
          },
        ],
      },
      "/subclasses/luminary-of-the-coin-shepherd-",
    ],
    [
      "ancestry",
      "Skyfolk",
      {
        ancestries: [
          {
            id: "00000000-0000-4000-8000-000000000104",
            name: "Skyfolk",
            visibility: "public",
            size: ["medium"],
            rarity: "common",
            createdAt,
            updatedAt: createdAt,
          },
        ],
      },
      "/ancestries/skyfolk-",
    ],
    [
      "background",
      "Cartographer",
      {
        backgrounds: [
          {
            id: "00000000-0000-4000-8000-000000000105",
            name: "Cartographer",
            createdAt,
            updatedAt: createdAt,
          },
        ],
      },
      "/backgrounds/cartographer-",
    ],
    [
      "spell school",
      "Acid",
      { spellSchools: [school] },
      "/spell-schools/acid-",
    ],
    [
      "companion",
      "Loyal Hound",
      {
        companions: [
          {
            id: "00000000-0000-4000-8000-000000000106",
            name: "Loyal Hound",
            hp_per_level: "5",
            wounds: 3,
            visibility: "public",
          },
        ],
      },
      "/companions/loyal-hound-",
    ],
    [
      "rule",
      "Chase Rules",
      {
        customRules: [
          {
            id: "00000000-0000-4000-8000-000000000107",
            name: "Chase Rules",
            visibility: "public",
            creator: collection("x").creator,
          },
        ],
      },
      "/custom-rules/chase-rules-",
    ],
    [
      "reference table",
      "Weather",
      {
        randomTables: [
          {
            id: "00000000-0000-4000-8000-000000000108",
            name: "Weather",
            visibility: "public",
            creator: collection("x").creator,
          },
        ],
      },
      "/tables/weather-",
    ],
  ])("links a %s row to its detail page", (_type, name, overrides, prefix) => {
    render(<CollectionPlateCard collection={collection("Links", overrides)} />);

    const link = screen.getByRole("link", { name });
    expect(link.getAttribute("href")).toMatch(
      new RegExp(`^${prefix}[0-9a-z]+$`)
    );
  });

  it("shows contributors instead of the curator, capping the stack", () => {
    const contributors = Array.from({ length: 12 }, (_, i) => ({
      id: `c${i}`,
      discordId: `cd${i}`,
      username: `creator${i}`,
      displayName: `Creator ${i}`,
    }));
    render(
      <CollectionPlateCard
        collection={collection("Monstery Monday Week 95 - Contrast", {
          contributors,
        })}
      />
    );

    const list = screen.getByRole("list", { name: "Contributors" });
    const links = within(list).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("title"))).toEqual(
      contributors.slice(0, 9).map((c) => c.displayName)
    );
    expect(within(list).getByText("+3")).toBeTruthy();
    expect(screen.queryByText("Sanity")).toBeNull();
  });

  it("keeps a name without a week number as the title", () => {
    render(
      <CollectionPlateCard
        collection={collection("Spooky Extras: Week of Dread")}
      />
    );
    expect(
      screen.getByRole("heading", { name: "Spooky Extras: Week of Dread" })
    ).toBeTruthy();
    expect(screen.queryByText(/^Week /)).toBeNull();
  });
});

describe("CollectionCard", () => {
  const weekly = collection("Monstery Monday Week 95 - Contrast");

  it("uses the plate card when collection-plate-card is enabled", () => {
    render(
      <FeatureFlagsProvider enabledFeatures={["collection-plate-card"]}>
        <CollectionCard collection={weekly} />
      </FeatureFlagsProvider>
    );
    expect(screen.getByText("Week 95")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Contrast" })).toBeTruthy();
  });

  it("keeps the classic card without the flag or in the editor preview", () => {
    render(<CollectionCard collection={weekly} />);
    render(
      <FeatureFlagsProvider enabledFeatures={["collection-plate-card"]}>
        <CollectionCard collection={weekly} onRemoveMonsterAction={() => {}} />
      </FeatureFlagsProvider>
    );
    expect(screen.queryByText("Week 95")).toBeNull();
    expect(
      screen.getAllByText("Monstery Monday Week 95 - Contrast")
    ).toHaveLength(2);
  });
});
