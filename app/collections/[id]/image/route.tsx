import { permanentRedirect } from "next/navigation";
import type { NextRequest } from "next/server";
import * as db from "@/lib/db";
import { createImageResponse } from "@/lib/image-route-handler";
import { deslugify, slugify } from "@/lib/utils/slug";
import { getCollectionImageUrl } from "@/lib/utils/url";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const uid = deslugify(id);
  if (!uid) {
    return new Response("Collection not found", { status: 404 });
  }

  const collection = await db.getCollection(uid);
  if (collection?.visibility !== "public") {
    return new Response("Collection not found", { status: 404 });
  }

  if (id !== slugify(collection)) {
    const search = new URL(request.url).search;
    return permanentRedirect(`${getCollectionImageUrl(collection)}${search}`);
  }

  // Like counts change often and aren't part of the image.
  return createImageResponse(
    request,
    { ...collection, likeCount: undefined },
    "collection"
  );
}
