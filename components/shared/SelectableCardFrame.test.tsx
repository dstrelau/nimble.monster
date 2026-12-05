import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SelectableCardFrame } from "./SelectableCardFrame";

afterEach(cleanup);

it("selects through the overlay button and reflects the selected state", () => {
  const onSelect = vi.fn();
  const { rerender } = render(
    <SelectableCardFrame
      label="Select Goblin"
      selected={false}
      onSelect={onSelect}
    >
      <p>Goblin</p>
    </SelectableCardFrame>
  );

  const button = screen.getByRole("button", { name: "Select Goblin" });
  expect(button).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByText("Goblin")).toBeInTheDocument();

  fireEvent.click(button);
  expect(onSelect).toHaveBeenCalledTimes(1);

  rerender(
    <SelectableCardFrame label="Select Goblin" selected onSelect={onSelect}>
      <p>Goblin</p>
    </SelectableCardFrame>
  );
  expect(button).toHaveAttribute("aria-pressed", "true");
});

it("lets callers override the default width and set an id", () => {
  render(
    <SelectableCardFrame
      label="Select Sword"
      selected={false}
      id="item-1"
      className="w-auto"
    >
      <p>Sword</p>
    </SelectableCardFrame>
  );

  const frame = document.getElementById("item-1");
  expect(frame).toHaveClass("w-auto");
  expect(frame).not.toHaveClass("w-full");
});
