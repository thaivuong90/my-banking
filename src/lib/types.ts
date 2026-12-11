export interface Bank {
  id: string;
  ownerId: string;
  name: string;
  /** https:// link or a small image data URL (stored in Firestore, no Storage needed). "" = none. */
  logoUrl?: string;
}

export interface Account {
  id: string;
  ownerId: string;
  bankId: string;
  /** Account number / ID printed by the bank. Text, so leading zeros are kept. */
  accountNumber?: string;
  /** Real owner when you manage the account for someone else (e.g. "Mẹ"). Empty = yours. */
  holderName?: string;
  originalAmount: number;
  /** Annual interest rate in percent, e.g. 6.5 */
  interestRate: number;
  termMonths: number;
  /** ISO date YYYY-MM-DD */
  startDate: string;
  /** ISO date YYYY-MM-DD. Missing on accounts saved before this field existed. */
  maturityDate?: string;
  /** true when the maturity date was typed in instead of start date + term */
  maturityOverridden?: boolean;
  /** Legacy (before the notifications collection): maturity date whose alert was read. */
  alertReadFor?: string;
  profitAmount: number;
  /** true when the profit was typed in instead of using the estimate */
  profitOverridden: boolean;
  note?: string;
}

export type NotificationType = "error" | "info" | "warning";

/**
 * notifications/{id}. Maturity alerts use the id `{accountId}_{maturityDate}_{due|matured}`
 * so the same alert is never created twice.
 */
export interface AppNotification {
  id: string;
  ownerId: string;
  message: string;
  read: boolean;
  type: NotificationType;
  /** milliseconds since epoch */
  createdAt: number;
  /** milliseconds since epoch, or null while unread */
  readAt: number | null;
}

export type BankInput = Omit<Bank, "id" | "ownerId">;
export type AccountInput = Omit<Account, "id" | "ownerId">;

/** settings/{uid}: which notification channels are on (both on when not set). */
export interface NotificationSettings {
  /** Bell alerts in the app and the daily phone (push) summary. */
  notifyInApp: boolean;
  /** The daily summary on Telegram. */
  notifyTelegram: boolean;
}
