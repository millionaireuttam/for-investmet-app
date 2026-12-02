"use client";

import { useRef, useState } from "react";
import { Database, Download, Monitor, Moon, Sun, Trash2, Upload } from "lucide-react";
import { useStore, type Settings } from "@/lib/store";
import { cn } from "@/lib/format";
import { Button, Card, Modal, Segmented, Switch } from "@/components/ui";
import type { Holding, WatchItem } from "@/lib/types";

function Row({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="text-[14.5px] font-medium">{title}</div>
        {description && <div className="mt-0.5 text-[13px] text-muted">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, holdings, watchlist, clearAll, addHolding, toggleWatch, isInWatchlist } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), holdings, watchlist }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `for-timepass-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (file: File) => {
    try {
      const json = JSON.parse(await file.text()) as { holdings?: Holding[]; watchlist?: WatchItem[] };
      let h = 0;
      let w = 0;
      for (const x of json.holdings ?? []) {
        if (typeof x.symbol === "string" && x.quantity > 0 && x.buyPrice > 0) {
          addHolding({ symbol: x.symbol, name: x.name ?? x.symbol, quantity: Number(x.quantity), buyPrice: Number(x.buyPrice), buyDate: x.buyDate ?? new Date().toISOString().slice(0, 10) });
          h++;
        }
      }
      for (const x of json.watchlist ?? []) {
        if (typeof x.symbol === "string" && !isInWatchlist(x.symbol)) {
          toggleWatch({ symbol: x.symbol, name: x.name ?? x.symbol });
          w++;
        }
      }
      setMsg(`Imported ${h} holdings and ${w} watchlist items.`);
    } catch {
      setMsg("That file isn't a valid For Timepass backup.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Settings</h1>
        <p className="mt-1 text-sm text-muted">Personalise how For Timepass looks and updates.</p>
      </div>

      <Card className="px-5 py-1">
        <Row title="Appearance" description="Choose light, dark, or match your system.">
          <Segmented<Settings["theme"]>
            options={[
              { value: "light", label: <span className="flex items-center gap-1.5"><Sun className="h-3.5 w-3.5" />Light</span> },
              { value: "dark", label: <span className="flex items-center gap-1.5"><Moon className="h-3.5 w-3.5" />Dark</span> },
              { value: "system", label: <span className="flex items-center gap-1.5"><Monitor className="h-3.5 w-3.5" />System</span> },
            ]}
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
          />
        </Row>
        <Row title="Auto-refresh interval" description="How often prices refresh while the tab is visible. Free data sources are delayed, so faster isn't always fresher.">
          <Segmented<string>
            options={[
              { value: "15", label: "15s" },
              { value: "30", label: "30s" },
              { value: "60", label: "1m" },
              { value: "300", label: "5m" },
            ]}
            value={String(settings.refreshSeconds)}
            onChange={(v) => updateSettings({ refreshSeconds: Number(v) })}
          />
        </Row>
        <Row title="Show US indices on dashboard" description="NASDAQ and S&P 500 alongside NIFTY 50 and SENSEX.">
          <Switch label="Show US indices" checked={settings.showGlobalIndices} onChange={(v) => updateSettings({ showGlobalIndices: v })} />
        </Row>
      </Card>

      <Card className="px-5 py-1">
        <Row title="Your data" description={`${holdings.length} holdings saved to your account · ${watchlist.length} watchlist items saved in this browser.`}>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportData}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Import
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importData(f);
                e.target.value = "";
              }}
            />
          </div>
        </Row>
        {msg && <p className="pb-3 text-[13px] text-primary">{msg}</p>}
        <Row title="Reset everything" description="Clear your watchlist and preferences from this browser. Your portfolio in your account is not affected.">
          <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Clear data
          </Button>
        </Row>
      </Card>

      <Card className="p-5">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-primary" />
          <h2 className="text-[15px] font-semibold">Data sources</h2>
        </div>
        <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-fg-2">
          <li>
            <span className="font-semibold">Prices, charts &amp; search:</span> Yahoo Finance public market data.{" "}
            <span className={cn("rounded bg-amber-500/10 px-1 font-semibold text-amber-600 dark:text-amber-400")}>Delayed</span> NSE/BSE quotes are
            typically up to 15 minutes behind and are not real-time.
          </li>
          <li>
            <span className="font-semibold">News:</span> official RSS feeds from The Economic Times, Mint, CNBC and BBC News; company news via Google News. Every
            article links to its original publisher.
          </li>
          <li>
            <span className="font-semibold">Fundamentals (market cap, P/E, EPS):</span> Finnhub, enabled when the server has a <code className="rounded bg-surface-3 px-1">FINNHUB_API_KEY</code>.
          </li>
          <li className="text-muted">For information only. This is not investment advice.</li>
        </ul>
      </Card>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear all data?">
        <p className="text-sm text-fg-2">
          This permanently deletes {watchlist.length} watchlist items and your preferences from this browser. Your portfolio stays in your account. Consider exporting a
          backup first. This cannot be undone.
        </p>
        <div className="mt-6 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              clearAll();
              setConfirm(false);
              setMsg("All data cleared.");
            }}
          >
            Delete everything
          </Button>
        </div>
      </Modal>
    </div>
  );
}
