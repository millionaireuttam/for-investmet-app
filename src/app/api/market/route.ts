import { getQuotes } from "@/lib/server/yahoo";
import { fail, ok } from "@/lib/server/http";
import { EXTRA_INDICES, INDICES, NIFTY50 } from "@/lib/symbols";
import type { Quote } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [indices, stocks] = await Promise.all([
      getQuotes([...INDICES, ...EXTRA_INDICES].map((i) => i.symbol)),
      getQuotes(NIFTY50.map((s) => s.symbol)),
    ]);

    const byPct = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
    const gainers = byPct.filter((q) => q.changePercent > 0).slice(0, 8);
    const losers = [...byPct].reverse().filter((q) => q.changePercent < 0).slice(0, 8);
    const turnover = (q: Quote) => (q.volume ?? 0) * q.price;
    const active = [...stocks].sort((a, b) => turnover(b) - turnover(a)).slice(0, 8);

    const nifty = indices.find((i) => i.symbol === "^NSEI");
    const advances = stocks.filter((s) => s.change > 0).length;
    const declines = stocks.filter((s) => s.change < 0).length;

    return ok({
      indices,
      stocks,
      gainers,
      losers,
      active,
      breadth: { advances, declines, unchanged: stocks.length - advances - declines },
      marketState: nifty?.marketState ?? "CLOSED",
      lastTradeTime: nifty?.marketTime ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return fail(e);
  }
}
