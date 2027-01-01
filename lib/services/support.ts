import "server-only";

import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { toUser } from "@/lib/db/converters";
import { type Database, getDatabase } from "@/lib/db/drizzle";
import {
  fundingSnapshots,
  supporterGrants,
  supportPayments,
  supportSettings,
  users,
} from "@/lib/db/schema";
import {
  DISCORD_USER_ID_PATTERN,
  LEGENDARY_THRESHOLD_CENTS,
  type SupporterLevel,
} from "@/lib/support";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Payment = typeof supportPayments.$inferInsert;
const fundingSnapshotColumns = {
  month: fundingSnapshots.month,
  goalCents: fundingSnapshots.goalCents,
  receivedCents: fundingSnapshots.receivedCents,
};

export async function getSupportSettings() {
  const [row] = await getDatabase()
    .select({ showFunding: supportSettings.showFunding })
    .from(supportSettings)
    .limit(1);
  return row ?? { showFunding: false };
}

export async function saveSupportSettings(showFunding: boolean) {
  await getDatabase()
    .insert(supportSettings)
    .values({ id: 1, showFunding })
    .onConflictDoUpdate({ target: supportSettings.id, set: { showFunding } });
}

export async function getFundingHistory() {
  return getDatabase()
    .select(fundingSnapshotColumns)
    .from(fundingSnapshots)
    .orderBy(desc(fundingSnapshots.month));
}

export async function getLatestFundingSnapshot() {
  const snapshot = await getDatabase()
    .select(fundingSnapshotColumns)
    .from(fundingSnapshots)
    .orderBy(desc(fundingSnapshots.month))
    .limit(1)
    .get();
  return snapshot ?? null;
}

export async function saveFundingSnapshot(
  snapshot: Pick<
    typeof fundingSnapshots.$inferSelect,
    "month" | "goalCents" | "receivedCents"
  >
) {
  const values = { ...snapshot, updatedAt: new Date().toISOString() };
  await getDatabase()
    .insert(fundingSnapshots)
    .values({
      ...values,
      recurringCents: 0,
      monthlySupporters: 0,
      oneTimeCents: 0,
      expenses: [],
    })
    .onConflictDoUpdate({ target: fundingSnapshots.month, set: values });
}

export async function getSupporterAccount(userId: string) {
  return getDatabase()
    .select({
      level: users.supporterLevel,
      hideBadge: users.hideSupporterBadge,
      hideFromSupporters: users.hideFromSupporters,
    })
    .from(users)
    .where(eq(users.id, userId))
    .get();
}

export async function setSupporterVisibility(
  userId: string,
  hideBadge: boolean,
  hideFromSupporters: boolean
) {
  const [updated] = await getDatabase()
    .update(users)
    .set({ hideSupporterBadge: hideBadge, hideFromSupporters })
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  return Boolean(updated);
}

export async function listPublicSupporters() {
  const rows = await getDatabase()
    .select()
    .from(users)
    .where(
      and(
        isNotNull(users.username),
        isNotNull(users.supporterLevel),
        eq(users.hideFromSupporters, false)
      )
    )
    .orderBy(asc(users.username));
  return rows.map(toUser);
}

async function refreshSupporterLevel(tx: Transaction, userId: string) {
  const [totals] = await tx
    .select({
      netUsd: sql<number>`coalesce(sum(case when ${supportPayments.currency} = 'USD' then ${supportPayments.amountCents} - ${supportPayments.refundedCents} else 0 end), 0)`,
      hasContribution: sql<
        number | null
      >`max(${supportPayments.amountCents} > ${supportPayments.refundedCents})`,
    })
    .from(supportPayments)
    .where(eq(supportPayments.userId, userId));
  const [grant] = await tx
    .select({ level: supporterGrants.level })
    .from(supporterGrants)
    .where(eq(supporterGrants.userId, userId));

  const level =
    grant?.level === "legendary" || totals.netUsd > LEGENDARY_THRESHOLD_CENTS
      ? "legendary"
      : grant?.level === "supporter" || totals.hasContribution
        ? "supporter"
        : null;

  await tx
    .update(users)
    .set({ supporterLevel: level })
    .where(eq(users.id, userId));
}

export async function recordKoFiPayment(
  payment: Omit<Payment, "source" | "userId" | "refundedCents">
) {
  await getDatabase()
    .insert(supportPayments)
    .values({ ...payment, source: "kofi" })
    .onConflictDoNothing();
}

export async function findSupportPayments(reference: string) {
  return getDatabase()
    .select({ payment: supportPayments, username: users.username })
    .from(supportPayments)
    .leftJoin(users, eq(supportPayments.userId, users.id))
    .where(
      reference
        ? or(
            eq(supportPayments.reference, reference),
            eq(supportPayments.id, reference)
          )
        : isNull(supportPayments.userId)
    )
    .orderBy(desc(supportPayments.paidAt))
    .limit(50);
}

export async function setHistoricalSupporter(
  username: string,
  level: SupporterLevel | null
) {
  return getDatabase().transaction(async (tx) => {
    const user = await findSupportAccount(tx, username);
    if (!user) return "No Nexus account matches that username.";
    if (level) {
      await tx
        .insert(supporterGrants)
        .values({ userId: user.id, level })
        .onConflictDoUpdate({ target: supporterGrants.userId, set: { level } });
    } else {
      await tx
        .delete(supporterGrants)
        .where(eq(supporterGrants.userId, user.id));
    }
    await refreshSupporterLevel(tx, user.id);
  });
}

async function findSupportAccount(
  tx: Transaction,
  account: string,
  allowDiscordId = false
) {
  if (!account) return;
  const [user] = await tx
    .select({ id: users.id })
    .from(users)
    .where(
      allowDiscordId && DISCORD_USER_ID_PATTERN.test(account)
        ? eq(users.discordId, account)
        : eq(
            users.username,
            allowDiscordId ? account.replace(/^@/, "") : account
          )
    );
  return user;
}

export async function reconcileSupportPayment(
  input:
    | {
        action: "manual";
        reference: string;
        username: string;
        amountCents: number;
        recurring: boolean;
        paidAt: string;
      }
    | {
        action: "reconcile";
        id: string;
        account: string;
        refundedCents: number;
      }
) {
  return getDatabase().transaction(async (tx) => {
    const account = input.action === "manual" ? input.username : input.account;
    const user = await findSupportAccount(
      tx,
      account,
      input.action === "reconcile"
    );
    if (account && !user)
      return "No Nexus account matches that username or Discord user ID.";
    if (input.action === "manual") {
      const { reference, amountCents, recurring, paidAt } = input;
      const [inserted] = await tx
        .insert(supportPayments)
        .values({
          id: `manual:${randomUUID()}`,
          source: "manual",
          currency: "USD",
          userId: user?.id,
          reference,
          amountCents,
          recurring,
          paidAt,
        })
        .onConflictDoNothing()
        .returning({ id: supportPayments.id });
      if (!inserted) return "This manual payment reference already exists.";
    } else {
      const [payment] = await tx
        .select()
        .from(supportPayments)
        .where(eq(supportPayments.id, input.id));
      if (!payment) return "Payment not found.";
      if (input.refundedCents > payment.amountCents)
        return "The refund cannot exceed the original payment.";
      await tx
        .update(supportPayments)
        .set({
          userId: user?.id ?? null,
          refundedCents: input.refundedCents,
        })
        .where(eq(supportPayments.id, payment.id));
      if (payment.userId && payment.userId !== user?.id)
        await refreshSupporterLevel(tx, payment.userId);
    }
    if (user) await refreshSupporterLevel(tx, user.id);
  });
}
