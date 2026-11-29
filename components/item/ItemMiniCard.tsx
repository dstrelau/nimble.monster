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
import { Link } from "@/components/layout/Link";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import { MoreInfoSection } from "@/components/shared/MoreInfoSection";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Card as ShadcnCard,
} from "@/components/ui/card";
import { useConditions } from "@/lib/hooks/useConditions";
import type { Item } from "@/lib/services/items";
import { cn } from "@/lib/utils";
import { getItemUrl } from "@/lib/utils/url";

interface ItemMiniCardProps {
  item: Item;
  /** Clamp the description to six lines and omit More Info, for previews. */
  trimDescription?: boolean;
  className?: string;
}

/** An item card with its art beside the title. */
export function ItemMiniCard({
  item,
  trimDescription = false,
  className,
}: ItemMiniCardProps) {
  const showMoreInfo = !trimDescription && !!item.moreInfo;
  const { allConditions } = useConditions({
    creatorId: item.creator.discordId,
    enabled: !!item.description || showMoreInfo,
  });
  const rarityLabel = getRarityLabel(item.rarity);

  return (
    <ShadcnCard
      className={cn(
        "relative pb-0",
        RARITY_CARD_CLASSES[item.rarity],
        className
      )}
      data-rarity={item.rarity}
    >
      <CardHeader className="relative z-10 flex items-center gap-4">
        {(item.imageIcon || item.imageBgIcon) && (
          <ItemImageStage
            backdrop={resolveItemBackdrop(item)}
            imageIcon={item.imageIcon}
            imageBgIcon={item.imageBgIcon}
            imageColor={resolveItemColor(item.imageColor)}
            imageBgColor={resolveItemColor(item.imageBgColor)}
            size="md"
            className="shrink-0"
          />
        )}
        <div className="min-w-0">
          {rarityLabel && (
            <div
              className={cn(
                "font-slab text-xs font-extrabold uppercase tracking-widest text-muted-foreground",
                RARITY_TEXT_CLASSES[item.rarity]
              )}
            >
              {rarityLabel}
            </div>
          )}
          <CardTitle className="font-slab text-xl font-black leading-tight">
            <Link href={getItemUrl(item)}>{item.name}</Link>
          </CardTitle>
          {item.kind && (
            <CardDescription className="italic">{item.kind}</CardDescription>
          )}
        </div>
      </CardHeader>
      {(item.description || showMoreInfo) && (
        <CardContent className="relative z-10 flex flex-col gap-3">
          {item.description && (
            <div className={cn(trimDescription && "line-clamp-6")}>
              <FormattedText
                content={item.description}
                conditions={allConditions}
                blockStyles
              />
            </div>
          )}
          {showMoreInfo && (
            <MoreInfoSection
              moreInfo={item.moreInfo}
              conditions={allConditions}
            />
          )}
        </CardContent>
      )}
      <CardFooterLayout
        className="relative z-10 pb-4"
        creator={item.creator}
        source={item.source}
        awards={item.awards}
        hideActions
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
