import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type SpellSchool, UNKNOWN_USER } from "@/lib/types";
import { Card } from "./Card";

vi.mock("@/lib/hooks/useConditions", () => ({
  useConditions: () => ({ allConditions: [] }),
}));
vi.mock("@/components/EntityReactions", () => ({
  EntityReactions: () => null,
}));

afterEach(cleanup);

const school: SpellSchool = {
  id: "",
  name: "Ice Spells",
  visibility: "public",
  creator: UNKNOWN_USER,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  spells: [
    {
      id: "legacy",
      schoolId: "",
      name: "Cryosleep",
      tier: 3,
      actions: 2,
      reaction: false,
      version: 2,
      description: "Original sleep effect.",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: "current",
      schoolId: "",
      name: "Omenrime",
      tier: 3,
      actions: 1,
      reaction: false,
      version: 3,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: "unversioned",
      schoolId: "",
      name: "Ice Lance",
      tier: 0,
      actions: 1,
      reaction: false,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
};

describe("legacy spell sections", () => {
  it("keeps selection, source details and legacy help as independent controls", async () => {
    const onSelect = vi.fn();
    const selectableSchool: SpellSchool = {
      ...school,
      source: {
        id: "source",
        name: "Nimble Heroes",
        abbreviation: "Heroes",
        license: "CC BY 4.0",
        link: "https://nimbleRPG.com",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    };
    const { container, rerender } = render(
      <Card
        spellSchool={selectableSchool}
        selectable
        mini
        onSelect={onSelect}
      />
    );
    expect(container.querySelector("button button, button a")).toBeNull();
    const selection = screen.getByRole("button", { name: "Select Ice Spells" });
    expect(selection).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Heroes" }));
    expect(
      await screen.findByRole("dialog", { name: "Nimble Heroes" })
    ).toHaveTextContent("CC BY 4.0");
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(selection);
    expect(onSelect).toHaveBeenCalledOnce();
    rerender(
      <Card
        spellSchool={selectableSchool}
        selectable
        selected
        mini
        onSelect={onSelect}
      />
    );
    expect(selection).toHaveAttribute("aria-pressed", "true");
  });

  it.each([false, true])(
    "explains legacy spells on icon focus (mini: %s)",
    async (mini) => {
      render(<Card spellSchool={school} link={false} mini={mini} />);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
      fireEvent.focus(
        screen.getByRole("button", { name: "About legacy spells" })
      );
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "These spells are part of an older version of Nimble."
      );
      fireEvent.keyDown(document.activeElement || document.body, {
        key: "Escape",
      });
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    }
  );

  it.each([false, true])(
    "shows legacy spells without per-spell badges (mini: %s)",
    (mini) => {
      render(<Card spellSchool={school} link={false} mini={mini} />);
      expect(screen.queryByText("Legacy")).not.toBeInTheDocument();
      expect(screen.getByText("Legacy Spells")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Cryosleep" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Omenrime" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Ice Lance" })
      ).toBeInTheDocument();
      if (!mini)
        expect(screen.getByText("Original sleep effect.")).toBeInTheDocument();
    }
  );

  it("also shows legacy utility spells without badges", () => {
    render(
      <Card
        spellSchool={{
          ...school,
          spells: school.spells.map((s) => ({ ...s, utility: true })),
        }}
        link={false}
      />
    );
    expect(screen.getByText("Utility")).toBeInTheDocument();
    expect(screen.getByText("Legacy Spells")).toBeInTheDocument();
    expect(screen.queryByText("Legacy")).not.toBeInTheDocument();
  });

  it.each([false, true])(
    "groups all legacy spells after current utility spells (mini: %s)",
    (mini) => {
      render(
        <Card
          spellSchool={{
            ...school,
            spells: [
              school.spells[0],
              school.spells[1],
              { ...school.spells[2], name: "Ice Disk", utility: true },
              {
                ...school.spells[0],
                id: "legacy-utility",
                name: "Old Utility",
                utility: true,
              },
            ],
          }}
          link={false}
          mini={mini}
        />
      );
      expect(
        screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)
      ).toEqual(["Omenrime", "Ice Disk", "Cryosleep", "Old Utility"]);
      expect(
        screen
          .getByText("Legacy Spells")
          .compareDocumentPosition(
            screen.getByRole("heading", { name: "Cryosleep" })
          ) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(
        screen
          .getByRole("heading", { name: "Ice Disk" })
          .compareDocumentPosition(screen.getByText("Legacy Spells")) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(screen.queryByText("Legacy")).not.toBeInTheDocument();
    }
  );

  it("omits the legacy section when there are no legacy spells", () => {
    render(
      <Card
        spellSchool={{
          ...school,
          spells: school.spells.filter((s) => s.version !== 2),
        }}
        link={false}
      />
    );
    expect(screen.queryByText("Legacy Spells")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "About legacy spells" })
    ).not.toBeInTheDocument();
  });
});

describe("card layout", () => {
  const withoutLegacy = {
    ...school,
    spells: school.spells.filter((s) => s.version !== 2),
  };

  it("never shows a stat bar", () => {
    const { rerender } = render(
      <Card spellSchool={withoutLegacy} link={false} mini />
    );
    expect(screen.queryByText("1 cantrip")).not.toBeInTheDocument();
    expect(screen.queryByText("Tiers 1–3")).not.toBeInTheDocument();
    rerender(<Card spellSchool={withoutLegacy} link={false} />);
    expect(screen.queryByText("1 cantrip")).not.toBeInTheDocument();
  });

  it.each([false, true])(
    "omits Single Target but keeps other target types (mini: %s)",
    (mini) => {
      const spell = withoutLegacy.spells[0];
      render(
        <Card
          spellSchool={{
            ...withoutLegacy,
            spells: [
              {
                ...spell,
                id: "a",
                name: "Bolt",
                target: { type: "single", kind: "range", distance: 6 },
              },
              {
                ...spell,
                id: "b",
                name: "Chain",
                target: { type: "single+", kind: "range", distance: 6 },
              },
              {
                ...spell,
                id: "c",
                name: "Burst",
                target: { type: "aoe", kind: "reach", distance: 2 },
              },
            ],
          }}
          link={false}
          mini={mini}
        />
      );
      expect(screen.queryByText(/Single Target(?!\+)/)).toBeNull();
      expect(screen.getByText(/Single Target\+/)).toBeInTheDocument();
      expect(screen.getByText(/AoE/)).toBeInTheDocument();
    }
  );

  it("marks each mini spell with its tier number, C for cantrips", () => {
    render(<Card spellSchool={withoutLegacy} link={false} mini />);
    expect(screen.getByText("C")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("Tier 3")).not.toBeInTheDocument();
  });

  it("groups full-card spells under tier headings, not mini cards", () => {
    const { rerender } = render(
      <Card spellSchool={withoutLegacy} link={false} />
    );
    expect(screen.getByText("Cantrips")).toBeInTheDocument();
    expect(screen.getByText("Tier 3")).toBeInTheDocument();
    rerender(<Card spellSchool={withoutLegacy} link={false} mini />);
    expect(screen.queryByText("Cantrips")).not.toBeInTheDocument();
  });

  it("tints the card from the school's color, defaulting to charcoal", () => {
    const { container, rerender } = render(
      <Card
        spellSchool={{ ...withoutLegacy, imageColor: "blue-600" }}
        link={false}
      />
    );
    const card = () => container.querySelector("[data-slot=card]");
    expect(card()).toHaveClass("[--backdrop-c1:var(--color-blue-600)]");
    for (const imageColor of [undefined, "not-a-color"]) {
      rerender(
        <Card spellSchool={{ ...withoutLegacy, imageColor }} link={false} />
      );
      expect(card()).toHaveClass("[--backdrop-c1:var(--color-stone-800)]");
    }
    expect(container.querySelector("svg.fill-white")).not.toBeInTheDocument();
  });
});

describe("action pips", () => {
  const pips = (mini: boolean, actions: number) => {
    const spell = school.spells[1];
    const { container } = render(
      <Card
        spellSchool={{ ...school, spells: [{ ...spell, actions }] }}
        link={false}
        mini={mini}
      />
    );
    const count = container.querySelectorAll("span.rotate-45").length;
    const text = container.textContent;
    cleanup();
    return { count, text };
  };

  it("collapses to {N} and one diamond on the mini card above 5 actions", () => {
    expect(pips(true, 5).count).toBe(5);
    const six = pips(true, 6);
    expect(six.count).toBe(1);
    expect(six.text).toContain("6");
  });

  it("keeps one pip per action and the label on the full card", () => {
    const six = pips(false, 6);
    expect(six.count).toBe(6);
    expect(six.text).toContain("6 Actions");
  });
});
