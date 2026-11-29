import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEntityQuery } from "@/lib/hooks/useEntityQuery";
import type { Condition } from "@/lib/types";
import { FormattedText, PrefixedFormattedText } from "./FormattedText";

// Keep entity rendering tests independent of network requests.
vi.mock("@/lib/hooks/useEntityQuery", () => ({
  useEntityQuery: vi.fn((type: string, id: string) => {
    const officialRule =
      type === "rule" &&
      ["encounter-difficulties", "falling-and-forced-movement"].includes(id);
    return {
      data: officialRule
        ? {
            id,
            name:
              id === "encounter-difficulties"
                ? "Encounter Difficulties"
                : "Falling and Forced Movement",
            type,
            href: `/rules/${id}`,
          }
        : {
            id: "00000000-0000-0000-0000-000000000001",
            name: "Test Entity",
            type: "monster",
            ...(type === "user" && {
              imageUrl: "https://cdn.example.com/avatar.png",
            }),
          },
      isLoading: id === "pending-reference",
      isError: false,
    };
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const mockConditions: Condition[] = [
  {
    id: "test-condition-1",
    name: "Poisoned",
    description: "Takes poison damage at the start of each turn",
    official: true,
  },
  {
    id: "test-condition-2",
    name: "Stunned",
    description: "Cannot take actions",
    official: false,
  },
];

describe("FormattedText", () => {
  it("keeps a paragraph intact while an inline reference is loading", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <FormattedText
        content="Before @rule:pending-reference after."
        conditions={[]}
      />
    );

    expect(container.querySelectorAll("p")).toHaveLength(1);
    expect(container.querySelector("p")).toHaveTextContent("Before after.");
  });

  it("server-renders dice and conditions and preserves their nodes through hydration", async () => {
    const content = "Deal **1d6+6** and [[Poisoned|poison]] the target.";
    const element = (
      <FormattedText content={content} conditions={mockConditions} />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.append(container);
    const dice = container.querySelector("[data-dice-notation]");
    const condition = container.querySelector("button");
    expect(dice).toHaveTextContent("1d6+6");
    expect(dice?.querySelector("svg")).not.toBeNull();
    expect(condition).toHaveTextContent("poison");
    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(container, element, { onRecoverableError });
      });
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(container.querySelector("[data-dice-notation]")).toBe(dice);
      expect(container.querySelector("button")).toBe(condition);
      fireEvent.click(condition ?? document.body);
      expect(
        await screen.findByRole("dialog", { name: "Poisoned" })
      ).toHaveTextContent(mockConditions[0].description);
    } finally {
      await act(async () => root?.unmount());
      container.remove();
    }
  });

  it("renders HTML and condition display text as text, not markup", () => {
    const { container } = render(
      <FormattedText
        content={
          '<script>alert("x")</script> [[Poisoned|<img src=x onerror=alert(1)>]]'
        }
        conditions={mockConditions}
      />
    );
    expect(container.querySelector("script, img")).toBeNull();
    expect(screen.getByRole("button")).toHaveTextContent(
      "<img src=x onerror=alert(1)>"
    );
    expect(container).toHaveTextContent('<script>alert("x")</script>');
  });

  it("should render both markdown formatting and condition tooltips", () => {
    const content =
      "This is **bold text** and you are [[Poisoned|suffering from poison]].";

    render(<FormattedText content={content} conditions={mockConditions} />);

    // Check for markdown formatting (bold text)
    const boldElement = screen.getByText("bold text");
    expect(boldElement.tagName.toLowerCase()).toBe("strong");

    // Check for condition tooltip text
    const conditionElement = screen.getByText("suffering from poison");
    expect(conditionElement).toHaveClass("underline");
    expect(conditionElement).toHaveClass("decoration-dotted");
  });

  it("should handle plain text without formatting", () => {
    const content = "Just plain text";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("Just plain text")).toBeInTheDocument();
  });

  it("should handle markdown without conditions", () => {
    const content = "This has **bold** and *italic* text";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("bold").tagName.toLowerCase()).toBe("strong");
    expect(screen.getByText("italic").tagName.toLowerCase()).toBe("em");
  });

  it("renders headings when enabled", () => {
    const content = "# Main section\n\n## Subsection\n\nRule text";

    render(<FormattedText content={content} conditions={[]} enableHeadings />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Main section"
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Subsection"
    );
  });

  it("does not render headings by default", () => {
    render(<FormattedText content="# Main section" conditions={[]} />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("# Main section")).toBeInTheDocument();
  });

  it("should handle conditions without markdown", () => {
    const content = "You are [[Poisoned]].";

    render(<FormattedText content={content} conditions={mockConditions} />);

    const conditionElement = screen.getByText("Poisoned");
    expect(conditionElement).toHaveClass("underline");
    expect(conditionElement).toHaveClass("decoration-dotted");
  });

  it("opens condition definitions on tap and dismisses on another tap or Escape", async () => {
    render(
      <StrictMode>
        <FormattedText
          content="You are [[Poisoned|suffering]] and [[Stunned]]."
          conditions={mockConditions}
        />
      </StrictMode>
    );

    const trigger = screen.getByRole("button", { name: "suffering" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(
      await screen.findByRole("dialog", { name: "Poisoned" })
    ).toHaveTextContent(mockConditions[0].description);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(trigger);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Stunned" }));
    expect(
      await screen.findByRole("dialog", { name: "Stunned" })
    ).toHaveTextContent(mockConditions[1].description);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("renders rule links inside condition definitions", async () => {
    render(
      <FormattedText
        content="On hit, [[Knockback]] 6."
        conditions={[
          {
            id: "knockback",
            name: "Knockback",
            description:
              "Forcibly move a creature X spaces (see @rule:[falling-and-forced-movement|Falling & Forced Movement]).",
            official: true,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Knockback" }));
    await screen.findByRole("dialog", { name: "Knockback" });
    expect(
      screen.getByRole("link", { name: "Falling & Forced Movement" })
    ).toHaveAttribute("href", "/rules/falling-and-forced-movement");
  });

  it("keeps conditions noninteractive in static output", () => {
    render(
      <FormattedText
        content="You are [[Poisoned]]."
        conditions={mockConditions}
        noInteractive
      />
    );

    expect(screen.getByText("Poisoned")).toHaveClass("decoration-dotted");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("removes an open condition definition when its text changes", async () => {
    const { rerender } = render(
      <FormattedText content="[[Poisoned]]" conditions={mockConditions} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Poisoned" }));
    await screen.findByRole("dialog", { name: "Poisoned" });

    rerender(<FormattedText content="Recovered" conditions={mockConditions} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("respects newlines", () => {
    const content = "One.\n\n\nTwo.";

    const { container } = render(
      <FormattedText content={content} conditions={mockConditions} />
    );

    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]).toHaveTextContent("One.");
    expect(paragraphs[1]).toHaveTextContent("Two.");
  });

  it("uses block paragraph styles by default but can render compact inline paragraphs", () => {
    const { container, rerender } = render(
      <FormattedText content="One.\n\nTwo." conditions={mockConditions} />
    );

    expect(container.firstChild).not.toHaveClass("formatted-text--inline");

    rerender(
      <FormattedText
        content="One.\n\nTwo."
        conditions={mockConditions}
        blockStyles={false}
      />
    );

    expect(container.firstChild).toHaveClass("formatted-text--inline");
  });

  it("should handle unknown conditions", () => {
    const content = "You are [[Blinded]].";

    render(<FormattedText content={content} conditions={mockConditions} />);

    const conditionElement = screen.getByText("Blinded");
    expect(conditionElement).toHaveClass("underline");
    expect(conditionElement).toHaveClass("decoration-dotted");
    expect(conditionElement).toHaveClass("cursor-help");
  });

  it("should handle conditions without display text", () => {
    const content = "You are [[Poisoned]].";

    render(<FormattedText content={content} conditions={mockConditions} />);

    const conditionElement = screen.getByText("Poisoned");
    expect(conditionElement).toHaveClass("underline");
    expect(conditionElement).toHaveClass("decoration-dotted");
  });

  it("should handle multiple conditions in one text", () => {
    const content = "You are [[Poisoned|suffering]] and [[Stunned]].";

    render(<FormattedText content={content} conditions={mockConditions} />);

    const poisonedElement = screen.getByText("suffering");
    expect(poisonedElement).toHaveClass("underline");
    expect(poisonedElement).toHaveClass("decoration-dotted");

    const stunnedElement = screen.getByText("Stunned");
    expect(stunnedElement).toHaveClass("underline");
    expect(stunnedElement).toHaveClass("decoration-dotted");
  });

  it("should handle complex markdown with conditions", () => {
    const content =
      "**Bold** text with [[Poisoned|poison]] and *italic* with [[Stunned]].";

    render(<FormattedText content={content} conditions={mockConditions} />);

    expect(screen.getByText("Bold").tagName.toLowerCase()).toBe("strong");
    expect(screen.getByText("italic").tagName.toLowerCase()).toBe("em");

    const poisonElement = screen.getByText("poison");
    expect(poisonElement).toHaveClass("underline");
    expect(poisonElement).toHaveClass("decoration-dotted");

    const stunnedElement = screen.getByText("Stunned");
    expect(stunnedElement).toHaveClass("underline");
    expect(stunnedElement).toHaveClass("decoration-dotted");
  });

  it("should handle list formatting", () => {
    const content = "Effects:\n- [[Poisoned]]\n- **Heavy damage**";

    const { container } = render(
      <FormattedText content={content} conditions={mockConditions} />
    );

    const listItems = container.querySelectorAll("li");
    expect(listItems).toHaveLength(2);

    const poisonedElement = screen.getByText("Poisoned");
    expect(poisonedElement).toHaveClass("underline");
    expect(poisonedElement).toHaveClass("decoration-dotted");

    const boldElement = screen.getByText("Heavy damage");
    expect(boldElement.tagName.toLowerCase()).toBe("strong");
  });

  it("renders nested unordered and ordered lists with visible indentation", () => {
    const content = [
      "- Parent",
      "  1. First child",
      "     - Grandchild",
      "  2. Second child",
      "- Sibling",
    ].join("\n");

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    const lists = container.querySelectorAll("ul, ol");
    expect([...lists].map((list) => list.tagName)).toEqual(["UL", "OL", "UL"]);
    expect(lists[0].querySelector(":scope > li > ol")).toBe(lists[1]);
    expect(lists[1].querySelector(":scope > li > ul")).toBe(lists[2]);
    expect(lists[0]).toHaveClass("list-disc", "pl-5");
    expect(lists[1]).toHaveClass("list-decimal", "pl-5");
    expect(lists[2]).toHaveClass("list-disc", "pl-5");
  });

  it("should handle edge cases and malformed syntax", () => {
    const content =
      "[[InvalidCondition]] incomplete [ syntax and [[Poisoned]] normal";

    const { container } = render(
      <FormattedText content={content} conditions={mockConditions} />
    );

    const poisonedElement = screen.getByText("Poisoned");
    expect(poisonedElement).toHaveClass("underline");
    expect(poisonedElement).toHaveClass("decoration-dotted");
    expect(container).toHaveTextContent("normal");
    expect(screen.getByText("InvalidCondition")).toHaveClass("cursor-help");
    expect(container).toHaveTextContent("incomplete [ syntax and");
  });

  it("renders Markdown links with formatting, leaving dice in link text plain", () => {
    render(
      <FormattedText
        content="Read [the **guide** for 2d6](https://example.com/guide?a=1&b=2) or [rules](/rules/combat)."
        conditions={[]}
      />
    );

    const external = screen.getByRole("link", { name: "the guide for 2d6" });
    expect(external).toHaveAttribute(
      "href",
      "https://example.com/guide?a=1&b=2"
    );
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
    expect(external.querySelector("strong")).toHaveTextContent("guide");
    expect(
      external.querySelector("[data-dice-notation]")
    ).not.toBeInTheDocument();

    const internal = screen.getByRole("link", { name: "rules" });
    expect(internal).toHaveAttribute("href", "/rules/combat");
    expect(internal).not.toHaveAttribute("target");
  });

  it("does not link unsafe Markdown link URLs", () => {
    const { container } = render(
      <FormattedText
        content="[click](javascript:alert(1)) [img](data:text/html,hi)"
        conditions={[]}
      />
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(container).toHaveTextContent("[click](javascript:alert(1))");
  });

  it("renders Markdown link text without a link in noninteractive output", () => {
    const { container } = render(
      <FormattedText
        content="[guide](https://example.com)"
        conditions={[]}
        noInteractive
      />
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(container).toHaveTextContent(/^guide$/);
  });

  it("does not nest entity URL mentions inside Markdown link text", () => {
    render(
      <FormattedText
        content="[https://nimble.nexus/items/sword-0000000000000000000000000a](https://example.com)"
        conditions={[]}
      />
    );

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://example.com");
    expect(screen.queryByText("Test Entity")).not.toBeInTheDocument();
  });

  it("links raw http(s) URLs with a shortened display and the full URL as a tooltip", () => {
    const url =
      "https://www.example.com/guides/combat-rules-for-large-monsters?page=2d6";
    render(
      <FormattedText content={`See ${url}, then roll 1d8.`} conditions={[]} />
    );

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", url);
    expect(link).toHaveAttribute("title", url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveTextContent(
      /^example\.com\/guides\/combat-rules-for-lar…$/
    );
    expect(link.querySelector("[data-dice-notation]")).not.toBeInTheDocument();
    expect(screen.getByText("1d8")).toBeInTheDocument();
  });

  it("shows short raw URLs without truncation", () => {
    render(<FormattedText content="http://example.com/" conditions={[]} />);
    expect(screen.getByRole("link")).toHaveTextContent(/^example\.com$/);
  });

  it("does not link emails, scheme-less domains, or raw URLs in noninteractive output", () => {
    const { container } = render(
      <FormattedText
        content="Mail me@example.com or visit www.example.com and example.org."
        conditions={[]}
      />
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(container).toHaveTextContent(
      "Mail me@example.com or visit www.example.com and example.org."
    );
    cleanup();

    const { container: staticOutput } = render(
      <FormattedText
        content="https://example.com/a"
        conditions={[]}
        noInteractive
      />
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(staticOutput).toHaveTextContent(/^example\.com\/a$/);
  });

  it("does not auto-link a raw URL inside Markdown link text", () => {
    render(
      <FormattedText
        content="[https://example.org/x](https://example.com)"
        conditions={[]}
      />
    );
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://example.com");
    expect(links[0]).toHaveTextContent("https://example.org/x");
  });

  it("should handle empty content", () => {
    const { container } = render(
      <FormattedText content="" conditions={mockConditions} />
    );

    expect(container.firstChild).toBeInTheDocument();
  });
});

describe("FormattedText - Dice Notation", () => {
  it("should parse basic dice notation", () => {
    const content = "Deal 1d6 damage.";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("1d6")).toBeInTheDocument();
  });

  it("should update dice notation when another digit is entered", async () => {
    const { container, rerender } = render(
      <FormattedText content="Roll 1d2" conditions={[]} />
    );

    expect(container).toHaveTextContent("Roll 1d2");

    rerender(<FormattedText content="Roll 1d20" conditions={[]} />);

    expect(await screen.findByText("1d20")).toBeInTheDocument();
    expect(screen.queryByText("1d2")).not.toBeInTheDocument();
  });

  it("should parse dice notation with modifiers", () => {
    const content = "Attack for 2d8+3 damage.";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("2d8+3")).toBeInTheDocument();
  });

  it.each(["1d10+5c", "1d10+2+12c"])(
    "keeps the full crit-only bonus in the clickable roll %s",
    (notation) => {
      render(
        <FormattedText
          content={`Deal **${notation}** damage.`}
          conditions={[]}
        />
      );
      expect(screen.getByText(notation)).toHaveAttribute("data-dice-notation");
      expect(screen.getByText(notation).closest("strong")).not.toBeNull();
    }
  );

  it("should parse dice notation with negative modifiers", () => {
    const content = "Lose 1d4-2 HP.";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("1d4-2")).toBeInTheDocument();
  });

  it("should parse dice with advantage/disadvantage/vicious", () => {
    const content =
      "Roll 3d6a with advantage or 2d8d with disadvantage or 4d10v vicious.";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    expect(container).toHaveTextContent("3d6 ADV");
    expect(container).toHaveTextContent("2d8 DIS");
    expect(container).toHaveTextContent("4d10 (Vicious)");
  });

  it("should parse normal dice notation", () => {
    render(<FormattedText content="Roll 1d20n+3." conditions={[]} />);

    expect(screen.getByText("1d20+3")).toBeInTheDocument();
    expect(screen.queryByText(/Normal/)).not.toBeInTheDocument();
  });

  it.each(["1d20+1d10+3", "1d20-1d4+0", "1d20a+1d8+5", "1d20+1d8a+5"])(
    "should parse compound dice notation %s as one roll",
    (notation) => {
      render(
        <FormattedText content={`Roll **${notation}**.`} conditions={[]} />
      );

      expect(screen.getByText(notation)).toHaveAttribute("data-dice-notation");
    }
  );

  it("should parse multiple dice notations in one text", () => {
    const content = "Attack 1d6 and defend with 2d8+2.";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("1d6")).toBeInTheDocument();
    expect(screen.getByText("2d8+2")).toBeInTheDocument();
  });

  it("should handle dice notation with markdown", () => {
    const content = "**Critical hit** for 4d6+6 damage!";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("Critical hit").tagName.toLowerCase()).toBe(
      "strong"
    );
    expect(screen.getByText("4d6+6")).toBeInTheDocument();
  });

  it("should handle dice notation with conditions", () => {
    const content = "Deal 2d6 damage and [[Poisoned|poison]] the target.";

    render(<FormattedText content={content} conditions={mockConditions} />);

    expect(screen.getByText("2d6")).toBeInTheDocument();
    const poisonElement = screen.getByText("poison");
    expect(poisonElement).toHaveClass("underline");
  });

  it("should handle dice notation in lists", () => {
    const content = "Attacks:\n- Smash: 4d6+6\n- Bite: 2d4+2";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    const listItems = container.querySelectorAll("li");
    expect(listItems).toHaveLength(2);
    expect(screen.getByText("4d6+6")).toBeInTheDocument();
    expect(screen.getByText("2d4+2")).toBeInTheDocument();
  });

  it("should not parse incomplete dice notation", () => {
    const { container } = render(
      <FormattedText
        content="This has d6 without a number and 1d without die size."
        conditions={[]}
      />
    );

    expect(container).toHaveTextContent(
      "This has d6 without a number and 1d without die size."
    );
    expect(
      container.querySelector('[class*="cursor-pointer"]')
    ).not.toBeInTheDocument();
  });

  it("should handle dice in parentheses and complex markdown", () => {
    const content = "Deal damage (1d6) **or** heal (2d8+3).";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("1d6")).toBeInTheDocument();
    expect(screen.getByText("2d8+3")).toBeInTheDocument();
    expect(screen.getByText("or").tagName.toLowerCase()).toBe("strong");
  });
});

describe("FormattedText - Entity Links", () => {
  it.each([
    ["monsters", "monster"],
    ["hazards", "monster"],
    ["items", "item"],
    ["companions", "companion"],
    ["families", "family"],
    ["collections", "collection"],
    ["spell-schools", "school"],
    ["classes", "class"],
    ["subclasses", "subclass"],
    ["ancestries", "ancestry"],
    ["backgrounds", "background"],
    ["custom-rules", "rule"],
    ["adventures", "adventure"],
    ["encounters", "encounter"],
    ["tables", "table"],
  ])("renders a full %s URL as a %s mention", async (path, type) => {
    render(
      <FormattedText
        content={`See https://nimble.nexus/${path}/old-name-0000000000000000000000000a.`}
        conditions={[]}
      />
    );

    const link = await screen.findByRole("link", { name: "Test Entity" });
    expect(link.querySelector("svg")).toBeInTheDocument();
    expect(useEntityQuery).toHaveBeenCalledWith(
      type,
      "0000000000000000000000000a"
    );
    expect(screen.getByText(/See/)).toHaveTextContent("See Test Entity.");
  });

  it("handles legacy UUID URLs, query strings, fragments, and punctuation", async () => {
    render(
      <FormattedText
        content="(http://www.nimble.monster/items/00000000-0000-0000-0000-00000000000b/?from=share#details), then https://nimble.nexus/classes/name-0000000000000000000000000c!"
        conditions={[]}
      />
    );

    expect(await screen.findAllByRole("link")).toHaveLength(2);
    expect(useEntityQuery).toHaveBeenCalledWith(
      "item",
      "0000000000000000000000000b"
    );
    expect(useEntityQuery).toHaveBeenCalledWith(
      "class",
      "0000000000000000000000000c"
    );
    expect(screen.getByText(/then/)).toHaveTextContent(
      "(Test Entity), then Test Entity!"
    );
  });

  it("renders official rule URLs and resolves variant anchors", async () => {
    render(
      <FormattedText
        content="https://nimble.nexus/rules/encounter-difficulties https://nimble.nexus/rules/conditions#variant-playing-dead"
        conditions={[]}
      />
    );

    expect(
      await screen.findByRole("link", { name: "Encounter Difficulties" })
    ).toHaveAttribute("href", "/rules/encounter-difficulties");
    expect(useEntityQuery).toHaveBeenCalledWith("rule", "playing-dead");
  });

  it("preserves formatting and dice while parsing dice-like URL slugs", async () => {
    render(
      <FormattedText
        content="**See https://nimble.nexus/items/2d6-sword-0000000000000000000000000a**, @class:abc123 and roll 1d8."
        conditions={[]}
      />
    );

    const links = await screen.findAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0].closest("strong")).toBeInTheDocument();
    expect(screen.getByText("1d8")).toBeInTheDocument();
    expect(screen.queryByText("2d6")).not.toBeInTheDocument();
  });

  it.each([
    ["https://nimble.nexus/u/_Dean.S", "user", "_dean.s"],
    [
      "https://www.nimble.nexus/u/_dean.s/monsters?sort=name",
      "user",
      "_dean.s",
    ],
    ["https://nimble.nexus/u/dean/", "user", "dean"],
    ["https://nimble.nexus/awards/best-monster", "award", "best-monster"],
  ])("renders %s as a %s mention", async (url, type, id) => {
    render(<FormattedText content={`By ${url}.`} conditions={[]} />);

    const link = await screen.findByRole("link", { name: "Test Entity" });
    expect(
      link.querySelector(
        type === "user"
          ? 'img[src="https://cdn.example.com/avatar.png"]'
          : "svg.lucide-award"
      )
    ).toBeInTheDocument();
    expect(useEntityQuery).toHaveBeenCalledWith(type, id);
    expect(screen.getByText(/By/)).toHaveTextContent("By Test Entity.");
  });

  it.each([
    ["Thanks @user:_dean.s.", "_dean.s", "Thanks Test Entity."],
    ["Thanks @user:[dean|the author]!", "dean", "Thanks the author!"],
  ])("renders user shorthand: %s", async (content, id, text) => {
    render(<FormattedText content={content} conditions={[]} />);

    await screen.findByRole("link");
    expect(useEntityQuery).toHaveBeenCalledWith("user", id);
    expect(screen.getByText(/Thanks/)).toHaveTextContent(text);
  });

  it("renders URL mentions without links in noninteractive output", async () => {
    render(
      <FormattedText
        content="https://nimble.nexus/items/sword-0000000000000000000000000a"
        conditions={[]}
        noInteractive
      />
    );

    expect(await screen.findByText("Test Entity")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it.each([
    ["@table:0000000000000000000000000a", "Test Entity"],
    ["@table:[0000000000000000000000000a|roll for loot]", "roll for loot"],
  ])("renders table references: %s", async (content, name) => {
    render(<FormattedText content={content} conditions={[]} />);

    const link = await screen.findByRole("link", { name });
    expect(link).toHaveAttribute(
      "href",
      "/tables/test-entity-00000000000000000000000001"
    );
    expect(link.querySelector("svg")).toHaveClass("lucide-table-2");
    expect(useEntityQuery).toHaveBeenCalledWith(
      "table",
      "0000000000000000000000000a"
    );
  });

  it.each([
    "https://example.com/items/sword-0000000000000000000000000a",
    "https://nimble.nexus.evil.com/items/sword-0000000000000000000000000a",
    "https://nimble.nexus:444/items/sword-0000000000000000000000000a",
    "https://nimble.nexus/items",
    "https://nimble.nexus/items/new",
    "https://nimble.nexus/items/sword-0000000000000000000000000a/edit",
    "https://nimble.nexus/items/not-a-valid-id",
    "https://nimble.nexus/api/items/0000000000000000000000000a",
    "https://nimble.nexus/u/dean/monsters/extra",
    "https://nimble.nexus/awards/Best_Monster",
  ])("links unsupported URLs as plain external links: %s", (content) => {
    render(<FormattedText content={content} conditions={[]} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", content);
    expect(link).toHaveAttribute("title", content);
    expect(useEntityQuery).not.toHaveBeenCalled();
  });

  it.each([
    "https://nimble.nexus@evil.com/items/sword-0000000000000000000000000a",
    "https://evil.com@nimble.nexus/items/sword-0000000000000000000000000a",
  ])("does not resolve URLs with credentials as entities: %s", (content) => {
    render(<FormattedText content={content} conditions={[]} />);
    expect(useEntityQuery).not.toHaveBeenCalled();
  });

  it.each(["/items/sword-0000000000000000000000000a"])(
    "leaves relative URLs unchanged: %s",
    (content) => {
      const { container } = render(
        <FormattedText content={content} conditions={[]} />
      );
      expect(container).toHaveTextContent(content);
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
      expect(useEntityQuery).not.toHaveBeenCalled();
    }
  );

  it.skip("should parse basic entity link syntax", () => {
    // TODO: Fix test - entity links require client-side context (useIsClient, QueryClient)
    const content = "Check out this @monster:abc123xyz creature.";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    const entityPlaceholder = container.querySelector(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholder).toBeInTheDocument();
  });

  it.skip("should parse multiple entity types", () => {
    // TODO: Fix test - entity links require client-side context
    const content =
      "Use @item:def456 with @monster:abc123 to fight @companion:ghi789.";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    const entityPlaceholders = container.querySelectorAll(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholders).toHaveLength(3);
  });

  it.skip("should handle entity links with markdown", () => {
    // TODO: Fix test - entity links require client-side context
    const content = "**Important**: See @monster:abc123xyz for details.";

    render(<FormattedText content={content} conditions={[]} />);

    expect(screen.getByText("Important").tagName.toLowerCase()).toBe("strong");
  });

  it.skip("should handle entity links with conditions", () => {
    // TODO: Fix test - entity links require client-side context
    const content = "The @monster:abc123 inflicts [[Poisoned|poison]] on hit.";

    const { container } = render(
      <FormattedText content={content} conditions={mockConditions} />
    );

    const poisonElement = screen.getByText("poison");
    expect(poisonElement).toHaveClass("underline");

    const entityPlaceholder = container.querySelector(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholder).toBeInTheDocument();
  });

  it.skip("should handle entity links with dice notation", () => {
    // TODO: Fix test - entity links require client-side context
    const content = "The @monster:abc123 deals 2d6+3 damage.";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    expect(screen.getByText("2d6+3")).toBeInTheDocument();
    const entityPlaceholder = container.querySelector(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholder).toBeInTheDocument();
  });

  it("should parse @class: entity links and display the entity name", async () => {
    const content = "See @class:abc123 for details.";

    render(<FormattedText content={content} conditions={[]} />);

    const entityText = await screen.findByText("Test Entity");
    expect(entityText.closest("a")).toHaveAttribute(
      "href",
      expect.stringContaining("/classes/")
    );
  });

  it("parses @rule: entity links", async () => {
    const content = "See @rule:00000000000000000000000001 for details.";

    render(<FormattedText content={content} conditions={[]} />);

    const entityText = await screen.findByText("Test Entity");
    expect(entityText.closest("a")).toHaveAttribute(
      "href",
      "/custom-rules/test-entity-00000000000000000000000001"
    );
  });

  it("parses official rule slugs", async () => {
    const content = "See @rule:encounter-difficulties for details.";

    render(<FormattedText content={content} conditions={[]} />);

    const entityText = await screen.findByText("Encounter Difficulties");
    expect(entityText.closest("a")).toHaveAttribute(
      "href",
      "/rules/encounter-difficulties"
    );
  });

  it("supports custom display text for @rule: entity links", async () => {
    const content =
      "See @rule:[00000000000000000000000001|this optional rule].";

    render(<FormattedText content={content} conditions={[]} />);

    const entityText = await screen.findByText("this optional rule");
    expect(entityText.closest("a")).toHaveAttribute(
      "href",
      "/custom-rules/test-entity-00000000000000000000000001"
    );
  });

  it("should not parse invalid entity types", () => {
    const content = "This @invalidtype:abc123 should not parse.";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    // Should render as plain text
    expect(container).toHaveTextContent("This @invalidtype:abc123");
    const entityPlaceholder = container.querySelector(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholder).not.toBeInTheDocument();
  });

  it("should not parse incomplete entity syntax", () => {
    const content = "Incomplete @monster or @:abc123 syntax.";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    expect(container).toHaveTextContent("Incomplete @monster or @:abc123");
    const entityPlaceholder = container.querySelector(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholder).not.toBeInTheDocument();
  });

  it.skip("should handle all entity types", () => {
    // TODO: Fix test - entity links require client-side context
    const content =
      "@monster:a1 @item:b2 @companion:c3 @family:d4 @collection:e5 @school:f6 @subclass:g7 @ancestry:h8 @background:i9";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    const entityPlaceholders = container.querySelectorAll(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholders).toHaveLength(9);
  });

  it.skip("should handle entity links in lists", () => {
    // TODO: Fix test - entity links require client-side context
    const content = "Enemies:\n- @monster:abc123\n- @monster:def456";

    const { container } = render(
      <FormattedText content={content} conditions={[]} />
    );

    const listItems = container.querySelectorAll("li");
    expect(listItems).toHaveLength(2);

    const entityPlaceholders = container.querySelectorAll(
      '[id^="entity-placeholder-"]'
    );
    expect(entityPlaceholders).toHaveLength(2);
  });
});

describe("PrefixedFormattedText", () => {
  it("should render prefix and formatted content", () => {
    const prefix = <span className="prefix-class">Prefix:</span>;
    const content = "This is **bold** text with [[Poisoned]].";

    render(
      <PrefixedFormattedText
        prefix={prefix}
        content={content}
        conditions={mockConditions}
      />
    );

    expect(screen.getByText("Prefix:")).toHaveClass("prefix-class");
    expect(screen.getByText("bold").tagName.toLowerCase()).toBe("strong");
    expect(screen.getByText("Poisoned")).toHaveClass("underline");
    expect(screen.getByText("Poisoned")).toHaveClass("decoration-dotted");
  });

  it("preserves paragraphs after an inline prefix", () => {
    const { container } = render(
      <PrefixedFormattedText
        prefix={<strong>Ability.</strong>}
        content={"First paragraph.\n\nSecond paragraph."}
        conditions={[]}
      />
    );

    const formattedText = container.querySelector(".formatted-text");
    expect(formattedText).not.toHaveClass("formatted-text--inline");
    expect(formattedText?.querySelectorAll("p")).toHaveLength(2);
  });
});
