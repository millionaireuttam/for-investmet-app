import { NextResponse } from "next/server";
import { PREMIUM } from "@/lib/premium";
import { createOrder, paymentsConfigured } from "@/lib/server/payments";

export const dynamic = "force-dynamic";

/** GET: payment config for the client */
export async function GET() {
  return NextResponse.json({ configured: paymentsConfigured(), priceInr: PREMIUM.priceInr });
}

/** POST { action: "order", userId, email } -> create a Razorpay order for Premium */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, string>;

  if (!paymentsConfigured()) {
    return NextResponse.json({ error: "Payments are not set up yet.", configured: false }, { status: 503 });
  }
  if (body.action !== "order") return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  try {
    return NextResponse.json(await createOrder({ userId: body.userId, email: body.email }));
  } catch (e) {
    console.error("[payments]", (e as Error).message);
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
