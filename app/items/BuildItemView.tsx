"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  createItem as createItemRoute,
  updateItem as updateItemRoute,
} from "@/app/%5Factions/_item/contract";
import { BackdropPicker } from "@/app/items/BackdropPicker";
import { ColorPicker } from "@/app/items/ColorPicker";
import { IconPicker } from "@/app/items/IconPicker";
import { ConditionValidationIcon } from "@/components/condition/ConditionValidationIcon";
import { Card } from "@/components/item/Card";
import {
  resolveItemBackdrop,
  resolveItemColor,
} from "@/components/item/colors";
import { BuildView } from "@/components/shared/BuildView";
import { ExampleLoader } from "@/components/shared/ExampleLoader";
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
import { Textarea } from "@/components/ui/textarea";
import { call } from "@/lib/contract";
import type { Item, ItemStats } from "@/lib/services/items";
import { ITEM_TYPES, RARITIES } from "@/lib/services/items";
import { ITEM_EXAMPLES } from "@/lib/services/items/examples";
import { UNKNOWN_USER } from "@/lib/types";
import { getItemUrl } from "@/lib/utils/url";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  kind: z.string().optional(),
  description: z.string().min(1, "Description is required"),
  moreInfo: z.string().optional(),
  imageIcon: z.string().optional(),
  imageBgIcon: z.string().optional(),
  imageColor: z.string().optional(),
  imageBgColor: z.string().optional(),
  imageBackdrop: z.string().optional(),
  rarity: z.enum([
    "unspecified",
    "common",
    "uncommon",
    "rare",
    "very_rare",
    "legendary",
  ]),
  visibility: z.enum(["public", "private"]),
  type: z.enum(ITEM_TYPES.map((t) => t.value)),
  damage: z.string().optional(),
  defense: z.string().optional(),
  charges: z.string().regex(/^\d*$/, "Whole number").optional(),
  cost: z.string().optional(),
  slots: z.string().regex(/^\d*$/, "Whole number").optional(),
});

type FormData = z.infer<typeof formSchema>;

const toWholeNumber = (value?: string) =>
  value ? Number.parseInt(value, 10) : undefined;

// Damage only applies to weapons, Defense to armor and shields, and Uses to
// consumables, so values left over from a previous type are dropped.
const toItemStats = (
  data: Pick<
    FormData,
    "type" | "damage" | "defense" | "charges" | "cost" | "slots"
  >
): ItemStats => ({
  type: data.type,
  damage: (data.type === "weapon" && data.damage?.trim()) || undefined,
  defense:
    ((data.type === "armor" || data.type === "shield") &&
      data.defense?.trim()) ||
    undefined,
  charges: data.type === "consumable" ? toWholeNumber(data.charges) : undefined,
  cost: data.cost?.trim() || undefined,
  slots: toWholeNumber(data.slots),
});

const statDefaults = (source?: Partial<ItemStats>) => ({
  type: source?.type || "unspecified",
  damage: source?.damage || "",
  defense: source?.defense || "",
  charges: source?.charges?.toString() || "",
  cost: source?.cost || "",
  slots: source?.slots?.toString() || "",
});

interface BuildItemViewProps {
  item?: Item;
  existingItem?: Item;
  remixedFromId?: string;
}

export default function BuildItemView({
  item,
  existingItem,
  remixedFromId,
}: BuildItemViewProps) {
  const id = useId();
  const router = useRouter();
  const { data: session } = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sourceData = item || existingItem;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: sourceData?.name || "",
      kind: sourceData?.kind || "",
      description: sourceData?.description || "",
      moreInfo: sourceData?.moreInfo || "",
      imageIcon: sourceData?.imageIcon || "",
      imageBgIcon: sourceData?.imageBgIcon || "",
      imageColor: resolveItemColor(sourceData?.imageColor) || "stone-800",
      imageBgColor: resolveItemColor(sourceData?.imageBgColor) || "stone-800",
      imageBackdrop: sourceData?.imageBackdrop || "",
      rarity: sourceData?.rarity || "unspecified",
      visibility: sourceData?.visibility || "public",
      ...statDefaults(sourceData),
    },
  });

  const { watch } = form;
  const watchedValues = watch();
  const resolvedBackdrop = resolveItemBackdrop({
    imageBackdrop: watchedValues.imageBackdrop,
    imageBgIcon: watchedValues.imageBgIcon,
  });

  const creator = session?.user || UNKNOWN_USER;
  const { type, damage, defense, charges, cost, slots } = watchedValues;
  const previewItem = useMemo<Item>(
    () => ({
      id: item?.id || "",
      name: watchedValues.name || "",
      kind: watchedValues.kind || undefined,
      description: watchedValues.description || "",
      moreInfo: watchedValues.moreInfo || undefined,
      imageIcon: watchedValues.imageIcon || undefined,
      imageBgIcon: watchedValues.imageBgIcon || undefined,
      imageColor: watchedValues.imageColor || undefined,
      imageBgColor: watchedValues.imageBgColor || undefined,
      imageBackdrop: watchedValues.imageBackdrop || undefined,
      rarity: watchedValues.rarity,
      visibility: watchedValues.visibility,
      ...toItemStats({ type, damage, defense, charges, cost, slots }),
      creator: creator,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    [
      watchedValues.name,
      watchedValues.kind,
      watchedValues.description,
      watchedValues.moreInfo,
      watchedValues.imageIcon,
      watchedValues.imageBgIcon,
      watchedValues.imageColor,
      watchedValues.imageBgColor,
      watchedValues.imageBackdrop,
      watchedValues.rarity,
      watchedValues.visibility,
      type,
      damage,
      defense,
      charges,
      cost,
      slots,
      creator,
      item?.id,
    ]
  );

  const handleSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const isEditing = !!item?.id;
      const payload = {
        name: data.name.trim(),
        kind: data.kind?.trim() || undefined,
        description: data.description.trim(),
        moreInfo: data.moreInfo?.trim() || undefined,
        imageIcon: data.imageIcon || undefined,
        imageBgIcon: data.imageBgIcon,
        imageColor: data.imageColor,
        imageBgColor: data.imageBgColor,
        imageBackdrop: data.imageBackdrop,
        rarity: data.rarity,
        visibility: data.visibility,
        ...toItemStats(data),
        ...(remixedFromId && { remixedFromId }),
      };
      const result = isEditing
        ? await call(updateItemRoute, { id: item.id, input: payload })
        : await call(createItemRoute, payload);

      acknowledgePublication(item?.visibility, data.visibility);
      router.push(getItemUrl(result));
    } catch (error) {
      form.setError("root", {
        message: `Error ${item?.id ? "updating" : "creating"} item: ${error instanceof Error ? error.message : String(error)}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadExample = (exampleKey: string) => {
    const example = ITEM_EXAMPLES[exampleKey];
    if (example) {
      form.reset({
        name: example.name,
        kind: example.kind || "",
        description: example.description,
        moreInfo: example.moreInfo || "",
        imageIcon: example.imageIcon || "",
        imageBgIcon: example.imageBgIcon || "",
        imageColor: example.imageColor || "stone-800",
        imageBgColor: example.imageBgColor || "stone-800",
        imageBackdrop: example.imageBackdrop || "",
        rarity: example.rarity || "unspecified",
        visibility: example.visibility,
        ...statDefaults(example),
      });
    }
  };

  return (
    <BuildView
      entityName={watchedValues.name || (item?.id ? "Edit Item" : "New Item")}
      previewTitle="Item Preview"
      formClassName="md:col-span-4"
      previewClassName="md:col-span-2"
      formContent={
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <div className="flex gap-4">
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

              <FormField
                control={form.control}
                name="rarity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rarity</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select rarity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {RARITIES.map((rarity) => (
                          <SelectItem key={rarity.value} value={rarity.value}>
                            {rarity.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <FormField
                control={form.control}
                name="kind"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel>Kind</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cost"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel>Cost</FormLabel>
                    <FormControl>
                      <Input placeholder="50 gp" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="slots"
                render={({ field }) => (
                  <FormItem className="w-20">
                    <FormLabel>Slots</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ITEM_TYPES.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {type === "weapon" && (
                <FormField
                  control={form.control}
                  name="damage"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Damage</FormLabel>
                      <FormControl>
                        <Input placeholder="2d6+STR slashing" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {(type === "armor" || type === "shield") && (
                <FormField
                  control={form.control}
                  name="defense"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Defense</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={
                            type === "shield" ? "+2" : "9+DEX (max 2)"
                          }
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {type === "consumable" && (
                <FormField
                  control={form.control}
                  name="charges"
                  render={({ field }) => (
                    <FormItem className="w-20">
                      <FormLabel>Uses</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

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

            <FormField
              control={form.control}
              name="moreInfo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    More Info
                    <ConditionValidationIcon text={field.value} />
                  </FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col gap-4">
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

              <FormField
                control={form.control}
                name="imageBackdrop"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Backdrop</FormLabel>
                    <FormControl>
                      <BackdropPicker
                        selectedBackdrop={field.value || undefined}
                        imageIcon={watchedValues.imageIcon || undefined}
                        imageBgIcon={watchedValues.imageBgIcon || undefined}
                        imageColor={watchedValues.imageColor || undefined}
                        imageBgColor={watchedValues.imageBgColor || undefined}
                        onBackdropSelect={(backdrop) =>
                          field.onChange(backdrop)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="imageBgColor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Backdrop Color</FormLabel>
                    <FormControl>
                      <ColorPicker
                        selectedColor={field.value || undefined}
                        onColorSelect={(color) => field.onChange(color)}
                        variant="backdrop"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {resolvedBackdrop === "icon" && (
                <FormField
                  control={form.control}
                  name="imageBgIcon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Background Icon</FormLabel>
                      <FormControl>
                        <IconPicker
                          selectedIcon={field.value || undefined}
                          onIconSelect={(iconId) =>
                            field.onChange(iconId || "")
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {session?.user && (
              <div className="flex flex-row justify-between items-center my-4">
                <div className="flex flex-col gap-2">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : item?.id ? "Update" : "Save"}
                  </Button>
                </div>
                <fieldset className="space-y-2">
                  <FormField
                    control={form.control}
                    name="visibility"
                    render={({ field }) => (
                      <VisibilityToggle
                        id={`item-visibility-toggle-${id}`}
                        checked={field.value === "public"}
                        onCheckedChange={(checked) =>
                          field.onChange(checked ? "public" : "private")
                        }
                      />
                    )}
                  />
                </fieldset>
              </div>
            )}
            {form.formState.errors.root && (
              <div className="text-destructive text-sm">
                {form.formState.errors.root.message}
              </div>
            )}
          </form>
        </Form>
      }
      previewContent={
        <Card item={previewItem} creator={creator} link={false} hideActions />
      }
      desktopPreviewContent={
        <>
          <ExampleLoader examples={ITEM_EXAMPLES} onLoadExample={loadExample} />
          <div className="overflow-auto max-h-[calc(100vh-120px)] px-4">
            <Card
              item={previewItem}
              creator={creator}
              link={false}
              hideActions
            />
          </div>
        </>
      }
    />
  );
}
