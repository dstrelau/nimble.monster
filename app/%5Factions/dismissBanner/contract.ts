import { defineRoute } from "@/lib/contract";

export const dismissBanner = defineRoute<
  { notice?: "cookies" },
  { success: true }
>({
  method: "POST",
  path: () => "/_actions/dismissBanner",
});
