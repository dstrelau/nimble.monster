"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { SupporterName } from "@/components/support/SupporterName";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { User } from "@/lib/types";
import { UserSearchCombobox } from "./UserSearchCombobox";

interface UserAccessCardProps {
  /** Names the flag or permission in the title and control labels. */
  name: string;
  description?: string;
  users: User[];
  emptyMessage: string;
  onChange: (userId: string, enabled: boolean) => Promise<unknown>;
}

/** Lists users who have a flag or permission, with controls to add and remove them. */
export function UserAccessCard({
  name,
  description,
  users,
  emptyMessage,
  onChange,
}: UserAccessCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const enabledIds = new Set(users.map((user) => user.id));

  function save(userId: string, enabled: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        await onChange(userId, enabled);
        router.refresh();
      } catch (error) {
        setError(error instanceof Error ? error.message : "Failed to save");
      }
    });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2 break-words">
            {name}
            <Badge variant="secondary">{users.length}</Badge>
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <UserSearchCombobox
          filterUser={(user) => !enabledIds.has(user.id)}
          onSelect={(user) => save(user.id, true)}
          placeholder="Add user"
          ariaLabel={`Add user to ${name}`}
          className="w-64 shrink-0"
          align="end"
        />
      </CardHeader>
      <CardContent className="space-y-2">
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          <ul className="divide-y">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex items-center justify-between gap-4 py-2"
              >
                <span className="flex min-w-0 items-center gap-2 truncate">
                  <UserAvatar user={user} size={20} />
                  <SupporterName name={user.displayName} supporter={user} />
                  <span className="text-muted-foreground">
                    @{user.username}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  onClick={() => save(user.id, false)}
                  aria-label={`Remove @${user.username} from ${name}`}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
