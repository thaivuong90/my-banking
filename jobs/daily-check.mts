/**
 * Daily maturity check, run by GitHub Actions (.github/workflows/daily-check.yml).
 *
 * Each channel follows the owner's settings/{uid} (notifyInApp: bell + push,
 * notifyTelegram: Telegram); both are on unless set to false.
 *
 * 1. Creates the maturity notifications that are due today, using the same rules
 *    as the app (maturityNotificationsFor in src/lib/profit.ts).
 * 2. Sends one daily summary of every account maturing within ALERT_DAYS_AHEAD
 *    days or matured in the last ALERT_DAYS_AFTER days (read or not) to the
 *    phone (push) and to Telegram. pushLog/summary_{owner}_{date} records it,
 *    so later runs the same day don't send it again. Nothing is sent when no
 *    account is in that window.
 *
 * Environment (GitHub Actions secrets, never committed):
 *   FIREBASE_SERVICE_ACCOUNT  service account JSON (required)
 *   TELEGRAM_BOT_TOKEN        bot token from @BotFather (optional)
 *   TELEGRAM_CHAT_ID          your chat id with the bot (optional)
 * Set DRY_RUN=1 to only print what would happen, TEST_PUSH=1 to send a test,
 * FORCE_SUMMARY=1 to send today's summary again.
 */
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import {
  ALERT_DAYS_AFTER,
  ALERT_DAYS_AHEAD,
  accountMaturity,
  dayDiff,
  formatMoney,
  maturityNotificationsFor,
  todayIn,
} from "../src/lib/profit.ts";

const APP_URL = "https://my-banking-1503.web.app";
const TIME_ZONE = "Asia/Ho_Chi_Minh";
const ALREADY_EXISTS = 6; // gRPC status from create() when the document exists
const DRY_RUN = process.env.DRY_RUN === "1";
/** FORCE_SUMMARY=1: send today's summary even if it was already sent (for testing). */
const FORCE_SUMMARY = process.env.FORCE_SUMMARY === "1";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim();
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID?.trim();
const telegramOn = !!(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID);
if (!telegramOn) console.log("Telegram: not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID), skipping.");

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.error("FIREBASE_SERVICE_ACCOUNT is not set.");
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

// TEST_PUSH=1: only send a test notification to every registered device.
if (process.env.TEST_PUSH === "1") {
  if (telegramOn) {
    const ok = await sendTelegram("<b>My Banking</b>\n✅ Telegram notifications are working.", `${APP_URL}/`);
    console.log(`Test Telegram: ${ok ? "sent" : "FAILED"}.`);
  }
  const devices = await db.collection("deviceTokens").get();
  console.log(`Registered devices: ${devices.size}`);
  if (devices.empty) {
    console.log("No devices. Open the app on the phone → bell → Turn on → Allow.");
    process.exit(0);
  }
  const owners = [...new Set(devices.docs.map((d) => d.get("ownerId") as string))];
  let sent = 0;
  for (const owner of owners) {
    sent += await sendPush(owner, {
      title: "My Banking",
      body: "Phone notifications are working.",
      link: `${APP_URL}/`,
      tag: "test",
      type: "info",
    });
  }
  console.log(`Test push: ${sent} of ${devices.size} device(s) accepted.`);
  process.exit(0);
}

const today = todayIn(TIME_ZONE);
const [accounts, banks, settingsDocs] = await Promise.all([
  db.collection("accounts").get(),
  db.collection("banks").get(),
  db.collection("settings").get(),
]);
/** settings/{uid} per owner: language and which channels are on (on unless set to false). */
const settingsOf = (ownerId: string) => {
  const d = settingsDocs.docs.find((s) => s.id === ownerId)?.data() ?? {};
  return {
    lang: (d.language === "vi" ? "vi" : "en") as "en" | "vi",
    inApp: d.notifyInApp !== false,
    telegram: d.notifyTelegram !== false,
  };
};
const bankName = new Map(banks.docs.map((d) => [d.id, d.get("name") as string]));

/** An account inside the alert window, for the daily summary. */
interface Due {
  bank: string;
  number: string;
  holder: string;
  amount: number;
  maturity: string;
  daysLeft: number;
}
const dueByOwner = new Map<string, Due[]>();
let created = 0;

for (const doc of accounts.docs) {
  const a = doc.data();
  const bank = bankName.get(a.bankId) ?? "Unknown bank";
  const account = {
    id: doc.id,
    accountNumber: a.accountNumber,
    holderName: a.holderName,
    originalAmount: a.originalAmount,
    startDate: a.startDate,
    termMonths: a.termMonths,
    maturityDate: a.maturityDate,
  };

  // 1. Bell notifications in the app: one per alert, created if missing
  // (none when the owner turned in-app notifications off).
  const inApp = settingsOf(a.ownerId).inApp;
  for (const n of inApp ? maturityNotificationsFor(account, bank, today) : []) {
    if (DRY_RUN) {
      console.log(`[dry run] bell ${n.id}: ${n.type}`);
      continue;
    }
    try {
      await db.collection("notifications").doc(n.id).create({
        ownerId: a.ownerId,
        message: n.message,
        read: false,
        type: n.type,
        createdAt: FieldValue.serverTimestamp(),
        readAt: null,
      });
      created++;
    } catch (e) {
      // Already created by the app or an earlier run.
      if ((e as { code?: number }).code !== ALREADY_EXISTS) throw e;
    }
  }

  // 2. Collect every account in the window for the daily summary (read or not).
  const maturity = accountMaturity(account);
  if (!maturity) continue;
  const daysLeft = dayDiff(today, maturity);
  if (daysLeft > ALERT_DAYS_AHEAD || daysLeft < -ALERT_DAYS_AFTER) continue;
  const list = dueByOwner.get(a.ownerId) ?? [];
  list.push({
    bank,
    number: a.accountNumber ?? "",
    holder: a.holderName ?? "",
    amount: a.originalAmount,
    maturity,
    daysLeft,
  });
  dueByOwner.set(a.ownerId, list);
}

type Lang = "en" | "vi";

/** Summary texts in both app languages. */
const TEXT = {
  en: {
    matured: "Matured",
    soon: (n: number) => `Maturing within ${n} days`,
    total: "Total",
    open: "Open in My Banking",
    shortMatured: (n: number) => `${n} matured`,
    shortSoon: (n: number, days: number) => `${n} maturing within ${days} days`,
    when: (d: number) =>
      d === 0 ? "today" : d === 1 ? "tomorrow" : d > 1 ? `in ${d} days` : d === -1 ? "1 day ago" : `${-d} days ago`,
  },
  vi: {
    matured: "Đã đáo hạn",
    soon: (n: number) => `Sắp đáo hạn trong ${n} ngày`,
    total: "Tổng",
    open: "Mở My Banking",
    shortMatured: (n: number) => `${n} sổ đã đáo hạn`,
    shortSoon: (n: number, days: number) => `${n} sổ sắp đáo hạn trong ${days} ngày`,
    when: (d: number) =>
      d === 0 ? "hôm nay" : d === 1 ? "ngày mai" : d > 1 ? `còn ${d} ngày` : d === -1 ? "hôm qua" : `${-d} ngày trước`,
  },
} satisfies Record<Lang, unknown>;

// 3. One summary per owner per day, to the phone and to Telegram. The pushLog
// entry summary_{owner}_{date} stops the backup runs from sending it again; a
// channel that fails isn't recorded, so the next run retries it.
let pushed = 0;
let telegrams = 0;
for (const [ownerId, items] of dueByOwner) {
  // The owner's language and channels, chosen in the app (settings/{uid}).
  const prefs = settingsOf(ownerId);
  if (!prefs.inApp && !prefs.telegram) continue;
  const T = TEXT[prefs.lang];
  const matured = items.filter((d) => d.daysLeft <= 0).sort((x, y) => y.daysLeft - x.daysLeft);
  const soon = items.filter((d) => d.daysLeft > 0).sort((x, y) => x.daysLeft - y.daysLeft);
  const total = items.reduce((t, d) => t + d.amount, 0);

  const short = [
    matured.length ? T.shortMatured(matured.length) : "",
    soon.length ? T.shortSoon(soon.length, ALERT_DAYS_AHEAD) : "",
  ]
    .filter(Boolean)
    .join(", ") + ` · ${formatMoney(total)}`;

  const line = (d: Due) =>
    `• ${escapeHtml(d.bank)} #${escapeHtml(d.number)}${d.holder ? ` (${escapeHtml(d.holder)})` : ""}: ` +
    `<b>${formatMoney(d.amount)}</b> — ${shortDate(d.maturity)} (${T.when(d.daysLeft)})`;
  const html = [
    `<b>My Banking</b> — ${shortDate(today)}`,
    ...(matured.length ? ["", `🔴 <b>${T.matured}</b>`, ...matured.map(line)] : []),
    ...(soon.length ? ["", `🟠 <b>${T.soon(ALERT_DAYS_AHEAD)}</b>`, ...soon.map(line)] : []),
    "",
    `${T.total}: <b>${formatMoney(total)}</b>`,
  ].join("\n");

  if (DRY_RUN) {
    console.log(`[dry run] summary for ${items.length} account(s) (app: ${prefs.inApp}, telegram: ${prefs.telegram}): ${short}`);
    continue;
  }

  const logRef = db.collection("pushLog").doc(`summary_${ownerId}_${today}`);
  const log = FORCE_SUMMARY ? {} : ((await logRef.get()).data() ?? {});

  if (prefs.inApp && !log.pushedAt) {
    const sent = await sendPush(ownerId, {
      title: "My Banking",
      body: short,
      link: `${APP_URL}/`,
      tag: `summary-${today}`,
      type: matured.length ? "error" : "warning",
    });
    if (sent > 0) {
      await logRef.set({ ownerId, pushedAt: FieldValue.serverTimestamp(), devices: sent }, { merge: true });
      pushed++;
    }
  }

  if (prefs.telegram && telegramOn && !log.telegramAt) {
    if (await sendTelegram(html, `${APP_URL}/`, T.open)) {
      await logRef.set({ ownerId, telegramAt: FieldValue.serverTimestamp() }, { merge: true });
      telegrams++;
    }
  }
}
console.log(
  `Maturity check for ${today}: ${created} new bell notification(s); ` +
    `${[...dueByOwner.values()].reduce((t, l) => t + l.length, 0)} account(s) in the summary; ` +
    `summary pushed to ${pushed} owner(s), sent to Telegram ${telegrams} time(s).`,
);

function escapeHtml(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** "2026-12-15" -> "15/12/2026" */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}



/** Sends an HTML message to the configured Telegram chat; returns true when Telegram accepted it. */
async function sendTelegram(html: string, link: string, button = "Open in My Banking"): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: html,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: [[{ text: button, url: link }]] },
      }),
    });
    const body = (await res.json()) as { ok: boolean; description?: string };
    if (!body.ok) console.warn("Telegram failed:", res.status, body.description);
    return body.ok;
  } catch (e) {
    console.warn("Telegram failed:", (e as Error).message);
    return false;
  }
}

/** Sends a data-only push to every device of the owner; returns how many were delivered. */
async function sendPush(ownerId: string, data: Record<string, string>): Promise<number> {
  const devices = await db.collection("deviceTokens").where("ownerId", "==", ownerId).get();
  if (devices.empty) return 0;
  const result = await getMessaging().sendEachForMulticast({
    tokens: devices.docs.map((d) => d.get("token") as string),
    data, // public/sw.js turns this into the notification
    webpush: { headers: { Urgency: "high", TTL: String(3 * 24 * 60 * 60) } },
  });
  // Forget devices that uninstalled the app or revoked permission.
  await Promise.all(
    result.responses.map((r, i) =>
      r.error?.code === "messaging/registration-token-not-registered" ||
      r.error?.code === "messaging/invalid-registration-token"
        ? devices.docs[i].ref.delete()
        : undefined,
    ),
  );
  for (const r of result.responses) {
    if (r.error) console.warn("Push failed:", r.error.code, r.error.message);
  }
  return result.successCount;
}
