import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeleteAdventureButton } from "./DeleteAdventureButton";

const mocks = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks }));

const id = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.spyOn(window, "alert").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("DeleteAdventureButton", () => {
  it("posts the id, then returns to the library", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ success: true }));
    vi.stubGlobal("fetch", fetchMock);
    render(<DeleteAdventureButton id={id} name="Delian Tomb" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(window.confirm).toHaveBeenCalledWith(
      'Are you sure you want to delete "Delian Tomb"?'
    );
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/my/adventures")
    );
    expect(mocks.refresh).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/_actions/deleteAdventure");
    expect(JSON.parse(String(options.body))).toEqual({ id });
  });

  it("does nothing when cancelled", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.mocked(window.confirm).mockReturnValue(false);
    render(<DeleteAdventureButton id={id} name="Delian Tomb" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stays on the page and alerts when deletion fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ error: "Adventure not found" }, { status: 404 })
        )
    );
    render(<DeleteAdventureButton id={id} name="Delian Tomb" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith(
        "Error deleting adventure: Adventure not found"
      )
    );
    expect(mocks.push).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled()
    );
  });
});
