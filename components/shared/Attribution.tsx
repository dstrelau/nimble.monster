import { clsx } from "clsx";
import { Link } from "@/components/layout/Link";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { SupporterName } from "@/components/support/SupporterName";
import type { User } from "@/lib/types";
import { getUserUrl } from "@/lib/utils/url";

const SIZE_SETTINGS = {
  default: {
    gap: "gap-2",
    avatarSize: 24,
    textClass: "text-sm font-bold",
  },
  print: {
    gap: "gap-[0.3rem]",
    avatarSize: 14.4,
    textClass: "text-[0.525rem] font-bold",
  },
  "4xl": {
    gap: "gap-2",
    avatarSize: 42,
    textClass: "text-2xl md:text-4xl font-bold",
  },
} as const;

interface AttributionProps {
  user: User;
  size?: keyof typeof SIZE_SETTINGS;
  className?: string;
  showUsername?: boolean;
  disableLink?: boolean;
}

export const Attribution = ({
  user,
  size = "default",
  className,
  showUsername = true,
  disableLink = false,
}: AttributionProps) => {
  const settings = SIZE_SETTINGS[size];
  const content = (
    <>
      <UserAvatar
        user={user}
        size={settings.avatarSize}
        recognition={showUsername ? undefined : "avatar-only"}
      />
      {showUsername && (
        <SupporterName
          name={user.displayName}
          supporter={user}
          className={settings.textClass}
        />
      )}
    </>
  );
  const sharedClassName = clsx(
    "entity-attribution flex min-w-0 items-center",
    settings.gap,
    className
  );

  if (disableLink) {
    return <span className={sharedClassName}>{content}</span>;
  }

  return (
    <Link href={getUserUrl(user)} className={sharedClassName}>
      {content}
    </Link>
  );
};
