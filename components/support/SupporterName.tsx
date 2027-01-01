import { SUPPORTER_TITLES, type SupporterStyle } from "@/lib/support";
import { cn } from "@/lib/utils";

interface SupporterNameProps {
  name: string;
  supporter?: SupporterStyle;
  className?: string;
  announceTier?: boolean;
}

export function SupporterName({
  name,
  supporter,
  className,
  announceTier = true,
}: SupporterNameProps) {
  const level = supporter?.supporterBadge;
  if (!level) return <span className={className}>{name}</span>;
  const title = SUPPORTER_TITLES[level];

  return (
    <span
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-[0.28em]",
        className
      )}
      title={announceTier ? title : undefined}
    >
      <span className="relative min-w-0 leading-[1.15] wrap-anywhere">
        {name}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 18"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -bottom-[0.24em] fill-supporter-ink"
          style={{ width: "100%", height: "0.47em" }}
        >
          <path d="M0 9 Q34 0 98 3 L93 5 100 7 Q54 6 4 14 L8 11Z" />
        </svg>
      </span>
      {level === "legendary" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 22 30"
          className="shrink-0 fill-supporter-ink"
          style={{ width: "0.86em", height: "1.17em" }}
        >
          <path
            fillRule="evenodd"
            d="M1 1H21V29L11 23 1 29Z M11 18C9 16 3 12 5 8Q7 4 11 8Q15 4 17 8C19 12 13 16 11 18Z"
          />
        </svg>
      )}
      {announceTier && <span className="sr-only">, {title}</span>}
    </span>
  );
}
