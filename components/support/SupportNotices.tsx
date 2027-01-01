"use client";

import { Heart, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TOSS_A_COIN_PATH } from "@/lib/support";

const PUBLISHED = "nexus:published";
const LAST_PROMPT = "nexus:last-publish-support-prompt";

export function acknowledgePublication(
  previous: string | undefined | null,
  next: string
) {
  if (next === "public" && previous !== "public")
    window.dispatchEvent(new Event(PUBLISHED));
}

interface SupportNoticesProps {
  campaign?: { start: string; hasFunding: boolean };
  showPublishPrompt: boolean;
}

export function SupportNotices({
  campaign,
  showPublishPrompt,
}: SupportNoticesProps) {
  const [dismissedCampaign, setDismissedCampaign] = useState<string>();
  const [showThanks, setShowThanks] = useState(false);
  const campaignKey = campaign && `nexus-support-${campaign.start}`;

  useEffect(() => {
    if (!showPublishPrompt) return;
    function onPublish() {
      try {
        const now = Date.now();
        const last = Number(localStorage.getItem(LAST_PROMPT));
        if (now - last < 7 * 86_400_000) return;
        localStorage.setItem(LAST_PROMPT, String(now));
        setShowThanks(true);
      } catch {
        // Skip promotion if the browser can't remember its frequency.
      }
    }
    window.addEventListener(PUBLISHED, onPublish);
    return () => window.removeEventListener(PUBLISHED, onPublish);
  }, [showPublishPrompt]);

  return (
    <>
      {campaignKey && campaignKey !== dismissedCampaign && (
        <div className="border-b border-border bg-amber-100 text-amber-950 dark:bg-amber-950/50 dark:text-amber-100 print:hidden">
          <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-2 sm:items-center">
            <Heart
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 sm:mt-0"
            />
            <p className="flex-1 text-sm">
              <strong>Help fund the future of Nimble Nexus.</strong> Even a few
              dollars a month helps cover hosting and development.{" "}
              <Link
                href={
                  campaign?.hasFunding
                    ? `${TOSS_A_COIN_PATH}#funding`
                    : TOSS_A_COIN_PATH
                }
                className="font-medium underline underline-offset-4"
              >
                {campaign?.hasFunding
                  ? "See our progress"
                  : "Contribute to Nexus"}
              </Link>
            </p>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Dismiss funding campaign"
              onClick={() => {
                // biome-ignore lint/suspicious/noDocumentCookie: The server reads this dismissal before first paint, including on browsers without Cookie Store.
                document.cookie = `${campaignKey}=1; Path=/; Max-Age=1209600; SameSite=Lax`;
                setDismissedCampaign(campaignKey);
              }}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
      {showPublishPrompt && showThanks && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 mx-4 flex max-w-sm items-start gap-2 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg print:hidden"
        >
          <div className="space-y-1 text-sm">
            <p className="font-semibold">Thanks for contributing to Nexus!</p>
            <p>
              Your creations help make this community great. If you’d also like
              to help cover running costs,{" "}
              <Link
                href={TOSS_A_COIN_PATH}
                onClick={() => setShowThanks(false)}
                className="text-primary underline"
              >
                consider becoming a supporter
              </Link>
              .
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss publication message"
            onClick={() => setShowThanks(false)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
    </>
  );
}
