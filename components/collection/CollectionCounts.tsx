import type { LucideIcon } from "lucide-react";
import { TriangleAlert } from "lucide-react";
import type { CollectionOverview } from "@/lib/types";
import { ENTITY_TYPE_ICONS } from "@/lib/types/entity-links";
import { cn } from "@/lib/utils";

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const CollectionCounts = ({
  collection,
  className,
}: {
  collection: CollectionOverview;
  className?: string;
}) => {
  const hazardCount = collection.monsters.filter((m) => m.hazard).length;

  const counts: { label: string; count: number; Icon: LucideIcon }[] = [
    {
      label: "monster",
      count: collection.monsters.length - hazardCount,
      Icon: ENTITY_TYPE_ICONS.monster,
    },
    { label: "hazard", count: hazardCount, Icon: TriangleAlert },
    {
      label: "item",
      count: collection.items.length,
      Icon: ENTITY_TYPE_ICONS.item,
    },
    {
      label: "class",
      count: (collection.classes ?? []).length,
      Icon: ENTITY_TYPE_ICONS.class,
    },
    {
      label: "subclass",
      count: collection.subclasses.length,
      Icon: ENTITY_TYPE_ICONS.subclass,
    },
    {
      label: "ancestry",
      count: collection.ancestries.length,
      Icon: ENTITY_TYPE_ICONS.ancestry,
    },
    {
      label: "background",
      count: collection.backgrounds.length,
      Icon: ENTITY_TYPE_ICONS.background,
    },
    {
      label: "spell school",
      count: collection.spellSchools.length,
      Icon: ENTITY_TYPE_ICONS.school,
    },
    {
      label: "companion",
      count: collection.companions.length,
      Icon: ENTITY_TYPE_ICONS.companion,
    },
    {
      label: "rule",
      count: collection.customRules.length,
      Icon: ENTITY_TYPE_ICONS.rule,
    },
    {
      label: "reference table",
      count: collection.randomTables.length,
      Icon: ENTITY_TYPE_ICONS.table,
    },
  ];

  const shownCounts = counts.filter(({ count }) => count > 0);
  if (shownCounts.length === 0) return null;

  return (
    <ul
      aria-label="Contents"
      className={cn("flex flex-wrap gap-x-3 gap-y-1 leading-5", className)}
    >
      {shownCounts.map(({ label, count, Icon }) => (
        <li
          key={label}
          title={plural(count, label)}
          className="flex items-center gap-1 font-semibold tabular-nums"
        >
          <Icon aria-hidden className="size-4 opacity-80" />
          {count}
          <span className="sr-only"> {count === 1 ? label : `${label}s`}</span>
        </li>
      ))}
    </ul>
  );
};
