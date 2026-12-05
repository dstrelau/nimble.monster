"use client";

import { CircleCheck, Plus } from "lucide-react";
import { useId, useState } from "react";
import { VisibilityToggle } from "@/app/collections/[id]/edit/VisibilityToggle";
import type { CollectionSortOption } from "@/app/collections/actions";
import { CollectionCounts } from "@/components/collection/CollectionCounts";
import { CollectionFilterBar } from "@/components/collection/CollectionFilterBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldContent,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type CollectionOverview,
  CollectionVisibility,
  type CollectionVisibilityType,
} from "@/lib/types";

export interface NewCollectionInput {
  name: string;
  visibility: CollectionVisibilityType;
}

interface AddToCollectionPickerProps {
  // Singular entity name for the header, such as "monster".
  entityLabel: string;
  // undefined while the collections are loading.
  collections?: CollectionOverview[];
  loadFailed?: boolean;
  containingIds: ReadonlySet<string>;
  isPending: boolean;
  errorMessage?: string;
  onAdd: (collectionId: string) => void;
  onCreate: (input: NewCollectionInput) => void;
}

const SORT_OPTIONS: readonly CollectionSortOption[] = [
  "name",
  "-name",
  "createdAt",
  "-createdAt",
  "-likes",
];
const DEFAULT_SORT: CollectionSortOption = "-createdAt";

function filterAndSort(
  collections: CollectionOverview[],
  search: string,
  sort: CollectionSortOption
): CollectionOverview[] {
  const q = search.trim().toLowerCase();
  const matches = q
    ? collections.filter((c) => c.name.toLowerCase().includes(q))
    : collections;
  const time = (c: CollectionOverview) => c.createdAt?.getTime() ?? 0;
  const compare: Record<
    CollectionSortOption,
    (a: CollectionOverview, b: CollectionOverview) => number
  > = {
    name: (a, b) => a.name.localeCompare(b.name),
    "-name": (a, b) => b.name.localeCompare(a.name),
    createdAt: (a, b) => time(a) - time(b),
    "-createdAt": (a, b) => time(b) - time(a),
    "-likes": (a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0),
  };
  return [...matches].sort(compare[sort]);
}

const PrivateBadge = ({
  visibility,
}: {
  visibility: CollectionVisibilityType;
}) =>
  visibility === CollectionVisibility.PRIVATE && (
    <Badge variant="default" className="h-6">
      Private
    </Badge>
  );

const CollectionRow = ({
  collection,
  contains,
}: {
  collection: CollectionOverview;
  contains: boolean;
}) => {
  const id = useId();
  if (contains) {
    return (
      <div className="rounded-md bg-muted/50 text-muted-foreground">
        <FieldLabel>
          <Field orientation="horizontal">
            <CircleCheck aria-hidden className="size-4 shrink-0" />
            <span className="sr-only">Already added</span>
            <FieldContent>
              <FieldTitle>
                {collection.name}
                <PrivateBadge visibility={collection.visibility} />
              </FieldTitle>
              <CollectionCounts collection={collection} className="text-sm" />
            </FieldContent>
          </Field>
        </FieldLabel>
      </div>
    );
  }
  return (
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal">
        <RadioGroupItem value={collection.id} id={id} />
        <FieldContent>
          <FieldTitle>
            {collection.name}
            <PrivateBadge visibility={collection.visibility} />
          </FieldTitle>
          <CollectionCounts collection={collection} className="text-sm" />
        </FieldContent>
      </Field>
    </FieldLabel>
  );
};

const ErrorMessage = ({ message }: { message?: string }) =>
  message && (
    <p role="alert" className="text-destructive text-sm">
      {message}
    </p>
  );

const LOAD_FAILED_MESSAGE =
  "Your collections couldn't be loaded. Close this and try again.";

export const AddToCollectionPicker = ({
  entityLabel,
  collections: loadedCollections,
  loadFailed = false,
  containingIds,
  isPending,
  errorMessage,
  onAdd,
  onCreate,
}: AddToCollectionPickerProps) => {
  const collections = loadedCollections ?? [];
  const isLoading = !loadedCollections && !loadFailed;
  const [wantsCreate, setCreating] = useState(false);
  // With no collections there is nothing to pick, so go straight to the form.
  const creating =
    wantsCreate ||
    (loadedCollections !== undefined && collections.length === 0);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<CollectionSortOption>(DEFAULT_SORT);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState<CollectionVisibilityType>(
    CollectionVisibility.PRIVATE
  );
  const nameId = useId();

  if (creating) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>
            {collections.length === 0
              ? `You don't have any collections yet. This ${entityLabel} will be added to the new one.`
              : `This ${entityLabel} will be added to it.`}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onCreate({ name: name.trim(), visibility });
          }}
        >
          <Field>
            <Label htmlFor={nameId}>Name</Label>
            <Input
              id={nameId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ashen Road encounters"
              autoComplete="off"
              autoFocus
            />
          </Field>
          <VisibilityToggle value={visibility} onChangeAction={setVisibility} />
          <ErrorMessage message={errorMessage} />
          <div className="flex justify-between gap-2">
            {collections.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => setCreating(false)}
              >
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={!name.trim() || isPending}>
              {isPending ? "Creating..." : "Create and add"}
            </Button>
          </div>
        </form>
      </>
    );
  }

  const visible = filterAndSort(collections, search, sort);
  const selected = visible.some(
    (c) => c.id === selectedId && !containingIds.has(c.id)
  )
    ? selectedId
    : "";

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add to Collection</DialogTitle>
        <DialogDescription className="sr-only">
          Select a collection to add this {entityLabel} to.
        </DialogDescription>
      </DialogHeader>
      <CollectionFilterBar
        searchTerm={search}
        sortOption={sort}
        onSearch={(v) => setSearch(v ?? "")}
        onSortChange={(v) =>
          setSort(SORT_OPTIONS.find((option) => option === v) ?? DEFAULT_SORT)
        }
      />
      <div className="-mx-1 h-80 overflow-y-auto p-1">
        {isLoading ? (
          <div aria-hidden className="grid gap-3">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-16" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No collections match “{search.trim()}”.
          </p>
        ) : (
          <RadioGroup
            className="grid-cols-1"
            value={selected}
            onValueChange={setSelectedId}
          >
            {visible.map((c) => (
              <CollectionRow
                key={c.id}
                collection={c}
                contains={containingIds.has(c.id)}
              />
            ))}
          </RadioGroup>
        )}
      </div>
      <ErrorMessage
        message={errorMessage ?? (loadFailed ? LOAD_FAILED_MESSAGE : undefined)}
      />
      <div className="flex justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending || isLoading}
          onClick={() => setCreating(true)}
        >
          <Plus />
          New collection
        </Button>
        <Button
          type="button"
          disabled={!selected || isPending || isLoading}
          onClick={() => onAdd(selected)}
        >
          {isPending ? "Adding..." : "Add"}
        </Button>
      </div>
    </>
  );
};
