"use client";

import { useCallback, useState } from "react";
import { useStore } from "../store";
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

async function post<T>(body: unknown): Promise<T> {
  const res = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Payment request failed");
  return json as T;
}

/** Opens Razorpay Checkout for the premium plan and activates premium on verified payment. */
export function useCheckout() {
  const { activatePremium, settings } = useStore();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const order = await post<{ orderId: string; amount: number; currency: string; keyId: string }>({ action: "order" });
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Couldn't load the payment window. Check your connection.");

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay!({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: "For Timepass",
          description: `${PREMIUM.name} (one-time)`,
          theme: { color: settings.theme === "dark" ? "#8b5cf6" : "#7a3ff2" },
          handler: async (r: RazorpayResponse) => {
            try {
              const v = await post<{ token: string; paymentId: string }>({
                action: "verify",
                orderId: r.razorpay_order_id,
                paymentId: r.razorpay_payment_id,
                signature: r.razorpay_signature,
              });
              activatePremium({ token: v.token, paymentId: v.paymentId, activatedAt: Date.now() });
              resolve();
            } catch (e) {
              reject(e);
            }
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
  }, [activatePremium, settings.theme]);

  return { start, status, error };
}
