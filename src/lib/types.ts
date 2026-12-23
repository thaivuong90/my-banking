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

/** lotteryTickets/{id}: a southern lottery ticket (see src/lib/lottery.ts). */
export interface LotteryTicket {
  id: string;
  ownerId: string;
  /** Draw date, YYYY-MM-DD */
  drawDate: string;
  /** Station code, e.g. "dong-nai" */
  province: string;
  /** Station name shown before the results are in */
  provinceName: string;
  /** 6 digits, as printed */
  number: string;
  /** Identical tickets (same number, station and day) */
  quantity: number;
  note?: string;
}

export type LotteryTicketInput = Omit<LotteryTicket, "id" | "ownerId">;

/** expenses/{id}: one entry in the expense book (see src/lib/expenses.ts). */
export interface Expense {
  id: string;
  ownerId: string;
  type: "expense" | "income";
  /** Whole VND, > 0 */
  amount: number;
  /** Category code, e.g. "food" */
  category: string;
  /** YYYY-MM-DD */
  date: string;
  note?: string;
}

export type ExpenseInput = Omit<Expense, "id" | "ownerId">;

export type BankInput = Omit<Bank, "id" | "ownerId">;
export type AccountInput = Omit<Account, "id" | "ownerId">;

/** settings/{uid}: account-wide notification choices (on when not set). Phone
 * notifications are switched per device instead (deviceTokens). */
export interface NotificationSettings {
  /** The daily summary on Telegram. */
  notifyTelegram: boolean;
}
