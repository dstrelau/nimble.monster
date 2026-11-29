"use client";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import markdownIt, { type MarkdownIt, type Token } from "markdown-it";
import Link from "next/link";
import { createElement, Fragment, type ReactNode, useMemo } from "react";
import {
  DICE_NOTATION_PATTERN,
  DiceNotation,
} from "@/components/dice/DiceNotation";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { ReferencePopover } from "@/components/shared/ReferencePopover";
import { Button } from "@/components/ui/button";
import { useEntityQuery } from "@/lib/hooks/useEntityQuery";
import { getQueryClient } from "@/lib/queryClient";
import type { Condition, Condition as ConditionT } from "@/lib/types";
import {
  ENTITY_TYPE_ICONS,
  ENTITY_TYPE_PATHS,
  ENTITY_TYPES,
  type EntityType,
  isEntityType,
} from "@/lib/types/entity-links";
import { cn } from "@/lib/utils";
import { deslugify, slugify, uuidToIdentifier } from "@/lib/utils/slug";

interface FormattedTextProps {
  content: string;
  conditions: ConditionT[];
  className?: string;
  enableHeadings?: boolean;
  blockStyles?: boolean;
  noInteractive?: boolean;
}

function ConditionSpan({
  displayText,
  condition,
  noInteractive,
}: {
  displayText: string;
  condition: ConditionT | undefined;
  noInteractive: boolean;
}) {
  if (!condition || noInteractive) {
    return (
      <span className="underline decoration-dotted cursor-help">
        {displayText}
      </span>
    );
  }

  return (
    <ReferencePopover
      label={condition.name}
      className="max-w-3xs"
      trigger={
        <Button
          type="button"
          variant="link"
          className="inline h-auto p-0 whitespace-normal text-inherit [font:inherit] underline decoration-dotted underline-offset-auto"
        >
          {displayText}
        </Button>
      }
    >
      <strong>{condition.name}:</strong>
      <FormattedText content={condition.description} conditions={[]} />
    </ReferencePopover>
  );
}

function EntityLinkInner({
  type,
  id,
  displayName,
  noInteractive,
}: {
  type: EntityType;
  id: string;
  displayName?: string;
  noInteractive: boolean;
}) {
  const { data, isLoading, isError } = useEntityQuery(type, id);

  const Icon = ENTITY_TYPE_ICONS[type];
  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1">
        <Icon className="stroke-flame size-4" />
        <span
          data-slot="skeleton"
          className="animate-pulse rounded-md bg-muted h-4 w-18"
        />
      </span>
    );
  }

  if (isError || !data) {
    return <span className="text-muted-foreground">{id}</span>;
  }

  const path = ENTITY_TYPE_PATHS[type];
  const href =
    data.href ?? `/${path}/${slugify({ name: data.name, id: data.id })}`;
  const content = (
    <>
      {type === "user" ? (
        // The name beside the avatar already labels the link.
        <span aria-hidden="true" className="inline-flex self-center">
          <UserAvatar
            user={{
              id: data.id,
              discordId: "",
              username: data.id,
              displayName: data.name,
              imageUrl: data.imageUrl,
            }}
            size={14}
          />
        </span>
      ) : (
        <Icon className="stroke-flame size-3.5" />
      )}
      <span>{displayName ?? data.name}</span>
    </>
  );

  if (noInteractive) {
    return (
      <span className="inline-flex items-baseline gap-0.5">{content}</span>
    );
  }

  return (
    <Link
      href={href}
      className="inline-flex items-baseline gap-0.5 hover:underline"
    >
      {content}
    </Link>
  );
}

function EntityLink({
  type,
  id,
  displayName,
  queryClient,
  noInteractive,
}: {
  type: EntityType;
  id: string;
  displayName?: string;
  queryClient: QueryClient;
  noInteractive: boolean;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <EntityLinkInner
        type={type}
        id={id}
        displayName={displayName}
        noInteractive={noInteractive}
      />
    </QueryClientProvider>
  );
}

// Custom markdown-it plugin for condition parsing
function conditionPlugin(md: MarkdownIt) {
  md.inline.ruler.before("emphasis", "condition", (state, silent) => {
    const start = state.pos;
    const max = state.posMax;

    // Check for [[ at current position
    if (start + 2 >= max || state.src.slice(start, start + 2) !== "[[") {
      return false;
    }

    // Find the closing ]]
    let pos = start + 2;
    let foundEnd = false;

    while (pos < max - 1) {
      if (state.src.slice(pos, pos + 2) === "]]") {
        foundEnd = true;
        break;
      }
      pos++;
    }

    if (!foundEnd) {
      return false;
    }

    // Extract condition content
    const conditionContent = state.src.slice(start + 2, pos);
    const pipeIndex = conditionContent.indexOf("|");

    const conditionName =
      pipeIndex >= 0 ? conditionContent.slice(0, pipeIndex) : conditionContent;
    const displayText =
      pipeIndex >= 0 ? conditionContent.slice(pipeIndex + 1) : conditionName;

    if (!silent) {
      const token = state.push("condition", "", 0);
      token.meta = {
        conditionName,
        displayText,
      };
    }

    state.pos = pos + 2;
    return true;
  });
}

// Custom markdown-it plugin for dice notation parsing
function diceNotationPlugin(md: MarkdownIt) {
  function splitTextToken(
    text: string,
    // biome-ignore lint/suspicious/noExplicitAny: markdown-it Token constructor type is not exported
    Token: any
  ) {
    const diceRegex = new RegExp(`(${DICE_NOTATION_PATTERN.source})`, "gi");
    const result = [];
    let lastIndex = 0;

    let match = diceRegex.exec(text);
    while (match !== null) {
      // Add text before match
      if (match.index > lastIndex) {
        const textToken = new Token("text", "", 0);
        textToken.content = text.slice(lastIndex, match.index);
        result.push(textToken);
      }

      // Add dice token
      const diceToken = new Token("dice", "", 0);
      diceToken.meta = { diceText: match[1] };
      result.push(diceToken);

      lastIndex = match.index + match[1].length;
      match = diceRegex.exec(text);
    }

    // Add remaining text
    if (lastIndex < text.length) {
      const textToken = new Token("text", "", 0);
      textToken.content = text.slice(lastIndex);
      result.push(textToken);
    }

    return result;
  }

  md.core.ruler.after("inline", "dice", (state) => {
    for (let i = 0; i < state.tokens.length; i++) {
      if (state.tokens[i].type !== "inline") continue;

      const blockToken = state.tokens[i];
      if (!blockToken.children) continue;

      const newChildren = [];
      // Dice inside a Markdown link stay text so a click only follows the link.
      let linkDepth = 0;

      for (let j = 0; j < blockToken.children.length; j++) {
        const token = blockToken.children[j];
        if (token.type === "link_open") linkDepth++;
        if (token.type === "link_close") linkDepth--;
        if (token.type === "text" && linkDepth === 0) {
          const split = splitTextToken(token.content, state.Token);
          newChildren.push(...split);
        } else {
          newChildren.push(token);
        }
      }

      blockToken.children = newChildren;
    }
  });
}

// Custom markdown-it plugin for entity link parsing
function entityLinkPlugin(md: MarkdownIt) {
  // Parse raw URLs before dice notation so dice-like text in a URL stays intact.
  md.core.ruler.before("dice", "entity_url", (state) => {
    for (const block of state.tokens) {
      if (block.type !== "inline" || !block.children) continue;
      // Leave URLs inside a Markdown link's text alone; links cannot nest.
      let linkDepth = 0;
      block.children = block.children.flatMap((token) => {
        if (token.type === "link_open") linkDepth++;
        if (token.type === "link_close") linkDepth--;
        if (token.type !== "text" || linkDepth > 0) return [token];
        const matches = md.linkify.match(token.content) ?? [];
        const children = [];
        let lastIndex = 0;

        for (const match of matches) {
          // Only explicit http(s) URLs; skip emails and scheme-less domains.
          if (!/^https?:\/\//i.test(match.raw)) continue;
          const reference = parseEntityUrl(match.raw);
          const href = md.normalizeLink(match.url);
          if (!reference && !md.validateLink(href)) continue;

          if (match.index > lastIndex) {
            const text = new state.Token("text", "", 0);
            text.content = token.content.slice(lastIndex, match.index);
            children.push(text);
          }
          if (reference) {
            const entity = new state.Token("entity_link", "", 0);
            entity.meta = reference;
            children.push(entity);
          } else {
            const open = new state.Token("link_open", "a", 1);
            open.attrs = [
              ["href", href],
              ["title", match.raw],
            ];
            const text = new state.Token("text", "", 0);
            text.content = shortenUrl(match.url);
            children.push(open, text, new state.Token("link_close", "a", -1));
          }
          lastIndex = match.lastIndex;
        }

        if (lastIndex === 0) return [token];
        if (lastIndex < token.content.length) {
          const text = new state.Token("text", "", 0);
          text.content = token.content.slice(lastIndex);
          children.push(text);
        }
        return children;
      });
    }
  });

  md.inline.ruler.before("emphasis", "entity_link", (state, silent) => {
    const start = state.pos;
    const max = state.posMax;

    // Check for @ at current position
    if (start + 1 >= max || state.src[start] !== "@") {
      return false;
    }

    // Find the colon separator
    let colonPos = -1;
    let endPos = start + 1;

    while (endPos < max) {
      const char = state.src[endPos];
      if (char === ":") {
        colonPos = endPos;
        break;
      }
      if (!char.match(/[a-z-]/)) {
        return false;
      }
      endPos++;
    }

    if (colonPos === -1) {
      return false;
    }

    const entityType = state.src.slice(start + 1, colonPos);

    // Validate entity type
    if (!isEntityType(entityType)) {
      return false;
    }

    // Parse ID and optional display name.
    // Formats: @type:ID  or  @type:[ID|Display Text]
    let entityId: string;
    let displayName: string | undefined;
    let finalPos: number;

    if (state.src[colonPos + 1] === "[") {
      // Bracketed form: [ID|Display Text] or [ID]
      const closeBracket = state.src.indexOf("]", colonPos + 2);
      if (closeBracket === -1) return false;
      const inner = state.src.slice(colonPos + 2, closeBracket);
      const pipeIdx = inner.indexOf("|");
      if (pipeIdx === -1) {
        entityId = inner;
      } else {
        entityId = inner.slice(0, pipeIdx);
        displayName = inner.slice(pipeIdx + 1);
      }
      finalPos = closeBracket + 1;
    } else {
      // Plain form: entity ID, official rule or award slug, or username
      let idEnd = colonPos + 1;
      const idCharacter =
        entityType === "user"
          ? /[a-z0-9_.-]/
          : entityType === "rule" || entityType === "award"
            ? /[a-z0-9-]/
            : /[a-z0-9]/;
      while (idEnd < max && state.src[idEnd].match(idCharacter)) {
        idEnd++;
      }
      // Sentence punctuation after a slug or username is not part of it.
      while (idEnd > colonPos + 1 && /[.-]/.test(state.src[idEnd - 1])) {
        idEnd--;
      }
      if (idEnd === colonPos + 1) return false;
      entityId = state.src.slice(colonPos + 1, idEnd);
      finalPos = idEnd;
    }

    if (!silent) {
      const token = state.push("entity_link", "", 0);
      token.meta = {
        entityType,
        entityId,
        displayName,
      };
    }

    state.pos = finalPos;
    return true;
  });
}

// Show a raw URL as its host and path, trimmed to a readable length.
function shortenUrl(value: string) {
  const url = new URL(value);
  const path = url.pathname === "/" ? "" : url.pathname;
  const display = `${url.host.replace(/^www\./, "")}${path}${url.search}${url.hash}`;
  return display.length > 40 ? `${display.slice(0, 39)}…` : display;
}

function parseEntityUrl(value: string) {
  try {
    const url = new URL(value);
    if (
      ![
        "nimble.nexus",
        "www.nimble.nexus",
        "nimble.monster",
        "www.nimble.monster",
      ].includes(url.hostname) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }
    // Profile tabs such as /u/name/monsters still refer to the user.
    const profile = url.pathname.match(
      /^\/u\/([a-z0-9_.-]+)(?:\/[a-z-]+)?\/?$/i
    );
    if (profile) {
      return { entityType: "user", entityId: profile[1].toLowerCase() };
    }
    const parts = url.pathname.match(/^\/([^/]+)\/([^/]+)\/?$/);
    if (!parts) return null;
    const [, path, slug] = parts;
    if (path === "awards") {
      return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
        ? { entityType: "award", entityId: slug }
        : null;
    }
    if (path === "rules") {
      const entityId = url.hash.startsWith("#variant-")
        ? url.hash.slice("#variant-".length)
        : slug;
      return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entityId)
        ? { entityType: "rule", entityId }
        : null;
    }
    const entityType =
      path === "hazards"
        ? "monster"
        : ENTITY_TYPES.find((type) => ENTITY_TYPE_PATHS[type] === path);
    if (!entityType) return null;
    const uuid = deslugify(slug);
    return uuid ? { entityType, entityId: uuidToIdentifier(uuid) } : null;
  } catch {
    return null;
  }
}

function createMarkdown(enableHeadings = false) {
  const markdown = new markdownIt("zero").enable([
    "paragraph",
    "emphasis",
    "newline",
    "list",
    "link",
    ...(enableHeadings ? ["heading"] : []),
  ]);
  conditionPlugin(markdown);
  diceNotationPlugin(markdown);
  entityLinkPlugin(markdown);
  markdown.enable(["text"]);
  return markdown;
}

const md = createMarkdown();
const mdWithHeadings = createMarkdown(true);

// Render the parser's tokens as React elements on both server and client.
// Raw HTML is disabled in the parser; React escapes all user-supplied text.
function renderTokens(
  tokens: Token[],
  conditions: ConditionT[],
  noInteractive: boolean,
  queryClient: QueryClient
): ReactNode[] {
  let index = 0;
  function renderLevel(): ReactNode[] {
    const children: ReactNode[] = [];
    while (index < tokens.length) {
      const key = index;
      const token = tokens[index++];
      if (token.nesting === -1) break;
      if (token.nesting === 1) {
        const nested = renderLevel();
        if (token.type === "link_open") {
          // markdown-it has already rejected javascript:, vbscript:, file:, and data: URLs.
          const href = String(token.attrGet("href") ?? "");
          const external = /^[a-z][a-z0-9+.-]*:/i.test(href);
          const title = token.attrGet("title");
          children.push(
            noInteractive ? (
              <span key={key}>{nested}</span>
            ) : (
              <a
                key={key}
                href={href}
                title={title === null ? undefined : String(title)}
                className="underline underline-offset-2"
                {...(external && {
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
              >
                {nested}
              </a>
            )
          );
          continue;
        }
        children.push(
          createElement(
            token.hidden ? Fragment : token.tag,
            token.hidden
              ? { key }
              : {
                  key,
                  ...(token.tag === "ul" && { className: "list-disc pl-5" }),
                  ...(token.tag === "ol" && {
                    className: "list-decimal pl-5",
                    start: token.attrGet("start") ?? undefined,
                  }),
                },
            ...nested
          )
        );
      } else if (token.type === "inline") {
        children.push(
          <Fragment key={key}>
            {renderTokens(
              token.children ?? [],
              conditions,
              noInteractive,
              queryClient
            )}
          </Fragment>
        );
      } else if (
        token.type === "condition" &&
        typeof token.meta?.conditionName === "string" &&
        typeof token.meta.displayText === "string"
      ) {
        const { conditionName, displayText } = token.meta;
        children.push(
          <ConditionSpan
            key={key}
            displayText={displayText}
            condition={conditions.find(
              (condition) =>
                condition.name.toLowerCase() === conditionName.toLowerCase()
            )}
            noInteractive={noInteractive}
          />
        );
      } else if (
        token.type === "dice" &&
        typeof token.meta?.diceText === "string"
      ) {
        children.push(<DiceNotation key={key} text={token.meta.diceText} />);
      } else if (
        token.type === "entity_link" &&
        typeof token.meta?.entityType === "string" &&
        isEntityType(token.meta.entityType) &&
        typeof token.meta.entityId === "string"
      ) {
        children.push(
          <EntityLink
            key={key}
            type={token.meta.entityType}
            id={token.meta.entityId}
            displayName={
              typeof token.meta.displayName === "string"
                ? token.meta.displayName
                : undefined
            }
            queryClient={queryClient}
            noInteractive={noInteractive}
          />
        );
      } else if (token.type === "softbreak") {
        children.push("\n");
      } else if (token.type === "hardbreak") {
        children.push(<br key={key} />);
      } else {
        children.push(token.content);
      }
    }
    return children;
  }
  return renderLevel();
}

export function FormattedText({
  content,
  conditions,
  className = "",
  enableHeadings = false,
  blockStyles = true,
  noInteractive = false,
}: FormattedTextProps) {
  const queryClient = getQueryClient();
  const tokens = useMemo(
    () => (enableHeadings ? mdWithHeadings : md).parse(content, {}),
    [content, enableHeadings]
  );

  return (
    <div
      className={cn(
        "formatted-text [&_p_~_p]:mt-1.5",
        !blockStyles && "formatted-text--inline",
        enableHeadings &&
          "[&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:font-semibold [&_h5]:mt-3 [&_h5]:mb-1 [&_h5]:font-semibold [&_h6]:mt-3 [&_h6]:mb-1 [&_h6]:font-semibold [&_h1:first-child]:mt-0 [&_h2:first-child]:mt-0 [&_h3:first-child]:mt-0 [&_h4:first-child]:mt-0 [&_h5:first-child]:mt-0 [&_h6:first-child]:mt-0",
        className
      )}
    >
      <div>{renderTokens(tokens, conditions, noInteractive, queryClient)}</div>
    </div>
  );
}

export const PrefixedFormattedText = ({
  prefix,
  leading,
  content,
  conditions,
  noInteractive = false,
}: {
  prefix: React.ReactNode;
  /** Rendered first in the text flow, e.g. a float that text wraps around. */
  leading?: React.ReactNode;
  content: string;
  conditions: Condition[];
  noInteractive?: boolean;
}) => (
  <div className="overflow-auto">
    {leading}
    <span className="float-left mr-1">{prefix}</span>
    <FormattedText
      content={content}
      conditions={conditions}
      noInteractive={noInteractive}
    />
  </div>
);
