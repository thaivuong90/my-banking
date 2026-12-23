import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { validPrizes, type LotteryResult } from "./lottery";
import type {
  Account,
  AccountInput,
  AppNotification,
  Bank,
  BankInput,
  Expense,
  ExpenseInput,
  LotteryTicket,
  LotteryTicketInput,
  NotificationSettings,
  NotificationType,
} from "./types";

const banksCol = collection(db, "banks");
const accountsCol = collection(db, "accounts");
const notificationsCol = collection(db, "notifications");

/**
 * Firestore applies a write to the local cache immediately, but its promise
 * only settles once the server confirms. Offline that never happens, so don't
 * keep the form waiting: give the server a moment, then let the write sync in
 * the background (live listeners already show the change).
 */
async function settle(write: Promise<unknown>): Promise<void> {
  write.catch((e) => console.error("Firestore write failed", e));
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  await Promise.race([write, new Promise((r) => setTimeout(r, 3000))]);
}

/* ---------- Settings ---------- */

/** settings/{uid}: the user's language, read by the daily summary job. */
export function saveLanguage(uid: string, language: "en" | "vi") {
  return settle(
    setDoc(doc(db, "settings", uid), { language, updatedAt: serverTimestamp() }, { merge: true }),
  );
}

export const DEFAULT_SETTINGS: NotificationSettings = { notifyTelegram: true };

export function subscribeSettings(
  uid: string,
  onData: (settings: NotificationSettings) => void,
  onError: (e: Error) => void,
) {
  return onSnapshot(
    doc(db, "settings", uid),
    (snap) => {
      const d = snap.data() ?? {};
      onData({ notifyTelegram: d.notifyTelegram !== false });
    },
    onError,
  );
}

/** Turns notification channels on or off (read by the app and the daily job). */
export function saveNotificationSettings(uid: string, patch: Partial<NotificationSettings>) {
  return settle(
    setDoc(doc(db, "settings", uid), { ...patch, updatedAt: serverTimestamp() }, { merge: true }),
  );
}

/* ---------- Banks ---------- */

export function subscribeBanks(
  uid: string,
  onData: (banks: Bank[]) => void,
  onError: (e: Error) => void,
) {
  const q = query(banksCol, where("ownerId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const banks = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Bank);
      banks.sort((a, b) => a.name.localeCompare(b.name));
      onData(banks);
    },
    onError,
  );
}

export function createBank(uid: string, input: BankInput) {
  return settle(
    addDoc(banksCol, { ...input, ownerId: uid, createdAt: serverTimestamp() }),
  );
}

/** Adds several banks in one atomic write (Firestore allows up to 500 per batch). */
export function createBanks(uid: string, inputs: BankInput[]) {
  const batch = writeBatch(db);
  for (const input of inputs.slice(0, 500)) {
    batch.set(doc(banksCol), { ...input, ownerId: uid, createdAt: serverTimestamp() });
  }
  return settle(batch.commit());
}

export function updateBank(id: string, input: BankInput) {
  return settle(updateDoc(doc(db, "banks", id), { ...input }));
}

/** Refuses to delete a bank that still has savings accounts. */
export async function deleteBank(uid: string, id: string) {
  const used = await getDocs(
    query(
      accountsCol,
      where("ownerId", "==", uid),
      where("bankId", "==", id),
      limit(1),
    ),
  );
  if (!used.empty) {
    // A message key: the screen translates it (see i18n.tsx).
    throw new Error("eBankHasAccounts");
  }
  await settle(deleteDoc(doc(db, "banks", id)));
}

/* ---------- Accounts ---------- */

export function subscribeAccounts(
  uid: string,
  onData: (accounts: Account[]) => void,
  onError: (e: Error) => void,
) {
  const q = query(accountsCol, where("ownerId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const accounts = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as Account,
      );
      accounts.sort((a, b) => a.startDate.localeCompare(b.startDate));
      onData(accounts);
    },
    onError,
  );
}

export function createAccount(uid: string, input: AccountInput) {
  return settle(
    addDoc(accountsCol, { ...input, ownerId: uid, createdAt: serverTimestamp() }),
  );
}

export function updateAccount(id: string, input: AccountInput) {
  return settle(updateDoc(doc(db, "accounts", id), { ...input }));
}

/** Deletes the account and the given notifications (its alerts). */
export async function deleteAccount(id: string, notificationIds: string[]) {
  await Promise.all([
    ...notificationIds.map((n) => settle(deleteDoc(doc(db, "notifications", n)))),
    settle(deleteDoc(doc(db, "accounts", id))),
  ]);
}

/* ---------- Notifications ---------- */

const toMillis = (v: unknown): number | null =>
  v instanceof Timestamp ? v.toMillis() : null;

export function subscribeNotifications(
  uid: string,
  onData: (notes: AppNotification[]) => void,
  onError: (e: Error) => void,
) {
  const q = query(notificationsCol, where("ownerId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const notes = snap.docs.map((d) => {
        // "estimate" gives pending server timestamps a local value instead of null.
        const data = d.data({ serverTimestamps: "estimate" });
        return {
          id: d.id,
          ownerId: data.ownerId,
          message: data.message,
          read: !!data.read,
          type: data.type,
          createdAt: toMillis(data.createdAt) ?? 0,
          readAt: toMillis(data.readAt),
        } as AppNotification;
      });
      notes.sort((x, y) => y.createdAt - x.createdAt);
      onData(notes);
    },
    onError,
  );
}

/** Creates a notification with a fixed id (so it can't be created twice). */
export function createNotification(
  uid: string,
  id: string,
  n: { message: string; type: NotificationType; read?: boolean },
) {
  const read = n.read ?? false;
  return settle(
    setDoc(doc(db, "notifications", id), {
      ownerId: uid,
      message: n.message,
      read,
      type: n.type,
      createdAt: serverTimestamp(),
      readAt: read ? serverTimestamp() : null,
    }),
  );
}

export function setNotificationRead(id: string, read: boolean) {
  return settle(
    updateDoc(doc(db, "notifications", id), {
      read,
      readAt: read ? serverTimestamp() : null,
    }),
  );
}

export function deleteNotification(id: string) {
  return settle(deleteDoc(doc(db, "notifications", id)));
}

/* ---------- Lottery ---------- */

const ticketsCol = collection(db, "lotteryTickets");
const resultsCol = collection(db, "lotteryResults");

export function subscribeTickets(
  uid: string,
  onData: (tickets: LotteryTicket[]) => void,
  onError: (e: Error) => void,
) {
  const q = query(ticketsCol, where("ownerId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const tickets = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as LotteryTicket);
      tickets.sort((a, b) => b.drawDate.localeCompare(a.drawDate) || a.provinceName.localeCompare(b.provinceName));
      onData(tickets);
    },
    onError,
  );
}

export function createTicket(uid: string, input: LotteryTicketInput) {
  return settle(addDoc(ticketsCol, { ...input, ownerId: uid, createdAt: serverTimestamp() }));
}

export function updateTicket(id: string, input: LotteryTicketInput) {
  return settle(updateDoc(doc(db, "lotteryTickets", id), { ...input }));
}

export function deleteTicket(id: string) {
  return settle(deleteDoc(doc(db, "lotteryTickets", id)));
}

/** Draw results from `fromDate` (YYYY-MM-DD) on, written by jobs/lottery-check.mts. */
export function subscribeLotteryResults(
  fromDate: string,
  onData: (results: LotteryResult[]) => void,
  onError: (e: Error) => void,
) {
  const q = query(resultsCol, where("date", ">=", fromDate));
  return onSnapshot(
    q,
    (snap) => {
      const results = snap.docs
        .map((d) => {
          const r = d.data();
          return { id: d.id, date: r.date, province: r.province, name: r.name, prizes: r.prizes } as LotteryResult;
        })
        .filter((r) => validPrizes(r.prizes ?? {}));
      onData(results);
    },
    onError,
  );
}

/* ---------- Expense book ---------- */

const expensesCol = collection(db, "expenses");

/** The user's entries dated from `from` to `to` (YYYY-MM-DD, inclusive), newest first. */
export function subscribeExpenses(
  uid: string,
  from: string,
  to: string,
  onData: (entries: Expense[]) => void,
  onError: (e: Error) => void,
) {
  const q = query(
    expensesCol,
    where("ownerId", "==", uid),
    where("date", ">=", from),
    where("date", "<=", to),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data({ serverTimestamps: "estimate" });
        return {
          entry: {
            id: d.id,
            ownerId: data.ownerId,
            type: data.type,
            amount: data.amount,
            category: data.category,
            date: data.date,
            note: data.note,
          } as Expense,
          created: toMillis(data.createdAt) ?? 0,
        };
      });
      // Newest day first; within a day, the latest entry first.
      rows.sort((x, y) => y.entry.date.localeCompare(x.entry.date) || y.created - x.created);
      onData(rows.map((r) => r.entry));
    },
    onError,
  );
}

export function createExpense(uid: string, input: ExpenseInput) {
  return settle(addDoc(expensesCol, { ...input, ownerId: uid, createdAt: serverTimestamp() }));
}

export function updateExpense(id: string, input: ExpenseInput) {
  return settle(updateDoc(doc(db, "expenses", id), { ...input }));
}

export function deleteExpense(id: string) {
  return settle(deleteDoc(doc(db, "expenses", id)));
}
