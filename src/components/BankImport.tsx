"use client";

import { useMemo, useState } from "react";
import { bankKey, findKnownBank, KNOWN_BANKS } from "@/lib/bankLogos";
import type { Bank, BankInput } from "@/lib/types";
import { useT } from "@/lib/i18n";
import { BankLogo } from "./BankLogo";

/**
 * Pick Vietnamese banks from the built-in list and add them in one go.
 * Banks you already have (by name, short name or alias) are shown as "Added".
 */
export function BankImport({
  existing,
  onSubmit,
  onCancel,
}: {
  existing: Bank[];
  onSubmit: (banks: BankInput[]) => Promise<void>;
  onCancel: () => void;
}) {
  const { t, tError } = useT();
  const [query, setQuery] = useState("");
  const [showOther, setShowOther] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Codes of known banks you already have.
  const added = useMemo(() => {
    const codes = new Set<string>();
    for (const b of existing) {
      const known = findKnownBank(b.name);
      if (known) codes.add(known.code);
    }
    return codes;
  }, [existing]);

  const available = KNOWN_BANKS.filter((b) => showOther || b.kind === "bank");
  const q = bankKey(query);
  const shown = available.filter(
    (b) =>
      !query.trim() ||
      [b.code, b.name, b.fullName, ...b.aliases].some((n) => bankKey(n).includes(q)) ||
      b.fullName.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const selectable = shown.filter((b) => !added.has(b.code));
  const allShownSelected = selectable.length > 0 && selectable.every((b) => selected.has(b.code));

  function toggle(code: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  function toggleAllShown() {
    setSelected((s) => {
      const next = new Set(s);
      for (const b of selectable) {
        if (allShownSelected) next.delete(b.code);
        else next.add(b.code);
      }
      return next;
    });
  }

  async function handleAdd() {
    const picks = KNOWN_BANKS.filter((b) => selected.has(b.code) && !added.has(b.code));
    if (picks.length === 0) return setError(t("eSelectOne"));
    setSaving(true);
    setError(null);
    try {
      // Logo comes from the built-in list (matched by name), so none is stored.
      await onSubmit(picks.map((b) => ({ name: b.name, logoUrl: "" })));
    } catch (err) {
      setError(tError(err));
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <input className="input" type="search" placeholder={t("importSearch")}
        value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="flex items-center gap-2 text-slate-700">
          <input type="checkbox" checked={allShownSelected} disabled={selectable.length === 0}
            onChange={toggleAllShown} />
          {t(query ? "selectAllShown" : "selectAll", { n: selectable.length })}
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          <input type="checkbox" checked={showOther} onChange={(e) => setShowOther(e.target.checked)} />
          {t("includeOther")}
        </label>
      </div>

      <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {shown.length === 0 && <li className="p-4 text-center text-sm text-slate-500">{t("noBankMatch")}</li>}
        {shown.map((b) => {
          const isAdded = added.has(b.code);
          return (
            <li key={b.code}>
              <label className={`flex items-center gap-3 px-3 py-2 ${isAdded ? "opacity-60" : "cursor-pointer hover:bg-slate-50"}`}>
                <input type="checkbox" disabled={isAdded} checked={isAdded || selected.has(b.code)}
                  onChange={() => toggle(b.code)} />
                <BankLogo name={b.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-900">{b.name}</span>
                  <span className="block truncate text-xs text-slate-500">{b.fullName}</span>
                </span>
                {isAdded && <span className="text-xs text-emerald-700">{t("added")}</span>}
              </label>
            </li>
          );
        })}
      </ul>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>{t("cancel")}</button>
        <button type="button" className="btn-primary" disabled={saving || selected.size === 0} onClick={handleAdd}>
          {saving ? t("adding") : selected.size === 1 ? t("addOneBank") : t("addNBanks", { n: selected.size })}
        </button>
      </div>
    </div>
  );
}
