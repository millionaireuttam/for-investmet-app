"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Info } from "lucide-react";
import { useApi } from "@/lib/hooks/use-api";
import { useStore } from "@/lib/store";
import { cn, formatCompact, formatNumber, formatPercent, formatPrice, formatQuoteChange } from "@/lib/format";
import { displayTicker, exchangeLabel } from "@/lib/symbols";
import type { ChartResponse, Fundamentals, NewsItem, RangeKey } from "@/lib/types";
import { PriceChart } from "@/components/charts";
import { Card, ChangeBadge, ErrorState, Segmented, Skeleton } from "@/components/ui";
import { AddToPortfolioButton, WatchButton } from "@/components/stock-widgets";
import { StockLogo } from "@/components/stock-logo";
import { DataFreshness, MarketStatusPill } from "@/components/market-status";
import { NewsRow, NewsRowSkeleton } from "@/components/news-card";

const RANGES: RangeKey[] = ["1D", "1W", "1M", "3M", "6M", "1Y", "5Y"];

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl bg-surface-2 px-4 py-3">
      <div className="flex items-center gap-1 text-[12px] text-muted">
        {label}
        {hint && (
          <span title={hint} className="cursor-help">
            <Info className="h-3 w-3" />
          </span>
        )}
      </div>
      <div className="tabular mt-1 truncate text-[15px] font-semibold text-fg">{value}</div>
    </div>
  );
}

export default function StockPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol: raw } = use(params);
  const symbol = decodeURIComponent(raw).toUpperCase();
  const { settings, holdings } = useStore();
  const [range, setRange] = useState<RangeKey>("1D");

  const refreshMs = Math.max(15, settings.refreshSeconds) * 1000;
  const intraday = useApi<ChartResponse>(`/api/chart?symbol=${encodeURIComponent(symbol)}&range=1D`, { refreshMs });
  const ranged = useApi<ChartResponse>(range === "1D" ? null : `/api/chart?symbol=${encodeURIComponent(symbol)}&range=${range}`);
  const fundamentals = useApi<Fundamentals>(`/api/fundamentals?symbol=${encodeURIComponent(symbol)}`);

  const chart = range === "1D" ? intraday : ranged;
  const quote = intraday.data?.quote;
  const isIndex = symbol.startsWith("^") || quote?.instrumentType === "INDEX";
  const name = quote?.name ?? displayTicker(symbol);
  const newsName = name.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+(Limited|Ltd\.?|Inc\.?|Corporation|Corp\.?|Company)$/i, "").trim();
  const news = useApi<{ items: NewsItem[] }>(
    quote
      ? `/api/news?category=company&q=${encodeURIComponent(newsName)}${isIndex ? "" : `&t=${encodeURIComponent(displayTicker(symbol))}`}`
      : null,
  );

  const candles = chart.data?.candles ?? [];
  const first = candles[0]?.c ?? 0;
  const last = candles.at(-1)?.c ?? 0;
  const rangeChange = range === "1D" ? quote?.change ?? 0 : last - first;
  const rangePct = range === "1D" ? quote?.changePercent ?? 0 : first ? (rangeChange / first) * 100 : 0;
  const open = intraday.data?.candles.find((c) => c.o != null)?.o ?? null;
  const owned = holdings.filter((h) => h.symbol === symbol).reduce((s, h) => s + h.quantity, 0);
  const cur = quote?.currency ?? "INR";
  const f = fundamentals.data;
  const fundHint = f && !f.available ? f.reason : undefined;
  const fp = (v: number | null | undefined, c: string) => formatPrice(v, c, { symbol: !isIndex });

  if (intraday.error && !intraday.data) {
    return (
      <div className="space-y-4">
        <BackLink />
        <Card>
          <ErrorState
            message={intraday.error === "Symbol not found" || intraday.error.includes("No data") ? `We couldn't find "${symbol}". Try searching by company name.` : intraday.error}
            onRetry={intraday.refresh}
          />
        </Card>
      </div>
    );
  }

  const lo = quote?.fiftyTwoWeekLow;
  const hi = quote?.fiftyTwoWeekHigh;
  const pos = quote && lo != null && hi != null && hi > lo ? ((quote.price - lo) / (hi - lo)) * 100 : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <BackLink />

      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-center gap-4">
          <StockLogo symbol={symbol} logoUrl={f?.logo} size={56} />
          <div className="min-w-0">
            {quote ? (
              <>
                <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{name}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                  <span className="rounded-md bg-surface-3 px-1.5 py-0.5 font-semibold text-fg-2">{displayTicker(symbol)}</span>
                  <span>{exchangeLabel(symbol, quote.exchange)}</span>
                  <span>·</span>
                  <span>{cur}</span>
                  {f?.industry && (
                    <>
                      <span>·</span>
                      <span>{f.industry}</span>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-4 w-32" />
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <WatchButton symbol={symbol} name={name} variant="full" />
          {!isIndex && <AddToPortfolioButton variant="full" symbol={symbol} name={name} price={quote?.price} currency={cur} />}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Chart card */}
        <Card className="p-5 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              {quote ? (
                <>
                  <div className="tabular text-[34px] font-semibold leading-none tracking-tight">{fp(quote.price, cur)}</div>
                  <div className={cn("mt-2 flex flex-wrap items-center gap-2 text-sm transition-opacity", range !== "1D" && !ranged.data && "opacity-0")}>
                    <ChangeBadge value={rangePct} />
                    <span className={cn("tabular font-medium", rangeChange >= 0 ? "text-up" : "text-down")}>{formatQuoteChange(rangeChange, { currency: cur, symbol })}</span>
                    <span className="text-muted">{range === "1D" ? "today" : `past ${range}`}</span>
                  </div>
                </>
              ) : (
                <>
                  <Skeleton className="h-9 w-48" />
                  <Skeleton className="mt-2 h-4 w-36" />
                </>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <MarketStatusPill state={quote?.marketState} />
              <DataFreshness updatedAt={intraday.updatedAt} refreshing={intraday.refreshing} />
            </div>
          </div>

          <div className="mt-5">
            <Segmented options={RANGES.map((r) => ({ value: r, label: r }))} value={range} onChange={setRange} />
          </div>

          <div className="mt-4">
            {chart.error && !chart.data ? (
              <ErrorState message={chart.error} onRetry={chart.refresh} />
            ) : chart.loading && !chart.data ? (
              <Skeleton className="h-[340px] w-full" />
            ) : candles.length > 1 ? (
              <PriceChart
                candles={candles}
                range={range}
                currency={cur}
                height={340}
                baseline={range === "1D" ? quote?.previousClose : undefined}
                showVolume
              />
            ) : (
              <div className="grid h-[340px] place-items-center text-sm text-muted">No historical data available for this range.</div>
            )}
          </div>
        </Card>

        {/* Key stats */}
        <Card className="p-5 xl:col-span-4">
          <h2 className="text-[17px] font-semibold tracking-tight">Key Statistics</h2>
          {quote ? (
            <>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Stat label="Open" value={fp(open, cur)} />
                <Stat label="Previous Close" value={fp(quote.previousClose, cur)} />
                <Stat label="Day High" value={fp(quote.dayHigh, cur)} />
                <Stat label="Day Low" value={fp(quote.dayLow, cur)} />
                <Stat label="Volume" value={quote.volume ? formatCompact(quote.volume, "USD") : "—"} />
                {!isIndex && (
                  <>
                    <Stat label="Market Cap" value={f?.marketCap ? `${cur === "INR" ? "₹" : ""}${formatCompact(f.marketCap, cur)}` : "—"} hint={fundHint} />
                    <Stat label="P/E Ratio (TTM)" value={f?.peRatio ? formatNumber(f.peRatio) : "—"} hint={fundHint} />
                    <Stat label="EPS (TTM)" value={f?.eps ? fp(f.eps, cur) : "—"} hint={fundHint} />
                  </>
                )}
                <Stat label="52W High" value={fp(hi, cur)} />
                <Stat label="52W Low" value={fp(lo, cur)} />
              </div>

              {pos != null && (
                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-[12px] text-muted">
                    <span>52-week range</span>
                    <span>{formatPercent(hi ? ((quote.price - hi) / hi) * 100 : null)} from high</span>
                  </div>
                  <div className="relative h-2 rounded-full bg-gradient-to-r from-down/60 via-amber-400/60 to-up/60">
                    <div
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface bg-fg shadow"
                      style={{ left: `${Math.min(100, Math.max(0, pos))}%` }}
                    />
                  </div>
                </div>
              )}

              {fundHint && !isIndex && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface-2 p-3 text-[12px] leading-relaxed text-muted">
                  <Info className="mt-px h-3.5 w-3.5 shrink-0" />
                  Market cap, P/E and EPS: {fundHint}.
                </p>
              )}

              {owned > 0 && (
                <Link href="/portfolio" className="mt-4 flex items-center justify-between rounded-xl bg-primary-soft px-4 py-3 text-[13px] font-medium text-primary">
                  You own {formatNumber(owned, owned % 1 ? 2 : 0)} shares
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-[62px]" />
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Company news */}
      <Card className="p-3">
        <div className="px-2 pb-2 pt-2">
          <h2 className="text-[17px] font-semibold tracking-tight">News about {quote ? displayTicker(symbol) : "this stock"}</h2>
          <p className="mt-0.5 text-[13px] text-muted">Last 30 days · opens the original publisher</p>
        </div>
        {news.error && !news.data ? (
          <ErrorState compact className="m-2" message={news.error} onRetry={news.refresh} />
        ) : news.data ? (
          news.data.items.length ? (
            <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
              {news.data.items.slice(0, 10).map((n) => (
                <NewsRow key={n.id} item={n} />
              ))}
            </div>
          ) : (
            <p className="px-2 py-6 text-sm text-muted">No recent news found for this company.</p>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <NewsRowSkeleton key={i} />
            ))}
          </div>
        )}
      </Card>

    </div>
  );
}

function BackLink() {
  return (
    <Link href="/explore" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-fg">
      <ArrowLeft className="h-4 w-4" /> Explore stocks
    </Link>
  );
}
