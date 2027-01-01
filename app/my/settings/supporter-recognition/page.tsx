import { Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MyLibraryPageHeader } from "@/components/layout/MyLibraryPageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { getSupporterAccount } from "@/lib/services/support";
import {
  KOFI_ACCOUNT_URL,
  SUPPORTER_DISCORD_CONTACT,
  SUPPORTER_TITLES,
} from "@/lib/support";
import { RecognitionForm } from "./RecognitionForm";

export const metadata: Metadata = {
  title: "Supporter Recognition - Nimble Nexus",
};

export default async function SupporterRecognitionPage() {
  const id = (await auth())?.user.id;
  if (!id) notFound();
  const account = await getSupporterAccount(id);
  if (!account) notFound();

  return (
    <div className="space-y-6">
      <MyLibraryPageHeader icon={Heart} title="Supporter Recognition" />
      <Card>
        <CardHeader>
          <CardTitle>
            {account.level
              ? "Thank you for supporting Nexus!"
              : "Support Nimble Nexus"}
          </CardTitle>
          {account.level && (
            <CardDescription>{SUPPORTER_TITLES[account.level]}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            Linked contributions qualify for public recognition and the
            supporters list by default. You can opt out of either before or
            after giving.
          </p>
          <p className="text-sm text-muted-foreground">
            Missing recognition for a tip? DM your Ko-fi confirmation to{" "}
            <strong>{SUPPORTER_DISCORD_CONTACT}</strong> from the Discord
            account you use for Nexus. Don’t include card or bank details.
          </p>
          <RecognitionForm
            visibility={{
              hideBadge: account.hideBadge,
              hideFromSupporters: account.hideFromSupporters,
            }}
          />
          <Button variant="outline" asChild>
            <Link href={KOFI_ACCOUNT_URL}>Manage contributions on Ko-fi</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
