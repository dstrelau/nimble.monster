import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth } = vi.hoisted(() => ({ mockAuth: vi.fn() }));
const {
  mockGetCollection,
  mockListConditionsForDiscordId,
  mockListOfficialConditions,
} = vi.hoisted(() => ({
  mockGetCollection: vi.fn(),
  mockListConditionsForDiscordId: vi.fn(),
  mockListOfficialConditions: vi.fn(),
}));

vi.mock("@/components/ReactionsBatch", () => ({
  ReactionsBatch: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/lib/auth", () => ({ auth: mockAuth }));
vi.mock("@/lib/db", () => ({
  getCollection: mockGetCollection,
  listConditionsForDiscordId: mockListConditionsForDiscordId,
  listOfficialConditions: mockListOfficialConditions,
}));

vi.mock("@/lib/utils/slug", () => ({
  deslugify: vi.fn((slug: string) => {
    if (slug === "invalid-slug") return null;
    return "550e8400-e29b-41d4-a716-446655440000";
  }),
  slugify: vi.fn(
    (c: { name: string }) => `${c.name.toLowerCase().replace(/ /g, "-")}-abc`
  ),
}));

vi.mock("@/lib/utils/url", () => ({
  getCollectionUrl: vi.fn((c: { name: string }) => `/collections/${c.name}`),
  getCollectionImageUrl: vi.fn(
    (c: { name: string }) => `/collections/${c.name}/image`
  ),
}));

const notFoundSentinel = Symbol("notFound");
const redirectSentinel = Symbol("redirect");
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw notFoundSentinel;
  }),
  permanentRedirect: vi.fn(() => {
    throw redirectSentinel;
  }),
}));

// Mock all card components to simple stubs
vi.mock("@/components/monster/Card", () => ({
  Card: ({ monster }: { monster: { name: string } }) => (
    <div data-testid="monster-card">{monster.name}</div>
  ),
}));
vi.mock("@/components/item/Card", () => ({
  Card: ({ item }: { item: { name: string } }) => (
    <div data-testid="item-card">{item.name}</div>
  ),
}));
vi.mock("@/components/companion/Card", () => ({
  Card: ({ companion }: { companion: { name: string } }) => (
    <div data-testid="companion-card">{companion.name}</div>
  ),
}));
vi.mock("@/components/ancestry/Card", () => ({
  Card: ({ ancestry }: { ancestry: { name: string } }) => (
    <div data-testid="ancestry-card">{ancestry.name}</div>
  ),
}));
vi.mock("@/components/background/Card", () => ({
  Card: ({ background }: { background: { name: string } }) => (
    <div data-testid="background-card">{background.name}</div>
  ),
}));
vi.mock("@/components/subclass/SubclassMiniCard", () => ({
  SubclassMiniCard: ({ subclass }: { subclass: { name: string } }) => (
    <div data-testid="subclass-card">{subclass.name}</div>
  ),
}));
vi.mock("@/components/school/Card", () => ({
  Card: ({ spellSchool }: { spellSchool: { name: string } }) => (
    <div data-testid="school-card">{spellSchool.name}</div>
  ),
}));
vi.mock("@/components/random-table/RandomTableCard", () => ({
  RandomTableCard: ({ randomTable }: { randomTable: { name: string } }) => (
    <div data-testid="random-table-card">{randomTable.name}</div>
  ),
}));

vi.mock("@/components/class/ClassMiniCard", () => ({
  ClassMiniCard: ({ classEntity }: { classEntity: { name: string } }) => (
    <div data-testid="class-card">{classEntity.name}</div>
  ),
}));
vi.mock("@/components/collection/CollectionImagePreview", () => ({
  CollectionImagePreview: ({
    collection,
  }: {
    collection: { name: string };
  }) => <div data-testid="image-preview">{collection.name}</div>,
}));
vi.mock("@/app/collections/CollectionHeader", () => ({
  CollectionHeader: () => <div data-testid="collection-header" />,
}));

import { render, screen } from "@testing-library/react";
import ShowCollectionView, { generateMetadata } from "./page";

const CREATOR = {
  id: "user-uuid",
  discordId: "discord-creator",
  username: "creator",
  displayName: "Creator",
};

function makeCollection(overrides = {}) {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    name: "test collection",
    visibility: "public",
    creator: CREATOR,
    monsters: [],
    items: [],
    companions: [],
    ancestries: [],
    backgrounds: [],
    subclasses: [],
    spellSchools: [],
    classes: [],
    customRules: [],
    randomTables: [],
    ...overrides,
  };
}

const params = Promise.resolve({ id: "test-collection-abc" });
const searchParams = Promise.resolve({});

describe("ShowCollectionView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(null);
    mockListOfficialConditions.mockResolvedValue([]);
    mockListConditionsForDiscordId.mockResolvedValue([]);
  });

  it("calls notFound for invalid slug", async () => {
    const badParams = Promise.resolve({ id: "invalid-slug" });
    await expect(
      ShowCollectionView({ params: badParams, searchParams })
    ).rejects.toBe(notFoundSentinel);
  });

  it("calls notFound when collection does not exist", async () => {
    mockGetCollection.mockResolvedValue(null);
    await expect(ShowCollectionView({ params, searchParams })).rejects.toBe(
      notFoundSentinel
    );
  });

  it("shows empty message when collection has no entities", async () => {
    mockGetCollection.mockResolvedValue(makeCollection());
    const jsx = await ShowCollectionView({ params, searchParams });
    const { container } = render(jsx);
    expect(container.textContent).toContain("This collection is empty");
  });

  it("renders monster and item cards", async () => {
    const fakeMonster = {
      id: "m1",
      name: "Goblin",
      levelInt: 1,
      creator: CREATOR,
    };
    const fakeItem = {
      id: "i1",
      name: "Sword",
      creator: CREATOR,
    };
    mockGetCollection.mockResolvedValue(
      makeCollection({ monsters: [fakeMonster], items: [fakeItem] })
    );

    const jsx = await ShowCollectionView({ params, searchParams });
    render(jsx);

    expect(screen.getByTestId("monster-card")).toHaveTextContent("Goblin");
    expect(screen.getByTestId("item-card")).toHaveTextContent("Sword");
  });

  it("renders new entity type cards", async () => {
    mockGetCollection.mockResolvedValue(
      makeCollection({
        companions: [{ id: "c1", name: "Wolf", creator: CREATOR }],
        ancestries: [{ id: "a1", name: "Elf" }],
        backgrounds: [{ id: "b1", name: "Sage" }],
        subclasses: [{ id: "sc1", name: "Berserker" }],
        spellSchools: [{ id: "ss1", name: "Evocation" }],
        randomTables: [{ id: "t1", name: "Wandering Monsters" }],
      })
    );

    const jsx = await ShowCollectionView({ params, searchParams });
    render(jsx);

    expect(screen.getByTestId("companion-card")).toHaveTextContent("Wolf");
    expect(screen.getByTestId("ancestry-card")).toHaveTextContent("Elf");
    expect(screen.getByTestId("background-card")).toHaveTextContent("Sage");
    expect(screen.getByTestId("subclass-card")).toHaveTextContent("Berserker");
    expect(screen.getByTestId("school-card")).toHaveTextContent("Evocation");
    expect(screen.getByTestId("random-table-card")).toHaveTextContent(
      "Wandering Monsters"
    );
  });

  it("calls notFound for private collection when not the creator", async () => {
    mockGetCollection.mockResolvedValue(
      makeCollection({ visibility: "private" })
    );
    mockAuth.mockResolvedValue({
      user: { id: "other", discordId: "discord-other" },
    });

    await expect(ShowCollectionView({ params, searchParams })).rejects.toBe(
      notFoundSentinel
    );
  });

  it("renders private collection for the creator", async () => {
    mockGetCollection.mockResolvedValue(
      makeCollection({ visibility: "private" })
    );
    mockAuth.mockResolvedValue({
      user: { id: "user-uuid", discordId: "discord-creator" },
    });

    const jsx = await ShowCollectionView({ params, searchParams });
    const { container } = render(jsx);
    expect(container.textContent).toContain("This collection is empty");
  });

  it("renders only the card for imagePreview=overview", async () => {
    mockGetCollection.mockResolvedValue(makeCollection());
    const jsx = await ShowCollectionView({
      params,
      searchParams: Promise.resolve({ imagePreview: "overview" }),
    });
    const { container } = render(jsx);
    expect(container).toHaveTextContent("test collection");
    expect(
      container.querySelector('[data-testid="image-preview"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-testid="collection-header"]')
    ).toBeNull();
  });

  it("rejects imagePreview for a private collection, even for the creator", async () => {
    mockGetCollection.mockResolvedValue(
      makeCollection({ visibility: "private" })
    );
    mockAuth.mockResolvedValue({
      user: { id: "user-uuid", discordId: "discord-creator" },
    });
    await expect(
      ShowCollectionView({
        params,
        searchParams: Promise.resolve({ imagePreview: "overview" }),
      })
    ).rejects.toBe(notFoundSentinel);
  });
});

describe("generateMetadata image", () => {
  beforeEach(() => vi.clearAllMocks());

  it("advertises a versioned image for a public collection", async () => {
    mockGetCollection.mockResolvedValue(makeCollection());
    const metadata = await generateMetadata({ params });
    expect(metadata.openGraph?.images).toEqual([
      {
        url: expect.stringMatching(
          /^\/collections\/test collection\/image\?[0-9a-f]{16}$/
        ),
        alt: "test collection",
      },
    ]);
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("does not advertise an image for a private collection", async () => {
    mockGetCollection.mockResolvedValue(
      makeCollection({ visibility: "private" })
    );
    const metadata = await generateMetadata({ params });
    expect(metadata.openGraph?.images).toBeUndefined();
    expect(metadata.twitter).toMatchObject({ card: "summary" });
  });

  it("ignores like counts so the image URL stays stable", async () => {
    mockGetCollection.mockResolvedValueOnce(makeCollection({ likeCount: 1 }));
    mockGetCollection.mockResolvedValueOnce(makeCollection({ likeCount: 9 }));
    const a = await generateMetadata({ params });
    const b = await generateMetadata({ params });
    expect(a.openGraph?.images).toEqual(b.openGraph?.images);
  });
});
