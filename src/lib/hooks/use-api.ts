"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type CacheEntry = { data: unknown; at: number };
const memory = new Map<string, CacheEntry>();

export type ApiState<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean; // first load (no data yet)
  refreshing: boolean; // background refresh
  updatedAt: number | null;
  refresh: () => void;
};

/**
 * Minimal SWR-style fetch hook:
 *  - in-memory cache so navigating back renders instantly
 *  - background polling that pauses while the tab is hidden
 *  - keeps last good data on error
 */
export function useApi<T>(url: string | null, opts: { refreshMs?: number } = {}): ApiState<T> {
  const { refreshMs } = opts;
  const cachedEntry = url ? memory.get(url) : undefined;
  const [data, setData] = useState<T | undefined>(cachedEntry?.data as T | undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(!!url && !cachedEntry);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(cachedEntry?.at ?? null);
  const urlRef = useRef(url);
  urlRef.current = url;

  const load = useCallback(async (target: string, background: boolean) => {
    if (background) setRefreshing(true);
    try {
      const res = await fetch(target, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((json as { error?: string }).error ?? `Request failed (${res.status})`);
      if (urlRef.current !== target) return;
      memory.set(target, { data: json, at: Date.now() });
      setData(json as T);
      setUpdatedAt(Date.now());
      setError(null);
    } catch (e) {
      if (urlRef.current !== target) return;
      setError((e as Error).message || "Something went wrong");
    } finally {
      if (urlRef.current === target) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!url) {
      setData(undefined);
      setLoading(false);
      return;
    }
    const entry = memory.get(url);
    setData(entry?.data as T | undefined);
    setUpdatedAt(entry?.at ?? null);
    setLoading(!entry);
    setError(null);
    // Revalidate if stale (older than refresh interval or 15s)
    if (!entry || Date.now() - entry.at > Math.min(refreshMs ?? 15_000, 15_000)) load(url, !!entry);

    if (!refreshMs) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") load(url, true);
    }, refreshMs);
    const onVis = () => {
      const e = memory.get(url);
      if (document.visibilityState === "visible" && (!e || Date.now() - e.at > refreshMs)) load(url, true);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [url, refreshMs, load]);

  const refresh = useCallback(() => {
    if (urlRef.current) load(urlRef.current, true);
  }, [load]);

  return { data, error, loading, refreshing, updatedAt, refresh };
}
