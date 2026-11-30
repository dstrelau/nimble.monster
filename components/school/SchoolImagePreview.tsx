"use client";

import { Card } from "@/components/school/Card";
import type { SpellSchool } from "@/lib/types";

/** The mini card on the page background, for the renderer to screenshot. */
export function SchoolImagePreview({
  spellSchool,
}: {
  spellSchool: SpellSchool;
}) {
  return (
    <div
      id={`spellSchool-${spellSchool.id}`}
      className="mx-auto w-full max-w-md bg-background p-8"
    >
      <Card spellSchool={spellSchool} mini link={false} />
    </div>
  );
}
