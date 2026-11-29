import { Backpack, Coins, CopyCheck, Sword } from "lucide-react";
import { DiceNotation } from "@/components/dice/DiceNotation";
import { ArmorIcon, Stat } from "@/components/monster/Stat";
import type { ItemStats } from "@/lib/services/items";

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

/** The monster card's stat band, holding the item's numbers. */
export function ItemStatBand({ stats }: { stats: ItemStats }) {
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
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-y bg-muted px-4 py-1.5 font-slab font-black">
      {entries.map(({ name, value, Icon }) => (
        <Stat
          key={name}
          name={`${name}-stat`}
          value={name === "damage" ? "" : value || ""}
          SvgIcon={Icon}
          className="text-base"
          // Stat fills icons by default, which hides the inner lines of
          // Lucide outline icons such as the check marks.
          iconClassName="size-6 mr-0.5 fill-none"
        >
          {name === "damage" && typeof value === "string" && (
            <DiceNotation text={value} hideIcon />
          )}
        </Stat>
      ))}
    </div>
  );
}
