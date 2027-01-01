import { defineRoute } from "@/lib/contract";
import type { Expense, LifetimeSupporterLevel } from "@/lib/support";

export type ManageSupportInput =
  | {
      action: "settings";
      showFunding: boolean;
      campaignStart: string | null;
      campaignEnd: string | null;
    }
  | {
      action: "snapshot";
      month: string;
      goalCents: number;
      recurringCents: number;
      monthlySupporters: number;
      oneTimeCents: number;
      expenses: Expense[];
    }
  | { action: "grant"; username: string; level: LifetimeSupporterLevel | null }
  | {
      action: "manual";
      username: string;
      reference: string;
      amountCents: number;
      recurring: boolean;
      paidAt: string;
    }
  | {
      action: "reconcile";
      id: string;
      account: string;
      refundedCents: number;
    };

export const manageSupport = defineRoute<ManageSupportInput, { success: true }>(
  {
    method: "POST",
    path: () => "/_actions/manageSupport",
  }
);
