import { searchSymbols } from "@/lib/server/yahoo";
import { fail, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 60);
  if (!q.trim()) return ok({ results: [] });
  try {
    return ok({ results: await searchSymbols(q) }, 300);
  } catch (e) {
    return fail(e);
  }
}
