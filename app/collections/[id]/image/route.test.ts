import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as db from "@/lib/db";
import { createImageResponse } from "@/lib/image-route-handler";
import { slugify } from "@/lib/utils/slug";
import { GET } from "./route";

vi.mock("@/lib/db", () => ({ getCollection: vi.fn() }));
vi.mock("@/lib/image-route-handler", () => ({ createImageResponse: vi.fn() }));

const collection = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "Example Collection",
  visibility: "public",
  likeCount: 7,
} as Awaited<ReturnType<typeof db.getCollection>>;

function request(slug: string) {
  return new NextRequest(`https://nimble.nexus/collections/${slug}/image`);
}

describe("collection image route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(db.getCollection).mockResolvedValue(collection);
    vi.mocked(createImageResponse).mockResolvedValue(new Response(null));
  });

  it("renders the public collection without its like count", async () => {
    const slug = slugify({
      id: collection?.id ?? "",
      name: "Example Collection",
    });
    const req = request(slug);

    await GET(req, { params: Promise.resolve({ id: slug }) });

    expect(createImageResponse).toHaveBeenCalledWith(
      req,
      { ...collection, likeCount: undefined },
      "collection"
    );
  });

  it("does not expose a private collection image", async () => {
    vi.mocked(db.getCollection).mockResolvedValue({
      ...collection,
      visibility: "private",
    } as Awaited<ReturnType<typeof db.getCollection>>);
    const slug = slugify({
      id: collection?.id ?? "",
      name: "Example Collection",
    });

    const response = await GET(request(slug), {
      params: Promise.resolve({ id: slug }),
    });

    expect(response.status).toBe(404);
    expect(createImageResponse).not.toHaveBeenCalled();
  });
});
