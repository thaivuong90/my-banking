"use client";

import { useRef, useState } from "react";
import { knownBankLogo } from "@/lib/bankLogos";
import { fileToLogoDataUrl, isValidLogo } from "@/lib/image";
import type { Bank, BankInput } from "@/lib/types";
import { BankLogo } from "./BankLogo";

type LogoSource = "file" | "url";

export function BankForm({
  initial,
  existingNames,
  onSubmit,
  onCancel,
}: {
  initial?: Bank;
  existingNames: string[];
  onSubmit: (input: BankInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const initialLogo = initial?.logoUrl ?? "";
  const [logo, setLogo] = useState(initialLogo);
  const [source, setSource] = useState<LogoSource>(initialLogo.startsWith("https://") ? "url" : "file");
  const [urlText, setUrlText] = useState(initialLogo.startsWith("https://") ? initialLogo : "");
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      setLogo(await fileToLogoDataUrl(file));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProcessing(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function handleUrl(value: string) {
    setUrlText(value);
    const v = value.trim();
    setLogo(v && isValidLogo(v) ? v : "");
  }

  function removeLogo() {
    setLogo("");
    setUrlText("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError("Bank name is required.");
    const duplicate = existingNames.some(
      (n) => n.toLowerCase() === trimmed.toLowerCase() && n !== initial?.name,
    );
    if (duplicate) return setError("A bank with this name already exists.");
    if (source === "url" && urlText.trim() && !isValidLogo(urlText.trim())) {
      return setError("The logo URL must start with https://");
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ name: trimmed, logoUrl: logo });
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="bank-name">Bank name</label>
        <input
          id="bank-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>

      <div>
        <span className="label">Logo (optional)</span>
        <div className="flex items-start gap-4">
          <BankLogo name={name || "?"} logoUrl={logo} size="lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex rounded-md border border-slate-300 p-0.5 text-sm" role="tablist">
              {(["file", "url"] as const).map((s) => (
                <button key={s} type="button" role="tab" aria-selected={source === s}
                  className={`rounded px-3 py-1 ${source === s ? "bg-slate-900 text-white" : "text-slate-600"}`}
                  onClick={() => setSource(s)}>
                  {s === "file" ? "Upload file" : "From URL"}
                </button>
              ))}
            </div>

            {source === "file" ? (
              <div>
                <input ref={fileInput} type="file" accept="image/*" className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])} />
                <button type="button" className="btn-secondary" disabled={processing}
                  onClick={() => fileInput.current?.click()}>
                  {processing ? "Processing…" : "Choose image…"}
                </button>
                <p className="mt-1 text-xs text-slate-500">PNG, JPG, WebP or SVG. Resized to 128 px.</p>
              </div>
            ) : (
              <div>
                <input className="input" type="url" inputMode="url" placeholder="https://…/logo.png"
                  value={urlText} onChange={(e) => handleUrl(e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">
                  Link to an image. If the website removes it, the bank&apos;s initials show instead.
                </p>
              </div>
            )}

            {logo ? (
              <button type="button" className="text-xs text-red-600 underline" onClick={removeLogo}>
                Remove logo
              </button>
            ) : (
              knownBankLogo(name) && (
                <p className="text-xs text-emerald-700">
                  Using the built-in logo for this bank. Upload or link one to replace it.
                </p>
              )
            )}
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving || processing}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
