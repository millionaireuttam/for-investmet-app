"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Holding, WatchItem } from "./types";
import type { PremiumState, PaymentResult } from "./premium";
import { useAuth } from "./auth";
import { db } from "./firebase";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

/**
 * App state. Portfolio + Premium live in Firebase (per account); the watchlist and
 * preferences stay in this browser's localStorage.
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
  /** Saves a Razorpay payment to Firestore, verifies it on the server and unlocks Premium on the account. Returns an error or null. */
  activatePremium: (p: PaymentResult) => Promise<string | null>;
};

const StoreContext = createContext<StoreValue | null>(null);

type HoldingDoc = {
  symbol: string;
  name: string;
  quantity: number;
  buyPrice: number;
  buyDate: string;
  createdAt?: Timestamp | null;
};

function fromDoc(id: string, d: HoldingDoc): Holding {
  return {
    id,
    symbol: d.symbol,
    name: d.name || d.symbol,
    quantity: Number(d.quantity),
    buyPrice: Number(d.buyPrice),
    buyDate: d.buyDate,
    addedAt: d.createdAt?.toMillis?.() ?? Date.now(),
  };
}

const holdingsCol = (uid: string) => collection(db!, "users", uid, "holdings");

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, ready: authReady, getIdToken } = useAuth();
  const [hydrated, setHydrated] = useState(false);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [holdingsReady, setHoldingsReady] = useState(false);
  const [holdingsError, setHoldingsError] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [premium, setPremium] = useState<PremiumState | null>(null);

  // Premium status is verified on the server from the user's purchase records.
  const checkPremium = useCallback(async (): Promise<PremiumState | null> => {
    const token = await getIdToken();
    if (!token || !user) return null;
    const res = await fetch(`/api/premium?uid=${encodeURIComponent(user.id)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as { premium?: boolean; premiumSince?: string | null; error?: string };
    if (!res.ok) throw new Error(json.error ?? "Couldn't verify Premium");
    return json.premium ? { premiumSince: json.premiumSince ?? null } : null;
  }, [getIdToken, user]);

  useEffect(() => {
    if (!user) {
      setPremium(null);
      return;
    }
    let alive = true;
    checkPremium()
      .then((p) => alive && setPremium(p))
      .catch(() => alive && setPremium(null));
    return () => {
      alive = false;
    };
  }, [user, checkPremium]);
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/payments")
      .then((r) => r.json())
      .then((c: { configured?: boolean }) => setPaymentsEnabled(!!c.configured))
      .catch(() => setPaymentsEnabled(false));
  }, []);

  // Portfolio holdings live in Firestore at users/{uid}/holdings (owner-only security rules).
  useEffect(() => {
    if (!authReady) return;
    if (!user || !db) {
      setHoldings([]);
      setHoldingsReady(true);
      return;
    }
    let alive = true;
    setHoldingsReady(false);
    (async () => {
      try {
        // One-time move of any holdings saved in this browser before login.
        const local = read<Holding[]>(KEYS.holdings, []);
        if (local.length) {
          const batch = writeBatch(db!);
          for (const h of local)
            batch.set(doc(holdingsCol(user.id)), {
              symbol: h.symbol,
              name: h.name,
              quantity: h.quantity,
              buyPrice: h.buyPrice,
              buyDate: h.buyDate,
              createdAt: serverTimestamp(),
            });
          await batch.commit();
          window.localStorage.removeItem(KEYS.holdings);
        }
        const snap = await getDocs(query(holdingsCol(user.id), orderBy("createdAt", "asc")));
        if (!alive) return;
        setHoldings(snap.docs.map((d) => fromDoc(d.id, d.data() as HoldingDoc)));
        setHoldingsError(null);
      } catch {
        if (alive) setHoldingsError("Couldn't load your portfolio. Please refresh.");
      }
      if (alive) setHoldingsReady(true);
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
      if (!user || !db) return "Please log in to save stocks to your portfolio.";
      const data = {
        symbol: h.symbol,
        name: h.name,
        quantity: h.quantity,
        buyPrice: h.buyPrice,
        buyDate: h.buyDate,
      };
      try {
        const ref = await addDoc(holdingsCol(user.id), { ...data, createdAt: serverTimestamp() });
        setHoldings((prev) => [...prev, { ...data, id: ref.id, addedAt: Date.now() }]);
        return null;
      } catch {
        return "Couldn't save this holding. Please try again.";
      }
    },
    [user],
  );

  const updateHolding = useCallback(
    async (id: string, patch: Partial<Omit<Holding, "id">>): Promise<string | null> => {
      if (!user || !db) return "Please log in.";
      const row: Record<string, unknown> = {};
      if (patch.quantity != null) row.quantity = patch.quantity;
      if (patch.buyPrice != null) row.buyPrice = patch.buyPrice;
      if (patch.buyDate != null) row.buyDate = patch.buyDate;
      if (patch.name != null) row.name = patch.name;
      try {
        await updateDoc(doc(holdingsCol(user.id), id), row);
        setHoldings((prev) => prev.map((h) => (h.id === id ? { ...h, ...row } : h)));
        return null;
      } catch {
        return "Couldn't update this holding. Please try again.";
      }
    },
    [user],
  );

  const removeHolding = useCallback(
    async (id: string): Promise<string | null> => {
      if (!user || !db) return "Please log in.";
      try {
        await deleteDoc(doc(holdingsCol(user.id), id));
        setHoldings((prev) => prev.filter((h) => h.id !== id));
        return null;
      } catch {
        return "Couldn't remove this holding. Please try again.";
      }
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
      if (!user || !db) return "Please log in first.";
      try {
        // Record the payment on the account; the server verifies it with Razorpay.
        await setDoc(doc(db, "users", user.id, "purchases", p.paymentId), {
          orderId: p.orderId,
          paymentId: p.paymentId,
          signature: p.signature,
          amountInr: p.amountInr,
          createdAt: serverTimestamp(),
        });
      } catch {
        return "Couldn't save your payment on your account.";
      }
      try {
        const verified = await checkPremium();
        if (!verified) return "We couldn't verify this payment yet.";
        setPremium(verified);
        return null;
      } catch (e) {
        return (e as Error).message;
      }
    },
    [user, checkPremium],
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
