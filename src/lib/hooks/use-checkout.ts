"use client";

import { useCallback, useState } from "react";
import { useStore } from "../store";
import { useAuth } from "../auth";
import { PREMIUM } from "../premium";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (ev: string, cb: (r: { error?: { description?: string } }) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/**
 * Opens Razorpay Checkout for the Premium plan. On success, the payment is saved to Firestore and verified on the server,
 * which marks the logged-in account as Premium.
 */
export function useCheckout() {
  const { activatePremium, settings } = useStore();
  const { user } = useAuth();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    if (!user) {
      setStatus("error");
      setError("Please log in first so Premium is added to your account.");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "order", userId: user.id, email: user.email }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error ?? "Could not start payment");
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Couldn't load the payment window. Check your connection.");

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay!({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: "For Timepass",
          description: `${PREMIUM.name} (one-time)`,
          prefill: { email: user.email ?? "" },
          notes: { user_id: user.id },
          theme: { color: settings.theme === "dark" ? "#8b5cf6" : "#7a3ff2" },
          handler: async (r: RazorpayResponse) => {
            const err = await activatePremium({
              orderId: r.razorpay_order_id,
              paymentId: r.razorpay_payment_id,
              signature: r.razorpay_signature,
              amountInr: order.amount / 100,
            });
            if (err) reject(new Error(`${err} (Payment ID: ${r.razorpay_payment_id})`));
            else resolve();
          },
          modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
        });
        rzp.on("payment.failed", (r) => reject(new Error(r.error?.description ?? "Payment failed")));
        rzp.open();
      });
      setStatus("success");
    } catch (e) {
      const msg = (e as Error).message;
      setStatus(msg === "Payment cancelled" ? "idle" : "error");
      setError(msg === "Payment cancelled" ? null : msg);
    }
  }, [activatePremium, settings.theme, user]);

  return { start, status, error };
}
