import { Compass, Crown, LayoutGrid, Newspaper, PieChart, Settings, Star } from "lucide-react";

export const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/explore", label: "Explore Stocks", icon: Compass },
  { href: "/portfolio", label: "My Portfolio", icon: PieChart },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/news", label: "Market News", icon: Newspaper },
  { href: "/premium", label: "Premium", icon: Crown },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
