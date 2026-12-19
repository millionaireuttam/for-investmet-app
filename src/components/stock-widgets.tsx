"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, Crown, Loader2, LogIn, Plus, Star } from "lucide-react";
import { usePathname } from "next/navigation";
import { PremiumGate } from "./premium";
import { useAuth } from "@/lib/auth";

/** Asks a logged-out user to log in, returning them to the current page afterwards. */
export function LoginPrompt({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || "/portfolio");
  return (
    <div className="text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary">
        <LogIn className="h-6 w-6" />
      </div>
      <h4 className="mt-4 text-lg font-semibold tracking-tight">Log in to save your portfolio</h4>
      <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted">Your holdings are stored securely in your account, and only you can see them.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href={`/login?mode=signup&next=${next}`} onClick={onClose}>
          <Button variant="outline" className="w-full">
            Sign up
          </Button>
        </Link>
        <Link href={`/login?next=${next}`} onClick={onClose}>
          <Button className="w-full">Log in</Button>
        </Link>
      </div>
    </div>
  );
}
import { cn, formatChange, formatCompact, formatPrice, formatQuote, formatQuoteChange } from "@/lib/format";
import { displayTicker, exchangeLabel } from "@/lib/symbols";
import { useStore } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { Button, Card, ChangeBadge, ChangeText, Input, Label, Modal, Skeleton } from "./ui";
import { StockLogo } from "./stock-logo";
import { Sparkline } from "./charts";

/* ---------------- Quote card (reference: top ticker cards) ---------------- */

export function QuoteCard({ quote, href, subtitle }: { quote: Quote; href?: string; subtitle?: string }) {
  const up = quote.change >= 0;
  const body = (
    <Card className="group h-full p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-pop sm:p-5">
      <div className="flex items-center gap-3">
        <StockLogo symbol={quote.symbol} size={40} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-mono text-[13.5px] font-semibold leading-tight tracking-tight text-fg">{displayTicker(quote.symbol)}</div>
          <div className="truncate text-[12.5px] text-muted">{subtitle ?? quote.name}</div>
        </div>
        <Sparkline data={quote.sparkline} up={up} height={34} className="w-16 shrink-0 opacity-90 sm:w-20" />
      </div>
      <div className="mt-4 min-w-0">
        <div className="tabular truncate font-mono text-[21px] font-semibold tracking-[-0.04em] text-fg sm:text-[23px]">{formatQuote(quote.price, quote)}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <ChangeBadge value={quote.changePercent} size="sm" className="bg-transparent px-0" />
          <ChangeText value={quote.change}>{formatQuoteChange(quote.change, quote)}</ChangeText>
          <span className="text-muted">today</span>
        </div>
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-2xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export function QuoteCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="mt-5 h-6 w-32" />
      <Skeleton className="mt-2 h-3 w-24" />
    </Card>
  );
}

/* ---------------- Watch button ---------------- */

export function WatchButton({ symbol, name, variant = "icon" }: { symbol: string; name: string; variant?: "icon" | "full" }) {
  const { isInWatchlist, toggleWatch, hydrated } = useStore();
  const on = hydrated && isInWatchlist(symbol);
  if (variant === "full")
    return (
      <Button variant="outline" onClick={() => toggleWatch({ symbol, name })} aria-pressed={on}>
        <Star className={cn("h-4 w-4", on && "fill-amber-400 text-amber-400")} />
        {on ? "Watching" : "Watchlist"}
      </Button>
    );
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWatch({ symbol, name });
      }}
      aria-label={on ? `Remove ${displayTicker(symbol)} from watchlist` : `Add ${displayTicker(symbol)} to watchlist`}
      aria-pressed={on}
      className="grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-surface-3 hover:text-fg"
    >
      <Star className={cn("h-4 w-4 transition", on && "scale-110 fill-amber-400 text-amber-400")} />
    </button>
  );
}

/* ---------------- Stock table (reference: "My Stock") ---------------- */

type SortKey = "name" | "price" | "changePercent" | "volume";

export function StockTable({
  quotes,
  loading,
  rows = 8,
  extraColumn,
  emptyText = "No stocks to show",
  showSpark = true,
}: {
  quotes: Quote[] | undefined;
  loading?: boolean;
  rows?: number;
  extraColumn?: { header: string; render: (q: Quote) => ReactNode };
  emptyText?: string;
  showSpark?: boolean;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const sorted = useMemo(() => {
    if (!quotes || !sort) return quotes;
    const val = (q: Quote) => (sort.key === "name" ? displayTicker(q.symbol) : sort.key === "volume" ? (q.volume ?? 0) * q.price : q[sort.key]);
    return [...quotes].sort((a, b) => {
      const av = val(a);
      const bv = val(b);
      return (typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number)) * sort.dir;
    });
  }, [quotes, sort]);

  const Th = ({ k, children, className }: { k: SortKey; children: ReactNode; className?: string }) => (
    <th className={cn("px-3 py-3 font-medium first:pl-5 last:pr-5", className)}>
      <button
        onClick={() => setSort((s) => (s?.key === k ? { key: k, dir: (s.dir * -1) as 1 | -1 } : { key: k, dir: k === "name" ? 1 : -1 }))}
        className={cn("inline-flex items-center gap-1 transition hover:text-fg", sort?.key === k && "text-fg")}
      >
        {children}
        {sort?.key === k ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-60" />}
      </button>
    </th>
  );

  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="text-[12.5px] text-muted">
          <tr className="border-b border-border">
            <Th k="name">Name Stock</Th>
            <Th k="price" className="text-right [&>button]:ml-auto">Price</Th>
            <Th k="changePercent" className="text-right [&>button]:ml-auto">Change</Th>
            <Th k="volume" className="hidden text-right sm:table-cell [&>button]:ml-auto">Turnover</Th>
            {showSpark && <th className="hidden px-3 py-3 font-medium md:table-cell">Today</th>}
            {extraColumn && <th className="px-3 py-3 pr-5 text-right font-medium">{extraColumn.header}</th>}
          </tr>
        </thead>
        <tbody>
          {loading &&
            !quotes &&
            Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className="border-b border-border last:border-0">
                <td className="py-3.5 pl-5 pr-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-20" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                  </div>
                </td>
                {Array.from({ length: 3 + (showSpark ? 1 : 0) }).map((__, j) => (
                  <td key={j} className="px-3 py-3.5">
                    <Skeleton className="ml-auto h-3.5 w-16" />
                  </td>
                ))}
              </tr>
            ))}
          {sorted?.length === 0 && (
            <tr>
              <td colSpan={6} className="px-5 py-10 text-center text-sm text-muted">
                {emptyText}
              </td>
            </tr>
          )}
          {sorted?.map((q) => (
            <tr key={q.symbol} className="group border-b border-border transition-colors last:border-0 hover:bg-surface-2">
              <td className="py-3 pl-5 pr-3">
                <Link href={`/stock/${encodeURIComponent(q.symbol)}`} className="flex items-center gap-3">
                  <StockLogo symbol={q.symbol} size={36} />
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[13px] font-semibold tracking-tight text-fg group-hover:text-primary">{displayTicker(q.symbol)}</div>
                    <div className="max-w-[180px] truncate text-[12.5px] text-muted">{q.name}</div>
                  </div>
                </Link>
              </td>
              <td className="tabular px-3 py-3 text-right font-medium text-fg">{formatPrice(q.price, q.currency)}</td>
              <td className="px-3 py-3 text-right">
                <div className="flex flex-col items-end gap-0.5">
                  <ChangeBadge value={q.changePercent} />
                  <ChangeText value={q.change} className="text-[11.5px]">
                    {formatChange(q.change, q.currency)}
                  </ChangeText>
                </div>
              </td>
              <td className="tabular hidden px-3 py-3 text-right text-fg-2 sm:table-cell">
                {q.volume ? formatCompact(q.volume * q.price, q.currency) : "—"}
              </td>
              {showSpark && (
                <td className="hidden w-28 px-3 py-3 md:table-cell">
                  <Sparkline data={q.sparkline} up={q.change >= 0} height={30} />
                </td>
              )}
              {extraColumn && <td className="px-3 py-3 pr-5 text-right">{extraColumn.render(q)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Row actions: add to portfolio + watchlist star. */
export function StockActions({ quote }: { quote: Quote }) {
  return (
    <div className="flex items-center justify-end gap-1">
      {quote.instrumentType !== "INDEX" && (
        <AddToPortfolioButton symbol={quote.symbol} name={quote.name} price={quote.price} currency={quote.currency} variant="chip" />
      )}
      <WatchButton symbol={quote.symbol} name={quote.name} />
    </div>
  );
}

/* ---------------- Add to portfolio button ---------------- */

export function AddToPortfolioButton({
  symbol,
  name,
  price,
  currency,
  variant = "icon",
  className,
}: {
  symbol: string;
  name: string;
  price?: number;
  currency?: string;
  variant?: "icon" | "full" | "chip";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { premiumRequired, hydrated } = useStore();
  const locked = hydrated && premiumRequired;
  const label = `Add ${displayTicker(symbol)} to portfolio`;

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      {variant === "full" ? (
        <Button onClick={onClick} className={className}>
          {locked ? <Crown className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Add to Portfolio
        </Button>
      ) : variant === "chip" ? (
        <button
          onClick={onClick}
          aria-label={label}
          className={cn(
            "inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full bg-primary-soft px-3 text-[12px] font-semibold text-primary transition hover:brightness-95",
            className,
          )}
        >
          {locked ? <Crown className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />} Add
        </button>
      ) : (
        <button
          onClick={onClick}
          aria-label={label}
          title={locked ? "Add to portfolio (Premium)" : "Add to portfolio"}
          className={cn("grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-primary-soft hover:text-primary", className)}
        >
          <Plus className="h-4 w-4" />
        </button>
      )}
      {open && (
        <HoldingModal open onClose={() => setOpen(false)} symbol={symbol} name={name} currentPrice={price} currency={currency} />
      )}
    </>
  );
}

/* ---------------- Add / edit holding modal ---------------- */

export function HoldingModal({
  open,
  onClose,
  symbol,
  name,
  currentPrice,
  currency = "INR",
  editId,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  symbol: string;
  name: string;
  currentPrice?: number;
  currency?: string;
  editId?: string;
  initial?: { quantity: number; buyPrice: number; buyDate: string };
}) {
  const { addHolding, updateHolding, premiumRequired } = useStore();
  const { user, ready: authReady } = useAuth();
  const [saving, setSaving] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(today);
  const [err, setErr] = useState<string | null>(null);
  const [ltp, setLtp] = useState<{ price: number; currency: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setQty(initial ? String(initial.quantity) : "");
    setPrice(initial ? String(initial.buyPrice) : currentPrice ? currentPrice.toFixed(2) : "");
    setDate(initial?.buyDate ?? today);
    setErr(null);
    setLtp(currentPrice != null ? { price: currentPrice, currency } : null);
    // Fetch the latest price when the caller didn't have one (e.g. from search results).
    if (currentPrice == null) {
      let alive = true;
      fetch(`/api/quotes?symbols=${encodeURIComponent(symbol)}`)
        .then((r) => r.json())
        .then((j) => {
          const q = j.quotes?.[0];
          if (!alive || !q) return;
          setLtp({ price: q.price, currency: q.currency });
          if (!initial) setPrice((p) => p || q.price.toFixed(2));
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const cur = ltp?.currency ?? currency;

  if (authReady && !user) {
    return (
      <Modal open={open} onClose={onClose} title="Log in to continue">
        <LoginPrompt onClose={onClose} />
      </Modal>
    );
  }

  if (!editId && premiumRequired) {
    return (
      <Modal open={open} onClose={onClose} title="Unlock Premium">
        <PremiumGate onClose={onClose} />
      </Modal>
    );
  }

  const q = Number(qty);
  const p = Number(price);
  const total = q > 0 && p > 0 ? q * p : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(q > 0)) return setErr("Enter a quantity greater than 0");
    if (!(p > 0)) return setErr("Enter a valid purchase price");
    if (date > today) return setErr("Purchase date can't be in the future");
    setSaving(true);
    const error = editId
      ? await updateHolding(editId, { quantity: q, buyPrice: p, buyDate: date })
      : await addHolding({ symbol, name, quantity: q, buyPrice: p, buyDate: date });
    setSaving(false);
    if (error) return setErr(error);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editId ? "Edit holding" : "Add to portfolio"}>
      <div className="mb-5 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
        <StockLogo symbol={symbol} size={40} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{displayTicker(symbol)}</div>
          <div className="truncate text-[13px] text-muted">
            {name} · {exchangeLabel(symbol)}
          </div>
        </div>
        {ltp && (
          <div className="text-right">
            <div className="text-[11px] text-muted">LTP</div>
            <div className="tabular text-sm font-semibold">{formatPrice(ltp.price, cur)}</div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="h-qty">Quantity</Label>
            <Input id="h-qty" type="number" inputMode="decimal" min="0" step="any" placeholder="10" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          </div>
          <div>
            <Label htmlFor="h-price">Buy price / share</Label>
            <Input id="h-price" type="number" inputMode="decimal" min="0" step="any" placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
        </div>
        <div>
          <Label htmlFor="h-date">Purchase date</Label>
          <Input id="h-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-dashed border-border-strong px-4 py-3 text-sm">
          <span className="text-muted">Total invested</span>
          <span className="tabular font-semibold">{total ? formatPrice(total, cur) : "—"}</span>
        </div>
        {err && <p className="text-[13px] font-medium text-down">{err}</p>}
        <div className="flex gap-3 pt-1">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editId ? "Save changes" : (
              <>
                <Plus className="h-4 w-4" /> Add holding
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
