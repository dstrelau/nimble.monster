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
});
