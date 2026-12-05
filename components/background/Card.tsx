"use client";
import { EntityReactions } from "@/components/EntityReactions";
import { Link } from "@/components/layout/Link";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import { SelectableCardFrame } from "@/components/shared/SelectableCardFrame";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Card as ShadcnCard,
} from "@/components/ui/card";
import { useConditions } from "@/lib/hooks/useConditions";
import type { Background } from "@/lib/services/backgrounds";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getBackgroundUrl } from "@/lib/utils/url";

interface BackgroundCardProps {
  background: Background;
  creator?: User;
  link?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

export const Card = ({
  background,
  creator,
  link = true,
  selectable = false,
  selected = false,
  onSelect,
}: BackgroundCardProps) => {
  const { allConditions: conditions } = useConditions({
    creatorId: creator?.discordId,
  });

  const effectiveLink = selectable ? false : link;

  const card = (
    <ShadcnCard
      className={cn(
        "mx-auto flex w-full max-w-md flex-col",
        selectable && selected && "ring-2 ring-amber-500"
      )}
      {...(selectable && selected && { "data-selected": "" })}
    >
      <CardHeader>
        <CardTitle className="text-xl font-bold font-slab">
          {effectiveLink && background.id ? (
            <Link href={getBackgroundUrl(background)}>{background.name}</Link>
          ) : (
            background.name
          )}
        </CardTitle>
        {background.requirement && (
          <CardDescription className="italic">
            Requirement: {background.requirement}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent
        className={cn("flex-grow", selectable && "pointer-events-none")}
      >
        <FormattedText
          content={background.description}
          conditions={conditions}
        />
      </CardContent>
      <CardFooterLayout
        creator={creator || background.creator}
        source={background.source}
        awards={background.awards}
        className={cn(selectable && "relative z-40")}
        reactionsSlot={
          !selectable &&
          background.id && (
            <EntityReactions
              entityType="background"
              entityId={background.id}
              likeCount={background.likeCount}
            />
          )
        }
      />
    </ShadcnCard>
  );

  if (selectable) {
    return (
      <SelectableCardFrame
        label={`Select ${background.name}`}
        selected={selected}
        onSelect={onSelect}
      >
        {card}
      </SelectableCardFrame>
    );
  }

  return card;
};
