import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HomePage from "./page";

const { account } = vi.hoisted(
  (): { account: { userId: string | undefined } } => ({
    account: { userId: undefined },
  })
);

vi.mock("@/lib/auth", () => ({
  auth: async () => (account.userId ? { user: { id: account.userId } } : null),
}));
vi.mock("@/components/home/FieldGuideHome", () => ({
  FieldGuideHome: ({ signedIn }: { signedIn: boolean }) => (
    <h1>{signedIn ? "Signed in field guide" : "Signed out field guide"}</h1>
  ),
}));

afterEach(cleanup);

it("shows everyone the field guide, telling it whether they are signed in", async () => {
  render(await HomePage());
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Signed out field guide"
  );
  cleanup();
  account.userId = "dev-user";
  render(await HomePage());
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Signed in field guide"
  );
});
