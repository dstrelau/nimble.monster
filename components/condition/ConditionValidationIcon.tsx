"use client";

import {
  CircleAlert,
  CircleCheck,
  CircleQuestionMark,
  Ellipsis,
  ExternalLink,
  Pilcrow,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { extractConditions } from "@/lib/conditions";
import { useConditions } from "@/lib/hooks/useConditions";

const FormattingDialog = () => (
  <Dialog>
    <DialogTrigger className="" title="Formatting supported. Click for more.">
      <Pilcrow className="size-4 stroke-muted-foreground hover:stroke-flame" />
    </DialogTrigger>
    <DialogContent className="flex max-h-[90dvh] flex-col">
      <DialogHeader>
        <DialogTitle>Formatting</DialogTitle>
        <DialogDescription>Basic markdown is supported.</DialogDescription>
      </DialogHeader>
      <div className="prose prose-neutral dark:prose-invert prose-sm -mx-6 min-h-0 overflow-y-auto overscroll-contain px-6 [&_pre]:break-all [&_pre]:whitespace-pre-wrap">
        <pre>
          {`**bold** and  _italic_
- lists
- of
- items`}
        </pre>
        <p>Place a full empty line between paragraphs.</p>
        <pre>{`These lines will be\n\nseparate paragraphs.`}</pre>
        <p>
          Conditions can be formatted using double brackets. Official conditions
          are built-in. Custom conditions can be added.
        </p>
        <pre>
          {`On hit: [[Blinded]]\nApply +1 [[Lethargic]]\n[[Taunted|Taunt]] a target`}
        </pre>
        <p>
          Link public monsters, items, tables, etc by using <code>@</code> and
          the ID from the URL. Optionally provide custom display text with{" "}
          <code>@type:[id|display text]</code>:
        </p>
        <pre>
          {`When crit: spawn 1d4 @monster:63pk8wz2yt95sbdx4fhdzm348v\nTakes double damage from @item:1xwsknyv048pz8304bfakpqbb8\nSee @school:[50acv6eyfx8ewtdgjn72kf6ybh|Fire Spells]\nRoll on @table:3w08t6tt4r8pbanjzcjfft9p8n`}
        </pre>
        <p>
          Pasted full URLs to public Nexus content, awards, and user profiles
          display as these named links too.
        </p>
        <p className="[&_code]:before:content-[''] [&_code]:after:content-['']">
          Dice rolls like <code>1d6+2</code> or <code>2d4av</code> will be
          automatically detected.
        </p>
      </div>
    </DialogContent>
  </Dialog>
);

interface ConditionValidationIconProps {
  text?: string;
}

export function ConditionValidationIcon({
  text,
}: ConditionValidationIconProps) {
  const { data: session } = useSession();
  const wantConditions = extractConditions(text);

  const { allConditions, ownConds, officialConds } = useConditions({
    enabled: wantConditions.length > 0,
  });
  if (!wantConditions.length) {
    return <FormattingDialog />;
  }

  let Icon = <Ellipsis className="h-3 w-3 text-muted animate-pulse" />;
  let tooltipText = "";

  if (!ownConds.data && !officialConds.data) {
    Icon = <CircleQuestionMark className="h-3 w-3 text-muted" />;
    tooltipText = "Loading...";
  } else {
    const invalidConditions = wantConditions.filter(
      (want) =>
        !allConditions.some((c) => want.toLowerCase() === c.name.toLowerCase())
    );
    if (!invalidConditions.length) {
      Icon = <CircleCheck className="h-3 w-3 text-success" />;
      tooltipText = "All conditions found";
    } else {
      Icon = <CircleAlert className="h-3 w-3 text-error" />;
      tooltipText =
        invalidConditions.length === 1
          ? `Unknown condition: "${invalidConditions[0]}"`
          : `Unknown conditions: ${invalidConditions.map((c) => `"${c}"`).join(", ")}`;
    }
  }

  return (
    <>
      <FormattingDialog />
      <Tooltip>
        <TooltipTrigger asChild>{Icon}</TooltipTrigger>
        <TooltipContent className="max-w-50 text-center">
          <div className="space-y-2">
            <p>{tooltipText}</p>
            {session ? (
              <Button
                asChild
                variant="link"
                size="sm"
                className="p-0 h-auto text-blue-400"
              >
                <a
                  href="/my/conditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Manage Conditions (opens in a new tab)"
                >
                  Manage Conditions
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </Button>
            ) : (
              <p className="text-muted-foreground">
                Login to define new conditions
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </>
  );
}
