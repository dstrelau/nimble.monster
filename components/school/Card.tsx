"use client";
import {
  Hourglass,
  Info,
  RulerDimensionLine,
  Swords,
  Target,
} from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { DiceNotation } from "@/components/dice/DiceNotation";
import { EntityReactions } from "@/components/EntityReactions";
import { GameIcon } from "@/components/icons/GameIcon";
import {
  BACKDROP_COLOR_CLASSES,
  resolveItemColor,
} from "@/components/item/colors";
import { Link } from "@/components/layout/Link";
import { CardFooterLayout } from "@/components/shared/CardFooterLayout";
import { FormattedText } from "@/components/shared/FormattedText";
import {
  CardContent,
  CardDescription,
  CardTitle,
  Card as UICard,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useConditions } from "@/lib/hooks/useConditions";
import { maybePeriod } from "@/lib/text";
import type { Spell, SpellSchool, SpellTarget, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getSpellSchoolUrl } from "@/lib/utils/url";

interface CardProps {
  spellSchool: SpellSchool;
  creator?: User | null;
  link?: boolean;
  mini?: boolean;
  className?: string;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

const formatActions = (actions: number): string => {
  if (actions === 1) return "1 Action";
  return `${actions} Actions`;
};

const TARGET_LABELS = {
  self: "Self",
  single: "Single Target",
  "single+": "Single Target+",
  multi: "Multi-Target",
  aoe: "AoE",
  special: "Special",
} as const;

const formatTier = (tier: number, utility?: boolean): string =>
  tier === 0 && utility ? "" : tier === 0 ? "Cantrip" : `Tier ${tier}`;

const trimPeriod = (text: string): string => text.replace(/\.$/, "");

const ACTION_PIP_KEYS = ["a", "b", "c", "d", "e"];

function ActionPips({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-2" aria-hidden="true">
      {count === 0 ? (
        <span className="size-2 rotate-45 border border-current" />
      ) : (
        ACTION_PIP_KEYS.slice(0, count).map((key) => (
          <span key={key} className="size-2 rotate-45 bg-current" />
        ))
      )}
    </span>
  );
}

function Divider({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="h-px flex-1 bg-border" />
      <span className="flex items-center gap-1 text-xs text-muted-foreground italic uppercase tracking-wider">
        {children}
      </span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

function IconLabel({
  Icon,
  accent,
  children,
}: {
  Icon: typeof Target;
  accent: string;
  children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <Icon className={cn("size-4 shrink-0", accent)} aria-hidden="true" />
      {children}
    </span>
  );
}

function SpellEntry({
  spell,
  mini,
  showTier = false,
  accent,
  conditions,
  formatDistance,
}: {
  spell: SpellSchool["spells"][0];
  mini: boolean;
  showTier?: boolean;
  accent: string;
  conditions: ReturnType<typeof useConditions>;
  formatDistance: (
    target: SpellTarget | undefined,
    kind: "range" | "reach"
  ) => string | undefined;
}) {
  const range = formatDistance(spell.target, "range");
  const reach = formatDistance(spell.target, "reach");
  const tierLabel = formatTier(spell.tier, spell.utility);
  const tierName = spell.tier === 0 ? "Cantrip" : `Tier ${spell.tier}`;
  const targetType = spell.target?.type;
  const labelClass =
    "mr-1 small-caps font-extrabold font-stretch-condensed italic";

  const rowLabelClass = cn(labelClass, "mr-0");
  // Line and Cone arrive as "Line 12."; every other reach is just "8.".
  const [, reachLabel = "Reach", reachValue = reach ?? ""] =
    reach?.match(/^(Line|Cone) (.*)$/) ?? [];

  // Single target is the default, so it goes unmentioned.
  const miniTarget =
    targetType && targetType !== "single" ? TARGET_LABELS[targetType] : "";

  return (
    <div className="[&_.stroke-flame]:stroke-(--spell-accent)">
      <div
        className={cn(
          "flex justify-between gap-6",
          mini ? "items-center" : "items-baseline"
        )}
      >
        <div className={cn(mini && "flex items-baseline gap-2")}>
          {mini && (
            <span
              className="w-4 shrink-0 text-center font-slab text-sm font-bold text-muted-foreground"
              title={tierName}
            >
              <span className="sr-only">{tierName}: </span>
              {spell.tier === 0 ? "C" : spell.tier}
            </span>
          )}
          <div>
            <h3 className="inline font-extrabold font-slab text-lg mr-1">
              {spell.name}
            </h3>
            {spell.damage && (
              <Swords
                className={cn("mr-1 inline size-4 align-[-0.1em]", accent)}
                aria-label="Attack"
              />
            )}
            {mini && miniTarget && (
              <span className="text-sm text-muted-foreground italic text-nowrap">
                {miniTarget}
              </span>
            )}
          </div>
        </div>
        <span
          className={cn(
            "flex items-center gap-1.5 text-sm font-bold italic small-caps text-nowrap",
            accent
          )}
        >
          {mini ? (
            <span className="sr-only">{formatActions(spell.actions)}</span>
          ) : (
            <span className="text-foreground">
              {formatActions(spell.actions)}
            </span>
          )}
          <ActionPips count={spell.actions} />
        </span>
      </div>

      {mini || (
        <div className="space-y-0.5">
          <div className="flex flex-wrap gap-x-4 gap-y-0.5">
            {showTier && tierLabel && <span>{tierLabel}</span>}
            {range && (
              <IconLabel Icon={RulerDimensionLine} accent={accent}>
                <strong className={rowLabelClass}>Range:</strong>
                {trimPeriod(range)}
              </IconLabel>
            )}
            {reach && (
              <IconLabel Icon={RulerDimensionLine} accent={accent}>
                <strong className={rowLabelClass}>{reachLabel}:</strong>
                {trimPeriod(reachValue)}
              </IconLabel>
            )}
            {targetType && targetType !== "single" && (
              <IconLabel Icon={Target} accent={accent}>
                <strong className={rowLabelClass}>
                  {TARGET_LABELS[targetType]}
                </strong>
              </IconLabel>
            )}
            {spell.concentration && (
              <IconLabel Icon={Hourglass} accent={accent}>
                <strong className={rowLabelClass}>Concentration:</strong>
                {trimPeriod(spell.concentration)}
              </IconLabel>
            )}
          </div>
          {spell.damage && (
            <div>
              <strong className={labelClass}>Damage:</strong>
              <DiceNotation text={maybePeriod(spell.damage)} />
            </div>
          )}
          {spell.description && (
            <div>
              {spell.reaction && (
                <strong className={labelClass}>Reaction:</strong>
              )}
              <FormattedText
                content={maybePeriod(spell.description)}
                conditions={conditions.allConditions}
                className="inline [&_div]:inline [&_p]:inline"
                blockStyles={false}
              />
            </div>
          )}
          {(
            [
              ["Upcast", spell.upcast],
              ["High Levels", spell.highLevels],
            ] as const
          ).map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <strong className={labelClass}>{label}:</strong>
                  {maybePeriod(value)}
                </div>
              )
          )}
        </div>
      )}
    </div>
  );
}

export function Card({
  spellSchool,
  creator,
  link = true,
  mini = false,
  className,
  selectable = false,
  selected = false,
  onSelect,
}: CardProps) {
  const conditions = useConditions();
  const effectiveLink = selectable ? false : link;

  const formatDistance = (
    target: SpellTarget | undefined,
    kind: "range" | "reach"
  ): string | undefined => {
    if (!target || target.type === "self") return undefined;
    if (target.distance == null) return undefined;
    if (kind === "reach" && target.kind === "line") {
      return `Line ${target.distance}.`;
    }
    if (kind === "reach" && target.kind === "cone") {
      return `Cone ${target.distance}.`;
    }
    return target.kind === kind ? `${target.distance}.` : undefined;
  };

  const color = resolveItemColor(spellSchool.imageColor);
  // The same tint as the header gradient's start, so pips and icons match it.
  const accent = "text-(--spell-accent)";
  const hero = (text: string) =>
    color ? `${text} text-white` : cn(text, "text-center");

  const current = spellSchool.spells.filter((s) => s.version !== 2);
  const regularSpells = current.filter((s) => !s.utility);
  const utilitySpells = current.filter((s) => s.utility);
  const legacySpells = spellSchool.spells.filter((s) => s.version === 2);

  // Full cards space children by 24px; pull dividers in to an 18px box gap
  // above and below. A leading divider gets 10px more under the header, since
  // there is no line-height leading above it, so the optical gaps match. The
  // tighter mini list needs padding instead.
  const dividerClass = mini ? "py-2" : "-mt-1.5 mb-4.5 first:mt-2.5";

  const entry = (spell: Spell, showTier = false) => (
    <SpellEntry
      key={spell.id}
      spell={spell}
      mini={mini}
      showTier={showTier}
      accent={accent}
      conditions={conditions}
      formatDistance={formatDistance}
    />
  );

  const card = (
    <UICard
      className={cn(
        color && BACKDROP_COLOR_CLASSES[color],
        // Accents: the header's start tint on the light card; lightened with
        // white on the dark card, where the dark tint falls below 3:1.
        color
          ? "[--spell-accent:color-mix(in_oklab,var(--backdrop-c1)_80%,black)] dark:[--spell-accent:color-mix(in_oklab,var(--backdrop-c1)_65%,white)]"
          : "[--spell-accent:var(--muted-foreground)]",
        mini && "mx-auto w-full max-w-sm",
        className,
        selectable && selected && "ring-2 ring-amber-500"
      )}
      {...(selectable && selected && { "data-selected": "" })}
    >
      <div className="-mt-4">
        <div
          className={cn(
            "relative space-y-1.5 overflow-hidden rounded-t-xl px-4 pt-4",
            color ? "pb-4" : "pb-0"
          )}
          style={
            color
              ? {
                  background:
                    // Lightness is capped so white text keeps 4.5:1 on pale colors.
                    "linear-gradient(135deg, color-mix(in oklab, oklch(from var(--backdrop-c1) min(l, 0.675) c h) 80%, black), color-mix(in oklab, var(--backdrop-c1) 45%, black))",
                }
              : undefined
          }
        >
          {color && spellSchool.imageIcon && (
            <GameIcon
              iconId={spellSchool.imageIcon}
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 -right-6 size-44 fill-white opacity-20"
            />
          )}
          <CardTitle
            className={hero(
              "relative text-3xl font-bold uppercase leading-tight font-slab"
            )}
          >
            {effectiveLink ? (
              <Link
                href={getSpellSchoolUrl(spellSchool)}
                className={color ? "text-inherit" : undefined}
              >
                {spellSchool.name}
              </Link>
            ) : (
              spellSchool.name
            )}
          </CardTitle>
          {mini || (
            <CardDescription className={color ? "text-white/90" : undefined}>
              {spellSchool.description && (
                <FormattedText
                  className={cn(
                    "relative text-base italic [&_p_~_p]:mt-0.5",
                    color
                      ? "text-white/90"
                      : "text-center text-muted-foreground"
                  )}
                  content={spellSchool.description}
                  conditions={conditions.allConditions}
                />
              )}
            </CardDescription>
          )}
        </div>
      </div>

      <CardContent className={cn(selectable && "pointer-events-none")}>
        <div className={cn(mini ? "space-y-1" : "space-y-6")}>
          {mini
            ? regularSpells.map((spell) => entry(spell))
            : regularSpells.map((spell, i) => (
                <Fragment key={spell.id}>
                  {spell.tier !== regularSpells[i - 1]?.tier && (
                    <Divider className={dividerClass}>
                      {spell.tier === 0 ? "Cantrips" : `Tier ${spell.tier}`}
                    </Divider>
                  )}
                  {entry(spell)}
                </Fragment>
              ))}
          {utilitySpells.length > 0 && (
            <>
              <Divider className={dividerClass}>Utility</Divider>
              {utilitySpells.map((spell) => entry(spell, true))}
            </>
          )}
          {legacySpells.length > 0 && (
            <>
              <Divider className={dividerClass}>
                Legacy Spells
                <Tooltip>
                  <TooltipTrigger
                    aria-label="About legacy spells"
                    className="cursor-help"
                  >
                    <Info className="size-3.5" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent>
                    These spells are part of an older version of Nimble.
                  </TooltipContent>
                </Tooltip>
              </Divider>
              {legacySpells.map((spell) => entry(spell, true))}
            </>
          )}
        </div>
      </CardContent>

      <CardFooterLayout
        className={cn(selectable && "relative z-40")}
        creator={creator || spellSchool.creator}
        source={spellSchool.source}
        awards={spellSchool.awards}
        reactionsSlot={
          !selectable &&
          spellSchool.id && (
            <EntityReactions
              entityType="spellSchool"
              entityId={spellSchool.id}
              likeCount={spellSchool.likeCount}
            />
          )
        }
      />
    </UICard>
  );

  if (selectable) {
    return (
      <div
        className={cn(
          "w-full cursor-pointer relative text-left transition-[filter] duration-150 hover:drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]",
          selected && "drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]"
        )}
      >
        <button
          type="button"
          aria-label={`Select ${spellSchool.name}`}
          aria-pressed={selected}
          className="absolute inset-0 z-30 rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          onClick={onSelect}
        />
        {card}
      </div>
    );
  }

  return card;
}
