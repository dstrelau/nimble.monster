"use client";
import { EntityReactions } from "@/components/EntityReactions";
import { Link } from "@/components/layout/Link";
import { CardTab } from "@/components/monster/MonsterCardHeader";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import { SelectableCardFrame } from "@/components/shared/SelectableCardFrame";
import { VisibilityBadge } from "@/components/shared/VisibilityBadge";
import { CardContent, Card as ShadcnCard } from "@/components/ui/card";
import { useConditions } from "@/lib/hooks/useConditions";
import type { Ancestry } from "@/lib/services/ancestries";
import { RARITIES, SIZES } from "@/lib/services/ancestries";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getAncestryUrl } from "@/lib/utils/url";

interface AncestryCardProps {
  hideDescription?: boolean;
  ancestry: Ancestry;
  creator?: User;
  link?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

export const Card = ({
  hideDescription = false,
  ancestry,
  creator,
  link = true,
  selectable = false,
  selected = false,
  onSelect,
}: AncestryCardProps) => {
  const { allConditions: conditions } = useConditions({
    creatorId: creator?.discordId,
  });
  const effectiveLink = selectable ? false : link;

  const sizeOrder = ["tiny", "small", "medium", "large", "huge", "gargantuan"];
  const sizeLabels = ancestry.size
    .sort((a, b) => sizeOrder.indexOf(a) - sizeOrder.indexOf(b))
    .map((s) => SIZES.find((size) => size.value === s)?.label || s)
    .join("/");
  const rarityLabel = RARITIES.find(
    (rarity) => rarity.value === ancestry.rarity
  )?.label;

  const card = (
    <ShadcnCard
      className={cn(
        "mx-auto w-full max-w-md flex-1 gap-3 py-3",
        selectable && selected && "ring-2 ring-amber-500"
      )}
      {...(selectable && selected && { "data-selected": "" })}
    >
      <div data-slot="card-header" className="px-4">
        <h3 className="font-slab font-bold wrap-anywhere small-caps text-2xl/6">
          {effectiveLink && ancestry.id ? (
            <Link href={getAncestryUrl(ancestry)}>{ancestry.name}</Link>
          ) : (
            ancestry.name
          )}
        </h3>
        {ancestry.rarity !== "common" && rarityLabel && (
          <div className="mt-1 text-sm/4 font-condensed text-muted-foreground small-caps">
            {rarityLabel}
          </div>
        )}
      </div>
      <CardContent
        className={cn(
          "flex-grow space-y-4",
          selectable && "pointer-events-none"
        )}
      >
        {!hideDescription && (
          <FormattedText
            className="text-muted-foreground italic"
            content={ancestry.description}
            conditions={conditions}
          />
        )}
        {ancestry.abilities.map((ability) => (
          <div key={ability.name}>
            <h4 className="font-bold font-stretch-ultra-condensed">
              {ability.name}
            </h4>
            <FormattedText
              content={ability.description}
              conditions={conditions}
            />
          </div>
        ))}
      </CardContent>
      <CardFooterLayout
        creator={creator || ancestry.creator}
        source={ancestry.source}
        awards={ancestry.awards}
        // The card spaces sections 12px apart; the footer pulls in to 8px.
        separatorClassName="-mt-1"
        className={cn("-my-1", selectable && "relative z-40")}
        reactionsSlot={
          !selectable &&
          ancestry.id && (
            <EntityReactions
              entityType="ancestry"
              entityId={ancestry.id}
              likeCount={ancestry.likeCount}
            />
          )
        }
        actionsSlot={
          ancestry.visibility === "private" && (
            <VisibilityBadge visibility={ancestry.visibility} />
          )
        }
      />
    </ShadcnCard>
  );

  const tab = sizeLabels && <CardTab hasArtwork={false}>{sizeLabels}</CardTab>;

  if (selectable) {
    return (
      <SelectableCardFrame
        label={`Select ${ancestry.name}`}
        selected={selected}
        onSelect={onSelect}
        className="flex h-full flex-col"
      >
        {tab}
        {card}
      </SelectableCardFrame>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {tab}
      {card}
    </div>
  );
};
