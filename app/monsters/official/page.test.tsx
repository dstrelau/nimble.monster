import { createClient } from "@libsql/client";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { renderToString } from "react-dom/server";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import gmg from "@/data/official/gmg/bestiary.json";
import * as schema from "@/lib/db/schema";
import OfficialMonstersPage from "./page";

const { getDatabase } = vi.hoisted(() => ({ getDatabase: vi.fn() }));
vi.mock("@/lib/db/drizzle", () => ({ getDatabase }));
vi.mock("next/server", () => ({ connection: async () => {} }));

const client = createClient({ url: "file::memory:" });
const db = drizzle(client, { schema });

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "migrations" });
  await db
    .insert(schema.users)
    .values({ id: "publisher", username: "publisher" });
  await db.insert(schema.sources).values([
    { ...gmg.source, id: "guide" },
    { ...gmg.source, id: "second", name: "Second Book", abbreviation: "SB" },
    { ...gmg.source, id: "draft", name: "Draft Book", abbreviation: "Draft" },
  ]);

  const bandit = gmg.data.find(
    ({ attributes }) => attributes.name === "Bandit"
  );
  if (!bandit) throw new Error("Missing GMG Bandit fixture");
  const fixture = {
    creatorId: "publisher",
    sourceId: "guide",
    name: bandit.attributes.name,
    hp: bandit.attributes.hp,
    armor: "",
    level: "1/3",
    levelInt: -3,
    isOfficial: true,
    sourceEdition: "3.0",
    sourcePage: 31,
  } satisfies typeof schema.monsters.$inferInsert;

  await db.insert(schema.monsters).values([
    fixture,
    {
      ...fixture,
      sourceId: "second",
      sourceEdition: null,
      sourcePage: 12,
      level: "3",
      levelInt: 3,
    },
    { ...fixture, name: "Goblin", sourcePage: 30 },
    {
      ...fixture,
      name: "Treant",
      level: "14",
      levelInt: 14,
      sourceEdition: "2.0.3",
      sourcePage: 38,
    },
    {
      ...fixture,
      name: "Acidpod",
      level: "1",
      levelInt: 1,
      sourceEdition: null,
      sourcePage: null,
    },
    {
      ...fixture,
      name: "Wax Golem",
      level: "1",
      levelInt: 1,
      environments: ["underground"],
      sourcePage: 91,
    },
    { ...fixture, name: "Worg", sourceId: null },
    {
      ...fixture,
      name: "Private Bandit",
      sourceId: "draft",
      visibility: "private",
    },
    { ...fixture, name: "Community Bandit", isOfficial: false },
    { ...fixture, name: "Bandit Hazard", hazard: true },
  ]);
  getDatabase.mockReturnValue(db);
});

afterEach(async () => {
  await db
    .update(schema.monsters)
    .set({ visibility: "public" })
    .where(eq(schema.monsters.sourceId, "second"));
});
afterEach(cleanup);
afterAll(() => client.close());

it("shows book toggles only once multiple books have public official monsters", async () => {
  await db
    .update(schema.monsters)
    .set({ visibility: "private" })
    .where(eq(schema.monsters.sourceId, "second"));
  const { unmount } = render(await OfficialMonstersPage(), {
    wrapper: withNuqsTestingAdapter(),
  });

  expect(
    screen.queryByRole("toolbar", { name: "Books" })
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^Bandit/ })).toBeInTheDocument();
  unmount();

  await db
    .update(schema.monsters)
    .set({ visibility: "public" })
    .where(eq(schema.monsters.sourceId, "second"));
  const onUrlUpdate = vi.fn();
  render(await OfficialMonstersPage(), {
    wrapper: withNuqsTestingAdapter({
      searchParams: "?keep=yes",
      hasMemory: true,
      onUrlUpdate,
    }),
  });

  const guide = screen.getByRole("button", { name: "GMG" });
  const second = screen.getByRole("button", { name: "SB" });
  expect(guide).toHaveAttribute("aria-pressed", "true");
  expect(second).toHaveAttribute("aria-pressed", "true");
  expect(
    screen.queryByRole("button", { name: "Draft" })
  ).not.toBeInTheDocument();
  expect(screen.getAllByRole("link")).toHaveLength(7);
  expect(screen.getByRole("link", { name: /^Worg/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^Goblin/ })).not.toHaveTextContent(
    "GMG"
  );

  fireEvent.keyDown(screen.getByRole("combobox", { name: "Group by" }), {
    key: "Enter",
  });
  fireEvent.click(await screen.findByRole("option", { name: "Level" }));
  await waitFor(() =>
    expect(onUrlUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ queryString: "?keep=yes&group=level" })
    )
  );
  expect(
    screen.getByRole("heading", { name: "Level 1/3" })
  ).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Level 3" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^Bandit\s*GMG$/ })).toHaveAttribute(
    "href",
    expect.stringMatching(/^\/monsters\/bandit-/)
  );
  expect(
    screen.getByRole("link", { name: /^Bandit\s*SB$/ })
  ).toBeInTheDocument();

  fireEvent.click(second);
  expect(guide).toHaveAttribute("aria-pressed", "true");
  expect(second).toHaveAttribute("aria-pressed", "false");
  expect(
    screen.queryByRole("heading", { name: "Level 3" })
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Bandit" })).toBeInTheDocument();
});

it("groups first-printing and unversioned GMG entries together while keeping printed pages", async () => {
  render(await OfficialMonstersPage(), {
    wrapper: withNuqsTestingAdapter({ searchParams: "?group=book" }),
  });

  expect(
    screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent)
  ).toEqual([
    "Game Master's Guide 3.0",
    "Nimble GMG",
    "Second Book",
    "No book listed",
  ]);
  const pageOrder = [30, 31, 91, 38, 12];
  expect(screen.getAllByRole("heading", { level: 3 })).toEqual(
    pageOrder.map((page) =>
      screen.getByRole("heading", { level: 3, name: `Page ${page}` })
    )
  );
  const treant = screen.getByRole("link", { name: /^Treant/ });
  const waxGolem = screen.getByRole("link", { name: /^Wax Golem/ });
  const bandit = screen.getByRole("link", { name: /^Bandit.*GMG$/ });
  for (const { page, link } of [
    { page: 31, link: bandit },
    { page: 38, link: treant },
    { page: 91, link: waxGolem },
  ]) {
    expect(
      screen
        .getByRole("heading", { level: 3, name: `Page ${page}` })
        .closest("section")
    ).toContainElement(link);
  }
  expect(
    screen
      .getByRole("heading", { name: "Game Master's Guide 3.0" })
      .closest("section")
  ).toContainElement(waxGolem);
  const firstPrinting = screen
    .getByRole("heading", { name: "Nimble GMG" })
    .closest("section");
  expect(firstPrinting).toContainElement(treant);
  expect(firstPrinting).toContainElement(
    screen.getByRole("link", { name: /^Acidpod/ })
  );
  expect(
    screen.getByRole("heading", { name: "Second Book" }).closest("section")
  ).toContainElement(screen.getByRole("link", { name: /^Bandit.*SB$/ }));
});

it.each([
  ["?group=environment", "Environment", ["Underground", "None"]],
  ["?group=invalid", "A–Z", ["A", "B", "G", "T", "W"]],
])(
  "renders the label and headings before hydration for %s",
  async (searchParams, label, groups) => {
    const Wrapper = withNuqsTestingAdapter({ searchParams });
    const html = renderToString(
      <Wrapper>{await OfficialMonstersPage()}</Wrapper>
    );
    const document = new DOMParser().parseFromString(html, "text/html");

    expect(document.querySelector('[role="combobox"]')?.textContent).toBe(
      `Group by:${label}`
    );
    expect(
      Array.from(
        document.querySelectorAll("h2"),
        (heading) => heading.textContent
      )
    ).toEqual(groups);
  }
);
