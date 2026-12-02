import "server-only";
import { cached } from "./cache";
import { knownName } from "../symbols";
import type { Candle, ChartResponse, Quote, RangeKey, SearchResult } from "../types";

/**
 * Market data from Yahoo Finance's public chart / spark / search endpoints.
 * No API key is required. Indian exchange data from this source is DELAYED
 * (typically up to ~15 minutes for NSE/BSE) — the UI labels it accordingly.
 */

const BASE = "https://query1.finance.yahoo.com";
const BASE2 = "https://query2.finance.yahoo.com";
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
  Accept: "application/json",
};

export class UpstreamError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

async function getJson<T>(url: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(12000) });
  } catch (e) {
    throw new UpstreamError(`Market data provider unreachable (${(e as Error).message})`);
  }
  if (res.status === 404) throw new UpstreamError("Symbol not found", 404);
  if (res.status === 429) throw new UpstreamError("Market data provider rate limit reached, retrying shortly", 429);
  if (!res.ok) throw new UpstreamError(`Market data provider error (${res.status})`);
  return (await res.json()) as T;
}

/* ------------------------------------------------------------------ */
/* Raw shapes                                                          */
/* ------------------------------------------------------------------ */

type RawMeta = {
  currency?: string;
  symbol: string;
  exchangeName?: string;
  fullExchangeName?: string;
  instrumentType?: string;
  regularMarketTime?: number;
  regularMarketPrice?: number;
  regularMarketChangePercent?: number;
  fulldayChange?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  regularMarketVolume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  longName?: string;
  shortName?: string;
  previousClose?: number;
  chartPreviousClose?: number;
  currentTradingPeriod?: { regular?: { start: number; end: number } };
};

type RawQuoteIndicators = {
  open?: (number | null)[];
  high?: (number | null)[];
  low?: (number | null)[];
  close?: (number | null)[];
  volume?: (number | null)[];
};

type RawChartResult = {
  meta: RawMeta;
  timestamp?: number[];
  indicators?: { quote?: RawQuoteIndicators[] };
};

/* ------------------------------------------------------------------ */
/* Normalisation                                                       */
/* ------------------------------------------------------------------ */

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function normalizeMeta(meta: RawMeta, closes: (number | null)[] = [], useChartPrevClose = false): Quote {
  const price = num(meta.regularMarketPrice) ?? closes.filter((c): c is number => c != null).at(-1) ?? 0;
  const pct = num(meta.regularMarketChangePercent);

  let previousClose: number;
  let change: number;
  if (pct != null) {
    previousClose = price / (1 + pct / 100);
    change = num(meta.fulldayChange) ?? price - previousClose;
  } else {
    previousClose =
      (useChartPrevClose ? num(meta.chartPreviousClose) : null) ?? num(meta.previousClose) ?? price;
    change = price - previousClose;
  }
  const changePercent = pct ?? (previousClose ? (change / previousClose) * 100 : 0);

  const now = Math.floor(Date.now() / 1000);
  const reg = meta.currentTradingPeriod?.regular;
  const open = !!reg && now >= reg.start && now < reg.end;

  const sparkline = closes.filter((c): c is number => c != null);

  return {
    symbol: meta.symbol,
    name: knownName(meta.symbol) ?? meta.longName ?? meta.shortName ?? meta.symbol,
    shortName: meta.shortName,
    exchange: meta.fullExchangeName ?? meta.exchangeName ?? "",
    currency: meta.currency ?? "INR",
    instrumentType: meta.instrumentType ?? "EQUITY",
    price,
    change,
    changePercent,
    previousClose,
    dayHigh: num(meta.regularMarketDayHigh),
    dayLow: num(meta.regularMarketDayLow),
    volume: num(meta.regularMarketVolume),
    fiftyTwoWeekHigh: num(meta.fiftyTwoWeekHigh),
    fiftyTwoWeekLow: num(meta.fiftyTwoWeekLow),
    marketTime: meta.regularMarketTime ?? now,
    marketState: open ? "OPEN" : "CLOSED",
    sparkline,
  };
}

/* ------------------------------------------------------------------ */
/* Quotes (batched via the spark endpoint)                             */
/* ------------------------------------------------------------------ */

type SparkResponse = {
  spark?: { result?: { symbol: string; response?: RawChartResult[] }[] | null; error?: unknown };
};

async function fetchSparkChunk(symbols: string[]): Promise<Quote[]> {
  const url = `${BASE}/v7/finance/spark?symbols=${symbols.map(encodeURIComponent).join(",")}&range=1d&interval=15m`;
  const data = await getJson<SparkResponse>(url);
  const out: Quote[] = [];
  for (const r of data.spark?.result ?? []) {
    const resp = r.response?.[0];
    if (!resp?.meta || resp.meta.regularMarketPrice == null) continue;
    out.push(normalizeMeta(resp.meta, resp.indicators?.quote?.[0]?.close ?? []));
  }
  return out;
}

export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  const unique = [...new Set(symbols.map((s) => s.trim()).filter(Boolean))].slice(0, 120);
  if (!unique.length) return [];
  const key = `quotes:${[...unique].sort().join(",")}`;
  return cached(key, 20_000, async () => {
    const chunks: string[][] = [];
    for (let i = 0; i < unique.length; i += 20) chunks.push(unique.slice(i, i + 20));
    const results = await Promise.allSettled(chunks.map(fetchSparkChunk));
    const quotes = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    if (!quotes.length) {
      const firstErr = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      if (firstErr) throw firstErr.reason;
    }
    // keep requested order
    const bySym = new Map(quotes.map((q) => [q.symbol, q]));
    return unique.map((s) => bySym.get(s)).filter((q): q is Quote => !!q);
  });
}

/* ------------------------------------------------------------------ */
/* Historical chart                                                    */
/* ------------------------------------------------------------------ */

export const RANGE_MAP: Record<RangeKey, { range: string; interval: string; ttl: number }> = {
  "1D": { range: "1d", interval: "5m", ttl: 30_000 },
  "1W": { range: "5d", interval: "15m", ttl: 60_000 },
  "1M": { range: "1mo", interval: "60m", ttl: 5 * 60_000 },
  "3M": { range: "3mo", interval: "1d", ttl: 30 * 60_000 },
  "6M": { range: "6mo", interval: "1d", ttl: 30 * 60_000 },
  "1Y": { range: "1y", interval: "1d", ttl: 60 * 60_000 },
  "5Y": { range: "5y", interval: "1wk", ttl: 6 * 60 * 60_000 },
};

type ChartApiResponse = { chart?: { result?: RawChartResult[] | null; error?: { description?: string } | null } };

export async function getChart(symbol: string, rangeKey: RangeKey): Promise<ChartResponse> {
  const cfg = RANGE_MAP[rangeKey];
  return cached(`chart:${symbol}:${rangeKey}`, cfg.ttl, async () => {
    const url = `${BASE}/v8/finance/chart/${encodeURIComponent(symbol)}?range=${cfg.range}&interval=${cfg.interval}&includePrePost=false&events=div%2Csplits`;
    const data = await getJson<ChartApiResponse>(url);
    const result = data.chart?.result?.[0];
    if (!result) throw new UpstreamError(data.chart?.error?.description ?? "No data for symbol", 404);

    const q = result.indicators?.quote?.[0] ?? {};
    const ts = result.timestamp ?? [];
    const candles: Candle[] = ts
      .map((t, i) => ({
        t,
        o: num(q.open?.[i]),
        h: num(q.high?.[i]),
        l: num(q.low?.[i]),
        c: num(q.close?.[i]),
        v: num(q.volume?.[i]),
      }))
      .filter((c) => c.c != null);

    const quote = normalizeMeta(result.meta, rangeKey === "1D" ? candles.map((c) => c.c) : [], rangeKey === "1D");
    return { symbol: result.meta.symbol, range: rangeKey, currency: quote.currency, candles, quote };
  });
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

type RawSearch = {
  quotes?: {
    symbol: string;
    shortname?: string;
    longname?: string;
    exchange?: string;
    exchDisp?: string;
    quoteType?: string;
    typeDisp?: string;
  }[];
};

const ALLOWED_TYPES = new Set(["EQUITY", "INDEX", "ETF"]);

export async function searchSymbols(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  return cached(`search:${q.toLowerCase()}`, 10 * 60_000, async () => {
    const url = `${BASE2}/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=12&newsCount=0&listsCount=0&region=IN&lang=en-IN`;
    const data = await getJson<RawSearch>(url);
    const results = (data.quotes ?? [])
      .filter((r) => r.symbol && ALLOWED_TYPES.has(r.quoteType ?? ""))
      .map<SearchResult>((r) => ({
        symbol: r.symbol,
        name: r.longname ?? r.shortname ?? r.symbol,
        exchange: r.exchDisp ?? r.exchange ?? "",
        type: r.typeDisp ?? r.quoteType ?? "",
      }));
    // Indian listings first (focus market), keep provider ranking otherwise.
    const rank = (r: SearchResult) => (r.symbol.endsWith(".NS") ? 0 : r.symbol.endsWith(".BO") ? 1 : 2);
    return results.map((r, i) => ({ r, i })).sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i).map((x) => x.r);
  });
}
