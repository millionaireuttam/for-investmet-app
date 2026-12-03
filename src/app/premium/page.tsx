"use client";

import Link from "next/link";
import { BarChart3, Crown, Layers, PieChart, ShieldCheck, Wallet } from "lucide-react";
import { PREMIUM } from "@/lib/premium";
import { useStore } from "@/lib/store";
import { formatPrice } from "@/lib/format";
import { Button, Card } from "@/components/ui";
import { FeatureList, PremiumBadge, UpgradeButton } from "@/components/premium";

const HIGHLIGHTS = [
  { icon: Wallet, title: "Add any stock", text: "NSE, BSE or US listed companies, with your own buy price, quantity and date." },
  { icon: BarChart3, title: "Real profit & loss", text: "Live (delayed) prices turn into current value, total P&L and today's change." },
  { icon: Layers, title: "Multiple lots", text: "Bought at different prices? Each lot is tracked and averaged automatically." },
  { icon: PieChart, title: "Allocation view", text: "See how your money is spread across stocks at a glance." },
];

const FREE = ["Live market dashboard", "NIFTY 50 movers & indices", "Stock search & charts", "Watchlist", "Financial news"];

export default function PremiumPage() {
  const { isPremium, premium } = useStore();
  const price = formatPrice(PREMIUM.priceInr).replace(".00", "");

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6a2fe3] via-[#7a3ff2] to-[#a26bff] px-6 py-10 text-white sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold backdrop-blur">
            <Crown className="h-3.5 w-3.5" /> For Timepass Premium
          </span>
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Track your own portfolio, the smart way.</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/85">
            Add any stock you own and see exactly how your money is doing, with real profit &amp; loss on every holding.
          </p>
          {isPremium && (
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#6a2fe3]">
              <PremiumBadge /> You&apos;re a Premium member
            </div>
          )}
        </div>
      </section>

      {/* Plans */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-6">
          <div className="text-sm font-semibold text-muted">Free</div>
          <div className="mt-2 text-3xl font-semibold tracking-tight">₹0</div>
          <p className="mt-1 text-[13px] text-muted">Explore the market</p>
          <ul className="mt-6 space-y-2.5 text-[14px] text-fg-2">
            {FREE.map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-muted" />
                {f}
              </li>
            ))}
          </ul>
          <Link href="/" className="mt-8 block">
            <Button variant="outline" className="w-full">
              {isPremium ? "Included" : "Current plan"}
            </Button>
          </Link>
        </Card>

        <Card className="relative border-2 border-primary p-6 shadow-pop">
          <span className="absolute -top-3 right-6 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-fg">MOST POPULAR</span>
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Crown className="h-4 w-4" /> Premium
          </div>
          <div className="mt-2 flex items-end gap-2">
            <span className="text-3xl font-semibold tracking-tight">{price}</span>
            <span className="pb-1 text-[13px] text-muted">one-time payment</span>
          </div>
          <p className="mt-1 text-[13px] text-muted">Everything in Free, plus:</p>
          <FeatureList className="mt-6" />
          <UpgradeButton className="mt-8" />
          {isPremium && premium && (
            <p className="mt-3 text-center text-[12px] text-muted">
              Premium since {premium.premiumSince ? new Date(premium.premiumSince).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "today"}
            </p>
          )}
        </Card>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
          <Card key={title} className="p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{text}</p>
          </Card>
        ))}
      </section>

      <p className="flex items-center justify-center gap-2 pb-4 text-center text-[12px] text-muted">
        <ShieldCheck className="h-4 w-4" /> Payments are processed securely by Razorpay. We never see your card or UPI details.
      </p>
    </div>
  );
}
