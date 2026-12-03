"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ChevronDown, Pencil, PieChart as PieIcon, Plus, Trash2, Wallet } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { usePortfolio, type Position } from "@/lib/hooks/use-portfolio";
import { useStore } from "@/lib/store";
import { cn, formatChange, formatNumber, formatPercent, formatPrice } from "@/lib/format";
import { displayTicker } from "@/lib/symbols";
import type { Holding } from "@/lib/types";
import { Button, Card, ChangeBadge, ChangeText, EmptyState, ErrorState, Modal, Skeleton } from "@/components/ui";
import { HoldingModal } from "@/components/stock-widgets";
import { StockLogo } from "@/components/stock-logo";
import { DataFreshness } from "@/components/market-status";
import { SearchBox } from "@/components/search-box";
import { PremiumBadge, PremiumGate } from "@/components/premium";
import { LoginPrompt } from "@/components/stock-widgets";
import { useAuth } from "@/lib/auth";

const COLORS = ["#7a3ff2", "#f08a8a", "#16a34a", "#0ea5e9", "#f59e0b", "#db2777", "#0f766e", "#64748b", "#a78bfa", "#fb923c"];

function SummaryCard({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: number | null }) {
  return (
    <Card className="p-5">
      <div className="text-[13px] text-muted">{label}</div>
      <div
        className={cn(
          "tabular mt-2 truncate text-[22px] font-semibold tracking-tight sm:text-2xl",
          tone != null && (tone > 0 ? "text-up" : tone < 0 ? "text-down" : ""),
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-1.5 text-[13px]">{sub}</div>}
    </Card>
  );
}

export default function PortfolioPage() {
  const { positions, totals, loading, error, refresh, updatedAt, refreshing, hydrated } = usePortfolio();
  const { removeHolding } = useStore();
  const { user, ready: authReady } = useAuth();
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Holding | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; label: string } | null>(null);

  const allocation = positions
    .filter((p) => p.currentValue)
    .map((p) => ({ name: displayTicker(p.symbol), value: p.currentValue! }))
    .sort((a, b) => b.value - a.value);
  const allocTotal = allocation.reduce((s, a) => s + a.value, 0);

  if (authReady && !user) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">My Portfolio</h1>
          <p className="mt-1 text-sm text-muted">Track your investments and returns.</p>
        </div>
        <Card className="mx-auto max-w-md p-7">
          <LoginPrompt />
        </Card>
      </div>
    );
  }

  if (hydrated && positions.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Header onAdd={() => setAddOpen(true)} />
        <Card>
          <EmptyState
            icon={<Wallet className="h-6 w-6" />}
            title="No holdings yet"
            description="Add stocks you own with your purchase price and quantity. We'll track current value and profit/loss using live (delayed) market prices."
            action={
              <div className="flex flex-col items-center gap-3">
                <Button onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" /> Add your first holding
                </Button>
                <Link href="/explore" className="text-[13px] font-medium text-primary hover:underline">
                  or browse stocks
                </Link>
              </div>
            }
          />
        </Card>
        <AddPicker open={addOpen} onClose={() => setAddOpen(false)} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <Header onAdd={() => setAddOpen(true)} updatedAt={updatedAt} refreshing={refreshing} />

      {error && <ErrorState compact message={`Prices may be stale: ${error}`} onRetry={refresh} />}
      {totals.mixedCurrency && (
        <p className="rounded-xl bg-amber-500/10 px-4 py-2.5 text-[13px] text-amber-700 dark:text-amber-400">
          Your portfolio contains holdings in multiple currencies. Totals add them without conversion.
        </p>
      )}

      <section className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-3 h-7 w-36" />
            </Card>
          ))
        ) : (
          <>
            <SummaryCard label="Current Value" value={formatPrice(totals.current)} sub={<span className="text-muted">{positions.length} holdings</span>} />
            <SummaryCard label="Total Invested" value={formatPrice(totals.invested)} sub={<span className="text-muted">Based on your buy prices</span>} />
            <SummaryCard
              label="Total Profit / Loss"
              value={formatChange(totals.pnl)}
              tone={totals.pnl}
              sub={<ChangeBadge value={totals.pnlPercent} />}
            />
            <SummaryCard
              label="Today's Change"
              value={formatChange(totals.dayChange)}
              tone={totals.dayChange}
              sub={<ChangeBadge value={totals.dayChangePercent} />}
            />
          </>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Holdings table */}
        <Card className="xl:col-span-8">
          <div className="px-5 pb-3 pt-5">
            <h2 className="text-[17px] font-semibold tracking-tight">Holdings</h2>
            <p className="mt-0.5 text-[13px] text-muted">Click a row to see individual purchase lots</p>
          </div>
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-[12.5px] text-muted">
                <tr className="border-b border-border">
                  <th className="py-3 pl-5 pr-3 font-medium">Stock</th>
                  <th className="px-3 py-3 text-right font-medium">Qty · Avg</th>
                  <th className="px-3 py-3 text-right font-medium">LTP</th>
                  <th className="px-3 py-3 text-right font-medium">Day</th>
                  <th className="px-3 py-3 text-right font-medium">Invested</th>
                  <th className="px-3 py-3 text-right font-medium">Current</th>
                  <th className="px-3 py-3 pr-5 text-right font-medium">P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((p) => (
                  <PositionRows
                    key={p.symbol}
                    p={p}
                    loading={loading}
                    open={expanded === p.symbol}
                    onToggle={() => setExpanded((e) => (e === p.symbol ? null : p.symbol))}
                    onEdit={setEditing}
                    onRemove={(h) => setConfirm({ id: h.id, label: `${formatNumber(h.quantity, h.quantity % 1 ? 2 : 0)} × ${displayTicker(h.symbol)}` })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Allocation */}
        <Card className="p-5 xl:col-span-4">
          <h2 className="text-[17px] font-semibold tracking-tight">Allocation</h2>
          <p className="mt-0.5 text-[13px] text-muted">By current market value</p>
          {allocation.length ? (
            <>
              <div className="relative mx-auto mt-4 h-[200px] w-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={allocation} dataKey="value" nameKey="name" innerRadius={64} outerRadius={96} paddingAngle={2} stroke="none">
                      {allocation.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) =>
                        active && payload?.length ? (
                          <div className="rounded-xl border border-border bg-surface px-3 py-2 text-[12px] shadow-pop">
                            <div className="font-semibold">{payload[0].name}</div>
                            <div className="tabular text-muted">{formatPrice(payload[0].value as number)}</div>
                          </div>
                        ) : null
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <div className="text-[11px] text-muted">Holdings</div>
                    <div className="text-xl font-semibold">{allocation.length}</div>
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {allocation.slice(0, 8).map((a, i) => (
                  <li key={a.name} className="flex items-center gap-2.5 text-[13px]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1 truncate font-medium">{a.name}</span>
                    <span className="tabular text-muted">{((a.value / allocTotal) * 100).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="grid h-[200px] place-items-center text-muted">
              <PieIcon className="h-8 w-8 opacity-40" />
            </div>
          )}
        </Card>
      </section>

      <AddPicker open={addOpen} onClose={() => setAddOpen(false)} />
      {editing && (
        <HoldingModal
          open
          onClose={() => setEditing(null)}
          symbol={editing.symbol}
          name={editing.name}
          editId={editing.id}
          initial={{ quantity: editing.quantity, buyPrice: editing.buyPrice, buyDate: editing.buyDate }}
        />
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Remove holding?">
        <p className="text-sm text-fg-2">
          This removes <span className="font-semibold">{confirm?.label}</span> from your portfolio. This can&apos;t be undone.
        </p>
        {removeError && <p className="mt-3 text-[13px] font-medium text-down">{removeError}</p>}
        <div className="mt-6 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setConfirm(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={async () => {
              if (!confirm) return;
              const err = await removeHolding(confirm.id);
              setRemoveError(err);
              if (!err) setConfirm(null);
            }}
          >
            <Trash2 className="h-4 w-4" /> Remove
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Header({ onAdd, updatedAt, refreshing }: { onAdd: () => void; updatedAt?: number | null; refreshing?: boolean }) {
  const { isPremium } = useStore();
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
          My Portfolio {isPremium && <PremiumBadge />}
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted">
          Track your investments and returns.
          {updatedAt !== undefined && <DataFreshness updatedAt={updatedAt} refreshing={refreshing} />}
        </div>
      </div>
      <Button onClick={onAdd}>
        <Plus className="h-4 w-4" /> Add Holding
      </Button>
    </div>
  );
}

function PositionRows({
  p,
  loading,
  open,
  onToggle,
  onEdit,
  onRemove,
}: {
  p: Position;
  loading: boolean;
  open: boolean;
  onToggle: () => void;
  onEdit: (h: Holding) => void;
  onRemove: (h: Holding) => void;
}) {
  const cur = p.currency;
  return (
    <Fragment>
      <tr className={cn("cursor-pointer border-b border-border transition-colors hover:bg-surface-2", open && "bg-surface-2")} onClick={onToggle}>
        <td className="py-3 pl-5 pr-3">
          <div className="flex items-center gap-3">
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
            <StockLogo symbol={p.symbol} size={34} />
            <div className="min-w-0">
              <Link
                href={`/stock/${encodeURIComponent(p.symbol)}`}
                onClick={(e) => e.stopPropagation()}
                className="block truncate font-semibold hover:text-primary"
              >
                {displayTicker(p.symbol)}
              </Link>
              <div className="max-w-[160px] truncate text-[12px] text-muted">{p.name}</div>
            </div>
          </div>
        </td>
        <td className="tabular px-3 py-3 text-right">
          <div className="font-medium">{formatNumber(p.quantity, p.quantity % 1 ? 2 : 0)}</div>
          <div className="text-[12px] text-muted">@ {formatPrice(p.avgPrice, cur)}</div>
        </td>
        <td className="tabular px-3 py-3 text-right font-medium">{loading ? <Skeleton className="ml-auto h-4 w-16" /> : formatPrice(p.quote?.price, cur)}</td>
        <td className="px-3 py-3 text-right">{p.quote ? <ChangeBadge value={p.quote.changePercent} /> : "—"}</td>
        <td className="tabular px-3 py-3 text-right text-fg-2">{formatPrice(p.invested, cur)}</td>
        <td className="tabular px-3 py-3 text-right font-medium">{formatPrice(p.currentValue, cur)}</td>
        <td className="px-3 py-3 pr-5 text-right">
          <ChangeText value={p.pnl} className="block font-semibold">
            {formatChange(p.pnl, cur)}
          </ChangeText>
          <ChangeText value={p.pnl} className="text-[12px]">
            {formatPercent(p.pnlPercent)}
          </ChangeText>
        </td>
      </tr>
      {open &&
        p.lots.map((h) => {
          const lotPnl = p.quote ? (p.quote.price - h.buyPrice) * h.quantity : null;
          return (
            <tr key={h.id} className="border-b border-border bg-surface-2/60 text-[13px] animate-fade-in">
              <td className="py-2.5 pl-16 pr-3 text-muted">
                Bought {new Date(h.buyDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </td>
              <td className="tabular px-3 py-2.5 text-right">
                {formatNumber(h.quantity, h.quantity % 1 ? 2 : 0)} @ {formatPrice(h.buyPrice, cur)}
              </td>
              <td colSpan={2} />
              <td className="tabular px-3 py-2.5 text-right text-fg-2">{formatPrice(h.quantity * h.buyPrice, cur)}</td>
              <td className="px-3 py-2.5 text-right">
                <ChangeText value={lotPnl}>{formatChange(lotPnl, cur)}</ChangeText>
              </td>
              <td className="px-3 py-2.5 pr-5">
                <div className="flex justify-end gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(h);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-fg"
                    aria-label="Edit lot"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(h);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-down-soft hover:text-down"
                    aria-label="Remove lot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
    </Fragment>
  );
}

/** Pick a stock, then open the holding form. */
function AddPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [picked, setPicked] = useState<{ symbol: string; name: string; price?: number; currency?: string } | null>(null);
  const { premiumRequired } = useStore();
  const { user } = useAuth();

  const close = () => {
    setPicked(null);
    onClose();
  };

  if (!user)
    return (
      <Modal open={open} onClose={close} title="Log in to continue">
        <LoginPrompt onClose={close} />
      </Modal>
    );

  if (premiumRequired)
    return (
      <Modal open={open} onClose={close} title="Unlock Premium">
        <PremiumGate onClose={close} />
      </Modal>
    );

  if (picked)
    return (
      <HoldingModal
        open={open}
        onClose={close}
        symbol={picked.symbol}
        name={picked.name}
        currentPrice={picked.price}
        currency={picked.currency}
      />
    );

  return (
    <Modal open={open} onClose={close} title="Add holding" className="overflow-visible">
      <p className="mb-3 text-sm text-muted">Search for the stock you bought.</p>
      <PickerSearch
        onPick={async (symbol, name) => {
          let price: number | undefined;
          let currency: string | undefined;
          try {
            const res = await fetch(`/api/quotes?symbols=${encodeURIComponent(symbol)}`);
            const json = await res.json();
            price = json.quotes?.[0]?.price;
            currency = json.quotes?.[0]?.currency;
          } catch {
            /* price prefill is optional */
          }
          setPicked({ symbol, name, price, currency });
        }}
      />
    </Modal>
  );
}

function PickerSearch({ onPick }: { onPick: (symbol: string, name: string) => void }) {
  return <SearchBox autoFocus onSelect={(r) => onPick(r.symbol, r.name)} />;
}
