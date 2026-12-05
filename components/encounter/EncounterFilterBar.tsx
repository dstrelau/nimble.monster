"use client";

import type { EncounterSortOption } from "@/app/encounters/actions";
import { FilterBar } from "@/components/shared/FilterBar";
import { SortSelect } from "@/components/shared/SortSelect";

const SORT_ITEMS: { value: EncounterSortOption; label: string }[] = [
  { value: "name", label: "Name (A-Z)" },
  { value: "-name", label: "Name (Z-A)" },
  { value: "-createdAt", label: "Newest first" },
  { value: "createdAt", label: "Oldest first" },
];

interface EncounterFilterBarProps {
  searchTerm: string | null;
  sortOption: EncounterSortOption;
  onSearch: (value: string | null) => void;
  onSortChange: (sort: string | null) => void;
}

export const EncounterFilterBar: React.FC<EncounterFilterBarProps> = ({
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
