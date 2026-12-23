import { deleteToken, getMessaging, getToken, isSupported } from "firebase/messaging";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { app, db } from "./firebase";
import type { MessageKey } from "./i18n";

/**
 * Web Push public key ("VAPID key"). Not secret.
 * Firebase console → Project settings → Cloud Messaging → Web Push certificates
 * → Generate key pair, then paste the key here.
 */
export const VAPID_KEY = "BE5r4_KysB4Fz-9gJMfyrTQFPlKidrR6BcEeIWoXkiPY6CVt0GSWOxXTgouCz508mJpXrv8_NftlsURgCv4es5o";

export type PushState =
  | "unsupported" // browser can't do push, or this is the dev server
  | "not-configured" // VAPID_KEY is empty
  | "default" // not asked yet
  | "denied" // user blocked notifications
  | "granted"
  | "off"; // allowed, but turned off on this device in the app

/** Set on a device where the user turned notifications off, so visits don't turn them back on. */
const OFF_KEY = "pushOff";

/** Why push can't work here (a message key for i18n), or null when it can. */
export async function unsupportedReason(): Promise<MessageKey | null> {
  if (process.env.NODE_ENV !== "production") return "pushDev";
  if (typeof window === "undefined") return "pushNotBrowser";
  if (!window.isSecureContext) return "pushHttps";
  if (!("serviceWorker" in navigator)) return "pushNoSw";
  if (!("Notification" in window)) {
    return /iPhone|iPad/.test(navigator.userAgent) ? "pushIphone" : "pushNoNotif";
  }
  if (!("PushManager" in window)) return "pushNoPushManager";
  if (!(await isSupported())) return "pushFcmUnsupported";
  return null;
}

export async function pushState(): Promise<PushState> {
  if (await unsupportedReason()) return "unsupported";
  if (!VAPID_KEY) return "not-configured";
  return Notification.permission;
}

/**
 * Gets this device's push token and stores it in deviceTokens/{token}.
 * Asks for permission first when `ask` is true.
 */
export async function registerDevice(uid: string, ask: boolean): Promise<PushState> {
  const state = await pushState();
  if (state === "unsupported" || state === "not-configured" || state === "denied") return state;
  if (!ask && localStorage.getItem(OFF_KEY)) return "off";
  if (state === "default") {
    if (!ask) return state;
    const result = await Notification.requestPermission();
    if (result !== "granted") return result;
  }

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  await setDoc(doc(db, "deviceTokens", token), {
    ownerId: uid,
    token,
    userAgent: navigator.userAgent.slice(0, 300),
    updatedAt: serverTimestamp(),
  });
  localStorage.removeItem(OFF_KEY);
  return "granted";
}

/** Stops push notifications on this device: forgets its token here and in Firestore. */
export async function unregisterDevice(): Promise<PushState> {
  localStorage.setItem(OFF_KEY, "1");
  if ((await pushState()) !== "granted") return "off";
  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  await deleteDoc(doc(db, "deviceTokens", token));
  await deleteToken(messaging);
  return "off";
}
