import { ArrowDownUp } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface SortSelectProps<T> {
  value: T;
  items: readonly { label: string; value: T }[];
  onChange: (sort: T) => void;
}

// Sort options for the entities sorted client-side with `name-asc` style values.
export const NAME_DATE_LIKES_SORT_ITEMS = [
  { value: "name-asc", label: "Name A-Z" },
  { value: "name-desc", label: "Name Z-A" },
  { value: "created-desc", label: "Newest First" },
  { value: "created-asc", label: "Oldest First" },
  { value: "likes-desc", label: "Most Liked" },
] as const;

export const SortSelect = <T extends string>({
  items,
  value: sortOption,
  onChange: onSortChange,
}: SortSelectProps<T>) => (
  <Select value={sortOption} onValueChange={onSortChange}>
    <SelectTrigger>
      <ArrowDownUp className="size-4" />
      <SelectValue placeholder="Sort" />
    </SelectTrigger>
    <SelectContent>
      {items.map((i) => (
        <SelectItem key={i.value} value={i.value}>
          {i.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
