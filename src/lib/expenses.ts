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
