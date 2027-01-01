import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { isAdmin } from "@/lib/auth";
import {
  findSupportPayments,
  getFundingHistory,
  getSupportSettings,
} from "@/lib/services/support";
import { TOSS_A_COIN_PATH } from "@/lib/support";
import { SupportForm } from "./SupportForm";

export const metadata: Metadata = {
  title: "Community Support Admin - Nimble Nexus",
};

interface SupportAdminPageProps {
  searchParams: Promise<{ payment?: string; month?: string }>;
}

export default async function SupportAdminPage({
  searchParams,
}: SupportAdminPageProps) {
  if (!(await isAdmin())) notFound();
  const query = await searchParams;
  const reference =
    typeof query.payment === "string" ? query.payment.trim().slice(0, 120) : "";
  const [settings, history, payments] = await Promise.all([
    getSupportSettings(),
    getFundingHistory(),
    findSupportPayments(reference),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);
  const month =
    typeof query.month === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(query.month)
      ? query.month
      : currentMonth;
  const snapshot = history.find((entry) => entry.month === month);
  const expenses = snapshot?.expenses
    .map(({ name, cents }) => `${name}: ${(cents / 100).toFixed(2)}`)
    .join("\n");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-slab text-3xl font-bold">Community Support</h1>
        <Button variant="outline" asChild>
          <Link href={TOSS_A_COIN_PATH}>View Toss a Coin</Link>
        </Button>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly funding snapshot</CardTitle>
            <CardDescription>
              The public goal counts active monthly commitments plus one-time
              gifts received that month. Enter verified USD totals and count
              each monthly supporter once.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SupportForm action="snapshot" label="Save snapshot" key={month}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="snapshot-month">Month (UTC)</FieldLabel>
                  <Input
                    id="snapshot-month"
                    type="month"
                    name="month"
                    defaultValue={month}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="snapshot-goal">
                    Monthly goal (USD)
                  </FieldLabel>
                  <Input
                    id="snapshot-goal"
                    name="goal"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={
                      snapshot ? snapshot.goalCents / 100 : undefined
                    }
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="snapshot-recurring">
                    Active monthly support (USD)
                  </FieldLabel>
                  <Input
                    id="snapshot-recurring"
                    name="recurring"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={
                      snapshot ? snapshot.recurringCents / 100 : undefined
                    }
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="snapshot-count">
                    Monthly supporters
                  </FieldLabel>
                  <Input
                    id="snapshot-count"
                    name="monthlySupporters"
                    type="number"
                    min="0"
                    defaultValue={snapshot?.monthlySupporters}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="snapshot-once">
                    One-time support that month (USD)
                  </FieldLabel>
                  <Input
                    id="snapshot-once"
                    name="oneTime"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={snapshot ? snapshot.oneTimeCents / 100 : 0}
                    required
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="snapshot-expenses">
                  Monthly expenses (USD)
                </FieldLabel>
                <Textarea
                  id="snapshot-expenses"
                  name="expenses"
                  rows={4}
                  defaultValue={expenses}
                  aria-describedby="snapshot-expenses-help"
                />
                <FieldDescription id="snapshot-expenses-help">
                  One category per line in the format “Hosting: 30.00”.
                </FieldDescription>
              </Field>
            </SupportForm>
            {history.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                {history.map(({ month }) => (
                  <Link
                    key={month}
                    className="text-primary underline"
                    href={`/admin/support?month=${month}`}
                  >
                    {month}
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Funding display and campaign</CardTitle>
            <CardDescription>
              The banner runs for up to two weeks. Dates use UTC and the banner
              stops at the start of the end date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SupportForm action="settings" label="Save display settings">
              <Field orientation="horizontal">
                <Checkbox
                  id="funding-visible"
                  name="showFunding"
                  defaultChecked={settings.showFunding}
                />
                <FieldLabel htmlFor="funding-visible">
                  Show latest funding figures
                </FieldLabel>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="campaign-start">
                    Campaign start date
                  </FieldLabel>
                  <Input
                    id="campaign-start"
                    name="campaignStart"
                    type="date"
                    defaultValue={settings.campaignStart ?? ""}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="campaign-end">
                    Campaign end date
                  </FieldLabel>
                  <Input
                    id="campaign-end"
                    name="campaignEnd"
                    type="date"
                    defaultValue={settings.campaignEnd ?? ""}
                  />
                </Field>
              </div>
            </SupportForm>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Historical recognition</CardTitle>
            <CardDescription>
              Grant Supporter for any verified gift or Legendary Supporter for
              more than $100 USD in lifetime gifts. To recognize current monthly
              support, link or record a recurring payment instead. Nexus honors
              each supporter’s visibility settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SupportForm action="grant" label="Save historical recognition">
              <Field>
                <FieldLabel htmlFor="grant-account">Nexus username</FieldLabel>
                <Input
                  id="grant-account"
                  name="username"
                  autoComplete="off"
                  maxLength={100}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="grant-level">Designation</FieldLabel>
                <select
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  name="level"
                  id="grant-level"
                  defaultValue="supporter"
                >
                  <option value="supporter">Supporter</option>
                  <option value="legendary">Legendary Supporter</option>
                  <option value="none">Remove historical recognition</option>
                </select>
              </Field>
            </SupportForm>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Record a verified payment</CardTitle>
            <CardDescription>
              Use when a payment isn’t in the list below, including Ko-fi
              payments not imported by the optional webhook. Enter the payment
              reference, never a name, email or billing details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SupportForm action="manual" label="Record payment">
              <Field>
                <FieldLabel htmlFor="manual-reference">
                  Payment reference
                </FieldLabel>
                <Input
                  id="manual-reference"
                  name="reference"
                  maxLength={100}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="manual-account">
                  Nexus username (optional)
                </FieldLabel>
                <Input
                  id="manual-account"
                  name="username"
                  autoComplete="off"
                  maxLength={100}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="manual-date">Payment date</FieldLabel>
                  <Input
                    id="manual-date"
                    type="date"
                    name="paidAt"
                    defaultValue={today}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="manual-amount">Amount (USD)</FieldLabel>
                  <Input
                    id="manual-amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                  />
                </Field>
              </div>
              <Field orientation="horizontal">
                <Checkbox id="manual-recurring" name="recurring" />
                <FieldLabel htmlFor="manual-recurring">
                  Recurring payment
                </FieldLabel>
              </Field>
            </SupportForm>
          </CardContent>
        </Card>
      </div>
      <Card id="payments">
        <CardHeader>
          <CardTitle>Payment reconciliation</CardTitle>
          <CardDescription>
            Find a tip or renewal by its Ko-fi payment reference. Confirm it in
            Ko-fi, then link it below using the Discord user ID in the payment
            message or from the sender of the confirmation. Without a search,
            this list shows up to 50 unmatched payments.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            action="/admin/support#payments"
            className="flex flex-wrap items-end gap-3"
          >
            <Field>
              <FieldLabel htmlFor="payment-search">
                Payment reference
              </FieldLabel>
              <Input
                id="payment-search"
                type="search"
                name="payment"
                defaultValue={reference}
              />
            </Field>
            <Button type="submit" variant="outline">
              Find payment
            </Button>
            {reference && (
              <Button variant="ghost" asChild>
                <Link href="/admin/support#payments">Show unmatched</Link>
              </Button>
            )}
          </form>
          {payments.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {reference ? "No matching payment." : "No unmatched payments."}
            </p>
          )}
          {payments.map(({ payment, username }) => (
            <details
              key={payment.id}
              className="rounded-md border border-border p-3"
            >
              <summary className="cursor-pointer break-all font-medium">
                {payment.reference} · {payment.currency}{" "}
                {(payment.amountCents / 100).toFixed(2)} ·{" "}
                {payment.paidAt.slice(0, 10)} ·{" "}
                {payment.recurring ? "Monthly" : "One-time"} ·{" "}
                {username ?? "Unmatched"}
              </summary>
              <div className="mt-3">
                <SupportForm action="reconcile" label="Save payment">
                  <input type="hidden" name="id" value={payment.id} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor={`${payment.id}-account`}>
                        Discord user ID or Nexus username
                      </FieldLabel>
                      <Input
                        id={`${payment.id}-account`}
                        name="account"
                        defaultValue={username ? `@${username}` : ""}
                        autoComplete="off"
                        maxLength={101}
                      />
                      <FieldDescription>
                        Use @ before a numeric username. Leave blank to keep the
                        payment unmatched or unlink it.
                      </FieldDescription>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${payment.id}-refund`}>
                        Total refunded or reversed ({payment.currency})
                      </FieldLabel>
                      <Input
                        id={`${payment.id}-refund`}
                        name="refunded"
                        type="number"
                        step="0.01"
                        min="0"
                        max={payment.amountCents / 100}
                        defaultValue={payment.refundedCents / 100}
                        required
                      />
                    </Field>
                  </div>
                </SupportForm>
              </div>
            </details>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
