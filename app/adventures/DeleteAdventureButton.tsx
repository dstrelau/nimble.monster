"use client";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteAdventure } from "@/app/%5Factions/deleteAdventure/contract";
import { Button } from "@/components/ui/button";
import { call } from "@/lib/contract";

interface DeleteAdventureButtonProps {
  id: string;
  name: string;
}

export function DeleteAdventureButton({
  id,
  name,
}: DeleteAdventureButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    setIsDeleting(true);
    try {
      await call(deleteAdventure, { id });
      router.push("/my/adventures");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? `Error deleting adventure: ${error.message}`
          : "Failed to delete adventure. Please try again."
      );
      setIsDeleting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleDelete}
      disabled={isDeleting}
    >
      <Trash2 />
      Delete
    </Button>
  );
}
