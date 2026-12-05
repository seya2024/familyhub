// Ethiopian <-> Gregorian date conversion utilities.
// Storage format across the app remains Gregorian ISO (YYYY-MM-DD).
// This keeps the backend/DB unchanged while allowing Ethiopian calendar UI.

export type EthDate = { year: number; month: number; day: number };
export type GregDate = { year: number; month: number; day: number };

function div(a: number, b: number) { return Math.floor(a / b); }
function mod(a: number, b: number) { return a - b * div(a, b); }

export function gregToJdn(y: number, m: number, d: number): number {
  return div(1461 * (y + 4800 + div(m - 14, 12)), 4)
    + div(367 * (m - 2 - 12 * div(m - 14, 12)), 12)
    - div(3 * div(y + 4900 + div(m - 14, 12), 100), 4)
    + d - 32075;
}

export function jdnToGreg(jdn: number): GregDate {
  let l = jdn + 68569;
  const n = div(4 * l, 146097);
  l = l - div(146097 * n + 3, 4);
  const i = div(4000 * (l + 1), 1461001);
  l = l - div(1461 * i, 4) + 31;
  const j = div(80 * l, 2447);
  const day = l - div(2447 * j, 80);
  l = div(j, 11);
  const month = j + 2 - 12 * l;
  const year = 100 * (n - 49) + i + l;
  return { year, month, day };
}

export function ethToJdn(y: number, m: number, d: number): number {
  return 1723856 + 365 * (y - 1) + div(y, 4) + 30 * (m - 1) + d - 1;
}

export function jdnToEth(jdn: number): EthDate {
  const r = mod(jdn - 1723856, 1461);
  const n = mod(r, 365) + 365 * div(r, 1460);
  const year = 4 * div(jdn - 1723856, 1461) + div(r, 365) - div(r, 1460);
  const month = div(n, 30) + 1;
  const day = mod(n, 30) + 1;
  return { year, month, day };
}

export function gregToEth(g: GregDate): EthDate { return jdnToEth(gregToJdn(g.year, g.month, g.day)); }
export function ethToGreg(e: EthDate): GregDate { return jdnToGreg(ethToJdn(e.year, e.month, e.day)); }

export function parseIsoDate(iso?: string | null): GregDate | null {
  if (!iso) return null;
  const m = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: +m[1], month: +m[2], day: +m[3] };
}
export function toIsoDate(g: GregDate): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${g.year}-${pad(g.month)}-${pad(g.day)}`;
}
export function ethToIso(e: EthDate): string { return toIsoDate(ethToGreg(e)); }
export function isoToEth(iso?: string | null): EthDate | null { const g = parseIsoDate(iso); return g ? gregToEth(g) : null; }

export const ETH_MONTHS_EN = ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'];
export const ETH_MONTHS_AM = ['መስከረም','ጥቅምት','ኅዳር','ታኅሳስ','ጥር','የካቲት','መጋቢት','ሚያዝያ','ግንቦት','ሰኔ','ሐምሌ','ነሐሴ','ጳጉሜ'];

export function isEthLeapYear(y: number): boolean { return y % 4 === 3; }
export function ethMonthDays(y: number, m: number): number { if (m >= 1 && m <= 12) return 30; if (m === 13) return isEthLeapYear(y) ? 6 : 5; return 30; }
export function todayEth(): EthDate { const n = new Date(); return gregToEth({ year: n.getFullYear(), month: n.getMonth() + 1, day: n.getDate() }); }
