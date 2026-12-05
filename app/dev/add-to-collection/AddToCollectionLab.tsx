"use client";

import { useState } from "react";
import {
  AddToCollectionPicker,
  type NewCollectionInput,
} from "@/components/collection/AddToCollectionPicker";
import { Dialog } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { CollectionOverview } from "@/lib/types";
import {
  COLLECTION_COUNTS,
  type CollectionCount,
  ENTITY_LABEL,
  ENTITY_NAME,
  initialContainingIds,
  makeCollections,
} from "./fixtures";

export function AddToCollectionLab() {
  const [count, setCount] = useState<CollectionCount>(4);
  const [collections, setCollections] = useState(() => makeCollections(4));
  const [containingIds, setContainingIds] = useState(() =>
    initialContainingIds(makeCollections(4))
  );
  const [resetKey, setResetKey] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const load = (next: CollectionCount) => {
    const nextCollections = makeCollections(next);
    setCount(next);
    setCollections(nextCollections);
    setContainingIds(initialContainingIds(nextCollections));
    setMessage(null);
    setResetKey((k) => k + 1);
  };

  // The real dialog closes after a successful add; the lab reopens it so the
  // updated "already added" state is visible.
  const handleAdd = (collectionId: string) => {
    const target = collections.find((c) => c.id === collectionId);
    setContainingIds((prev) => new Set(prev).add(collectionId));
    setMessage(`Added ${ENTITY_NAME} to ${target?.name}. The dialog closes.`);
    setResetKey((k) => k + 1);
  };

  const handleCreate = ({ name, visibility }: NewCollectionInput) => {
    const [template] = makeCollections(1);
    const created: CollectionOverview = {
      ...template,
      id: crypto.randomUUID(),
      name,
      visibility,
      monsters: template.monsters.slice(0, 1),
      items: [],
      itemCount: 0,
      standardCount: 1,
      legendaryCount: 0,
      companions: [],
      customRules: [],
      randomTables: [],
      likeCount: 0,
      createdAt: new Date(),
    };
    setCollections((prev) => [created, ...prev]);
    setContainingIds((prev) => new Set(prev).add(created.id));
    setMessage(`Created ${name} and added ${ENTITY_NAME}. The dialog closes.`);
    setResetKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-slab font-black text-4xl">Add to collection</h1>
        <p className="text-muted-foreground">
          Rich list prototype with search, sort, an already-added state and
          inline collection creation. Data is fixture data; nothing is saved.
        </p>
      </header>
      <ToggleGroup
        type="single"
        variant="outline"
        value={String(count)}
        onValueChange={(v) => {
          if (v) load(Number(v) as CollectionCount);
        }}
      >
        {COLLECTION_COUNTS.map((n) => (
          <ToggleGroupItem key={n} value={String(n)}>
            {n === 0 ? "No collections" : `${n} collections`}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
      <Dialog open>
        <div className="bg-background grid w-full gap-4 mx-auto rounded-lg border p-6 shadow-lg sm:max-w-lg">
          <AddToCollectionPicker
            key={`${count}-${resetKey}`}
            entityLabel={ENTITY_LABEL}
            collections={collections}
            containingIds={containingIds}
            isPending={false}
            onAdd={handleAdd}
            onCreate={handleCreate}
          />
        </div>
      </Dialog>
    </div>
  );
}
