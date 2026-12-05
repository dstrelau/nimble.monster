"use client";

import { EntityReactions } from "@/components/EntityReactions";
import { Link } from "@/components/layout/Link";
import { SelectableCardFrame } from "@/components/shared/SelectableCardFrame";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Subclass } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getSubclassUrl } from "@/lib/utils/url";
import { CardFooterLayout } from "../shared/CardFooterLayout";

interface SubclassMiniCardProps {
  subclass: Subclass;
  className?: string;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

export function SubclassMiniCard({
  subclass,
  className,
  selectable = false,
  selected = false,
  onSelect,
}: SubclassMiniCardProps) {
  const card = (
    <Card
      className={cn(
        "mx-auto w-full max-w-sm",
        className,
        selectable && selected && "ring-2 ring-amber-500"
      )}
      {...(selectable && selected && { "data-selected": "" })}
    >
      <CardHeader>
        <CardTitle className={cn("font-slab small-caps font-bold text-2xl")}>
          {selectable ? (
            <span>
              {subclass.namePreface && `${subclass.namePreface} `}
              {subclass.name}
            </span>
          ) : (
            <Link href={getSubclassUrl(subclass)} className="block">
              {subclass.namePreface && `${subclass.namePreface} `}
              {subclass.name}
            </Link>
          )}
        </CardTitle>
        <CardAction>
          <Badge variant="secondary">{subclass.className}</Badge>
        </CardAction>
      </CardHeader>

      <CardContent
        className={cn(
          "flex flex-col gap-1",
          selectable && "pointer-events-none"
        )}
      >
        {subclass.levels.map((level) => (
          <div
            key={level.level}
            className="flex gap-x-4 items-baseline text-base"
          >
            <span className="font-stretch-condensed font-bold uppercase italic text-base text-muted-foreground w-18 flex-shrink-0">
              Level {level.level}
            </span>
            <span className="font-semibold">
              {level.abilities.map((ability) => ability.name).join(", ")}
            </span>
          </div>
        ))}
      </CardContent>
      <CardFooterLayout
        className={cn(selectable && "relative z-40")}
        creator={subclass.creator}
        source={subclass.source}
        awards={subclass.awards}
        reactionsSlot={
          !selectable &&
          subclass.id && (
            <EntityReactions
              entityType="subclass"
              entityId={subclass.id}
              likeCount={subclass.likeCount}
            />
          )
        }
        actionsSlot={
          subclass.visibility === "private" && (
            <Badge variant="default" className="h-6">
              Private
            </Badge>
          )
        }
      />
    </Card>
  );

  if (selectable) {
    return (
      <SelectableCardFrame
        label={`Select ${subclass.namePreface ? `${subclass.namePreface} ` : ""}${subclass.name}`}
        selected={selected}
        onSelect={onSelect}
      >
        {card}
      </SelectableCardFrame>
    );
  }

  return card;
}
