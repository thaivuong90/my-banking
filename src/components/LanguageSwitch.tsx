"use client";

import { LANGS, useT } from "@/lib/i18n";

/** EN | VI toggle. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useT();
  return (
    <div
      role="group"
      aria-label={t("language")}
      className={`inline-flex shrink-0 rounded-md border border-slate-300 p-0.5 text-xs font-medium ${className}`}
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          className={`rounded px-1.5 py-0.5 ${lang === l ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          onClick={() => setLang(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
