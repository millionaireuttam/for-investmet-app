import { getQuotes } from "@/lib/server/yahoo";
import { badRequest, fail, ok, SYMBOL_RE } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbols = (searchParams.get("symbols") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!symbols.length) return ok({ quotes: [], updatedAt: Date.now() });
  if (symbols.some((s) => !SYMBOL_RE.test(s))) return badRequest("Invalid symbol");
  try {
    const quotes = await getQuotes(symbols);
    return ok({ quotes, updatedAt: Date.now() });
  } catch (e) {
    return fail(e);
  }
}
