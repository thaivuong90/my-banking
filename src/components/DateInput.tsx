"use client";

import { useRef, useState } from "react";
import { formatDate } from "@/lib/i18n";

/** "12032026" or "12/03/2026" → "2026-03-12"; "" when incomplete or not a real date. */
function toIso(text: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return "";
  const [, d, mo, y] = m;
  const date = new Date(Date.UTC(+y, +mo - 1, +d));
  if (date.getUTCFullYear() !== +y || date.getUTCMonth() !== +mo - 1 || date.getUTCDate() !== +d) return "";
  return `${y}-${mo}-${d}`;
}

/** Keeps the digits and puts the slashes back: "1203" → "12/03". */
function mask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean);
  return parts.join("/");
}

/**
 * A date field that always shows DD/MM/YYYY, whatever the browser's language.
 * `value` and `onChange` use YYYY-MM-DD ("" when empty), like `<input type="date">`.
 * The calendar button opens the browser's own date picker.
 */
export function DateInput({
  id,
  value,
  onChange,
  min,
  max,
}: {
  id?: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
}) {
  const [text, setText] = useState(() => formatDate(value));
  const [prevValue, setPrevValue] = useState(value);
  const picker = useRef<HTMLInputElement>(null);

  // Follow changes made from outside (reset, picker, filters cleared).
  if (value !== prevValue) {
    setPrevValue(value);
    if (value !== toIso(text)) setText(formatDate(value));
  }

  const outOfRange = !!value && ((!!min && value < min) || (!!max && value > max));
  const invalid = (text.length === 10 && !toIso(text)) || outOfRange;

  function openPicker() {
    const el = picker.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  }

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="DD/MM/YYYY"
        className={`input pr-10 ${invalid ? "border-red-400 focus:border-red-500" : ""}`}
        aria-invalid={invalid || undefined}
        value={text}
        onChange={(e) => {
          const next = mask(e.target.value);
          setText(next);
          const iso = toIso(next);
          if (iso !== value) onChange(iso);
        }}
      />
      <button
        type="button"
        onClick={openPicker}
        aria-label="Calendar"
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-700"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>
      <input
        ref={picker}
        type="date"
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
