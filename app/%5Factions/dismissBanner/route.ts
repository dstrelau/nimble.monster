import { trace } from "@opentelemetry/api";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getDatabase } from "@/lib/db/drizzle";
import { users } from "@/lib/db/schema";
import { dismissCookieNotice } from "@/lib/db/user";
import { internalAction } from "@/lib/internal-action";

const inputSchema = z.object({ notice: z.literal("cookies").optional() });

export const POST = internalAction("application/json", async (request) => {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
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
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
  trace.getActiveSpan()?.setAttributes({ "user.id": session.user.id });
  if (parsed.data.notice === "cookies") {
    await dismissCookieNotice(session.user.id);
  } else {
    await getDatabase()
      .update(users)
      .set({ bannerDismissed: true })
      .where(eq(users.id, session.user.id));
  }
  return NextResponse.json({ success: true });
});
