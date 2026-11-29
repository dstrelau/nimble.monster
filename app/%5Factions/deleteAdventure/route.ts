import { trace } from "@opentelemetry/api";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { deleteAdventure } from "@/lib/db/adventures";
import { internalAction } from "@/lib/internal-action";
import { isValidUUID } from "@/lib/utils/validation";

const inputSchema = z.object({
  id: z.string().refine(isValidUUID, "Invalid UUID"),
});

export const POST = internalAction("application/json", async (request) => {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }
  const { id } = parsed.data;
  trace.getActiveSpan()?.setAttributes({
    "adventure.id": id,
    "user.id": session.user.id,
  });
  const deleted = await deleteAdventure(id, session.user.id);
  trace
    .getActiveSpan()
    ?.setAttribute("delete.result", deleted ? "success" : "not_found");
  if (!deleted) {
    return NextResponse.json({ error: "Adventure not found" }, { status: 404 });
  }
  revalidatePath("/my/adventures");
  revalidatePath("/adventures");
  revalidatePath("/adventures/[id]", "page");
  revalidatePath(`/u/${session.user.username}/adventures`);
  return NextResponse.json({ success: true });
});
