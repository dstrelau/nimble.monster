"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { manageSupport } from "@/app/%5Factions/manageSupport/contract";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { call } from "@/lib/contract";
import { parseDollars } from "@/lib/support";

interface SupportFormProps {
  action: "settings" | "snapshot" | "grant" | "manual" | "reconcile";
  label: string;
  children: ReactNode;
}

export function SupportForm({ action, label, children }: SupportFormProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  function submit(data: FormData) {
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const money = (value: string) => {
      const cents = parseDollars(value);
      if (cents === null)
        throw new Error(
          "Enter a nonnegative amount with up to two decimal places."
        );
      return cents;
    };

    setMessage("");
    setError("");
    startTransition(async () => {
      try {
        switch (action) {
          case "settings":
            await call(manageSupport, {
              action,
              showFunding: data.has("showFunding"),
              campaignStart: text("campaignStart") || null,
              campaignEnd: text("campaignEnd") || null,
            });
            break;
          case "snapshot": {
            const lines = text("expenses")
              .split("\n")
              .filter((line) => line.trim());
            const expenses = lines.map((line) => {
              const colon = line.lastIndexOf(":");
              if (colon <= 0)
                throw new Error(
                  "Enter each expense as a name and amount separated by a colon."
                );
              return {
                name: line.slice(0, colon).trim(),
                cents: money(line.slice(colon + 1)),
              };
            });
            if (
              new Set(expenses.map(({ name }) => name)).size !== expenses.length
            )
              throw new Error("Use a different name for each expense.");
            await call(manageSupport, {
              action,
              month: text("month"),
              goalCents: money(text("goal")),
              recurringCents: money(text("recurring")),
              oneTimeCents: money(text("oneTime")),
              monthlySupporters: Number(text("monthlySupporters")),
              expenses,
            });
            break;
          }
          case "grant": {
            const selected = text("level");
            await call(manageSupport, {
              action,
              username: text("username"),
              level:
                selected === "supporter" || selected === "legendary"
                  ? selected
                  : null,
            });
            break;
          }
          case "manual":
            await call(manageSupport, {
              action,
              username: text("username"),
              reference: text("reference"),
              recurring: data.has("recurring"),
              amountCents: money(text("amount")),
              paidAt: text("paidAt"),
            });
            break;
          case "reconcile":
            await call(manageSupport, {
              action,
              id: text("id"),
              account: text("account"),
              refundedCents: money(text("refunded")),
            });
            break;
        }
        router.refresh();
        setMessage("Saved.");
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not save.");
      }
    });
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
    >
      {children}
      {error && <FieldError role="alert">{error}</FieldError>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {label}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      </div>
    </form>
  );
}
