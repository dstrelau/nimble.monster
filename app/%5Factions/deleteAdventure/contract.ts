import { defineRoute } from "@/lib/contract";

export const deleteAdventure = defineRoute<{ id: string }, { success: true }>({
  method: "POST",
  path: () => "/_actions/deleteAdventure",
});
