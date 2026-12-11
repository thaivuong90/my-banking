"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

export type Lang = "en" | "vi";
export const LANGS: Lang[] = ["en", "vi"];

const en = {
  // Common
  loading: "Loading…",
  save: "Save",
  saving: "Saving…",
  cancel: "Cancel",
  edit: "Edit",
  delete: "Delete",
  me: "Me",
  unknownBank: "Unknown bank",
  language: "Language",

  // Navigation & sign-in
  navAccounts: "Savings accounts",
  navBanks: "Banks",
  signOut: "Sign out",
  signInSubtitle: "Track your savings accounts.",
  signInGoogle: "Sign in with Google",
  offline: "You're offline. Changes are saved on this device and will sync when you reconnect.",

  // Accounts page
  accountsTitle: "Savings accounts",
  addAccount: "Add account",
  accountNumber: "Account number",
  searchPlaceholder: "Search…",
  bank: "Bank",
  allBanks: "All banks",
  owner: "Owner",
  allOwners: "All owners",
  startFrom: "Start from",
  startTo: "Start to",
  showingOf: "Showing {shown} of {total} accounts",
  clearFilters: "Clear filters",
  statAccounts: "Accounts",
  statPrincipal: "Total principal",
  statProfitToDate: "Profit to date",
  statProfitSub: "of {amount} at maturity",
  statAtMaturity: "Total at maturity",
  addBankFirstBefore: "Add a bank first on the ",
  addBankFirstAfter: " page.",
  noAccounts: "No savings accounts yet.",
  noMatch: "No accounts match these filters.",
  monthsShort: "{n} mo",
  accountsCount: "{n} accounts",
  dueSoonCount: "{n} near maturity",
  expandAll: "Expand all",
  collapseAll: "Collapse all",
  colOriginal: "Original amount",
  colRate: "Rate",
  colTerm: "Term",
  colDates: "Start → Maturity",
  colProfit: "Profit to date",
  confirmDeleteAccount: "Delete this savings account at {bank}?",
  addAccountTitle: "Add savings account",
  editAccountTitle: "Edit savings account",
  matured: "Matured",
  daysProgress: "{days}/{total} days",
  enteredManually: "Entered manually",

  // Maturity labels
  maturesToday: "Matures today",
  maturesTomorrow: "Matures tomorrow",
  maturesIn: "Matures in {n} days",
  maturedYesterday: "Matured yesterday",
  maturedAgo: "Matured {n} days ago",

  // Account form
  fAccountNumber: "Account number (ID)",
  fForSomeoneElse: "Belongs to someone else (I manage it for them)",
  fOwnerPlaceholder: "Owner's name, e.g. Mẹ",
  fAmount: "Original amount",
  fRate: "Interest rate (% / year)",
  fTerm: "Term (months)",
  fStart: "Start date",
  fMaturity: "Maturity date",
  reset: "Reset",
  fromTerm: "From term: {date}",
  profitAtMaturity: "Profit at maturity",
  enterManually: "Enter manually",
  estimate: "Estimate: {amount}",
  formula: "{amount} × {rate}% × {days} days ÷ {year}",
  profitToDateLine: "Profit to date:",
  maturedLower: "matured",
  fNote: "Note (optional)",
  eChooseBank: "Choose a bank.",
  eNumberRequired: "Account number (ID) is required.",
  eDuplicate: "Account number {number} already exists at {bank}.",
  thisBank: "this bank",
  eOwner: "Enter the owner's name.",
  eAmount: "Original amount must be greater than 0.",
  eRate: "Interest rate must be 0 or more.",
  eTerm: "Term must be a whole number of months.",
  eStart: "Start date is required.",
  eMaturity: "Maturity date is required.",
  eMaturityAfter: "Maturity date must be after the start date.",
  eMaturityWithin: "Maturity date must be within the {months}-month term (on or before {date}).",
  eProfit: "Profit amount must be 0 or more.",

  // Banks page & bank form
  banksTitle: "Banks",
  addVnBanks: "Add Vietnamese banks",
  addBank: "Add bank",
  noBanks: "No banks yet. Tap “Add Vietnamese banks” to pick from the list, or “Add bank” for any other.",
  accountCountOne: "1 savings account",
  accountCountMany: "{n} savings accounts",
  confirmDeleteBank: "Delete bank “{name}”?",
  editBank: "Edit bank",
  bankName: "Bank name",
  logoOptional: "Logo (optional)",
  uploadFile: "Upload file",
  fromUrl: "From URL",
  chooseImage: "Choose image…",
  processing: "Processing…",
  uploadHint: "PNG, JPG, WebP or SVG. Resized to 128 px.",
  urlHint: "Link to an image. If the website removes it, the bank's initials show instead.",
  removeLogo: "Remove logo",
  builtInLogo: "Using the built-in logo for this bank. Upload or link one to replace it.",
  eBankName: "Bank name is required.",
  eBankDuplicate: "A bank with this name already exists.",
  eLogoUrl: "The logo URL must start with https://",
  eBankHasAccounts: "This bank still has savings accounts. Delete or move them first.",
  eImageType: "Please choose an image file.",
  eImageBig: "That image is larger than 10 MB.",
  eImageRead: "This image could not be read.",
  eImageCanvas: "This browser can't process images.",
  eLogoTooLarge: "The logo is too large after resizing.",

  // Bank import & bank dropdown
  importSearch: "Search, e.g. Vietcombank, VCB, Ngoại Thương",
  selectAll: "Select all ({n})",
  selectAllShown: "Select all shown ({n})",
  includeOther: "Include e-wallets & finance companies",
  noBankMatch: "No bank matches.",
  added: "Added",
  eSelectOne: "Select at least one bank.",
  adding: "Adding…",
  addOneBank: "Add 1 bank",
  addNBanks: "Add {n} banks",
  chooseBank: "Choose a bank",
  searchBank: "Search bank…",

  // Bell
  notifications: "Notifications",
  notifySettings: "Notification settings",
  notifyInApp: "In App",
  notifyInAppHint: "Bell alerts and the daily phone notification",
  notifyTelegram: "Telegram",
  notifyTelegramHint: "The daily summary on Telegram",
  inAppOff: "In-app notifications are off. Turn them on in the settings above.",
  notificationsAria: "Notifications ({n} unread)",
  markAllRead: "Mark all as read",
  tabAll: "All ({n})",
  tabUnread: "Unread ({n})",
  allCaughtUp: "All caught up.",
  noNotifications: "No notifications.",
  markRead: "Mark as read",
  markUnread: "Mark as unread",
  type_error: "Matured",
  type_warning: "Maturing soon",
  type_info: "Info",
  msgDue: "{name} matures on {date}.",
  msgMatured: "{name} matured on {date}.",
  pushChecking: "Checking phone notifications…",
  pushError: "Couldn't turn on phone notifications.",
  pushOffer: "Get phone notifications even when the app is closed.",
  tryAgain: "Try again",
  turnOn: "Turn on",
  pushDenied:
    "Phone notifications are blocked for this site. Allow them in the browser's site settings (🔒 next to the address, or Android Settings → Apps → My Banking → Notifications), then reopen the app.",
  pushUnsupported: "Phone notifications aren't available here.",
  pushNotConfigured: "Phone notifications aren't set up yet (VAPID_KEY is empty in src/lib/push.ts).",
  pushOn: "Phone notifications are on for this device.",
  permissionNotGranted: "Permission was not granted. Tap Turn on and choose Allow.",
  pushDev: "Push only works on the deployed site, not npm run dev.",
  pushNotBrowser: "Not running in a browser.",
  pushHttps: "The page must be opened over https.",
  pushNoSw: "This browser has no service worker support (private/incognito mode?).",
  pushIphone: "On iPhone, add the app to the Home Screen first (iOS 16.4+), then open it from there.",
  pushNoNotif: "This browser doesn't support notifications.",
  pushNoPushManager: "This browser doesn't support push messages.",
  pushFcmUnsupported: "Firebase Messaging isn't supported in this browser.",
};

export type MessageKey = keyof typeof en;

const vi: Record<MessageKey, string> = {
  loading: "Đang tải…",
  save: "Lưu",
  saving: "Đang lưu…",
  cancel: "Hủy",
  edit: "Sửa",
  delete: "Xóa",
  me: "Tôi",
  unknownBank: "Ngân hàng không rõ",
  language: "Ngôn ngữ",

  navAccounts: "Sổ tiết kiệm",
  navBanks: "Ngân hàng",
  signOut: "Đăng xuất",
  signInSubtitle: "Theo dõi các sổ tiết kiệm của bạn.",
  signInGoogle: "Đăng nhập bằng Google",
  offline: "Bạn đang ngoại tuyến. Thay đổi được lưu trên thiết bị này và sẽ đồng bộ khi có mạng.",

  accountsTitle: "Sổ tiết kiệm",
  addAccount: "Thêm sổ",
  accountNumber: "Số tài khoản",
  searchPlaceholder: "Tìm…",
  bank: "Ngân hàng",
  allBanks: "Tất cả ngân hàng",
  owner: "Chủ sổ",
  allOwners: "Tất cả",
  startFrom: "Gửi từ ngày",
  startTo: "Gửi đến ngày",
  showingOf: "Hiển thị {shown}/{total} sổ",
  clearFilters: "Xóa bộ lọc",
  statAccounts: "Số sổ",
  statPrincipal: "Tổng tiền gốc",
  statProfitToDate: "Lãi đến hôm nay",
  statProfitSub: "trên {amount} khi đáo hạn",
  statAtMaturity: "Tổng khi đáo hạn",
  addBankFirstBefore: "Hãy thêm ngân hàng trước ở trang ",
  addBankFirstAfter: ".",
  noAccounts: "Chưa có sổ tiết kiệm nào.",
  noMatch: "Không có sổ nào khớp bộ lọc.",
  monthsShort: "{n} tháng",
  accountsCount: "{n} sổ",
  dueSoonCount: "{n} sổ sắp/đã đáo hạn",
  expandAll: "Mở tất cả",
  collapseAll: "Thu gọn tất cả",
  colOriginal: "Tiền gốc",
  colRate: "Lãi suất",
  colTerm: "Kỳ hạn",
  colDates: "Ngày gửi → Đáo hạn",
  colProfit: "Lãi đến hôm nay",
  confirmDeleteAccount: "Xóa sổ tiết kiệm tại {bank}?",
  addAccountTitle: "Thêm sổ tiết kiệm",
  editAccountTitle: "Sửa sổ tiết kiệm",
  matured: "Đã đáo hạn",
  daysProgress: "{days}/{total} ngày",
  enteredManually: "Nhập thủ công",

  maturesToday: "Đáo hạn hôm nay",
  maturesTomorrow: "Đáo hạn ngày mai",
  maturesIn: "Đáo hạn sau {n} ngày",
  maturedYesterday: "Đã đáo hạn hôm qua",
  maturedAgo: "Đã đáo hạn {n} ngày trước",

  fAccountNumber: "Số tài khoản (ID)",
  fForSomeoneElse: "Sổ của người khác (tôi quản lý giúp)",
  fOwnerPlaceholder: "Tên chủ sổ, ví dụ: Mẹ",
  fAmount: "Tiền gốc",
  fRate: "Lãi suất (%/năm)",
  fTerm: "Kỳ hạn (tháng)",
  fStart: "Ngày gửi",
  fMaturity: "Ngày đáo hạn",
  reset: "Đặt lại",
  fromTerm: "Theo kỳ hạn: {date}",
  profitAtMaturity: "Lãi khi đáo hạn",
  enterManually: "Nhập thủ công",
  estimate: "Ước tính: {amount}",
  formula: "{amount} × {rate}% × {days} ngày ÷ {year}",
  profitToDateLine: "Lãi đến hôm nay:",
  maturedLower: "đã đáo hạn",
  fNote: "Ghi chú (không bắt buộc)",
  eChooseBank: "Hãy chọn ngân hàng.",
  eNumberRequired: "Cần nhập số tài khoản (ID).",
  eDuplicate: "Số tài khoản {number} đã có tại {bank}.",
  thisBank: "ngân hàng này",
  eOwner: "Hãy nhập tên chủ sổ.",
  eAmount: "Tiền gốc phải lớn hơn 0.",
  eRate: "Lãi suất phải từ 0 trở lên.",
  eTerm: "Kỳ hạn phải là số tháng nguyên.",
  eStart: "Cần nhập ngày gửi.",
  eMaturity: "Cần nhập ngày đáo hạn.",
  eMaturityAfter: "Ngày đáo hạn phải sau ngày gửi.",
  eMaturityWithin: "Ngày đáo hạn phải nằm trong kỳ hạn {months} tháng (trước hoặc vào {date}).",
  eProfit: "Tiền lãi phải từ 0 trở lên.",

  banksTitle: "Ngân hàng",
  addVnBanks: "Thêm ngân hàng Việt Nam",
  addBank: "Thêm ngân hàng",
  noBanks: "Chưa có ngân hàng nào. Bấm “Thêm ngân hàng Việt Nam” để chọn từ danh sách, hoặc “Thêm ngân hàng” để tự thêm.",
  accountCountOne: "1 sổ tiết kiệm",
  accountCountMany: "{n} sổ tiết kiệm",
  confirmDeleteBank: "Xóa ngân hàng “{name}”?",
  editBank: "Sửa ngân hàng",
  bankName: "Tên ngân hàng",
  logoOptional: "Logo (không bắt buộc)",
  uploadFile: "Tải tệp lên",
  fromUrl: "Từ URL",
  chooseImage: "Chọn ảnh…",
  processing: "Đang xử lý…",
  uploadHint: "PNG, JPG, WebP hoặc SVG. Tự thu nhỏ còn 128 px.",
  urlHint: "Đường dẫn tới ảnh. Nếu trang web gỡ ảnh, chữ viết tắt của ngân hàng sẽ hiện thay.",
  removeLogo: "Xóa logo",
  builtInLogo: "Đang dùng logo có sẵn của ngân hàng này. Tải lên hoặc dán link để thay.",
  eBankName: "Cần nhập tên ngân hàng.",
  eBankDuplicate: "Đã có ngân hàng với tên này.",
  eLogoUrl: "URL logo phải bắt đầu bằng https://",
  eBankHasAccounts: "Ngân hàng này vẫn còn sổ tiết kiệm. Hãy xóa hoặc chuyển các sổ đó trước.",
  eImageType: "Hãy chọn một tệp ảnh.",
  eImageBig: "Ảnh lớn hơn 10 MB.",
  eImageRead: "Không đọc được ảnh này.",
  eImageCanvas: "Trình duyệt này không xử lý được ảnh.",
  eLogoTooLarge: "Logo vẫn quá lớn sau khi thu nhỏ.",

  importSearch: "Tìm, ví dụ: Vietcombank, VCB, Ngoại Thương",
  selectAll: "Chọn tất cả ({n})",
  selectAllShown: "Chọn tất cả đang hiện ({n})",
  includeOther: "Gồm cả ví điện tử & công ty tài chính",
  noBankMatch: "Không có ngân hàng phù hợp.",
  added: "Đã thêm",
  eSelectOne: "Hãy chọn ít nhất một ngân hàng.",
  adding: "Đang thêm…",
  addOneBank: "Thêm 1 ngân hàng",
  addNBanks: "Thêm {n} ngân hàng",
  chooseBank: "Chọn ngân hàng",
  searchBank: "Tìm ngân hàng…",

  notifications: "Thông báo",
  notifySettings: "Cài đặt thông báo",
  notifyInApp: "Trong ứng dụng",
  notifyInAppHint: "Chuông thông báo và thông báo hằng ngày trên điện thoại",
  notifyTelegram: "Telegram",
  notifyTelegramHint: "Bản tóm tắt hằng ngày qua Telegram",
  inAppOff: "Thông báo trong ứng dụng đang tắt. Bật lại ở phần cài đặt phía trên.",
  notificationsAria: "Thông báo ({n} chưa đọc)",
  markAllRead: "Đánh dấu đã đọc tất cả",
  tabAll: "Tất cả ({n})",
  tabUnread: "Chưa đọc ({n})",
  allCaughtUp: "Đã đọc hết.",
  noNotifications: "Không có thông báo.",
  markRead: "Đánh dấu đã đọc",
  markUnread: "Đánh dấu chưa đọc",
  type_error: "Đã đáo hạn",
  type_warning: "Sắp đáo hạn",
  type_info: "Thông tin",
  msgDue: "{name} đáo hạn vào {date}.",
  msgMatured: "{name} đã đáo hạn vào {date}.",
  pushChecking: "Đang kiểm tra thông báo điện thoại…",
  pushError: "Không bật được thông báo điện thoại.",
  pushOffer: "Nhận thông báo trên điện thoại kể cả khi đã đóng ứng dụng.",
  tryAgain: "Thử lại",
  turnOn: "Bật",
  pushDenied:
    "Thông báo điện thoại đang bị chặn cho trang này. Hãy cho phép trong cài đặt trang của trình duyệt (🔒 cạnh địa chỉ, hoặc Cài đặt Android → Ứng dụng → My Banking → Thông báo), rồi mở lại ứng dụng.",
  pushUnsupported: "Không dùng được thông báo điện thoại ở đây.",
  pushNotConfigured: "Chưa cài đặt thông báo điện thoại (VAPID_KEY trong src/lib/push.ts đang trống).",
  pushOn: "Đã bật thông báo điện thoại trên thiết bị này.",
  permissionNotGranted: "Chưa được cấp quyền. Bấm Bật và chọn Cho phép.",
  pushDev: "Thông báo đẩy chỉ chạy trên trang đã triển khai, không chạy với npm run dev.",
  pushNotBrowser: "Không chạy trong trình duyệt.",
  pushHttps: "Trang phải được mở qua https.",
  pushNoSw: "Trình duyệt này không hỗ trợ service worker (đang ở chế độ ẩn danh?).",
  pushIphone: "Trên iPhone, hãy thêm ứng dụng vào Màn hình chính trước (iOS 16.4+), rồi mở từ đó.",
  pushNoNotif: "Trình duyệt này không hỗ trợ thông báo.",
  pushNoPushManager: "Trình duyệt này không hỗ trợ thông báo đẩy.",
  pushFcmUnsupported: "Firebase Messaging không hỗ trợ trình duyệt này.",
};

const MESSAGES: Record<Lang, Record<MessageKey, string>> = { en, vi };

/** True when `s` is one of the message keys (used for errors thrown as keys). */
export function isMessageKey(s: string): s is MessageKey {
  return s in en;
}

export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  const text = MESSAGES[lang][key] ?? en[key];
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;
}

/** "2026-12-15" -> "15/12/2026" (both languages; Vietnam uses day/month/year). */
export function formatDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

// ---- Current language: stored per device in localStorage ----

const STORAGE_KEY = "lang";
const EVENT = "my-banking-lang";

function readLang(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "en" || saved === "vi") return saved;
  return navigator.language?.toLowerCase().startsWith("vi") ? "vi" : "en";
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  /** Translates an Error whose message is a message key; other messages pass through. */
  tError: (e: unknown) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as Lang);

  const setLang = useCallback((next: Lang) => {
    localStorage.setItem(STORAGE_KEY, next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      tError: (e) => {
        const msg = e instanceof Error ? e.message : String(e);
        return isMessageKey(msg) ? translate(lang, msg) : msg;
      },
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT must be used inside LanguageProvider");
  return ctx;
}
