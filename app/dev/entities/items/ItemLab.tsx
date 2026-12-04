"use client";

import { useState } from "react";
import { Card } from "@/components/item/Card";
import { ModeToggle } from "@/components/layout/ModeToggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Item } from "@/lib/services/items";
import { cn } from "@/lib/utils";
import {
  ITEM_BACKDROP_FIXTURES,
  ITEM_COLOR_FIXTURES,
  ITEM_CONTENT_FIXTURES,
  ITEM_FIELD_FIXTURES,
  ITEM_ICON_MIX_FIXTURES,
  ITEM_RARITY_FIXTURES,
} from "./fixtures";

type CardWidth = "narrow" | "standard" | "wide";

const CARD_WIDTH_CLASSES: Record<CardWidth, string> = {
  narrow: "w-full sm:w-80",
  standard: "w-full sm:w-96",
  wide: "w-full sm:w-xl",
};

function isCardWidth(value: string): value is CardWidth {
  return value === "narrow" || value === "standard" || value === "wide";
}

interface Fixture {
  label: string;
  description?: string;
  item: Item;
}

function LabSection({
  title,
  description,
  fixtures,
  width,
  trimDescription,
}: {
  title: string;
  description: string;
  fixtures: Fixture[];
  width: CardWidth;
  trimDescription: boolean;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-slab font-bold text-2xl">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        {fixtures.map((fixture) => (
          <article
            key={fixture.label}
            className={cn("space-y-1", CARD_WIDTH_CLASSES[width])}
          >
            <div>
              <h3 className="font-semibold text-sm">{fixture.label}</h3>
              {fixture.description && (
                <p className="text-muted-foreground text-sm">
                  {fixture.description}
                </p>
              )}
            </div>
            <Card
              item={fixture.item}
              creator={fixture.item.creator}
              link={false}
              hideActions
              trimDescription={trimDescription}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

export function ItemLab() {
  const [width, setWidth] = useState<CardWidth>("standard");
  const [trimDescription, setTrimDescription] = useState(false);
  const cardProps = { width, trimDescription };

  return (
    <div className="mx-auto max-w-[1600px] space-y-12 px-4 py-8 md:px-8">
      <header className="space-y-2">
        <p className="font-semibold text-muted-foreground text-sm uppercase tracking-widest">
          Entity Lab
        </p>
        <h1 className="font-slab font-black text-4xl">Items</h1>
        <p className="max-w-3xl text-muted-foreground">
          Development-only fixtures rendered with the production item card.
        </p>
      </header>

      <section
        aria-label="Item lab controls"
        className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border bg-card p-3"
      >
        <div className="flex items-center gap-2">
          <Label>Theme</Label>
          <ModeToggle />
        </div>
        <div className="flex items-center gap-2">
          <Label id="card-width-label">Card width</Label>
          <ToggleGroup
            type="single"
            value={width}
            aria-labelledby="card-width-label"
            variant="outline"
            size="sm"
            onValueChange={(value) => {
              if (isCardWidth(value)) setWidth(value);
            }}
          >
            <ToggleGroupItem value="narrow">Narrow</ToggleGroupItem>
            <ToggleGroupItem value="standard">Standard</ToggleGroupItem>
            <ToggleGroupItem value="wide">Wide</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="trim-descriptions"
            checked={trimDescription}
            onCheckedChange={(checked) => setTrimDescription(checked === true)}
          />
          <Label htmlFor="trim-descriptions">Trim descriptions</Label>
        </div>
      </section>

      <LabSection
        title="Stats"
        description="Type, damage, defense, uses, cost, and slots in the stat band."
        fixtures={ITEM_FIELD_FIXTURES}
        {...cardProps}
      />
      <LabSection
        title="Rarity"
        description="Every rarity treatment with otherwise consistent content."
        fixtures={ITEM_RARITY_FIXTURES}
        {...cardProps}
      />
      <LabSection
        title="Image backdrops"
        description="Every supported backdrop. Bare icons fill 85% of the stage; backdrops leave the icon at 75%."
        fixtures={ITEM_BACKDROP_FIXTURES}
        {...cardProps}
      />
      <LabSection
        title="Colors"
        description="Every image palette color on the foreground icon, for checking contrast in light and dark mode."
        fixtures={ITEM_COLOR_FIXTURES}
        {...cardProps}
      />
      <LabSection
        title="Icon mix"
        description="Popular foreground and background icons from public items."
        fixtures={ITEM_ICON_MIX_FIXTURES}
        {...cardProps}
      />
      <LabSection
        title="Content and metadata"
        description="Representative content, formatting, overflow, and footer edge cases."
        fixtures={ITEM_CONTENT_FIXTURES}
        {...cardProps}
      />
    </div>
  );
}
