import { getChart, RANGE_MAP } from "@/lib/server/yahoo";
import { badRequest, fail, ok, SYMBOL_RE } from "@/lib/server/http";
import type { RangeKey } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get("symbol") ?? "";
  const range = (searchParams.get("range") ?? "1D").toUpperCase() as RangeKey;
  if (!SYMBOL_RE.test(symbol)) return badRequest("Invalid symbol");
  if (!(range in RANGE_MAP)) return badRequest("Invalid range");
  try {
    const data = await getChart(symbol, range);
    return ok({ ...data, updatedAt: Date.now() }, 30);
  } catch (e) {
    return fail(e);
  }
}
