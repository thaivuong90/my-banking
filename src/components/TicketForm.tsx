"use client";

import { useState } from "react";
import { DateInput } from "./DateInput";
import { useT } from "@/lib/i18n";
import { STATIONS, stationName, weekday, type Station } from "@/lib/lottery";
import type { LotteryTicket, LotteryTicketInput } from "@/lib/types";

export function TicketForm({
  initial,
  defaultDate,
  stationsOn,
  onSubmit,
  onCancel,
}: {
  initial?: LotteryTicket;
  defaultDate: string;
  /** The stations drawing on a date: from the results when known, else the usual schedule. */
  stationsOn: (date: string) => Station[];
  onSubmit: (input: LotteryTicketInput) => Promise<void>;
  onCancel: () => void;
}) {
  const { t, tError } = useT();
  const [drawDate, setDrawDate] = useState(initial?.drawDate ?? defaultDate);
  const [province, setProvince] = useState(initial?.province ?? "");
  const [number, setNumber] = useState(initial?.number ?? "");
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 1));
  const [note, setNote] = useState(initial?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dayStations = drawDate ? stationsOn(drawDate) : [];
  const dayCodes = new Set(dayStations.map((s) => s.code));
  const others = STATIONS.filter((s) => !dayCodes.has(s.code));
  // An edited ticket keeps its station even if it's no longer in any list.
  const known = dayCodes.has(province) || others.some((s) => s.code === province);
  // Picking another day clears a station that doesn't draw on it.
  const [prevDate, setPrevDate] = useState(drawDate);
  if (drawDate !== prevDate) {
    setPrevDate(drawDate);
    if (province && !dayCodes.has(province)) setProvince("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const qty = Number(quantity);
    if (!drawDate) return setError(t("eDrawDate"));
    if (!province) return setError(t("eStation"));
    if (!/^\d{6}$/.test(number)) return setError(t("eTicketNumber"));
    if (!Number.isInteger(qty) || qty < 1 || qty > 1000) return setError(t("eQuantity"));
    setError(null);
    setSaving(true);
    try {
      const name = [...dayStations, ...STATIONS].find((s) => s.code === province)?.name
        ?? initial?.provinceName ?? stationName(province);
      await onSubmit({ drawDate, province, provinceName: name, number, quantity: qty, note: note.trim() });
    } catch (err) {
      setError(tError(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="t-date">{t("drawDate")}</label>
          <DateInput id="t-date" value={drawDate} onChange={setDrawDate} />
        </div>
        <div>
          <label className="label" htmlFor="t-station">{t("station")}</label>
          <select id="t-station" className="input" value={province} onChange={(e) => setProvince(e.target.value)}>
            <option value="">—</option>
            {dayStations.length > 0 && (
              <optgroup label={t("scheduledStations", { day: t(`wd${weekday(drawDate)}` as "wd0") })}>
                {dayStations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              </optgroup>
            )}
            <optgroup label={t("otherStations")}>
              {others.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              {province && !known && <option value={province}>{initial?.provinceName ?? province}</option>}
            </optgroup>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-4">
        <div>
          <label className="label" htmlFor="t-number">{t("ticketNumber")}</label>
          <input
            id="t-number"
            className="input font-mono text-lg tracking-[0.3em]"
            inputMode="numeric"
            autoComplete="off"
            placeholder="000000"
            maxLength={6}
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
        </div>
        <div className="w-24">
          <label className="label" htmlFor="t-qty">{t("quantity")}</label>
          <input id="t-qty" className="input" type="number" min={1} max={1000} step={1}
            value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="t-note">{t("fNote")}</label>
        <input id="t-note" className="input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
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
