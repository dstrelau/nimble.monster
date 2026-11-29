import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ItemStatBand } from "./ItemStatBand";

afterEach(cleanup);

describe("ItemStatBand", () => {
  it("renders damage as a clickable roll without a die icon", () => {
    const { container } = render(<ItemStatBand stats={{ damage: "1d8+2" }} />);
    const roll = screen.getByText("1d8+2");
    expect(roll).toHaveAttribute("aria-haspopup", "dialog");
    // Only the stat's Sword icon remains.
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("tints the band to the item's rarity", () => {
    const { container } = render(
      <ItemStatBand stats={{ slots: 1 }} rarity="very_rare" />
    );
    expect(container.firstElementChild).toHaveClass("bg-violet-600/[0.07]");
    expect(container.querySelector("svg")).toHaveClass("stroke-violet-600/60");
  });

  it("keeps the default band without a rarity", () => {
    const { container } = render(<ItemStatBand stats={{ slots: 1 }} />);
    expect(container.firstElementChild).toHaveClass("bg-muted");
    expect(container.querySelector("svg")).toHaveClass("stroke-stat-icon");
  });
});
