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
import { MoneyInput } from "./MoneyInput";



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
    if (!bankId) return setError("Choose a bank.");
    const number = accountNumber.trim();
    if (!number) return setError("Account number (ID) is required.");
    const duplicate = accounts.find(
      (a) =>
        a.id !== initial?.id &&
        a.bankId === bankId &&
        normalizeNumber(a.accountNumber) === normalizeNumber(number),
    );
    if (duplicate) {
      return setError(
        `Account number ${number} already exists at ${banks.find((b) => b.id === bankId)?.name ?? "this bank"}.`,
      );
    }
    if (forSomeoneElse && !holderName.trim()) return setError("Enter the owner's name.");
    if (!(amount > 0)) return setError("Original amount must be greater than 0.");
    if (!(rate >= 0)) return setError("Interest rate must be 0 or more.");
    if (!Number.isInteger(months) || months <= 0) return setError("Term must be a whole number of months.");
    if (!startDate) return setError("Start date is required.");
    if (!maturity) return setError("Maturity date is required.");
    if (maturity <= startDate) return setError("Maturity date must be after the start date.");
    if (maturity > autoMaturity) {
      return setError(
        `Maturity date must be within the ${months}-month term (on or before ${autoMaturity}).`,
      );
    }
    const profit = overridden ? Number(manualProfit) : estimate;
    if (overridden && !(profit >= 0)) return setError("Profit amount must be 0 or more.");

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
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="bank">Bank</label>
        <select id="bank" className="input" value={bankId} onChange={(e) => setBankId(e.target.value)}>
          {banks.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="account-number">Account number (ID) <span className="text-red-600">*</span></label>
        <input id="account-number" className="input" inputMode="numeric" autoComplete="off"
          maxLength={50}
          value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={forSomeoneElse}
            onChange={(e) => setForSomeoneElse(e.target.checked)} />
          Belongs to someone else (I manage it for them)
        </label>
        {forSomeoneElse && (
          <>
            <input className="input mt-2" placeholder="Owner's name, e.g. Mẹ" maxLength={50}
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
          <label className="label" htmlFor="amount">Original amount</label>
          <MoneyInput id="amount" value={originalAmount} onChange={setOriginalAmount} />
        </div>
        <div>
          <label className="label" htmlFor="rate">Interest rate (% / year)</label>
          <input id="rate" type="number" min="0" step="any" className="input"
            value={interestRate} onChange={(e) => setInterestRate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="term">Term (months)</label>
          <input id="term" type="number" min="1" step="1" className="input"
            value={termMonths} onChange={(e) => setTermMonths(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="start">Start date</label>
          <input id="start" type="date" className="input"
            value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="maturity">Maturity date</label>
            {maturityOverridden && (
              <button type="button" className="text-xs text-slate-500 underline"
                onClick={() => setMaturityOverridden(false)}>
                Reset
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
            <p className="mt-1 text-xs text-slate-500">From term: {autoMaturity}</p>
          )}
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 p-4">
        <div className="flex items-center justify-between">
          <span className="label mb-0">Profit at maturity</span>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={overridden} onChange={(e) => {
              setOverridden(e.target.checked);
              if (e.target.checked && !manualProfit) setManualProfit(String(estimate));
            }} />
            Enter manually
          </label>
        </div>
        {overridden ? (
          <>
            <MoneyInput className="input mt-2" value={manualProfit} onChange={setManualProfit} />
            <p className="mt-1 text-xs text-slate-500">Estimate: {formatMoney(estimate)}</p>
          </>
        ) : (
          <p className="mt-2 text-lg font-semibold">{formatMoney(estimate)}</p>
        )}
        {days > 0 && amount > 0 && rate > 0 && (
          <p className="mt-1 text-xs text-slate-500">
            {formatMoney(amount)} × {rate}% × {days} days ÷ {DAYS_PER_YEAR}
          </p>
        )}
        {toDate.totalDays > 0 && (
          <p className="mt-2 border-t border-slate-200 pt-2 text-sm text-slate-700">
            Profit to date:{" "}
            <span className="font-semibold text-emerald-700">{formatMoney(toDate.profit)}</span>
            <span className="text-xs text-slate-500">
              {" "}({toDate.matured ? "matured" : `${toDate.days}/${toDate.totalDays} days`})
            </span>
          </p>
        )}
      </div>

      <div>
        <label className="label" htmlFor="note">Note (optional)</label>
        <input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
