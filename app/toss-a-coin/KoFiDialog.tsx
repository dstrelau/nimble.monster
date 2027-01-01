"use client";

import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DISCORD_USER_ID_PATTERN,
  KOFI_URL,
  SUPPORTER_DISCORD_CONTACT,
} from "@/lib/support";

interface KoFiDialogProps {
  discordId?: string;
}

export function KoFiDialog({ discordId }: KoFiDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg">Give on Ko-fi</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Get recognized for your tip</DialogTitle>
          <DialogDescription>
            To link your tip to Nexus, do one of the following:
          </DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            Include the Discord user ID you use for Nexus in your Ko-fi message.
            {discordId && DISCORD_USER_ID_PATTERN.test(discordId) && (
              <>
                {" "}
                Your ID: <code className="select-all">{discordId}</code>.
              </>
            )}
          </li>
          <li>
            After paying, DM your Ko-fi confirmation to{" "}
            <strong>{SUPPORTER_DISCORD_CONTACT}</strong> on Discord from the
            account you use for Nexus. Don’t include card or bank details.
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          You can also give without linking your tip.
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button asChild>
              <a href={KOFI_URL} target="_blank" rel="noreferrer">
                Continue to Ko-fi <ArrowUpRight aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
