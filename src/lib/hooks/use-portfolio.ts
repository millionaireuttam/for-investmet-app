"use client";

import { useMemo } from "react";
import { aggregateHoldings, useStore } from "../store";
import { useQuotes } from "./use-market";
import type { Quote } from "../types";

export type Position = {
  symbol: string;
  name: string;
  quantity: number;
  avgPrice: number;
  invested: number;
  quote: Quote | undefined;
  currentValue: number | null;
  pnl: number | null;
  pnlPercent: number | null;
  dayChange: number | null; // value change today
  currency: string;
  lots: ReturnType<typeof aggregateHoldings>[number]["lots"];
};

export function usePortfolio() {
  const { holdings, holdingsReady: hydrated, holdingsError } = useStore();
  const symbols = useMemo(() => [...new Set(holdings.map((h) => h.symbol))], [holdings]);
  const quotes = useQuotes(symbols);

  const positions: Position[] = useMemo(() => {
    const bySym = new Map((quotes.data?.quotes ?? []).map((q) => [q.symbol, q]));
    return aggregateHoldings(holdings).map((p) => {
      const q = bySym.get(p.symbol);
      const currentValue = q ? q.price * p.quantity : null;
      const pnl = currentValue != null ? currentValue - p.invested : null;
      return {
        ...p,
        quote: q,
        currentValue,
        pnl,
        pnlPercent: pnl != null && p.invested ? (pnl / p.invested) * 100 : null,
        dayChange: q ? q.change * p.quantity : null,
        currency: q?.currency ?? "INR",
      };
    });
  }, [holdings, quotes.data]);

  const totals = useMemo(() => {
    const priced = positions.filter((p) => p.currentValue != null);
    const invested = positions.reduce((s, p) => s + p.invested, 0);
    const pricedInvested = priced.reduce((s, p) => s + p.invested, 0);
    const current = priced.reduce((s, p) => s + (p.currentValue ?? 0), 0);
    const pnl = current - pricedInvested;
    const day = priced.reduce((s, p) => s + (p.dayChange ?? 0), 0);
    const prevValue = current - day;
    return {
      invested,
      current: priced.length ? current : null,
      pnl: priced.length ? pnl : null,
      pnlPercent: priced.length && pricedInvested ? (pnl / pricedInvested) * 100 : null,
      dayChange: priced.length ? day : null,
      dayChangePercent: priced.length && prevValue ? (day / prevValue) * 100 : null,
      allPriced: priced.length === positions.length,
      mixedCurrency: new Set(positions.map((p) => p.currency)).size > 1,
    };
  }, [positions]);

  return {
    hydrated,
    positions,
    totals,
    loading: !hydrated || (symbols.length > 0 && quotes.loading),
    error: holdingsError ?? quotes.error,
    refresh: quotes.refresh,
    updatedAt: quotes.updatedAt,
    refreshing: quotes.refreshing,
  };
}
