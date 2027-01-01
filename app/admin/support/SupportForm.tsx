"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { manageSupport } from "@/app/%5Factions/manageSupport/contract";
import { UserSearchCombobox } from "@/components/admin/UserSearchCombobox";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldTitle } from "@/components/ui/field";
import { call } from "@/lib/contract";
import { parseDollars } from "@/lib/support";
import type { User } from "@/lib/types";

interface SupportFormProps {
  action: "settings" | "snapshot" | "grant" | "manual" | "reconcile";
  label: string;
  children: ReactNode;
}

export function SupportForm({ action, label, children }: SupportFormProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [grantUser, setGrantUser] = useState<User>();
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
            });
            break;
          case "snapshot":
            await call(manageSupport, {
              action,
              month: text("month"),
              goalCents: money(text("goal")),
              recurringCents: money(text("recurring")),
              oneTimeCents: money(text("oneTime")),
              monthlySupporters: Number(text("monthlySupporters")),
            });
            break;
          case "grant": {
            if (!grantUser) return;
            const selected = text("level");
            await call(manageSupport, {
              action,
              username: grantUser.username,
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
      {action === "grant" && (
        <Field>
          <FieldTitle>Nexus username</FieldTitle>
          <UserSearchCombobox
            selectedUser={grantUser}
            filterUser={(user) => Boolean(user.username)}
            onSelect={(user) => {
              setGrantUser(user);
              setMessage("");
              setError("");
            }}
            placeholder="Select user"
            ariaLabel="Nexus username"
            className="w-full"
          />
        </Field>
      )}
      {children}
      {error && <FieldError role="alert">{error}</FieldError>}
      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={pending || (action === "grant" && !grantUser)}
        >
          {label}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      </div>
    </form>
  );
}
