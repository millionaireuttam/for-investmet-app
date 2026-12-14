import { NextResponse } from "next/server";
import { verifyPremium } from "@/lib/server/payments";

export const dynamic = "force-dynamic";

/**
 * GET /api/premium?uid=<firebase uid>   (Authorization: Bearer <Firebase ID token>)
 * -> { premium: boolean, premiumSince: string | null }
 *
 * The purchase records are read from Firestore *with the user's own token*, so
 * security rules guarantee the caller owns that uid. Each record is then checked
 * against Razorpay (signature + the order belongs to this uid).
 */
export async function GET(req: Request) {
  const uid = new URL(req.url).searchParams.get("uid") ?? "";
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!/^[A-Za-z0-9]{10,128}$/.test(uid) || !token) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  try {
    return NextResponse.json(await verifyPremium(uid, token));
  } catch (e) {
    const msg = (e as Error).message;
    console.error("[premium]", msg);
    return NextResponse.json({ error: msg }, { status: msg === "Not signed in" ? 401 : 502 });
  }
}
