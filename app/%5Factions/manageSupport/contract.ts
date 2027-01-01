import { defineRoute } from "@/lib/contract";
import type { SupporterLevel } from "@/lib/support";

export type ManageSupportInput =
  | { action: "settings"; showFunding: boolean }
  | {
      action: "snapshot";
      month: string;
      goalCents: number;
      receivedCents: number;
    }
  | { action: "grant"; username: string; level: SupporterLevel | null }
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
