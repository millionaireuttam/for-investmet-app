"use client";

import { useId, useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Candle, RangeKey } from "@/lib/types";
import { formatCompact, formatPrice } from "@/lib/format";

/* ---------------- Sparkline ---------------- */

export function Sparkline({ data, up, height = 40, className }: { data: number[]; up: boolean; height?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const points = useMemo(() => data.map((v, i) => ({ i, v })), [data]);
  if (data.length < 2) return <div style={{ height }} className={className} />;
  const color = up ? "var(--up)" : "var(--down)";
  const min = Math.min(...data);
  const max = Math.max(...data);
  return (
    <div style={{ height }} className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
          <defs>
            <linearGradient id={`sp-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={[min - (max - min) * 0.1, max + (max - min) * 0.1]} />
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.6} fill={`url(#sp-${id})`} isAnimationActive={false} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- Price chart ---------------- */

function tickFormatter(range: RangeKey) {
  return (t: number) => {
    const d = new Date(t * 1000);
    if (range === "1D") return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    if (range === "1W" || range === "1M" || range === "3M") return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
  };
}

function tooltipLabel(range: RangeKey, t: number) {
  const d = new Date(t * 1000);
  const intraday = range === "1D" || range === "1W" || range === "1M";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: intraday ? undefined : "numeric",
    hour: intraday ? "2-digit" : undefined,
    minute: intraday ? "2-digit" : undefined,
    timeZone: "Asia/Kolkata",
  });
}

export function PriceChart({
  candles,
  range,
  currency,
  height = 320,
  tone = "auto",
  baseline,
  showVolume = false,
}: {
  candles: Candle[];
  range: RangeKey;
  currency: string;
  height?: number;
  tone?: "auto" | "up" | "down" | "brand";
  baseline?: number;
  showVolume?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const data = useMemo(() => candles.map((c) => ({ t: c.t, c: c.c, v: c.v })), [candles]);
  const first = data[0]?.c ?? 0;
  const last = data.at(-1)?.c ?? 0;
  const ref = baseline ?? first;
  const up = last >= ref;
  const color = tone === "brand" ? "var(--chart)" : tone === "up" || (tone === "auto" && up) ? "var(--up)" : "var(--down)";
  const values = data.map((d) => d.c ?? 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.08 || max * 0.01;

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`pc-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="0" vertical={false} />
          <XAxis
            dataKey="t"
            tickFormatter={tickFormatter(range)}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={range === "5Y" || range === "1Y" ? 48 : 36}
            dy={6}
          />
          <YAxis
            orientation="right"
            domain={[min - pad, max + pad]}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={58}
            tickFormatter={(v: number) => (v >= 10000 ? formatCompact(v, currency === "INR" ? "USD" : currency) : v.toFixed(v < 10 ? 2 : 0))}
          />
          <Tooltip
            cursor={{ stroke: "var(--muted)", strokeDasharray: "4 4", strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as { t: number; c: number; v: number | null };
              return (
                <div className="rounded-xl border border-border bg-surface px-3 py-2 text-[12px] shadow-pop">
                  <div className="text-muted">{tooltipLabel(range, p.t)}</div>
                  <div className="tabular mt-0.5 text-sm font-semibold text-fg">{formatPrice(p.c, currency)}</div>
                  {showVolume && p.v ? <div className="tabular text-muted">Vol {formatCompact(p.v, "USD")}</div> : null}
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="c"
            stroke={color}
            strokeWidth={2}
            fill={`url(#pc-${id})`}
            animationDuration={500}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)", fill: color }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
