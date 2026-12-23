"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { ExpenseForm } from "@/components/ExpenseForm";
import { Modal } from "@/components/Modal";
import { createExpense, deleteExpense, subscribeExpenses, updateExpense } from "@/lib/data";
import { addMonths, categoryOf, monthRange } from "@/lib/expenses";
import { formatDate, useT } from "@/lib/i18n";
import { weekday } from "@/lib/lottery";
import { formatMoney, localToday } from "@/lib/profit";
import type { Expense } from "@/lib/types";

/** The one hue of the category bars (single series: no legend, no categorical palette). */
const BAR_COLOR = "#257de0";

export default function ExpensesPage() {
  const { user } = useApp();
  const { t, lang } = useT();
  const today = localToday();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [entries, setEntries] = useState<Expense[]>([]);
  const [loadedMonth, setLoadedMonth] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const [from, to] = monthRange(month);
    return subscribeExpenses(
      user.uid,
      from,
      to,
      (list) => {
        setEntries(list);
        setLoadedMonth(month);
      },
      (e) => setError(e.message),
    );
  }, [user.uid, month]);
  const loading = loadedMonth !== month;

  function goMonth(next: string) {
    setMonth(next);
    setCategoryFilter(null);
  }

  const income = entries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const spent = entries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);

  // Spending per category, largest first.
  const byCategory = new Map<string, number>();
  for (const e of entries) {
    if (e.type === "expense") byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  }
  const breakdown = [...byCategory].sort((x, y) => y[1] - x[1]);
  const maxCategory = breakdown[0]?.[1] ?? 0;

  const needle = search.trim().toLowerCase();
  const visible = entries.filter(
    (e) =>
      (!categoryFilter || e.category === categoryFilter) &&
      (!needle ||
        (e.note ?? "").toLowerCase().includes(needle) ||
        categoryOf(e.category, e.type)[lang].toLowerCase().includes(needle)),
  );
  const byDay = new Map<string, Expense[]>();
  for (const e of visible) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);

  const [y, m] = month.split("-");
  const signed = (e: Expense) => (e.type === "income" ? e.amount : -e.amount);
  const money = (n: number, sign = false) => `${sign && n > 0 ? "+" : n < 0 ? "−" : ""}${formatMoney(Math.abs(n))}`;
  // New entries in another month default to its first day (or today in this month).
  const defaultDate = month === thisMonth ? today : `${month}-01`;

  return (
    <div className="space-y-4 pb-16 sm:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">{t("expensesTitle")}</h1>
        <button className="btn-primary hidden sm:block" onClick={() => setEditing("new")}>{t("addExpense")}</button>
      </div>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Month picker */}
      <div className="flex items-center gap-2">
        <button className="btn-secondary px-3" onClick={() => goMonth(addMonths(month, -1))} aria-label={t("prevMonth")}>‹</button>
        <p className="min-w-36 text-center font-medium">{t("monthLabel", { month: Number(m), year: y })}</p>
        <button className="btn-secondary px-3" onClick={() => goMonth(addMonths(month, 1))} aria-label={t("nextMonth")}>›</button>
        {month !== thisMonth && (
          <button className="text-sm text-slate-600 underline" onClick={() => goMonth(thisMonth)}>{t("thisMonth")}</button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label={t("statIncome")} value={money(income)} tone="text-emerald-700" />
        <Stat label={t("statSpent")} value={money(spent)} tone="text-rose-700" />
        <Stat label={t("statBalance")} value={money(income - spent, true)} />
      </div>

      {breakdown.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-600">{t("spendingByCategory")}</h2>
          <ul className="space-y-1">
            {breakdown.map(([code, amount]) => {
              const c = categoryOf(code);
              const share = Math.round((amount / spent) * 100);
              const active = categoryFilter === code;
              const dimmed = !!categoryFilter && !active;
              return (
                <li key={code}>
                  <button
                    className={`grid w-full grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-slate-50 ${
                      active ? "bg-slate-100" : ""
                    } ${dimmed ? "opacity-40" : ""}`}
                    aria-pressed={active}
                    title={`${c[lang]}: ${formatMoney(amount)} đ (${share}%)`}
                    onClick={() => setCategoryFilter(active ? null : code)}
                  >
                    <span className="truncate text-slate-700">
                      <span aria-hidden>{c.icon}</span> {c[lang]}
                    </span>
                    <span className="h-2 rounded-r bg-slate-100" aria-hidden>
                      <span
                        className="block h-2 rounded-r"
                        style={{ width: `${Math.max(2, (amount / maxCategory) * 100)}%`, background: BAR_COLOR }}
                      />
                    </span>
                    <span className="text-right tabular-nums text-slate-900">
                      {formatMoney(amount)} <span className="text-xs text-slate-500">{share}%</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs flex-1" placeholder={t("searchPlaceholder")} value={search}
          onChange={(e) => setSearch(e.target.value)} />
        {categoryFilter && (
          <button className="btn-secondary" onClick={() => setCategoryFilter(null)}>
            {categoryOf(categoryFilter).icon} {categoryOf(categoryFilter)[lang]} ✕
          </button>
        )}
      </div>

      {loading ? (
        <p className="card p-6 text-slate-500">{t("loading")}</p>
      ) : entries.length === 0 ? (
        <p className="card p-6 text-slate-500">{t("noExpenses")}</p>
      ) : visible.length === 0 ? (
        <p className="card p-6 text-slate-500">{t("noExpenseMatch")}</p>
      ) : (
        [...byDay].map(([date, list]) => {
          const net = list.reduce((s, e) => s + signed(e), 0);
          return (
            <section key={date} className="card overflow-hidden">
              <h2 className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 text-sm">
                <span className="font-medium text-slate-600">
                  {date === today ? t("today") : t(`wd${weekday(date)}` as "wd0")}, {formatDate(date).slice(0, 5)}
                </span>
                <span className="tabular-nums text-slate-500">{money(net, true)}</span>
              </h2>
              <ul className="divide-y divide-slate-100">
                {list.map((e) => {
                  const c = categoryOf(e.category, e.type);
                  return (
                    <li key={e.id}>
                      <button className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                        onClick={() => setEditing(e)}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg" aria-hidden>
                          {c.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-slate-900">{c[lang]}</span>
                          {e.note && <span className="block truncate text-sm text-slate-500">{e.note}</span>}
                        </span>
                        <span className={`shrink-0 font-semibold tabular-nums ${e.type === "income" ? "text-emerald-700" : "text-slate-900"}`}>
                          {money(signed(e), true)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}

      {/* Phones: a round add button within thumb reach. */}
      <button
        className="fixed bottom-5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-3xl text-white shadow-lg sm:hidden"
        onClick={() => setEditing("new")}
        aria-label={t("addExpense")}
      >
        +
      </button>

      {editing && (
        <Modal title={editing === "new" ? t("addExpense") : t("editExpense")} onClose={() => setEditing(null)}>
          <ExpenseForm
            initial={editing === "new" ? undefined : editing}
            defaultDate={defaultDate}
            onCancel={() => setEditing(null)}
            onSubmit={async (input) => {
              if (editing === "new") await createExpense(user.uid, input);
              else await updateExpense(editing.id, input);
              setEditing(null);
            }}
            onDelete={
              editing === "new"
                ? undefined
                : async () => {
                    await deleteExpense(editing.id);
                    setEditing(null);
                  }
            }
          />
        </Modal>
      )}
    </div>
  );
}

function Stat({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 truncate text-base font-semibold tabular-nums sm:text-lg ${tone}`}>{value}</p>
    </div>
  );
}
