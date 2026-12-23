"use client";

import { useState } from "react";
import { DateInput } from "./DateInput";
import { MoneyInput } from "./MoneyInput";
import { useT } from "@/lib/i18n";
import { CATEGORIES, type ExpenseType } from "@/lib/expenses";
import type { Expense, ExpenseInput } from "@/lib/types";

const DEFAULT_CATEGORY: Record<ExpenseType, string> = { expense: "food", income: "salary" };

export function ExpenseForm({
  initial,
  defaultDate,
  onSubmit,
  onDelete,
  onCancel,
}: {
  initial?: Expense;
  defaultDate: string;
  onSubmit: (input: ExpenseInput) => Promise<void>;
  /** Shown when editing. */
  onDelete?: () => Promise<void>;
  onCancel: () => void;
}) {
  const { t, lang, tError } = useT();
  const [type, setType] = useState<ExpenseType>(initial?.type ?? "expense");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [category, setCategory] = useState(initial?.category ?? DEFAULT_CATEGORY.expense);
  const [date, setDate] = useState(initial?.date ?? defaultDate);
  const [note, setNote] = useState(initial?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choices = CATEGORIES.filter((c) => c.type === type);

  function switchType(next: ExpenseType) {
    setType(next);
    if (!CATEGORIES.some((c) => c.type === next && c.code === category)) setCategory(DEFAULT_CATEGORY[next]);
  }

  async function run(job: () => Promise<void>) {
    setError(null);
    setSaving(true);
    try {
      await job();
    } catch (err) {
      setError(tError(err));
      setSaving(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) return setError(t("eExpenseAmount"));
    if (!date) return setError(t("eExpenseDate"));
    run(() => onSubmit({ type, amount: value, category, date, note: note.trim() }));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm" role="radiogroup">
        {(["expense", "income"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={type === k}
            onClick={() => switchType(k)}
            className={`rounded-md py-1.5 font-medium ${
              type === k ? `bg-white shadow-sm ${k === "expense" ? "text-rose-700" : "text-emerald-700"}` : "text-slate-600"
            }`}
          >
            {t(k === "expense" ? "typeExpense" : "typeIncome")}
          </button>
        ))}
      </div>

      <div>
        <label className="label" htmlFor="e-amount">{t("expenseAmount")}</label>
        <div className="relative">
          <MoneyInput id="e-amount" className="input pr-8 text-lg font-semibold" value={amount} onChange={setAmount} />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400">đ</span>
        </div>
      </div>

      <fieldset>
        <legend className="label">{t("expenseCategory")}</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {choices.map((c) => (
            <button
              key={c.code}
              type="button"
              aria-pressed={category === c.code}
              onClick={() => setCategory(c.code)}
              className={`flex flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-xs ${
                category === c.code
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>{c.icon}</span>
              <span className="text-center leading-tight">{c[lang]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="e-date">{t("expenseDate")}</label>
          <DateInput id="e-date" value={date} onChange={setDate} />
        </div>
        <div>
          <label className="label" htmlFor="e-note">{t("expenseNote")}</label>
          <input id="e-note" className="input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={t("expenseNotePlaceholder")} />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        {onDelete && (
          <button type="button" className="btn-danger mr-auto" disabled={saving}
            onClick={() => confirm(t("confirmDeleteExpense")) && run(onDelete)}>
            {t("delete")}
          </button>
        )}
        <button type="button" className="btn-secondary ml-auto" onClick={onCancel}>{t("cancel")}</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? t("saving") : t("save")}
        </button>
      </div>
    </form>
  );
}
