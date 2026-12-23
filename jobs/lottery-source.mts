/**
 * Reads southern lottery results from minhngoc.net.vn (one page per draw day).
 *
 * The parser is strict on purpose: a station is only returned when every
 * prize tier has exactly the expected numbers (see TIER_SHAPE), so a page
 * that is still being filled in (before about 16:40) or a changed layout
 * gives "problems" instead of wrong results.
 *
 * Check the parser against a saved page: PARSE_FILE=page.html DATE=2026-12-23 npm run lottery-check
 */
import { stationCode, TIER_SHAPE, TIERS, validPrizes, type Prizes, type PrizeTier } from "../src/lib/lottery.ts";

export interface ParsedStation {
  province: string;
  name: string;
  prizes: Prizes;
}

export interface ParsedDay {
  stations: ParsedStation[];
  /** Why stations or the whole day were skipped, for the log. */
  problems: string[];
}

export function sourceUrl(date: string): string {
  const [y, m, d] = date.split("-");
  return `https://www.minhngoc.net.vn/ket-qua-xo-so/mien-nam/${d}-${m}-${y}.html`;
}

export async function fetchDay(date: string): Promise<ParsedDay> {
  const url = sourceUrl(date);
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; lottery-check)",
      "Accept-Language": "vi,en;q=0.5",
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) return { stations: [], problems: [`${url}: HTTP ${res.status}`] };
  return parseDay(await res.text(), date);
}

const stripTags = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The stations drawn on `date` in a minhngoc results page. */
export function parseDay(html: string, date: string): ParsedDay {
  const [y, m, d] = date.split("-");
  const wanted = `${d}/${m}/${y}`;
  const problems: string[] = [];

  // A page can hold several days, each in its own box; keep the box(es) for `date`.
  let boxes = html.split(/class="box_kqxs"/).slice(1);
  if (boxes.length === 0) boxes = [html];
  boxes = boxes.filter((box) => {
    const header = box.slice(0, Math.max(0, box.search(/class="rightcl"/)) || 3000);
    return header.includes(wanted);
  });
  if (boxes.length === 0) {
    return { stations: [], problems: [`no results box dated ${wanted} (not drawn yet, or the page layout changed)`] };
  }

  const stations: ParsedStation[] = [];
  const seen = new Set<string>();
  for (const box of boxes) {
    // One table per station: name in td.tinh, numbers in td.giai8 … td.giaidb.
    for (const block of box.split(/class="rightcl"/).slice(1)) {
      const nameHtml = /class="tinh"[^>]*>([\s\S]*?)<\/td>/.exec(block)?.[1];
      const name = nameHtml ? stripTags(nameHtml) : "";
      if (!name) {
        problems.push("a station without a name");
        continue;
      }
      const province = stationCode(name);
      if (seen.has(province)) continue;

      const prizes: Partial<Record<PrizeTier, string[]>> = {};
      for (const tier of TIERS) {
        const cls = tier === "db" ? "giaidb" : `giai${tier.slice(1)}`;
        const cell = new RegExp(`class="${cls}"[^>]*>([\\s\\S]*?)</td>`).exec(block)?.[1] ?? "";
        prizes[tier] = stripTags(cell).match(/\d+/g) ?? [];
      }
      if (!validPrizes(prizes)) {
        const shape = TIERS.map((t) => `${t}:${prizes[t]?.length ?? 0}/${TIER_SHAPE[t].count}`).join(" ");
        problems.push(`${name}: incomplete (${shape})`);
        continue;
      }
      seen.add(province);
      stations.push({ province, name, prizes });
    }
  }
  if (stations.length === 0 && problems.length === 0) problems.push(`no stations found for ${wanted}`);
  return { stations, problems };
}
