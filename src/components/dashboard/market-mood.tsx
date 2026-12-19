"use client";

import Link from "next/link";
import type { MarketData } from "@/lib/hooks/use-market";
import { cn, formatPercent } from "@/lib/format";
import { displayTicker } from "@/lib/symbols";
import { DataFreshness } from "@/components/market-status";

function todayLabel(ts?: number | null) {
  const d = ts ? new Date(ts * 1000) : new Date();
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

/**
 * Dashboard opener: the session in one plain sentence, and the NIFTY 50 as a
 * diverging strip (one bar per stock, best to worst, length = size of the move).
 */
export function MarketMood({
  data,
  loading,
  updatedAt,
  refreshing,
}: {
  data: MarketData | null | undefined;
  loading: boolean;
  updatedAt: number | null | undefined;
  refreshing?: boolean;
}) {
  const nifty = data?.indices.find((q) => q.symbol === "^NSEI");
  const stocks = [...(data?.stocks ?? [])].sort((a, b) => b.changePercent - a.changePercent);
  const maxMove = Math.max(0.5, ...stocks.map((s) => Math.abs(s.changePercent)));
  const open = data?.marketState === "OPEN";
  const b = data?.breadth;
  const pct = nifty?.changePercent ?? 0;
  const tone = pct > 0 ? "text-up" : pct < 0 ? "text-down" : "text-muted";
  const verb = pct > 0 ? "up" : pct < 0 ? "down" : "flat";

  return (
    <section aria-label="Today's market" className="relative overflow-hidden rounded-3xl border border-border bg-surface px-5 pb-5 pt-6 sm:px-8 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Dalal Street · {todayLabel(data?.lastTradeTime)}
        </p>
        <DataFreshness updatedAt={updatedAt} lastTradeTime={data?.lastTradeTime} refreshing={refreshing} />
      </div>

      {nifty && b ? (
        <h1 className="mt-4 max-w-3xl text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-fg sm:text-[40px]">
          NIFTY 50 {open ? "is" : "closed"}{" "}
          <span className={cn("whitespace-nowrap", tone)}>
            {verb} {formatPercent(Math.abs(pct), false)}
          </span>
          {open ? " today." : "."}{" "}
          <span className="text-fg-2">
            {b.advances} stocks {open ? "are rising" : "rose"}, {b.declines} {open ? "are falling" : "fell"}.
          </span>
        </h1>
      ) : (
        <div className="mt-4 space-y-3" aria-hidden>
          <div className="skeleton h-9 w-4/5 max-w-xl" />
          <div className="skeleton h-9 w-2/5 max-w-xs" />
        </div>
      )}

      {/* NIFTY 50 strip */}
      <div className="mt-7">
        <div className="relative flex h-24 items-stretch gap-[3px] sm:h-28" role="img" aria-label={b ? `${b.advances} NIFTY 50 stocks up, ${b.declines} down, ${b.unchanged} unchanged` : "Loading NIFTY 50"}>
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-border-strong" />
          {(stocks.length ? stocks : Array.from({ length: 50 }, () => null)).map((s, i) => {
            if (!s)
              return <div key={i} className={cn("flex-1 rounded-sm bg-surface-3", loading && "animate-pulse")} style={{ marginTop: "44%", marginBottom: "44%" }} />;
            // Square-root scale so small moves stay visible next to big ones.
            const h = Math.max(5, Math.sqrt(Math.abs(s.changePercent) / maxMove) * 48);
            const up = s.changePercent > 0;
            const flat = s.changePercent === 0;
            return (
              <Link
                key={s.symbol}
                href={`/stock/${encodeURIComponent(s.symbol)}`}
                title={`${displayTicker(s.symbol)} ${formatPercent(s.changePercent)}`}
                className="group relative flex-1 focus-visible:outline-offset-1"
              >
                <span
                  className={cn(
                    "animate-bar-rise absolute inset-x-0 rounded-[3px] transition-opacity group-hover:opacity-70",
                    flat ? "bg-muted/50" : up ? "bg-up" : "bg-down",
                    up || flat ? "bottom-1/2 origin-bottom" : "top-1/2 origin-top",
                  )}
                  style={{ height: `${h}%`, animationDelay: `${i * 12}ms` }}
                />
              </Link>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[11px] text-muted">
          <span>
            {stocks[0] ? (
              <>
                Best <span className="font-semibold text-up">{displayTicker(stocks[0].symbol)} {formatPercent(stocks[0].changePercent)}</span>
              </>
            ) : (
              " "
            )}
          </span>
          <span className="hidden sm:inline">NIFTY 50, best to worst</span>
          <span>
            {stocks.length > 1 ? (
              <>
                Worst <span className="font-semibold text-down">{displayTicker(stocks[stocks.length - 1].symbol)} {formatPercent(stocks[stocks.length - 1].changePercent)}</span>
              </>
            ) : (
              " "
            )}
          </span>
        </div>
      </div>
    </section>
  );
}
