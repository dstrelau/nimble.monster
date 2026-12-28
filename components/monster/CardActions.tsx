"use client";

import { ExternalLink, FileText } from "lucide-react";
import { useId } from "react";
import {
  ShareMenu,
  ShareMenuCopyURLItem,
  ShareMenuDownloadCardItem,
  shareMenuIconClassName,
  shareMenuItemClassName,
} from "@/components/shared/ShareMenu";
import {
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import type { MonsterFormState } from "@/lib/services/monsters";
import { uuidToIdentifier } from "@/lib/utils/slug";
import {
  getMonsterImageUrl,
  getMonsterMarkdownUrl,
  getMonsterUrl,
} from "@/lib/utils/url";

interface MonsterCardActionsProps {
  monster: MonsterFormState;
}

export default function CardActions({ monster }: MonsterCardActionsProps) {
  const isPublic = monster.visibility === "public";
  const nimbrewReasonId = useId();

  if (!monster.id) {
    return null;
  }

  return (
    <ShareMenu>
      {!monster.hazard &&
        (isPublic ? (
          <DropdownMenuItem asChild className={shareMenuItemClassName}>
            <a
              href={`https://nimbrew.net/create/monster?nexus=${uuidToIdentifier(monster.id)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className={shareMenuIconClassName} />
              Send to Nimbrew
            </a>
          </DropdownMenuItem>
        ) : (
          <>
            <DropdownMenuItem
              className={shareMenuItemClassName}
              disabled
              aria-describedby={nimbrewReasonId}
            >
              <ExternalLink className={shareMenuIconClassName} />
              Send to Nimbrew
            </DropdownMenuItem>
            <DropdownMenuLabel>
              <span
                id={nimbrewReasonId}
                className="text-muted-foreground text-xs font-normal"
              >
                Nimbrew can only import public monsters.
              </span>
            </DropdownMenuLabel>
          </>
        ))}
      <DropdownMenuItem asChild className={shareMenuItemClassName}>
        <a
          href={getMonsterMarkdownUrl(monster, { format: "brief" })}
          target="_blank"
          rel="noopener noreferrer"
        >
          <FileText className={shareMenuIconClassName} />
          Export to Markdown (Brief)
        </a>
      </DropdownMenuItem>
      <DropdownMenuItem asChild className={shareMenuItemClassName}>
        <a
          href={getMonsterMarkdownUrl(monster)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <FileText className={shareMenuIconClassName} />
          Export to Markdown (Full)
        </a>
      </DropdownMenuItem>
      <ShareMenuDownloadCardItem
        name={`${monster.name}.png`}
        path={getMonsterImageUrl(monster)}
      />
      <ShareMenuCopyURLItem
        path={getMonsterUrl(monster)}
        updatedAt={monster.updatedAt}
      />
    </ShareMenu>
  );
}
