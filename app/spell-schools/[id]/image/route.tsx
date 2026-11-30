import { permanentRedirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { findPublicSpellSchoolById } from "@/lib/db/school";
import { createImageResponse } from "@/lib/image-route-handler";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getSpellSchoolImageUrl } from "@/lib/utils/url";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const uid = deslugify(id);
  if (!uid) {
    return new Response("Spell school not found", { status: 404 });
  }

  const spellSchool = await findPublicSpellSchoolById(uid);
  if (!spellSchool) {
    return new Response("Spell school not found", { status: 404 });
  }

  if (id !== slugify(spellSchool)) {
    const search = new URL(request.url).search;
    return permanentRedirect(`${getSpellSchoolImageUrl(spellSchool)}${search}`);
  }

  // Like counts change often and aren't part of the image.
  return createImageResponse(
    request,
    { ...spellSchool, likeCount: undefined },
    "spellSchool"
  );
}
