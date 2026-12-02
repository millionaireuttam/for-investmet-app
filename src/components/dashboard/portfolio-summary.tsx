"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowDown, ChevronRight, MoreVertical, Sparkles, PieChart } from "lucide-react";
import { cn, formatChange, formatPrice } from "@/lib/format";
import { usePortfolio } from "@/lib/hooks/use-portfolio";
import { displayTicker } from "@/lib/symbols";
import { Button, Card, ChangeBadge, Skeleton } from "../ui";
import { StockLogo } from "../stock-logo";

export function PortfolioSummary() {
  const { positions, totals, loading, hydrated } = usePortfolio();
  const [mode, setMode] = useState<"worst" | "top">("top");
  const [menu, setMenu] = useState(false);

  const ranked = [...positions].filter((p) => p.pnlPercent != null).sort((a, b) => (b.pnlPercent ?? 0) - (a.pnlPercent ?? 0));
  const list = (mode === "top" ? ranked : [...ranked].reverse()).slice(0, 3);
  const empty = hydrated && positions.length === 0;
  const pnl = totals.pnl ?? 0;

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-semibold tracking-tight">Portfolio Values</h2>
        <div className="relative">
          <button
            onClick={() => setMenu((m) => !m)}
            onBlur={() => setTimeout(() => setMenu(false), 150)}
            aria-label="Portfolio options"
            className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-fg"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {menu && (
            <div className="absolute right-0 top-9 z-20 w-44 rounded-xl border border-border bg-surface p-1.5 text-sm shadow-pop animate-fade-in">
              <Link href="/portfolio" className="block rounded-lg px-3 py-2 hover:bg-surface-2">
                Open portfolio
              </Link>
              <Link href="/explore" className="block rounded-lg px-3 py-2 hover:bg-surface-2">
                Add a stock
              </Link>
            </div>
          )}
        </div>
      </div>

      {loading && !empty ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-3.5 w-64" />
          <Skeleton className="h-3.5 w-48" />
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="tabular text-[34px] font-semibold leading-none tracking-tight sm:text-[38px]">
              {formatPrice(empty ? 0 : (totals.current ?? totals.invested))}
            </span>
            {!empty && <ChangeBadge value={totals.pnlPercent} className="rounded-full px-2 py-1" />}
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-fg-2">
            {empty ? (
              <>Your portfolio is empty. Add holdings with your buy price and quantity to track real profit &amp; loss.</>
            ) : (
              <>
                Your {pnl >= 0 ? "profit" : "loss"} is{" "}
                <span className={cn("font-semibold", pnl >= 0 ? "text-up" : "text-down")}>{formatPrice(Math.abs(pnl))}</span> on{" "}
                {formatPrice(totals.invested)} invested.
                {totals.dayChange != null && (
                  <>
                    {" "}
                    Today: <span className={cn("font-semibold", totals.dayChange >= 0 ? "text-up" : "text-down")}>{formatChange(totals.dayChange)}</span>.
                  </>
                )}
              </>
            )}
          </p>
        </>
      )}

      {hydrated && !empty && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button variant={mode === "worst" ? "primary" : "outline"} onClick={() => setMode("worst")}>
              Worst Performance
            </Button>
            <Button variant={mode === "top" ? "primary" : "outline"} onClick={() => setMode("top")}>
              Top Performance
            </Button>
          </div>
          <ul className="mt-3 space-y-1">
            {list.map((p) => (
              <li key={p.symbol}>
                <Link href={`/stock/${encodeURIComponent(p.symbol)}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2">
                  <StockLogo symbol={p.symbol} size={30} />
                  <span className="flex-1 truncate text-sm font-medium">{displayTicker(p.symbol)}</span>
                  <span className={cn("tabular flex items-center text-[13px] font-semibold", (p.pnlPercent ?? 0) >= 0 ? "text-up" : "text-down")}>
                    {(p.pnlPercent ?? 0) >= 0 ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
                    {Math.abs(p.pnlPercent ?? 0).toFixed(2)}%
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <Link
        href={empty ? "/explore" : "/portfolio"}
        className="mt-auto flex items-center gap-3 rounded-2xl bg-primary-soft px-4 py-3 text-[13px] font-medium text-fg-2 transition hover:brightness-[0.97]"
        style={{ marginTop: empty ? 20 : 16 }}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface text-primary">
          {empty ? <PieChart className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        </span>
        <span className="flex-1 leading-snug">
          {empty ? "Explore stocks and add your first holding to start tracking." : "See full breakdown of your portfolio, allocation and returns."}
        </span>
        <ChevronRight className="h-4 w-4 text-primary" />
      </Link>
    </Card>
  );
}
