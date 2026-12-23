"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { ExpenseForm } from "@/components/ExpenseForm";
import { Modal } from "@/components/Modal";
import { createExpense, deleteExpense, subscribeExpenses, updateExpense } from "@/lib/data";
import { addMonths, calendarWeeks, categoryOf, compactMoney, monthRange } from "@/lib/expenses";
import { formatDate, useT, type MessageKey } from "@/lib/i18n";
import { weekday } from "@/lib/lottery";
import { formatMoney, localToday } from "@/lib/profit";
import type { Expense } from "@/lib/types";

/**
 * The one hue of the page's charts: the category bars (one series, no legend)
 * and the calendar's spending tint (sequential: light → stronger with more spent).
 */
const BAR_COLOR = "#257de0";
const TINT_RGB = "37, 125, 224";

type View = "calendar" | "list";
const VIEW_KEY = "expensesView";

const signed = (e: Expense) => (e.type === "income" ? e.amount : -e.amount);
const money = (n: number, sign = false) =>
  `${sign && n > 0 ? "+" : n < 0 ? "−" : ""}${formatMoney(Math.abs(n))}`;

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
  // Calendar or list, remembered on this device.
  const [view, setViewState] = useState<View>(() =>
    typeof window !== "undefined" && localStorage.getItem(VIEW_KEY) === "list" ? "list" : "calendar",
  );
  const setView = (v: View) => {
    setViewState(v);
    localStorage.setItem(VIEW_KEY, v);
  };
  // The day picked in the calendar (its entries show below); null = the whole month.
  const [selectedDay, setSelectedDay] = useState<string | null>(today);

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
    setSelectedDay(next === thisMonth ? today : null);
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

  // Category filter and search apply to the calendar and the list alike.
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
  // New entries go on the picked day, else today in this month, else the 1st.
  const defaultDate = selectedDay ?? (month === thisMonth ? today : `${month}-01`);
  const dayTitle = (date: string) =>
    `${date === today ? t("today") : t(`wd${weekday(date)}` as MessageKey)}, ${formatDate(date).slice(0, 5)}`;

  const dayList = (date: string, list: Expense[]) => (
    <DaySection
      key={date}
      title={dayTitle(date)}
      entries={list}
      onOpen={(e) => setEditing(e)}
    />
  );

  return (
    <div className="space-y-4 pb-16 sm:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">{t("expensesTitle")}</h1>
        <button className="btn-primary hidden sm:block" onClick={() => setEditing("new")}>{t("addExpense")}</button>
      </div>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Month picker and view switch */}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-secondary px-3" onClick={() => goMonth(addMonths(month, -1))} aria-label={t("prevMonth")}>‹</button>
        <p className="min-w-32 text-center font-medium">{t("monthLabel", { month: Number(m), year: y })}</p>
        <button className="btn-secondary px-3" onClick={() => goMonth(addMonths(month, 1))} aria-label={t("nextMonth")}>›</button>
        {month !== thisMonth && (
          <button className="text-sm text-slate-600 underline" onClick={() => goMonth(thisMonth)}>{t("thisMonth")}</button>
        )}
        <div className="ml-auto flex rounded-md border border-slate-300 bg-white p-0.5 text-sm">
          {(["calendar", "list"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              className={`rounded px-3 py-1 ${view === v ? "bg-slate-900 text-white" : "text-slate-600"}`}
              onClick={() => setView(v)}
            >
              {t(v === "calendar" ? "viewCalendar" : "viewList")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label={t("statIncome")} value={money(income)} tone="text-emerald-700" />
        <Stat label={t("statSpent")} value={money(spent)} tone="text-rose-700" />
        <Stat label={t("statBalance")} value={money(income - spent, true)} />
      </div>

      {(search || categoryFilter || entries.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          <input className="input max-w-xs flex-1" placeholder={t("searchPlaceholder")} value={search}
            onChange={(e) => setSearch(e.target.value)} />
          {categoryFilter && (
            <button className="btn-secondary" onClick={() => setCategoryFilter(null)}>
              {categoryOf(categoryFilter).icon} {categoryOf(categoryFilter)[lang]} ✕
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="card p-6 text-slate-500">{t("loading")}</p>
      ) : view === "calendar" ? (
        <>
          <MonthCalendar
            month={month}
            today={today}
            byDay={byDay}
            selected={selectedDay}
            onSelect={(d) => setSelectedDay(d === selectedDay ? null : d)}
          />
          {selectedDay ? (
            <div className="space-y-2">
              {byDay.get(selectedDay)?.length ? (
                dayList(selectedDay, byDay.get(selectedDay)!)
              ) : (
                <p className="card p-4 text-sm text-slate-500">
                  {dayTitle(selectedDay)}: {t("noExpensesDay")}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary" onClick={() => setEditing("new")}>
                  + {t("addOnDay", { date: formatDate(selectedDay).slice(0, 5) })}
                </button>
                <button className="btn-secondary" onClick={() => setSelectedDay(null)}>{t("showWholeMonth")}</button>
              </div>
            </div>
          ) : visible.length > 0 ? (
            [...byDay].map(([date, list]) => dayList(date, list))
          ) : (
            <p className="card p-6 text-slate-500">{t(entries.length ? "noExpenseMatch" : "noExpenses")}</p>
          )}
        </>
      ) : entries.length === 0 ? (
        <p className="card p-6 text-slate-500">{t("noExpenses")}</p>
      ) : visible.length === 0 ? (
        <p className="card p-6 text-slate-500">{t("noExpenseMatch")}</p>
      ) : (
        [...byDay].map(([date, list]) => dayList(date, list))
      )}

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

/**
 * Month grid, Monday first. Each day shows what was spent (and earned) that
 * day; the background tint grows with the day's spending.
 */
function MonthCalendar({
  month,
  today,
  byDay,
  selected,
  onSelect,
}: {
  month: string;
  today: string;
  byDay: Map<string, Expense[]>;
  selected: string | null;
  onSelect: (date: string) => void;
}) {
  const { t, lang } = useT();
  const totals = new Map(
    [...byDay].map(([date, list]) => [
      date,
      {
        spent: list.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0),
        earned: list.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0),
      },
    ]),
  );
  const maxSpent = Math.max(0, ...[...totals.values()].map((v) => v.spent));
  // Monday … Sunday
  const heads = [1, 2, 3, 4, 5, 6, 0].map((d) => t(`wdShort${d}` as MessageKey));

  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-xs font-medium text-slate-500">
        {heads.map((h, i) => (
          <div key={i} className={`py-2 ${i === 6 ? "text-rose-600" : ""}`}>{h}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {calendarWeeks(month).flat().map((date, i) => {
          if (!date) return <div key={i} className="min-h-16 border-b border-r border-slate-100 bg-slate-50/50 sm:min-h-20" />;
          const v = totals.get(date);
          const isToday = date === today;
          const isSelected = date === selected;
          // Spending tint: 6 % to 30 % of the hue, by share of the month's biggest day.
          const tint = v && v.spent > 0 && maxSpent > 0 ? 0.06 + 0.24 * (v.spent / maxSpent) : 0;
          return (
            <button
              key={date}
              onClick={() => onSelect(date)}
              aria-pressed={isSelected}
              aria-label={`${formatDate(date)}${v?.spent ? `, −${formatMoney(v.spent)}` : ""}${v?.earned ? `, +${formatMoney(v.earned)}` : ""}`}
              title={v ? [v.spent && `−${formatMoney(v.spent)} đ`, v.earned && `+${formatMoney(v.earned)} đ`].filter(Boolean).join("\n") : undefined}
              className={`relative flex min-h-16 flex-col items-stretch border-b border-r border-slate-100 p-1 text-left hover:bg-slate-50 sm:min-h-20 sm:p-1.5 ${
                isSelected ? "z-10 outline outline-2 -outline-offset-2 outline-slate-900" : ""
              }`}
              style={tint ? { backgroundColor: `rgba(${TINT_RGB}, ${tint})` } : undefined}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  isToday ? "bg-slate-900 font-semibold text-white" : i % 7 === 6 ? "text-rose-600" : "text-slate-700"
                }`}
              >
                {Number(date.slice(8))}
              </span>
              <span className="mt-auto space-y-0.5 text-right text-[11px] leading-tight tabular-nums sm:text-xs">
                {v && v.spent > 0 && <span className="block font-medium text-slate-900">−{compactMoney(v.spent, lang)}</span>}
                {v && v.earned > 0 && <span className="block font-medium text-emerald-700">+{compactMoney(v.earned, lang)}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DaySection({ title, entries, onOpen }: { title: string; entries: Expense[]; onOpen: (e: Expense) => void }) {
  const { lang } = useT();
  const net = entries.reduce((s, e) => s + signed(e), 0);
  return (
    <section className="card overflow-hidden">
      <h2 className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 text-sm">
        <span className="font-medium text-slate-600">{title}</span>
        <span className="tabular-nums text-slate-500">{money(net, true)}</span>
      </h2>
      <ul className="divide-y divide-slate-100">
        {entries.map((e) => {
          const c = categoryOf(e.category, e.type);
          return (
            <li key={e.id}>
              <button className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50" onClick={() => onOpen(e)}>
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
}

function Stat({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 truncate text-base font-semibold tabular-nums sm:text-lg ${tone}`}>{value}</p>
    </div>
  );
}
