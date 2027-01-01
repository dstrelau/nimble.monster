import { defineRoute } from "@/lib/contract";

export const updateSupportAccount = defineRoute<
  { hideBadge: boolean; hideFromSupporters: boolean },
  Record<string, never>
>({ method: "POST", path: () => "/_actions/supportAccount" });
