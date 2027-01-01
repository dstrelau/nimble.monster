export const KOFI_URL = "https://ko-fi.com/byteslicer";
export const KOFI_ACCOUNT_URL = "https://ko-fi.com/account/";
export const TOSS_A_COIN_PATH = "/toss-a-coin";
export const SUPPORTER_RECOGNITION_PATH = "/my/settings/supporter-recognition";
export const SUPPORTER_DISCORD_CONTACT = "@_byteslicer";
export const DISCORD_USER_ID_PATTERN = /^[0-9]{17,20}$/;
export const LEGENDARY_THRESHOLD_CENTS = 10_000;

export const SUPPORTER_TITLES = {
  supporter: "Supporter",
  monthly: "Monthly Supporter",
  legendary: "Legendary Supporter",
};

export type SupporterLevel = keyof typeof SUPPORTER_TITLES;
export type LifetimeSupporterLevel = Exclude<SupporterLevel, "monthly">;

export interface SupporterStyle {
  supporterBadge?: SupporterLevel;
  supporterMonthly?: boolean;
}

export function hasMonthlySupport(paidAt: string | null | undefined) {
  const now = Date.now();
  if (!paidAt) return false;
  const date = new Date(paidAt);
  if (date.getTime() > now) return false;
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + 1, 1);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)
  );
  date.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return date.getTime() > now;
}

export function getSupporterStyle(style?: SupporterStyle) {
  const monthlyInk = style?.supporterMonthly ?? false;
  const level =
    monthlyInk && style?.supporterBadge !== "legendary"
      ? "monthly"
      : style?.supporterBadge;
  return { level, monthlyInk };
}

export interface Expense {
  name: string;
  cents: number;
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  trailingZeroDisplay: "stripIfInteger",
});

export function formatDollars(cents: number) {
  return usd.format(cents / 100);
}

export function parseDollars(value: string) {
  const parts = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!parts) return null;
  return Number(parts[1]) * 100 + Number((parts[2] ?? "").padEnd(2, "0"));
}
