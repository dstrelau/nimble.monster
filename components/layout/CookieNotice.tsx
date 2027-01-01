"use client";

import Link from "next/link";
import { useState } from "react";
import { dismissBanner } from "@/app/%5Factions/dismissBanner/contract";
import { Button } from "@/components/ui/button";
import { call } from "@/lib/contract";
import {
  COOKIE_NOTICE_COOKIE,
  COOKIE_NOTICE_MAX_AGE_SECONDS,
} from "@/lib/cookie-notice";

interface CookieNoticeProps {
  signedIn: boolean;
}

export function CookieNotice({ signedIn }: CookieNoticeProps) {
  const [status, setStatus] = useState<
    "ready" | "saving" | "error" | "dismissed"
  >("ready");
  if (status === "dismissed") return null;

  return (
    <aside
      aria-label="Cookie notice"
      className="border-b bg-muted print:hidden"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-2">
        <p className="text-sm">
          We use cookies to sign you in and keep you signed in.{" "}
          <Link href="/terms#privacy" className="underline underline-offset-4">
            Privacy details
          </Link>
          {status === "error" && (
            <span className="block text-destructive" role="alert">
              Couldn’t save your preference. Try again.
            </span>
          )}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={status === "saving"}
          onClick={async () => {
            if (signedIn) {
              setStatus("saving");
              try {
                await call(dismissBanner, { notice: "cookies" });
              } catch {
                setStatus("error");
                return;
              }
            } else {
              const maxAge = COOKIE_NOTICE_MAX_AGE_SECONDS;
              const expiresAt = Date.now() + maxAge * 1000;
              const secure = location.protocol === "https:" ? "; Secure" : "";
              // biome-ignore lint/suspicious/noDocumentCookie: Keep dismissal working in browsers without the Cookie Store API.
              document.cookie = `${COOKIE_NOTICE_COOKIE}=${expiresAt}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
            }
            setStatus("dismissed");
          }}
        >
          Got it
        </Button>
      </div>
    </aside>
  );
}
