"use client";

import { cn } from "@/lib/format";

/** A peacock tile with a price line that ends on a marigold dot. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path
        d="M6.5 21.5 L11.5 15.5 L15.5 18.5 L20 10.5"
        fill="none"
        stroke="var(--primary-fg)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.5" cy="9" r="3.2" fill="var(--accent)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-[20px] font-bold tracking-[-0.03em] text-fg">
        for timepass
      </span>
    </div>
  );
}
