import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { PREMIUM } from "../premium";

/**
 * Razorpay integration (INR payments: UPI, cards, netbanking, wallets).
 * Needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.
 * Use rzp_test_… keys while testing — no real money moves in test mode.
 */

export function paymentsConfigured() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function tokenSecret() {
  const s = process.env.PREMIUM_TOKEN_SECRET || process.env.RAZORPAY_KEY_SECRET;
  if (!s) throw new Error("Payments are not configured");
  return s;
}

export async function createOrder() {
  const keyId = process.env.RAZORPAY_KEY_ID!;
  const secret = process.env.RAZORPAY_KEY_SECRET!;
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: PREMIUM.priceInr * 100, // paise
      currency: "INR",
      receipt: `ftp_${Date.now()}`,
      notes: { product: "premium" },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; amount?: number; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(json.error?.description ?? `Could not create payment order (${res.status})`);
  return { orderId: json.id, amount: json.amount ?? PREMIUM.priceInr * 100, currency: "INR", keyId };
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Razorpay signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

/** Signed premium token: base64url(payload).hmac */
export function issuePremiumToken(paymentId: string) {
  const payload = Buffer.from(JSON.stringify({ pid: paymentId, iat: Date.now(), plan: "premium" })).toString("base64url");
  const sig = createHmac("sha256", tokenSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPremiumToken(token: string): { valid: boolean; paymentId?: string } {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return { valid: false };
    const expected = createHmac("sha256", tokenSecret()).update(payload).digest("base64url");
    if (!safeEqual(expected, sig)) return { valid: false };
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { pid: string };
    return { valid: true, paymentId: data.pid };
  } catch {
    return { valid: false };
  }
}
