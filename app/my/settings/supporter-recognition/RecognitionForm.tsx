"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateSupportAccount } from "@/app/%5Factions/supportAccount/contract";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { call } from "@/lib/contract";

interface RecognitionFormProps {
  visibility: { hideBadge: boolean; hideFromSupporters: boolean };
}

export function RecognitionForm({ visibility }: RecognitionFormProps) {
  const [hideBadge, setHideBadge] = useState(visibility.hideBadge);
  const [hideFromSupporters, setHideFromSupporters] = useState(
    visibility.hideFromSupporters
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const queryClient = useQueryClient();

  function submit() {
    setError("");
    setNotice("");
    startTransition(async () => {
      try {
        await call(updateSupportAccount, { hideBadge, hideFromSupporters });
        void queryClient.invalidateQueries();
        router.refresh();
        setNotice("Recognition settings saved.");
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Could not save your settings."
        );
      }
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="space-y-3"
    >
      <Field orientation="horizontal">
        <Checkbox
          id="supporter-badge"
          checked={hideBadge}
          onCheckedChange={(checked) => setHideBadge(checked === true)}
        />
        <FieldLabel htmlFor="supporter-badge">
          Hide my supporter label and marks
        </FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Checkbox
          id="supporter-listing"
          checked={hideFromSupporters}
          onCheckedChange={(checked) => setHideFromSupporters(checked === true)}
        />
        <FieldLabel htmlFor="supporter-listing">
          Leave me off the public supporters list
        </FieldLabel>
      </Field>
      <Button type="submit" disabled={pending}>
        Save recognition settings
      </Button>
      {error && <FieldError role="alert">{error}</FieldError>}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {notice}
      </p>
    </form>
  );
}
