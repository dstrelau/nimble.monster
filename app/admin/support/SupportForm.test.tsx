import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SupportForm } from "./SupportForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("saves historical recognition for the selected username only after confirmation", async () => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock
    .mockResolvedValueOnce(
      Response.json([
        { id: "other", displayName: "Rune Maker", username: "rune-keeper" },
        { id: "target", displayName: "Rune Maker", username: "rune-smith" },
        { id: "unnamed", displayName: "Rune Maker", username: "" },
      ])
    )
    .mockResolvedValueOnce(Response.json({ success: true }));

  render(
    <SupportForm action="grant" label="Save historical recognition">
      <select aria-label="Designation" name="level" defaultValue="supporter">
        <option value="supporter">Supporter</option>
        <option value="none">Remove historical recognition</option>
      </select>
    </SupportForm>
  );
  const save = screen.getByRole("button", {
    name: "Save historical recognition",
  });
  expect(save).toBeDisabled();

  fireEvent.click(screen.getByRole("combobox", { name: "Nexus username" }));
  fireEvent.change(screen.getByPlaceholderText("Search users..."), {
    target: { value: " @rune " },
  });
  const option = await screen.findByRole("option", { name: /@rune-smith/ });
  expect(screen.getAllByRole("option", { name: /Rune Maker/ })).toHaveLength(2);
  expect(fetchMock.mock.calls[0][0]).toBe(
    "/_actions/searchCreators?query=rune"
  );
  fireEvent.click(option);

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(save).toBeEnabled();
  expect(
    screen.getByRole("combobox", { name: "Nexus username: @rune-smith" })
  ).toHaveTextContent("@rune-smith");

  fireEvent.change(screen.getByRole("combobox", { name: "Designation" }), {
    target: { value: "none" },
  });
  fireEvent.click(save);
  expect(await screen.findByText("Saved.")).toBeVisible();
  expect(fetchMock.mock.calls[1][0]).toBe("/_actions/manageSupport");
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
    action: "grant",
    username: "rune-smith",
    level: null,
  });
});
