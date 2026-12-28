import { NextRequest } from "next/server";
import type { Session } from "next-auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEntityImageVersion } from "@/lib/entity-image-version";
import {
  generateEntityImageWithStorage,
  ImageGenerationDeniedError,
} from "@/lib/image-generation";
import {
  getCollectionUrl,
  getFamilyUrl,
  getSpellSchoolUrl,
} from "@/lib/utils/url";
import { createImageResponse } from "./image-route-handler";

const { auth } = vi.hoisted(() => ({
  auth: vi.fn<() => Promise<Session | null>>(),
}));
vi.mock("@/lib/auth", () => ({ auth }));

vi.mock("@/lib/image-generation", () => ({
  generateEntityImageWithStorage: vi.fn(),
  ImageGenerationDeniedError: class extends Error {},
  ImageRendererUnavailableError: class extends Error {},
}));

const entity = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Example Monster",
  updatedAt: new Date("2026-09-21T00:00:00.000Z"),
};

const owner = {
  id: "creator-id",
  discordId: "owner-discord-id",
  username: "owner",
  displayName: "Owner",
};

function makeRequest(headers: Record<string, string> = {}) {
  return new NextRequest("https://nimble.nexus/monsters/example/image", {
    headers: { host: "nimble.nexus", ...headers },
  });
}

describe("entity image generation authorization", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.mocked(generateEntityImageWithStorage).mockResolvedValue(
      "https://images.example/image.png"
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("allows a same-origin browser request to generate an image", async () => {
    await createImageResponse(
      makeRequest({
        referer: "https://nimble.nexus/monsters/example",
        "sec-fetch-site": "same-origin",
      }),
      entity,
      "monster"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({ allowGeneration: true })
    );
  });

  it("does not allow a browser-like request without a referrer to generate", async () => {
    await createImageResponse(
      makeRequest({
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/148.0.0.0",
      }),
      entity,
      "monster"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({ allowGeneration: false })
    );
  });

  it("does not trust a cross-site referrer", async () => {
    await createImageResponse(
      makeRequest({
        referer: "https://example.com/monsters/example",
        "sec-fetch-site": "same-origin",
      }),
      entity,
      "monster"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({ allowGeneration: false })
    );
  });

  it("allows an approved social preview bot to generate", async () => {
    await createImageResponse(
      makeRequest({ "user-agent": "Discordbot/2.0" }),
      entity,
      "monster"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({ allowGeneration: true })
    );
    expect(auth).not.toHaveBeenCalled();
  });

  it.each(["private", null])(
    "only redirects the owner when visibility is %s, even with a matching ETag",
    async (visibility) => {
      const privateEntity = { ...entity, creator: owner, visibility };
      auth
        .mockResolvedValueOnce({ user: owner, expires: "" })
        .mockResolvedValueOnce({
          user: { ...owner, discordId: "someone-else", role: "admin" },
          expires: "",
        })
        .mockResolvedValueOnce(null);
      const request = makeRequest({
        "if-none-match": `"${getEntityImageVersion(privateEntity)}-light"`,
        "user-agent": "Discordbot/2.0",
      });

      const ownerResponse = await createImageResponse(
        request,
        privateEntity,
        "monster"
      );
      expect(ownerResponse.status).toBe(302);
      expect(ownerResponse.headers.get("location")).toBe(
        "https://images.example/image.png"
      );
      expect(ownerResponse.headers.get("cache-control")).toBe(
        "private, no-store"
      );
      expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
        expect.objectContaining({ allowGeneration: true, isPrivate: true })
      );

      for (const response of [
        await createImageResponse(request, privateEntity, "monster"),
        await createImageResponse(request, privateEntity, "monster"),
      ]) {
        expect(response.status).toBe(404);
        expect(response.headers.has("location")).toBe(false);
      }
      expect(generateEntityImageWithStorage).toHaveBeenCalledOnce();
    }
  );

  it("renders families through the overview-card page", async () => {
    const family = {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Example Family",
      monsters: [{ name: "Example Monster", hp: 12 }],
    };

    await createImageResponse(
      makeRequest({ "user-agent": "Discordbot/2.0" }),
      family,
      "family"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: "family",
        entityUrlPath: `${getFamilyUrl(family)}?imagePreview=overview`,
      })
    );
  });

  it("renders collections through the overview-card page", async () => {
    const collection = {
      id: "33333333-3333-4333-8333-333333333333",
      name: "Example Collection",
    };

    await createImageResponse(
      makeRequest({ "user-agent": "Discordbot/2.0" }),
      collection,
      "collection"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: "collection",
        entityUrlPath: `${getCollectionUrl(collection)}?imagePreview=overview`,
      })
    );
  });

  it("renders spell schools through the mini-card page", async () => {
    const spellSchool = {
      id: "44444444-4444-4444-8444-444444444444",
      name: "Example Spells",
    };

    await createImageResponse(
      makeRequest({ "user-agent": "Discordbot/2.0" }),
      spellSchool,
      "spellSchool"
    );

    expect(generateEntityImageWithStorage).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: "spellSchool",
        entityUrlPath: `${getSpellSchoolUrl(spellSchool)}?imagePreview=mini`,
      })
    );
  });

  it("returns 403 when an untrusted request misses the image cache", async () => {
    vi.mocked(generateEntityImageWithStorage).mockRejectedValue(
      new ImageGenerationDeniedError()
    );

    const response = await createImageResponse(
      makeRequest({ "user-agent": "UntrustedBot/1.0" }),
      entity,
      "monster"
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
