"use client";

import { useState } from "react";
import Link from "next/link";
import { useApi } from "@/lib/hooks/use-api";
import { cn, formatQuote, formatQuoteChange } from "@/lib/format";
import { INDICES, EXTRA_INDICES } from "@/lib/symbols";
import { useStore } from "@/lib/store";
import type { ChartResponse, RangeKey } from "@/lib/types";
import { PriceChart } from "../charts";
import { Card, ChangeBadge, ErrorState, Segmented, Skeleton } from "../ui";

const RANGES = ["1D", "1W", "1M", "6M", "1Y"] as const;

export function StatisticsCard() {
  const { settings } = useStore();
  const options = [...INDICES.filter((i) => i.region === "IN" || settings.showGlobalIndices), ...EXTRA_INDICES];
  const [symbol, setSymbol] = useState("^NSEI");
  const [range, setRange] = useState<RangeKey>("1D");
  const { data, error, loading, refresh } = useApi<ChartResponse>(`/api/chart?symbol=${encodeURIComponent(symbol)}&range=${range}`, {
    refreshMs: range === "1D" ? Math.max(30, settings.refreshSeconds) * 1000 : undefined,
  });

  const candles = data?.candles ?? [];
  const first = candles[0]?.c ?? 0;
  const last = candles.at(-1)?.c ?? 0;
  const rangeChange = range === "1D" ? data?.quote.change ?? 0 : last - first;
  const rangePct = range === "1D" ? data?.quote.changePercent ?? 0 : first ? (rangeChange / first) * 100 : 0;

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight">Statistics</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {options.map((o) => (
              <button
                key={o.symbol}
                onClick={() => setSymbol(o.symbol)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[12px] font-medium transition",
                  symbol === o.symbol ? "border-primary bg-primary-soft text-primary" : "border-border text-muted hover:text-fg",
                )}
              >
                {o.shortName}
              </button>
            ))}
          </div>
        </div>
        <Segmented size="sm" options={RANGES.map((r) => ({ value: r, label: r }))} value={range as (typeof RANGES)[number]} onChange={(v) => setRange(v)} />
      </div>

      <div className="mt-4 flex min-h-[44px] flex-wrap items-end gap-x-3 gap-y-1">
        {data ? (
          <>
            <Link href={`/stock/${encodeURIComponent(symbol)}`} className="tabular text-2xl font-semibold tracking-tight hover:text-primary">
              {formatQuote(data.quote.price, data.quote)}
            </Link>
            <ChangeBadge value={rangePct} />
            <span className={cn("tabular text-[13px]", rangeChange >= 0 ? "text-up" : "text-down")}>
              {formatQuoteChange(rangeChange, data.quote)} <span className="text-muted">{range === "1D" ? "today" : `past ${range}`}</span>
            </span>
          </>
        ) : (
          <Skeleton className="h-8 w-56" />
        )}
      </div>

      <div className="mt-2 flex-1">
        {error && !data ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !data ? (
          <Skeleton className="h-[260px] w-full" />
        ) : candles.length > 1 ? (
          <PriceChart candles={candles} range={range} currency={data!.currency} height={260} tone="brand" baseline={range === "1D" ? data!.quote.previousClose : undefined} />
        ) : (
          <div className="grid h-[260px] place-items-center text-sm text-muted">No chart data available for this range.</div>
        )}
      </div>
    </Card>
  );
}
