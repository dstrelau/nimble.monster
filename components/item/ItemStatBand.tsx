import { Backpack, Coins, CopyCheck, Sword } from "lucide-react";
import { DiceNotation } from "@/components/dice/DiceNotation";
import { ArmorIcon, Stat } from "@/components/monster/Stat";
import type { ItemRarity, ItemStats } from "@/lib/services/items";
import { cn } from "@/lib/utils";

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

// Stat band background, borders and icon stroke, tinted to match each rarity's
// card color (see RARITY_CARD_CLASSES). Unspecified rarity keeps the default
// band.
const RARITY_BAND_CLASSES: Partial<
  Record<ItemRarity, { band: string; icon: string }>
> = {
  common: {
    band: "border-stone-500/25 bg-stone-500/[0.07]",
    icon: "stroke-stone-500/70 dark:stroke-stone-400/60",
  },
  uncommon: {
    band: "border-green-700/25 bg-green-700/[0.07]",
    icon: "stroke-green-700/70 dark:stroke-green-500/60",
  },
  rare: {
    band: "border-indigo-700/25 bg-indigo-700/[0.07] dark:border-indigo-500/25 dark:bg-indigo-500/[0.07]",
    icon: "stroke-indigo-700/60 dark:stroke-indigo-400/70",
  },
  very_rare: {
    band: "border-violet-600/25 bg-violet-600/[0.07]",
    icon: "stroke-violet-600/60 dark:stroke-violet-400/70",
  },
  legendary: {
    band: "border-amber-700/25 bg-amber-700/[0.07]",
    icon: "stroke-amber-700/70 dark:stroke-amber-500/60",
  },
};

/** The monster card's stat band, holding the item's numbers. */
export function ItemStatBand({
  stats,
  rarity,
}: {
  stats: ItemStats;
  rarity?: ItemRarity;
}) {
  const entries = [
    { name: "damage", value: stats.damage, Icon: Sword },
    { name: "defense", value: stats.defense, Icon: ArmorIcon },
    {
      name: "uses",
      value:
        stats.type === "consumable" &&
        stats.charges !== undefined &&
        plural(stats.charges, "use"),
      Icon: CopyCheck,
    },
    { name: "cost", value: stats.cost, Icon: Coins },
    {
      name: "slots",
      value: stats.slots !== undefined && plural(stats.slots, "slot"),
      Icon: Backpack,
    },
  ].filter((entry) => entry.value);
  if (entries.length === 0) return null;
  const tint = rarity && RARITY_BAND_CLASSES[rarity];
  return (
    <div
      className={cn(
        "relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-y bg-muted px-4 py-1.5 font-slab font-black",
        tint?.band
      )}
    >
      {entries.map(({ name, value, Icon }) => (
        <Stat
          key={name}
          name={`${name}-stat`}
          value={name === "damage" ? "" : value || ""}
          SvgIcon={Icon}
          className="text-base"
          // Stat fills icons by default, which hides the inner lines of
          // Lucide outline icons such as the check marks.
          iconClassName={cn("size-6 mr-0.5 fill-none", tint?.icon)}
        >
          {name === "damage" && typeof value === "string" && (
            <DiceNotation text={value} hideIcon />
          )}
        </Stat>
      ))}
    </div>
  );
}
