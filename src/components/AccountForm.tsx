"use client";

import { useState } from "react";
import {
  DAYS_PER_YEAR,
  daysBetween,
  estimateProfit,
  formatMoney,
  localToday,
  maturityDate,
  normalizeNumber,
  profitToDate,
} from "@/lib/profit";
import type { Account, AccountInput, Bank } from "@/lib/types";
import { formatDate, useT } from "@/lib/i18n";
import { MoneyInput } from "./MoneyInput";
import { BankSelect } from "./BankSelect";

export function AccountForm({
  initial,
  banks,
  accounts,
  holderNames,
  onSubmit,
  onCancel,
}: {
  initial?: Account;
  banks: Bank[];
  /** All existing accounts, used to reject a duplicate account number. */
  accounts: Account[];
  /** Owner names already used, offered as suggestions. */
  holderNames: string[];
  onSubmit: (input: AccountInput) => Promise<void>;
  onCancel: () => void;
}) {
  const { t, tError } = useT();
  const [bankId, setBankId] = useState(initial?.bankId ?? banks[0]?.id ?? "");
  const [accountNumber, setAccountNumber] = useState(initial?.accountNumber ?? "");
  const [forSomeoneElse, setForSomeoneElse] = useState(!!initial?.holderName);
  const [holderName, setHolderName] = useState(initial?.holderName ?? "");
  const [originalAmount, setOriginalAmount] = useState(initial ? String(initial.originalAmount) : "");
  const [interestRate, setInterestRate] = useState(initial ? String(initial.interestRate) : "");
  const [termMonths, setTermMonths] = useState(initial ? String(initial.termMonths) : "12");
  const [startDate, setStartDate] = useState(initial?.startDate ?? localToday());
  const [maturityOverridden, setMaturityOverridden] = useState(initial?.maturityOverridden ?? false);
  const [manualMaturity, setManualMaturity] = useState(
    initial?.maturityOverridden ? (initial.maturityDate ?? "") : "",
  );
  const [overridden, setOverridden] = useState(initial?.profitOverridden ?? false);
  const [manualProfit, setManualProfit] = useState(
    initial?.profitOverridden ? String(initial.profitAmount) : "",
  );
  const [note, setNote] = useState(initial?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = Number(originalAmount);
  const rate = Number(interestRate);
  const months = Number(termMonths);
  const autoMaturity = maturityDate(startDate, months);
  const maturity = maturityOverridden ? manualMaturity : autoMaturity;
  const days = daysBetween(startDate, maturity);
  const estimate = estimateProfit(amount, rate, days);
  const toDate = profitToDate(
    {
      originalAmount: amount,
      interestRate: rate,
      termMonths: months,
      startDate,
      maturityDate: maturity,
      profitAmount: overridden ? Number(manualProfit) || 0 : estimate,
      profitOverridden: overridden,
    },
    localToday(),
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bankId) return setError(t("eChooseBank"));
    const number = accountNumber.trim();
    if (!number) return setError(t("eNumberRequired"));
    const duplicate = accounts.find(
      (a) =>
        a.id !== initial?.id &&
        a.bankId === bankId &&
        normalizeNumber(a.accountNumber) === normalizeNumber(number),
    );
    if (duplicate) {
      return setError(
        t("eDuplicate", { number, bank: banks.find((b) => b.id === bankId)?.name ?? t("thisBank") }),
      );
    }
    if (forSomeoneElse && !holderName.trim()) return setError(t("eOwner"));
    if (!(amount > 0)) return setError(t("eAmount"));
    if (!(rate >= 0)) return setError(t("eRate"));
    if (!Number.isInteger(months) || months <= 0) return setError(t("eTerm"));
    if (!startDate) return setError(t("eStart"));
    if (!maturity) return setError(t("eMaturity"));
    if (maturity <= startDate) return setError(t("eMaturityAfter"));
    if (maturity > autoMaturity) {
      return setError(
        t("eMaturityWithin", { months, date: formatDate(autoMaturity) }),
      );
    }
    const profit = overridden ? Number(manualProfit) : estimate;
    if (overridden && !(profit >= 0)) return setError(t("eProfit"));

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        bankId,
        accountNumber: number,
        holderName: forSomeoneElse ? holderName.trim() : "",
        originalAmount: amount,
        interestRate: rate,
        termMonths: months,
        startDate,
        maturityDate: maturity,
        maturityOverridden,
        profitAmount: profit,
        profitOverridden: overridden,
        note: note.trim(),
      });
    } catch (err) {
      setError(tError(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="bank">{t("bank")}</label>
        <BankSelect id="bank" banks={banks} value={bankId} onChange={setBankId} />
      </div>

      <div>
        <label className="label" htmlFor="account-number">{t("fAccountNumber")} <span className="text-red-600">*</span></label>
        <input id="account-number" className="input" inputMode="numeric" autoComplete="off"
          maxLength={50}
          value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={forSomeoneElse}
            onChange={(e) => setForSomeoneElse(e.target.checked)} />
          {t("fForSomeoneElse")}
        </label>
        {forSomeoneElse && (
          <>
            <input className="input mt-2" placeholder={t("fOwnerPlaceholder")} maxLength={50}
              list="holder-names" value={holderName}
              onChange={(e) => setHolderName(e.target.value)} />
            <datalist id="holder-names">
              {holderNames.map((n) => <option key={n} value={n} />)}
            </datalist>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="label" htmlFor="amount">{t("fAmount")}</label>
          <MoneyInput id="amount" value={originalAmount} onChange={setOriginalAmount} />
        </div>
        <div>
          <label className="label" htmlFor="rate">{t("fRate")}</label>
          <input id="rate" type="number" min="0" step="any" className="input"
            value={interestRate} onChange={(e) => setInterestRate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="term">{t("fTerm")}</label>
          <input id="term" type="number" min="1" step="1" className="input"
            value={termMonths} onChange={(e) => setTermMonths(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="start">{t("fStart")}</label>
          <input id="start" type="date" className="input"
            value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="maturity">{t("fMaturity")}</label>
            {maturityOverridden && (
              <button type="button" className="text-xs text-slate-500 underline"
                onClick={() => setMaturityOverridden(false)}>
                {t("reset")}
              </button>
            )}
          </div>
          <input id="maturity" type="date" className="input" min={startDate || undefined}
            max={autoMaturity || undefined}
            value={maturity}
            onChange={(e) => {
              setManualMaturity(e.target.value);
              setMaturityOverridden(true);
            }} />
          {maturityOverridden && autoMaturity && autoMaturity !== maturity && (
            <p className="mt-1 text-xs text-slate-500">{t("fromTerm", { date: formatDate(autoMaturity) })}</p>
          )}
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 p-4">
        <div className="flex items-center justify-between">
          <span className="label mb-0">{t("profitAtMaturity")}</span>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={overridden} onChange={(e) => {
              setOverridden(e.target.checked);
              if (e.target.checked && !manualProfit) setManualProfit(String(estimate));
            }} />
            {t("enterManually")}
          </label>
        </div>
        {overridden ? (
          <>
            <MoneyInput className="input mt-2" value={manualProfit} onChange={setManualProfit} />
            <p className="mt-1 text-xs text-slate-500">{t("estimate", { amount: formatMoney(estimate) })}</p>
          </>
        ) : (
          <p className="mt-2 text-lg font-semibold">{formatMoney(estimate)}</p>
        )}
        {days > 0 && amount > 0 && rate > 0 && (
          <p className="mt-1 text-xs text-slate-500">
            {t("formula", { amount: formatMoney(amount), rate, days, year: DAYS_PER_YEAR })}
          </p>
        )}
        {toDate.totalDays > 0 && (
          <p className="mt-2 border-t border-slate-200 pt-2 text-sm text-slate-700">
            {t("profitToDateLine")}{" "}
            <span className="font-semibold text-emerald-700">{formatMoney(toDate.profit)}</span>
            <span className="text-xs text-slate-500">
              {" "}({toDate.matured ? t("maturedLower") : t("daysProgress", { days: toDate.days, total: toDate.totalDays })})
            </span>
          </p>
        )}
      </div>

      <div>
        <label className="label" htmlFor="note">{t("fNote")}</label>
        <input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>{t("cancel")}</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? t("saving") : t("save")}
        </button>
      </div>
    </form>
  );
}
