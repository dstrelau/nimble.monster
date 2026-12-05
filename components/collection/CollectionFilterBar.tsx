"use client";

import type { CollectionSortOption } from "@/app/collections/actions";
import { FilterBar } from "@/components/shared/FilterBar";
import { SortSelect } from "@/components/shared/SortSelect";

const SORT_ITEMS: { value: CollectionSortOption; label: string }[] = [
  { value: "name", label: "Name (A-Z)" },
  { value: "-name", label: "Name (Z-A)" },
  { value: "-createdAt", label: "Newest first" },
  { value: "createdAt", label: "Oldest first" },
  { value: "-likes", label: "Most Liked" },
];

interface CollectionFilterBarProps {
  searchTerm: string | null;
  sortOption: CollectionSortOption;
  onSearch: (value: string | null) => void;
  onSortChange: (sort: string | null) => void;
}

export const CollectionFilterBar: React.FC<CollectionFilterBarProps> = ({
  searchTerm,
  sortOption,
  onSearch,
  onSortChange,
}) => {
  return (
    <FilterBar searchTerm={searchTerm} onSearch={(v) => onSearch(v ? v : null)}>
      <SortSelect
        items={SORT_ITEMS}
        value={sortOption}
        onChange={onSortChange}
      />
    </FilterBar>
  );
};
