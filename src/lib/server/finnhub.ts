import "server-only";
import { cached } from "./cache";
import type { Fundamentals } from "../types";

/**
 * Optional fundamentals (market cap, P/E, EPS…) from Finnhub.
 * Requires FINNHUB_API_KEY in .env.local — free key at https://finnhub.io/register.
 * Without a key the app still works; these fields show as unavailable.
 */

const EMPTY: Fundamentals = {
  available: false,
  marketCap: null,
  peRatio: null,
  eps: null,
  dividendYield: null,
  beta: null,
  industry: null,
  website: null,
  logo: null,
};

function n(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v !== 0 ? v : null;
}

export async function getFundamentals(symbol: string): Promise<Fundamentals> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return { ...EMPTY, reason: "Add FINNHUB_API_KEY to enable fundamentals" };
  if (symbol.startsWith("^")) return { ...EMPTY, reason: "Not applicable to indices" };

  return cached(`fund:${symbol}`, 6 * 60 * 60_000, async () => {
    const base = "https://finnhub.io/api/v1";
    const headers = { "X-Finnhub-Token": key };
    const opts = { headers, cache: "no-store" as const, signal: AbortSignal.timeout(10000) };
    const [profileRes, metricRes] = await Promise.allSettled([
      fetch(`${base}/stock/profile2?symbol=${encodeURIComponent(symbol)}`, opts),
      fetch(`${base}/stock/metric?symbol=${encodeURIComponent(symbol)}&metric=all`, opts),
    ]);

    const profile =
      profileRes.status === "fulfilled" && profileRes.value.ok ? ((await profileRes.value.json()) as Record<string, unknown>) : {};
    const metricJson =
      metricRes.status === "fulfilled" && metricRes.value.ok ? ((await metricRes.value.json()) as { metric?: Record<string, unknown> }) : {};
    const m = metricJson.metric ?? {};

    const restricted =
      (profileRes.status === "fulfilled" && profileRes.value.status === 403) ||
      (metricRes.status === "fulfilled" && metricRes.value.status === 403);

    // Finnhub reports market cap in millions of the listing currency.
    const mcMillions = n(profile.marketCapitalization) ?? n(m.marketCapitalization);
    const result: Fundamentals = {
      available: true,
      marketCap: mcMillions != null ? mcMillions * 1_000_000 : null,
      peRatio: n(m.peTTM) ?? n(m.peBasicExclExtraTTM) ?? n(m.peNormalizedAnnual),
      eps: n(m.epsTTM) ?? n(m.epsBasicExclExtraItemsTTM),
      dividendYield: n(m.currentDividendYieldTTM) ?? n(m.dividendYieldIndicatedAnnual),
      beta: n(m.beta),
      industry: (profile.finnhubIndustry as string) || null,
      website: (profile.weburl as string) || null,
      logo: (profile.logo as string) || null,
    };
    if (restricted && result.marketCap == null && result.peRatio == null) {
      return { ...EMPTY, reason: "Your Finnhub plan does not cover this exchange" };
    }
    if (result.marketCap == null && result.peRatio == null && result.eps == null) {
      return { ...result, available: false, reason: "Fundamentals not available for this symbol" };
    }
    return result;
  });
}
