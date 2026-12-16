"use client";

import { CircleSlash2, Hash } from "lucide-react";
import {
  getAdventureCalloutPresentation,
  normalizeAdventureCalloutPresentation,
} from "@/app/adventures/calloutPresentations";
import { getAdventureNodeAnchorId } from "@/components/adventure/AdventureOutline";
import { EncounterCard } from "@/components/encounter/EncounterCard";
import { Card as ItemCard } from "@/components/item/Card";
import { Card as MonsterCard } from "@/components/monster/Card";
import { SubtablesView } from "@/components/random-table/SubtablesView";
import { Attribution } from "@/components/shared/Attribution";
import { FormattedText } from "@/components/shared/FormattedText";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Adventure, AdventureNode } from "@/lib/db/adventures";
import { useConditions } from "@/lib/hooks/useConditions";
import { toHazardMonsterView } from "@/lib/services/hazards/converters";
import type { Condition } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AdventureViewProps {
  adventure: Pick<Adventure, "name" | "tagline" | "creator" | "nodes">;
}

export const ADVENTURE_SECTION_MARKER_COLORS = [
  "text-orange-700 dark:text-orange-400",
  "text-cyan-700 dark:text-cyan-400",
  "text-emerald-700 dark:text-emerald-400",
  "text-violet-700 dark:text-violet-400",
];

// Prose at least this long prints in two columns; shorter blocks would
// leave a lone line or two in each column, so they stay full width.
const PRINT_COLUMNS_MIN_LENGTH = 400;

interface SectionMarkerData {
  number: string;
  colorClassName: string;
}

function NodeHeading({
  depth,
  title,
  anchorId,
}: {
  depth: number;
  title: string;
  anchorId: string;
}) {
  const content = (
    <>
      {title}
      <a
        href={`#${anchorId}`}
        aria-label={`Link to ${title}`}
        className="text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100 print:hidden"
      >
        <Hash className="size-5" aria-hidden="true" />
      </a>
    </>
  );
  const className =
    "group flex w-fit items-center gap-1.5 font-slab font-bold leading-tight print:break-after-avoid";

  if (depth === 0) {
    return (
      <h2
        aria-label={title}
        className={cn(className, "text-2xl tracking-tight sm:text-3xl")}
      >
        {content}
      </h2>
    );
  }
  if (depth === 1) {
    return (
      <h3 aria-label={title} className={cn(className, "text-xl sm:text-2xl")}>
        {content}
      </h3>
    );
  }
  return (
    <h4 aria-label={title} className={cn(className, "text-lg sm:text-xl")}>
      {content}
    </h4>
  );
}

function SectionMarker({ marker }: { marker: SectionMarkerData }) {
  return (
    <div
      data-testid="adventure-section-marker"
      className="flex items-center gap-4 print:break-after-avoid"
    >
      <span
        data-testid="adventure-section-marker-number"
        className={cn(
          "font-slab text-base font-bold tracking-[0.08em] tabular-nums sm:text-lg",
          marker.colorClassName
        )}
      >
        {marker.number}
      </span>
      <span
        data-testid="adventure-section-rule"
        aria-hidden="true"
        className="h-px flex-1 bg-border-strong"
      />
    </div>
  );
}

function RemovedContent() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-muted-foreground">
      <CircleSlash2 className="size-5" />
      Removed content
    </div>
  );
}

function AdventureNodeList({
  nodes,
  parentId,
  depth,
  conditions,
}: {
  nodes: AdventureNode[];
  parentId: string | null;
  depth: number;
  conditions: Condition[];
}) {
  const children = nodes
    .filter((node) => node.parentId === parentId)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  if (children.length === 0) return null;

  const sectionMarkers = new Map<string, SectionMarkerData>();
  if (depth === 0) {
    children
      .filter((child) => child.kind === "section")
      .forEach((child, index) => {
        sectionMarkers.set(child.id, {
          number: String(index + 1).padStart(2, "0"),
          colorClassName:
            ADVENTURE_SECTION_MARKER_COLORS[
              index % ADVENTURE_SECTION_MARKER_COLORS.length
            ],
        });
      });
  }

  return (
    <div className="grid grid-cols-1 gap-y-2 md:grid-cols-2 xl:grid-cols-3 print:block">
      {children.map((child) => (
        <div
          key={child.id}
          id={getAdventureNodeAnchorId(child.id)}
          className={cn(
            child.kind === "encounter"
              ? "print:inline-block print:w-1/2 print:align-top"
              : "md:col-span-2 xl:col-span-3"
          )}
        >
          <AdventureNodeView
            node={child}
            nodes={nodes}
            depth={depth}
            sectionMarker={sectionMarkers.get(child.id)}
            conditions={conditions}
          />
        </div>
      ))}
    </div>
  );
}

function AdventureNodeView({
  node,
  nodes,
  depth,
  sectionMarker,
  conditions,
}: {
  node: AdventureNode;
  nodes: AdventureNode[];
  depth: number;
  sectionMarker?: SectionMarkerData;
  conditions: Condition[];
}) {
  const children = nodes
    .filter((candidate) => candidate.parentId === node.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const content =
    node.kind !== "section" && node.content.trim() ? (
      <FormattedText content={node.content} conditions={conditions} />
    ) : null;

  if (node.kind === "callout") {
    const presentation = getAdventureCalloutPresentation(node.presentation);
    const Icon = presentation.Icon;

    return (
      <Card
        data-callout-presentation={normalizeAdventureCalloutPresentation(
          node.presentation
        )}
        data-testid="adventure-callout"
        className={cn(
          "relative my-2 overflow-hidden border border-l-4 p-0 shadow-sm print:break-inside-avoid",
          presentation.panelClassName
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -top-14 -right-12 size-32 rounded-full border-2 opacity-50 print:hidden",
            presentation.decorationClassName
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -top-7 -right-4 size-16 rounded-full opacity-40 print:hidden",
            presentation.decorationClassName
          )}
        />
        <div className="relative z-10 p-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-md",
                presentation.badgeClassName
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
            </span>
            <span
              className={cn(
                "font-sans text-xs font-bold uppercase tracking-[0.18em]",
                presentation.accentClassName
              )}
            >
              {node.title || presentation.label}
            </span>
            <span
              aria-hidden="true"
              className={cn("h-px min-w-6 flex-1", presentation.ruleClassName)}
            />
          </div>
          {content && (
            <div
              className={cn(
                "mt-1.5 text-sm leading-5",
                presentation.accentClassName
              )}
            >
              {content}
            </div>
          )}
        </div>
      </Card>
    );
  }

  if (node.kind === "encounter") {
    return (
      <section className="my-4 space-y-4">
        {node.encounter && (
          <div className="print:break-inside-avoid">
            <EncounterCard encounter={node.encounter} />
          </div>
        )}
        {node.referenceRemoved && <RemovedContent />}
        {children.length > 0 && (
          <AdventureNodeList
            nodes={nodes}
            parentId={node.id}
            depth={depth + 1}
            conditions={conditions}
          />
        )}
      </section>
    );
  }

  if (node.kind === "table") {
    return (
      <section className="my-6 space-y-4">
        {node.table && (
          <>
            <NodeHeading
              depth={depth}
              title={node.table.name}
              anchorId={getAdventureNodeAnchorId(node.id)}
            />
            {node.table.description && (
              <FormattedText
                content={node.table.description}
                conditions={conditions}
              />
            )}
            <SubtablesView
              subtables={node.table.subtables}
              subtableIds={node.subtableIds}
              conditions={conditions}
            />
            {node.subtableIds?.length &&
            !node.table.subtables.some(
              (subtable) =>
                subtable.id && node.subtableIds?.includes(subtable.id)
            ) ? (
              <RemovedContent />
            ) : null}
          </>
        )}
        {node.referenceRemoved && <RemovedContent />}
      </section>
    );
  }

  if (node.kind === "image") {
    if (!node.image) return null;
    return (
      <figure
        className={cn(
          "space-y-2 print:break-inside-avoid",
          depth === 0 ? "my-8" : "my-5"
        )}
      >
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="mx-auto block max-w-full cursor-zoom-in overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:max-w-[50%]"
              aria-label={
                node.caption
                  ? `View full size: ${node.caption}`
                  : "View image full size"
              }
            >
              {/* biome-ignore lint/performance/noImgElement: This is an already pre-sized Tigris image. */}
              <img
                src={node.image.displayUrl}
                alt={node.caption}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] border-0 bg-black/90 p-4 sm:max-w-[calc(100vw-2rem)]">
            <DialogHeader className="sr-only">
              <DialogTitle>{node.caption || "Adventure image"}</DialogTitle>
              <DialogDescription>Full-size adventure image</DialogDescription>
            </DialogHeader>
            {/* biome-ignore lint/performance/noImgElement: The lightbox intentionally displays the full-resolution original. */}
            <img
              src={node.image.originalUrl}
              alt={node.caption}
              className="mx-auto max-h-[calc(100vh-4rem)] max-w-full object-contain"
            />
          </DialogContent>
        </Dialog>
        {node.caption && (
          <figcaption className="text-center text-sm italic text-muted-foreground">
            {node.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (node.kind === "monsters" || node.kind === "items") {
    const normalMonsters = node.monsters.filter(
      (monster) =>
        monster.hazard || (!monster.legendary && !monster.members?.length)
    );
    const wideMonsters = node.monsters.filter(
      (monster) =>
        !monster.hazard &&
        (monster.legendary || Boolean(monster.members?.length))
    );
    return (
      <section className={cn("space-y-4", depth === 0 ? "mt-10" : "mt-6")}>
        {node.title && (
          <NodeHeading
            depth={depth}
            title={node.title}
            anchorId={getAdventureNodeAnchorId(node.id)}
          />
        )}
        <div
          className={cn(
            "grid gap-4",
            node.kind === "items"
              ? "md:grid-cols-3 print:grid-cols-3"
              : "md:grid-cols-2 print:grid-cols-2"
          )}
        >
          {normalMonsters.map((monster) => (
            <div key={monster.id} className="print:break-inside-avoid">
              <MonsterCard
                monster={
                  monster.hazard ? toHazardMonsterView(monster) : monster
                }
                creator={monster.creator}
                hideActions
                noInteractive
              />
            </div>
          ))}
          {node.items.map((item) => (
            <div key={item.id} className="print:break-inside-avoid">
              <ItemCard
                item={item}
                creator={item.creator}
                hideActions
                noInteractive
              />
            </div>
          ))}
          {node.kind === "items" &&
            Array.from({ length: node.missingStatblockCount }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Tombstones have no entity ID by design.
              <RemovedContent key={`missing-${index}`} />
            ))}
        </div>
        {wideMonsters.map((monster) => (
          <div
            key={monster.id}
            className="mx-auto w-full md:w-3/5 print:w-3/5 print:break-inside-avoid"
          >
            {!monster.hazard && (
              <MonsterCard
                monster={monster}
                creator={monster.creator}
                hideActions
                noInteractive
              />
            )}
          </div>
        ))}
        {node.kind === "monsters" && node.missingStatblockCount > 0 && (
          <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
            {Array.from({ length: node.missingStatblockCount }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Tombstones have no entity ID by design.
              <RemovedContent key={`missing-${index}`} />
            ))}
          </div>
        )}
        {children.length > 0 && (
          <AdventureNodeList
            nodes={nodes}
            parentId={node.id}
            depth={depth + 1}
            conditions={conditions}
          />
        )}
      </section>
    );
  }

  const isSection = node.kind === "section";
  const sectionClassName = cn("space-y-4", depth === 0 ? "mt-12" : "mt-8");

  return (
    <section
      data-adventure-section-depth={isSection ? depth : undefined}
      className={sectionClassName}
    >
      {isSection && depth === 0 && sectionMarker && (
        <SectionMarker marker={sectionMarker} />
      )}
      {node.title && (
        <NodeHeading
          depth={depth}
          title={node.title}
          anchorId={getAdventureNodeAnchorId(node.id)}
        />
      )}
      {content && (
        <div
          className={cn(
            depth === 0
              ? "text-base leading-7 sm:text-lg sm:leading-8"
              : "text-sm leading-6 sm:text-base sm:leading-7",
            node.content.length >= PRINT_COLUMNS_MIN_LENGTH &&
              "print:columns-2 print:gap-8"
          )}
        >
          {content}
        </div>
      )}
      {children.length > 0 && (
        <AdventureNodeList
          nodes={nodes}
          parentId={node.id}
          depth={depth + 1}
          conditions={conditions}
        />
      )}
    </section>
  );
}

export function AdventureView({ adventure }: AdventureViewProps) {
  const { allConditions: conditions, isLoading: conditionsLoading } =
    useConditions({
      creatorId: adventure.creator.discordId,
    });
  const roots = adventure.nodes
    .filter((node) => node.parentId === null)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  return (
    <article>
      <header className="text-center">
        <h1 className="font-slab text-3xl font-bold tracking-tight sm:text-4xl">
          {adventure.name.trim() || "Untitled adventure"}
        </h1>
        {adventure.tagline && (
          <p className="mt-3 text-base italic text-muted-foreground">
            {adventure.tagline}
          </p>
        )}
        <Attribution user={adventure.creator} className="mt-3 justify-center" />
        <div
          data-testid="adventure-header-rule"
          aria-hidden="true"
          className="mt-8 border-t-4 border-foreground/70 pt-1"
        >
          <div className="h-px bg-border-strong" />
        </div>
      </header>

      {roots.length > 0 ? (
        <AdventureNodeList
          key={conditionsLoading ? "conditions-loading" : "conditions-ready"}
          nodes={adventure.nodes}
          parentId={null}
          depth={0}
          conditions={conditionsLoading ? [] : conditions}
        />
      ) : (
        <p className="mt-10 text-muted-foreground">
          This adventure does not have any sections yet.
        </p>
      )}
    </article>
  );
}
