"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Eye, FileText, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import {
  createSpellSchool,
  updateSpellSchool,
} from "@/app/%5Factions/_spellSchool/contract";
import { IconPicker } from "@/app/items/IconPicker";
import { ConditionValidationIcon } from "@/components/condition/ConditionValidationIcon";
import {
  DEFAULT_SCHOOL_COLOR,
  resolveItemColor,
} from "@/components/item/colors";
import { DiscordLoginButton } from "@/components/layout/DiscordLoginButton";
import { Card } from "@/components/school/Card";
import { BuildView } from "@/components/shared/BuildView";
import { VisibilityToggle } from "@/components/shared/VisibilityToggle";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFeatureFlag } from "@/lib/contexts/FeatureFlagsContext";
import { call } from "@/lib/contract";
import { type SpellSchool, UNKNOWN_USER } from "@/lib/types";
import { cn, randomUUID } from "@/lib/utils";
import { getSpellSchoolUrl } from "@/lib/utils/url";

// Helper functions for target type display
function getTargetTypeDisplay(
  type: "self" | "single" | "single+" | "multi" | "aoe" | "special"
): string {
  const map = {
    self: "Self",
    single: "Single Target",
    "single+": "Single Target+",
    multi: "Multi-Target",
    aoe: "AoE",
    special: "Special",
  };
  return map[type];
}

function getTargetTypeValue(
  display: string
): "self" | "single" | "single+" | "multi" | "aoe" | "special" {
  const map: Record<
    string,
    "self" | "single" | "single+" | "multi" | "aoe" | "special"
  > = {
    Self: "self",
    "Single Target": "single",
    "Single Target+": "single+",
    "Multi-Target": "multi",
    AoE: "aoe",
    Special: "special",
  };
  return map[display] || "single";
}

const spellSchema = z.object({
  id: z.union([z.enum([""]), z.uuid()]),
  name: z.string().min(1, "Spell name is required"),
  tier: z.number().min(0).max(9),
  version: z.number().int().min(2).max(3).optional(),
  actions: z.coerce.number().min(0).max(10),
  reaction: z.boolean(),
  utility: z.boolean(),
  target: z
    .union([
      z.object({ type: z.literal("self") }),
      z.object({
        type: z.enum(["single", "single+", "multi", "special"]),
        kind: z.enum(["range", "reach"]),
        distance: z.coerce.number().min(0).optional(),
      }),
      z.object({
        type: z.literal("aoe"),
        kind: z.enum(["range", "reach", "line", "cone"]),
        distance: z.coerce.number().min(0).optional(),
      }),
    ])
    .optional(),
  damage: z.string().optional(),
  description: z.string().optional(),
  highLevels: z.string().optional(),
  concentration: z.string().optional(),
  upcast: z.string().optional(),
});

const formSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  name: z.string().min(1, "School name is required"),
  description: z.string().optional(),
  imageIcon: z.string().optional(),
  imageColor: z.string().optional(),
  spells: z.array(spellSchema),
  visibility: z.enum(["public", "private"]),
});

type FormValues = z.infer<typeof formSchema>;

interface BuildSchoolViewProps {
  existingSchool?: SpellSchool;
}

export default function BuildSchoolView({
  existingSchool,
}: BuildSchoolViewProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const editor = useFeatureFlag("spell-school-editor");
  const [tab, setTab] = useState("basics");
  const [preview, setPreview] = useState(false);
  const editScroll = useRef(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<
    z.input<typeof formSchema>,
    // biome-ignore lint/suspicious/noExplicitAny: unused Context
    any,
    z.output<typeof formSchema>
  >({
    mode: "onChange",
    resolver: standardSchemaResolver(formSchema),
    defaultValues: {
      id: existingSchool?.id ?? "",
      name: existingSchool?.name ?? "",
      description: existingSchool?.description ?? "",
      imageIcon: existingSchool?.imageIcon ?? "",
      imageColor:
        resolveItemColor(existingSchool?.imageColor) ?? DEFAULT_SCHOOL_COLOR,
      spells: existingSchool?.spells
        ? existingSchool.spells
            .sort((a, b) => {
              if (a.tier !== b.tier) return a.tier - b.tier;
              return a.name.localeCompare(b.name);
            })
            .map((spell) => ({
              id: spell.id,
              name: spell.name,
              tier: spell.tier,
              version: spell.version,
              actions: spell.actions,
              reaction: spell.reaction || false,
              utility: spell.utility || false,
              target:
                spell.target?.type === "self"
                  ? { type: "self" as const }
                  : spell.target?.type === "aoe"
                    ? {
                        type: spell.target.type,
                        kind: spell.target.kind || "range",
                        distance: spell.target.distance,
                      }
                    : spell.target
                      ? {
                          type: spell.target.type,
                          kind: spell.target.kind || "range",
                          distance: spell.target.distance,
                        }
                      : {
                          type: "single" as const,
                          kind: "range" as const,
                          distance: 0,
                        },
              damage: spell.damage || "",
              description: spell.description,
              highLevels: spell.highLevels || "",
              concentration: spell.concentration || "",
              upcast: spell.upcast || "",
            }))
        : [],
      visibility: existingSchool?.visibility ?? "public",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "spells",
  });

  const watchedValues = form.watch();

  let previewSchool: SpellSchool;
  try {
    const spells = (watchedValues.spells || []).map((spell) => ({
      id: spell?.id || Math.random().toString(36).slice(2),
      schoolId: "",
      name: spell?.name || "",
      tier: spell?.tier ?? 0,
      version: spell?.version,
      actions: spell?.actions === undefined ? 1 : Number(spell.actions),
      reaction: spell?.reaction || false,
      utility: spell?.utility || false,
      target: spell?.target
        ? {
            ...spell.target,
            distance:
              spell.target.type !== "self" &&
              spell.target.distance !== undefined
                ? Number(spell.target.distance)
                : undefined,
          }
        : undefined,
      damage: spell?.damage,
      description: spell?.description || "",
      highLevels: spell?.highLevels,
      concentration: spell?.concentration,
      upcast: spell?.upcast,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    previewSchool = {
      id: watchedValues.id || Math.random().toString(36).slice(2),
      name: watchedValues.name || "Untitled School",
      description: watchedValues.description || undefined,
      imageIcon: watchedValues.imageIcon || undefined,
      imageColor: watchedValues.imageColor || undefined,
      visibility: watchedValues.visibility,
      spells: spells.sort((a, b) => {
        if (a.tier !== b.tier) return a.tier - b.tier;
        return a.name.localeCompare(b.name);
      }),
      creator: existingSchool?.creator || session?.user || UNKNOWN_USER,
      createdAt: existingSchool?.createdAt || new Date(),
      updatedAt: new Date(),
    };
  } catch {
    previewSchool = {
      id: Math.random().toString(36).slice(2),
      name: "Untitled School",
      description: undefined,
      visibility: "public",
      spells: [],
      creator: session?.user || UNKNOWN_USER,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  const showSpell = (id: string) => {
    setPreview(false);
    setTab("spells");
    requestAnimationFrame(() => {
      document
        .getElementById(`spell-${id}`)
        ?.scrollIntoView?.({ block: "start" });
    });
  };

  const addSpell = () => {
    const id = randomUUID();
    append({
      id,
      name: "",
      tier: 0,
      actions: 1,
      reaction: false,
      utility: false,
      target: { type: "single", kind: "range", distance: 0 },
      damage: "",
      description: "",
      highLevels: "",
      concentration: "",
      upcast: "",
    });
    if (editor) showSpell(id);
  };

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = existingSchool
        ? await call(updateSpellSchool, { id: existingSchool.id, input: data })
        : await call(createSpellSchool, data);

      acknowledgePublication(existingSchool?.visibility, data.visibility);
      router.push(getSpellSchoolUrl(result));
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const basics = (
    <>
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>School Name</FormLabel>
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
              <Textarea className="min-h-[100px]" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="imageIcon"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Icon</FormLabel>
            <FormControl>
              <IconPicker
                selectedIcon={field.value || undefined}
                selectedColor={watchedValues.imageColor || undefined}
                onIconSelect={(iconId) => field.onChange(iconId || "")}
                onColorSelect={(color) =>
                  form.setValue("imageColor", color || "")
                }
                showColorPicker={true}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
  const spellFields = (index: number) => (
    <div className="flex flex-wrap justify-start items-end gap-4">
      <div
        className={cn(
          "w-full flex justify-center items-end gap-4",
          editor && "flex-wrap"
        )}
      >
        <FormField
          control={form.control}
          name={`spells.${index}.name`}
          render={({ field }) => (
            <FormItem className="flex-1 min-w-48">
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
          aria-label={editor ? "Remove spell" : undefined}
          onClick={() => remove(index)}
        >
          <Trash2 className="size-4" />
          Spell
        </Button>
      </div>

      <FormField
        control={form.control}
        name={`spells.${index}.tier`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Tier</FormLabel>
            <Select
              value={String(field.value)}
              onValueChange={(value) => {
                field.onChange(Number(value));
                if (editor) showSpell(watchedValues.spells[index].id);
              }}
            >
              <FormControl>
                <SelectTrigger className="min-w-32">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="0">Cantrip</SelectItem>
                <SelectItem value="1">1</SelectItem>
                <SelectItem value="2">2</SelectItem>
                <SelectItem value="3">3</SelectItem>
                <SelectItem value="4">4</SelectItem>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="6">6</SelectItem>
                <SelectItem value="7">7</SelectItem>
                <SelectItem value="8">8</SelectItem>
                <SelectItem value="9">9</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name={`spells.${index}.target.type`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Target</FormLabel>
            <FormControl>
              <Select
                value={
                  field.value
                    ? getTargetTypeDisplay(field.value)
                    : "Single Target"
                }
                onValueChange={(value) => {
                  const newType = getTargetTypeValue(value);
                  if (newType === "self") {
                    form.setValue(`spells.${index}.target`, {
                      type: "self",
                    });
                  } else if (newType === "aoe") {
                    form.setValue(`spells.${index}.target`, {
                      type: "aoe",
                      kind: "range",
                      distance: 0,
                    });
                  } else {
                    form.setValue(`spells.${index}.target`, {
                      type: newType,
                      kind: "range",
                      distance: 0,
                    });
                  }
                }}
              >
                <SelectTrigger className="min-w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Self">Self</SelectItem>
                  <SelectItem value="Single Target">Single Target</SelectItem>
                  <SelectItem value="Single Target+">Single Target+</SelectItem>
                  <SelectItem value="Multi-Target">Multi-Target</SelectItem>
                  <SelectItem value="AoE">AoE</SelectItem>
                  <SelectItem value="Special">Special</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name={`spells.${index}.actions`}
        render={({ field }) => (
          <FormItem className="w-24 min-w-24">
            <FormLabel>Actions</FormLabel>
            <FormControl>
              <Input
                type="number"
                min="0"
                className="mb-2"
                value={field.value as number}
                onChange={(e) => field.onChange(Number(e.target.value))}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name={`spells.${index}.reaction`}
        render={({ field }) => (
          <FormItem className="flex flex-col py-2">
            <FormLabel className="pb-1">Reaction</FormLabel>
            <FormControl>
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
                size="default"
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name={`spells.${index}.utility`}
        render={({ field }) => (
          <FormItem className="flex flex-col py-2">
            <FormLabel className="pb-1">Utility</FormLabel>
            <FormControl>
              <Switch
                checked={field.value}
                onCheckedChange={(checked) => {
                  field.onChange(checked);
                  if (editor) showSpell(watchedValues.spells[index].id);
                }}
                size="default"
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name={`spells.${index}.concentration`}
        render={({ field }) => (
          <FormItem className="flex-1 mb-2 min-w-48">
            <FormLabel>Concentration</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="flex flex-wrap items-end gap-4">
        <FormField
          control={form.control}
          name={`spells.${index}.target.kind`}
          render={({ field }) => {
            const targetType = form.watch(`spells.${index}.target.type`);
            const isSelf = targetType === "self";
            const isAoe = targetType === "aoe";

            return (
              <FormItem>
                <FormControl>
                  <Select
                    value={field.value || "range"}
                    onValueChange={field.onChange}
                    disabled={isSelf}
                  >
                    <SelectTrigger className="min-w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="range">Range</SelectItem>
                      <SelectItem value="reach">Reach</SelectItem>
                      {isAoe && (
                        <>
                          <SelectItem value="line">Line</SelectItem>
                          <SelectItem value="cone">Cone</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </FormControl>
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name={`spells.${index}.target.distance`}
          render={({ field }) => {
            const targetType = form.watch(`spells.${index}.target.type`);
            const isSelf = targetType === "self";

            return (
              <FormItem className="flex-1 min-w-24">
                <FormControl>
                  <Input
                    type="number"
                    value={
                      isSelf
                        ? ""
                        : typeof field.value === "number"
                          ? field.value
                          : ""
                    }
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    className="w-24 mb-2"
                    aria-label="Target distance"
                    disabled={isSelf}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />
      </div>

      <FormField
        control={form.control}
        name={`spells.${index}.damage`}
        render={({ field }) => (
          <FormItem className="flex-1 mb-2">
            <FormLabel>Damage</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="w-full">
        <FormField
          control={form.control}
          name={`spells.${index}.description`}
          render={({ field }) => (
            <FormItem className="">
              <FormLabel>
                Description
                <ConditionValidationIcon text={field.value} />
              </FormLabel>
              <FormControl>
                <Textarea className="min-h-16" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name={`spells.${index}.highLevels`}
        render={({ field }) => (
          <FormItem className="flex-1">
            <FormLabel>High Levels</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name={`spells.${index}.upcast`}
        render={({ field }) => (
          <FormItem className="flex-1">
            <FormLabel>Upcast</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
  const visibility = (
    <FormField
      control={form.control}
      name="visibility"
      render={({ field }) => (
        <FormItem>
          <FormLabel>School Visibility</FormLabel>
          <FormControl>
            <VisibilityToggle
              id={`school-visibility-toggle-${watchedValues.id}`}
              checked={field.value === "public"}
              onCheckedChange={(checked) =>
                field.onChange(checked ? "public" : "private")
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const message = error && (
    <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20">
      <strong>Error:</strong> {error}
    </div>
  );
  const submit = session?.user && (
    <Button
      type="submit"
      disabled={isSubmitting}
      className={editor ? undefined : "w-full"}
    >
      {isSubmitting
        ? existingSchool
          ? "Updating..."
          : "Creating..."
        : existingSchool
          ? "Update School"
          : "Create School"}
    </Button>
  );
  const add = (
    <Button type="button" onClick={addSpell} size="sm">
      <Plus className="size-4" />
      Add Spell
    </Button>
  );
  const title = existingSchool ? "Edit Spell School" : "Create Spell School";
  const handleSubmit = form.handleSubmit(onSubmit, (errors) => {
    setError("Please fix the errors above before submitting.");
    if (!editor) return;
    const invalid = watchedValues.spells.find((_, i) => errors.spells?.[i]);
    if (invalid && !errors.name) showSpell(invalid.id);
    else {
      setPreview(false);
      setTab("basics");
      requestAnimationFrame(() => form.setFocus("name"));
    }
  });

  if (editor) {
    const rows = watchedValues.spells
      .map((spell, index) => ({
        spell,
        index,
        group:
          spell.version === 2
            ? "Legacy"
            : spell.utility
              ? "Utility"
              : spell.tier === 0
                ? "Cantrips"
                : `Tier ${spell.tier}`,
      }))
      .sort(
        (a, b) =>
          Number(a.spell.version === 2) - Number(b.spell.version === 2) ||
          Number(a.spell.utility) - Number(b.spell.utility) ||
          a.spell.tier - b.spell.tier
      );
    return (
      <Form {...form}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <h1 className="font-slab text-2xl font-bold">{title}</h1>
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <div className={cn("min-w-0 xl:block", preview && "hidden")}>
              <Tabs value={tab} onValueChange={setTab}>
                <div className="sticky top-0 z-20 flex h-13 items-center justify-between gap-2 overflow-x-auto bg-background">
                  <TabsList aria-label="Spell school tasks">
                    <TabsTrigger value="basics">
                      <FileText />
                      Basics
                    </TabsTrigger>
                    <TabsTrigger value="spells">
                      <Sparkles />
                      Spells ({rows.length})
                    </TabsTrigger>
                  </TabsList>
                  {tab === "spells" && add}
                </div>
                <TabsContent value="basics">
                  <div className="space-y-6 pt-3">
                    {basics}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setTab("spells")}
                    >
                      Next: Spells
                    </Button>
                  </div>
                </TabsContent>
                <TabsContent value="spells">
                  {rows.map(({ spell, index, group }) => (
                    <section
                      key={fields[index].id}
                      id={`spell-${spell.id}`}
                      className="scroll-mt-13 pb-6 [&_input]:scroll-mt-32 [&_textarea]:scroll-mt-32"
                    >
                      <div className="sticky top-13 z-10 mb-4 flex items-center justify-between gap-3 border-b bg-background py-2">
                        <h2 className="truncate font-slab text-lg font-bold">
                          {spell.name || "Untitled spell"}
                        </h2>
                        <span className="shrink-0 text-sm text-muted-foreground">
                          {group}
                        </span>
                      </div>
                      {spellFields(index)}
                    </section>
                  ))}
                </TabsContent>
              </Tabs>
            </div>
            <aside
              aria-label="School preview"
              className={cn(
                "min-w-0 p-1 xl:sticky xl:top-4 xl:block xl:max-h-[calc(100dvh-14rem)] xl:overflow-y-auto xl:overscroll-y-contain",
                !preview && "hidden"
              )}
            >
              <Card spellSchool={previewSchool} link={false} />
            </aside>
          </div>
          <footer className="sticky bottom-0 z-30 flex flex-wrap items-center justify-center gap-2 border-t bg-background py-3 sm:gap-4">
            {message && <div className="w-full">{message}</div>}
            <VisibilityToggle
              id="school-visibility"
              checked={watchedValues.visibility === "public"}
              onCheckedChange={(checked) =>
                form.setValue("visibility", checked ? "public" : "private")
              }
            />
            <div className="xl:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!preview) editScroll.current = window.scrollY;
                  setPreview(!preview);
                  requestAnimationFrame(() =>
                    window.scrollTo(0, preview ? editScroll.current : 0)
                  );
                }}
              >
                {preview ? (
                  <>
                    <Pencil />
                    Edit
                  </>
                ) : (
                  <>
                    <Eye />
                    Preview
                  </>
                )}
              </Button>
            </div>
            {submit}
          </footer>
        </form>
      </Form>
    );
  }
  return (
    <BuildView
      entityName={title}
      previewTitle={previewSchool.name}
      previewContent={<Card spellSchool={previewSchool} link={false} />}
      formClassName={cn("col-span-6 md:col-span-3")}
      previewClassName={cn("hidden md:block md:col-span-3")}
      formContent={
        <>
          <Form {...form}>
            <form onSubmit={handleSubmit} className="space-y-6">
              {basics}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">Spells</h3>
                  {add}
                </div>
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="border rounded-lg p-4 space-y-4"
                  >
                    {spellFields(index)}
                  </div>
                ))}
              </div>
              {visibility}
              {message}
              {submit}
            </form>
          </Form>
          {!session?.user && (
            <div className="flex items-center gap-2 py-4">
              <DiscordLoginButton className="px-2 py-1" />
              {" to save"}
            </div>
          )}
        </>
      }
      desktopPreviewContent={<Card spellSchool={previewSchool} link={false} />}
    />
  );
}
