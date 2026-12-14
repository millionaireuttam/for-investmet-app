import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { PREMIUM } from "../premium";

/**
 * Razorpay integration (INR payments: UPI, cards, netbanking, wallets).
 * Needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the server environment.
 *
 * Flow: the server creates an order tagged with the user's Firebase uid ->
 * Razorpay Checkout runs in the browser -> the browser saves the signed result to
 * Firestore (users/{uid}/purchases/{paymentId}) -> verifyPremium() checks the
 * signature and that the order really belongs to that uid.
 */

export function paymentsConfigured() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function authHeader() {
  return "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
}

export async function createOrder(customer: { userId?: string; email?: string }) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: authHeader() },
    body: JSON.stringify({
      amount: Math.round(PREMIUM.priceInr * 100), // paise
      currency: "INR",
      receipt: `ftp_${Date.now()}`,
      notes: {
        product: PREMIUM.name,
        user_id: customer.userId?.slice(0, 128) ?? "",
        email: customer.email?.slice(0, 128) ?? "",
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; amount?: number; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(json.error?.description ?? `Could not create payment order (${res.status})`);
  return { orderId: json.id, amount: json.amount ?? PREMIUM.priceInr * 100, currency: "INR", keyId: process.env.RAZORPAY_KEY_ID! };
}

function signatureValid(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function orderBelongsTo(orderId: string, uid: string) {
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: authHeader() },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return false;
  const o = (await res.json()) as { notes?: { user_id?: string }; status?: string };
  return o.notes?.user_id === uid && o.status !== "created";
}

type FsValue = { stringValue?: string; timestampValue?: string };
type FsDoc = { fields?: Record<string, FsValue>; createTime?: string };

// Only positive results are cached (Premium never expires).
const verified = new Map<string, string | null>();

export async function verifyPremium(uid: string, idToken: string): Promise<{ premium: boolean; premiumSince: string | null }> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Firebase is not configured");

  // Reading with the user's token: Firestore rules only allow the owner of this uid.
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}/purchases?pageSize=20`,
    { headers: { Authorization: `Bearer ${idToken}` }, cache: "no-store", signal: AbortSignal.timeout(15000) },
  );
  if (res.status === 401 || res.status === 403) throw new Error("Not signed in");
  if (!res.ok) throw new Error(`Couldn't read purchases (${res.status})`);

  if (verified.has(uid)) return { premium: true, premiumSince: verified.get(uid) ?? null };
  if (!paymentsConfigured()) return { premium: false, premiumSince: null };

  const { documents = [] } = (await res.json()) as { documents?: FsDoc[] };
  for (const d of documents) {
    const f = d.fields ?? {};
    const orderId = f.orderId?.stringValue ?? "";
    const paymentId = f.paymentId?.stringValue ?? "";
    const signature = f.signature?.stringValue ?? "";
    if (!orderId || !paymentId || !signature) continue;
    if (!signatureValid(orderId, paymentId, signature)) continue;
    if (!(await orderBelongsTo(orderId, uid))) continue;
    const since = f.createdAt?.timestampValue ?? d.createTime ?? null;
    verified.set(uid, since);
    return { premium: true, premiumSince: since };
  }
  return { premium: false, premiumSince: null };
}
