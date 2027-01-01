"use client";

import Image from "next/image";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getSupporterStyle, SUPPORTER_TITLES } from "@/lib/support";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg";

interface UserAvatarProps {
  user?: User;
  size: AvatarSize | number;
  className?: string;
  recognition?: "avatar-only" | "mobile";
}

const getSizeInPixels = (size: AvatarSize | number): number => {
  if (typeof size === "number") return size;
  switch (size) {
    case "sm":
      return 32;
    case "md":
      return 40;
    case "lg":
      return 48;
    default:
      return 40;
  }
};

// Discord serves the first frame of an animated avatar when its .gif URL is
// requested as .png, so avatars never animate.
const toStaticAvatarUrl = (url: string | undefined) =>
  url?.replace(
    /^(https:\/\/cdn\.discordapp\.com\/avatars\/[^?#]+)\.gif(?=[?#]|$)/,
    "$1.png"
  );

export const UserAvatar = ({
  user,
  size,
  className,
  recognition,
}: UserAvatarProps) => {
  const sizeInPixels = getSizeInPixels(size);
  const src = user
    ? toStaticAvatarUrl(user.imageUrl)
    : "https://cdn.discordapp.com/embed/avatars/0.png";
  const [failedSrc, setFailedSrc] = useState<string>();
  const fallbackLetter = user?.displayName?.charAt(0).toUpperCase() || "?";
  const { level, monthlyInk } = getSupporterStyle(user);
  const showMark = recognition && level;

  const avatar = (
    <Avatar
      className={showMark ? undefined : className}
      style={{ width: sizeInPixels, height: sizeInPixels }}
    >
      {src && src !== failedSrc ? (
        // The browser can load this from SSR HTML instead of waiting for hydration.
        <Image
          src={src}
          alt={user ? user.displayName || "User" : "Discord"}
          width={Math.round(sizeInPixels)}
          height={Math.round(sizeInPixels)}
          unoptimized
          loading="eager"
          className="aspect-square size-full"
          data-slot="avatar-image"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <AvatarFallback className={user ? "bg-transparent" : undefined}>
          {fallbackLetter}
        </AvatarFallback>
      )}
    </Avatar>
  );
  if (!showMark) return avatar;

  return (
    <span
      className={cn("relative inline-flex shrink-0 rounded-full", className)}
    >
      {avatar}
      <span
        className={cn(
          "pointer-events-none absolute inset-0",
          recognition === "mobile" && "md:hidden"
        )}
      >
        {monthlyInk && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="absolute -top-[15%] -left-[15%] size-[130%] fill-[#d88534] dark:fill-[#e58c4b]"
          >
            <path d="M68 10C42 -2 9 16 8 48C6 77 34 99 64 90Q77 86 86 74L81 82Q90 76 94 61C92 85 62 105 32 94C-2 81 -7 36 19 14Q41 -4 68 10Z M67 9Q88 15 94 39L91 34Q96 49 92 58Q94 26 67 9Z M5 36Q9 11 38 4Q14 13 5 36Z" />
          </svg>
        )}
        {level === "legendary" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 22 30"
            className="absolute overflow-visible text-[#ad411b] dark:text-[#ed9162]"
            style={{
              top: -0.16 * sizeInPixels,
              left: -0.08 * sizeInPixels,
              width: Math.max(0.36 * sizeInPixels, 11),
            }}
          >
            <path
              d="M1 1H21V29L11 23 1 29Z"
              className="fill-current stroke-background"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M11 18C9 16 3 12 5 8Q7 4 11 8Q15 4 17 8C19 12 13 16 11 18Z"
              className="fill-background"
            />
          </svg>
        )}
        <span className="sr-only">, {SUPPORTER_TITLES[showMark]}</span>
      </span>
    </span>
  );
};
