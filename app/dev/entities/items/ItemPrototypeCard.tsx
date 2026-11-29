"use client";

import { EntityReactions } from "@/components/EntityReactions";
import {
  getRarityLabel,
  RARITY_CARD_CLASSES,
  RARITY_TEXT_CLASSES,
} from "@/components/item/Card";
import {
  resolveItemBackdrop,
  resolveItemColor,
} from "@/components/item/colors";
import { ItemImageStage } from "@/components/item/ItemImageStage";
import { ItemStatBand } from "@/components/item/ItemStatBand";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import { MoreInfoSection } from "@/components/shared/MoreInfoSection";
import { CardContentWithGap } from "@/components/shared/StyledComponents";
import { Card as ShadcnCard } from "@/components/ui/card";
import type { Item } from "@/lib/services/items";
import { cn } from "@/lib/utils";

interface ItemPrototypeCardProps {
  item: Item;
  /** Clamp the description to six lines and omit More Info, for previews. */
  trimDescription?: boolean;
}

/**
 * The proposed item card: name and rarity left, art right, then the stat
 * band and description.
 */
export function ItemPrototypeCard({
  item,
  trimDescription = false,
}: ItemPrototypeCardProps) {
  const rarity = getRarityLabel(item.rarity);
  const backdrop = resolveItemBackdrop(item);
  return (
    <ShadcnCard
      className={cn("relative gap-3 pb-3", RARITY_CARD_CLASSES[item.rarity])}
    >
      <div className="relative z-10 flex items-center justify-between gap-4 px-4">
        <div className="min-w-0">
          {rarity && (
            <div
              className={cn(
                "font-slab text-xs font-extrabold uppercase tracking-widest text-muted-foreground",
                RARITY_TEXT_CLASSES[item.rarity]
              )}
            >
              {rarity}
            </div>
          )}
          <h3 className="font-slab text-xl font-black leading-tight">
            {item.name}
          </h3>
          {item.kind && (
            <div className="italic text-muted-foreground text-sm">
              {item.kind}
            </div>
          )}
        </div>
        {(item.imageIcon || item.imageBgIcon) && (
          <ItemImageStage
            backdrop={backdrop}
            imageIcon={item.imageIcon}
            imageBgIcon={item.imageBgIcon}
            imageColor={resolveItemColor(item.imageColor)}
            imageBgColor={resolveItemColor(item.imageBgColor)}
            size="md"
            iconScale={backdrop === "bare" ? 0.85 : 0.75}
            className="shrink-0"
          />
        )}
      </div>
      <ItemStatBand stats={item} rarity={item.rarity} />
      <CardContentWithGap className="relative z-10">
        <div className={cn(trimDescription && "line-clamp-6")}>
          <FormattedText content={item.description} conditions={[]} />
        </div>
        {!trimDescription && (
          <MoreInfoSection moreInfo={item.moreInfo} conditions={[]} />
        )}
      </CardContentWithGap>
      <CardFooterLayout
        creator={item.creator}
        source={item.source}
        awards={item.awards}
        hideActions
        separatorClassName="-mt-1"
        className="-my-1"
        reactionsSlot={
          <EntityReactions
            entityType="item"
            entityId={item.id}
            likeCount={item.likeCount}
          />
        }
      />
    </ShadcnCard>
  );
}
