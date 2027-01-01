import { trace } from "@opentelemetry/api";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Discord from "next-auth/providers/discord";
import "next-auth/jwt";
import {
  COOKIE_NOTICE_COOKIE,
  COOKIE_NOTICE_MAX_AGE_SECONDS,
} from "./cookie-notice";
import { getDatabase } from "./db/drizzle";
import { users } from "./db/schema";
import { dismissCookieNotice } from "./db/user";
import { recordError } from "./telemetry";
import type { User } from "./types";

const isDev = process.env.NODE_ENV === "development";

declare module "next-auth" {
  interface Session {
    user: User & { role?: string | null };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    discordId?: string;
    username?: string;
    displayName: string;
    image?: string;
    role?: string | null;
    bannerDismissed?: boolean;
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  logger: {
    error(error) {
      // Auth.js converts callback failures into redirects instead of throwing
      // them through route instrumentation. Capture them before that happens.
      trace.getTracer("auth").startActiveSpan("auth.error", (span) => {
        recordError(span, error);
        span.end();
      });
    },
  },
  providers: [
    Discord({
      issuer: "https://discord.com",
      // Documentation:
      // > That means you only have to override part of the options that you
      // > need to be different. For example if you want different scopes,
      // > overriding authorization.params.scope is enough, instead of the whole
      // > authorization option.
      // Reality: you have to override the whole authorization option >_>
      authorization: {
        url: "https://discord.com/api/oauth2/authorize",
        params: { scope: "identify" },
      },
    }),
    // Dev-only bypass so we can sign in as an existing local user without
    // going through Discord OAuth. Registered only under `next dev`
    // (NODE_ENV=development), and authorize() re-checks the same condition
    // in case this ever gets imported somewhere with a different NODE_ENV.
    ...(isDev
      ? [
          Credentials({
            id: "dev",
            name: "Dev Login (local only)",
            credentials: {
              discordId: { label: "Discord ID", type: "text" },
            },
            authorize: async (credentials) => {
              if (!isDev) return null;
              const discordId = credentials?.discordId;
              if (!discordId || typeof discordId !== "string") return null;

              const db = getDatabase();
              const results = await db
                .select()
                .from(users)
                .where(eq(users.discordId, discordId))
                .limit(1);
              const user = results[0];
              if (!user) return null;

              return {
                id: user.id,
                discordId: user.discordId,
                name: user.displayName || user.username,
              };
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    signIn: async ({ profile }) => {
      if (profile?.username === "nimble-co") {
        return false;
      }
      if (profile?.id) {
        const db = getDatabase();
        await db
          .insert(users)
          .values({
            discordId: profile.id,
            username: (profile.username as string) || "",
            displayName: (profile.global_name as string) || "",
            avatar: (profile.avatar as string) || null,
          })
          .onConflictDoUpdate({
            target: users.discordId,
            set: {
              username: (profile.username as string) || "",
              displayName: (profile.global_name as string) || "",
              avatar: (profile.avatar as string) || null,
              imageUrl: (profile.image_url as string) || null,
            },
          });
      }
      return true;
    },
    async jwt(params) {
      const token = params.token;
      const devDiscordId =
        isDev && params.account?.provider === "dev"
          ? (params.user as { discordId?: string } | undefined)?.discordId
          : undefined;
      const discordId = params.profile?.id ?? devDiscordId;
      if (discordId) {
        token.discordId = discordId;

        try {
          const db = getDatabase();
          const results = await db
            .select()
            .from(users)
            .where(eq(users.discordId, discordId))
            .limit(1);
          const user = results[0];
          if (user) {
            token.userId = user.id;
            token.username = user.username ?? undefined;
            token.displayName = user.displayName || user.username || "";
            token.avatar = user.avatar ?? undefined;
            token.imageUrl = user.imageUrl ?? undefined;
            token.role = user.role;
            token.bannerDismissed = user.bannerDismissed ?? false;
            if (params.trigger === "signIn" || params.trigger === "signUp") {
              await carryCookieNoticeDismissal(user.id);
            }
          }
        } catch {}
      } else if (token.discordId) {
        try {
          const db = getDatabase();
          const results = await db
            .select({ role: users.role })
            .from(users)
            .where(eq(users.discordId, token.discordId as string))
            .limit(1);
          const user = results[0];
          if (user) {
            token.role = user.role;
          }
        } catch {}
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.userId || "";
      session.user.discordId = token.discordId || "";
      if (token.username) {
        session.user.username = token.username;
      }
      if (token.displayName) {
        session.user.displayName = token.displayName;
      }
      session.user.imageUrl =
        (typeof token.imageUrl === "string" && token.imageUrl) ||
        (token.avatar
          ? `https://cdn.discordapp.com/avatars/${token.discordId}/${token.avatar}.png`
          : "https://cdn.discordapp.com/embed/avatars/0.png");
      session.user.role = token.role;
      session.user.bannerDismissed = token.bannerDismissed ?? false;
      return session;
    },
  },
});

export async function carryCookieNoticeDismissal(userId: string) {
  try {
    const cookieStore = await cookies();
    const value = cookieStore.get(COOKIE_NOTICE_COOKIE)?.value;
    const now = Date.now();
    const limit = now + COOKIE_NOTICE_MAX_AGE_SECONDS * 1000;
    // The original guest cookie in the preview had no expiry in its value.
    const expiresAt = value === "1" ? limit : Number(value);
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return;

    const secure =
      (await headers()).get("x-forwarded-proto") === "https" ||
      process.env.AUTH_URL?.startsWith("https://") === true;
    await dismissCookieNotice(userId);
    // Keep the guest notice hidden until the original expiry, but don't carry
    // this dismissal to the next account that uses a shared browser.
    cookieStore.set(COOKIE_NOTICE_COOKIE, "saved", {
      expires: new Date(Math.min(expiresAt, limit)),
      path: "/",
      sameSite: "lax",
      secure,
    });
  } catch (error) {
    // Keep sign-in available and leave the guest cookie pending if saving fails.
    const span = trace.getActiveSpan();
    if (span) recordError(span, error);
  }
}

export async function isAdmin() {
  const session = await auth();
  return session?.user?.role === "admin";
}
