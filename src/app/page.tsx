"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AccountForm } from "@/components/AccountForm";
import { useApp } from "@/components/AppProvider";
import { BankLogo } from "@/components/BankLogo";
import { BankSelect } from "@/components/BankSelect";
import { DateInput } from "@/components/DateInput";
import { MaturityTag } from "@/components/MaturityBell";
import { Modal } from "@/components/Modal";
import { createAccount, deleteAccount, updateAccount } from "@/lib/data";
import {
  accountMaturity,
  ALERT_DAYS_AFTER,
  ALERT_DAYS_AHEAD,
  dayDiff,
  formatMoney,
  localToday,
  normalizeNumber,
  profitToDate,
} from "@/lib/profit";
import { formatDate, useT } from "@/lib/i18n";
import type { Account } from "@/lib/types";

/** Owner filter value for accounts that are your own (no holder name). */
const ME = "__me__";

export default function Page() {
  // useSearchParams needs a Suspense boundary in a static export.
  return (
    <Suspense>
      <AccountsPage />
    </Suspense>
  );
}

function AccountsPage() {
  const { user, banks, accounts, notifications, loading, error } = useApp();
  const { t, tError } = useT();
  const [editing, setEditing] = useState<Account | "new" | null>(null);
  const [bankFilter, setBankFilter] = useState("");
  const [holderFilter, setHolderFilter] = useState("");
  const [search, setSearch] = useState("");
  const [startFrom, setStartFrom] = useState("");
  const [startTo, setStartTo] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  // Banks opened or closed by hand. Untouched banks start closed, or open while filtering
  // (so a search, e.g. from the bell, shows its results straight away).
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const filtering = !!(bankFilter || holderFilter || search || startFrom || startTo);

  // Opened from the bell (/?search=NUMBER): show just that account, then tidy the URL
  // so tapping the same account again works.
  const router = useRouter();
  const urlSearch = useSearchParams().get("search");
  const [appliedUrlSearch, setAppliedUrlSearch] = useState<string | null>(null);
  if (urlSearch !== appliedUrlSearch) {
    setAppliedUrlSearch(urlSearch);
    if (urlSearch !== null) {
      setBankFilter("");
      setHolderFilter("");
      setStartFrom("");
      setStartTo("");
      setSearch(urlSearch);
    }
  }
  useEffect(() => {
    if (urlSearch !== null) router.replace("/", { scroll: false });
  }, [urlSearch, router]);

  function clearFilters() {
    setBankFilter("");
    setHolderFilter("");
    setSearch("");
    setStartFrom("");
    setStartTo("");
  }

  const bankName = useMemo(
    () => Object.fromEntries(banks.map((b) => [b.id, b.name])),
    [banks],
  );
  const bankLogo = useMemo(
    () => Object.fromEntries(banks.map((b) => [b.id, b.logoUrl])),
    [banks],
  );
  const holderNames = useMemo(
    () =>
      [...new Set(accounts.map((a) => a.holderName).filter((n): n is string => !!n))].sort(
        (x, y) => x.localeCompare(y),
      ),
    [accounts],
  );
  const searchKey = normalizeNumber(search);
  const visible = accounts.filter(
    (a) =>
      (!searchKey || normalizeNumber(a.accountNumber).includes(searchKey)) &&
      (!bankFilter || a.bankId === bankFilter) &&
      (!holderFilter ||
        (holderFilter === ME ? !a.holderName : a.holderName === holderFilter)) &&
      (!startFrom || a.startDate >= startFrom) &&
      (!startTo || a.startDate <= startTo),
  );
  const today = localToday();
  const totals = visible.reduce(
    (t, a) => ({
      principal: t.principal + a.originalAmount,
      profit: t.profit + a.profitAmount,
      earned: t.earned + profitToDate(a, today).profit,
    }),
    { principal: 0, profit: 0, earned: 0 },
  );

  // One group per bank that has (matching) accounts, by bank name; accounts by maturity.
  const byBank = new Map<string, Account[]>();
  for (const a of visible) byBank.set(a.bankId, [...(byBank.get(a.bankId) ?? []), a]);
  const groups = [...byBank]
    .map(([bankId, list]) => ({
      bankId,
      accounts: list.sort((x, y) => accountMaturity(x).localeCompare(accountMaturity(y))),
    }))
    .sort((x, y) => (bankName[x.bankId] ?? "").localeCompare(bankName[y.bankId] ?? ""));
  const isOpen = (bankId: string) => opened[bankId] ?? filtering;
  const toggle = (bankId: string) => setOpened((o) => ({ ...o, [bankId]: !isOpen(bankId) }));
  const allOpen = groups.length > 0 && groups.every((g) => isOpen(g.bankId));
  const setAllOpen = (open: boolean) =>
    setOpened(Object.fromEntries(groups.map((g) => [g.bankId, open])));

  async function handleDelete(account: Account) {
    if (!confirm(t("confirmDeleteAccount", { bank: bankName[account.bankId] ?? t("unknownBank") }))) return;
    setActionError(null);
    try {
      await deleteAccount(
        account.id,
        notifications.filter((n) => n.id.startsWith(`${account.id}_`)).map((n) => n.id),
      );
    } catch (e) {
      setActionError(tError(e));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">{t("accountsTitle")}</h1>
        <button className="btn-primary" disabled={banks.length === 0} onClick={() => setEditing("new")}>
          {t("addAccount")}
        </button>
      </div>

      <div className="card grid grid-cols-2 gap-3 p-4 lg:grid-cols-5 [&>*]:min-w-0">
        <div className="col-span-2 lg:col-span-1">
          <label className="label" htmlFor="search">{t("accountNumber")}</label>
          <input id="search" type="search" inputMode="numeric" className="input" placeholder={t("searchPlaceholder")}
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="f-bank">{t("bank")}</label>
          <BankSelect id="f-bank" banks={banks} value={bankFilter} onChange={setBankFilter} allLabel={t("allBanks")} />
        </div>
        <div>
          <label className="label" htmlFor="f-owner">{t("owner")}</label>
          <select id="f-owner" className="input" value={holderFilter} onChange={(e) => setHolderFilter(e.target.value)}>
            <option value="">{t("allOwners")}</option>
            <option value={ME}>{t("me")}</option>
            {holderNames.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-from">{t("startFrom")}</label>
          <DateInput id="f-from" max={startTo || undefined}
            value={startFrom} onChange={setStartFrom} />
        </div>
        <div>
          <label className="label" htmlFor="f-to">{t("startTo")}</label>
          <DateInput id="f-to" min={startFrom || undefined}
            value={startTo} onChange={setStartTo} />
        </div>
        {filtering && (
          <div className="col-span-2 flex items-center justify-between text-sm text-slate-500 lg:col-span-5">
            <span>{t("showingOf", { shown: visible.length, total: accounts.length })}</span>
            <button className="underline" onClick={clearFilters}>{t("clearFilters")}</button>
          </div>
        )}
      </div>

      {(error || actionError) && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError ?? error}</p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 [&>*]:min-w-0">
        <Stat
          label={t("statAccounts")}
          value={filtering ? `${visible.length} / ${accounts.length}` : String(accounts.length)}
        />
        <Stat label={t("statPrincipal")} value={formatMoney(totals.principal)} />
        <Stat
          label={t("statProfitToDate")}
          value={formatMoney(totals.earned)}
          sub={t("statProfitSub", { amount: formatMoney(totals.profit) })}
        />
        <Stat label={t("statAtMaturity")} value={formatMoney(totals.principal + totals.profit)} />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-slate-500">{t("loading")}</p>
        ) : banks.length === 0 ? (
          <p className="p-6 text-slate-500">
            {t("addBankFirstBefore")}
            <Link href="/banks/" className="underline">{t("navBanks")}</Link>
            {t("addBankFirstAfter")}
          </p>
        ) : visible.length === 0 ? (
          <p className="p-6 text-slate-500">
            {accounts.length === 0 ? t("noAccounts") : t("noMatch")}
          </p>
        ) : (
          <>
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 text-sm text-slate-500">
            <span>{t("accountsCount", { n: visible.length })}</span>
            <button className="underline" onClick={() => setAllOpen(!allOpen)}>
              {allOpen ? t("collapseAll") : t("expandAll")}
            </button>
          </div>
          <ul className="divide-y divide-slate-200">
            {groups.map((g) => (
              <BankGroup
                key={g.bankId}
                name={bankName[g.bankId] ?? t("unknownBank")}
                logoUrl={bankLogo[g.bankId]}
                accounts={g.accounts}
                today={today}
                open={isOpen(g.bankId)}
                onToggle={() => toggle(g.bankId)}
                onEdit={setEditing}
                onDelete={handleDelete}
              />
            ))}
          </ul>
          </>
        )}
      </div>

      {editing && (
        <Modal
          title={editing === "new" ? t("addAccountTitle") : t("editAccountTitle")}
          onClose={() => setEditing(null)}
        >
          <AccountForm
            initial={editing === "new" ? undefined : editing}
            banks={banks}
            accounts={accounts}
            holderNames={holderNames}
            onCancel={() => setEditing(null)}
            onSubmit={async (input) => {
              if (editing === "new") await createAccount(user.uid, input);
              else await updateAccount(editing.id, input);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

/** A bank row with its totals; tapping it slides its accounts open or closed. */
function BankGroup({
  name,
  logoUrl,
  accounts,
  today,
  open,
  onToggle,
  onEdit,
  onDelete,
}: {
  name: string;
  logoUrl?: string;
  accounts: Account[];
  today: string;
  open: boolean;
  onToggle: () => void;
  onEdit: (a: Account) => void;
  onDelete: (a: Account) => void;
}) {
  const { t } = useT();
  const principal = accounts.reduce((s, a) => s + a.originalAmount, 0);
  const earned = accounts.reduce((s, a) => s + profitToDate(a, today).profit, 0);
  const dueSoon = accounts.filter((a) => {
    const m = accountMaturity(a);
    if (!m) return false;
    const d = dayDiff(today, m);
    return d <= ALERT_DAYS_AHEAD && d >= -ALERT_DAYS_AFTER;
  }).length;

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
      >
        <BankLogo name={name} logoUrl={logoUrl} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{name}</p>
          <p className="text-xs text-slate-500">
            {t("accountsCount", { n: accounts.length })}
            {dueSoon > 0 && (
              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                {t("dueSoonCount", { n: dueSoon })}
              </span>
            )}
          </p>
        </div>
        <div className="text-right tabular-nums">
          <p className="font-semibold">{formatMoney(principal)}</p>
          <p className="text-xs text-emerald-700">+{formatMoney(earned)}</p>
        </div>
        <svg
          viewBox="0 0 20 20"
          className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="currentColor"
          aria-hidden
        >
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
        </svg>
      </button>

      {/* Slides open: the grid row grows from 0fr to 1fr. */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="border-t border-slate-100 bg-slate-50/60">
            {/* Phones: one card per account */}
            <ul className="divide-y divide-slate-100 sm:hidden">
              {accounts.map((a) => (
                <li key={a.id} className="space-y-2 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-medium tabular-nums">
                      #{a.accountNumber}
                      <HolderBadge name={a.holderName} />
                    </p>
                    <p className="text-sm text-slate-500">
                      {a.interestRate}% · {t("monthsShort", { n: a.termMonths })}
                    </p>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-lg font-semibold tabular-nums">{formatMoney(a.originalAmount)}</p>
                    <ProfitCell account={a} today={today} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatDate(a.startDate)} → {formatDate(accountMaturity(a))}
                    {a.note && ` · ${a.note}`}
                  </p>
                  <MaturityTag maturity={accountMaturity(a)} today={today} />
                  <div className="flex gap-2 pt-1">
                    <button className="btn-secondary flex-1" onClick={() => onEdit(a)}>{t("edit")}</button>
                    <button className="btn-danger flex-1" onClick={() => onDelete(a)}>{t("delete")}</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 text-left text-slate-500">
                  <tr>
                    <th className="p-3 font-medium">{t("accountNumber")}</th>
                    <th className="p-3 font-medium">{t("owner")}</th>
                    <th className="p-3 text-right font-medium">{t("colOriginal")}</th>
                    <th className="p-3 text-right font-medium">{t("colRate")}</th>
                    <th className="p-3 font-medium">{t("colTerm")}</th>
                    <th className="p-3 font-medium">{t("colDates")}</th>
                    <th className="p-3 text-right font-medium">{t("colProfit")}</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="p-3">
                        <p className="font-medium tabular-nums">#{a.accountNumber}</p>
                        {a.note && <p className="text-xs text-slate-500">{a.note}</p>}
                      </td>
                      <td className="p-3">
                        <HolderBadge name={a.holderName} />
                      </td>
                      <td className="p-3 text-right tabular-nums">{formatMoney(a.originalAmount)}</td>
                      <td className="p-3 text-right tabular-nums">{a.interestRate}%</td>
                      <td className="p-3 whitespace-nowrap">{t("monthsShort", { n: a.termMonths })}</td>
                      <td className="p-3 whitespace-nowrap tabular-nums">
                        <p>
                          {formatDate(a.startDate)} → {formatDate(accountMaturity(a))}
                        </p>
                        <MaturityTag maturity={accountMaturity(a)} today={today} className="mt-1 block w-fit" />
                      </td>
                      <td className="p-3 text-right tabular-nums">
                        <ProfitCell account={a} today={today} />
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-2">
                          <button className="btn-secondary" onClick={() => onEdit(a)}>{t("edit")}</button>
                          <button className="btn-danger" onClick={() => onDelete(a)}>{t("delete")}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{sub}</p>}
    </div>
  );
}

/** Profit earned up to today, with the profit at maturity underneath. */
function ProfitCell({ account: a, today }: { account: Account; today: string }) {
  const { t } = useT();
  const { profit, days, totalDays, matured } = profitToDate(a, today);
  return (
    <div className="text-right tabular-nums">
      <p className="font-medium text-emerald-700">+{formatMoney(profit)}</p>
      <p className="text-xs text-slate-500">
        {matured ? t("matured") : t("daysProgress", { days, total: totalDays })}
        {" · "}
        {formatMoney(a.profitAmount)}
        {a.profitOverridden && <span title={t("enteredManually")}> ✎</span>}
      </p>
    </div>
  );
}

/** "Me" for your own accounts, otherwise the real owner's name. */
function HolderBadge({ name, className = "" }: { name?: string; className?: string }) {
  const { t } = useT();
  const colors = name ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-600";
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 align-middle text-xs font-normal ${colors} ${className}`}
    >
      {name || t("me")}
    </span>
  );
}
