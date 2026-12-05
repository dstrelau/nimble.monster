"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyPlus } from "lucide-react";
import { useSession } from "next-auth/react";
import { useState } from "react";
import {
  type SaveCollectionInput,
  saveCollection,
} from "@/app/%5Factions/_editors/contract";
import { addAncestryToCollection } from "@/app/%5Factions/addAncestryToCollection/contract";
import { addBackgroundToCollection } from "@/app/%5Factions/addBackgroundToCollection/contract";
import { addCompanionToCollection } from "@/app/%5Factions/addCompanionToCollection/contract";
import { addCustomRuleToCollection } from "@/app/%5Factions/addCustomRuleToCollection/contract";
import { addItemToCollection } from "@/app/%5Factions/addItemToCollection/contract";
import { addMonsterToCollection } from "@/app/%5Factions/addMonsterToCollection/contract";
import { addRandomTableToCollection } from "@/app/%5Factions/addRandomTableToCollection/contract";
import { addSpellSchoolToCollection } from "@/app/%5Factions/addSpellSchoolToCollection/contract";
import { addSubclassToCollection } from "@/app/%5Factions/addSubclassToCollection/contract";
import { ownCollectionsQueryOptions } from "@/app/collections/ownCollectionsQueryOptions";
import {
  AddToCollectionPicker,
  type NewCollectionInput,
} from "@/components/collection/AddToCollectionPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { call } from "@/lib/contract";
import type { CollectionOverview } from "@/lib/types";

type AddToCollectionDialogProps =
  | { type: "monster"; monsterId: string }
  | { type: "hazard"; monsterId: string }
  | { type: "item"; itemId: string }
  | { type: "spellSchool"; spellSchoolId: string }
  | { type: "companion"; companionId: string }
  | { type: "ancestry"; ancestryId: string }
  | { type: "background"; backgroundId: string }
  | { type: "subclass"; subclassId: string }
  | { type: "customRule"; customRuleId: string }
  | { type: "randomTable"; randomTableId: string };

export const AddToCollectionDialog = (props: AddToCollectionDialogProps) => {
  const { data: session, status } = useSession();
  if (status !== "authenticated" || !session?.user?.id) return null;
  return (
    <SessionCollectionDialog
      key={session.user.id}
      {...props}
      userId={session.user.id}
    />
  );
};

const entityLabels: Record<AddToCollectionDialogProps["type"], string> = {
  monster: "monster",
  hazard: "hazard",
  item: "item",
  spellSchool: "spell school",
  companion: "companion",
  ancestry: "ancestry",
  background: "background",
  subclass: "subclass",
  customRule: "custom rule",
  randomTable: "reference table",
};

function isInCollection(
  collection: CollectionOverview,
  props: AddToCollectionDialogProps
): boolean {
  switch (props.type) {
    case "monster":
    case "hazard":
      return collection.monsters.some((m) => m.id === props.monsterId);
    case "item":
      return collection.items.some((i) => i.id === props.itemId);
    case "spellSchool":
      return collection.spellSchools.some((s) => s.id === props.spellSchoolId);
    case "companion":
      return collection.companions.some((c) => c.id === props.companionId);
    case "ancestry":
      return collection.ancestries.some((a) => a.id === props.ancestryId);
    case "background":
      return collection.backgrounds.some((b) => b.id === props.backgroundId);
    case "subclass":
      return collection.subclasses.some((s) => s.id === props.subclassId);
    case "customRule":
      return collection.customRules.some((r) => r.id === props.customRuleId);
    case "randomTable":
      return collection.randomTables.some((t) => t.id === props.randomTableId);
  }
}

type AddTarget =
  | { collectionId: string; newCollection?: undefined }
  | { newCollection: NewCollectionInput; collectionId?: undefined };

type ContentIds = Required<
  Pick<
    SaveCollectionInput,
    | "monsterIds"
    | "itemIds"
    | "companionIds"
    | "ancestryIds"
    | "backgroundIds"
    | "subclassIds"
    | "spellSchoolIds"
    | "classIds"
    | "customRuleIds"
    | "randomTableIds"
  >
>;

const NO_CONTENT: ContentIds = {
  monsterIds: [],
  itemIds: [],
  companionIds: [],
  ancestryIds: [],
  backgroundIds: [],
  subclassIds: [],
  spellSchoolIds: [],
  classIds: [],
  customRuleIds: [],
  randomTableIds: [],
};

function contentIds(props: AddToCollectionDialogProps): Partial<ContentIds> {
  switch (props.type) {
    case "monster":
    case "hazard":
      return { monsterIds: [props.monsterId] };
    case "item":
      return { itemIds: [props.itemId] };
    case "spellSchool":
      return { spellSchoolIds: [props.spellSchoolId] };
    case "companion":
      return { companionIds: [props.companionId] };
    case "ancestry":
      return { ancestryIds: [props.ancestryId] };
    case "background":
      return { backgroundIds: [props.backgroundId] };
    case "subclass":
      return { subclassIds: [props.subclassId] };
    case "customRule":
      return { customRuleIds: [props.customRuleId] };
    case "randomTable":
      return { randomTableIds: [props.randomTableId] };
  }
}

function addToExistingCollection(
  props: AddToCollectionDialogProps,
  collectionId: string
) {
  switch (props.type) {
    case "monster":
    case "hazard":
      return call(addMonsterToCollection, {
        monsterId: props.monsterId,
        collectionId,
      });
    case "item":
      return call(addItemToCollection, { itemId: props.itemId, collectionId });
    case "spellSchool":
      return call(addSpellSchoolToCollection, {
        spellSchoolId: props.spellSchoolId,
        collectionId,
      });
    case "companion":
      return call(addCompanionToCollection, {
        companionId: props.companionId,
        collectionId,
      });
    case "ancestry":
      return call(addAncestryToCollection, {
        ancestryId: props.ancestryId,
        collectionId,
      });
    case "background":
      return call(addBackgroundToCollection, {
        backgroundId: props.backgroundId,
        collectionId,
      });
    case "subclass":
      return call(addSubclassToCollection, {
        subclassId: props.subclassId,
        collectionId,
      });
    case "customRule":
      return call(addCustomRuleToCollection, {
        customRuleId: props.customRuleId,
        collectionId,
      });
    case "randomTable":
      return call(addRandomTableToCollection, {
        randomTableId: props.randomTableId,
        collectionId,
      });
  }
}

const SessionCollectionDialog = (
  props: AddToCollectionDialogProps & { userId: string }
) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const ownCollections = useQuery(ownCollectionsQueryOptions(props.userId));
  const collections = ownCollections.data?.collections;

  const mutation = useMutation({
    mutationFn: async (target: AddTarget) => {
      if (target.newCollection) {
        // Creates the collection with the entity already in it, in one request.
        await call(saveCollection, {
          ...target.newCollection,
          ...NO_CONTENT,
          ...contentIds(props),
        });
      } else {
        await addToExistingCollection(props, target.collectionId);
      }
    },
    onSuccess: () => {
      setOpen(false);
      return queryClient.invalidateQueries({
        queryKey: ownCollectionsQueryOptions(props.userId).queryKey,
      });
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) mutation.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <CopyPlus />
          Add to Collection
        </Button>
      </DialogTrigger>
      <DialogContent>
        <AddToCollectionPicker
          entityLabel={entityLabels[props.type]}
          collections={collections}
          loadFailed={ownCollections.isError}
          containingIds={
            new Set(
              collections
                ?.filter((c) => isInCollection(c, props))
                .map((c) => c.id)
            )
          }
          isPending={mutation.isPending}
          errorMessage={mutation.error?.message}
          onAdd={(collectionId) => mutation.mutate({ collectionId })}
          onCreate={(newCollection) => mutation.mutate({ newCollection })}
        />
      </DialogContent>
    </Dialog>
  );
};
