"use client";

import { useState } from "react";
import { cn } from "@/lib/format";
import { displayTicker, domainFor } from "@/lib/symbols";

const PALETTE = [
  ["#111827", "#ffffff"],
  ["#7a3ff2", "#ffffff"],
  ["#0ea5e9", "#ffffff"],
  ["#16a34a", "#ffffff"],
  ["#f59e0b", "#1f1300"],
  ["#e5484d", "#ffffff"],
  ["#0f766e", "#ffffff"],
  ["#db2777", "#ffffff"],
  ["#2563eb", "#ffffff"],
];

const INDEX_BADGE: Record<string, { label: string; bg: string; fg: string }> = {
  "^NSEI": { label: "N50", bg: "#1d4ed8", fg: "#fff" },
  "^BSESN": { label: "SX", bg: "#b91c1c", fg: "#fff" },
  "^IXIC": { label: "NQ", bg: "#0e7490", fg: "#fff" },
  "^GSPC": { label: "SPX", bg: "#111827", fg: "#fff" },
  "^NSEBANK": { label: "BNK", bg: "#7c3aed", fg: "#fff" },
  "^CNXIT": { label: "IT", bg: "#0f766e", fg: "#fff" },
};

function colorFor(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function StockLogo({ symbol, logoUrl, size = 40, className }: { symbol: string; logoUrl?: string | null; size?: number; className?: string }) {
  const domain = domainFor(symbol);
  const src = logoUrl || (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null);
  const [failed, setFailed] = useState(false);
  const idx = INDEX_BADGE[symbol];

  const style = { width: size, height: size };

  if (idx) {
    return (
      <div
        className={cn("grid shrink-0 place-items-center rounded-full font-bold tracking-tight", className)}
        style={{ ...style, background: idx.bg, color: idx.fg, fontSize: size * 0.3 }}
      >
        {idx.label}
      </div>
    );
  }

  if (src && !failed) {
    return (
      <div className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-white", className)} style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-[62%] w-[62%] object-contain"
        />
      </div>
    );
  }

  const t = displayTicker(symbol);
  const [bg, fg] = colorFor(t);
  return (
    <div
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold", className)}
      style={{ ...style, background: bg, color: fg, fontSize: size * 0.36 }}
      aria-hidden
    >
      {t.replace(/[^A-Za-z0-9]/g, "").slice(0, 1)}
    </div>
  );
}
