"use client";

import { Clock } from "lucide-react";
import { cn, formatDateTime, formatTime } from "@/lib/format";

export function MarketStatusPill({ state, className }: { state: "OPEN" | "CLOSED" | undefined; className?: string }) {
  const open = state === "OPEN";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold",
        state === undefined ? "bg-surface-3 text-muted" : open ? "bg-up-soft text-up" : "bg-surface-3 text-fg-2",
        className,
      )}
      title="NSE regular session: Mon–Fri, 9:15 AM – 3:30 PM IST"
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", open ? "bg-up animate-pulse-dot" : "bg-muted")} />
      {state === undefined ? "Checking…" : open ? "Market Open" : "Market Closed"}
    </span>
  );
}

export function DataFreshness({
  updatedAt,
  lastTradeTime,
  refreshing,
  className,
}: {
  updatedAt: number | null | undefined;
  lastTradeTime?: number | null;
  refreshing?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted", className)}>
      <span
        className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-fg-2"
        title="Exchange data via Yahoo Finance is delayed (NSE/BSE typically up to 15 minutes). Not real-time."
      >
        Delayed
      </span>
      <span className="inline-flex items-center gap-1">
        <Clock className={cn("h-3 w-3", refreshing && "animate-spin")} />
        {updatedAt ? `Updated ${formatTime(updatedAt)}` : "Loading…"}
      </span>
      {lastTradeTime ? <span className="hidden sm:inline">· Last trade {formatDateTime(lastTradeTime * 1000)} IST</span> : null}
    </div>
  );
}
