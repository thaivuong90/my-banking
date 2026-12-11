"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ALERT_DAYS_AFTER,
  ALERT_DAYS_AHEAD,
  accountMaturity,
  dayDiff,
  formatMoney,
  localToday,
  maturityNotificationsFor,
  notificationAccountId,
} from "@/lib/profit";
import { registerDevice, unsupportedReason, type PushState } from "@/lib/push";
import {
  createNotification,
  deleteNotification,
  saveNotificationSettings,
  setNotificationRead,
} from "@/lib/data";
import type { NotificationSettings, NotificationType } from "@/lib/types";
import { useApp } from "./AppProvider";
import { formatDate, isMessageKey, useT, type I18n } from "@/lib/i18n";
import { BankLogo } from "./BankLogo";

function whenText(t: I18n["t"], daysLeft: number): string {
  if (daysLeft === 0) return t("maturesToday");
  if (daysLeft === 1) return t("maturesTomorrow");
  if (daysLeft > 1) return t("maturesIn", { n: daysLeft });
  if (daysLeft === -1) return t("maturedYesterday");
  return t("maturedAgo", { n: -daysLeft });
}

function whenColor(daysLeft: number): string {
  if (daysLeft < 0) return "text-red-600";
  if (daysLeft <= 7) return "text-amber-600";
  return "text-slate-500";
}

/** Coloured "Matures in N days" label; renders nothing outside the bell's window. */
export function MaturityTag({ maturity, today, className = "" }: {
  maturity: string;
  today: string;
  className?: string;
}) {
  const { t } = useT();
  if (!maturity) return null;
  const daysLeft = dayDiff(today, maturity);
  if (daysLeft > ALERT_DAYS_AHEAD || daysLeft < -ALERT_DAYS_AFTER) return null;
  const bg = daysLeft < 0 ? "bg-red-50" : daysLeft <= 7 ? "bg-amber-50" : "bg-slate-100";
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${bg} ${whenColor(daysLeft)} ${className}`}>
      {whenText(t, daysLeft)}
    </span>
  );
}

const TYPE_STYLE: Record<NotificationType, { dot: string; label: string }> = {
  error: { dot: "bg-red-600", label: "text-red-700" },
  warning: { dot: "bg-amber-500", label: "text-amber-700" },
  info: { dot: "bg-blue-600", label: "text-blue-700" },
};


function formatTime(ms: number): string {
  if (!ms) return "";
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function MaturityBell() {
  const { user, accounts, banks, notifications, settings, loaded } = useApp();
  const inApp = settings.notifyInApp;
  const { t, tError } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const today = localToday();
  const unread = notifications.filter((n) => !n.read);
  const shown = unreadOnly ? unread : notifications;

  function mark(id: string, read: boolean) {
    setError(null);
    setNotificationRead(id, read).catch((e: Error) => setError(tError(e)));
  }

  // Keep the notifications collection in step with the accounts (rules in
  // maturityNotificationsFor, shared with the daily Cloud Function), and delete
  // notifications whose account is gone or that use an old format.
  const pending = useRef(new Set<string>());
  useEffect(() => {
    if (!loaded) return;
    const byId = new Map(notifications.map((n) => [n.id, n]));
    const bankName = Object.fromEntries(banks.map((b) => [b.id, b.name]));
    const accountIds = new Set(accounts.map((a) => a.id));
    const run = (id: string, job: () => Promise<void>) => {
      if (pending.current.has(id)) return;
      pending.current.add(id);
      job().finally(() => pending.current.delete(id));
    };

    // In-app notifications turned off: create no new alerts.
    for (const a of inApp ? accounts : []) {
      const maturity = accountMaturity(a);
      // Read status carried over from the previous formats.
      const legacy = !!((byId.get(`${a.id}_${maturity}`) as { read?: boolean } | undefined)?.read
        || a.alertReadFor === maturity);
      for (const n of maturityNotificationsFor(a, bankName[a.bankId] ?? "Unknown bank", today)) {
        if (byId.has(n.id)) continue;
        run(n.id, () => createNotification(user.uid, n.id, {
          type: n.type,
          message: n.message,
          read: n.type === "warning" && legacy,
        }));
      }
    }

    for (const n of notifications) {
      const oldFormat = typeof n.message !== "string";
      if (oldFormat || !accountIds.has(notificationAccountId(n.id))) {
        run(n.id, () => deleteNotification(n.id));
      }
    }
  }, [loaded, inApp, accounts, banks, notifications, today, user.uid]);

  // Phone (push) notifications: refresh this device's token on every visit,
  // so pushes keep arriving after the browser rotates it.
  const [push, setPush] = useState<PushState | "checking" | "working" | "error">("checking");
  // A message key (translated when shown) or a raw error message.
  const [pushDetail, setPushDetail] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const state = await registerDevice(user.uid, false);
        if (cancelled) return;
        setPush(state);
        setPushDetail(state === "unsupported" ? await unsupportedReason() : null);
      } catch (e) {
        console.error("Push registration failed", e);
        if (cancelled) return;
        setPush("error");
        setPushDetail((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.uid]);

  function turnOnPush() {
    setPush("working");
    setPushDetail(null);
    registerDevice(user.uid, true)
      .then((state) => {
        setPush(state);
        if (state === "default") setPushDetail(t("permissionNotGranted"));
      })
      .catch((e: Error) => {
        console.error("Push registration failed", e);
        setPush("error");
        setPushDetail(e.message);
      });
  }

  // Close when tapping outside or pressing Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openNotification(id: string, read: boolean) {
    if (!read) mark(id, true);
    setOpen(false);
    const account = accounts.find((a) => a.id === notificationAccountId(id));
    if (account?.accountNumber) {
      router.push(`/?search=${encodeURIComponent(account.accountNumber)}`);
    }
  }

  const visibleNotes = shown.filter((n) => typeof n.message === "string");
  const bankOfAccount = new Map(
    accounts.map((a) => [a.id, banks.find((b) => b.id === a.bankId)]),
  );
  // Maturity alerts are rebuilt in the current language from their id
  // ({accountId}_{maturity}_{due|matured}); others show their stored text.
  const accountById = new Map(accounts.map((a) => [a.id, a]));
  function messageOf(n: { id: string; message: string }): string {
    const [accountId, maturity, kind] = n.id.split("_");
    const a = accountById.get(accountId);
    if (!a || !maturity || (kind !== "due" && kind !== "matured")) return n.message;
    const bank = bankOfAccount.get(accountId)?.name ?? t("unknownBank");
    const who = a.holderName ? ` (${a.holderName})` : "";
    const name = `${bank} #${a.accountNumber ?? ""}${who}: ${formatMoney(a.originalAmount)}`;
    return t(kind === "due" ? "msgDue" : "msgMatured", { name, date: formatDate(maturity) });
  }
  const detailText = pushDetail && isMessageKey(pushDetail) ? t(pushDetail) : pushDetail;

  return (
    <div ref={ref} className="relative">
      <button
        className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100"
        aria-label={t("notificationsAria", { n: unread.length })}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {inApp && unread.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white">
            {unread.length > 99 ? "99+" : unread.length}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-2 top-14 z-40 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="border-b border-slate-100 px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-semibold text-slate-900">{t("notifications")}</p>
              {inApp && unread.length > 0 && (
                <button className="text-xs text-blue-600 hover:underline"
                  onClick={() => unread.forEach((n) => mark(n.id, true))}>
                  {t("markAllRead")}
                </button>
              )}
            </div>
            <NotificationSwitches
              settings={settings}
              onChange={(patch) => {
                setError(null);
                saveNotificationSettings(user.uid, patch).catch((e: Error) => setError(tError(e)));
              }}
            />
            {inApp && (<>
            <div className="mt-2 flex gap-1 text-xs">
              {[
                { label: t("tabAll", { n: notifications.length }), value: false },
                { label: t("tabUnread", { n: unread.length }), value: true },
              ].map((t) => (
                <button key={t.label}
                  className={`rounded-full px-3 py-1 ${unreadOnly === t.value ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
                  onClick={() => setUnreadOnly(t.value)}>
                  {t.label}
                </button>
              ))}
            </div>
            {push === "checking" && (
              <p className="mt-3 text-xs text-slate-500">{t("pushChecking")}</p>
            )}
            {(push === "default" || push === "working" || push === "error") && (
              <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    {push === "error" ? t("pushError") : t("pushOffer")}
                  </span>
                  <button className="btn-primary shrink-0 px-3 py-1 text-xs" disabled={push === "working"}
                    onClick={turnOnPush}>
                    {push === "working" ? "…" : push === "error" ? t("tryAgain") : t("turnOn")}
                  </button>
                </div>
                {detailText && <p className="mt-1 break-words text-red-700">{detailText}</p>}
              </div>
            )}
            {push === "denied" && (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {t("pushDenied")}
              </p>
            )}
            {push === "unsupported" && (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {t("pushUnsupported")} {detailText}
              </p>
            )}
            {push === "not-configured" && (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {t("pushNotConfigured")}
              </p>
            )}
            {push === "granted" && (
              <p className="mt-2 text-xs text-emerald-700">{t("pushOn")}</p>
            )}
            </>)}
            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
          </div>
          {!inApp ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">{t("inAppOff")}</p>
          ) : visibleNotes.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">
              {unreadOnly && notifications.length > 0 ? t("allCaughtUp") : t("noNotifications")}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {visibleNotes.map((n) => (
                <li key={n.id} className={`flex items-stretch ${n.read ? "" : "bg-blue-50/60"}`}>
                  <button
                    className="flex min-w-0 flex-1 gap-3 py-3 pl-3 pr-1 text-left hover:bg-slate-50"
                    onClick={() => openNotification(n.id, n.read)}
                  >
                    <span aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TYPE_STYLE[n.type]?.dot ?? "bg-slate-400"} ${n.read ? "opacity-30" : ""}`} />
                    {(() => {
                      const bank = bankOfAccount.get(notificationAccountId(n.id));
                      return bank ? <BankLogo name={bank.name} logoUrl={bank.logoUrl} size="sm" /> : null;
                    })()}
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm ${n.read ? "text-slate-600" : "font-semibold text-slate-900"}`}>
                        {messageOf(n)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className={`font-medium ${TYPE_STYLE[n.type]?.label ?? ""}`}>{t(`type_${n.type}`)}</span>
                        {" · "}
                        {formatTime(n.createdAt)}
                      </p>
                    </div>
                  </button>
                  <button
                    className="shrink-0 px-3 text-slate-400 hover:text-slate-700"
                    title={n.read ? t("markUnread") : t("markRead")}
                    aria-label={n.read ? t("markUnread") : t("markRead")}
                    onClick={() => mark(n.id, !n.read)}
                  >
                    {n.read ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <circle cx="12" cy="12" r="5" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** On/off switches for the notification channels, saved in settings/{uid}. */
function NotificationSwitches({
  settings,
  onChange,
}: {
  settings: NotificationSettings;
  onChange: (patch: Partial<NotificationSettings>) => void;
}) {
  const { t } = useT();
  const rows = [
    { key: "notifyInApp", label: t("notifyInApp"), hint: t("notifyInAppHint") },
    { key: "notifyTelegram", label: t("notifyTelegram"), hint: t("notifyTelegramHint") },
  ] as const;
  return (
    <div className="mt-3 rounded-lg border border-slate-200 px-3 py-2">
      <p className="text-xs font-medium text-slate-500">{t("notifySettings")}</p>
      {rows.map((r) => {
        const on = settings[r.key];
        return (
          <label key={r.key} className="mt-2 flex cursor-pointer items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-sm text-slate-900">{r.label}</span>
              <span className="block text-xs text-slate-500">{r.hint}</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={r.label}
              onClick={() => onChange({ [r.key]: !on })}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-emerald-600" : "bg-slate-300"}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`}
              />
            </button>
          </label>
        );
      })}
    </div>
  );
}
