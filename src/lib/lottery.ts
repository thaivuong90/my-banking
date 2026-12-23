/**
 * Southern Vietnam lottery (xổ số kiến thiết miền Nam): stations, weekly
 * schedule, prize table and ticket checking. Shared by the app and
 * jobs/lottery-check.mts, so it is plain TypeScript with no imports.
 */

export interface Station {
  code: string;
  name: string;
}

/** The southern stations (đài). Codes are slugs of the names. */
export const STATIONS: Station[] = [
  { code: "tp-hcm", name: "TP. Hồ Chí Minh" },
  { code: "dong-thap", name: "Đồng Tháp" },
  { code: "ca-mau", name: "Cà Mau" },
  { code: "ben-tre", name: "Bến Tre" },
  { code: "vung-tau", name: "Vũng Tàu" },
  { code: "bac-lieu", name: "Bạc Liêu" },
  { code: "dong-nai", name: "Đồng Nai" },
  { code: "can-tho", name: "Cần Thơ" },
  { code: "soc-trang", name: "Sóc Trăng" },
  { code: "tay-ninh", name: "Tây Ninh" },
  { code: "an-giang", name: "An Giang" },
  { code: "binh-thuan", name: "Bình Thuận" },
  { code: "vinh-long", name: "Vĩnh Long" },
  { code: "binh-duong", name: "Bình Dương" },
  { code: "tra-vinh", name: "Trà Vinh" },
  { code: "long-an", name: "Long An" },
  { code: "binh-phuoc", name: "Bình Phước" },
  { code: "hau-giang", name: "Hậu Giang" },
  { code: "tien-giang", name: "Tiền Giang" },
  { code: "kien-giang", name: "Kiên Giang" },
  { code: "da-lat", name: "Đà Lạt" },
];

/**
 * Weekday (0 = Sunday) → the stations that usually draw that day. Only a
 * hint for the ticket form and for which results to expect: the stations in
 * the fetched results are what counts.
 */
export const SCHEDULE: Record<number, string[]> = {
  0: ["tien-giang", "kien-giang", "da-lat"],
  1: ["tp-hcm", "dong-thap", "ca-mau"],
  2: ["ben-tre", "vung-tau", "bac-lieu"],
  3: ["dong-nai", "can-tho", "soc-trang"],
  4: ["tay-ninh", "an-giang", "binh-thuan"],
  5: ["vinh-long", "binh-duong", "tra-vinh"],
  6: ["tp-hcm", "long-an", "binh-phuoc", "hau-giang"],
};

/** Draw time in Vietnam; full results are usually published by about 16:40. */
export const DRAW_TIME = "16:15";

/** 0 = Sunday … 6 = Saturday for a YYYY-MM-DD date. */
export function weekday(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

/** YYYY-MM-DD plus `days` (negative to go back). */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function scheduledStations(iso: string): Station[] {
  return (SCHEDULE[weekday(iso)] ?? []).map((code) => ({ code, name: stationName(code) }));
}

/** "Hồ Chí Minh" → "ho-chi-minh" */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Other names the result sites use for a station. */
const ALIASES: Record<string, string> = {
  "ho-chi-minh": "tp-hcm",
  "tp-ho-chi-minh": "tp-hcm",
  "thanh-pho-ho-chi-minh": "tp-hcm",
  "tphcm": "tp-hcm",
  "hcm": "tp-hcm",
  "ba-ria-vung-tau": "vung-tau",
  "brvt": "vung-tau",
  "lam-dong": "da-lat",
};

/** The station code for a name as printed by a result site. */
export function stationCode(name: string): string {
  const slug = slugify(name).replace(/^(xo-so|xs)-/, "");
  return ALIASES[slug] ?? slug;
}

export function stationName(code: string): string {
  return STATIONS.find((s) => s.code === code)?.name ?? code;
}

/* ---------- Prizes ---------- */

export type PrizeTier = "db" | "g1" | "g2" | "g3" | "g4" | "g5" | "g6" | "g7" | "g8";
/** Tiers from the top prize down. */
export const TIERS: PrizeTier[] = ["db", "g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8"];

/** How many numbers each tier has and how many digits each number has. */
export const TIER_SHAPE: Record<PrizeTier, { count: number; digits: number }> = {
  db: { count: 1, digits: 6 },
  g1: { count: 1, digits: 5 },
  g2: { count: 1, digits: 5 },
  g3: { count: 2, digits: 5 },
  g4: { count: 7, digits: 5 },
  g5: { count: 1, digits: 4 },
  g6: { count: 3, digits: 4 },
  g7: { count: 1, digits: 3 },
  g8: { count: 1, digits: 2 },
};

/** A prize a ticket can win: a tier, the consolation prize next to the top one, or the encouragement prize. */
export type PrizeKind = PrizeTier | "phuDb" | "kk";

/** Prize per 10.000đ ticket (miền Nam). */
export const PRIZE_VALUE: Record<PrizeKind, number> = {
  db: 2_000_000_000,
  phuDb: 50_000_000,
  g1: 30_000_000,
  g2: 15_000_000,
  g3: 10_000_000,
  kk: 6_000_000,
  g4: 3_000_000,
  g5: 1_000_000,
  g6: 400_000,
  g7: 200_000,
  g8: 100_000,
};

export const PRIZE_LABEL: Record<"en" | "vi", Record<PrizeKind, string>> = {
  vi: {
    db: "Giải đặc biệt",
    phuDb: "Giải phụ đặc biệt",
    kk: "Giải khuyến khích",
    g1: "Giải nhất",
    g2: "Giải nhì",
    g3: "Giải ba",
    g4: "Giải tư",
    g5: "Giải năm",
    g6: "Giải sáu",
    g7: "Giải bảy",
    g8: "Giải tám",
  },
  en: {
    db: "Special prize",
    phuDb: "Second-to-special prize",
    kk: "Consolation prize",
    g1: "1st prize",
    g2: "2nd prize",
    g3: "3rd prize",
    g4: "4th prize",
    g5: "5th prize",
    g6: "6th prize",
    g7: "7th prize",
    g8: "8th prize",
  },
};

/** Short tier labels for the results table. */
export const TIER_SHORT: Record<PrizeTier, string> = {
  db: "ĐB",
  g1: "G1",
  g2: "G2",
  g3: "G3",
  g4: "G4",
  g5: "G5",
  g6: "G6",
  g7: "G7",
  g8: "G8",
};

export type Prizes = Record<PrizeTier, string[]>;

/** lotteryResults/{date}_{province}, written by jobs/lottery-check.mts. */
export interface LotteryResult {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** Station code, e.g. "dong-nai" */
  province: string;
  /** Station name as published */
  name: string;
  prizes: Prizes;
}

export const resultId = (date: string, province: string) => `${date}_${province}`;

/** True when every tier has exactly the expected count of numbers with the expected digits. */
export function validPrizes(p: Partial<Record<string, unknown>>): p is Prizes {
  return TIERS.every((tier) => {
    const list = p[tier];
    const { count, digits } = TIER_SHAPE[tier];
    return (
      Array.isArray(list) &&
      list.length === count &&
      list.every((n) => typeof n === "string" && n.length === digits && /^\d+$/.test(n))
    );
  });
}

/** A prize won by one ticket; `number` is the winning number that matched. */
export interface Win {
  kind: PrizeKind;
  number: string;
  value: number;
}

/**
 * Every prize one 6-digit ticket wins (a ticket can win several):
 *   - Đặc biệt: all 6 digits; Phụ đặc biệt: the last 5 match but the first doesn't;
 *   - Khuyến khích: the first digit matches and exactly one of the other 5 doesn't;
 *   - Giải 1–8: the ticket ends with the prize number.
 */
export function checkTicket(ticket: string, prizes: Prizes): Win[] {
  const wins: Win[] = [];
  const db = prizes.db[0];
  if (!/^\d{6}$/.test(ticket) || !db) return wins;
  const win = (kind: PrizeKind, number: string) => wins.push({ kind, number, value: PRIZE_VALUE[kind] });

  if (ticket === db) win("db", db);
  else if (ticket.slice(1) === db.slice(1)) win("phuDb", db);
  else if (ticket[0] === db[0] && [...ticket.slice(1)].filter((c, i) => c !== db[i + 1]).length === 1) {
    win("kk", db);
  }
  for (const tier of TIERS) {
    if (tier === "db") continue;
    for (const n of prizes[tier]) if (ticket.endsWith(n)) win(tier, n);
  }
  return wins;
}

/** Total won by `quantity` identical tickets. */
export const totalWon = (wins: Win[], quantity: number) =>
  wins.reduce((t, w) => t + w.value, 0) * quantity;
