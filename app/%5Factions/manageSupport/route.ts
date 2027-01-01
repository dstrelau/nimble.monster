import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/auth";
import { internalAction } from "@/lib/internal-action";
import {
  reconcileSupportPayment,
  saveFundingSnapshot,
  saveSupportSettings,
  setHistoricalSupporter,
} from "@/lib/services/support";

const cents = z.number().int().min(0).max(999_999_999);
const username = z.string().trim().toLowerCase().max(100);
const date = z.iso.date();

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("settings"),
    showFunding: z.boolean(),
    campaignStart: date.nullable(),
    campaignEnd: date.nullable(),
  }),
  z.object({
    action: z.literal("snapshot"),
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    goalCents: cents.min(1),
    recurringCents: cents,
    oneTimeCents: cents,
    monthlySupporters: z.number().int().min(0).max(1_000_000),
    expenses: z
      .array(z.object({ name: z.string().trim().min(1).max(80), cents }))
      .max(20),
  }),
  z.object({
    action: z.literal("grant"),
    username: username.min(1),
    level: z.enum(["supporter", "legendary"]).nullable(),
  }),
  z.object({
    action: z.literal("manual"),
    username,
    reference: z.string().trim().min(1).max(100),
    amountCents: cents.min(1),
    recurring: z.boolean(),
    paidAt: date,
  }),
  z.object({
    action: z.literal("reconcile"),
    id: z.string().min(1).max(120),
    account: z.string().trim().toLowerCase().max(101),
    refundedCents: cents,
  }),
]);

export const POST = internalAction("application/json", async (request) => {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Admin required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Check the funding settings or payment details." },
      { status: 400 }
    );
  const input = parsed.data;
  let error: string | undefined;
  switch (input.action) {
    case "settings": {
      const { showFunding, campaignStart, campaignEnd } = input;
      if (campaignStart || campaignEnd) {
        const days =
          campaignStart && campaignEnd
            ? (Date.parse(campaignEnd) - Date.parse(campaignStart)) / 86_400_000
            : 0;
        if (days <= 0 || days > 14)
          return NextResponse.json(
            {
              error: "Choose a start and end date no more than 14 days apart.",
            },
            { status: 400 }
          );
      }
      await saveSupportSettings({ showFunding, campaignStart, campaignEnd });
      break;
    }
    case "snapshot": {
      const { action: _action, ...snapshot } = input;
      await saveFundingSnapshot(snapshot);
      break;
    }
    case "grant":
      error = await setHistoricalSupporter(input.username, input.level);
      break;
    case "manual":
      error = await reconcileSupportPayment({
        ...input,
        paidAt: new Date(input.paidAt).toISOString(),
      });
      break;
    case "reconcile":
      error = await reconcileSupportPayment(input);
      break;
  }
  if (
    !error &&
    (input.action === "grant" ||
      input.action === "manual" ||
      input.action === "reconcile")
  ) {
    revalidateTag("supporter-recognition", { expire: 0 });
  }
  return error
    ? NextResponse.json({ error }, { status: 422 })
    : NextResponse.json({ success: true });
});
