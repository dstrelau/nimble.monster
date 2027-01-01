import { BookOpen, Bug, Megaphone, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { InkArt } from "@/components/home/InkArt";
import { GitHub } from "@/components/icons/SimpleIcons";
import { Link as TextLink } from "@/components/layout/Link";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { SupporterName } from "@/components/support/SupporterName";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import {
  getLatestFundingSnapshot,
  getSupportSettings,
  listPublicSupporters,
} from "@/lib/services/support";
import {
  formatDollars,
  getSupporterStyle,
  SUPPORTER_RECOGNITION_PATH,
  SUPPORTER_TITLES,
  type SupporterLevel,
} from "@/lib/support";
import { cn } from "@/lib/utils";
import { SITE_EMAIL } from "@/lib/utils/branding";
import { getUserUrl } from "@/lib/utils/url";
import { KoFiDialog } from "./KoFiDialog";

export const metadata: Metadata = {
  title: "Toss a Coin - Nimble Nexus",
  description: "Help keep Nimble Nexus running and free for everyone.",
};

const faq = [
  [
    "Can I give without my name appearing on Nexus?",
    "Yes. You can give without a Nexus account. If you link your gift, you can hide public recognition and opt out of the supporters list separately in Supporter Recognition settings.",
  ],
  [
    "What if contributions exceed the goal?",
    "Extra contributions cover future costs and development.",
  ],
] as const;

const otherWays = [
  {
    title: "Create homebrew",
    href: "/my/library",
    icon: BookOpen,
  },
  {
    title: "Tell a GM or player about Nexus",
    icon: Megaphone,
  },
  {
    title: "Report issues",
    href: "https://github.com/dstrelau/nimble.monster/issues",
    icon: Bug,
  },
  {
    title: "Share feedback",
    href: `mailto:${SITE_EMAIL}`,
    icon: MessageSquare,
  },
  {
    title: "Contribute code",
    href: "https://github.com/dstrelau/nimble.monster",
    icon: GitHub,
  },
];

const supporterTiers = [
  { level: "legendary", title: "Legendary Supporters" },
  { level: "monthly", title: "Monthly Supporters" },
  { level: "supporter", title: "Other Supporters" },
] as const;

const monthLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function Funding({
  snapshot,
}: {
  snapshot: Awaited<ReturnType<typeof getLatestFundingSnapshot>>;
}) {
  if (!snapshot) return null;
  const { goalCents, recurringCents, monthlySupporters, oneTimeCents, month } =
    snapshot;
  const totalCents = recurringCents + oneTimeCents;
  const percentage = (totalCents / goalCents) * 100;
  const funded = totalCents >= goalCents;
  const barMax = Math.max(goalCents, totalCents);
  const contributions = [
    {
      label: "Monthly commitments",
      cents: recurringCents,
      color: "bg-emerald-600 dark:bg-emerald-400",
    },
    {
      label: "One-time gifts",
      cents: oneTimeCents,
      color: "bg-sky-600 dark:bg-sky-400",
    },
  ];
  return (
    <section
      id="funding"
      aria-labelledby="funding-heading"
      className="scroll-mt-8"
    >
      <Card>
        <CardHeader>
          <CardTitle id="funding-heading" className="font-slab text-xl">
            {monthLabel.format(new Date(`${month}-01T00:00:00Z`))}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="font-slab text-2xl font-bold tabular-nums">
            {formatDollars(totalCents)}{" "}
            <span className="text-base font-medium text-muted-foreground">
              of {formatDollars(goalCents)} monthly goal
            </span>
          </p>
          <progress
            aria-label="Monthly funding progress"
            aria-valuetext={`${formatDollars(totalCents)} of ${formatDollars(goalCents)}`}
            value={Math.min(totalCents, goalCents)}
            max={goalCents}
            className="sr-only"
          />
          <div
            aria-hidden="true"
            className="flex h-2.5 overflow-hidden rounded-full bg-muted"
          >
            {contributions.map(({ label, cents, color }) => (
              <div
                key={label}
                className={color}
                style={{ width: `${(cents / barMax) * 100}%` }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {contributions.map(({ label, cents, color }) => (
              <li key={label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 rounded-full", color)}
                />
                <span>
                  {label} <strong>{formatDollars(cents)}</strong>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm">
            {funded
              ? Math.round(percentage)
              : Math.min(99, Math.round(percentage))}
            % funded · {monthlySupporters} monthly{" "}
            {monthlySupporters === 1 ? "supporter" : "supporters"}
          </p>
          {funded && (
            <p className="text-sm">
              <strong>Monthly goal met. Thank you!</strong>
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export default async function TossACoinPage() {
  const [session, settings, supporters] = await Promise.all([
    auth(),
    getSupportSettings(),
    listPublicSupporters(),
  ]);
  const snapshot = settings.showFunding
    ? await getLatestFundingSnapshot()
    : null;
  const discordId = session?.user.discordId;
  const supportersByTier: Record<SupporterLevel, typeof supporters> = {
    legendary: [],
    monthly: [],
    supporter: [],
  };
  for (const user of supporters) {
    const { level } = getSupporterStyle(user);
    supportersByTier[level ?? "supporter"].push(user);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-4 sm:space-y-12">
      <section className="grid items-center gap-4 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:gap-6">
        <div className="space-y-4 sm:py-4">
          <p className="font-condensed text-sm font-bold uppercase tracking-[0.2em] text-primary">
            Toss a Coin
          </p>
          <h1 className="text-balance font-slab text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Help keep the Nexus running.
          </h1>
          <p className="max-w-lg text-lg">
            Nimble Nexus is a solo project developed in my spare time.
            Contributions help cover hosting and development so every feature
            stays free.
          </p>
          <p className="max-w-lg text-sm text-muted-foreground">
            Tips are voluntary and don’t unlock features or content. They aren’t
            tax-deductible charitable contributions.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <KoFiDialog discordId={discordId} />
            <p className="text-sm text-muted-foreground">
              Give monthly or once.
            </p>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="mx-auto grid w-full max-w-sm grid-cols-[0.85fr_1.15fr_0.65fr] items-end gap-3 px-5 pb-3 md:py-5"
        >
          <InkArt name="tied-scroll" decorative className="-rotate-12" />
          <InkArt name="book-stack" decorative />
          <InkArt name="ink-flask" decorative className="rotate-6" />
        </div>
      </section>

      <Funding snapshot={snapshot} />

      <section
        aria-labelledby="recognition-heading"
        className="grid items-center gap-4 rounded-lg border border-border bg-muted p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-6"
      >
        <div className="space-y-3">
          <h2 id="recognition-heading" className="font-slab text-2xl font-bold">
            Supporter Style
          </h2>
          <p className="max-w-xl">
            A gift of any amount earns Supporter recognition. Monthly Supporters
            can show special ink on their username or avatar. Give more than
            $100 USD over your lifetime to earn the Legendary Supporter mark.
          </p>
          <Link
            href={
              session?.user.id
                ? SUPPORTER_RECOGNITION_PATH
                : `/api/auth/signin?callbackUrl=${encodeURIComponent(SUPPORTER_RECOGNITION_PATH)}`
            }
            className="font-medium text-primary underline underline-offset-4"
          >
            Manage recognition
          </Link>
        </div>
        <ul
          aria-label="Examples of supporter recognition"
          className="grid grid-cols-3 gap-3 rounded-md border border-border bg-card px-4 py-3"
        >
          {(["supporter", "monthly", "legendary"] as const).map((level) => (
            <li key={level}>
              <SupporterName
                name="HexInk"
                example={level}
                className="text-lg font-bold"
                announceTier={false}
              />
              <p className="mt-1 font-serif text-sm italic text-[#ad411b] dark:text-[#ed9162]">
                {SUPPORTER_TITLES[level]}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {supporters.length > 0 && (
        <section aria-labelledby="thanks-heading" className="space-y-4">
          <h2 id="thanks-heading" className="font-slab text-2xl font-bold">
            Thank you, supporters!
          </h2>
          {supporterTiers.map(({ level, title }) => {
            const users = supportersByTier[level];
            if (!users.length) return null;
            const compact = level === "supporter";
            const headingId = `supporters-${level}`;

            return (
              <div key={level} className="space-y-2">
                <h3 id={headingId} className="font-slab text-lg font-semibold">
                  {title}
                </h3>
                <ul
                  aria-labelledby={headingId}
                  className={
                    compact
                      ? "flex flex-wrap gap-1"
                      : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  }
                >
                  {users.map((user) => (
                    <li key={user.id}>
                      {compact ? (
                        <Link
                          href={getUserUrl(user)}
                          prefetch={false}
                          aria-label={user.username}
                          title={user.username}
                          className="inline-flex rounded-full p-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <UserAvatar
                            user={user}
                            size={36}
                            className="ring-1 ring-border-strong"
                          />
                        </Link>
                      ) : (
                        <Link
                          href={getUserUrl(user)}
                          className="flex items-center gap-2 rounded-md p-3 font-medium hover:bg-muted"
                        >
                          <UserAvatar user={user} size={32} />
                          <SupporterName
                            name={user.username}
                            supporter={user}
                            className="min-w-0 break-words"
                          />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      <section aria-labelledby="other-ways-heading" className="space-y-3">
        <h2 id="other-ways-heading" className="font-slab text-2xl font-bold">
          Other ways to help
        </h2>
        <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {otherWays.map(({ title, href, icon: Icon }) => (
            <li key={title} className="flex items-center gap-2">
              <Icon
                aria-hidden="true"
                className="size-4 shrink-0 text-primary"
              />
              {href ? (
                <TextLink className="font-medium" href={href}>
                  {title}
                </TextLink>
              ) : (
                <span className="font-medium">{title}</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="faq-heading" className="space-y-3">
        <h2 id="faq-heading" className="font-slab text-2xl font-bold">
          Questions
        </h2>
        <div className="space-y-3">
          {faq.map(([question, answer]) => (
            <div key={question}>
              <h3 className="font-medium">{question}</h3>
              <p className="text-sm text-muted-foreground">{answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
