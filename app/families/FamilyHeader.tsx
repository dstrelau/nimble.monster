"use client";
import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { deleteFamily } from "@/app/%5Factions/deleteFamily/contract";
import { AbilityOverlay } from "@/components/shared/AbilityOverlay";
import { Attribution } from "@/components/shared/Attribution";
import { FormattedText } from "@/components/shared/FormattedText";
import { Button } from "@/components/ui/button";
import { call } from "@/lib/contract";
import { useConditions } from "@/lib/hooks/useConditions";
import type { FamilyOverview } from "@/lib/types";
import { getFamilyEditUrl } from "@/lib/utils/url";

interface FamilyHeaderProps {
  family: FamilyOverview;
  showEditDeleteButtons?: boolean;
}

export function FamilyHeader({
  family,
  showEditDeleteButtons = false,
}: FamilyHeaderProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { allConditions: conditions } = useConditions({
    creatorId: session?.user.discordId,
  });

  const [isDeleting, setIsDeleting] = useState(false);
  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${family.name}"?`)) {
      return;
    }

    setIsDeleting(true);

    try {
      await call(deleteFamily, { id: family.id });
      router.push("/my/families");
      router.refresh();
    } catch {
      alert("Failed to delete family. Please try again.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex justify-between items-start mb-6">
      <div className="w-full">
        <div className="flex flex-wrap justify-between items-start gap-2">
          <h1 className="text-3xl font-bold">{family.name}</h1>
          {showEditDeleteButtons && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={getFamilyEditUrl(family)}>
                  <Pencil className="w-4 h-4" />
                  Edit
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </Button>
            </div>
          )}
        </div>
        {family.creator && (
          <div className="mt-2 flex">
            <Attribution user={family.creator} />
          </div>
        )}
        {family.description && (
          <FormattedText
            className="mt-2"
            content={family.description}
            conditions={conditions}
          />
        )}
        {family.abilities && family.abilities.length > 0 && (
          <div className="mt-4 mx-6">
            <AbilityOverlay
              abilities={family.abilities}
              conditions={conditions}
              families={[family]}
            />
          </div>
        )}
      </div>
    </div>
  );
}
