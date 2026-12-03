"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Holding, WatchItem } from "./types";
import type { PremiumState, PaymentResult } from "./premium";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

/**
 * Client-side persistence (localStorage). Data survives refreshes and restarts
 * on this device. The API is intentionally storage-agnostic so it can be swapped
 * for Supabase (or any backend) later without touching the UI.
 */

export type Settings = {
  theme: "light" | "dark" | "system";
  refreshSeconds: number;
  showGlobalIndices: boolean;
  compactTables: boolean;
};

const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  refreshSeconds: 30,
  showGlobalIndices: true,
  compactTables: false,
};

const KEYS = {
  holdings: "ftp.holdings.v1",
  watchlist: "ftp.watchlist.v1",
  settings: "ftp.settings.v1",
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled */
  }
}

type StoreValue = {
  hydrated: boolean;
  holdings: Holding[];
  holdingsReady: boolean;
  holdingsError: string | null;
  watchlist: WatchItem[];
  settings: Settings;
  /** All holding mutations return an error message, or null on success. */
  addHolding: (h: Omit<Holding, "id" | "addedAt">) => Promise<string | null>;
  updateHolding: (id: string, patch: Partial<Omit<Holding, "id">>) => Promise<string | null>;
  removeHolding: (id: string) => Promise<string | null>;
  isInWatchlist: (symbol: string) => boolean;
  toggleWatch: (item: { symbol: string; name: string }) => void;
  removeWatch: (symbol: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  clearAll: () => void;
  premium: PremiumState | null;
  isPremium: boolean;
  /** True only when paid checkout is configured; until then portfolio saving is free for logged-in users. */
  premiumRequired: boolean;
  /** Verifies a Razorpay payment in Supabase and unlocks Premium on the account. Returns an error or null. */
  activatePremium: (p: PaymentResult) => Promise<string | null>;
};

const StoreContext = createContext<StoreValue | null>(null);

type HoldingRow = {
  id: string;
  symbol: string;
  name: string;
  quantity: number | string;
  buy_price: number | string;
  buy_date: string;
  created_at: string;
};

function fromRow(r: HoldingRow): Holding {
  return {
    id: r.id,
    symbol: r.symbol,
    name: r.name || r.symbol,
    quantity: Number(r.quantity),
    buyPrice: Number(r.buy_price),
    buyDate: r.buy_date,
    addedAt: new Date(r.created_at).getTime(),
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const [hydrated, setHydrated] = useState(false);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [holdingsReady, setHoldingsReady] = useState(false);
  const [holdingsError, setHoldingsError] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [premium, setPremium] = useState<PremiumState | null>(null);

  // Premium status comes from the logged-in user's profile in Supabase.
  useEffect(() => {
    if (!user || !supabase) {
      setPremium(null);
      return;
    }
    let alive = true;
    supabase
      .from("profiles")
      .select("is_premium, premium_since")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        setPremium(data?.is_premium ? { premiumSince: data.premium_since } : null);
      });
    return () => {
      alive = false;
    };
  }, [user]);
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/payments")
      .then((r) => r.json())
      .then((c: { configured?: boolean }) => setPaymentsEnabled(!!c.configured))
      .catch(() => setPaymentsEnabled(false));
  }, []);

  // Portfolio holdings live in Supabase (per user, protected by Row Level Security).
  useEffect(() => {
    if (!authReady) return;
    if (!user || !supabase) {
      setHoldings([]);
      setHoldingsReady(true);
      return;
    }
    let alive = true;
    setHoldingsReady(false);
    (async () => {
      // One-time move of any holdings saved in this browser before login.
      const local = read<Holding[]>(KEYS.holdings, []);
      if (local.length) {
        const { error } = await supabase.from("holdings").insert(
          local.map((h) => ({ symbol: h.symbol, name: h.name, quantity: h.quantity, buy_price: h.buyPrice, buy_date: h.buyDate })),
        );
        if (!error) window.localStorage.removeItem(KEYS.holdings);
      }
      const { data, error } = await supabase.from("holdings").select("*").order("created_at", { ascending: true });
      if (!alive) return;
      if (error) setHoldingsError("Couldn't load your portfolio. Please refresh.");
      else {
        setHoldings((data as HoldingRow[]).map(fromRow));
        setHoldingsError(null);
      }
      setHoldingsReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [user, authReady]);

  useEffect(() => {
    setWatchlist(read(KEYS.watchlist, []));
    setSettings({ ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) });
    setHydrated(true);

    // keep multiple tabs in sync
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.watchlist) setWatchlist(read(KEYS.watchlist, []));
      if (e.key === KEYS.settings) setSettings({ ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (hydrated) write(KEYS.watchlist, watchlist);
  }, [watchlist, hydrated]);
  useEffect(() => {
    if (hydrated) write(KEYS.settings, settings);
  }, [settings, hydrated]);

  // Theme application
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    const apply = () => {
      const dark =
        settings.theme === "dark" ||
        (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", dark);
      root.style.colorScheme = dark ? "dark" : "light";
    };
    apply();
    if (settings.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme, hydrated]);

  const addHolding = useCallback(
    async (h: Omit<Holding, "id" | "addedAt">): Promise<string | null> => {
      if (!user || !supabase) return "Please log in to save stocks to your portfolio.";
      const { data, error } = await supabase
        .from("holdings")
        .insert({ symbol: h.symbol, name: h.name, quantity: h.quantity, buy_price: h.buyPrice, buy_date: h.buyDate })
        .select()
        .single();
      if (error) return "Couldn't save this holding. Please try again.";
      setHoldings((prev) => [...prev, fromRow(data as HoldingRow)]);
      return null;
    },
    [user],
  );

  const updateHolding = useCallback(
    async (id: string, patch: Partial<Omit<Holding, "id">>): Promise<string | null> => {
      if (!user || !supabase) return "Please log in.";
      const row: Record<string, unknown> = {};
      if (patch.quantity != null) row.quantity = patch.quantity;
      if (patch.buyPrice != null) row.buy_price = patch.buyPrice;
      if (patch.buyDate != null) row.buy_date = patch.buyDate;
      if (patch.name != null) row.name = patch.name;
      const { data, error } = await supabase.from("holdings").update(row).eq("id", id).select().single();
      if (error) return "Couldn't update this holding. Please try again.";
      setHoldings((prev) => prev.map((h) => (h.id === id ? fromRow(data as HoldingRow) : h)));
      return null;
    },
    [user],
  );

  const removeHolding = useCallback(
    async (id: string): Promise<string | null> => {
      if (!user || !supabase) return "Please log in.";
      const { error } = await supabase.from("holdings").delete().eq("id", id);
      if (error) return "Couldn't remove this holding. Please try again.";
      setHoldings((prev) => prev.filter((h) => h.id !== id));
      return null;
    },
    [user],
  );

  const isInWatchlist = useCallback((symbol: string) => watchlist.some((w) => w.symbol === symbol), [watchlist]);

  const toggleWatch = useCallback((item: { symbol: string; name: string }) => {
    setWatchlist((prev) =>
      prev.some((w) => w.symbol === item.symbol)
        ? prev.filter((w) => w.symbol !== item.symbol)
        : [...prev, { symbol: item.symbol, name: item.name, addedAt: Date.now() }],
    );
  }, []);

  const removeWatch = useCallback((symbol: string) => {
    setWatchlist((prev) => prev.filter((w) => w.symbol !== symbol));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  // Clears this browser's data only (watchlist + preferences). Cloud portfolio is untouched.
  const clearAll = useCallback(() => {
    setWatchlist([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const activatePremium = useCallback(
    async (p: PaymentResult): Promise<string | null> => {
      if (!user || !supabase) return "Please log in first.";
      const { error } = await supabase.rpc("activate_premium", {
        p_order_id: p.orderId,
        p_payment_id: p.paymentId,
        p_signature: p.signature,
        p_amount_inr: p.amountInr,
      });
      if (error) return error.message || "Couldn't activate Premium. Contact support with your payment ID.";
      setPremium({ premiumSince: new Date().toISOString() });
      return null;
    },
    [user],
  );

  const value = useMemo<StoreValue>(
    () => ({
      premium,
      isPremium: !!premium,
      premiumRequired: paymentsEnabled && !premium,
      activatePremium,
      hydrated,
      holdings,
      holdingsReady,
      holdingsError,
      watchlist,
      settings,
      addHolding,
      updateHolding,
      removeHolding,
      isInWatchlist,
      toggleWatch,
      removeWatch,
      updateSettings,
      clearAll,
    }),
    [premium, paymentsEnabled, activatePremium, hydrated, holdings, holdingsReady, holdingsError, watchlist, settings, addHolding, updateHolding, removeHolding, isInWatchlist, toggleWatch, removeWatch, updateSettings, clearAll],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/** Aggregate holdings of the same symbol into a single position. */
export function aggregateHoldings(holdings: Holding[]) {
  const map = new Map<string, { symbol: string; name: string; quantity: number; invested: number; lots: Holding[] }>();
  for (const h of holdings) {
    const p = map.get(h.symbol) ?? { symbol: h.symbol, name: h.name, quantity: 0, invested: 0, lots: [] };
    p.quantity += h.quantity;
    p.invested += h.quantity * h.buyPrice;
    p.lots.push(h);
    map.set(h.symbol, p);
  }
  return [...map.values()].map((p) => ({ ...p, avgPrice: p.quantity ? p.invested / p.quantity : 0 }));
}
