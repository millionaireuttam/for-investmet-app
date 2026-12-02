"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, Star } from "lucide-react";
import { cn } from "@/lib/format";
import { EXTRA_INDICES, INDICES, NIFTY50, displayTicker } from "@/lib/symbols";
import { useStore } from "@/lib/store";
import type { SearchResult } from "@/lib/types";
import { StockLogo } from "./stock-logo";
import { AddToPortfolioButton } from "./stock-widgets";

const LOCAL: SearchResult[] = [
  ...[...INDICES, ...EXTRA_INDICES].map((i) => ({ symbol: i.symbol, name: i.name, exchange: i.region === "IN" ? "India" : "US", type: "Index" })),
  ...NIFTY50.map((s) => ({ symbol: s.symbol, name: s.name, exchange: "NSE", type: "Equity" })),
];

function localMatches(q: string): SearchResult[] {
  const n = q.trim().toLowerCase();
  if (!n) return [];
  return LOCAL.filter(
    (r) => displayTicker(r.symbol).toLowerCase().startsWith(n) || r.name.toLowerCase().includes(n) || r.symbol.toLowerCase().startsWith(n),
  )
    .sort((a, b) => {
      const ae = displayTicker(a.symbol).toLowerCase() === n ? 0 : displayTicker(a.symbol).toLowerCase().startsWith(n) ? 1 : 2;
      const be = displayTicker(b.symbol).toLowerCase() === n ? 0 : displayTicker(b.symbol).toLowerCase().startsWith(n) ? 1 : 2;
      return ae - be;
    })
    .slice(0, 6);
}

export function useSymbolSearch(query: string) {
  const [remote, setRemote] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) {
      setRemote([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Search failed");
        setRemote(json.results ?? []);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [query]);

  const results = useMemo(() => {
    const local = localMatches(query);
    const seen = new Set(local.map((r) => r.symbol));
    return [...local, ...remote.filter((r) => !seen.has(r.symbol))].slice(0, 10);
  }, [query, remote]);

  return { results, loading, error };
}

export function SearchBox({
  className,
  autoFocus,
  onDone,
  onSelect,
}: {
  className?: string;
  autoFocus?: boolean;
  onDone?: () => void;
  /** When provided, picking a result calls this instead of navigating. */
  onSelect?: (r: SearchResult) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { results, loading, error } = useSymbolSearch(query);
  const { isInWatchlist, toggleWatch } = useStore();

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      // Ignore clicks inside dialogs opened from a result (they're portaled outside this box).
      if (t.closest?.("[role=dialog]") || t.closest?.(".z-\\[60\\]")) return;
      if (!wrapRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const go = (symbol: string) => {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    onDone?.();
    const r = results.find((x) => x.symbol === symbol);
    if (onSelect && r) return onSelect(r);
    router.push(`/stock/${encodeURIComponent(symbol)}`);
  };

  const showPanel = open && query.trim().length > 0;

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              go(results[active].symbol);
            } else if (e.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Search stocks, e.g. Reliance or TCS"
          aria-label="Search stocks"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="search-results"
          className="h-11 w-full rounded-full border border-border bg-surface-2 pl-10 pr-12 text-sm text-fg outline-none transition placeholder:text-muted focus:border-primary focus:bg-surface focus:ring-4 focus:ring-[var(--ring)]"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted sm:block">
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : "/"}
        </span>
      </div>

      {showPanel && (
        <div
          id="search-results"
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-border bg-surface shadow-pop animate-slide-up"
        >
          {results.length === 0 && !loading && (
            <div className="px-4 py-6 text-center text-sm text-muted">{error ? error : <>No stocks match &ldquo;{query}&rdquo;</>}</div>
          )}
          {results.length === 0 && loading && (
            <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" /> Searching…
            </div>
          )}
          <ul className="thin-scroll max-h-[60vh] overflow-y-auto py-1.5">
            {results.map((r, i) => {
              const watched = isInWatchlist(r.symbol);
              return (
                <li key={r.symbol} role="option" aria-selected={i === active}>
                  <div
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex cursor-pointer items-center gap-3 px-3.5 py-2.5", i === active && "bg-surface-2")}
                    onClick={() => go(r.symbol)}
                  >
                    <StockLogo symbol={r.symbol} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-fg">{displayTicker(r.symbol)}</span>
                        <span className="rounded bg-surface-3 px-1.5 py-px text-[10.5px] font-medium text-muted">{r.exchange || r.type}</span>
                      </div>
                      <div className="truncate text-[12.5px] text-muted">{r.name}</div>
                    </div>
                    {!onSelect && r.type !== "Index" && r.type !== "INDEX" && (
                      <AddToPortfolioButton symbol={r.symbol} name={r.name} variant="chip" />
                    )}
                    <button
                      aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWatch({ symbol: r.symbol, name: r.name });
                      }}
                      className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-fg"
                    >
                      <Star className={cn("h-4 w-4", watched && "fill-amber-400 text-amber-400")} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
