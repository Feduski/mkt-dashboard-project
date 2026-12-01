import type { Currency } from "./types";

const symbol: Record<Currency, string> = { ARS: "$", USD: "US$" };

export function money(n: number, currency: Currency, opts: { compact?: boolean } = {}) {
  const abs = Math.abs(n);
  if (opts.compact && abs >= 1000) {
    const units: [number, string][] = [
      [1e9, " mil M"],
      [1e6, " M"],
      [1e3, " mil"],
    ];
    for (const [v, u] of units) {
      if (abs >= v) {
        return `${symbol[currency]} ${(n / v).toLocaleString("es-AR", { maximumFractionDigits: 1 })}${u}`;
      }
    }
  }
  const digits = currency === "USD" || abs < 100 ? 2 : 0;
  return `${symbol[currency]} ${n.toLocaleString("es-AR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function num(n: number, opts: { compact?: boolean; decimals?: number } = {}) {
  if (opts.compact && Math.abs(n) >= 1000) {
    if (Math.abs(n) >= 1e6) return `${(n / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;
    return `${(n / 1e3).toLocaleString("es-AR", { maximumFractionDigits: 1 })} mil`;
  }
  return n.toLocaleString("es-AR", { maximumFractionDigits: opts.decimals ?? 0 });
}

export function pct(n: number, decimals = 0) {
  return `${(n * 100).toLocaleString("es-AR", { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}%`;
}

export function signedPct(n: number) {
  const s = pct(Math.abs(n));
  return n > 0.0005 ? `+${s}` : n < -0.0005 ? `−${s}` : s;
}

const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function shortDate(iso: string) {
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${months[m - 1]}`;
}

export function dateTime(iso: string) {
  const time = iso.slice(11, 16);
  return time ? `${shortDate(iso)}, ${time}` : shortDate(iso);
}
