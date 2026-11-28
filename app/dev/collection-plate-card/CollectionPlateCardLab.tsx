"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useMemo } from "react";
import { CollectionPlateCard } from "@/components/collection/CollectionPlateCard";
import { entityReactionsQueryOptions } from "@/lib/hooks/entityReactionsQueryOptions";
import { PLATE_CARD_FIXTURES } from "./fixtures";

export function CollectionPlateCardLab() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;

  // Fixture ids aren't in the database, so a signed-in viewer's reactions
  // request would replace each fixture's like count with 0. Seed the card's
  // reaction query with the fixture's count and never refetch it.
  useMemo(() => {
    queryClient.setQueryDefaults(["reactions", "collection"], {
      staleTime: Number.POSITIVE_INFINITY,
    });
    for (const { collection } of PLATE_CARD_FIXTURES) {
      queryClient.setQueryData(
        entityReactionsQueryOptions("collection", collection.id, userId)
          .queryKey,
        {
          counts: { thumbs_up: collection.likeCount ?? 0, thumbs_down: 0 },
          mine: [],
        }
      );
    }
  }, [queryClient, userId]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-slab font-black text-4xl">Collection plate card</h1>
        <p className="text-muted-foreground">
          One of every entity type plus edge cases, rendered in the same grid
          the collections list uses. Like counts come from each fixture, not the
          database.
        </p>
      </header>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 items-start">
        {PLATE_CARD_FIXTURES.map(({ label, note, collection }) => (
          <section key={collection.id} className="space-y-2">
            <div>
              <h2 className="font-semibold">{label}</h2>
              <p className="text-sm text-muted-foreground">{note}</p>
            </div>
            <CollectionPlateCard collection={collection} />
          </section>
        ))}
      </div>
    </div>
  );
}
