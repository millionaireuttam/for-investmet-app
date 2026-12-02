import "server-only";
import { XMLParser } from "fast-xml-parser";
import { cached } from "./cache";
import type { NewsCategory, NewsItem } from "../types";

/**
 * Financial news from publishers' official public RSS feeds
 * (The Economic Times, Mint) and Google News search RSS for
 * company-specific headlines. Every item links to the original article.
 */

type Feed = { url: string; source: string };

const FEEDS: Record<Exclude<NewsCategory, "company">, Feed[]> = {
  market: [
    { url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", source: "The Economic Times" },
    { url: "https://www.livemint.com/rss/markets", source: "Mint" },
  ],
  stocks: [{ url: "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms", source: "The Economic Times" }],
  business: [
    { url: "https://economictimes.indiatimes.com/news/company/rssfeeds/2143429.cms", source: "The Economic Times" },
    { url: "https://www.livemint.com/rss/companies", source: "Mint" },
  ],
  economy: [
    { url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms", source: "The Economic Times" },
    { url: "https://www.livemint.com/rss/economy", source: "Mint" },
  ],
  global: [
    { url: "https://www.cnbc.com/id/100727362/device/rss/rss.html", source: "CNBC" },
    { url: "https://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC News" },
  ],
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  cdataPropName: false,
  trimValues: true,
});

type RawItem = Record<string, unknown>;

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)["#text"]);
  return "";
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };
function decode(s: string): string {
  return s
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function stripHtml(s: string): string {
  return decode(decode(s).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function extractImage(item: RawItem): string | null {
  const enc = item["enclosure"] as Record<string, string> | undefined;
  if (enc?.["@_url"] && (!enc["@_type"] || enc["@_type"].startsWith("image"))) return enc["@_url"];
  const media = (item["media:content"] ?? item["media:thumbnail"]) as Record<string, string> | Record<string, string>[] | undefined;
  const m = Array.isArray(media) ? media[0] : media;
  if (m?.["@_url"]) return m["@_url"];
  const desc = decode(text(item["description"]));
  const img = desc.match(/<img[^>]+src=["']([^"']+)["']/i);
  return img ? img[1] : null;
}

function hash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

async function fetchFeed(feed: Feed, category: NewsCategory): Promise<NewsItem[]> {
  const res = await fetch(feed.url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; ForTimepass/1.0; RSS reader)", Accept: "application/rss+xml, application/xml, text/xml" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`${feed.source} feed error ${res.status}`);
  const xml = await res.text();
  const doc = parser.parse(xml);
  const rawItems = doc?.rss?.channel?.item;
  const items: RawItem[] = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

  return items
    .map((it): NewsItem | null => {
      const url = text(it["link"]).trim();
      const title = stripHtml(text(it["title"]));
      if (!url || !title) return null;
      const date = new Date(text(it["pubDate"]));
      // Google News items carry the publisher in <source>.
      const src = text(it["source"]) || feed.source;
      return {
        id: hash(url),
        title: category === "company" && src ? title.replace(new RegExp(`\\s+-\\s+${src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "") : title,
        summary: stripHtml(text(it["description"])).slice(0, 320),
        url,
        source: src,
        publishedAt: isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString(),
        image: extractImage(it),
        category,
      };
    })
    .filter((x): x is NewsItem => !!x);
}

function dedupeSort(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  const out: NewsItem[] = [];
  for (const it of items) {
    const k = it.title.toLowerCase().slice(0, 80);
    if (seen.has(it.id) || seen.has(k)) continue;
    seen.add(it.id);
    seen.add(k);
    out.push(it);
  }
  return out.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
}

export async function getNews(category: Exclude<NewsCategory, "company">): Promise<NewsItem[]> {
  return cached(`news:${category}`, 5 * 60_000, async () => {
    const feeds = FEEDS[category];
    const results = await Promise.allSettled(feeds.map((f) => fetchFeed(f, category)));
    const items = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    if (!items.length) throw new Error("News providers are currently unavailable");
    return dedupeSort(items).slice(0, 60);
  });
}

export async function getCompanyNews(query: string, ticker?: string): Promise<NewsItem[]> {
  const clean = (s: string) => s.replace(/["]/g, "").trim().slice(0, 80);
  const q = clean(query);
  const t = ticker ? clean(ticker) : "";
  return cached(`news:company:${q.toLowerCase()}:${t.toLowerCase()}`, 10 * 60_000, async () => {
    // Match the company in headlines for relevance; include the ticker when it's distinctive.
    const terms = [`intitle:"${q}"`];
    if (t && t.length >= 3 && t.toLowerCase() !== q.toLowerCase()) terms.push(`intitle:"${t}"`);
    const search = `(${terms.join(" OR ")}) when:30d`;
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(search)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const items = await fetchFeed({ url, source: "Google News" }, "company");
    return dedupeSort(items).slice(0, 20);
  });
}
