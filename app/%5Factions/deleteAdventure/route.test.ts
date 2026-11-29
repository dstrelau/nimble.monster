import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  deleteAdventure: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/adventures", () => ({
  deleteAdventure: mocks.deleteAdventure,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/telemetry", () => ({
  telemetry: (handler: unknown) => handler,
}));

import { POST } from "./route";

const id = "22222222-2222-4222-8222-222222222222";
function request(body: unknown = { id }) {
  return new Request("http://localhost/_actions/deleteAdventure", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({
    user: { id: "owner", username: "creator" },
  });
});

describe("adventure deletion route", () => {
  it("deletes as the session user and revalidates lists and detail", async () => {
    mocks.deleteAdventure.mockResolvedValue(true);
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(mocks.deleteAdventure).toHaveBeenCalledWith(id, "owner");
    expect(mocks.revalidatePath.mock.calls).toEqual([
      ["/my/adventures"],
      ["/adventures"],
      ["/adventures/[id]", "page"],
      ["/u/creator/adventures"],
    ]);
  });

  it("returns 404 for missing or non-owned adventures", async () => {
    mocks.deleteAdventure.mockResolvedValue(false);
    const response = await POST(request());
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Adventure not found" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("requires authentication", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await POST(request())).status).toBe(401);
    expect(mocks.deleteAdventure).not.toHaveBeenCalled();
  });

  it.each(["{broken", { id: "invalid" }, {}])(
    "rejects malformed input",
    async (body) => {
      expect((await POST(request(body))).status).toBe(400);
      expect(mocks.deleteAdventure).not.toHaveBeenCalled();
    }
  );
});
