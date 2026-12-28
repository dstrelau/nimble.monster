import { permanentRedirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createImageResponse } from "@/lib/image-route-handler";
import { monstersService } from "@/lib/services/monsters";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getMonsterImageUrl } from "@/lib/utils/url";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: monsterId } = await params;
  const uid = deslugify(monsterId);
  if (!uid) {
    return new Response("Monster not found", { status: 404 });
  }
  const monster = await monstersService.getBestiaryEntry(uid);

  if (!monster) {
    return new Response("Monster not found", { status: 404 });
  }
  if (monster.visibility === "public" && monsterId !== slugify(monster)) {
    const search = new URL(request.url).search;
    return permanentRedirect(`${getMonsterImageUrl(monster)}${search}`);
  }

  return createImageResponse(request, monster, "monster");
}
