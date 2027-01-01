import {
  ArrowRight,
  BookOpen,
  Dices,
  FolderPlus,
  Library,
  Swords,
  Table2,
} from "lucide-react";
import Link from "next/link";
import { DiscoverCarousel } from "@/components/home/DiscoverCarousel";
import { InkArt, inkArtMaskUrls } from "@/components/home/InkArt";
import { DiscordLoginButton } from "@/components/layout/DiscordLoginButton";
import { GlobalSearchTrigger } from "@/components/layout/GlobalSearchDialog";
import { Button } from "@/components/ui/button";
import { listDiscoverEntries } from "@/lib/services/discover";
import { TOSS_A_COIN_PATH } from "@/lib/support";

// Things to do before and during a session; the header menus cover browsing.
const PREP_GROUPS = [
  {
    title: "Plan the session",
    description: "Set up the fights and the surprises before anyone sits down.",
    actions: [
      { label: "Build an encounter", href: "/encounters/new", icon: Swords },
      { label: "Roll on a reference table", href: "/tables", icon: Table2 },
    ],
  },
  {
    title: "Run the table",
    description: "Quick answers in the middle of a fight.",
    actions: [
      { label: "Roll dice", href: "/roll", icon: Dices },
      {
        label: "Look up conditions",
        href: "/rules/conditions",
        icon: BookOpen,
      },
      {
        label: "Check heroic actions",
        href: "/rules/heroic-actions",
        icon: BookOpen,
      },
    ],
  },
  {
    title: "Keep your prep together",
    description: "Gather the monsters, items, and rules for the night.",
    actions: [
      {
        label: "Start a collection",
        href: "/collections/new",
        icon: FolderPlus,
      },
      { label: "Open your library", href: "/my/library", icon: Library },
    ],
  },
];

// The skeleton overlaps the orc, which overlaps the goblin.
const HERO_LINEUP = [
  { name: "goblin-shaman", className: "z-10 w-[31%] -mr-[6%]" },
  { name: "orc-warrior", className: "z-20 w-[42%]" },
  { name: "skeleton-warrior", className: "z-30 w-[36%] -ml-[14%]" },
] as const;

// Four pieces above each prep column; they shrink to fit one row on phones.
const PREP_ART = [
  "torch",
  "scroll",
  "pickaxe",
  "war-banner",
  "sword",
  "shield",
  "potion",
  "axe",
  "bow",
  "spellbook-open",
  "staff",
  "mace",
] as const;

interface FieldGuideHomeProps {
  signedIn: boolean;
}

export async function FieldGuideHome({ signedIn }: FieldGuideHomeProps) {
  const discoverEntries = await listDiscoverEntries();

  return (
    <div className="space-y-8 pb-2 md:space-y-10">
      {HERO_LINEUP.flatMap(({ name }) =>
        inkArtMaskUrls(name).map((href) => (
          <link
            key={href}
            rel="preload"
            as="image"
            type="image/webp"
            href={href}
            crossOrigin="anonymous"
            fetchPriority="high"
          />
        ))
      )}
      <section
        aria-labelledby="toss-a-coin-banner-heading"
        className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-lg border border-primary/30 bg-primary/10 px-5 py-4 sm:gap-x-6 md:grid-cols-[auto_minmax(0,1fr)_auto]"
      >
        <InkArt name="ink-flask" decorative className="h-14 sm:h-20" />
        <div>
          <h2
            id="toss-a-coin-banner-heading"
            className="font-slab text-2xl font-bold text-card-foreground md:text-3xl"
          >
            Help keep Nexus free
          </h2>
          <p className="mt-1">
            Contributions help cover hosting and development.
          </p>
        </div>
        <div className="col-start-2 md:col-start-auto">
          <Button size="lg" asChild>
            <Link href={TOSS_A_COIN_PATH}>
              Toss a Coin <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
      <section
        aria-labelledby="field-guide-heading"
        className="grid items-center gap-6 md:grid-cols-2 md:gap-4"
      >
        <div className="relative z-10 space-y-5 md:pb-6">
          <p className="font-condensed text-sm font-bold uppercase tracking-[0.2em] text-primary">
            Nimble homebrew hub
          </p>
          <h1
            id="field-guide-heading"
            className="max-w-xl font-slab text-5xl font-black leading-[1.05] tracking-tight text-card-foreground lg:text-6xl"
          >
            Your next session starts here.
          </h1>
          <p className="max-w-md text-lg md:text-xl">
            The official rules and bestiary, plus thousands of monsters, items,
            and more from the Nimble community.
          </p>
          <GlobalSearchTrigger />
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/monsters">
                Browse monsters <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/rules">Open rules reference</Link>
            </Button>
          </div>
        </div>
        <div className="flex items-end justify-center md:h-[400px]">
          {HERO_LINEUP.map(({ name, className }) => (
            <InkArt key={name} name={name} className={className} />
          ))}
        </div>
      </section>

      <section aria-label="Prep and play" className="space-y-4">
        <div className="grid grid-cols-12 items-end gap-1 sm:gap-3">
          {PREP_ART.map((name) => (
            <InkArt
              key={name}
              name={name}
              decorative
              className="mx-auto h-12 max-w-full sm:h-20 lg:h-24"
            />
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {PREP_GROUPS.map((group) => (
            <div key={group.title} className="border-l border-border pl-6">
              <h3 className="font-slab text-xl font-bold text-card-foreground">
                {group.title}
              </h3>
              <p className="mb-3 mt-1 text-sm">{group.description}</p>
              <ul className="space-y-2">
                {group.actions.map(({ label, href, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-8 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {discoverEntries.length > 0 && (
        <DiscoverCarousel entries={discoverEntries} />
      )}

      <section
        aria-labelledby="contribute-heading"
        className="grid items-center gap-4 overflow-hidden rounded-lg border border-border bg-muted p-4 lg:grid-cols-[auto_1fr_auto]"
      >
        <InkArt name="gelatinous-cube" className="mx-auto h-32 lg:h-36" />
        <div>
          <h2
            id="contribute-heading"
            className="font-slab text-2xl font-bold md:text-3xl"
          >
            Start building today
          </h2>
          <p className="mt-2">
            Curious kobolds, cursed cutlasses, crafty conjurers. Nexus is ready
            for them all.
          </p>
        </div>
        {signedIn ? (
          <Button size="lg" asChild>
            <Link href="/my/library">Create</Link>
          </Button>
        ) : (
          <DiscordLoginButton label="Login to Create" />
        )}
      </section>
    </div>
  );
}
