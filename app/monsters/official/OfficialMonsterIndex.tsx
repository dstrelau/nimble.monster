"use client";

import { Crown } from "lucide-react";
import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import { FilterBar } from "@/components/shared/FilterBar";
import { Level } from "@/components/shared/Level";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { MonsterEnvironment } from "@/lib/services/monsters/classifications";
import { cn } from "@/lib/utils";
import { monsterLevelValue } from "@/lib/utils/monster";
import { getMonsterUrl } from "@/lib/utils/url";

interface Book {
  id: string;
  name: string;
  abbreviation: string;
}

interface IndexEntry {
  id: string;
  name: string;
  level: string;
  levelInt: number;
  minion: boolean;
  legendary: boolean | null;
  environments: MonsterEnvironment[];
  source: Book | null;
  sourceEdition: string | null;
  sourcePage: number | null;
}

interface OfficialMonsterIndexProps {
  entries: IndexEntry[];
}

interface MonsterIndexRowProps {
  entry: IndexEntry;
  showLevel: boolean;
  showSource: boolean;
}

const groupOptions = ["name", "level", "environment", "book"] as const;
const groupLabels = {
  name: "A–Z",
  level: "Level",
  environment: "Environment",
  book: "Book",
};
const groupParser = parseAsStringLiteral(groupOptions)
  .withDefault("name")
  .withOptions({ history: "push" });

const noEnvironment = "None";
const noLevel = "No level listed";

function MonsterIndexRow({
  entry,
  showLevel,
  showSource,
}: MonsterIndexRowProps) {
  const content = (
    <span className="text-sm font-medium wrap-anywhere">
      {entry.name}
      {entry.legendary && (
        <>
          <Crown
            aria-hidden="true"
            className="ml-1 inline size-3.5 stroke-flame"
          />
          <span className="sr-only"> Legendary</span>
        </>
      )}
      {(entry.minion || showLevel) && (
        <span className="text-xs font-normal text-foreground/75">
          {" "}
          <span aria-hidden="true">· </span>
          {showLevel ? (
            <>
              {entry.minion ? "Minion Lvl " : "Lvl "}
              <Level level={entry.level} />
            </>
          ) : (
            "Minion"
          )}
        </span>
      )}
      {showSource && entry.source && (
        <span
          className="text-xs font-normal text-foreground/75"
          title={entry.source.name}
        >
          {" "}
          <span aria-hidden="true">· </span>
          {entry.source.abbreviation}
        </span>
      )}
    </span>
  );
  return (
    <li className="break-inside-avoid">
      <Link
        href={getMonsterUrl(entry)}
        prefetch={false}
        className="block border-l-2 border-transparent px-2 py-1 transition-colors hover:border-flame hover:bg-accent focus-visible:border-flame"
      >
        {content}
      </Link>
    </li>
  );
}

interface IndexGroup {
  key: string;
  label?: string;
  accessibleLabel?: string;
  members: IndexEntry[];
}

interface IndexGroupsProps {
  groups: IndexGroup[];
  renderRow: (entry: IndexEntry) => React.ReactNode;
  labelWidth: string;
  nested?: boolean;
}

function IndexGroups({
  groups,
  renderRow,
  labelWidth,
  nested,
}: IndexGroupsProps) {
  const Heading = nested ? "h3" : "h2";
  return (
    <div className="gap-x-5 sm:columns-2 xl:columns-3">
      {groups.map(({ key, label, accessibleLabel, members }) => (
        <section
          key={key}
          className={cn(
            "pb-1",
            label && label !== noEnvironment && "break-inside-avoid-column"
          )}
          style={
            label
              ? {
                  display: "grid",
                  gridTemplateColumns: `${labelWidth} minmax(0, 1fr)`,
                }
              : undefined
          }
        >
          {label && (
            <Heading
              aria-label={accessibleLabel}
              className="pe-1 pt-1.5 text-xs leading-5 font-medium text-muted-foreground tabular-nums"
            >
              {label}
            </Heading>
          )}
          <ul>{members.map(renderRow)}</ul>
        </section>
      ))}
    </div>
  );
}

interface BookGroup {
  title: string;
  edition: string;
  pages: Map<number | undefined, IndexEntry[]>;
}

interface BookGroupsProps {
  entries: IndexEntry[];
  renderRow: (entry: IndexEntry) => React.ReactNode;
}

function BookGroups({ entries, renderRow }: BookGroupsProps) {
  const books = new Map<string, BookGroup>();
  for (const entry of entries) {
    const { sourceEdition, sourcePage, source } = entry;
    // 2.0.3 was the first-printing PDF's filename version, not a separate book.
    const isFirstPrinting =
      source?.name === "Nimble GMG" && sourceEdition === "2.0.3";
    const edition = source && !isFirstPrinting ? (sourceEdition ?? "") : "";
    const key = source ? `${source.id}:${edition}` : "";
    const name =
      source?.name === "Nimble GMG" && edition
        ? "Game Master's Guide"
        : (source?.name ?? "No book listed");
    const book = books.get(key) ?? {
      title: edition ? `${name} ${edition}` : name,
      edition,
      pages: new Map<number | undefined, IndexEntry[]>(),
    };
    books.set(key, book);
    const page = source ? (sourcePage ?? undefined) : undefined;
    const members = book.pages.get(page) ?? [];
    members.push(entry);
    book.pages.set(page, members);
  }

  const sortedBooks = [...books].sort(
    ([aKey, a], [bKey, b]) =>
      Number(!aKey) - Number(!bKey) ||
      b.edition.localeCompare(a.edition, "en", { numeric: true }) ||
      a.title.localeCompare(b.title, "en")
  );

  return (
    <div className="space-y-5">
      {sortedBooks.map(([key, { title, pages }]) => (
        <section key={key}>
          <h2 className="mb-2 border-b pb-2 text-base font-semibold">
            {title}
          </h2>
          <IndexGroups
            groups={[...pages]
              .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
              .map(([page, members]) => ({
                key: page?.toString() ?? "unpaginated",
                label: page === undefined ? undefined : `p. ${page}`,
                accessibleLabel:
                  page === undefined ? undefined : `Page ${page}`,
                members,
              }))}
            renderRow={renderRow}
            labelWidth="2.75rem"
            nested
          />
        </section>
      ))}
    </div>
  );
}

export function OfficialMonsterIndex({ entries }: OfficialMonsterIndexProps) {
  const booksById = new Map<string, Book>();
  for (const { source } of entries) {
    if (source) booksById.set(source.id, source);
  }
  const books = [...booksById.values()].sort((a, b) =>
    a.abbreviation.localeCompare(b.abbreviation, "en")
  );
  const canFilterBooks = books.length > 1;
  const [group, setGroup] = useQueryState("group", groupParser);
  const groupBy = group === "book" && books.length === 0 ? "name" : group;
  const [selectedBooks, setSelectedBooks] = useState(() =>
    books.map((book) => book.id)
  );
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = entries
    .filter(
      (entry) =>
        (!canFilterBooks ||
          !entry.source ||
          selectedBooks.includes(entry.source.id)) &&
        entry.name.toLowerCase().includes(query)
    )
    .sort(
      (a, b) => a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id)
    );
  // Compare books before grouping, since variants can span levels or environments.
  const sourceByName = new Map<string, string>();
  const sharedNames = new Set<string>();
  for (const { name, source } of matches) {
    if (!source) continue;
    const key = name.trim().toLowerCase();
    const previousSource = sourceByName.get(key);
    if (previousSource && previousSource !== source.id) sharedNames.add(key);
    sourceByName.set(key, source.id);
  }
  const groups = new Map<string, IndexEntry[]>();

  for (const entry of groupBy === "book" ? [] : matches) {
    let labels: string[];
    if (groupBy === "environment") {
      labels = entry.environments.length
        ? entry.environments.map(
            (name) => name[0].toUpperCase() + name.slice(1)
          )
        : [noEnvironment];
    } else if (groupBy === "level") {
      labels = [entry.level ? `Level ${entry.level}` : noLevel];
    } else {
      labels = [entry.name.charAt(0).toUpperCase()];
    }

    for (const label of labels) {
      const group = groups.get(label);
      if (group) group.push(entry);
      else groups.set(label, [entry]);
    }
  }

  const sortedGroups = [...groups].sort(([a, aEntries], [b, bEntries]) => {
    if (a === noLevel || a === noEnvironment) return 1;
    if (b === noLevel || b === noEnvironment) return -1;
    if (groupBy === "level") {
      return (
        monsterLevelValue(aEntries[0].levelInt) -
        monsterLevelValue(bEntries[0].levelInt)
      );
    }
    return a.localeCompare(b, "en");
  });
  const renderRow = (entry: IndexEntry) => (
    <MonsterIndexRow
      key={entry.id}
      entry={entry}
      showLevel={groupBy !== "level" && entry.level !== ""}
      showSource={sharedNames.has(entry.name.trim().toLowerCase())}
    />
  );

  return (
    <div className="space-y-3">
      <FilterBar searchTerm={search} onSearch={setSearch}>
        <Select
          value={groupBy}
          onValueChange={(value) => void setGroup(groupParser.parse(value))}
        >
          <SelectTrigger aria-label="Group by">
            <span>Group by:</span>
            <SelectValue>{groupLabels[groupBy]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {groupOptions
              .filter((value) => value !== "book" || books.length > 0)
              .map((value) => (
                <SelectItem key={value} value={value}>
                  {groupLabels[value]}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {canFilterBooks && (
          <ToggleGroup
            aria-label="Books"
            type="multiple"
            variant="outline"
            value={selectedBooks}
            onValueChange={setSelectedBooks}
          >
            {books.map((book) => (
              <ToggleGroupItem key={book.id} value={book.id} title={book.name}>
                {book.abbreviation}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </FilterBar>

      {groupBy === "book" && matches.length > 0 ? (
        <BookGroups entries={matches} renderRow={renderRow} />
      ) : sortedGroups.length > 0 ? (
        <IndexGroups
          groups={sortedGroups.map(([label, members]) => ({
            key: label,
            label,
            members,
          }))}
          renderRow={renderRow}
          labelWidth={groupBy === "name" ? "2rem" : "6rem"}
        />
      ) : (
        <p
          role="status"
          className="border-y py-6 text-sm text-muted-foreground"
        >
          {canFilterBooks && selectedBooks.length === 0
            ? "Select a book to see its monsters."
            : query
              ? "No monsters match your search."
              : "No monsters found."}
        </p>
      )}
    </div>
  );
}
