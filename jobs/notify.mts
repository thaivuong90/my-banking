/** Telegram and push helpers for the scheduled jobs. */
import type { Firestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

export const APP_URL = "https://my-banking-1503.web.app";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim();
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID?.trim();
export const telegramOn = !!(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID);

export function escapeHtml(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** "2026-12-15" -> "15/12/2026" */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Sends an HTML message to the configured Telegram chat; returns true when Telegram accepted it. */
export async function sendTelegram(html: string, link: string, button = "Open in My Banking"): Promise<boolean> {
  if (!telegramOn) return false;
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
export async function sendPush(db: Firestore, ownerId: string, data: Record<string, string>): Promise<number> {
  const devices = await db.collection("deviceTokens").where("ownerId", "==", ownerId).get();
  if (devices.empty) return 0;
  const result = await getMessaging().sendEachForMulticast({
    tokens: devices.docs.map((d) => d.get("token") as string),
    data, // public/sw.js turns this into the notification
    webpush: { headers: { Urgency: "high", TTL: String(24 * 60 * 60) } },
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
