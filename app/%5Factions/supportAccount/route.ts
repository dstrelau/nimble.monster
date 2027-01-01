import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { internalAction } from "@/lib/internal-action";
import { setSupporterVisibility } from "@/lib/services/support";

const input = z.object({
  hideBadge: z.boolean(),
  hideFromSupporters: z.boolean(),
});

export const POST = internalAction("application/json", async (request) => {
  const id = (await auth())?.user.id;
  if (!id)
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  const { hideBadge, hideFromSupporters } = parsed.data;
  if (!(await setSupporterVisibility(id, hideBadge, hideFromSupporters))) {
    return NextResponse.json(
      { error: "Nexus account not found." },
      { status: 404 }
    );
  }
  revalidateTag("supporter-recognition", { expire: 0 });
  return NextResponse.json({});
});
