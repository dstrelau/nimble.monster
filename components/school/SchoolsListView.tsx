"use client";
import { ReactionsBatch } from "@/components/ReactionsBatch";

import { FilterBar } from "@/components/shared/FilterBar";
import { EmptyState } from "@/components/shared/GridStates";
import {
  NAME_DATE_LIKES_SORT_ITEMS,
  SortSelect,
} from "@/components/shared/SortSelect";
import { SourceFilter } from "@/components/shared/SourceFilter";
import { useSchoolFilters } from "@/lib/hooks/useSchoolFilters";
import type { SpellSchool } from "@/lib/types";
import { Card } from "./Card";

interface SchoolsListViewProps {
  spellSchools: SpellSchool[];
}

export function SchoolsListView({ spellSchools }: SchoolsListViewProps) {
  const {
    searchTerm,
    sortOption,
    source,
    filteredSchools,
    handleSearch,
    setSortOption,
    setSource,
  } = useSchoolFilters({ spellSchools });

  return (
    <div className="space-y-6">
      <FilterBar
        searchTerm={searchTerm}
        onSearch={(v) => handleSearch(v || null)}
      >
        <SourceFilter
          source={source}
          onSourceChange={setSource}
          entityType="spell_schools"
        />
        <SortSelect
          items={NAME_DATE_LIKES_SORT_ITEMS}
          value={sortOption}
          onChange={setSortOption}
        />
      </FilterBar>

      {filteredSchools.length === 0 ? (
        <EmptyState entityName="spell schools" />
      ) : (
        <ReactionsBatch
          pages={[
            {
              entityType: "spellSchool",
              ids: spellSchools.map((school) => school.id),
            },
          ]}
        >
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 items-start">
            {filteredSchools.map((school) => (
              <Card key={school.id} spellSchool={school} mini={true} />
            ))}
          </div>
        </ReactionsBatch>
      )}
    </div>
  );
}
