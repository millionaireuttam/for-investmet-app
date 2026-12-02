"use client";

import { useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import { cn, timeAgo } from "@/lib/format";
import type { NewsItem } from "@/lib/types";
import { Card, Skeleton } from "./ui";

const CAT_LABEL: Record<NewsItem["category"], string> = {
  market: "Market News",
  stocks: "Stocks",
  business: "Business",
  economy: "Economy",
  global: "Global Markets",
  company: "Company",
};

function Thumb({ src, className }: { src: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div className={cn("grid place-items-center bg-gradient-to-br from-primary-soft to-surface-3 text-primary", className)}>
        <Newspaper className="h-6 w-6 opacity-70" />
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={cn("object-cover", className)} />
  );
}

export function NewsCard({ item, featured }: { item: NewsItem; featured?: boolean }) {
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-pop">
        <div className={cn("relative overflow-hidden bg-surface-3", featured ? "aspect-[16/8]" : "aspect-[16/9]")}>
          <Thumb src={item.image} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
          <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-fg backdrop-blur">
            {CAT_LABEL[item.category]}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className={cn("line-clamp-3 font-semibold leading-snug text-fg group-hover:text-primary", featured ? "text-lg" : "text-[15px]")}>
            {item.title}
          </h3>
          {item.summary && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{item.summary}</p>}
          <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[12px] text-muted">
            <span className="truncate font-medium text-fg-2">{item.source}</span>
            <span className="flex shrink-0 items-center gap-1.5">
              <time dateTime={item.publishedAt} title={new Date(item.publishedAt).toLocaleString("en-IN")}>
                {timeAgo(item.publishedAt)}
              </time>
              <ExternalLink className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
            </span>
          </div>
        </div>
      </Card>
    </a>
  );
}

export function NewsRow({ item }: { item: NewsItem }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-3 rounded-xl p-2 transition-colors hover:bg-surface-2"
    >
      <Thumb src={item.image} className="h-16 w-20 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <h4 className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-fg group-hover:text-primary">{item.title}</h4>
        <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted">
          <span className="truncate">{item.source}</span>
          <span>·</span>
          <time dateTime={item.publishedAt} className="shrink-0">
            {timeAgo(item.publishedAt)}
          </time>
        </div>
      </div>
    </a>
  );
}

export function NewsCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="aspect-[16/9] rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="mt-4 h-3 w-1/3" />
      </div>
    </Card>
  );
}

export function NewsRowSkeleton() {
  return (
    <div className="flex gap-3 p-2">
      <Skeleton className="h-16 w-20 shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}
