"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMarket } from "@/lib/hooks/use-market";
import { useApi } from "@/lib/hooks/use-api";
import { useStore } from "@/lib/store";
import { INDICES, EXTRA_INDICES } from "@/lib/symbols";
import type { NewsItem } from "@/lib/types";
import { Card, ErrorState, Segmented } from "@/components/ui";
import { QuoteCard, QuoteCardSkeleton, StockActions, StockTable } from "@/components/stock-widgets";
import { PortfolioSummary } from "@/components/dashboard/portfolio-summary";
import { StatisticsCard } from "@/components/dashboard/statistics";
import { DataFreshness } from "@/components/market-status";
import { NewsRow, NewsRowSkeleton } from "@/components/news-card";

type MoverTab = "gainers" | "losers" | "active";

export default function DashboardPage() {
  const market = useMarket();
  const { settings } = useStore();
  const [tab, setTab] = useState<MoverTab>("gainers");
  const news = useApi<{ items: NewsItem[] }>("/api/news?category=market", { refreshMs: 5 * 60_000 });

  const indexSymbols = settings.showGlobalIndices
    ? INDICES.map((i) => i.symbol)
    : [...INDICES.filter((i) => i.region === "IN"), ...EXTRA_INDICES].map((i) => i.symbol);
  const indexQuotes = indexSymbols.map((s) => market.data?.indices.find((q) => q.symbol === s)).filter(Boolean);

  const breadth = market.data?.breadth;
  const total = breadth ? breadth.advances + breadth.declines + breadth.unchanged : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">Indian &amp; global markets at a glance.</p>
        </div>
        <DataFreshness updatedAt={market.updatedAt} lastTradeTime={market.data?.lastTradeTime} refreshing={market.refreshing} />
      </div>

      {market.error && market.data && <ErrorState compact message={`Showing last known prices. ${market.error}`} onRetry={market.refresh} />}

      {/* Index cards */}
      <section aria-label="Market indices" className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-4">
        {market.loading && !market.data
          ? Array.from({ length: 4 }).map((_, i) => <QuoteCardSkeleton key={i} />)
          : indexQuotes.map((q) => (
              <QuoteCard
                key={q!.symbol}
                quote={q!}
                href={`/stock/${encodeURIComponent(q!.symbol)}`}
                subtitle={[...INDICES, ...EXTRA_INDICES].find((i) => i.symbol === q!.symbol)?.name}
              />
            ))}
        {market.error && !market.data && (
          <Card className="col-span-full">
            <ErrorState message={market.error} onRetry={market.refresh} />
          </Card>
        )}
      </section>

      {/* Portfolio + statistics */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <PortfolioSummary />
        </div>
        <div className="xl:col-span-7">
          <StatisticsCard />
        </div>
      </section>

      {/* Movers + side column */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5">
            <div>
              <h2 className="text-[17px] font-semibold tracking-tight">Market Movers</h2>
              <p className="mt-0.5 text-[13px] text-muted">NIFTY 50 constituents</p>
            </div>
            <Segmented<MoverTab>
              size="sm"
              options={[
                { value: "gainers", label: "Top Gainers" },
                { value: "losers", label: "Top Losers" },
                { value: "active", label: "Most Active" },
              ]}
              value={tab}
              onChange={setTab}
            />
          </div>
          {market.error && !market.data ? (
            <ErrorState message={market.error} onRetry={market.refresh} />
          ) : (
            <StockTable
              quotes={market.data?.[tab]}
              loading={market.loading}
              emptyText={tab === "gainers" ? "No gainers in NIFTY 50 right now" : tab === "losers" ? "No losers in NIFTY 50 right now" : "No data"}
              extraColumn={{ header: "", render: (q) => <StockActions quote={q} /> }}
            />
          )}
          <div className="border-t border-border px-5 py-3">
            <Link href="/explore" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:gap-2.5 transition-all">
              Explore all stocks <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>

        <div className="space-y-4 xl:col-span-4">
          <Card className="p-5">
            <h2 className="text-[17px] font-semibold tracking-tight">Market Breadth</h2>
            <p className="mt-0.5 text-[13px] text-muted">NIFTY 50 advances vs declines</p>
            {breadth && total > 0 ? (
              <>
                <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="bg-up transition-all duration-700" style={{ width: `${(breadth.advances / total) * 100}%` }} />
                  <div className="bg-muted/40" style={{ width: `${(breadth.unchanged / total) * 100}%` }} />
                  <div className="bg-down transition-all duration-700" style={{ width: `${(breadth.declines / total) * 100}%` }} />
                </div>
                <div className="mt-3 flex justify-between text-[13px]">
                  <span className="font-semibold text-up">{breadth.advances} Advancing</span>
                  {breadth.unchanged > 0 && <span className="text-muted">{breadth.unchanged} flat</span>}
                  <span className="font-semibold text-down">{breadth.declines} Declining</span>
                </div>
              </>
            ) : (
              <div className="skeleton mt-4 h-10" />
            )}
          </Card>

          <Card className="p-3">
            <div className="flex items-center justify-between px-2 pb-1 pt-2">
              <h2 className="text-[17px] font-semibold tracking-tight">Latest News</h2>
              <Link href="/news" className="text-[13px] font-semibold text-primary hover:underline">
                View all
              </Link>
            </div>
            {news.error && !news.data ? (
              <ErrorState compact className="m-2" message={news.error} onRetry={news.refresh} />
            ) : news.data ? (
              news.data.items.slice(0, 5).map((n) => <NewsRow key={n.id} item={n} />)
            ) : (
              Array.from({ length: 4 }).map((_, i) => <NewsRowSkeleton key={i} />)
            )}
          </Card>
        </div>
      </section>
    </div>
  );
}
