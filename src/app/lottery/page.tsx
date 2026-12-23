"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Modal } from "@/components/Modal";
import { TicketForm } from "@/components/TicketForm";
import {
  createTicket,
  deleteTicket,
  subscribeLotteryResults,
  subscribeTickets,
  updateTicket,
} from "@/lib/data";
import { formatDate, useT } from "@/lib/i18n";
import {
  addDays,
  checkTicket,
  PRIZE_LABEL,
  resultId,
  SCHEDULE,
  scheduledStations,
  STATIONS,
  TIER_SHORT,
  TIERS,
  totalWon,
  weekday,
  type LotteryResult,
  type Station,
  type Win,
} from "@/lib/lottery";
import { formatMoney, localToday } from "@/lib/profit";
import type { LotteryTicket } from "@/lib/types";

/** Days shown in the results tab: today and the 6 before. */
const RESULT_DAYS = 7;
/** The "won" total counts tickets drawn this many days back. */
const WON_DAYS = 30;
/** Results loaded at least this far back: 5 draws per station (jobs/lottery-check.mts keeps as many). */
const HISTORY_DAYS = 35;

type Status =
  | { kind: "upcoming" }
  | { kind: "pending" }
  | { kind: "checked"; wins: Win[]; won: number };

function statusOf(t: LotteryTicket, result: LotteryResult | undefined, today: string): Status {
  if (result) {
    const wins = checkTicket(t.number, result.prizes);
    return { kind: "checked", wins, won: totalWon(wins, t.quantity) };
  }
  return { kind: t.drawDate > today ? "upcoming" : "pending" };
}

export default function LotteryPage() {
  const { user } = useApp();
  const { t, lang, tError } = useT();
  const today = localToday();
  const [tab, setTab] = useState<"tickets" | "results">("tickets");
  const [tickets, setTickets] = useState<LotteryTicket[]>([]);
  const [results, setResults] = useState<LotteryResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LotteryTicket | "new" | null>(null);
  const [day, setDay] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeTickets(
        user.uid,
        (list) => {
          setTickets(list);
          setLoading(false);
        },
        (e) => setError(e.message),
      ),
    [user.uid],
  );

  // Results from the oldest ticket (or HISTORY_DAYS back), whichever is earlier.
  const oldest = tickets.reduce((min, tk) => (tk.drawDate < min ? tk.drawDate : min), addDays(today, -HISTORY_DAYS));
  useEffect(() => subscribeLotteryResults(oldest, setResults, (e) => setError(e.message)), [oldest]);

  const resultById = useMemo(() => new Map(results.map((r) => [r.id, r])), [results]);
  const resultsOn = (date: string) =>
    results
      .filter((r) => r.date === date)
      .sort((x, y) => {
        const order = SCHEDULE[weekday(date)] ?? [];
        const ix = order.indexOf(x.province);
        const iy = order.indexOf(y.province);
        return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy) || x.name.localeCompare(y.name);
      });
  const stationsOn = (date: string): Station[] => {
    const found = resultsOn(date);
    return found.length ? found.map((r) => ({ code: r.province, name: r.name })) : scheduledStations(date);
  };

  const checked = tickets.map((tk) => ({
    ticket: tk,
    status: statusOf(tk, resultById.get(resultId(tk.drawDate, tk.province)), today),
  }));
  const waiting = checked.filter((c) => c.status.kind !== "checked").length;
  const wonRecently = checked.reduce(
    (s, c) => s + (c.status.kind === "checked" && c.ticket.drawDate >= addDays(today, -WON_DAYS) ? c.status.won : 0),
    0,
  );

  const days = Array.from({ length: RESULT_DAYS }, (_, i) => addDays(today, -i));
  // Until a day is picked: the latest day that has results.
  const shownDay = day ?? days.find((d) => results.some((r) => r.date === d)) ?? today;
  // "By station": every station known (schedule + results), and its latest draws.
  const [view, setView] = useState<"day" | "station">("day");
  const [station, setStation] = useState<string | null>(null);
  const stationOptions = [
    ...new Map([
      ...STATIONS.map((s) => [s.code, s.name] as const),
      ...results.map((r) => [r.province, r.name] as const),
    ]),
  ]
    .map(([code, name]) => ({ code, name }))
    .sort((x, y) => x.name.localeCompare(y.name, "vi"));
  const shownStation = station ?? SCHEDULE[weekday(today)]?.[0] ?? STATIONS[0].code;
  const stationResults = results
    .filter((r) => r.province === shownStation && r.date >= addDays(today, -HISTORY_DAYS))
    .sort((x, y) => y.date.localeCompare(x.date))
    .slice(0, 5);

  const dayLabel = (d: string) =>
    d === today ? t("today") : d === addDays(today, -1) ? t("yesterday") : t(`wd${weekday(d)}` as "wd0");

  async function handleDelete(tk: LotteryTicket) {
    if (!confirm(t("confirmDeleteTicket", { number: tk.number, station: tk.provinceName }))) return;
    try {
      await deleteTicket(tk.id);
    } catch (e) {
      setError(tError(e));
    }
  }

  // Tickets grouped by draw day, newest first.
  const byDay = new Map<string, typeof checked>();
  for (const c of checked) byDay.set(c.ticket.drawDate, [...(byDay.get(c.ticket.drawDate) ?? []), c]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">{t("lotteryTitle")}</h1>
        <button className="btn-primary" onClick={() => setEditing("new")}>{t("addTicket")}</button>
      </div>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex gap-1 rounded-lg bg-slate-200/60 p-1 text-sm" role="tablist">
        {(["tickets", "results"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            className={`flex-1 rounded-md px-3 py-1.5 font-medium ${tab === k ? "bg-white shadow-sm" : "text-slate-600"}`}
            onClick={() => setTab(k)}
          >
            {t(k === "tickets" ? "tabTickets" : "tabResults")}
          </button>
        ))}
      </div>

      {tab === "tickets" ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={t("statTickets")} value={String(tickets.length)} />
            <Stat label={t("statWaiting")} value={String(waiting)} />
            <Stat label={t("statWon")} value={formatMoney(wonRecently)} accent={wonRecently > 0} />
          </div>

          {loading ? (
            <p className="card p-6 text-slate-500">{t("loading")}</p>
          ) : tickets.length === 0 ? (
            <p className="card p-6 text-slate-500">{t("noTickets")}</p>
          ) : (
            [...byDay].map(([date, list]) => (
              <section key={date} className="card overflow-hidden">
                <h2 className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-600">
                  {t(`wd${weekday(date)}` as "wd0")}, {formatDate(date)}
                </h2>
                <ul className="divide-y divide-slate-100">
                  {list.map(({ ticket: tk, status }) => (
                    <li key={tk.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-mono text-lg font-semibold tracking-widest">{tk.number}</span>
                          <span className="text-sm text-slate-600">{tk.provinceName}</span>
                          {tk.quantity > 1 && <span className="text-sm text-slate-500">× {tk.quantity}</span>}
                        </p>
                        {tk.note && <p className="text-sm text-slate-500">{tk.note}</p>}
                        {status.kind === "checked" && status.wins.length > 0 && (
                          <p className="text-sm text-emerald-700">
                            {status.wins.map((w) => PRIZE_LABEL[lang][w.kind]).join(", ")}
                          </p>
                        )}
                      </div>
                      <StatusPill status={status} />
                      <div className="flex gap-2">
                        <button className="btn-secondary" onClick={() => setEditing(tk)}>{t("edit")}</button>
                        <button className="btn-danger" onClick={() => handleDelete(tk)}>{t("delete")}</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-sm">
              {(["day", "station"] as const).map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  className={`rounded px-3 py-1 ${view === v ? "bg-slate-900 text-white" : "text-slate-600"}`}
                  onClick={() => setView(v)}
                >
                  {t(v === "day" ? "viewByDay" : "viewByStation")}
                </button>
              ))}
            </div>
            {view === "station" && (
              <select
                className="input w-auto min-w-44 flex-1 sm:flex-none"
                aria-label={t("station")}
                value={shownStation}
                onChange={(e) => setStation(e.target.value)}
              >
                {stationOptions.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
            )}
          </div>

          {view === "station" ? (
            <ResultsTable
              results={stationResults}
              tickets={tickets.filter((tk) => stationResults.some((r) => r.id === resultId(tk.drawDate, tk.province)))}
              heading={(r) => (
                <>
                  <span className="block">{formatDate(r.date).slice(0, 5)}</span>
                  <span className="block text-xs font-normal text-slate-500">{t(`wd${weekday(r.date)}` as "wd0")}</span>
                </>
              )}
              empty={t("noStationResults")}
            />
          ) : (
          <>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {days.map((d) => (
              <button
                key={d}
                onClick={() => setDay(d)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-center text-sm ${
                  d === shownDay ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                <span className="block font-medium">{dayLabel(d)}</span>
                <span className={`block text-xs ${d === shownDay ? "text-slate-300" : "text-slate-500"}`}>
                  {formatDate(d).slice(0, 5)}
                </span>
              </button>
            ))}
          </div>
          <ResultsTable
            results={resultsOn(shownDay)}
            tickets={tickets.filter((tk) => tk.drawDate === shownDay)}
            empty={t("noResults")}
          />
          </>
          )}
        </>
      )}

      {editing && (
        <Modal title={editing === "new" ? t("addTicket") : t("editTicket")} onClose={() => setEditing(null)}>
          <TicketForm
            initial={editing === "new" ? undefined : editing}
            defaultDate={tab === "results" ? shownDay : today}
            stationsOn={stationsOn}
            onCancel={() => setEditing(null)}
            onSubmit={async (input) => {
              if (editing === "new") await createTicket(user.uid, input);
              else await updateTicket(editing.id, input);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 truncate text-lg font-semibold ${accent ? "text-emerald-700" : ""}`}>{value}</p>
    </div>
  );
}

function StatusPill({ status }: { status: Status }) {
  const { t } = useT();
  const [text, style] =
    status.kind === "upcoming"
      ? [t("statusUpcoming"), "bg-slate-100 text-slate-600"]
      : status.kind === "pending"
        ? [t("statusPending"), "bg-amber-50 text-amber-700"]
        : status.won > 0
          ? [t("statusWon", { amount: formatMoney(status.won) }), "bg-emerald-50 text-emerald-700 font-semibold"]
          : [t("statusNoWin"), "bg-slate-100 text-slate-500"];
  return <span className={`rounded-full px-2.5 py-1 text-xs ${style}`}>{text}</span>;
}

/**
 * Classic results table: one column per result (a station on a day, or one
 * station's draws), prizes from G8 down to ĐB. `tickets` are those drawn in
 * these results; the numbers they win are highlighted.
 */
function ResultsTable({
  results,
  tickets,
  heading = (r) => r.name,
  empty,
}: {
  results: LotteryResult[];
  tickets: LotteryTicket[];
  heading?: (r: LotteryResult) => React.ReactNode;
  empty: string;
}) {
  const { t, lang } = useT();
  if (results.length === 0) return <p className="card p-6 text-slate-500">{empty}</p>;

  // One station over several days: tickets are told apart by date, not station.
  const multiDay = new Set(results.map((r) => r.date)).size > 1;
  // Winning numbers per result, to highlight them.
  const hits = new Map<string, Set<string>>();
  const ticketRows = tickets.map((tk) => {
    const id = resultId(tk.drawDate, tk.province);
    const r = results.find((x) => x.id === id);
    const wins = r ? checkTicket(tk.number, r.prizes) : [];
    const set = hits.get(id) ?? new Set<string>();
    for (const w of wins) set.add(w.number);
    hits.set(id, set);
    return { tk, wins, won: totalWon(wins, tk.quantity), checked: !!r };
  });

  return (
    <div className="space-y-4">
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[20rem] table-fixed border-collapse text-center text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="w-10 border-b border-slate-200 py-2 text-xs font-medium text-slate-500" />
              {results.map((r) => (
                <th key={r.id} className="border-b border-l border-slate-200 px-1 py-2 font-semibold">{heading(r)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...TIERS].reverse().map((tier) => (
              <tr key={tier} className={tier === "g8" || tier === "db" ? "bg-rose-50/40" : ""}>
                <th className="border-t border-slate-100 py-1.5 text-xs font-medium text-slate-500">{TIER_SHORT[tier]}</th>
                {results.map((r) => (
                  <td key={r.id} className="border-l border-t border-slate-100 px-1 py-1.5">
                    {r.prizes[tier].map((n, i) => {
                      const hit = hits.get(r.id)?.has(n);
                      return (
                        <span
                          key={i}
                          className={`block font-mono tabular-nums ${
                            tier === "db" ? "text-base font-bold text-rose-600" : tier === "g8" ? "font-semibold text-rose-600" : ""
                          } ${hit ? "rounded bg-amber-200" : ""}`}
                        >
                          {n}
                        </span>
                      );
                    })}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {ticketRows.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-medium text-slate-600">{t("yourTickets")}</h2>
          <ul className="space-y-1.5 text-sm">
            {ticketRows.map(({ tk, wins, won, checked }) => (
              <li key={tk.id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono font-semibold tracking-widest">{tk.number}</span>
                <span className="text-slate-600">
                  {multiDay ? formatDate(tk.drawDate) : tk.provinceName}
                  {tk.quantity > 1 ? ` × ${tk.quantity}` : ""}
                </span>
                <span className={`ml-auto ${won > 0 ? "font-semibold text-emerald-700" : "text-slate-500"}`}>
                  {!checked
                    ? t("statusPending")
                    : won > 0
                      ? `${wins.map((w) => PRIZE_LABEL[lang][w.kind]).join(", ")} · ${formatMoney(won)}`
                      : t("statusNoWin")}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">{t("resultsHint")}</p>
        </div>
      )}
    </div>
  );
}
