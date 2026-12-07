import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { logger } from "firebase-functions";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import {
  maturityNotificationsFor,
  notificationAccountId,
  todayIn,
} from "./shared/profit.js";

initializeApp();
const db = getFirestore();

const APP_URL = "https://my-banking-1503.web.app";
const TIME_ZONE = "Asia/Ho_Chi_Minh";
/** gRPC status when create() finds the document already exists. */
const ALREADY_EXISTS = 6;

/**
 * Every morning at 08:00 Vietnam time: create the maturity notifications that
 * are due, even if the app hasn't been opened. Each new document then triggers
 * `sendPush` below.
 */
export const dailyMaturityCheck = onSchedule(
  { schedule: "0 8 * * *", timeZone: TIME_ZONE },
  async () => {
    const today = todayIn(TIME_ZONE);
    const [accounts, banks] = await Promise.all([
      db.collection("accounts").get(),
      db.collection("banks").get(),
    ]);
    const bankName = new Map(banks.docs.map((d) => [d.id, d.get("name") as string]));

    let created = 0;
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
          // Already created by the app or an earlier run: nothing to do.
          if ((e as { code?: number }).code !== ALREADY_EXISTS) throw e;
        }
      }
    }
    logger.info(`Maturity check for ${today}: ${created} new notification(s).`);
  },
);

/** Sends a phone notification to every registered device of the owner. */
export const sendPush = onDocumentCreated("notifications/{notificationId}", async (event) => {
  const n = event.data?.data();
  if (!n) return;

  const devices = await db.collection("deviceTokens").where("ownerId", "==", n.ownerId).get();
  if (devices.empty) return;

  // Open the app on the account the notification is about.
  const account = await db
    .collection("accounts")
    .doc(notificationAccountId(event.params.notificationId))
    .get();
  const number = account.exists ? (account.get("accountNumber") as string | undefined) : undefined;
  const link = number ? `${APP_URL}/?search=${encodeURIComponent(number)}` : `${APP_URL}/`;
  const title =
    n.type === "error" ? "Savings matured" : n.type === "warning" ? "Savings maturing soon" : "My Banking";

  const tokens = devices.docs.map((d) => d.get("token") as string);
  // Data-only message: the service worker (public/sw.js) builds the notification.
  const result = await getMessaging().sendEachForMulticast({
    tokens,
    data: { title, body: n.message, link, tag: event.params.notificationId, type: n.type },
    webpush: { headers: { Urgency: "high", TTL: String(3 * 24 * 60 * 60) } },
  });

  // Forget devices that uninstalled the app or revoked permission.
  const stale = result.responses
    .map((r, i) => ({ r, ref: devices.docs[i].ref }))
    .filter(
      ({ r }) =>
        r.error?.code === "messaging/registration-token-not-registered" ||
        r.error?.code === "messaging/invalid-registration-token",
    );
  await Promise.all(stale.map(({ ref }) => ref.delete()));
  logger.info(
    `Push ${event.params.notificationId}: ${result.successCount} sent, ${result.failureCount} failed, ${stale.length} stale token(s) removed.`,
  );
});
