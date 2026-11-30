import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findPublicSpellSchoolById } from "@/lib/db/school";
import { createImageResponse } from "@/lib/image-route-handler";
import { type SpellSchool, UNKNOWN_USER } from "@/lib/types";
import { slugify } from "@/lib/utils/slug";
import { GET } from "./route";

vi.mock("@/lib/db/school", () => ({ findPublicSpellSchoolById: vi.fn() }));
vi.mock("@/lib/image-route-handler", () => ({ createImageResponse: vi.fn() }));

const school: SpellSchool = {
  id: "44444444-4444-4444-8444-444444444444",
  name: "Example Spells",
  visibility: "public",
  likeCount: 7,
  spells: [],
  creator: UNKNOWN_USER,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

function request(slug: string) {
  return new NextRequest(`https://nimble.nexus/spell-schools/${slug}/image`);
}

describe("spell school image route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(findPublicSpellSchoolById).mockResolvedValue(school);
    vi.mocked(createImageResponse).mockResolvedValue(new Response(null));
  });

  it("renders the public school without its like count", async () => {
    const slug = slugify(school);
    const req = request(slug);

    await GET(req, { params: Promise.resolve({ id: slug }) });

    expect(createImageResponse).toHaveBeenCalledWith(
      req,
      { ...school, likeCount: undefined },
      "spellSchool"
    );
  });

  it("does not expose a private school image", async () => {
    vi.mocked(findPublicSpellSchoolById).mockResolvedValue(null);
    const slug = slugify(school);

    const response = await GET(request(slug), {
      params: Promise.resolve({ id: slug }),
    });

    expect(response.status).toBe(404);
    expect(createImageResponse).not.toHaveBeenCalled();
  });
});
