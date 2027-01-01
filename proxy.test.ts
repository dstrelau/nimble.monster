import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("ALLOWED_ORIGINS", "tail26991.ts.net");

vi.mock("@/lib/auth", () => ({
  auth: (callback: (req: NextRequest) => Response | undefined) => {
    return (request: NextRequest) =>
      callback(Object.assign(request, { auth: null }));
  },
}));

const { default: proxy } = (await import("./proxy")) as unknown as {
  default: (req: NextRequest) => Promise<Response | undefined>;
};

afterEach(() => {
  vi.unstubAllEnvs();
});

function makeRequest(
  method: string,
  url: string,
  headers?: Record<string, string>
) {
  return new NextRequest(new URL(url, "http://nimble.nexus"), {
    method,
    headers,
  });
}

describe("proxy", () => {
  it("rejects POST to page route without Next-Action header", async () => {
    const req = makeRequest("POST", "/monsters/abc-123");
    const res = await proxy(req);
    expect(res?.status).toBe(400);
  });

  it("allows POST to page route with Next-Action header and valid origin", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
      origin: "https://nimble.nexus",
    });
    const res = await proxy(req);
    expect(res?.status).not.toBe(400);
  });

  it("allows POST from the request host on a development portal", async () => {
    const req = makeRequest("POST", "https://portal.example.com/monsters", {
      host: "portal.example.com",
      "next-action": "abc123",
      origin: "https://portal.example.com",
    });
    const res = await proxy(req);
    expect(res?.status).not.toBe(400);
  });

  it("rejects POST with Next-Action but spoofed origin", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
      origin: "https://evil.com",
    });
    const res = await proxy(req);
    expect(res?.status).toBe(400);
  });

  it("rejects POST with Next-Action but old domain origin", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
      origin: "https://nimble.monster",
    });
    const res = await proxy(req);
    expect(res?.status).toBe(400);
  });

  it("rejects POST with Next-Action but missing origin", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
    });
    const res = await proxy(req);
    expect(res?.status).toBe(400);
  });

  it("allows a same-origin browser POST when Origin is omitted", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
      referer: "http://nimble.nexus/monsters/abc-123",
      "sec-fetch-site": "same-origin",
    });
    const res = await proxy(req);
    expect(res?.status).not.toBe(400);
  });

  it("rejects an origin-less cross-site browser POST", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
      referer: "https://evil.com/attack",
      "sec-fetch-site": "cross-site",
    });
    const res = await proxy(req);
    expect(res?.status).toBe(400);
  });

  it("allows POST to /api/ routes", async () => {
    const req = makeRequest("POST", "/api/monsters");
    const res = await proxy(req);
    expect(res?.status).not.toBe(400);
  });

  it("allows POST to /_actions/ routes", async () => {
    const req = makeRequest("POST", "/_actions/createAdventure");
    const res = await proxy(req);
    expect(res?.status).not.toBe(400);
  });

  it("allows POST with Next-Action and ALLOWED_ORIGINS origin", async () => {
    const req = makeRequest("POST", "/monsters/abc-123", {
      "next-action": "abc123",
      origin: "http://devbox.tail26991.ts.net:3000",
    });
    const res = await proxy(req);
    expect(res?.status).not.toBe(400);
  });

  it("allows GET requests", async () => {
    const req = makeRequest("GET", "/monsters/abc-123");
    const res = await proxy(req);
    expect(res?.status).toBe(200);
  });

  it("does not allow the Amp widget in the browser policy", async () => {
    const res = await proxy(makeRequest("GET", "/"));
    const policy = res?.headers.get("content-security-policy-report-only");
    expect(policy).toContain("connect-src 'self'; frame-src 'none'");
    expect(policy).not.toContain("ampcode.com");
  });

  it.each(["AhrefsBot/7.0", "Amazonbot/0.1", "bingbot/2.0"])(
    "blocks %s from dynamic entity images",
    async (userAgent) => {
      const req = makeRequest("GET", "/monsters/abc-123/image", {
        "user-agent": userAgent,
      });
      const res = await proxy(req);
      expect(res?.status).toBe(403);
    }
  );

  it("allows other user agents to fetch dynamic entity images", async () => {
    const req = makeRequest("GET", "/monsters/abc-123/image", {
      "user-agent": "Googlebot/2.1",
    });
    const res = await proxy(req);
    expect(res?.status).toBe(200);
  });

  it("automatically logs portal users in with the configured dev user", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NIMBLE_DEV_AUTO_LOGIN_USERNAME", "admin");
    vi.stubEnv("AUTH_URL", "https://portal.example.com");

    const req = makeRequest("GET", "/");
    const res = await proxy(req);

    expect(res?.status).toBe(307);
    expect(res?.headers.get("location")).toBe(
      "https://portal.example.com/api/auth/dev-login?dev-login=&username=admin"
    );
  });

  it("does not redirect auth API requests when dev auto-login is enabled", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NIMBLE_DEV_AUTO_LOGIN_USERNAME", "admin");

    const req = makeRequest("GET", "/api/auth/session");
    const res = await proxy(req);

    expect(res?.status).toBe(200);
  });

  it("does not auto-login private GET API requests", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NIMBLE_DEV_AUTO_LOGIN_USERNAME", "admin");
    const res = await proxy(makeRequest("GET", "/_actions/myAncestries"));
    expect(res?.status).toBe(200);
    expect(res?.headers.has("location")).toBe(false);
  });

  it("does not redirect the dev login page when dev auto-login is enabled", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NIMBLE_DEV_AUTO_LOGIN_USERNAME", "admin");

    const req = makeRequest("GET", "/dev-login");
    const res = await proxy(req);

    expect(res?.status).toBe(200);
  });

  it("redirects nimble.monster to nimble.nexus", async () => {
    const req = makeRequest("GET", "/monsters", {
      host: "nimble.monster",
    });
    const res = await proxy(req);
    expect(res?.status).toBe(308);
    expect(res?.headers.get("location")).toContain("nimble.nexus");
  });

  it("does not redirect nimble.monster nimbrew.json routes", async () => {
    const req = makeRequest("GET", "/monsters/abc-123/nimbrew.json", {
      host: "nimble.monster",
    });
    const res = await proxy(req);
    expect(res?.status).not.toBe(308);
  });

  it("sends a fresh CSP nonce to the page and the browser", async () => {
    const policyNonces = await Promise.all(
      [1, 2].map(async () => {
        const res = await proxy(makeRequest("GET", "/monsters"));
        const policy =
          res?.headers.get("content-security-policy-report-only") ?? "";
        const requestNonce = res?.headers.get("x-middleware-request-x-nonce");
        const requestPolicy = res?.headers.get(
          "x-middleware-request-content-security-policy-report-only"
        );
        expect(requestNonce).toBeTruthy();
        expect(policy).toContain(`'nonce-${requestNonce}'`);
        expect(requestPolicy).toBe(policy);
        return requestNonce;
      })
    );
    expect(policyNonces[0]).not.toBe(policyNonces[1]);
  });
});
