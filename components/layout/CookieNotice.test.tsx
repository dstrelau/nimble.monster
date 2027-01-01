import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { COOKIE_NOTICE_COOKIE } from "@/lib/cookie-notice";
import { CookieNotice } from "./CookieNotice";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom does not implement the Cookie Store API.
  document.cookie = `${COOKIE_NOTICE_COOKIE}=; Path=/; Max-Age=0`;
});

it("links to the privacy details and remembers dismissal across routes", () => {
  history.replaceState(null, "", "/monsters/example");
  render(<CookieNotice signedIn={false} />);
  expect(screen.getByRole("link", { name: "Privacy details" })).toHaveAttribute(
    "href",
    "/terms#privacy"
  );

  const before = Date.now();
  fireEvent.click(screen.getByRole("button", { name: "Got it" }));
  const after = Date.now();

  expect(
    screen.queryByRole("complementary", { name: "Cookie notice" })
  ).toBeNull();
  history.replaceState(null, "", "/");
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${COOKIE_NOTICE_COOKIE}=`));
  const expiry = Number(cookie?.split("=")[1]);
  expect(expiry).toBeGreaterThanOrEqual(before + 31_536_000_000);
  expect(expiry).toBeLessThanOrEqual(after + 31_536_000_000);
});

it("saves dismissal to the signed-in account and lets the user retry after a failure", async () => {
  const fetch = vi
    .fn()
    .mockImplementationOnce(() =>
      Response.json({ error: "Unavailable" }, { status: 503 })
    )
    .mockImplementationOnce(() => Response.json({ success: true }));
  vi.stubGlobal("fetch", fetch);
  render(<CookieNotice signedIn />);

  fireEvent.click(screen.getByRole("button", { name: "Got it" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
  fireEvent.click(screen.getByRole("button", { name: "Got it" }));

  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Got it" })).toBeNull()
  );
  expect(fetch).toHaveBeenLastCalledWith("/_actions/dismissBanner", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: '{"notice":"cookies"}',
  });
  expect(document.cookie).not.toContain(`${COOKIE_NOTICE_COOKIE}=`);
});
