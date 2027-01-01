"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Eye, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  type Control,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { z } from "zod";
import {
  createSubclass,
  updateSubclass,
} from "@/app/%5Factions/_subclass/contract";
import { subclassClassOptionsQueryOptions } from "@/app/subclasses/hooks";
import { ConditionValidationIcon } from "@/components/condition/ConditionValidationIcon";
import { DiscordLoginButton } from "@/components/layout/DiscordLoginButton";
import { EditableLevelAbilities } from "@/components/shared/EditableLevelAbilities";
import { ExampleLoader } from "@/components/shared/ExampleLoader";
import { VisibilityToggle } from "@/components/shared/VisibilityToggle";
import { Card } from "@/components/subclass/Card";
import { acknowledgePublication } from "@/components/support/SupportNotices";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CardContent, CardHeader, Card as UICard } from "@/components/ui/card";
import {
  Combobox,
  type ComboboxGroup,
  type ComboboxItem,
} from "@/components/ui/combobox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { useFeatureFlag } from "@/lib/contexts/FeatureFlagsContext";
import { call } from "@/lib/contract";
import { useDraft } from "@/lib/hooks/useDraft";
import { type Subclass, UNKNOWN_USER } from "@/lib/types";
import { randomUUID } from "@/lib/utils";
import { getSubclassUrl } from "@/lib/utils/url";

const abilitySchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    description: z.string(),
    actionType: z.enum(["ability", "action", "reaction", "passive"]).optional(),
    trigger: z.string().optional(),
  })
  .superRefine((a, ctx) => {
    const nameEmpty = !a.name.trim();
    const descEmpty = !a.description.trim();
    if (!nameEmpty || !descEmpty) {
      if (nameEmpty)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ability name is required",
          path: ["name"],
        });
      if (descEmpty)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ability description is required",
          path: ["description"],
        });
    }
  });

const levelSchema = z.object({
  level: z.number(),
  abilities: z.array(abilitySchema),
});

const classOptionItemSchema = z.object({
  name: z.string().min(1, "Option name is required"),
  description: z.string().optional(),
});

const classOptionListSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  items: z
    .array(classOptionItemSchema)
    .min(1, "At least one option is required"),
});

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  classId: z.string().nullable().optional(),
  className: z.string().min(1, "Class is required"),
  namePreface: z.string().optional(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  levels: z.array(levelSchema).superRefine((levels, ctx) => {
    const seen = new Set<number>();
    levels.forEach(({ level }, index) => {
      if (seen.has(level)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "level"],
          message: `Level ${level} is already in use`,
        });
      }
      seen.add(level);
    });
  }),
  abilityLists: z.array(classOptionListSchema),
  visibility: z.enum(["public", "private"]),
});

type FormData = z.infer<typeof formSchema>;

const DEFAULT_SUBCLASS_LEVELS = [3, 7, 11, 15];
const LEVEL_OPTIONS = Array.from({ length: 20 }, (_, index) => index + 1);

function blankLevel(level: number) {
  return {
    level,
    abilities: [{ id: randomUUID(), name: "", description: "" }],
  };
}

function populatedLevels(levels: FormData["levels"]) {
  return levels
    .map((level) => ({
      ...level,
      abilities: level.abilities.filter(
        (ability) => ability.name.trim() || ability.description.trim()
      ),
    }))
    .filter((level) => level.abilities.length > 0)
    .sort((a, b) => a.level - b.level);
}

const EXAMPLE_SUBCLASSES: Record<string, Omit<Subclass, "creator">> = {
  Empty: {
    visibility: "public",
    id: "",
    name: "",
    className: "Berserker",
    description: "",
    levels: [],
    abilityLists: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  "Path of the Red Mist": {
    visibility: "public",
    id: "",
    name: "Red Mist",
    className: "Berserker",
    description: "",
    levels: [
      {
        level: 3,
        abilities: [
          {
            id: "blood-frenzy",
            name: "Blood Frenzy",
            description:
              "(1/turn) While Raging, whenever you crit or kill an enemy, change 1 Fury Die to the maximum.",
          },
          {
            id: "savage-awareness",
            name: "Savage Awareness",
            description:
              "Advantage on Perception checks to notice or track down blood. Blindsight 2 while Raging: you ignore the [[Blinded]] condition and can see through darkness and Invisibility within that Range.",
          },
        ],
      },
      {
        level: 7,
        abilities: [
          {
            id: "unstoppable-brutality",
            name: "Unstoppable Brutality",
            description:
              "While Raging, you may gain 1 Wound to reroll any attack or save.",
          },
        ],
      },
      {
        level: 11,
        abilities: [
          {
            id: "opportunistic-frenzy",
            name: "Opportunistic Frenzy",
            description:
              "While Raging, you can make opportunity attacks without disadvantage, and you may make them whenever an enemy enters your melee weapon's reach.",
          },
        ],
      },
      {
        level: 15,
        abilities: [
          {
            id: "onslaught",
            name: "Onslaught",
            description:
              "While Raging, gain +2 speed. (1/round) you may move for free.",
          },
        ],
      },
    ],
    abilityLists: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
};

interface ClassComboboxItem extends ComboboxItem {
  subclassNamePreface: string;
  creatorImageUrl: string;
}

interface BuildSubclassViewProps {
  subclass?: Subclass;
}

export default function BuildSubclassView({
  subclass,
}: BuildSubclassViewProps) {
  const id = useId();
  const router = useRouter();
  const { data: session } = useSession();
  const autosaveEnabled = useFeatureFlag("draft-autosave");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"preview" | "edit">("edit");
  const [classSearch, setClassSearch] = useState<string>("");
  const lastPrefaceFromClass = useRef<string>("");
  const addedLevel = useRef(false);

  const { data: classOptions = [], isLoading: classSearchLoading } = useQuery(
    subclassClassOptionsQueryOptions(classSearch, session?.user?.id)
  );

  const classComboboxGroups = useMemo<
    ComboboxGroup<ClassComboboxItem>[]
  >(() => {
    const bucketOrder = ["owned", "official", "public"] as const;
    return bucketOrder.map((bucket) => ({
      items: classOptions
        .filter((c) => c.bucket === bucket)
        .map((c) => ({
          id: c.id,
          label: c.name,
          subclassNamePreface: c.subclassNamePreface,
          creatorImageUrl: c.creatorImageUrl,
        })),
    }));
  }, [classOptions]);
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: subclass?.name || "",
      classId: subclass?.classId || null,
      className: subclass?.className || "",
      namePreface: subclass?.namePreface || "",
      tagline: subclass?.tagline || "",
      description: subclass?.description || "",
      levels: subclass?.levels ?? DEFAULT_SUBCLASS_LEVELS.map(blankLevel),
      abilityLists:
        subclass?.abilityLists?.map((l) => ({
          name: l.name,
          description: l.description || "",
          items: l.items.map((i) => ({
            name: i.name,
            description: i.description || "",
          })),
        })) || [],
      visibility: subclass?.visibility || "public",
    },
  });

  const {
    draftState,
    draftData,
    lastSavedAt,
    restoreDraft,
    discardDraft,
    onFormChange,
    deleteDraftOnSave,
  } = useDraft<FormData>({
    entityType: "subclass",
    entityId: subclass?.id ?? null,
    entityUpdatedAt: subclass?.updatedAt,
    isLoggedIn: !!session?.user?.id,
    enabled: autosaveEnabled,
  });

  // Watch form changes and auto-save
  useEffect(() => {
    const subscription = form.watch((data) => {
      onFormChange(data);
    });
    return () => subscription.unsubscribe();
  }, [onFormChange, form.watch]);

  const handleRestoreDraft = () => {
    if (draftData) form.reset(draftData);
    restoreDraft();
  };

  const {
    fields: levelFields,
    append: appendLevel,
    remove: removeLevel,
  } = useFieldArray({
    control: form.control,
    name: "levels",
  });

  const watchedValues = useWatch({ control: form.control }) as FormData;
  // Sort the display without moving the nested ability arrays in the form.
  const orderedLevels = levelFields
    .map((field, index) => ({
      id: field.id,
      index,
      level: watchedValues.levels?.[index]?.level ?? field.level,
    }))
    .sort((a, b) => a.level - b.level);
  const usedLevels = new Set(orderedLevels.map(({ level }) => level));
  const availableLevels = LEVEL_OPTIONS.filter(
    (level) => !usedLevels.has(level)
  );

  const creator = session?.user || UNKNOWN_USER;
  const previewSubclass = useMemo<Subclass>(() => {
    return {
      id: subclass?.id || "",
      name: watchedValues.name || "",
      classId: watchedValues.classId || undefined,
      className: watchedValues.className || "",
      namePreface: watchedValues.namePreface || undefined,
      tagline: watchedValues.tagline || undefined,
      description: watchedValues.description || undefined,
      levels: populatedLevels(watchedValues.levels ?? []),
      abilityLists: (watchedValues.abilityLists || []).map((l) => ({
        id: randomUUID(),
        name: l.name,
        description: l.description || "",
        items: (l.items || []).map((item) => ({
          id: randomUUID(),
          name: item.name,
          description: item.description || "",
        })),
        creator,
        createdAt: subclass?.createdAt || new Date(),
        updatedAt: new Date(),
      })),
      visibility: watchedValues.visibility,
      creator: creator,
      createdAt: subclass?.createdAt || new Date(),
      updatedAt: new Date(),
    };
  }, [
    watchedValues.name,
    watchedValues.classId,
    watchedValues.className,
    watchedValues.namePreface,
    watchedValues.tagline,
    watchedValues.description,
    watchedValues.levels,
    watchedValues.abilityLists,
    watchedValues.visibility,
    creator,
    subclass?.id,
    subclass?.createdAt,
  ]);

  const handleSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const isEditing = !!subclass?.id;

      const payload = {
        name: data.name.trim(),
        classId: data.classId || undefined,
        className: data.className,
        namePreface: data.namePreface?.trim() || undefined,
        tagline: data.tagline?.trim() || undefined,
        description: data.description?.trim() || undefined,
        levels: populatedLevels(data.levels),
        abilityLists: data.abilityLists.map((l) => ({
          name: l.name.trim(),
          description: l.description?.trim() || "",
          items: l.items.map((i) => ({
            name: i.name.trim(),
            description: i.description?.trim() || "",
          })),
        })),
        visibility: data.visibility,
      };
      const result = isEditing
        ? await call(updateSubclass, { id: subclass.id, input: payload })
        : await call(createSubclass, payload);

      await deleteDraftOnSave();
      acknowledgePublication(
        isEditing ? subclass.visibility : undefined,
        data.visibility
      );
      router.push(getSubclassUrl(result));
      router.refresh();
    } catch (error) {
      form.setError("root", {
        message: `Error ${subclass?.id ? "updating" : "creating"} subclass: ${error instanceof Error ? error.message : String(error)}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadExample = (exampleKey: string) => {
    const example = EXAMPLE_SUBCLASSES[exampleKey];
    if (example) {
      form.reset({
        name: example.name,
        className: example.className,
        description: example.description || "",
        levels: example.levels.length
          ? example.levels
          : DEFAULT_SUBCLASS_LEVELS.map(blankLevel),
        abilityLists: [],
        visibility: example.visibility,
      });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit, () => setMode("edit"))}
        className="space-y-4 pb-10"
      >
        <div className="mx-auto w-full max-w-3xl flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <Toggle
              variant="outline"
              pressed={mode === "preview"}
              onPressedChange={(pressed) =>
                setMode(pressed ? "preview" : "edit")
              }
              aria-label="Toggle preview"
            >
              <Eye />
              Preview
            </Toggle>
            {mode === "edit" && !subclass?.id && (
              <ExampleLoader
                examples={EXAMPLE_SUBCLASSES}
                onLoadExample={loadExample}
              />
            )}
          </div>
          {(draftState === "available" || draftState === "stale") && (
            <div className="flex items-center gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
              <span className="flex-1">
                {draftState === "stale"
                  ? "An older draft was found. Restore it?"
                  : "You have an unsaved draft. Restore it?"}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => discardDraft()}
              >
                Discard
              </Button>
              <Button type="button" size="sm" onClick={handleRestoreDraft}>
                Restore
              </Button>
            </div>
          )}
          {mode === "preview" ? (
            <Card
              subclass={previewSubclass}
              creator={creator}
              link={false}
              hideActions
            />
          ) : (
            <UICard>
              <CardHeader className="space-y-3">
                <FormField
                  control={form.control}
                  name="className"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Class</FormLabel>
                      <FormControl>
                        <Combobox<ClassComboboxItem>
                          groups={classComboboxGroups}
                          value={form.getValues("classId") || undefined}
                          onSelect={(item) => {
                            const currentPreface =
                              form.getValues("namePreface");
                            form.setValue("classId", item.id);
                            field.onChange(item.label);
                            if (
                              !currentPreface ||
                              currentPreface === lastPrefaceFromClass.current
                            ) {
                              form.setValue(
                                "namePreface",
                                item.subclassNamePreface
                              );
                            }
                            lastPrefaceFromClass.current =
                              item.subclassNamePreface;
                          }}
                          onSearch={setClassSearch}
                          renderItem={(item) => (
                            <span className="flex flex-1 items-center gap-2">
                              <Avatar className="size-5">
                                <AvatarImage src={item.creatorImageUrl} />
                              </Avatar>
                              {item.label}
                            </span>
                          )}
                          placeholder="Select a class"
                          searchPlaceholder="Search classes..."
                          emptyMessage="No classes found."
                          loading={classSearchLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-4">
                  <FormField
                    control={form.control}
                    name="namePreface"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel>Preface</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardHeader>

              <CardContent className="pt-0 space-y-4">
                <FormField
                  control={form.control}
                  name="tagline"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Tagline
                        <ConditionValidationIcon text={field.value} />
                      </FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-5">
                  <div className="flex justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={availableLevels.length === 0}
                        >
                          <Plus />
                          Add Level
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        onCloseAutoFocus={(event) => {
                          if (addedLevel.current) event.preventDefault();
                          addedLevel.current = false;
                        }}
                      >
                        {availableLevels.map((level) => (
                          <DropdownMenuItem
                            key={level}
                            onSelect={() => {
                              addedLevel.current = true;
                              appendLevel(blankLevel(level), {
                                focusName: `levels.${levelFields.length}.abilities.0.name`,
                              });
                            }}
                          >
                            Level {level}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {orderedLevels.map(({ id, index, level }) => (
                    <SubclassLevelCard
                      key={id}
                      control={form.control}
                      levelIndex={index}
                      level={level}
                      usedLevels={usedLevels}
                      onRemove={() => removeLevel(index)}
                    />
                  ))}
                </div>

                <EditableOptions control={form.control} />
              </CardContent>
            </UICard>
          )}
          <div className="flex items-center gap-3">
            <fieldset>
              <FormField
                control={form.control}
                name="visibility"
                render={({ field }) => (
                  <VisibilityToggle
                    id={`subclass-visibility-toggle-${id}`}
                    checked={field.value === "public"}
                    onCheckedChange={(checked) =>
                      field.onChange(checked ? "public" : "private")
                    }
                  />
                )}
              />
            </fieldset>
            {session?.user.id && (
              <div className="flex items-center gap-3 ml-auto">
                {lastSavedAt && (
                  <span className="text-xs text-muted-foreground">
                    Draft saved at{" "}
                    {lastSavedAt.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Saving..."
                    : subclass?.id
                      ? "Update"
                      : "Save"}
                </Button>
              </div>
            )}
          </div>
        </div>

        {form.formState.errors.root && (
          <div className="text-destructive text-sm">
            {form.formState.errors.root.message}
          </div>
        )}
        {!form.formState.isValid && form.formState.isSubmitted && (
          <div className="text-destructive text-sm">
            Please fix the errors above before saving.
          </div>
        )}

        {!session?.user && mode === "edit" && (
          <div className="flex items-center gap-2 py-2">
            <DiscordLoginButton className="px-2 py-1" />
            {" to save"}
          </div>
        )}
      </form>
    </Form>
  );
}

interface SubclassLevelCardProps {
  control: Control<FormData>;
  levelIndex: number;
  level: number;
  usedLevels: ReadonlySet<number>;
  onRemove: () => void;
}

function SubclassLevelCard({
  control,
  levelIndex,
  level,
  usedLevels,
  onRemove,
}: SubclassLevelCardProps) {
  const abilitiesPath = `levels.${levelIndex}.abilities` as const;
  return (
    <section aria-label={`Level ${level}`} className="space-y-3 border-t pt-4">
      <div className="flex items-start justify-between gap-2">
        <FormField
          control={control}
          name={`levels.${levelIndex}.level`}
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center gap-2">
                <FormLabel>Level</FormLabel>
                <Select
                  value={String(field.value)}
                  onValueChange={(value) => field.onChange(Number(value))}
                >
                  <FormControl>
                    <SelectTrigger
                      ref={field.ref}
                      aria-label={`Change level ${level}`}
                    >
                      <SelectValue>{field.value}</SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {!LEVEL_OPTIONS.includes(level) && (
                      <SelectItem value={String(level)}>{level}</SelectItem>
                    )}
                    {LEVEL_OPTIONS.map((option) => (
                      <SelectItem
                        key={option}
                        value={String(option)}
                        disabled={option !== level && usedLevels.has(option)}
                      >
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Remove level ${level}`}
            >
              <Trash2 />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove level {level}?</AlertDialogTitle>
              <AlertDialogDescription>
                This also removes any abilities at this level.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onRemove}>
                Remove level
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {/* A nested field array must remount when removing a level changes its path. */}
      <EditableLevelAbilities
        key={abilitiesPath}
        control={control}
        name={abilitiesPath}
        sortable
      />
    </section>
  );
}

function EditableOptions({ control }: { control: Control<FormData> }) {
  const {
    fields: listFields,
    append: appendList,
    remove: removeList,
  } = useFieldArray({
    control,
    name: "abilityLists",
  });

  return (
    <div className="space-y-5">
      {listFields.length > 0 && (
        <h5 className="font-stretch-condensed font-bold uppercase italic text-base text-muted-foreground">
          Class Options
        </h5>
      )}
      {listFields.map((listField, listIndex) => (
        <div key={listField.id}>
          {listIndex > 0 && <Separator className="mb-5" />}
          <EditableOptionList
            control={control}
            listIndex={listIndex}
            onRemove={() => removeList(listIndex)}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() =>
          appendList({
            name: "",
            description: "",
            items: [{ name: "", description: "" }],
          })
        }
      >
        <Plus className="size-4" />
        Add Option List
      </Button>
    </div>
  );
}

function EditableOptionList({
  control,
  listIndex,
  onRemove,
}: {
  control: Control<FormData>;
  listIndex: number;
  onRemove: () => void;
}) {
  const {
    fields: itemFields,
    append: appendItem,
    remove: removeItem,
  } = useFieldArray({
    control,
    name: `abilityLists.${listIndex}.items`,
  });

  return (
    <div className="flex gap-5">
      <div className="flex-1 space-y-3">
        <div className="flex gap-2 items-end justify-between">
          <FormField
            control={control}
            name={`abilityLists.${listIndex}.name`}
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRemove}
            aria-label="Remove option list"
            className="mb-0.5"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>

        <FormField
          control={control}
          name={`abilityLists.${listIndex}.description`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Description
                <ConditionValidationIcon text={field.value} />
              </FormLabel>
              <FormControl>
                <Textarea {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="pl-4 space-y-3 border-l border-neutral-200 dark:border-neutral-700">
          <span className="text-sm font-medium text-muted-foreground">
            Options
          </span>
          {itemFields.map((itemField, itemIndex) => (
            <div key={itemField.id} className="flex flex-col gap-2">
              <div className="flex gap-2 items-end">
                <FormField
                  control={control}
                  name={`abilityLists.${listIndex}.items.${itemIndex}.name`}
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {itemFields.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeItem(itemIndex)}
                    className="mb-0.5"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
              <FormField
                control={control}
                name={`abilityLists.${listIndex}.items.${itemIndex}.description`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Description
                      <ConditionValidationIcon text={field.value} />
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => appendItem({ name: "", description: "" })}
          >
            <Plus className="size-4" />
            Option
          </Button>
        </div>
      </div>
    </div>
  );
}
