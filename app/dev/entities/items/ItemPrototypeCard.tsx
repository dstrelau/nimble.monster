"use client";

import { Backpack, BatteryMedium, Coins, Sword } from "lucide-react";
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
import { ArmorIcon, Stat } from "@/components/monster/Stat";
import { AbilityOverlay } from "@/components/shared/AbilityOverlay";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import { MoreInfoSection } from "@/components/shared/MoreInfoSection";
import { CardContentWithGap } from "@/components/shared/StyledComponents";
import { Card as ShadcnCard } from "@/components/ui/card";
import type { Item } from "@/lib/services/items";
import type { Ability } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { ItemFieldsPrototype } from "./fixtures";

/** The monster card's stat band, holding the item's numbers. */
function StatBand({ fields }: { fields: ItemFieldsPrototype }) {
  const stats = [
    { name: "damage", value: fields.damage, Icon: Sword },
    { name: "defense", value: fields.defense, Icon: ArmorIcon },
    {
      name: "charges",
      value: fields.charges && `${fields.charges} charges`,
      Icon: BatteryMedium,
    },
    { name: "cost", value: fields.cost, Icon: Coins },
    {
      name: "slots",
      value:
        fields.slots && `${fields.slots} slot${fields.slots > 1 ? "s" : ""}`,
      Icon: Backpack,
    },
  ].filter((stat) => stat.value);
  if (stats.length === 0) return null;
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-y bg-muted px-4 py-1.5 font-slab font-black">
      {stats.map(({ name, value, Icon }) => (
        <Stat
          key={name}
          name={`${name}-stat`}
          value={value || ""}
          SvgIcon={Icon}
          className="text-base"
          iconClassName="size-6 mr-0.5"
        />
      ))}
    </div>
  );
}

/** Rules text that belongs with the stats, in the shaded ability block. */
function ruleLines(fields: ItemFieldsPrototype): Ability[] {
  return [
    { id: "properties", name: "Properties", description: fields.properties },
    { id: "requires", name: "Requires", description: fields.requirement },
    { id: "recharge", name: "Recharge", description: fields.recharge },
  ].filter((line): line is Ability => !!line.description);
}

interface ItemPrototypeCardProps {
  item: Item;
  /** Proposed fields that have no schema yet. */
  fields?: ItemFieldsPrototype;
  /** Clamp the description to six lines and omit More Info, for previews. */
  trimDescription?: boolean;
}

/**
 * The proposed item card: name and rarity left, art right, then the stat
 * band, rules block, and description.
 */
export function ItemPrototypeCard({
  item,
  fields = { type: "other" },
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
      <StatBand fields={fields} />
      <CardContentWithGap className="relative z-10">
        <AbilityOverlay abilities={ruleLines(fields)} conditions={[]} />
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
