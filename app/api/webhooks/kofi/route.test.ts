import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest";
import { POST as manage } from "@/app/%5Factions/manageSupport/route";
import { POST as account } from "@/app/%5Factions/supportAccount/route";
import * as schema from "@/lib/db/schema";
import { getUserById } from "@/lib/db/user";
import {
  findSupportPayments,
  getFundingHistory,
  getSupportSettings,
  listPublicSupporters,
} from "@/lib/services/support";
import { toJsonApiUser } from "@/lib/services/users/converters";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  database: vi.fn(),
  auth: vi.fn(),
  isAdmin: vi.fn(),
}));
vi.mock("@/lib/db/drizzle", () => ({ getDatabase: mocks.database }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth, isAdmin: mocks.isAdmin }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

const directory = mkdtempSync(join(tmpdir(), "support-test-"));
const client = createClient({ url: `file:${join(directory, "test.db")}` });
const db = drizzle(client, { schema });
const payer = {
  id: "79f164ca-9e41-4b60-b937-171622465586",
  username: "traveler",
  discordId: ["172", "139824103845677"].join(""),
};
const other = {
  id: "5d16ba25-983b-45b1-a7bd-52325f27338d",
  username: payer.discordId,
};
const token = "fake-kofi-webhook-token";

beforeAll(async () => {
  mocks.database.mockReturnValue(db);
  await migrate(db, { migrationsFolder: "migrations" });
});

beforeEach(async () => {
  await db.delete(schema.supportPayments);
  await db.delete(schema.supporterGrants);
  await db.delete(schema.users);
  await db.insert(schema.users).values([payer, other]);
  vi.setSystemTime(new Date("2027-01-15T00:00:00Z"));
  vi.stubEnv("KOFI_WEBHOOK_TOKEN", token);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  mocks.isAdmin.mockReset();
  mocks.auth.mockReset();
});

afterAll(() => {
  client.close();
  rmSync(directory, { recursive: true, force: true });
});

const origin = "https://nimble.example";

function internal(body: object) {
  return new Request(`${origin}/_actions/test`, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function payment(messageId: string, overrides: Record<string, unknown> = {}) {
  return new Request(`${origin}/api/webhooks/kofi`, {
    method: "POST",
    body: new URLSearchParams({
      data: JSON.stringify({
        verification_token: token,
        message_id: messageId,
        kofi_transaction_id: `receipt-${messageId}`,
        type: "Donation",
        timestamp: "2026-12-31T20:00:00Z",
        amount: "61.35",
        currency: "USD",
        is_subscription_payment: false,
        from_name: "Test payer private name",
        email: "payer@example.test",
        message: `My Nexus Discord ID is ${payer.discordId}`,
        ...overrides,
      }),
    }),
  });
}

it("saves funding figures without campaign dates or expenses and retains old records", async () => {
  mocks.isAdmin.mockResolvedValue(true);
  const campaign = { campaignStart: "2027-01-12", campaignEnd: "2027-01-22" };
  const expenses = [{ name: "Hosting", cents: 3200 }];
  const totals = {
    goalCents: 15000,
    recurringCents: 8500,
    oneTimeCents: 4500,
    monthlySupporters: 9,
  };
  await db
    .insert(schema.supportSettings)
    .values({ id: 1, showFunding: false, ...campaign });
  await db.insert(schema.fundingSnapshots).values({
    ...totals,
    goalCents: 12000,
    month: "2027-01",
    expenses,
    updatedAt: "2027-01-01T00:00:00Z",
  });

  expect(
    await manage(internal({ action: "settings", showFunding: true }))
  ).toMatchObject({ status: 200 });
  expect(await getSupportSettings()).toEqual({ showFunding: true });
  for (const month of ["2027-01", "2027-02"]) {
    expect(
      await manage(internal({ action: "snapshot", month, ...totals }))
    ).toMatchObject({ status: 200 });
  }
  const history = await getFundingHistory();
  expect(
    history.map(({ updatedAt: _updatedAt, ...figures }) => figures)
  ).toEqual([
    { month: "2027-02", ...totals },
    { month: "2027-01", ...totals },
  ]);
  const [settings] = await db.select().from(schema.supportSettings);
  expect(settings).toMatchObject(campaign);
  const stored = await db.select().from(schema.fundingSnapshots);
  expect(stored.find(({ month }) => month === "2027-01")?.expenses).toEqual(
    expenses
  );
});

it("fails closed without a token and rejects invalid or unrelated payments", async () => {
  vi.stubEnv("KOFI_WEBHOOK_TOKEN", "");
  expect(await POST(payment("offline"))).toMatchObject({ status: 503 });
  vi.stubEnv("KOFI_WEBHOOK_TOKEN", token);
  const badToken = await POST(
    payment("wrong", { verification_token: "not-the-token" })
  );
  expect(badToken.status).toBe(401);
  expect(await badToken.text()).toBe("");
  expect(await POST(payment("invalid", { amount: "9.999" }))).toMatchObject({
    status: 400,
  });
  expect(
    await POST(payment("unrelated", { type: "Shop Order" }))
  ).toMatchObject({ status: 200 });
  expect(await findSupportPayments("")).toEqual([]);
});

it("imports once without personal details and only lets admins link a gift by Discord ID or Nexus username", async () => {
  for (const request of [
    payment("first"),
    payment("first"),
    payment("redelivered", { kofi_transaction_id: "receipt-first" }),
  ]) {
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  }
  expect(await findSupportPayments("")).toEqual([
    {
      username: null,
      payment: {
        id: "kofi:first",
        source: "kofi",
        reference: "receipt-first",
        userId: null,
        amountCents: 6135,
        refundedCents: 0,
        currency: "USD",
        recurring: false,
        paidAt: "2026-12-31T20:00:00.000Z",
      },
    },
  ]);
  expect(await getUserById(payer.id)).not.toHaveProperty("supporterBadge");
  const link = {
    action: "reconcile",
    id: "kofi:first",
    account: payer.discordId,
    refundedCents: 0,
  };
  expect(await manage(internal(link))).toMatchObject({ status: 403 });
  mocks.isAdmin.mockResolvedValue(true);
  expect(
    await manage(internal({ ...link, account: "999999999999999999" }))
  ).toMatchObject({ status: 422 });
  expect(await findSupportPayments("")).toHaveLength(1);
  expect(await manage(internal(link))).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "supporter"
  );
  expect(await getUserById(other.id)).not.toHaveProperty("supporterBadge");
  expect(await findSupportPayments("")).toEqual([]);
  expect(await findSupportPayments("receipt-first")).toEqual([
    expect.objectContaining({ username: payer.username }),
  ]);

  // @ disambiguates a numeric Nexus username from a Discord ID.
  expect(
    await manage(internal({ ...link, account: `@${other.username}` }))
  ).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).not.toHaveProperty("supporterBadge");
  expect(await getUserById(other.id)).toHaveProperty(
    "supporterBadge",
    "supporter"
  );
  expect(await manage(internal({ ...link, account: "" }))).toMatchObject({
    status: 200,
  });
  expect(await findSupportPayments("")).toHaveLength(1);
  expect(await getUserById(other.id)).not.toHaveProperty("supporterBadge");
});

it("extends monthly recognition only when an admin links a renewal and counts refunds against the lifetime tier", async () => {
  mocks.isAdmin.mockResolvedValue(true);
  const reconcile = (id: string, refundedCents = 0) =>
    manage(
      internal({
        action: "reconcile",
        id: `kofi:${id}`,
        account: payer.username,
        refundedCents,
      })
    );

  expect(await POST(payment("first"))).toMatchObject({ status: 200 });
  expect(await reconcile("first")).toMatchObject({ status: 200 });
  expect(
    await POST(
      payment("second", {
        type: "Subscription",
        is_subscription_payment: true,
        amount: "38.65",
      })
    )
  ).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).not.toHaveProperty("supporterMonthly");
  expect(await reconcile("second")).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toMatchObject({
    supporterBadge: "monthly",
    supporterMonthly: true,
  });

  expect(await POST(payment("third", { amount: "0.01" }))).toMatchObject({
    status: 200,
  });
  expect(await reconcile("third")).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toMatchObject({
    supporterBadge: "legendary",
    supporterMonthly: true,
  });
  expect(await reconcile("third", 1)).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "monthly"
  );

  vi.setSystemTime(new Date("2027-02-01T00:00:00Z"));
  expect(
    await POST(
      payment("renewal", {
        type: "Subscription",
        is_subscription_payment: true,
        timestamp: "2027-01-31T20:10:00Z",
        currency: "EUR",
      })
    )
  ).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "supporter"
  );
  expect(await reconcile("renewal")).toMatchObject({ status: 200 });
  vi.setSystemTime(new Date("2027-02-28T20:09:59Z"));
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "monthly"
  );
  vi.setSystemTime(new Date("2027-02-28T20:10:00Z"));
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "supporter"
  );
  expect(await getUserById(payer.id)).not.toHaveProperty("supporterMonthly");
});

it("recognizes a linked non-USD gift and keeps visibility choices independent of historical grants", async () => {
  mocks.isAdmin.mockResolvedValue(true);
  const visibility = { hideBadge: true, hideFromSupporters: true };
  expect(await account(internal(visibility))).toMatchObject({ status: 401 });
  mocks.auth.mockResolvedValue({ user: payer });
  expect(await account(internal(visibility))).toMatchObject({ status: 200 });
  const grant = { action: "grant", username: payer.username };
  expect(await manage(internal({ ...grant, level: "monthly" }))).toMatchObject({
    status: 400,
  });
  expect(
    await POST(payment("non-usd", { amount: "151.00", currency: "CAD" }))
  ).toMatchObject({ status: 200 });
  const reconcile = {
    action: "reconcile",
    id: "kofi:non-usd",
    account: payer.username,
    refundedCents: 0,
  };
  expect(await manage(internal(reconcile))).toMatchObject({ status: 200 });
  expect(await listPublicSupporters()).toEqual([]);
  expect(
    await account(internal({ ...visibility, hideFromSupporters: false }))
  ).toMatchObject({ status: 200 });
  const [publicEntry] = await listPublicSupporters();
  expect(publicEntry.username).toBe(payer.username);
  expect(publicEntry).not.toHaveProperty("supporterBadge");
  expect(Object.keys(toJsonApiUser(publicEntry).attributes)).toEqual([
    "username",
    "displayName",
    "imageUrl",
  ]);

  expect(
    await account(internal({ hideBadge: false, hideFromSupporters: false }))
  ).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "supporter"
  );
  expect(
    await manage(internal({ ...grant, level: "legendary" }))
  ).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "legendary"
  );
  expect(await manage(internal({ ...grant, level: null }))).toMatchObject({
    status: 200,
  });
  expect(await getUserById(payer.id)).toHaveProperty(
    "supporterBadge",
    "supporter"
  );
  expect(
    await manage(internal({ ...reconcile, refundedCents: 15_100 }))
  ).toMatchObject({ status: 200 });
  expect(await getUserById(payer.id)).not.toHaveProperty("supporterBadge");
});
