"use client";

import { useDebouncedValue } from "@tanstack/react-pacer";
import { useEffect, useState } from "react";
import { searchCreators } from "@/app/%5Factions/searchCreators/contract";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { SupporterName } from "@/components/support/SupporterName";
import { Combobox } from "@/components/ui/combobox";
import { call } from "@/lib/contract";
import type { User } from "@/lib/types";

interface UserSearchComboboxProps {
  selectedUser?: User;
  filterUser: (user: User) => boolean;
  onSelect: (user: User) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
  align?: "start" | "end";
}

export function UserSearchCombobox({
  selectedUser,
  filterUser,
  onSelect,
  placeholder,
  ariaLabel,
  className,
  align,
}: UserSearchComboboxProps) {
  const [rawQuery, setRawQuery] = useState("");
  const [query] = useDebouncedValue(rawQuery, { wait: 250 });
  const [results, setResults] = useState<User[]>([]);

  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    call(searchCreators, { query }, { signal: controller.signal })
      .then((found) => {
        if (!controller.signal.aborted) setResults(found);
      })
      .catch(() => {
        // Keep existing results; changing the search retries the read.
      });
    return () => controller.abort();
  }, [query]);

  const displayedUsers = rawQuery
    ? results
    : selectedUser
      ? [selectedUser]
      : [];

  return (
    <Combobox
      groups={[
        {
          items: displayedUsers.filter(filterUser).map((user) => ({
            id: user.id,
            label: user.displayName,
            user,
          })),
        },
      ]}
      value={selectedUser?.id}
      onSelect={({ user }) => {
        setRawQuery("");
        onSelect(user);
      }}
      onSearch={(value) => setRawQuery(value.trim().replace(/^@/, ""))}
      onOpenChange={(open) => {
        if (!open) setRawQuery("");
      }}
      renderItem={({ user }) => (
        <span className="flex min-w-0 items-center gap-2">
          <UserAvatar user={user} size={20} />
          <span className="truncate">
            <SupporterName name={user.displayName} supporter={user} />
          </span>
          <span className="truncate text-muted-foreground">
            @{user.username}
          </span>
        </span>
      )}
      placeholder={placeholder}
      searchPlaceholder="Search users..."
      emptyMessage={query ? "No users found." : "Type to search."}
      ariaLabel={
        selectedUser ? `${ariaLabel}: @${selectedUser.username}` : ariaLabel
      }
      className={className}
      align={align}
    />
  );
}
