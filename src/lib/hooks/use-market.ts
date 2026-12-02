"use client";

import { useApi } from "./use-api";
import { useStore } from "../store";
import type { Quote } from "../types";

export type MarketData = {
  indices: Quote[];
  stocks: Quote[];
  gainers: Quote[];
  losers: Quote[];
  active: Quote[];
  breadth: { advances: number; declines: number; unchanged: number };
  marketState: "OPEN" | "CLOSED";
  lastTradeTime: number | null;
  updatedAt: number;
};

export function useMarket() {
  const { settings } = useStore();
  return useApi<MarketData>("/api/market", { refreshMs: Math.max(15, settings.refreshSeconds) * 1000 });
}

export function useQuotes(symbols: string[]) {
  const { settings } = useStore();
  const key = [...new Set(symbols)].sort().join(",");
  return useApi<{ quotes: Quote[]; updatedAt: number }>(key ? `/api/quotes?symbols=${encodeURIComponent(key)}` : null, {
    refreshMs: Math.max(15, settings.refreshSeconds) * 1000,
  });
}
