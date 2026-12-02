import { getCompanyNews, getNews } from "@/lib/server/news";
import { badRequest, fail, ok } from "@/lib/server/http";
import type { NewsCategory, NewsItem } from "@/lib/types";

export const dynamic = "force-dynamic";

const CATS = ["market", "stocks", "business", "economy", "global"] as const;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = (searchParams.get("category") ?? "all") as NewsCategory | "all";
  const q = searchParams.get("q") ?? "";

  try {
    if (category === "company") {
      if (!q.trim()) return badRequest("Missing company query");
      return ok({ items: await getCompanyNews(q, searchParams.get("t") ?? undefined), updatedAt: Date.now() }, 300);
    }
    if (category === "all") {
      const results = await Promise.allSettled(CATS.map((c) => getNews(c)));
      const seen = new Set<string>();
      const items: NewsItem[] = [];
      for (const r of results) {
        if (r.status !== "fulfilled") continue;
        for (const it of r.value) {
          if (seen.has(it.id)) continue;
          seen.add(it.id);
          items.push(it);
        }
      }
      if (!items.length) throw new Error("News providers are currently unavailable");
      items.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
      return ok({ items: items.slice(0, 90), updatedAt: Date.now() }, 300);
    }
    if (!(CATS as readonly string[]).includes(category)) return badRequest("Unknown category");
    return ok({ items: await getNews(category as (typeof CATS)[number]), updatedAt: Date.now() }, 300);
  } catch (e) {
    return fail(e);
  }
}
