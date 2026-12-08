"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { bankKey, findKnownBank } from "@/lib/bankLogos";
import type { Bank } from "@/lib/types";
import { useT } from "@/lib/i18n";
import { BankLogo } from "./BankLogo";

/**
 * Searchable bank dropdown with logos.
 * Matches the bank's name, and for well-known Vietnamese banks also its code,
 * official name and common aliases ("vcb", "ngoai thuong"), accents optional.
 * `allLabel` adds a first option with value "" (e.g. "All banks").
 */
export function BankSelect({
  banks,
  value,
  onChange,
  id,
  allLabel,
  placeholder,
  className = "",
}: {
  banks: Bank[];
  value: string;
  onChange: (bankId: string) => void;
  id?: string;
  allLabel?: string;
  placeholder?: string;
  className?: string;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; maxHeight: number; up: boolean }>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  // Search keys per bank: its own name plus the known bank's names, if any.
  const keys = useMemo(
    () =>
      new Map(
        banks.map((b) => {
          const known = findKnownBank(b.name);
          const names = [b.name, ...(known ? [known.code, known.name, known.fullName, ...known.aliases] : [])];
          return [b.id, names.map(bankKey)];
        }),
      ),
    [banks],
  );

  const options = useMemo(() => {
    const q = bankKey(query);
    const plain = query.trim().toLowerCase();
    const matches = banks.filter(
      (b) => !query.trim() || keys.get(b.id)!.some((k) => k.includes(q)) || b.name.toLowerCase().includes(plain),
    );
    const list: { id: string; bank?: Bank }[] = matches.map((b) => ({ id: b.id, bank: b }));
    return allLabel && !query.trim() ? [{ id: "" }, ...list] : list;
  }, [banks, keys, query, allLabel]);

  const selected = banks.find((b) => b.id === value);

  // Fixed positioning so the list isn't clipped by scrolling dialogs.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 8;
      const above = r.top - 8;
      const up = below < 240 && above > below;
      setPos({
        left: r.left,
        top: up ? r.top - 4 : r.bottom + 4,
        width: Math.max(r.width, 240),
        maxHeight: Math.min(360, up ? above : below),
        up,
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the highlighted option visible.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function openList() {
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.id === value)));
    setOpen(true);
  }

  function choose(bankId: string) {
    onChange(bankId);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = options[active];
      if (o) choose(o.id);
    } else if (e.key === "Escape" || e.key === "Tab") {
      // Escape closes only the list, not a surrounding dialog.
      if (e.key === "Escape") e.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`input flex items-center gap-2 text-left ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            openList();
          }
        }}
      >
        {selected ? (
          <>
            <BankLogo name={selected.name} logoUrl={selected.logoUrl} size="sm" />
            <span className="min-w-0 flex-1 truncate">{selected.name}</span>
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-slate-500">{allLabel ?? placeholder ?? t("chooseBank")}</span>
        )}
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-slate-400" fill="currentColor" aria-hidden="true">
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
        </svg>
      </button>

      {open && pos && (
        <div
          ref={panelRef}
          className="fixed z-[60] flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
          style={{
            left: Math.min(pos.left, window.innerWidth - pos.width - 8),
            width: pos.width,
            maxHeight: pos.maxHeight,
            ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }),
          }}
        >
          <div className="border-b border-slate-100 p-2">
            <input
              className="input"
              type="search"
              placeholder={t("searchBank")}
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
            />
          </div>
          <ul ref={listRef} id={listId} role="listbox" className="flex-1 overflow-y-auto py-1">
            {options.length === 0 && <li className="px-3 py-3 text-center text-sm text-slate-500">{t("noBankMatch")}</li>}
            {options.map((o, i) => (
              <li
                key={o.id || "__all"}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={o.id === value}
                className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm ${
                  i === active ? "bg-slate-100" : ""
                } ${o.id === value ? "font-semibold" : ""}`}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(o.id)}
              >
                {o.bank ? (
                  <>
                    <BankLogo name={o.bank.name} logoUrl={o.bank.logoUrl} size="sm" />
                    <span className="min-w-0 flex-1 truncate">{o.bank.name}</span>
                  </>
                ) : (
                  <span className="flex-1 text-slate-600">{allLabel}</span>
                )}
                {o.id === value && <span className="text-slate-500">✓</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
