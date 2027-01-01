import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  getLatestFundingSnapshot,
  listPublicSupporters,
} from "@/lib/services/support";
import { KoFiDialog } from "./KoFiDialog";
import TossACoinPage from "./page";

vi.mock("@/lib/auth", () => ({ auth: async () => null }));
vi.mock("@/lib/services/support", () => ({
  getSupportSettings: async () => ({ showFunding: true }),
  getLatestFundingSnapshot: vi.fn(),
  listPublicSupporters: vi.fn(async () => []),
}));

afterEach(cleanup);

it.each([
  { receivedCents: 14999, total: "$149.99", percent: 99, met: false },
  { receivedCents: 16550, total: "$165.50", percent: 110, met: true },
])("shows $total received as one total toward the goal", async (example) => {
  vi.mocked(getLatestFundingSnapshot).mockResolvedValue({
    month: "2026-12",
    goalCents: 15000,
    receivedCents: example.receivedCents,
  });

  render(await TossACoinPage());

  const funding = within(screen.getByRole("region", { name: "December 2026" }));
  expect(funding.getAllByText("December 2026")).toHaveLength(1);
  expect(funding.getByText(example.total, { exact: false })).toHaveTextContent(
    `${example.total} of $150 monthly goal`
  );
  expect(funding.getByRole("progressbar")).toHaveAttribute(
    "aria-valuetext",
    `${example.total} of $150`
  );
  expect(funding.queryByText(/commitments|one-time|supporters/i)).toBeNull();
  expect(
    funding.getByText(`${example.percent}% funded`, { exact: false })
  ).toBeInTheDocument();
  expect(Boolean(funding.queryByText("Monthly goal met. Thank you!"))).toBe(
    example.met
  );
});

it("explains that tips are voluntary before the Ko-fi prompt", async () => {
  vi.mocked(getLatestFundingSnapshot).mockResolvedValue(null);
  render(await TossACoinPage());

  const disclosure = screen.getByText(/Tips are voluntary/);
  const checkout = screen.getByRole("button", { name: "Give on Ko-fi" });
  expect(disclosure).toHaveTextContent(/don’t unlock.*aren’t tax-deductible/);
  expect(disclosure.compareDocumentPosition(checkout)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING
  );
});

it("shows the answers to contribution questions without opening them", async () => {
  vi.mocked(getLatestFundingSnapshot).mockResolvedValue(null);
  render(await TossACoinPage());

  const questions = within(screen.getByRole("region", { name: "Questions" }));
  expect(questions.getByText(/^Yes\. You can give without/)).toBeVisible();
  expect(questions.getByText(/^Extra contributions cover/)).toBeVisible();
});

it("groups supporters by public tier and gives the rest named avatar links", async () => {
  vi.mocked(getLatestFundingSnapshot).mockResolvedValue(null);
  const user = { discordId: "", imageUrl: "/avatar.png" };
  vi.mocked(listPublicSupporters).mockResolvedValueOnce([
    {
      ...user,
      id: "1",
      username: "ash",
      displayName: "Ash",
      supporterBadge: "supporter",
    },
    {
      ...user,
      id: "2",
      username: "briar",
      displayName: "Briar",
      supporterBadge: "supporter",
    },
    { ...user, id: "3", username: "fern", displayName: "Fern" },
    {
      ...user,
      id: "4",
      username: "yarrow",
      displayName: "Yarrow",
      supporterBadge: "legendary",
    },
  ]);

  render(await TossACoinPage());

  const thanks = within(
    screen.getByRole("region", { name: "Thank you, supporters!" })
  );
  expect(
    thanks.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)
  ).toEqual(["Legendary Supporters", "Other Supporters"]);
  for (const [tier, names] of [
    ["Legendary Supporters", ["yarrow"]],
    ["Other Supporters", ["ash", "briar", "fern"]],
  ] as const) {
    const group = within(thanks.getByRole("list", { name: tier }));
    expect(
      group.getAllByRole("link").map((link) => link.getAttribute("href"))
    ).toEqual(names.map((name) => `/u/${name}`));
  }
  expect(thanks.getByText("yarrow")).toBeVisible();
  expect(thanks.queryByText("ash")).not.toBeInTheDocument();
  expect(thanks.getByRole("link", { name: "ash" })).toHaveTextContent(
    ", Supporter"
  );
  expect(thanks.getByRole("link", { name: "fern" })).not.toHaveTextContent(
    "Supporter"
  );
});

it("offers both recognition options before guests can open Ko-fi", () => {
  render(<KoFiDialog />);
  expect(screen.queryByRole("link", { name: /Ko-fi/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Give on Ko-fi" }));
  const dialog = within(
    screen.getByRole("dialog", { name: "Get recognized for your tip" })
  );
  expect(
    dialog.getByText(/Discord user ID you use for Nexus in your Ko-fi message/)
  ).toBeVisible();
  expect(dialog.getByText("@_byteslicer")).toBeVisible();
  expect(dialog.getByText(/You can also give without linking/)).toBeVisible();
  const checkout = dialog.getByRole("link", { name: /^Continue to Ko-fi/ });
  expect(checkout).toHaveAttribute("href", "https://ko-fi.com/byteslicer");
  expect(checkout).toHaveAttribute("target", "_blank");
  fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("shows the signed-in supporter their Discord user ID, without rounding it", () => {
  render(<KoFiDialog discordId="123456789012345678" />);
  fireEvent.click(screen.getByRole("button", { name: "Give on Ko-fi" }));
  expect(screen.getByText("123456789012345678")).toBeVisible();
});
