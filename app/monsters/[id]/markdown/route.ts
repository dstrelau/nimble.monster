import { trace } from "@opentelemetry/api";
import { permanentRedirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { monsterToMarkdown } from "@/lib/export/markdown";
import { monstersService } from "@/lib/services/monsters";
import { telemetry } from "@/lib/telemetry";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getMonsterMarkdownUrl } from "@/lib/utils/url";

export const GET = telemetry(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id: monsterId } = await params;
    const span = trace.getActiveSpan();
    span?.setAttributes({ "params.id": monsterId });

    const url = new URL(request.url);
    const format = url.searchParams.get("format");

    const uid = deslugify(monsterId);
    if (!uid) {
      return NextResponse.json({ error: "Monster not found" }, { status: 404 });
    }

    const monster = await monstersService.getBestiaryEntry(uid);

    if (!monster) {
      return NextResponse.json({ error: "Monster not found" }, { status: 404 });
    }

    if (monster.visibility !== "public") {
      const viewer = (await auth())?.user.discordId;
      if (!viewer || viewer !== monster.creator?.discordId) {
        return NextResponse.json(
          { error: "Monster not found" },
          { status: 404 }
        );
      }
    }

    if (monsterId !== slugify(monster)) {
      const redirectUrl = getMonsterMarkdownUrl(
        monster,
        format ? { format } : undefined
      );
      return permanentRedirect(redirectUrl);
    }

    span?.setAttributes({ "monster.id": monster.id });

    const markdown = monsterToMarkdown(monster, { brief: format === "brief" });

    return new NextResponse(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": "inline",
        ...(monster.visibility !== "public" && {
          "Cache-Control": "private, no-store",
        }),
      },
    });
  }
);
