import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { app, db } from "./firebase";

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
  | "granted";

/** Why push can't work here, or null when it can. */
export async function unsupportedReason(): Promise<string | null> {
  if (process.env.NODE_ENV !== "production") return "Push only works on the deployed site, not npm run dev.";
  if (typeof window === "undefined") return "Not running in a browser.";
  if (!window.isSecureContext) return "The page must be opened over https.";
  if (!("serviceWorker" in navigator)) return "This browser has no service worker support (private/incognito mode?).";
  if (!("Notification" in window)) {
    return /iPhone|iPad/.test(navigator.userAgent)
      ? "On iPhone, add the app to the Home Screen first (iOS 16.4+), then open it from there."
      : "This browser doesn't support notifications.";
  }
  if (!("PushManager" in window)) return "This browser doesn't support push messages.";
  if (!(await isSupported())) return "Firebase Messaging isn't supported in this browser.";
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
  return "granted";
}
