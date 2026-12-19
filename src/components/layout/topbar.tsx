"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/format";
import { useMarket } from "@/lib/hooks/use-market";
import { SearchBox } from "../search-box";
import { MarketStatusPill } from "../market-status";
import { LogoMark } from "./logo";
import { SidebarContent } from "./sidebar";
import { NAV, isActive } from "./nav";

export function Topbar() {
  const [drawer, setDrawer] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const pathname = usePathname();
  const market = useMarket();

  useEffect(() => {
    setDrawer(false);
    setMobileSearch(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-xl">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setDrawer(true)}
            className="grid h-10 w-10 place-items-center rounded-full text-fg-2 hover:bg-surface-3 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <LogoMark className="h-7 w-7" />
            <span className="hidden font-display text-[17px] font-bold tracking-[-0.03em] min-[420px]:inline">for timepass</span>
          </Link>

          <SearchBox className="hidden w-full max-w-md md:block" />

          <div className="ml-auto flex items-center gap-3">
            <MarketStatusPill state={market.data?.marketState} />
            <button
              onClick={() => setMobileSearch((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full text-fg-2 hover:bg-surface-3 md:hidden"
              aria-label="Search"
            >
              {mobileSearch ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileSearch && (
          <div className="px-4 pb-3 md:hidden animate-slide-up">
            <SearchBox autoFocus onDone={() => setMobileSearch(false)} />
          </div>
        )}
      </header>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", drawer ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!drawer}>
        <div
          className={cn("absolute inset-0 bg-black/40 transition-opacity duration-200", drawer ? "opacity-100" : "opacity-0")}
          onClick={() => setDrawer(false)}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-border bg-surface shadow-pop transition-transform duration-300 ease-out",
            drawer ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            onClick={() => setDrawer(false)}
            className="absolute right-3 top-6 grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-surface-3"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
          <SidebarContent onNavigate={() => setDrawer(false)} />
        </div>
      </div>
    </>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const items = NAV.filter((n) => n.href !== "/settings" && n.href !== "/premium");
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Mobile"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn("flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium transition-colors", active ? "text-primary" : "text-muted")}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
              {item.label.replace("Explore Stocks", "Explore").replace("My Portfolio", "Portfolio").replace("Market News", "News")}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
