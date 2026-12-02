"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Star, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQuotes } from "@/lib/hooks/use-market";
import { cn } from "@/lib/format";
import { Button, Card, EmptyState, ErrorState, Segmented } from "@/components/ui";
import { AddToPortfolioButton, HoldingModal, QuoteCard, QuoteCardSkeleton, StockTable } from "@/components/stock-widgets";
import { DataFreshness } from "@/components/market-status";
import { SearchBox } from "@/components/search-box";
import type { Quote } from "@/lib/types";

type View = "cards" | "table";

export default function WatchlistPage() {
  const { watchlist, removeWatch, hydrated, isInWatchlist, toggleWatch } = useStore();
  const symbols = useMemo(() => watchlist.map((w) => w.symbol), [watchlist]);
  const quotes = useQuotes(symbols);
  const [view, setView] = useState<View>("cards");
  const [adding, setAdding] = useState<Quote | null>(null);

  const ordered = useMemo(() => {
    const by = new Map((quotes.data?.quotes ?? []).map((q) => [q.symbol, q]));
    return symbols.map((s) => by.get(s)).filter((q): q is Quote => !!q);
  }, [quotes.data, symbols]);
  const missing = quotes.data ? symbols.filter((s) => !ordered.some((q) => q.symbol === s)) : [];

  const gainers = ordered.filter((q) => q.change > 0).length;
  const losers = ordered.filter((q) => q.change < 0).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Watchlist</h1>
          <p className="mt-1 text-sm text-muted">
            {hydrated && watchlist.length > 0 ? (
              <>
                {watchlist.length} stocks · <span className="text-up">{gainers} up</span> · <span className="text-down">{losers} down</span>
              </>
            ) : (
              "Keep an eye on the stocks you care about."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {watchlist.length > 0 && <DataFreshness updatedAt={quotes.updatedAt} refreshing={quotes.refreshing} />}
          {watchlist.length > 0 && (
            <Segmented<View>
              size="sm"
              options={[
                { value: "cards", label: "Cards" },
                { value: "table", label: "Table" },
              ]}
              value={view}
              onChange={setView}
            />
          )}
        </div>
      </div>

      <Card className="relative z-10 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-medium text-fg-2">
            <Plus className="h-4 w-4 text-primary" /> Add to watchlist
          </div>
          <SearchBox
            className="flex-1"
            onSelect={(r) => {
              if (!isInWatchlist(r.symbol)) toggleWatch({ symbol: r.symbol, name: r.name });
            }}
          />
        </div>
        <p className="mt-2 text-[12px] text-muted">Pick a result to add it. Open a stock&apos;s page from Explore for charts and details.</p>
      </Card>

      {quotes.error && <ErrorState compact message={quotes.error} onRetry={quotes.refresh} />}

      {hydrated && watchlist.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Star className="h-6 w-6" />}
            title="Your watchlist is empty"
            description="Search above or browse stocks, then tap the star to start tracking price movements here."
            action={
              <Link href="/explore">
                <Button>Explore stocks</Button>
              </Link>
            }
          />
        </Card>
      ) : view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {(!hydrated || (quotes.loading && !quotes.data)) &&
            Array.from({ length: Math.max(3, watchlist.length) }).map((_, i) => <QuoteCardSkeleton key={i} />)}
          {ordered.map((q) => (
            <div key={q.symbol} className="group relative">
              <QuoteCard quote={q} href={`/stock/${encodeURIComponent(q.symbol)}`} />
              <div className="absolute right-3 top-3 flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                {q.instrumentType !== "INDEX" && (
                  <button
                    onClick={() => setAdding(q)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted shadow-card hover:text-primary"
                    aria-label="Add to portfolio"
                    title="Add to portfolio"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => removeWatch(q.symbol)}
                  className="grid h-8 w-8 place-items-center rounded-full bg-surface text-muted shadow-card hover:text-down"
                  aria-label="Remove from watchlist"
                  title="Remove from watchlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <StockTable
            quotes={quotes.data ? ordered : undefined}
            loading={quotes.loading}
            rows={Math.max(3, watchlist.length)}
            extraColumn={{
              header: "",
              render: (q) => (
                <div className="flex items-center justify-end gap-1">
                  {q.instrumentType !== "INDEX" && (
                    <AddToPortfolioButton symbol={q.symbol} name={q.name} price={q.price} currency={q.currency} variant="chip" />
                  )}
                  <button
                    onClick={() => removeWatch(q.symbol)}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-down-soft hover:text-down"
                    aria-label={`Remove ${q.symbol}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            }}
          />
        </Card>
      )}

      {missing.length > 0 && (
        <div className={cn("rounded-xl bg-surface-3 px-4 py-3 text-[13px] text-muted")}>
          No price data for: {missing.join(", ")}.{" "}
          {missing.map((s) => (
            <button key={s} onClick={() => removeWatch(s)} className="ml-1 font-semibold text-down hover:underline">
              Remove {s}
            </button>
          ))}
        </div>
      )}

      {adding && (
        <HoldingModal
          open
          onClose={() => setAdding(null)}
          symbol={adding.symbol}
          name={adding.name}
          currentPrice={adding.price}
          currency={adding.currency}
        />
      )}
    </div>
  );
}
