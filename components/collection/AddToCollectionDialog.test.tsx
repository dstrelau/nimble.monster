import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ownCollectionsQueryOptions } from "@/app/collections/ownCollectionsQueryOptions";

const { mockReadFetch, mockFetch, mockSession } = vi.hoisted(() => ({
  mockReadFetch: vi.fn(),
  mockFetch: vi.fn(),
  mockSession: vi.fn(),
}));

vi.mock("next-auth/react", () => ({ useSession: mockSession }));

import { AddToCollectionDialog } from "./AddToCollectionDialog";

function createWrapper(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
) {
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

const COLLECTIONS = {
  success: true,
  collections: [
    {
      id: "col-1",
      name: "My Monsters",
      visibility: "private",
      createdAt: "2026-09-01T12:00:00.000Z",
      monsters: [{ id: "m-existing", createdAt: "2026-09-02T12:00:00.000Z" }],
      items: [
        {
          id: "i-existing",
          createdAt: "2026-09-03T12:00:00.000Z",
          updatedAt: "2026-09-04T12:00:00.000Z",
        },
      ],
      companions: [{ id: "c-existing" }],
      ancestries: [
        {
          id: "a-existing",
          createdAt: "2026-09-05T12:00:00.000Z",
          updatedAt: "2026-09-06T12:00:00.000Z",
        },
      ],
      backgrounds: [
        {
          id: "b-existing",
          createdAt: "2026-09-07T12:00:00.000Z",
          updatedAt: "2026-09-08T12:00:00.000Z",
        },
      ],
      subclasses: [
        { id: "sc-existing", createdAt: "2026-09-09T12:00:00.000Z" },
      ],
      spellSchools: [
        { id: "s-existing", createdAt: "2026-09-10T12:00:00.000Z" },
      ],
      classes: [{ id: "cl-existing", createdAt: "2026-09-11T12:00:00.000Z" }],
      customRules: [{ id: "r-existing" }],
      randomTables: [{ id: "t-existing" }],
    },
    {
      id: "col-2",
      name: "Empty Collection",
      visibility: "public",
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
    },
  ],
};

interface EntityCase {
  type: string;
  // Props for a fresh entity, in no collection.
  fresh: React.ComponentProps<typeof AddToCollectionDialog>;
  // Props for the entity already in col-1.
  existing: React.ComponentProps<typeof AddToCollectionDialog>;
  url: string;
  body: Record<string, string>;
  contentField: string;
  contentId: string;
}

const ENTITIES: EntityCase[] = [
  {
    type: "monster",
    fresh: { type: "monster", monsterId: "entity-1" },
    existing: { type: "monster", monsterId: "m-existing" },
    url: "/_actions/addMonsterToCollection",
    body: { monsterId: "entity-1" },
    contentField: "monsterIds",
    contentId: "entity-1",
  },
  {
    type: "hazard",
    fresh: { type: "hazard", monsterId: "entity-1" },
    existing: { type: "hazard", monsterId: "m-existing" },
    url: "/_actions/addMonsterToCollection",
    body: { monsterId: "entity-1" },
    contentField: "monsterIds",
    contentId: "entity-1",
  },
  {
    type: "item",
    fresh: { type: "item", itemId: "entity-1" },
    existing: { type: "item", itemId: "i-existing" },
    url: "/_actions/addItemToCollection",
    body: { itemId: "entity-1" },
    contentField: "itemIds",
    contentId: "entity-1",
  },
  {
    type: "spellSchool",
    fresh: { type: "spellSchool", spellSchoolId: "entity-1" },
    existing: { type: "spellSchool", spellSchoolId: "s-existing" },
    url: "/_actions/addSpellSchoolToCollection",
    body: { spellSchoolId: "entity-1" },
    contentField: "spellSchoolIds",
    contentId: "entity-1",
  },
  {
    type: "companion",
    fresh: { type: "companion", companionId: "entity-1" },
    existing: { type: "companion", companionId: "c-existing" },
    url: "/_actions/addCompanionToCollection",
    body: { companionId: "entity-1" },
    contentField: "companionIds",
    contentId: "entity-1",
  },
  {
    type: "ancestry",
    fresh: { type: "ancestry", ancestryId: "entity-1" },
    existing: { type: "ancestry", ancestryId: "a-existing" },
    url: "/_actions/addAncestryToCollection",
    body: { ancestryId: "entity-1" },
    contentField: "ancestryIds",
    contentId: "entity-1",
  },
  {
    type: "background",
    fresh: { type: "background", backgroundId: "entity-1" },
    existing: { type: "background", backgroundId: "b-existing" },
    url: "/_actions/addBackgroundToCollection",
    body: { backgroundId: "entity-1" },
    contentField: "backgroundIds",
    contentId: "entity-1",
  },
  {
    type: "subclass",
    fresh: { type: "subclass", subclassId: "entity-1" },
    existing: { type: "subclass", subclassId: "sc-existing" },
    url: "/_actions/addSubclassToCollection",
    body: { subclassId: "entity-1" },
    contentField: "subclassIds",
    contentId: "entity-1",
  },
  {
    type: "customRule",
    fresh: { type: "customRule", customRuleId: "entity-1" },
    existing: { type: "customRule", customRuleId: "r-existing" },
    url: "/_actions/addCustomRuleToCollection",
    body: { customRuleId: "entity-1" },
    contentField: "customRuleIds",
    contentId: "entity-1",
  },
  {
    type: "randomTable",
    fresh: { type: "randomTable", randomTableId: "entity-1" },
    existing: { type: "randomTable", randomTableId: "t-existing" },
    url: "/_actions/addRandomTableToCollection",
    body: { randomTableId: "entity-1" },
    contentField: "randomTableIds",
    contentId: "entity-1",
  },
];

describe("AddToCollectionDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSession.mockReturnValue({
      status: "authenticated",
      data: { user: { id: "owner" } },
    });
    vi.stubGlobal("fetch", (url: string, init: RequestInit) =>
      url === "/_actions/listOwnCollections"
        ? mockReadFetch(url, init)
        : mockFetch(url, init)
    );
    mockFetch.mockResolvedValue(Response.json({ success: true }));
    mockReadFetch.mockImplementation(async () => Response.json(COLLECTIONS));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the trigger button", () => {
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    expect(
      screen.getByRole("button", { name: /add to collection/i })
    ).toBeInTheDocument();
  });

  it("loads through a cancellable bodyless stable GET, never next-action", async () => {
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");
    expect(mockReadFetch).toHaveBeenCalledWith("/_actions/listOwnCollections", {
      method: "GET",
      credentials: "same-origin",
      signal: expect.any(AbortSignal),
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("revives every overview/member timestamp without inventing optional dates", async () => {
    const client = new QueryClient();
    const result = await client.fetchQuery(ownCollectionsQueryOptions("owner"));
    const collection = result.collections[0];
    expect(collection.createdAt).toEqual(new Date("2026-09-01T12:00:00.000Z"));
    expect(collection.monsters[0].createdAt).toEqual(
      new Date("2026-09-02T12:00:00.000Z")
    );
    expect(collection.items[0].createdAt).toEqual(
      new Date("2026-09-03T12:00:00.000Z")
    );
    expect(collection.items[0].updatedAt).toEqual(
      new Date("2026-09-04T12:00:00.000Z")
    );
    expect(collection.ancestries[0].createdAt).toEqual(
      new Date("2026-09-05T12:00:00.000Z")
    );
    expect(collection.ancestries[0].updatedAt).toEqual(
      new Date("2026-09-06T12:00:00.000Z")
    );
    expect(collection.backgrounds[0].createdAt).toEqual(
      new Date("2026-09-07T12:00:00.000Z")
    );
    expect(collection.backgrounds[0].updatedAt).toEqual(
      new Date("2026-09-08T12:00:00.000Z")
    );
    expect(collection.subclasses[0].createdAt).toEqual(
      new Date("2026-09-09T12:00:00.000Z")
    );
    expect(collection.spellSchools[0].createdAt).toEqual(
      new Date("2026-09-10T12:00:00.000Z")
    );
    expect(collection.classes[0].createdAt).toEqual(
      new Date("2026-09-11T12:00:00.000Z")
    );
    expect(result.collections[1].createdAt).toBeUndefined();
    client.clear();
  });

  it.each(["loading", "unauthenticated"])(
    "does not fetch private options while %s",
    (status) => {
      mockSession.mockReturnValue({ status, data: null });
      render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
        wrapper: createWrapper(),
      });
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(mockReadFetch).not.toHaveBeenCalled();
    }
  );

  it("isolates account switches, clears old selection and hides private data on sign-out", async () => {
    const { rerender } = render(
      <AddToCollectionDialog type="monster" monsterId="m1" />,
      { wrapper: createWrapper() }
    );
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");
    fireEvent.click(screen.getByRole("radio", { name: /Empty Collection/ }));
    mockSession.mockReturnValue({
      status: "authenticated",
      data: { user: { id: "other" } },
    });
    mockReadFetch.mockImplementation(async () =>
      Response.json({ success: true, collections: [] })
    );
    rerender(<AddToCollectionDialog type="monster" monsterId="m1" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await waitFor(() => expect(mockReadFetch).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("My Monsters")).not.toBeInTheDocument();
    expect(
      await screen.findByText(/don't have any collections yet/)
    ).toBeVisible();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    mockSession.mockReturnValue({ status: "unauthenticated", data: null });
    rerender(<AddToCollectionDialog type="monster" monsterId="m1" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("retains options and selection after a failed background read, then recovers", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(client),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("Empty Collection");
    fireEvent.click(screen.getByRole("radio", { name: /Empty Collection/ }));
    mockReadFetch.mockResolvedValueOnce(
      Response.json({ error: "Temporary failure" }, { status: 503 })
    );
    await client.invalidateQueries({
      queryKey: ownCollectionsQueryOptions("owner").queryKey,
    });
    expect(
      screen.getByRole("radio", { name: /Empty Collection/ })
    ).toBeChecked();
    expect(screen.getByText("Empty Collection")).toBeInTheDocument();
    await client.invalidateQueries({
      queryKey: ownCollectionsQueryOptions("owner").queryKey,
    });
    await waitFor(() =>
      expect(
        client.getQueryState(ownCollectionsQueryOptions("owner").queryKey)
          ?.status
      ).toBe("success")
    );
    expect(
      screen.getByRole("radio", { name: /Empty Collection/ })
    ).toBeChecked();
  });

  it("cancels an in-flight read on account change and never displays its late result", async () => {
    let finish: (response: Response) => void = () => {};
    mockReadFetch.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        finish = resolve;
      })
    );
    const { rerender } = render(
      <AddToCollectionDialog type="monster" monsterId="m1" />,
      { wrapper: createWrapper() }
    );
    await waitFor(() => expect(mockReadFetch).toHaveBeenCalledOnce());
    const signal: AbortSignal = mockReadFetch.mock.calls[0][1].signal;
    mockSession.mockReturnValue({
      status: "authenticated",
      data: { user: { id: "other" } },
    });
    mockReadFetch.mockImplementation(async () =>
      Response.json({ success: true, collections: [] })
    );
    rerender(<AddToCollectionDialog type="monster" monsterId="m1" />);
    expect(signal.aborted).toBe(true);
    finish(Response.json(COLLECTIONS));
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await waitFor(() => expect(mockReadFetch).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("My Monsters")).not.toBeInTheDocument();
  });

  it("shows each collection with its privacy and contents", async () => {
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");

    expect(screen.getAllByRole("radio")).toHaveLength(2);
    // Only the private collection gets a badge.
    expect(screen.getAllByText("Private")).toHaveLength(1);
    expect(screen.queryByText("Public")).not.toBeInTheDocument();
    // Contents are icons and counts, announced for screen readers.
    const contents = screen.getByRole("list", { name: "Contents" });
    expect(within(contents).getAllByRole("listitem")).toHaveLength(10);
    expect(within(contents).getByTitle("1 monster")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^add$/i })).toBeDisabled();
  });

  it("enables Add once a collection is chosen", async () => {
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");
    fireEvent.click(screen.getByRole("radio", { name: /Empty Collection/ }));
    expect(screen.getByRole("button", { name: /^add$/i })).toBeEnabled();
  });

  it("filters collections by name and reports no matches", async () => {
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");

    fireEvent.change(screen.getByPlaceholderText("Search"), {
      target: { value: "empty" },
    });
    expect(screen.queryByText("My Monsters")).not.toBeInTheDocument();
    expect(screen.getByText("Empty Collection")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText(/No collections match/)).toBeVisible();
  });

  it("keeps a chosen collection out of the selection once search hides it", async () => {
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");
    fireEvent.click(screen.getByRole("radio", { name: /My Monsters/ }));
    fireEvent.change(screen.getByPlaceholderText("Search"), {
      target: { value: "empty" },
    });
    expect(screen.getByRole("button", { name: /^add$/i })).toBeDisabled();
  });

  it.each(ENTITIES)(
    "marks a collection that already holds the $type as added and unselectable",
    async ({ existing }) => {
      render(<AddToCollectionDialog {...existing} />, {
        wrapper: createWrapper(),
      });
      fireEvent.click(
        screen.getByRole("button", { name: /add to collection/i })
      );
      await screen.findByText("My Monsters");

      expect(screen.getByText("Already added")).toBeVisible();
      expect(
        screen.queryByRole("radio", { name: /My Monsters/ })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("radio", { name: /Empty Collection/ })
      ).toBeInTheDocument();
    }
  );

  it.each(ENTITIES)(
    "adds a $type through stable JSON transport",
    async ({ fresh, url, body }) => {
      render(<AddToCollectionDialog {...fresh} />, {
        wrapper: createWrapper(),
      });
      fireEvent.click(
        screen.getByRole("button", { name: /add to collection/i })
      );
      await screen.findByText("Empty Collection");
      fireEvent.click(screen.getByRole("radio", { name: /Empty Collection/ }));
      fireEvent.click(screen.getByRole("button", { name: /^add$/i }));

      await waitFor(() => expect(mockFetch).toHaveBeenCalledOnce());
      expect(mockFetch).toHaveBeenCalledWith(url, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, collectionId: "col-2" }),
      });
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
      expect(mockReadFetch).toHaveBeenCalledTimes(2);
    }
  );

  it.each(
    ["http", "network"].flatMap((failure) =>
      ENTITIES.map((entity) => [entity.type, entity, failure] as const)
    )
  )(
    "retains the %s selection after %s failure and permits manual retry",
    async (_type, { fresh }, failure) => {
      let rejectRequest: (error: Error) => void = () => {};
      let resolveRequest: (response: Response) => void = () => {};
      mockFetch.mockReturnValueOnce(
        new Promise<Response>((resolve, reject) => {
          resolveRequest = resolve;
          rejectRequest = reject;
        })
      );
      render(<AddToCollectionDialog {...fresh} />, {
        wrapper: createWrapper(),
      });
      fireEvent.click(
        screen.getByRole("button", { name: /add to collection/i })
      );
      await screen.findByText("Empty Collection");
      fireEvent.click(screen.getByRole("radio", { name: /Empty Collection/ }));
      fireEvent.click(screen.getByRole("button", { name: /^add$/i }));
      expect(
        await screen.findByRole("button", { name: "Adding..." })
      ).toBeDisabled();
      if (failure === "http")
        resolveRequest(Response.json({ error: "Forbidden" }, { status: 403 }));
      else rejectRequest(new Error("Failed to fetch"));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        failure === "http" ? "Forbidden" : "Failed to fetch"
      );
      expect(
        screen.getByRole("radio", { name: /Empty Collection/ })
      ).toBeChecked();
      expect(mockFetch).toHaveBeenCalledOnce();
      fireEvent.click(screen.getByRole("button", { name: /^add$/i }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
      expect(mockFetch).toHaveBeenCalledTimes(2);
    }
  );

  it.each(ENTITIES)(
    "creates a collection holding the $type in one request",
    async ({ fresh, contentField, contentId }) => {
      mockFetch.mockResolvedValue(
        Response.json({ id: "new-id", name: "Ashen Road" }, { status: 201 })
      );
      render(<AddToCollectionDialog {...fresh} />, {
        wrapper: createWrapper(),
      });
      fireEvent.click(
        screen.getByRole("button", { name: /add to collection/i })
      );
      await screen.findByText("Empty Collection");
      fireEvent.click(screen.getByRole("button", { name: /new collection/i }));

      expect(
        screen.getByRole("button", { name: /create and add/i })
      ).toBeDisabled();
      fireEvent.change(screen.getByLabelText("Name"), {
        target: { value: "  Ashen Road  " },
      });
      fireEvent.click(screen.getByRole("button", { name: /create and add/i }));

      await waitFor(() => expect(mockFetch).toHaveBeenCalledOnce());
      expect(mockFetch.mock.calls[0][0]).toBe("/_actions/saveCollection");
      expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({
        name: "Ashen Road",
        visibility: "private",
        monsterIds: [],
        itemIds: [],
        companionIds: [],
        ancestryIds: [],
        backgroundIds: [],
        subclassIds: [],
        spellSchoolIds: [],
        classIds: [],
        customRuleIds: [],
        randomTableIds: [],
        [contentField]: [contentId],
      });
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
      expect(mockReadFetch).toHaveBeenCalledTimes(2);
    }
  );

  it("creates a public collection when the toggle is on and can go back to the list", async () => {
    mockFetch.mockResolvedValue(
      Response.json({ id: "new-id", name: "Ashen Road" }, { status: 201 })
    );
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");
    fireEvent.click(screen.getByRole("button", { name: /new collection/i }));
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    expect(screen.getByText("My Monsters")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /new collection/i }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Ashen Road" },
    });
    fireEvent.click(screen.getByRole("switch", { name: /public/i }));
    fireEvent.click(screen.getByRole("button", { name: /create and add/i }));
    await waitFor(() => expect(mockFetch).toHaveBeenCalledOnce());
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toMatchObject({
      visibility: "public",
      monsterIds: ["m1"],
    });
  });

  it("shows the full dialog with skeletons while collections load", async () => {
    let finish: (response: Response) => void = () => {};
    mockReadFetch.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        finish = resolve;
      })
    );
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));

    // Search, sort and the footer are there from the first frame; nothing
    // can be picked or created until the list arrives.
    expect(screen.getByPlaceholderText("Search")).toBeVisible();
    expect(screen.getByRole("button", { name: /^add$/i })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /new collection/i })
    ).toBeDisabled();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(document.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(3);
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search"), {
      target: { value: "empty" },
    });
    finish(Response.json(COLLECTIONS));
    await screen.findByText("Empty Collection");
    // The search typed while loading still applies.
    expect(screen.queryByText("My Monsters")).not.toBeInTheDocument();
    expect(document.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(0);
    expect(
      screen.getByRole("button", { name: /new collection/i })
    ).toBeEnabled();
  });

  it("shows an error instead of skeletons when collections fail to load", async () => {
    mockReadFetch.mockResolvedValue(
      Response.json({ error: "Temporary failure" }, { status: 503 })
    );
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your collections couldn't be loaded"
    );
    expect(document.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(0);
  });

  it("opens straight on the create form when there are no collections", async () => {
    mockReadFetch.mockImplementation(async () =>
      Response.json({ success: true, collections: [] })
    );
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));

    expect(await screen.findByLabelText("Name")).toBeVisible();
    expect(
      screen.getByText(/You don't have any collections yet/)
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /^back$/i })
    ).not.toBeInTheDocument();
  });

  it("keeps the create form and shows the error when creating fails", async () => {
    mockFetch.mockResolvedValue(
      Response.json({ error: "Name already taken" }, { status: 409 })
    );
    render(<AddToCollectionDialog type="monster" monsterId="m1" />, {
      wrapper: createWrapper(),
    });
    fireEvent.click(screen.getByRole("button", { name: /add to collection/i }));
    await screen.findByText("My Monsters");
    fireEvent.click(screen.getByRole("button", { name: /new collection/i }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Ashen Road" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create and add/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Name already taken"
    );
    expect(screen.getByLabelText("Name")).toHaveValue("Ashen Road");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
