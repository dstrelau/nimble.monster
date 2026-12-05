"use client";

import { Link } from "@/components/layout/Link";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { SelectableCardFrame } from "@/components/shared/SelectableCardFrame";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { CustomRuleMini } from "@/lib/db/custom-rule";
import { cn } from "@/lib/utils";
import { getCustomRuleUrl } from "@/lib/utils/url";

interface CustomRuleMiniCardProps {
  customRule: CustomRuleMini;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

export function CustomRuleMiniCard({
  customRule,
  selectable = false,
  selected = false,
  onSelect,
}: CustomRuleMiniCardProps) {
  const card = (
    <Card
      className={cn(
        "mx-auto w-full max-w-sm",
        selectable && selected && "ring-2 ring-amber-500"
      )}
      {...(selectable && selected && { "data-selected": "" })}
    >
      <CardHeader>
        <CardTitle className="font-slab small-caps font-bold text-2xl">
          {selectable ? (
            <span className="block">{customRule.name}</span>
          ) : (
            <Link href={getCustomRuleUrl(customRule)} className="block">
              {customRule.name}
            </Link>
          )}
        </CardTitle>
      </CardHeader>
      <CardFooterLayout
        className={cn(selectable && "relative z-40")}
        creator={customRule.creator}
        actionsSlot={
          customRule.visibility === "private" && (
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
        label={`Select ${customRule.name}`}
        selected={selected}
        onSelect={onSelect}
      >
        {card}
      </SelectableCardFrame>
    );
  }

  return card;
}
