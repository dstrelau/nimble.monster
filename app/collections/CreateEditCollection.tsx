"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Drama,
  HandFist,
  HeartHandshake,
  NotebookPen,
  Scroll,
  Shield,
  Swords,
  Table2,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { saveCollection } from "@/app/%5Factions/_editors/contract";
import { CollectionCard } from "@/components/collection/CollectionCard";
import { ConditionValidationIcon } from "@/components/condition/ConditionValidationIcon";
import { Goblin } from "@/components/icons/goblin";
import { SelectableMonsterGrid } from "@/components/monster/SelectableMonsterGrid";
import { acknowledgePublication } from "@/components/support/SupportNotices";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { call } from "@/lib/contract";
import type { CustomRuleMini } from "@/lib/db/custom-rule";
import type { Ancestry } from "@/lib/services/ancestries";
import type { AncestryMini } from "@/lib/services/ancestries/types";
import type { Background } from "@/lib/services/backgrounds";
import type { BackgroundMini } from "@/lib/services/backgrounds/types";
import type { FeaturedMembership } from "@/lib/services/collections/queries";
import type { Item, ItemMini } from "@/lib/services/items";
import type { BestiaryEntry, BestiaryEntryMini } from "@/lib/services/monsters";
import type {
  Class,
  ClassMini,
  Collection,
  Companion,
  CompanionMini,
  RandomTableMini,
  SpellSchool,
  SpellSchoolMini,
  Subclass,
  SubclassMini,
} from "@/lib/types";
import { UNKNOWN_USER, ValidCollectionDisplayOrders } from "@/lib/types";
import { getCollectionUrl } from "@/lib/utils/url";
import { VisibilityToggle } from "./[id]/edit/VisibilityToggle";
import { SelectableAncestryGrid } from "./SelectableAncestryGrid";
import { SelectableBackgroundGrid } from "./SelectableBackgroundGrid";
import { SelectableClassGrid } from "./SelectableClassGrid";
import { SelectableCompanionGrid } from "./SelectableCompanionGrid";
import { SelectableCustomRuleGrid } from "./SelectableCustomRuleGrid";
import { SelectableItemGrid } from "./SelectableItemGrid";
import { SelectableRandomTableGrid } from "./SelectableRandomTableGrid";
import { SelectableSpellSchoolGrid } from "./SelectableSpellSchoolGrid";
import { SelectableSubclassGrid } from "./SelectableSubclassGrid";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  visibility: z.enum(["public", "private"]),
  displayOrder: z.enum(ValidCollectionDisplayOrders),
  monsteryMondaySequence: z.string(),
});

type FormData = z.infer<typeof formSchema>;

const DISPLAY_ORDER_LABELS: Record<FormData["displayOrder"], string> = {
  alphabetical: "Alphabetical",
  type: "By Type",
};

interface Props {
  collection: Collection;
  onSubmit?: (
    data: FormData & { monsters: BestiaryEntryMini[]; items: ItemMini[] }
  ) => Promise<void>;
  isCreating?: boolean;
  submitLabel?: string;
  /** Current Monstery Monday membership; omit to hide the control. */
  monsteryMonday?: FeaturedMembership;
}

export function CreateEditCollection({
  collection,
  onSubmit,
  isCreating = false,
  submitLabel = "Save",
  monsteryMonday,
}: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [featured, setFeatured] = useState(monsteryMonday?.featured);
  const monsteryMondayId = useId();

  const [selectedMonsters, setSelectedMonsters] = useState<
    Map<string, BestiaryEntry | BestiaryEntryMini>
  >(() => new Map(collection.monsters.map((m) => [m.id, m])));

  const [selectedItems, setSelectedItems] = useState<
    Map<string, Item | ItemMini>
  >(() => new Map(collection.items.map((i) => [i.id, i])));

  const selectedMonsterIds = useMemo(
    () => new Set(selectedMonsters.keys()),
    [selectedMonsters]
  );
  const selectedItemIds = useMemo(
    () => new Set(selectedItems.keys()),
    [selectedItems]
  );

  const currentMonsters = useMemo(
    () => [...selectedMonsters.values()],
    [selectedMonsters]
  );
  const currentItems = useMemo(
    () => [...selectedItems.values()] as ItemMini[],
    [selectedItems]
  );

  const handleMonsterToggle = (monster: BestiaryEntry) => {
    setSelectedMonsters((prev) => {
      const next = new Map(prev);
      if (next.has(monster.id)) {
        next.delete(monster.id);
      } else {
        next.set(monster.id, monster);
      }
      return next;
    });
  };

  const handleItemToggle = (item: Item) => {
    setSelectedItems((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, item);
      }
      return next;
    });
  };

  const [selectedCompanions, setSelectedCompanions] = useState<
    Map<string, Companion | CompanionMini>
  >(() => new Map((collection.companions ?? []).map((c) => [c.id, c])));
  const [selectedAncestries, setSelectedAncestries] = useState<
    Map<string, Ancestry | AncestryMini>
  >(() => new Map((collection.ancestries ?? []).map((a) => [a.id, a])));
  const [selectedBackgrounds, setSelectedBackgrounds] = useState<
    Map<string, Background | BackgroundMini>
  >(() => new Map((collection.backgrounds ?? []).map((b) => [b.id, b])));
  const [selectedSubclasses, setSelectedSubclasses] = useState<
    Map<string, Subclass | SubclassMini>
  >(() => new Map((collection.subclasses ?? []).map((s) => [s.id, s])));
  const [selectedSpellSchools, setSelectedSpellSchools] = useState<
    Map<string, SpellSchool | SpellSchoolMini>
  >(() => new Map((collection.spellSchools ?? []).map((s) => [s.id, s])));
  const [selectedClasses, setSelectedClasses] = useState<
    Map<string, Class | ClassMini>
  >(() => new Map((collection.classes ?? []).map((c) => [c.id, c])));

  const [selectedCustomRules, setSelectedCustomRules] = useState<
    Map<string, CustomRuleMini>
  >(() => new Map((collection.customRules ?? []).map((r) => [r.id, r])));

  const [selectedRandomTables, setSelectedRandomTables] = useState<
    Map<string, RandomTableMini>
  >(() => new Map((collection.randomTables ?? []).map((t) => [t.id, t])));

  const selectedCompanionIds = useMemo(
    () => new Set(selectedCompanions.keys()),
    [selectedCompanions]
  );
  const selectedAncestryIds = useMemo(
    () => new Set(selectedAncestries.keys()),
    [selectedAncestries]
  );
  const selectedBackgroundIds = useMemo(
    () => new Set(selectedBackgrounds.keys()),
    [selectedBackgrounds]
  );
  const selectedSubclassIds = useMemo(
    () => new Set(selectedSubclasses.keys()),
    [selectedSubclasses]
  );
  const selectedSpellSchoolIds = useMemo(
    () => new Set(selectedSpellSchools.keys()),
    [selectedSpellSchools]
  );
  const selectedClassIds = useMemo(
    () => new Set(selectedClasses.keys()),
    [selectedClasses]
  );

  const selectedCustomRuleIds = useMemo(
    () => new Set(selectedCustomRules.keys()),
    [selectedCustomRules]
  );

  const selectedRandomTableIds = useMemo(
    () => new Set(selectedRandomTables.keys()),
    [selectedRandomTables]
  );
  const currentRandomTables = useMemo(
    () => [...selectedRandomTables.values()],
    [selectedRandomTables]
  );

  const currentCompanions = useMemo(
    () => [...selectedCompanions.values()] as CompanionMini[],
    [selectedCompanions]
  );
  const currentAncestries = useMemo(
    () => [...selectedAncestries.values()] as AncestryMini[],
    [selectedAncestries]
  );
  const currentBackgrounds = useMemo(
    () => [...selectedBackgrounds.values()] as BackgroundMini[],
    [selectedBackgrounds]
  );
  const currentSubclasses = useMemo(
    () => [...selectedSubclasses.values()] as SubclassMini[],
    [selectedSubclasses]
  );
  const currentSpellSchools = useMemo(
    () => [...selectedSpellSchools.values()] as SpellSchoolMini[],
    [selectedSpellSchools]
  );
  const currentClasses = useMemo(
    () => [...selectedClasses.values()] as ClassMini[],
    [selectedClasses]
  );

  const currentCustomRules = useMemo(
    () => [...selectedCustomRules.values()],
    [selectedCustomRules]
  );

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: collection.name,
      description: collection.description || "",
      visibility: collection.visibility,
      displayOrder: collection.displayOrder ?? "type",
      monsteryMondaySequence: String(monsteryMonday?.sequence ?? ""),
    },
  });

  const { watch } = form;
  const watchedValues = watch();

  const arraysEqual = (a: string[], b: string[]) =>
    JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

  const isDirty = isCreating
    ? watchedValues.name.trim() !== ""
    : watchedValues.name !== collection.name ||
      watchedValues.description !== (collection.description || "") ||
      watchedValues.visibility !== collection.visibility ||
      watchedValues.displayOrder !== (collection.displayOrder ?? "type") ||
      featured !== monsteryMonday?.featured ||
      (featured &&
        watchedValues.monsteryMondaySequence !==
          String(monsteryMonday?.sequence)) ||
      !arraysEqual(
        [...selectedMonsterIds],
        collection.monsters.map((m) => m.id)
      ) ||
      !arraysEqual(
        [...selectedItemIds],
        collection.items.map((i) => i.id)
      ) ||
      !arraysEqual(
        [...selectedCompanionIds],
        (collection.companions ?? []).map((c) => c.id)
      ) ||
      !arraysEqual(
        [...selectedAncestryIds],
        (collection.ancestries ?? []).map((a) => a.id)
      ) ||
      !arraysEqual(
        [...selectedBackgroundIds],
        (collection.backgrounds ?? []).map((b) => b.id)
      ) ||
      !arraysEqual(
        [...selectedSubclassIds],
        (collection.subclasses ?? []).map((s) => s.id)
      ) ||
      !arraysEqual(
        [...selectedSpellSchoolIds],
        (collection.spellSchools ?? []).map((s) => s.id)
      ) ||
      !arraysEqual(
        [...selectedClassIds],
        (collection.classes ?? []).map((c) => c.id)
      ) ||
      !arraysEqual(
        [...selectedCustomRuleIds],
        (collection.customRules ?? []).map((r) => r.id)
      ) ||
      !arraysEqual(
        [...selectedRandomTableIds],
        (collection.randomTables ?? []).map((t) => t.id)
      );

  const handleSubmit = async (data: FormData) => {
    const sequence = Number(data.monsteryMondaySequence);
    if (featured && !(Number.isInteger(sequence) && sequence >= 1)) {
      form.setError("monsteryMondaySequence", {
        message: "Enter a week number of 1 or more",
      });
      return;
    }
    setIsSubmitting(true);
    if (onSubmit) {
      try {
        await onSubmit({
          ...data,
          monsters: currentMonsters,
          items: currentItems,
        });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    try {
      const result = await call(saveCollection, {
        id: isCreating ? undefined : collection.id,
        name: data.name,
        visibility: data.visibility,
        displayOrder: data.displayOrder,
        description: data.description || undefined,
        monsterIds: currentMonsters.map((entity) => entity.id),
        itemIds: currentItems.map((entity) => entity.id),
        companionIds: currentCompanions.map((entity) => entity.id),
        ancestryIds: currentAncestries.map((entity) => entity.id),
        backgroundIds: currentBackgrounds.map((entity) => entity.id),
        subclassIds: currentSubclasses.map((entity) => entity.id),
        spellSchoolIds: currentSpellSchools.map((entity) => entity.id),
        classIds: currentClasses.map((entity) => entity.id),
        customRuleIds: currentCustomRules.map((entity) => entity.id),
        randomTableIds: currentRandomTables.map((entity) => entity.id),
        monsteryMonday: featured,
        monsteryMondaySequence: featured ? sequence : undefined,
      });
      acknowledgePublication(
        isCreating ? undefined : collection.visibility,
        data.visibility
      );
      router.push(getCollectionUrl(result));
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error ? error.message : "Failed to save collection",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const makeToggle = <T extends { id: string }>(
    setter: React.Dispatch<React.SetStateAction<Map<string, T>>>
  ) => {
    return (entity: T) => {
      setter((prev) => {
        const next = new Map(prev);
        if (next.has(entity.id)) {
          next.delete(entity.id);
        } else {
          next.set(entity.id, entity);
        }
        return next;
      });
    };
  };

  const handleCompanionToggle = makeToggle(setSelectedCompanions);
  const handleAncestryToggle = makeToggle(setSelectedAncestries);
  const handleBackgroundToggle = makeToggle(setSelectedBackgrounds);
  const handleSubclassToggle = makeToggle(setSelectedSubclasses);
  const handleSpellSchoolToggle = makeToggle(setSelectedSpellSchools);
  const handleClassToggle = makeToggle(setSelectedClasses);
  const handleCustomRuleToggle = makeToggle(setSelectedCustomRules);
  const handleRandomTableToggle = makeToggle(setSelectedRandomTables);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-col gap-4"
      >
        <div className="flex justify-between grow-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    className="w-full md:w-80"
                    placeholder="Name"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? "Saving…" : isCreating ? "Create" : submitLabel}
          </Button>
        </div>

        <div className="flex gap-8">
          <div className="flex flex-col gap-4 grow">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Description
                    <ConditionValidationIcon text={field.value} />
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      className="w-full"
                      placeholder="Description"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="visibility"
              render={({ field }) => (
                <VisibilityToggle
                  value={field.value}
                  onChangeAction={field.onChange}
                />
              )}
            />

            <FormField
              control={form.control}
              name="displayOrder"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display Order</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ValidCollectionDisplayOrders.map((value) => (
                        <SelectItem key={value} value={value}>
                          {DISPLAY_ORDER_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {featured !== undefined && (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Switch
                    id={monsteryMondayId}
                    checked={featured}
                    onCheckedChange={setFeatured}
                  />
                  <Label
                    htmlFor={monsteryMondayId}
                    className="text-sm font-medium"
                  >
                    Monstery Monday
                  </Label>
                </div>
                <div className="text-xs text-muted-foreground">
                  {featured
                    ? watchedValues.visibility === "public"
                      ? "This collection appears on the Monstery Monday page."
                      : "This collection appears on the Monstery Monday page once it is public."
                    : "This collection is not part of Monstery Monday."}
                </div>
                {featured && (
                  <FormField
                    control={form.control}
                    name="monsteryMondaySequence"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Week</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            step={1}
                            className="w-24"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            )}

            <Separator />
            <Tabs defaultValue="companions">
              <TabsList
                aria-label="Collection content"
                className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4"
              >
                <TabsTrigger className="min-h-11" value="companions">
                  <HeartHandshake className="size-5" />
                  Companions
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="monsters">
                  <Goblin className="size-5" />
                  Monsters
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="hazards">
                  <TriangleAlert className="size-5" />
                  Hazards
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="items">
                  <Shield className="size-5" />
                  Items
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="spellSchools">
                  <WandSparkles className="size-5" />
                  Spells
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="ancestries">
                  <Scroll className="size-5" />
                  Ancestries
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="backgrounds">
                  <Drama className="size-5" />
                  Backgrounds
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="classes">
                  <Swords className="size-5" />
                  Classes
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="subclasses">
                  <HandFist className="size-5" />
                  Subclasses
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="customRules">
                  <NotebookPen className="size-5" />
                  Rules
                </TabsTrigger>
                <TabsTrigger className="min-h-11" value="randomTables">
                  <Table2 className="size-5" />
                  Tables
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="monsters"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableMonsterGrid
                  entityType="monsters"
                  selectedIds={selectedMonsterIds}
                  onToggle={handleMonsterToggle}
                />
              </TabsContent>

              <TabsContent
                value="hazards"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableMonsterGrid
                  entityType="hazards"
                  selectedIds={selectedMonsterIds}
                  onToggle={handleMonsterToggle}
                />
              </TabsContent>

              <TabsContent value="items" className="flex flex-col gap-4 grow-2">
                <SelectableItemGrid
                  selectedIds={selectedItemIds}
                  onToggle={handleItemToggle}
                />
              </TabsContent>

              <TabsContent
                value="companions"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableCompanionGrid
                  selectedIds={selectedCompanionIds}
                  onToggle={handleCompanionToggle}
                />
              </TabsContent>

              <TabsContent
                value="ancestries"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableAncestryGrid
                  selectedIds={selectedAncestryIds}
                  onToggle={handleAncestryToggle}
                />
              </TabsContent>

              <TabsContent
                value="backgrounds"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableBackgroundGrid
                  selectedIds={selectedBackgroundIds}
                  onToggle={handleBackgroundToggle}
                />
              </TabsContent>

              <TabsContent
                value="subclasses"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableSubclassGrid
                  selectedIds={selectedSubclassIds}
                  onToggle={handleSubclassToggle}
                />
              </TabsContent>

              <TabsContent
                value="classes"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableClassGrid
                  selectedIds={selectedClassIds}
                  onToggle={handleClassToggle}
                />
              </TabsContent>

              <TabsContent
                value="customRules"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableCustomRuleGrid
                  selectedIds={selectedCustomRuleIds}
                  onToggle={handleCustomRuleToggle}
                />
              </TabsContent>

              <TabsContent
                value="randomTables"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableRandomTableGrid
                  selectedIds={selectedRandomTableIds}
                  onToggle={handleRandomTableToggle}
                />
              </TabsContent>

              <TabsContent
                value="spellSchools"
                className="flex flex-col gap-4 grow-2"
              >
                <SelectableSpellSchoolGrid
                  selectedIds={selectedSpellSchoolIds}
                  onToggle={handleSpellSchoolToggle}
                />
              </TabsContent>
            </Tabs>
          </div>

          <div className="hidden lg:block min-w-sm">
            <CollectionCard
              collection={{
                ...collection,
                name: watchedValues.name,
                monsters: currentMonsters,
                items: currentItems,
                companions: currentCompanions,
                ancestries: currentAncestries,
                backgrounds: currentBackgrounds,
                subclasses: currentSubclasses,
                classes: currentClasses,
                customRules: currentCustomRules,
                randomTables: currentRandomTables,
                spellSchools: currentSpellSchools,
                creator: session?.user || UNKNOWN_USER,
              }}
              limit={Infinity}
              onRemoveMonsterAction={(id) =>
                setSelectedMonsters((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveItemAction={(id) =>
                setSelectedItems((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveCompanionAction={(id) =>
                setSelectedCompanions((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveAncestryAction={(id) =>
                setSelectedAncestries((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveBackgroundAction={(id) =>
                setSelectedBackgrounds((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveSubclassAction={(id) =>
                setSelectedSubclasses((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveClassAction={(id) =>
                setSelectedClasses((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveCustomRuleAction={(id) =>
                setSelectedCustomRules((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveRandomTableAction={(id) =>
                setSelectedRandomTables((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveSpellSchoolAction={(id) =>
                setSelectedSpellSchools((prev) => {
                  const next = new Map(prev);
                  next.delete(id);
                  return next;
                })
              }
            />
          </div>
        </div>

        {form.formState.errors.root && (
          <div className="text-destructive text-sm">
            {form.formState.errors.root.message}
          </div>
        )}
      </form>
    </Form>
  );
}
