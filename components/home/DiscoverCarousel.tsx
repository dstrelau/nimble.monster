"use client";

import AutoScroll from "embla-carousel-auto-scroll";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AdventureCard } from "@/components/adventure/AdventureList";
import { Card as AncestryCard } from "@/components/ancestry/Card";
import { Card as BackgroundCard } from "@/components/background/Card";
import { ClassMiniCard } from "@/components/class/ClassMiniCard";
import { CollectionCard } from "@/components/collection/CollectionCard";
import { Card as CompanionCard } from "@/components/companion/Card";
import { CustomRuleMiniCard } from "@/components/custom-rule/CustomRuleMiniCard";
import { EncounterCard } from "@/components/encounter/EncounterCard";
import { Card as ItemCard } from "@/components/item/Card";
import { MonsterCardWithOverflow } from "@/components/monster/MonsterCardWithOverflow";
import { ReactionsBatch } from "@/components/ReactionsBatch";
import { Card as SchoolCard } from "@/components/school/Card";
import { SubclassMiniCard } from "@/components/subclass/SubclassMiniCard";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import type { DiscoverEntry } from "@/lib/services/discover";
import { toHazardMonsterView } from "@/lib/services/hazards/converters";
import { cn } from "@/lib/utils";

// Slides in a row share one height, so a single tall card leaves a gap under
// all the short ones. Cap them and fade out the cards that get cut.
function ClippedSlide({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [clipped, setClipped] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative max-h-80 overflow-hidden">
      {children}
      {clipped && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-background to-transparent" />
      )}
    </div>
  );
}

function DiscoverCard({ entry }: { entry: DiscoverEntry }) {
  switch (entry.type) {
    case "monster":
      return (
        <MonsterCardWithOverflow
          monster={
            entry.entity.hazard
              ? toHazardMonsterView(entry.entity)
              : entry.entity
          }
        />
      );
    case "item":
      return (
        <ItemCard
          item={entry.entity}
          creator={entry.entity.creator}
          hideActions
          trimDescription
        />
      );
    case "companion":
      return (
        <CompanionCard
          companion={entry.entity}
          creator={entry.entity.creator}
        />
      );
    case "ancestry":
      return <AncestryCard ancestry={entry.entity} hideDescription />;
    case "background":
      return <BackgroundCard background={entry.entity} />;
    case "class":
      return <ClassMiniCard classEntity={entry.entity} />;
    case "subclass":
      return <SubclassMiniCard subclass={entry.entity} />;
    case "spellSchool":
      return <SchoolCard spellSchool={entry.entity} mini />;
    case "customRule":
      return <CustomRuleMiniCard customRule={entry.entity} />;
    case "collection":
      return <CollectionCard collection={entry.entity} />;
    case "encounter":
      return <EncounterCard encounter={entry.entity} />;
    case "adventure":
      return <AdventureCard adventure={entry.entity} />;
  }
}

// Each card shows at the width its detail page gives it (the smaller width for
// monsters), or at its own cap when the detail page doesn't render the card.
// Narrow screens shrink every card to fit the viewport.
const SLIDE_WIDTHS: Record<DiscoverEntry["type"], string> = {
  monster: "w-[min(28rem,85vw)]",
  item: "w-[min(24rem,85vw)]",
  companion: "w-[min(28rem,85vw)]",
  ancestry: "w-[min(28rem,85vw)]",
  background: "w-[min(28rem,85vw)]",
  class: "w-[min(24rem,85vw)]",
  subclass: "w-[min(24rem,85vw)]",
  spellSchool: "w-[min(24rem,85vw)]",
  customRule: "w-[min(24rem,85vw)]",
  collection: "w-[min(28rem,85vw)]",
  encounter: "w-[min(24rem,85vw)]",
  adventure: "w-[min(24rem,85vw)]",
};

interface DiscoverCarouselProps {
  entries: DiscoverEntry[];
}

export function DiscoverCarousel({ entries }: DiscoverCarouselProps) {
  // Created once on the client; reduced-motion visitors scroll by hand only.
  const [plugins] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? []
      : [
          AutoScroll({
            speed: 0.5,
            stopOnInteraction: false,
            stopOnMouseEnter: true,
          }),
        ]
  );
  const [api, setApi] = useState<CarouselApi>();

  // Auto-scroll swallows Embla's slide animation, so pause it for each arrow
  // press and resume once the carousel settles.
  const step = (direction: "prev" | "next") => {
    if (!api) return;
    const autoScroll = api.plugins().autoScroll;
    if (autoScroll) {
      autoScroll.stop();
      const resume = () => {
        api.off("settle", resume);
        autoScroll.play();
      };
      api.on("settle", resume);
    }
    if (direction === "next") api.scrollNext();
    else api.scrollPrev();
  };
  const types = [...new Set(entries.map(({ type }) => type))];
  return (
    <section aria-labelledby="discover-heading">
      <ReactionsBatch
        pages={types.map((entityType) => ({
          entityType,
          ids: entries
            .filter((entry) => entry.type === entityType)
            .map((entry) => entry.entity.id),
        }))}
      >
        <Carousel
          opts={{ align: "start", loop: true }}
          plugins={plugins}
          setApi={setApi}
          className="space-y-4"
        >
          <div className="flex items-end justify-between gap-4">
            <h2
              id="discover-heading"
              className="font-slab text-3xl font-bold tracking-tight md:text-4xl"
            >
              Official picks and community favorites
            </h2>
            <div className="hidden shrink-0 gap-2 sm:flex">
              <CarouselPrevious
                className="static translate-y-0"
                onClick={() => step("prev")}
              />
              <CarouselNext
                className="static translate-y-0"
                onClick={() => step("next")}
              />
            </div>
          </div>
          <CarouselContent className="items-start">
            {entries.map((entry) => (
              <CarouselItem
                key={`${entry.type}:${entry.entity.id}`}
                className={cn("basis-auto", SLIDE_WIDTHS[entry.type])}
              >
                <ClippedSlide>
                  <DiscoverCard entry={entry} />
                </ClippedSlide>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </ReactionsBatch>
    </section>
  );
}
