"use client";

import { useLayoutEffect, useRef } from "react";
import { groupDigits } from "@/lib/profit";

/**
 * Whole-number money input shown as 100.000.000 while typing.
 * `value` / `onChange` use the plain digit string ("100000000").
 */
export function MoneyInput({
  value,
  onChange,
  id,
  className = "input",
}: {
  value: string;
  onChange: (digits: string) => void;
  id?: string;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // Digits to the left of the caret, so the caret can be restored after reformatting.
  const caretDigits = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const n = caretDigits.current;
    if (!el || n === null || document.activeElement !== el) return;
    let pos = 0;
    for (let seen = 0; pos < el.value.length && seen < n; pos++) {
      if (/\d/.test(el.value[pos])) seen++;
    }
    el.setSelectionRange(pos, pos);
    caretDigits.current = null;
  }, [value]);

  return (
    <input
      ref={ref}
      id={id}
      className={className}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={groupDigits(value)}
      onChange={(e) => {
        const raw = e.target.value;
        const caret = e.target.selectionStart ?? raw.length;
        caretDigits.current = raw.slice(0, caret).replace(/\D/g, "").length;
        // Drop non-digits and leading zeros ("0" stays "0").
        onChange(raw.replace(/\D/g, "").replace(/^0+(?=\d)/, ""));
      }}
    />
  );
}
