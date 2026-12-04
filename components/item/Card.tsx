"use client";
import { FileText, Shuffle } from "lucide-react";
import { EntityReactions } from "@/components/EntityReactions";
import {
  resolveItemBackdrop,
  resolveItemColor,
} from "@/components/item/colors";
import { ItemImageStage } from "@/components/item/ItemImageStage";
import { ItemStatBand } from "@/components/item/ItemStatBand";
import { Link } from "@/components/layout/Link";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import { MoreInfoSection } from "@/components/shared/MoreInfoSection";
import {
  ShareMenu,
  ShareMenuCopyURLItem,
  ShareMenuDownloadCardItem,
} from "@/components/shared/ShareMenu";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Card as ShadcnCard,
} from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useConditions } from "@/lib/hooks/useConditions";
import type { Item, ItemRarity } from "@/lib/services/items";
import { RARITIES } from "@/lib/services/items";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  getItemImageUrl,
  getItemMarkdownUrl,
  getItemUrl,
  getUserUrl,
} from "@/lib/utils/url";

export const getRarityLabel = (rarity?: string): string | undefined =>
  rarity && rarity !== "unspecified"
    ? RARITIES.find((option) => option.value === rarity)?.label
    : undefined;

export const RARITY_CARD_CLASSES: Partial<Record<ItemRarity, string>> = {
  common: "border-x-0 border-b-0 border-t-4 border-t-stone-500",
  uncommon: "border-x-0 border-b-0 border-t-4 border-t-green-700",
  rare: "border-x-0 border-b-0 border-t-4 border-t-indigo-700 dark:border-t-indigo-500",
  // Very Rare and Legendary use an opaque bg-card base with their tint applied
  // as a ::before overlay, rather than a translucent bg color. A translucent
  // card surface renders transparent in the generated card image (the
  // screenshot forces a transparent page background), which looks broken on
  // dark backgrounds.
  very_rare:
    "border-x-0 border-b-0 border-t-4 border-violet-600 rarity-gradient-top bg-card before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-slate-100/40 dark:before:bg-slate-800/40 before:content-['']",
  legendary:
    "border-x-0 border-b-0 border-t-4 border-t-amber-700 bg-card before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-orange-100/40 dark:before:bg-orange-800/20 before:content-['']",
};

// Rarity label text color. Each rarity's border and label use the closest
// color from the item image palette (see ITEM_COLOR_KEYS), so cards and their
// icons can share a color; Rare keeps a lighter indigo in dark mode for
// legibility.
export const RARITY_TEXT_CLASSES: Partial<Record<ItemRarity, string>> = {
  common: "text-stone-500",
  uncommon: "text-green-700",
  rare: "text-indigo-700 dark:text-indigo-500",
  very_rare: "text-violet-600",
  legendary: "text-amber-700",
};

interface CardProps {
  item: Item;
  creator: User;
  link?: boolean;
  noInteractive?: boolean;
  hideActions?: boolean;
  hideDescription?: boolean;
  compact?: boolean;
  /**
   * Clamp the description to six lines and omit More Info, for previews.
   * Ignored when compact.
   */
  trimDescription?: boolean;
  className?: string;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

export const Card = ({
  item,
  creator,
  link = true,
  noInteractive = false,
  hideActions = false,
  hideDescription = false,
  compact = false,
  trimDescription = false,
  className,
  selectable = false,
  selected = false,
  onSelect,
}: CardProps) => {
  // Compact (print) cards keep the stacked layout sized for the page grid.
  const trim = !compact && trimDescription;
  const { allConditions } = useConditions({
    creatorId: creator.discordId,
    enabled: !hideDescription && (!!item.description || !!item.moreInfo),
  });

  const imageColor = resolveItemColor(item.imageColor);
  const imageBgColor = resolveItemColor(item.imageBgColor);
  const backdrop = resolveItemBackdrop(item);
  const isLegendary = item.rarity === "legendary";
  const hasArt = !!(item.imageIcon || item.imageBgIcon);
  const rarityLabel = getRarityLabel(item.rarity);
  const title = (
    <CardTitle>
      <h2
        className={cn(
          "font-slab font-black leading-tight",
          compact ? "text-base" : "text-xl"
        )}
      >
        {!selectable && link && !noInteractive && item.id ? (
          <Link href={getItemUrl(item)}>{item.name}</Link>
        ) : (
          item.name
        )}
      </h2>
    </CardTitle>
  );
  const preventNonDiceInteraction = (event: React.MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("[data-dice-notation]")) return;
    if (
      !event.target.closest(
        'a, button, [role="button"], [role="link"], [data-state]'
      )
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const card = (
    <ShadcnCard
      className={cn(
        "relative h-fit",
        compact ? "py-0" : "pb-0",
        RARITY_CARD_CLASSES[item.rarity],
        compact && "gap-1 pt-2 pb-1 text-xs",
        className,
        selectable && selected && "ring-2 ring-amber-500"
      )}
      data-rarity={item.rarity}
      onClickCapture={noInteractive ? preventNonDiceInteraction : undefined}
      {...(selectable && selected && { "data-selected": "" })}
    >
      {isLegendary && (
        <>
          <span className="pointer-events-none absolute top-2 left-2 size-4 rounded-tl-lg border-t-2 border-l-2 border-amber-700" />
          <span className="pointer-events-none absolute top-2 right-2 size-4 rounded-tr-lg border-t-2 border-r-2 border-amber-700" />
        </>
      )}
      {compact ? (
        <>
          {hasArt && (
            <div className="relative flex flex-col items-center pt-1 -mb-4">
              <ItemImageStage
                backdrop={backdrop}
                imageIcon={item.imageIcon}
                imageBgIcon={item.imageBgIcon}
                imageColor={imageColor}
                imageBgColor={imageBgColor}
                size="print"
              />
            </div>
          )}
          <CardHeader
            className={cn(
              "relative z-10 text-center gap-0 px-2",
              !hasArt && "pt-3 pb-1"
            )}
          >
            {rarityLabel && (
              <div
                className={cn(
                  "font-slab text-[0.625rem] font-extrabold tracking-widest text-muted-foreground uppercase",
                  RARITY_TEXT_CLASSES[item.rarity]
                )}
              >
                {rarityLabel}
              </div>
            )}
            {title}
            {item.kind && (
              <CardDescription className="font-sans text-xs italic">
                {item.kind}
              </CardDescription>
            )}
          </CardHeader>
        </>
      ) : (
        <CardHeader className="relative z-10 flex items-center justify-between gap-4">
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
            {title}
            {item.kind && (
              <CardDescription className="text-sm italic">
                {item.kind}
              </CardDescription>
            )}
          </div>
          {hasArt && (
            <ItemImageStage
              backdrop={backdrop}
              imageIcon={item.imageIcon}
              imageBgIcon={item.imageBgIcon}
              imageColor={imageColor}
              imageBgColor={imageBgColor}
              size="md"
              iconScale={backdrop === "bare" ? 0.85 : 0.75}
              className="shrink-0"
            />
          )}
        </CardHeader>
      )}

      {!compact && <ItemStatBand stats={item} rarity={item.rarity} />}

      {hideDescription || (
        <CardContent
          className={cn(
            "flex flex-col gap-3 relative z-10",
            compact && "gap-1 px-2 text-xs leading-snug",
            selectable && "pointer-events-none"
          )}
        >
          {item.description && (
            <div className={cn(trim && "line-clamp-6")}>
              <FormattedText
                content={item.description}
                conditions={allConditions}
                blockStyles
                noInteractive={noInteractive}
              />
            </div>
          )}

          {!trim && (
            <MoreInfoSection
              moreInfo={item.moreInfo}
              conditions={allConditions}
              noInteractive={noInteractive}
            />
          )}

          {!compact && !selectable && !noInteractive && item.remixedFrom && (
            <div className="flex flex-wrap gap-1 items-center text-sm text-muted-foreground">
              <Shuffle className="size-3 stroke-muted-foreground" />
              remixed from{" "}
              <Link href={getItemUrl(item.remixedFrom)} className="font-medium">
                {item.remixedFrom.name}
              </Link>
              {creator.discordId !== item.remixedFrom.creator.discordId && (
                <span className="inline-flex items-baseline gap-1">
                  by
                  <Link
                    href={getUserUrl(item.remixedFrom.creator)}
                    className="font-medium inline-flex items-baseline gap-0.5"
                  >
                    <UserAvatar
                      user={item.remixedFrom.creator}
                      size={14}
                      className="inline"
                    />
                    <span>{item.remixedFrom.creator.displayName}</span>
                  </Link>
                </span>
              )}
            </div>
          )}
        </CardContent>
      )}

      <CardFooterLayout
        creator={creator}
        attributionSize={compact ? "print" : "default"}
        source={item.source}
        awards={item.awards}
        hideActions={selectable || hideActions || noInteractive}
        className={cn(
          "pb-4",
          compact && "px-2 pb-1 text-[0.625rem]",
          selectable && "relative z-40"
        )}
        disableLink={noInteractive}
        reactionsSlot={
          item.id && (
            <EntityReactions
              entityType="item"
              entityId={item.id}
              likeCount={item.likeCount}
            />
          )
        }
        actionsSlot={
          item.id && (
            <ShareMenu disabled={item.visibility !== "public"}>
              <DropdownMenuItem asChild>
                <a
                  className="flex gap-2 items-center"
                  href={getItemMarkdownUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileText className="w-4 h-4" />
                  Export to Markdown
                </a>
              </DropdownMenuItem>
              <ShareMenuDownloadCardItem
                name={`${item.name}.png`}
                path={getItemImageUrl(item)}
              />
              <ShareMenuCopyURLItem
                path={getItemUrl(item)}
                updatedAt={item.updatedAt}
              />
            </ShareMenu>
          )
        }
      />
    </ShadcnCard>
  );

  if (selectable) {
    return (
      <div
        className={cn(
          "cursor-pointer relative text-left transition-[filter] duration-150 hover:drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]",
          selected && "drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]"
        )}
        id={`item-${item.id}`}
      >
        <button
          type="button"
          aria-label={`Select ${item.name}`}
          aria-pressed={selected}
          className="absolute inset-0 z-30 rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          onClick={onSelect}
        />
        {card}
      </div>
    );
  }

  // The id lives on a wrapper so the image renderer can pad around the card
  // instead of inside it.
  return <div id={`item-${item.id}`}>{card}</div>;
};
