"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, Moon, Plus, Sun, TrendingUp } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";
import { displayTicker } from "@/lib/symbols";
import { Logo } from "./logo";
import { PremiumBadge, SidebarUpsell } from "../premium";
import { NAV, isActive } from "./nav";

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { watchlist, settings, updateSettings, hydrated } = useStore();
  const isDark = settings.theme === "dark";

  return (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} className="px-6 pb-6 pt-7">
        <Logo />
      </Link>

      <nav className="space-y-1 px-3.5" aria-label="Main">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors",
                active
                  ? "bg-primary-soft text-fg before:absolute before:inset-y-2 before:-left-3.5 before:w-1 before:rounded-r-full before:bg-accent"
                  : "text-fg-2 hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon className={cn("h-[18px] w-[18px] transition-colors", active ? "text-primary" : "text-muted group-hover:text-fg")} strokeWidth={1.9} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-6 my-5 h-px bg-border" />

      <div className="flex items-center justify-between px-6">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Watchlist</span>
        <Link
          href="/explore"
          onClick={onNavigate}
          aria-label="Add stocks"
          className="grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-fg"
        >
          <Plus className="h-4 w-4" />
        </Link>
      </div>
      <div className="thin-scroll mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3.5">
        {hydrated && watchlist.length === 0 && (
          <p className="px-3 py-2 text-[13px] leading-relaxed text-muted">Star a stock to pin it here.</p>
        )}
        {watchlist.slice(0, 8).map((w) => {
          const href = `/stock/${encodeURIComponent(w.symbol)}`;
          const active = pathname === href;
          return (
            <Link
              key={w.symbol}
              href={href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] transition-colors",
                active ? "bg-surface-3 text-fg" : "text-fg-2 hover:bg-surface-2 hover:text-fg",
              )}
            >
              <TrendingUp className="h-4 w-4 text-muted" strokeWidth={1.9} />
              <span className="truncate font-mono text-[12.5px] font-medium">{displayTicker(w.symbol)}</span>
            </Link>
          );
        })}
      </div>

      <AccountBox onNavigate={onNavigate} />
      <SidebarUpsell onNavigate={onNavigate} />
      <div className="p-4 pt-1">
        <div className="grid grid-cols-2 rounded-full bg-surface-3 p-1 text-[13px] font-medium" role="radiogroup" aria-label="Theme">
          <button
            role="radio"
            aria-checked={!isDark}
            onClick={() => updateSettings({ theme: "light" })}
            className={cn("flex items-center justify-center gap-1.5 rounded-full py-2 transition-all", !isDark ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg")}
          >
            <Sun className="h-4 w-4" /> Light
          </button>
          <button
            role="radio"
            aria-checked={isDark}
            onClick={() => updateSettings({ theme: "dark" })}
            className={cn("flex items-center justify-center gap-1.5 rounded-full py-2 transition-all", isDark ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg")}
          >
            <Moon className="h-4 w-4" /> Dark
          </button>
        </div>
      </div>
    </div>
  );
}

function AccountBox({ onNavigate }: { onNavigate?: () => void }) {
  const { user, ready, signOut } = useAuth();
  const { isPremium } = useStore();
  if (!ready) return <div className="mx-4 mb-3 h-11" />;
  if (!user)
    return (
      <Link
        href="/login"
        onClick={onNavigate}
        className="mx-4 mb-3 flex items-center justify-center gap-2 rounded-xl border border-border-strong py-2.5 text-[13.5px] font-semibold text-fg transition hover:bg-surface-2"
      >
        <LogIn className="h-4 w-4" /> Log in / Sign up
      </Link>
    );
  const email = user.email ?? user.phone ?? "Account";
  return (
    <div className="mx-4 mb-3 flex items-center gap-2.5 rounded-xl bg-surface-2 px-3 py-2">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-semibold uppercase text-primary-fg">{email[0]}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] font-medium text-fg-2" title={email}>
          {email}
        </div>
        {isPremium ? <PremiumBadge className="mt-0.5" /> : <div className="text-[11px] text-muted">Free plan</div>}
      </div>
      <button
        onClick={() => {
          signOut();
          onNavigate?.();
        }}
        aria-label="Log out"
        title="Log out"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-fg"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-border bg-surface lg:block">
      <SidebarContent />
    </aside>
  );
}
