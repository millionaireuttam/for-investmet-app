"use client";

import { useMemo, useState } from "react";
import { Newspaper, RefreshCw, Search } from "lucide-react";
import { useApi } from "@/lib/hooks/use-api";
import { cn, formatTime } from "@/lib/format";
import type { NewsCategory, NewsItem } from "@/lib/types";
import { Button, Card, EmptyState, ErrorState } from "@/components/ui";
import { NewsCard, NewsCardSkeleton } from "@/components/news-card";

const CATEGORIES: { key: NewsCategory | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "market", label: "Market News" },
  { key: "stocks", label: "Stocks" },
  { key: "business", label: "Business" },
  { key: "economy", label: "Economy" },
  { key: "global", label: "Global Markets" },
];

const PAGE = 12;

export default function NewsPage() {
  const [cat, setCat] = useState<NewsCategory | "all">("all");
  const [company, setCompany] = useState("");
  const [companyQuery, setCompanyQuery] = useState("");
  const [visible, setVisible] = useState(PAGE);

  const url = companyQuery ? `/api/news?category=company&q=${encodeURIComponent(companyQuery)}` : `/api/news?category=${cat}`;
  const { data, error, loading, refresh, refreshing, updatedAt } = useApi<{ items: NewsItem[] }>(url, { refreshMs: 5 * 60_000 });

  const items = useMemo(() => data?.items ?? [], [data]);
  const [featured, ...rest] = items;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Market News</h1>
          <p className="mt-1 text-sm text-muted">Indian &amp; global market headlines from The Economic Times, Mint and more.</p>
        </div>
        <div className="flex items-center gap-3 text-[12px] text-muted">
          {updatedAt && <span>Updated {formatTime(updatedAt)}</span>}
          <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} /> Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => {
                setCat(c.key);
                setCompanyQuery("");
                setCompany("");
                setVisible(PAGE);
              }}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium transition",
                !companyQuery && cat === c.key
                  ? "border-primary bg-primary text-primary-fg shadow-[0_6px_16px_-8px_var(--primary)]"
                  : "border-border bg-surface text-fg-2 hover:bg-surface-2",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
        <form
          className="relative w-full lg:w-80"
          onSubmit={(e) => {
            e.preventDefault();
            setCompanyQuery(company.trim());
            setVisible(PAGE);
          }}
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company news, e.g. Infosys"
            aria-label="Search company news"
            className="h-10 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-[var(--ring)]"
          />
        </form>
      </div>

      {companyQuery && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">Showing news for</span>
          <span className="rounded-full bg-primary-soft px-3 py-1 font-semibold text-primary">{companyQuery}</span>
          <button
            className="text-[13px] font-medium text-muted hover:text-fg"
            onClick={() => {
              setCompanyQuery("");
              setCompany("");
            }}
          >
            Clear
          </button>
        </div>
      )}

      {error && !data ? (
        <Card>
          <ErrorState message={error} onRetry={refresh} />
        </Card>
      ) : loading && !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <NewsCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={<Newspaper className="h-6 w-6" />} title="No articles found" description="Try another category or company name." />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {featured && (
              <div className="sm:col-span-2">
                <NewsCard item={featured} featured />
              </div>
            )}
            {rest.slice(0, visible).map((n) => (
              <NewsCard key={n.id} item={n} />
            ))}
          </div>
          {visible < rest.length && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setVisible((v) => v + PAGE)}>
                Load more stories
              </Button>
            </div>
          )}
          <p className="text-center text-[12px] text-muted">
            Headlines and images belong to their respective publishers. Articles open on the original source.
          </p>
        </>
      )}
    </div>
  );
}
