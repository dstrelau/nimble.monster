"use client";

import { CollectionPlateCard } from "@/components/collection/CollectionPlateCard";
import type { CollectionOverview } from "@/lib/types";

export function CollectionImagePreview({
  collection,
}: {
  collection: CollectionOverview;
}) {
  return (
    <div
      id={`collection-${collection.id}`}
      className="mx-auto w-full max-w-md bg-background p-8"
    >
      <CollectionPlateCard collection={collection} />
    </div>
  );
}
