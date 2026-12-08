/**
 * Daily maturity check, run by GitHub Actions (.github/workflows/daily-check.yml).
 *
 * 1. Creates the maturity notifications that are due today, using the same rules
 *    as the app (maturityNotificationsFor in src/lib/profit.ts).
 * 2. Sends a phone (push) notification for each one it created.
 *
 * Credentials: the FIREBASE_SERVICE_ACCOUNT environment variable holds the
 * service account JSON (a GitHub Actions secret, never committed).
 * Set DRY_RUN=1 to only print what would happen.
 */
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { maturityNotificationsFor, todayIn } from "../src/lib/profit.ts";

const APP_URL = "https://my-banking-1503.web.app";
const TIME_ZONE = "Asia/Ho_Chi_Minh";
const ALREADY_EXISTS = 6; // gRPC status from create() when the document exists
const DRY_RUN = process.env.DRY_RUN === "1";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.error("FIREBASE_SERVICE_ACCOUNT is not set.");
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

// TEST_PUSH=1: only send a test notification to every registered device.
if (process.env.TEST_PUSH === "1") {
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
      title: "My Banking test",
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
const [accounts, banks] = await Promise.all([
  db.collection("accounts").get(),
  db.collection("banks").get(),
]);
const bankName = new Map(banks.docs.map((d) => [d.id, d.get("name") as string]));

let created = 0;
let pushed = 0;
for (const doc of accounts.docs) {
  const a = doc.data();
  const notes = maturityNotificationsFor(
    {
      id: doc.id,
      accountNumber: a.accountNumber,
      holderName: a.holderName,
      originalAmount: a.originalAmount,
      startDate: a.startDate,
      termMonths: a.termMonths,
      maturityDate: a.maturityDate,
    },
    bankName.get(a.bankId) ?? "Unknown bank",
    today,
  );

  for (const n of notes) {
    if (DRY_RUN) {
      console.log(`[dry run] ${n.id}: ${n.type} - ${n.message}`);
      continue;
    }
    const noteRef = db.collection("notifications").doc(n.id);
    try {
      await noteRef.create({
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
      if ((await noteRef.get()).get("read") === true) continue; // already seen in the app
    }

    // Push each notification once, whoever created it. pushLog is only
    // reachable with the service account (no client rule allows it).
    const logRef = db.collection("pushLog").doc(n.id);
    if ((await logRef.get()).exists) continue;

    const link = a.accountNumber
      ? `${APP_URL}/?search=${encodeURIComponent(a.accountNumber)}`
      : `${APP_URL}/`;
    const sent = await sendPush(a.ownerId, {
      title: n.type === "error" ? "Savings matured" : "Savings maturing soon",
      body: n.message,
      link,
      tag: n.id,
      type: n.type,
    });
    // Not logged when no device got it, so it's retried on the next run.
    if (sent > 0) {
      await logRef.set({ ownerId: a.ownerId, pushedAt: FieldValue.serverTimestamp(), devices: sent });
      pushed++;
    }
  }
}
console.log(`Maturity check for ${today}: ${created} new notification(s), ${pushed} pushed.`);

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
