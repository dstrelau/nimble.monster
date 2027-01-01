import "@/app/ui/global.css";
import type { Metadata } from "next";
import { Roboto_Flex, Roboto_Serif, Roboto_Slab } from "next/font/google";
import { cookies, headers } from "next/headers";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { Footer } from "@/components/layout/Footer";
import { FreeBanner } from "@/components/layout/FreeBanner";
import { GlobalSearchDialog } from "@/components/layout/GlobalSearchDialog";
import Header from "@/components/layout/Header";
import { StaleDeploymentBanner } from "@/components/layout/StaleDeploymentBanner";
import { SupportNotices } from "@/components/support/SupportNotices";
import { auth } from "@/lib/auth";
import { COOKIE_NOTICE_COOKIE } from "@/lib/cookie-notice";
import { getNavCounts } from "@/lib/db/nav";
import { hasDismissedCookieNotice } from "@/lib/db/user";
import { getEnabledFeatureFlags } from "@/lib/services/featureFlags";
import {
  getLatestFundingSnapshot,
  getSupporterAccount,
  getSupportSettings,
} from "@/lib/services/support";
import { cn } from "@/lib/utils";
import { Providers } from "./providers";

const sans = Roboto_Flex({
  subsets: ["latin"],
  axes: ["wdth", "slnt", "opsz", "GRAD"],
  style: ["normal"],
  variable: "--font-roboto-sans",
});
const slab = Roboto_Slab({
  subsets: ["latin"],
  style: ["normal"],
  variable: "--font-roboto-slab",
});
const serif = Roboto_Serif({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-roboto-serif",
});

// Inherited by every route, so relative openGraph/twitter image URLs resolve
// against the real origin instead of Next's http://localhost:3000 fallback.
// Without this, link unfurlers (Discord, Slack, ...) get an unreachable image.
export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL)
    : undefined,
};

async function SupportPromotion({ signedIn }: { signedIn: boolean }) {
  const settings = await getSupportSettings();
  const { campaignStart, campaignEnd } = settings;
  const today = new Date().toISOString().slice(0, 10);
  const campaign =
    campaignStart &&
    campaignEnd &&
    campaignStart <= today &&
    today < campaignEnd &&
    !(await cookies()).has(`nexus-support-${campaignStart}`)
      ? {
          start: campaignStart,
          hasFunding:
            settings.showFunding && (await getLatestFundingSnapshot()) !== null,
        }
      : undefined;

  return <SupportNotices campaign={campaign} showPublishPrompt={signedIn} />;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, navCounts, cookieStore] = await Promise.all([
    auth(),
    getNavCounts(),
    cookies(),
  ]);
  const userId = session?.user.id;
  const [enabledFeatures, cookieNoticeDismissed, supportAccount] =
    await Promise.all([
      getEnabledFeatureFlags(userId),
      userId
        ? hasDismissedCookieNotice(userId)
        : cookieStore.has(COOKIE_NOTICE_COOKIE),
      userId ? getSupporterAccount(userId) : undefined,
    ]);
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style>{`@media print { html { font-size: 87.5%; } }`}</style>
        {/* Honor local banner dismissals before the page paints, just like the theme. */}
        <script
          nonce={nonce}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Static script with no user-provided source.
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("nimble-nexus-banner-dismissed")==="true")document.documentElement.setAttribute("data-free-banner-dismissed","true")}catch{}',
          }}
        />
      </head>
      <body
        className={cn(
          "font-sans",
          sans.variable,
          slab.variable,
          serif.variable
        )}
      >
        <Providers
          session={session}
          enabledFeatures={enabledFeatures}
          nonce={nonce}
        >
          <Header
            initialCounts={navCounts}
            supporter={
              supportAccount?.level && !supportAccount.hideBadge
                ? {
                    supporterBadge: supportAccount.level,
                    supporterMonthly: supportAccount.monthlyInk,
                  }
                : undefined
            }
          />
          <GlobalSearchDialog />
          {process.env.HIDE_FREE_BANNER !== "true" && <FreeBanner />}
          {!cookieNoticeDismissed && (
            <CookieNotice signedIn={Boolean(userId)} />
          )}
          {!supportAccount?.level && (
            <SupportPromotion signedIn={Boolean(userId)} />
          )}
          <main className="mx-auto w-full max-w-7xl px-4 py-6">{children}</main>
          <Footer />
          <StaleDeploymentBanner />
        </Providers>
      </body>
    </html>
  );
}
