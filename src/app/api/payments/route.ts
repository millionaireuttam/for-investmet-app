import { NextResponse } from "next/server";
import { PREMIUM } from "@/lib/premium";
import { createOrder, issuePremiumToken, paymentsConfigured, verifyPaymentSignature, verifyPremiumToken } from "@/lib/server/payments";

export const dynamic = "force-dynamic";

/** GET: payment config for the client */
export async function GET() {
  return NextResponse.json({ configured: paymentsConfigured(), priceInr: PREMIUM.priceInr });
}

/**
 * POST { action: "order" }                      -> create a Razorpay order
 * POST { action: "verify", orderId, paymentId, signature } -> verify payment, return premium token
 * POST { action: "check", token }               -> validate a stored premium token
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, string>;

  if (!paymentsConfigured()) {
    return NextResponse.json({ error: "Payments are not set up yet. Add Razorpay keys to .env.local.", configured: false }, { status: 503 });
  }

  try {
    if (body.action === "order") {
      return NextResponse.json(await createOrder());
    }
    if (body.action === "verify") {
      const { orderId, paymentId, signature } = body;
      if (!orderId || !paymentId || !signature) return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
      if (!verifyPaymentSignature(orderId, paymentId, signature)) {
        return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
      }
      return NextResponse.json({ token: issuePremiumToken(paymentId), paymentId });
    }
    if (body.action === "check") {
      return NextResponse.json(verifyPremiumToken(body.token ?? ""));
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error("[payments]", (e as Error).message);
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
