"use client";

import Link from "next/link";
import { Check, Crown, Loader2, Lock } from "lucide-react";
import { PREMIUM } from "@/lib/premium";
import { useCheckout } from "@/lib/hooks/use-checkout";
import { useApi } from "@/lib/hooks/use-api";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { cn, formatPrice } from "@/lib/format";
import { Button } from "./ui";

export function PremiumBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[11px] font-bold text-white", className)}>
      <Crown className="h-3 w-3" /> PRO
    </span>
  );
}

export function FeatureList({ className }: { className?: string }) {
  return (
    <ul className={cn("space-y-2.5", className)}>
      {PREMIUM.features.map((f) => (
        <li key={f} className="flex items-start gap-2.5 text-[14px] text-fg-2">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-up-soft text-up">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
          {f}
        </li>
      ))}
    </ul>
  );
}

/** Buy button that handles the whole checkout, or explains that payments aren't configured yet. */
export function UpgradeButton({ className, size = "lg" }: { className?: string; size?: "md" | "lg" }) {
  const { isPremium } = useStore();
  const { user, ready: authReady } = useAuth();
  const config = useApi<{ configured: boolean; priceInr: number }>("/api/payments");
  const { start, status, error } = useCheckout();

  if (isPremium)
    return (
      <div className={cn("flex items-center justify-center gap-2 rounded-full bg-up-soft px-5 py-3 text-sm font-semibold text-up", className)}>
        <Check className="h-4 w-4" /> Premium is active
      </div>
    );

  const notConfigured = config.data && !config.data.configured;

  if (authReady && !user)
    return (
      <div className={className}>
        <Link href="/login?mode=signup&next=%2Fpremium" className="block">
          <Button size={size} className="w-full">
            <Crown className="h-4 w-4" /> Log in to upgrade for {formatPrice(PREMIUM.priceInr).replace(".00", "")}
          </Button>
        </Link>
        <p className="mt-2 text-center text-[12px] text-muted">Premium is added to your account, so it works on every device.</p>
      </div>
    );

  return (
    <div className={className}>
      <Button size={size} className="w-full" onClick={start} disabled={status === "loading" || notConfigured || !config.data}>
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
        Upgrade for {formatPrice(PREMIUM.priceInr).replace(".00", "")}
      </Button>
      {notConfigured && (
        <p className="mt-2 text-center text-[12px] text-muted">Payments are coming soon. The owner hasn&apos;t enabled checkout yet.</p>
      )}
      {error && <p className="mt-2 text-center text-[12px] font-medium text-down">{error}</p>}
      {!notConfigured && !error && (
        <p className="mt-2 text-center text-[12px] text-muted">One-time payment · Secure checkout by Razorpay (UPI, cards, netbanking)</p>
      )}
    </div>
  );
}

/** Shown in place of the add-holding form for free users. */
export function PremiumGate({ onClose }: { onClose?: () => void }) {
  return (
    <div className="text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_10px_24px_-10px_rgb(249,115,22)]">
        <Lock className="h-6 w-6" />
      </div>
      <h4 className="mt-4 text-lg font-semibold tracking-tight">Portfolio tracking is a Premium feature</h4>
      <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted">
        Unlock it once for {formatPrice(PREMIUM.priceInr).replace(".00", "")} and add any stock to your portfolio.
      </p>
      <FeatureList className="mx-auto mt-5 max-w-xs text-left" />
      <UpgradeButton className="mt-6" />
      <Link href="/premium" onClick={onClose} className="mt-3 inline-block text-[13px] font-medium text-primary hover:underline">
        Learn more about Premium
      </Link>
    </div>
  );
}

/** Compact upsell card for the sidebar. */
export function SidebarUpsell({ onNavigate }: { onNavigate?: () => void }) {
  const { isPremium, hydrated } = useStore();
  if (!hydrated) return null;
  if (isPremium)
    return (
      <div className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-[13px] font-medium">
        <PremiumBadge /> Premium member
      </div>
    );
  return (
    <Link
      href="/premium"
      onClick={onNavigate}
      className="mx-4 mb-3 block rounded-2xl bg-gradient-to-br from-[#7a3ff2] to-[#a26bff] p-4 text-white shadow-[0_12px_28px_-14px_#7a3ff2] transition hover:brightness-105"
    >
      <div className="flex items-center gap-1.5 text-[13px] font-semibold">
        <Crown className="h-4 w-4" /> Go Premium
      </div>
      <p className="mt-1 text-[12px] leading-snug text-white/80">Track your own portfolio with real P&amp;L.</p>
      <div className="mt-2.5 text-[15px] font-bold">{formatPrice(PREMIUM.priceInr).replace(".00", "")} <span className="text-[11px] font-medium text-white/75">one-time</span></div>
    </Link>
  );
}
