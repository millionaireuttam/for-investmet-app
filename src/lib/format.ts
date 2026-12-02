import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const fmtCache = new Map<string, Intl.NumberFormat>();
function nf(key: string, opts: Intl.NumberFormatOptions, locale = "en-IN") {
  const k = locale + key;
  let f = fmtCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    fmtCache.set(k, f);
  }
  return f;
}

function localeFor(currency?: string) {
  return !currency || currency === "INR" ? "en-IN" : "en-US";
}

export function formatPrice(v: number | null | undefined, currency = "INR", opts: { symbol?: boolean } = {}) {
  if (v == null || !Number.isFinite(v)) return "—";
  const showSymbol = opts.symbol ?? true;
  const locale = localeFor(currency);
  if (!showSymbol) return nf(`num2`, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, locale).format(v);
  try {
    return nf(`cur:${currency}`, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }, locale).format(v);
  } catch {
    return nf(`num2`, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, locale).format(v);
  }
}

/** Price for a quote — indices are shown in points (no currency symbol). */
export function formatQuote(v: number | null | undefined, q: { currency?: string; instrumentType?: string; symbol?: string }) {
  const isIndex = q.instrumentType === "INDEX" || q.symbol?.startsWith("^");
  return formatPrice(v, q.currency ?? "INR", { symbol: !isIndex });
}

export function formatQuoteChange(v: number | null | undefined, q: { currency?: string; instrumentType?: string; symbol?: string }) {
  if (v == null || !Number.isFinite(v)) return "—";
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return sign + formatQuote(Math.abs(v), q);
}

export function formatNumber(v: number | null | undefined, digits = 2) {
  if (v == null || !Number.isFinite(v)) return "—";
  return nf(`n${digits}`, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

export function formatChange(v: number | null | undefined, currency = "INR") {
  if (v == null || !Number.isFinite(v)) return "—";
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return sign + formatPrice(Math.abs(v), currency);
}

export function formatPercent(v: number | null | undefined, withSign = true) {
  if (v == null || !Number.isFinite(v)) return "—";
  const sign = withSign ? (v > 0 ? "+" : v < 0 ? "−" : "") : "";
  return `${sign}${Math.abs(v).toFixed(2)}%`;
}

/** Compact number: Indian (Cr / L) for INR, international (B / M) otherwise. */
export function formatCompact(v: number | null | undefined, currency = "INR") {
  if (v == null || !Number.isFinite(v)) return "—";
  const abs = Math.abs(v);
  if (currency === "INR") {
    if (abs >= 1e7) return `${formatNumber(v / 1e7, abs >= 1e11 ? 0 : 2)} Cr`;
    if (abs >= 1e5) return `${formatNumber(v / 1e5, 2)} L`;
    return formatNumber(v, 0);
  }
  return nf("compact", { notation: "compact", maximumFractionDigits: 2 }, "en-US").format(v);
}

export function currencySymbol(currency = "INR") {
  if (currency === "INR") return "₹";
  if (currency === "USD") return "$";
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")?.value ??
      currency
    );
  } catch {
    return currency;
  }
}

export function timeAgo(date: string | number | Date) {
  const d = new Date(date).getTime();
  const s = Math.round((Date.now() - d) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(ts: number | string | Date, tz = "Asia/Kolkata") {
  return new Date(ts).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: tz,
  });
}

export function formatTime(ts: number | string | Date) {
  return new Date(ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function changeTone(v: number | null | undefined) {
  if (v == null || v === 0) return "flat" as const;
  return v > 0 ? ("up" as const) : ("down" as const);
}
