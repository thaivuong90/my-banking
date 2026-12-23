/**
 * Lottery check, run by GitHub Actions (.github/workflows/lottery-check.yml),
 * started after the southern draw (16:15) when results are out: 16:45, with
 * later backup runs (every step is safe to repeat).
 *
 * 1. Fetches the southern results (jobs/lottery-source.mts) for the last
 *    RESULT_DAYS days and for the draw days of saved tickets, but only the days
 *    still missing in Firestore, and stores each station as
 *    lotteryResults/{date}_{station}. The app shows them and checks tickets itself.
 * 2. For yesterday's and today's tickets, sends each owner one message per draw
 *    day: a short push to the phone and the full list to Telegram (when
 *    settings/{uid}.notifyTelegram isn't false). Today's message waits until
 *    every ticket has its result; pushLog/lottery_{owner}_{date} stops it from
 *    being sent twice, and a channel that fails is retried by the next run.
 *
 * Environment: FIREBASE_SERVICE_ACCOUNT (required), TELEGRAM_BOT_TOKEN and
 * TELEGRAM_CHAT_ID (optional). DRY_RUN=1 only prints, FORCE_SUMMARY=1 sends
 * again. PARSE_FILE=page.html DATE=YYYY-MM-DD only tests the parser on a saved page.
 */
import { readFile } from "node:fs/promises";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import {
  addDays,
  checkTicket,
  PRIZE_LABEL,
  resultId,
  SCHEDULE,
  stationName,
  totalWon,
  validPrizes,
  weekday,
  type Prizes,
} from "../src/lib/lottery.ts";
import { formatMoney, todayIn } from "../src/lib/profit.ts";
import { fetchDay, parseDay, sourceUrl } from "./lottery-source.mts";
import { APP_URL, escapeHtml, sendPush, sendTelegram, shortDate, telegramOn } from "./notify.mts";

const TIME_ZONE = "Asia/Ho_Chi_Minh";
/** Results kept for the app: the last 7 days by day, and 5 draws per station (each draws weekly). */
const RESULT_DAYS = 35;
/** Tickets this old still get their results fetched (added late in the app). */
const TICKET_DAYS = 60;
/** Today's results are not looked for before this time (Vietnam). */
const RESULTS_FROM = "16:30";
const DRY_RUN = process.env.DRY_RUN === "1";
const FORCE_SUMMARY = process.env.FORCE_SUMMARY === "1";

// PARSE_FILE: test the parser on a page saved from the browser, without Firebase.
if (process.env.PARSE_FILE) {
  const date = process.env.DATE ?? todayIn(TIME_ZONE);
  const day = parseDay(await readFile(process.env.PARSE_FILE, "utf8"), date);
  console.log(JSON.stringify(day, null, 2));
  process.exit(day.stations.length ? 0 : 1);
}

if (!telegramOn) console.log("Telegram: not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID), skipping.");
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.error("FIREBASE_SERVICE_ACCOUNT is not set.");
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

const today = todayIn(TIME_ZONE);
const nowTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}).format(new Date());
const todayDrawn = nowTime >= RESULTS_FROM;

const [resultDocs, ticketDocs, settingsDocs] = await Promise.all([
  db.collection("lotteryResults").where("date", ">=", addDays(today, -Math.max(RESULT_DAYS, TICKET_DAYS))).get(),
  db.collection("lotteryTickets").where("drawDate", ">=", addDays(today, -TICKET_DAYS)).get(),
  db.collection("settings").get(),
]);

/** Results by id ({date}_{station}). */
const results = new Map<string, { name: string; prizes: Prizes }>();
for (const d of resultDocs.docs) {
  const r = d.data();
  if (validPrizes(r.prizes ?? {})) results.set(d.id, { name: r.name, prizes: r.prizes });
}
const stationsOn = (date: string) =>
  new Set([...results.keys()].filter((id) => id.startsWith(`${date}_`)).map((id) => id.slice(date.length + 1)));

interface Ticket {
  ownerId: string;
  drawDate: string;
  province: string;
  provinceName: string;
  number: string;
  quantity: number;
}
const tickets: Ticket[] = ticketDocs.docs.map((d) => d.data() as Ticket).filter((t) => t.drawDate <= today);

// 1. Fetch the draw days that are still missing results.
const days = new Set<string>();
for (let i = 0; i < RESULT_DAYS; i++) days.add(addDays(today, -i));
for (const t of tickets) days.add(t.drawDate);
if (!todayDrawn) days.delete(today);

let stored = 0;
for (const date of [...days].sort().reverse()) {
  const have = stationsOn(date);
  const scheduled = SCHEDULE[weekday(date)] ?? [];
  const ticketStations = tickets.filter((t) => t.drawDate === date).map((t) => t.province);
  // A past day with results is done (the schedule may have changed); today waits for every station.
  const missing =
    have.size === 0 ||
    ticketStations.some((s) => !have.has(s)) ||
    (date === today && scheduled.some((s) => !have.has(s)));
  if (!missing) continue;

  let day;
  try {
    day = await fetchDay(date);
  } catch (e) {
    console.warn(`${date}: fetching ${sourceUrl(date)} failed: ${(e as Error).message}`);
    continue;
  }
  for (const p of day.problems) console.warn(`${date}: ${p}`);
  for (const s of day.stations) {
    const id = resultId(date, s.province);
    if (have.has(s.province)) continue;
    results.set(id, { name: s.name, prizes: s.prizes });
    if (DRY_RUN) {
      console.log(`[dry run] result ${id}: ĐB ${s.prizes.db[0]}`);
      continue;
    }
    await db.collection("lotteryResults").doc(id).set({
      date,
      province: s.province,
      name: s.name,
      prizes: s.prizes,
      source: sourceUrl(date),
      fetchedAt: FieldValue.serverTimestamp(),
    });
    stored++;
  }
  console.log(`${date}: ${day.stations.map((s) => s.name).join(", ") || "no complete results"}`);
  await new Promise((r) => setTimeout(r, 1000)); // be gentle with the site
}

// 2. One message per owner and draw day, for yesterday and today.
type Lang = "en" | "vi";
const TEXT = {
  en: {
    title: "Lottery results",
    won: "Won",
    noWin: "no win",
    pending: "no result yet",
    open: "Open tickets",
    shortWon: (amount: string, n: number, of: number) => `🎉 Won ${amount} (${n} of ${of} tickets)`,
    shortNone: (n: number) => `${n} ticket${n === 1 ? "" : "s"}: no win this time`,
  },
  vi: {
    title: "Kết quả vé số",
    won: "Trúng",
    noWin: "không trúng",
    pending: "chưa có kết quả",
    open: "Xem vé số",
    shortWon: (amount: string, n: number, of: number) => `🎉 Trúng ${amount} đ (${n}/${of} vé)`,
    shortNone: (n: number) => `${n} vé: không trúng`,
  },
} satisfies Record<Lang, unknown>;

const settingsOf = (ownerId: string) => {
  const d = settingsDocs.docs.find((s) => s.id === ownerId)?.data() ?? {};
  return { lang: (d.language === "vi" ? "vi" : "en") as Lang, telegram: d.notifyTelegram !== false };
};

const groups = new Map<string, Ticket[]>();
for (const t of tickets) {
  if (t.drawDate !== today && t.drawDate !== addDays(today, -1)) continue;
  const key = `${t.ownerId}_${t.drawDate}`;
  groups.set(key, [...(groups.get(key) ?? []), t]);
}

let pushed = 0;
let telegrams = 0;
for (const [key, list] of groups) {
  const { ownerId, drawDate } = list[0];
  const checked = list.map((t) => {
    const r = results.get(resultId(t.drawDate, t.province));
    const wins = r ? checkTicket(t.number, r.prizes) : null;
    return { t, wins, won: wins ? totalWon(wins, t.quantity) : 0 };
  });
  const waiting = checked.filter((c) => !c.wins).length;
  // Today's message waits for every result; yesterday's goes out with what there is.
  if (waiting > 0 && drawDate === today) {
    console.log(`${key}: ${waiting} ticket(s) still without results, not sending yet.`);
    continue;
  }

  const prefs = settingsOf(ownerId);
  const T = TEXT[prefs.lang];
  const labels = PRIZE_LABEL[prefs.lang];
  const total = checked.reduce((s, c) => s + c.won, 0);
  const winners = checked.filter((c) => c.won > 0).length;
  const sheets = checked.reduce((s, c) => s + c.t.quantity, 0);

  const short = total > 0 ? T.shortWon(formatMoney(total), winners, checked.length) : T.shortNone(sheets);
  const line = (c: (typeof checked)[number]) => {
    const name = escapeHtml(results.get(resultId(c.t.drawDate, c.t.province))?.name ?? c.t.provinceName ?? stationName(c.t.province));
    const qty = c.t.quantity > 1 ? ` ×${c.t.quantity}` : "";
    const head = `• ${name} — <b>${c.t.number}</b>${qty}`;
    if (!c.wins) return `${head}: ${T.pending}`;
    if (!c.wins.length) return `${head}: ${T.noWin}`;
    return `${head}: ${c.wins.map((w) => labels[w.kind]).join(", ")} → <b>${formatMoney(c.won)}</b>`;
  };
  const html = [
    `🎟 <b>${T.title}</b> — ${shortDate(drawDate)}`,
    "",
    ...checked.sort((x, y) => y.won - x.won).map(line),
    ...(total > 0 ? ["", `🎉 ${T.won}: <b>${formatMoney(total)} đ</b>`] : []),
  ].join("\n");

  if (DRY_RUN) {
    console.log(`[dry run] ${key} (telegram: ${prefs.telegram}): ${short}\n${html}`);
    continue;
  }

  const link = `${APP_URL}/lottery/`;
  const logRef = db.collection("pushLog").doc(`lottery_${key}`);
  const log = FORCE_SUMMARY ? {} : ((await logRef.get()).data() ?? {});
  if (!log.pushedAt) {
    const sent = await sendPush(db, ownerId, {
      title: T.title,
      body: short,
      link,
      tag: `lottery-${drawDate}`,
      type: total > 0 ? "info" : "warning",
    });
    if (sent > 0) {
      await logRef.set({ ownerId, pushedAt: FieldValue.serverTimestamp(), devices: sent }, { merge: true });
      pushed++;
    }
  }
  if (prefs.telegram && telegramOn && !log.telegramAt) {
    if (await sendTelegram(html, link, T.open)) {
      await logRef.set({ ownerId, telegramAt: FieldValue.serverTimestamp() }, { merge: true });
      telegrams++;
    }
  }
}

console.log(
  `Lottery check ${today} ${nowTime}: ${stored} new station result(s); ${groups.size} ticket group(s); ` +
    `pushed to ${pushed}, sent to Telegram ${telegrams} time(s).`,
);
