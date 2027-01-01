"use client";

import { X } from "lucide-react";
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

export function SupportNotices() {
  const [showThanks, setShowThanks] = useState(false);

  useEffect(() => {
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
  }, []);

  if (!showThanks) return null;
  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-40 mx-4 flex max-w-sm items-start gap-2 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg print:hidden"
    >
      <div className="space-y-1 text-sm">
        <p className="font-semibold">Thanks for contributing to Nexus!</p>
        <p>
          Your creations help make this community great. If you’d also like to
          help cover running costs,{" "}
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
  );
}
