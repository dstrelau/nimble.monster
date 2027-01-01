import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { NextRequest } from "next/server";
import NextAuth, { type NextAuthConfig, type Profile } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_NOTICE_COOKIE } from "./cookie-notice";

const requestContext = vi.hoisted(() => ({ cookies: vi.fn(), db: vi.fn() }));

vi.mock("next/headers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/headers")>()),
  cookies: requestContext.cookies,
  headers: async () => new Headers({ "x-forwarded-proto": "https" }),
}));
vi.mock("./db/drizzle", () => ({ getDatabase: requestContext.db }));

vi.mock("next-auth", () => ({
  default: vi.fn((_config: NextAuthConfig) => ({})),
}));

interface SessionUser {
  id?: string;
  discordId?: string;
  username?: string;
  displayName?: string;
  image?: string;
}

interface MockSession {
  user: SessionUser;
  expires: string;
}

const mockPrisma = {
  user: {
    upsert: vi.fn(),
    findUnique: vi.fn(),
  },
};

vi.mock("./db", () => ({
  prisma: mockPrisma,
}));

const mockProfile = {
  id: "489841136114991106",
  username: "_byteslicer",
  avatar: "080cb5a1bc49c5626547a14a5d525c34",
  discriminator: "0",
  public_flags: 0,
  flags: 0,
  banner: null,
  accent_color: null,
  global_name: "ByteSlicer",
  avatar_decoration_data: null,
  collectibles: null,
  display_name_styles: null,
  banner_color: null,
  clan: null,
  primary_guild: null,
  mfa_enabled: true,
  locale: "en-US",
  premium_type: 0,
  email: "dean@strelau.net",
  verified: true,
  image_url:
    "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png",
};

const mockUser = {
  id: "user123",
  discordId: "489841136114991106",
  username: "_byteslicer",
  displayName: "ByteSlicer",
  avatar: "080cb5a1bc49c5626547a14a5d525c34",
  imageUrl:
    "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png",
};

const signInCallback = async ({ profile }: { profile?: Profile }) => {
  if (profile?.id) {
    await mockPrisma.user.upsert({
      where: { discordId: profile.id },
      update: {
        username: (profile.username as string) || "",
        displayName: (profile.global_name as string) || "",
        avatar: (profile.avatar as string) || null,
        imageUrl: (profile.image_url as string) || null,
      },
      create: {
        discordId: profile.id,
        username: (profile.username as string) || "",
        displayName: (profile.global_name as string) || "",
        avatar: (profile.avatar as string) || null,
      },
    });
  }
  return true;
};

const jwtCallback = async ({
  token,
  profile,
}: {
  token: JWT;
  profile?: Profile;
}) => {
  if (profile?.id) {
    token.discordId = profile.id;

    try {
      const user = await mockPrisma.user.findUnique({
        where: { discordId: profile.id },
      });
      if (user) {
        token.userId = user.id;
        token.username = user.username;
        token.displayName = user.displayName || user.username;
        token.avatar = user.avatar || undefined;
        token.imageUrl = user.imageUrl || undefined;
      }
    } catch {}
  }
  return token;
};

const sessionCallback = ({
  session,
  token,
}: {
  session: MockSession;
  token: JWT;
}) => {
  session.user.id = token.userId || "";
  session.user.discordId = token.discordId || "";
  if (token.username) {
    session.user.username = token.username;
  }
  if (token.displayName) {
    session.user.displayName = token.displayName;
  }
  session.user.image =
    token.imageUrl || token.avatar
      ? `https://cdn.discordapp.com/avatars/${token.discordId}/${token.avatar}.png`
      : "https://cdn.discordapp.com/embed/avatars/0.png";
  return session;
};

describe("NextAuth configuration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("returns the stored image URL for sessions without a Discord avatar hash", async () => {
    await import("./auth");
    const config = vi.mocked(NextAuth).mock.calls[0]?.[0];
    if (!config || typeof config === "function") {
      throw new Error("Expected a static NextAuth configuration");
    }
    const { default: createAuth } =
      await vi.importActual<typeof import("next-auth")>("next-auth");
    const { handlers } = createAuth({
      ...config,
      secret: "session-avatar-regression-test",
      trustHost: true,
      jwt: {
        decode: async () => ({
          userId: "avatar-user",
          discordId: "avatar-discord-user",
          displayName: "Avatar User",
          imageUrl: "https://cdn.discordapp.com/embed/avatars/0.png",
        }),
        encode: async () => "test-session",
      },
    });
    const response = await handlers.GET(
      new NextRequest("http://localhost/api/auth/session", {
        headers: { cookie: "authjs.session-token=test-session" },
      })
    );
    expect(response.status).toBe(200);
    expect((await response.json()).user.imageUrl).toBe(
      "https://cdn.discordapp.com/embed/avatars/0.png"
    );
  });

  it("configures Discord's issuer for OAuth callback validation", async () => {
    await import("./auth");

    const config = vi.mocked(NextAuth).mock.calls[0]?.[0];
    if (!config || typeof config === "function") {
      throw new Error("Expected a static NextAuth configuration");
    }
    const discord = config.providers.find(
      (provider) => typeof provider !== "function" && provider.id === "discord"
    );

    expect(discord).toMatchObject({
      options: { issuer: "https://discord.com" },
    });
  });

  it("carries a guest dismissal to the first Discord account on sign-in only", async () => {
    await import("./auth");
    const config = vi.mocked(NextAuth).mock.calls[0]?.[0];
    const jwt = typeof config === "object" && config.callbacks?.jwt;
    if (!jwt) throw new Error("Expected the configured JWT callback");

    const client = createClient({ url: ":memory:" });
    try {
      await client.executeMultiple(`
        CREATE TABLE users (
          id text PRIMARY KEY, discord_id text, username text, avatar text,
          refresh_token text, display_name text, image_url text, role text,
          name text, email text, email_verified integer, banner_dismissed integer,
          cookie_notice_dismissed integer NOT NULL DEFAULT 0, created_at text, updated_at text,
          supporter_level text, supporter_monthly_paid_at text,
          hide_supporter_badge integer NOT NULL DEFAULT 0, hide_from_supporters integer NOT NULL DEFAULT 0
        );
        INSERT INTO users(id, discord_id) VALUES ('first', '100'), ('other', '200');
      `);
      requestContext.db.mockReturnValue(drizzle(client));
      const expires = new Date(Math.floor(Date.now() / 1000) * 1000 + 60_000);
      let guestCookie = String(expires.getTime());
      const store = {
        get: () => ({ value: guestCookie }),
        set: vi.fn((_name, value: string) => {
          guestCookie = value;
        }),
      };
      requestContext.cookies.mockResolvedValue(store);
      const dismissals = async () =>
        (
          await client.execute(
            "SELECT id, cookie_notice_dismissed FROM users ORDER BY id"
          )
        ).rows.map((row) => row.cookie_notice_dismissed);
      const signIn = (id: string) =>
        jwt({
          token: { displayName: "" },
          user: {},
          profile: { id },
          trigger: "signIn",
          account: { type: "oidc", provider: "discord", providerAccountId: id },
        });

      await jwt({
        token: { displayName: "", userId: "first", discordId: "100" },
        user: {},
        account: null,
      });
      expect(await dismissals()).toEqual([0, 0]);

      expect((await signIn("100"))?.userId).toBe("first");
      expect(await dismissals()).toEqual([1, 0]);
      expect(store.set).toHaveBeenCalledWith(COOKIE_NOTICE_COOKIE, "saved", {
        expires,
        path: "/",
        sameSite: "lax",
        secure: true,
      });

      expect((await signIn("200"))?.userId).toBe("other");
      expect(await dismissals()).toEqual([1, 0]);
    } finally {
      client.close();
      requestContext.db.mockReset();
      requestContext.cookies.mockReset();
    }
  });

  describe("signIn callback", () => {
    it("creates new user when profile.id exists", async () => {
      const upsertMock = mockPrisma.user.upsert;
      upsertMock.mockResolvedValue(mockUser);

      const result = await signInCallback({
        profile: mockProfile,
      });

      expect(result).toBe(true);
      expect(upsertMock).toHaveBeenCalledWith({
        where: { discordId: "489841136114991106" },
        update: {
          username: "_byteslicer",
          displayName: "ByteSlicer",
          avatar: "080cb5a1bc49c5626547a14a5d525c34",
          imageUrl:
            "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png",
        },
        create: {
          discordId: "489841136114991106",
          username: "_byteslicer",
          displayName: "ByteSlicer",
          avatar: "080cb5a1bc49c5626547a14a5d525c34",
        },
      });
    });

    it("handles missing profile data gracefully", async () => {
      const upsertMock = mockPrisma.user.upsert;
      upsertMock.mockResolvedValue(mockUser);

      const profileWithMissingData = {
        id: "489841136114991106",
        username: null,
        global_name: null,
        avatar: null,
        image_url: null,
      };

      const result = await signInCallback({
        profile: profileWithMissingData,
      });

      expect(result).toBe(true);
      expect(upsertMock).toHaveBeenCalledWith({
        where: { discordId: "489841136114991106" },
        update: {
          username: "",
          displayName: "",
          avatar: null,
          imageUrl: null,
        },
        create: {
          discordId: "489841136114991106",
          username: "",
          displayName: "",
          avatar: null,
        },
      });
    });

    it("returns true when profile.id is missing", async () => {
      const upsertMock = mockPrisma.user.upsert;

      const result = await signInCallback({
        profile: { id: undefined },
      });

      expect(result).toBe(true);
      expect(upsertMock).not.toHaveBeenCalled();
    });
  });

  describe("jwt callback", () => {
    it("populates token with user data when profile exists", async () => {
      const findUniqueMock = mockPrisma.user.findUnique;
      findUniqueMock.mockResolvedValue(mockUser);

      const token: JWT = { displayName: "" };
      const result = await jwtCallback({
        token,
        profile: mockProfile,
      });

      expect(findUniqueMock).toHaveBeenCalledWith({
        where: { discordId: "489841136114991106" },
      });

      expect(result).toEqual({
        discordId: "489841136114991106",
        userId: "user123",
        username: "_byteslicer",
        displayName: "ByteSlicer",
        avatar: "080cb5a1bc49c5626547a14a5d525c34",
        imageUrl:
          "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png",
      });
    });

    it("falls back to username when displayName is missing", async () => {
      const userWithoutDisplayName = {
        ...mockUser,
        displayName: "",
      };

      const findUniqueMock = mockPrisma.user.findUnique;
      findUniqueMock.mockResolvedValue(userWithoutDisplayName);

      const token: JWT = { displayName: "" };
      const result = await jwtCallback({
        token,
        profile: mockProfile,
      });

      expect(result.displayName).toBe("_byteslicer");
    });

    it("handles database errors gracefully", async () => {
      const findUniqueMock = mockPrisma.user.findUnique;
      findUniqueMock.mockRejectedValue(new Error("Database error"));

      const token: JWT = { displayName: "" };
      const result = await jwtCallback({
        token,
        profile: mockProfile,
      });

      expect(result).toEqual({
        discordId: "489841136114991106",
        displayName: "",
      });
    });

    it("returns token unchanged when profile.id is missing", async () => {
      const findUniqueMock = mockPrisma.user.findUnique;

      const token: JWT = { existing: "data", displayName: "" };
      const result = await jwtCallback({
        token,
        profile: { id: undefined },
      });

      expect(findUniqueMock).not.toHaveBeenCalled();
      expect(result).toEqual({ existing: "data", displayName: "" });
    });

    it("handles user not found in database", async () => {
      const findUniqueMock = mockPrisma.user.findUnique;
      findUniqueMock.mockResolvedValue(null);

      const token: JWT = { displayName: "" };
      const result = await jwtCallback({
        token,
        profile: mockProfile,
      });

      expect(result).toEqual({
        discordId: "489841136114991106",
        displayName: "",
      });
    });
  });

  describe("session callback", () => {
    it("maps token data to session user", () => {
      const token: JWT = {
        userId: "user123",
        discordId: "489841136114991106",
        username: "_byteslicer",
        displayName: "ByteSlicer",
        avatar: "080cb5a1bc49c5626547a14a5d525c34",
        imageUrl:
          "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png",
      };

      const session = {
        user: {},
        expires: "2024-01-01",
      };

      const result = sessionCallback({
        session,
        token,
      });

      expect(result.user).toEqual({
        id: "user123",
        discordId: "489841136114991106",
        username: "_byteslicer",
        displayName: "ByteSlicer",
        image:
          "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png",
      });
    });

    it("generates Discord CDN URL when imageUrl is missing", () => {
      const token: JWT = {
        userId: "user123",
        discordId: "489841136114991106",
        username: "_byteslicer",
        displayName: "ByteSlicer",
        avatar: "080cb5a1bc49c5626547a14a5d525c34",
      };

      const session = {
        user: {},
        expires: "2024-01-01",
      };

      const result = sessionCallback({
        session,
        token,
      });

      expect(result.user.image).toBe(
        "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png"
      );
    });

    it("uses Discord CDN URL when imageUrl or avatar is present", () => {
      const customImageUrl = "https://example.com/custom-avatar.png";
      const token: JWT = {
        userId: "user123",
        discordId: "489841136114991106",
        username: "_byteslicer",
        displayName: "ByteSlicer",
        avatar: "080cb5a1bc49c5626547a14a5d525c34",
        imageUrl: customImageUrl,
      };

      const session = {
        user: {},
        expires: "2024-01-01",
      };

      const result = sessionCallback({
        session,
        token,
      });

      expect(result.user.image).toBe(
        "https://cdn.discordapp.com/avatars/489841136114991106/080cb5a1bc49c5626547a14a5d525c34.png"
      );
    });

    it("handles missing token values gracefully", () => {
      const token: JWT = { displayName: "" };
      const session = {
        user: {},
        expires: "2024-01-01",
      };

      const result = sessionCallback({
        session,
        token,
      });

      expect(result.user).toEqual({
        id: "",
        discordId: "",
        image: "https://cdn.discordapp.com/embed/avatars/0.png",
      });
    });

    it("uses default avatar when avatar and imageUrl are missing", () => {
      const token: JWT = {
        userId: "user123",
        discordId: "489841136114991106",
        username: "_byteslicer",
        displayName: "ByteSlicer",
      };

      const session = {
        user: {},
        expires: "2024-01-01",
      };

      const result = sessionCallback({
        session,
        token,
      });

      expect(result.user.image).toBe(
        "https://cdn.discordapp.com/embed/avatars/0.png"
      );
    });
  });
});
