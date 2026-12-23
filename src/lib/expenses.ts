/** Expense book: categories and month helpers. */

export type ExpenseType = "expense" | "income";

export interface Category {
  code: string;
  type: ExpenseType;
  icon: string;
  vi: string;
  en: string;
}

/** Built-in categories, in the order they are offered. */
export const CATEGORIES: Category[] = [
  { code: "food", type: "expense", icon: "🍜", vi: "Ăn uống", en: "Food" },
  { code: "transport", type: "expense", icon: "🚗", vi: "Đi lại", en: "Transport" },
  { code: "shopping", type: "expense", icon: "🛍️", vi: "Mua sắm", en: "Shopping" },
  { code: "bills", type: "expense", icon: "💡", vi: "Hóa đơn", en: "Bills" },
  { code: "home", type: "expense", icon: "🏠", vi: "Nhà cửa", en: "Home" },
  { code: "health", type: "expense", icon: "💊", vi: "Sức khỏe", en: "Health" },
  { code: "fun", type: "expense", icon: "🎬", vi: "Giải trí", en: "Entertainment" },
  { code: "education", type: "expense", icon: "📚", vi: "Học tập", en: "Education" },
  { code: "family", type: "expense", icon: "👨‍👩‍👧", vi: "Gia đình", en: "Family" },
  { code: "gifts", type: "expense", icon: "🎁", vi: "Quà & hiếu hỷ", en: "Gifts" },
  { code: "other", type: "expense", icon: "📦", vi: "Khác", en: "Other" },
  { code: "salary", type: "income", icon: "💼", vi: "Lương", en: "Salary" },
  { code: "bonus", type: "income", icon: "🎉", vi: "Thưởng", en: "Bonus" },
  { code: "interest", type: "income", icon: "🏦", vi: "Lãi tiết kiệm", en: "Interest" },
  { code: "other-income", type: "income", icon: "💰", vi: "Thu khác", en: "Other income" },
];

const FALLBACK: Record<ExpenseType, string> = { expense: "other", income: "other-income" };

export function categoryOf(code: string, type: ExpenseType = "expense"): Category {
  return (
    CATEGORIES.find((c) => c.code === code) ??
    CATEGORIES.find((c) => c.code === FALLBACK[type])!
  );
}

/** "2026-12" → first and last day: ["2026-12-01", "2026-12-31"]. */
export function monthRange(month: string): [string, string] {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${month}-01`, `${month}-${String(last).padStart(2, "0")}`];
}

/** "2026-12" plus `n` months (negative to go back). */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * The month as calendar weeks, Monday first (as in Vietnam): each week has 7
 * slots, a YYYY-MM-DD date or null for days outside the month.
 */
export function calendarWeeks(month: string): (string | null)[][] {
  const [first, last] = monthRange(month);
  const days = Number(last.slice(8));
  // getUTCDay: 0 = Sunday → Monday-first column 6.
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const slots: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) slots.push(`${month}-${String(d).padStart(2, "0")}`);
  while (slots.length % 7) slots.push(null);
  return Array.from({ length: slots.length / 7 }, (_, i) => slots.slice(i * 7, i * 7 + 7));
}

/** Short amounts for calendar cells: 250000 → "250k", 1200000 → "1,2tr" (en: "1.2M"). */
export function compactMoney(n: number, lang: "en" | "vi"): string {
  const steps: [number, string, string][] = [
    [1e9, " tỷ", "B"],
    [1e6, "tr", "M"],
    [1e3, "k", "K"],
  ];
  for (const [size, vi, en] of steps) {
    if (n >= size) {
      const v = Math.round((n / size) * 10) / 10;
      const text = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1 }).format(v);
      return text + (lang === "vi" ? vi : en);
    }
  }
  return String(n);
}
