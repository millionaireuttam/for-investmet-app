"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Search, SearchX } from "lucide-react";
import { useMarket } from "@/lib/hooks/use-market";
import { NIFTY50, displayTicker, INDICES, EXTRA_INDICES } from "@/lib/symbols";
import { cn } from "@/lib/format";
import { Card, EmptyState, ErrorState } from "@/components/ui";
import { AddToPortfolioButton, QuoteCard, QuoteCardSkeleton, StockActions, StockTable, WatchButton } from "@/components/stock-widgets";
import { useSymbolSearch } from "@/components/search-box";
import { StockLogo } from "@/components/stock-logo";
import { DataFreshness } from "@/components/market-status";

const SECTORS = ["All", ...[...new Set(NIFTY50.map((s) => s.sector))].sort()];

export default function ExplorePage() {
  const market = useMarket();
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("All");
  const { results, loading: searching, error: searchError } = useSymbolSearch(query);

  const sectorOf = useMemo(() => new Map(NIFTY50.map((s) => [s.symbol, s.sector])), []);
  const filtered = useMemo(
    () => market.data?.stocks.filter((q) => sector === "All" || sectorOf.get(q.symbol) === sector),
    [market.data, sector, sectorOf],
  );

  const allIndices = [...INDICES, ...EXTRA_INDICES];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Explore Stocks</h1>
          <p className="mt-1 text-sm text-muted">Search any NSE, BSE or US listed company, or browse the NIFTY 50.</p>
        </div>
        <DataFreshness updatedAt={market.updatedAt} refreshing={market.refreshing} />
      </div>

      {/* Big search */}
      <Card className="p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by company name or ticker — e.g. Infosys, HDFCBANK, Apple"
            aria-label="Search stocks"
            className="h-13 w-full rounded-2xl border border-border-strong bg-surface-2 py-3.5 pl-12 pr-12 text-[15px] outline-none transition placeholder:text-muted focus:border-primary focus:bg-surface focus:ring-4 focus:ring-[var(--ring)]"
          />
          {searching && <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted" />}
        </div>

        {query.trim() && (
          <div className="mt-3">
            {results.length > 0 ? (
              <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {results.map((r) => (
                  <li key={r.symbol}>
                    <Link
                      href={`/stock/${encodeURIComponent(r.symbol)}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-surface-2"
                    >
                      <StockLogo symbol={r.symbol} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-semibold">{displayTicker(r.symbol)}</span>
                          <span className="rounded bg-surface-3 px-1.5 py-px text-[10.5px] font-medium text-muted">{r.exchange || r.type}</span>
                        </div>
                        <div className="truncate text-[12.5px] text-muted">{r.name}</div>
                      </div>
                      {r.type !== "Index" && r.type !== "INDEX" && <AddToPortfolioButton symbol={r.symbol} name={r.name} variant="chip" />}
                      <WatchButton symbol={r.symbol} name={r.name} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : searching ? (
              <p className="px-2 py-4 text-sm text-muted">Searching…</p>
            ) : (
              <EmptyState
                className="py-8"
                icon={<SearchX className="h-6 w-6" />}
                title={searchError ? "Search unavailable" : "No matching stocks"}
                description={searchError ?? `Nothing matched "${query}". Try a different name or ticker symbol.`}
              />
            )}
          </div>
        )}
      </Card>

      {/* Indices */}
      <section>
        <h2 className="mb-3 text-[17px] font-semibold tracking-tight">Indices</h2>
        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 lg:grid-cols-3">
          {market.loading && !market.data
            ? Array.from({ length: 6 }).map((_, i) => <QuoteCardSkeleton key={i} />)
            : market.data?.indices.map((q) => (
                <QuoteCard
                  key={q.symbol}
                  quote={q}
                  href={`/stock/${encodeURIComponent(q.symbol)}`}
                  subtitle={allIndices.find((i) => i.symbol === q.symbol)?.name}
                />
              ))}
        </div>
      </section>

      {/* NIFTY 50 */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight">NIFTY 50 Stocks</h2>
            <p className="mt-0.5 text-[13px] text-muted">
              {filtered ? `${filtered.length} stocks` : "Loading…"} · click a column to sort
            </p>
          </div>
        </div>
        <div className="scrollbar-none flex gap-2 overflow-x-auto px-5 pb-4">
          {SECTORS.map((s) => (
            <button
              key={s}
              onClick={() => setSector(s)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition",
                sector === s ? "border-primary bg-primary text-primary-fg" : "border-border text-fg-2 hover:border-border-strong hover:bg-surface-2",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        {market.error && !market.data ? (
          <ErrorState message={market.error} onRetry={market.refresh} />
        ) : (
          <StockTable
            quotes={filtered}
            loading={market.loading}
            rows={10}
            extraColumn={{ header: "", render: (q) => <StockActions quote={q} /> }}
          />
        )}
      </Card>
    </div>
  );
}
