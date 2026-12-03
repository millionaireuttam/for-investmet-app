import "server-only";
import { PREMIUM } from "../premium";

/**
 * Razorpay integration (INR payments: UPI, cards, netbanking, wallets).
 * Needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the server environment.
 *
 * This server only creates orders. After checkout, the browser sends Razorpay's
 * signed response to Supabase's `activate_premium` function, which verifies the
 * signature and marks the user's account as Premium.
 */

export function paymentsConfigured() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function createOrder(customer: { userId?: string; email?: string }) {
  const keyId = process.env.RAZORPAY_KEY_ID!;
  const secret = process.env.RAZORPAY_KEY_SECRET!;
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: Math.round(PREMIUM.priceInr * 100), // paise
      currency: "INR",
      receipt: `ftp_${Date.now()}`,
      notes: {
        product: PREMIUM.name,
        user_id: customer.userId?.slice(0, 64) ?? "",
        email: customer.email?.slice(0, 128) ?? "",
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; amount?: number; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(json.error?.description ?? `Could not create payment order (${res.status})`);
  return { orderId: json.id, amount: json.amount ?? PREMIUM.priceInr * 100, currency: "INR", keyId };
}
