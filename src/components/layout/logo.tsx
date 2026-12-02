"use client";

import { useId } from "react";
import { cn } from "@/lib/format";

export function LogoMark({ className }: { className?: string }) {
  // Four-petal mark. Unique gradient id per instance (a hidden instance would otherwise break the visible one).
  const gid = `ftp-g-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9b6bff" />
          <stop offset="1" stopColor="#6a2fe3" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gid})`}>
        <rect x="3" y="3" width="12" height="12" rx="6" />
        <rect x="17" y="3" width="12" height="12" rx="6" />
        <rect x="3" y="17" width="12" height="12" rx="6" />
        <rect x="17" y="17" width="12" height="12" rx="6" />
        <rect x="9" y="9" width="14" height="14" rx="3" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[19px] font-semibold tracking-tight text-fg">For Timepass</span>
    </div>
  );
}
