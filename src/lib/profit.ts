/** Days in a year used for interest (actual/365, common for VND savings). */
export const DAYS_PER_YEAR = 365;

/** Whole days from start to maturity (YYYY-MM-DD), or 0 if incomplete/invalid. */
export function daysBetween(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const days = (Date.parse(endDate) - Date.parse(startDate)) / 86_400_000;
  return Number.isFinite(days) && days > 0 ? Math.round(days) : 0;
}

/** Simple interest by actual days: amount × rate% × days / 365, rounded. */
export function estimateProfit(
  originalAmount: number,
  interestRate: number,
  days: number,
): number {
  if (!originalAmount || !interestRate || !days) return 0;
  return Math.round((originalAmount * (interestRate / 100) * days) / DAYS_PER_YEAR);
}

/** Maturity date as YYYY-MM-DD, or "" if inputs are incomplete. */
export function maturityDate(startDate: string, termMonths: number): string {
  if (!startDate || !termMonths) return "";
  const [y, m, d] = startDate.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + termMonths, 1));
  // Clamp day to the last day of the target month (e.g. Jan 31 + 1 month).
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Bell window: accounts maturing within this many days... */
export const ALERT_DAYS_AHEAD = 7;
/** ...or that matured at most this many days ago. */
export const ALERT_DAYS_AFTER = 7;

/** Signed whole days from `from` to `to` (negative when `to` is earlier). */
export function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** Accounts near maturity, soonest first, with days left (negative = already matured). */
export function maturityAlerts<
  T extends { startDate: string; termMonths: number; maturityDate?: string },
>(accounts: T[], today: string): { account: T; maturity: string; daysLeft: number }[] {
  return accounts
    .map((account) => {
      const maturity = accountMaturity(account);
      return { account, maturity, daysLeft: maturity ? dayDiff(today, maturity) : NaN };
    })
    .filter((x) => x.daysLeft <= ALERT_DAYS_AHEAD && x.daysLeft >= -ALERT_DAYS_AFTER)
    .sort((x, y) => x.daysLeft - y.daysLeft);
}

/**
 * The maturity notifications an account should have today. Shared by the app and
 * the Cloud Function (functions/ copies this file), so both create identical
 * documents; the id makes each one unique.
 *   - warning: 1..ALERT_DAYS_AHEAD days before maturity  -> id {accountId}_{maturity}_due
 *   - error:   on maturity until ALERT_DAYS_AFTER days later -> id {accountId}_{maturity}_matured
 */
export function maturityNotificationsFor(
  a: {
    id: string;
    accountNumber?: string;
    holderName?: string;
    originalAmount: number;
    startDate: string;
    termMonths: number;
    maturityDate?: string;
  },
  bankName: string,
  today: string,
): { id: string; type: "warning" | "error"; message: string }[] {
  const maturity = accountMaturity(a);
  if (!maturity) return [];
  const daysLeft = dayDiff(today, maturity);
  const who = a.holderName ? ` (${a.holderName})` : "";
  const name = `${bankName} #${a.accountNumber ?? ""}${who}: ${formatMoney(a.originalAmount)}`;
  const out: { id: string; type: "warning" | "error"; message: string }[] = [];
  if (daysLeft > 0 && daysLeft <= ALERT_DAYS_AHEAD) {
    out.push({ id: `${a.id}_${maturity}_due`, type: "warning", message: `${name} matures on ${maturity}.` });
  }
  if (daysLeft <= 0 && daysLeft >= -ALERT_DAYS_AFTER) {
    out.push({ id: `${a.id}_${maturity}_matured`, type: "error", message: `${name} matured on ${maturity}.` });
  }
  return out;
}

/** The account a maturity notification belongs to (ids start with "{accountId}_"). */
export const notificationAccountId = (notificationId: string) => notificationId.split("_")[0];

/** Today's date (YYYY-MM-DD) in the given IANA time zone, e.g. "Asia/Ho_Chi_Minh". */
export function todayIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date());
}

/** Today's date in the phone's own time zone as YYYY-MM-DD (not UTC). */
export function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Profit earned from the start date up to `today`, counting no further than maturity.
 * Uses amount × rate% × days / 365; when the profit was entered manually, that
 * figure is spread evenly over the term instead.
 */
export function profitToDate(
  a: {
    originalAmount: number;
    interestRate: number;
    termMonths: number;
    startDate: string;
    maturityDate?: string;
    profitAmount: number;
    profitOverridden: boolean;
  },
  today: string,
): { profit: number; days: number; totalDays: number; matured: boolean } {
  const maturity = accountMaturity(a);
  const totalDays = daysBetween(a.startDate, maturity);
  const matured = !!maturity && today >= maturity;
  const days = Math.min(daysBetween(a.startDate, today), totalDays);
  const profit =
    a.profitOverridden && totalDays > 0
      ? Math.round((a.profitAmount * days) / totalDays)
      : estimateProfit(a.originalAmount, a.interestRate, days);
  return { profit, days, totalDays, matured };
}

/** The account's maturity date: the saved one, or start date + term for older accounts. */
export function accountMaturity(a: {
  maturityDate?: string;
  startDate: string;
  termMonths: number;
}): string {
  return a.maturityDate || maturityDate(a.startDate, a.termMonths);
}

/** 100000000 -> "100.000.000" (dot thousands, comma decimals). */
export function formatMoney(n: number): string {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(n);
}

/** Groups a plain digit string with dots: "1234567" -> "1.234.567". */
export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Account numbers compare without spaces, dots or dashes: "0123 456-789" = "0123456789". */
export function normalizeNumber(n?: string): string {
  return (n ?? "").replace(/[\s.-]/g, "").toLowerCase();
}
