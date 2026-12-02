import { getFundamentals } from "@/lib/server/finnhub";
import { badRequest, fail, ok, SYMBOL_RE } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const symbol = new URL(req.url).searchParams.get("symbol") ?? "";
  if (!SYMBOL_RE.test(symbol)) return badRequest("Invalid symbol");
  try {
    return ok(await getFundamentals(symbol), 3600);
  } catch (e) {
    return fail(e);
  }
}
