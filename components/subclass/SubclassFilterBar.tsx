"use client";

import { FilterBar } from "@/components/shared/FilterBar";
import {
  NAME_DATE_LIKES_SORT_ITEMS,
  SortSelect,
} from "@/components/shared/SortSelect";
import { SourceFilter } from "@/components/shared/SourceFilter";
import type { SubclassSortOption } from "@/lib/types";
import { SubclassClassSelect } from "./SubclassClassSelect";

interface SubclassFilterBarProps {
  searchTerm: string | null;
  sortOption: SubclassSortOption;
  classNameFilter: string;
  source: string | null;
  onSearch: (value: string | null) => void;
  onSortChange: (sort: SubclassSortOption) => void;
  onClassNameChange: (className: string) => void;
  onSourceChange: (source: string | null) => void;
}

export const SubclassFilterBar: React.FC<SubclassFilterBarProps> = ({
  searchTerm,
  sortOption,
  classNameFilter,
  source,
  onSearch,
  onSortChange,
  onClassNameChange,
  onSourceChange,
}) => {
  return (
    <FilterBar searchTerm={searchTerm} onSearch={(v) => onSearch(v || null)}>
      <SubclassClassSelect
        value={classNameFilter}
        onChange={onClassNameChange}
      />
      <SourceFilter
        source={source}
        onSourceChange={onSourceChange}
        entityType="subclasses"
      />
      <SortSelect
        items={NAME_DATE_LIKES_SORT_ITEMS}
        value={sortOption}
        onChange={onSortChange}
      />
    </FilterBar>
  );
};
