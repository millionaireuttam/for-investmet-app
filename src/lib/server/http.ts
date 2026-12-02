import "server-only";
import { NextResponse } from "next/server";
import { UpstreamError } from "./yahoo";

export function ok<T>(data: T, maxAge = 15) {
  return NextResponse.json(data, {
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}` },
  });
}

export function fail(e: unknown) {
  const status = e instanceof UpstreamError ? e.status : 500;
  const message = e instanceof Error ? e.message : "Unexpected error";
  console.error("[api]", message);
  return NextResponse.json({ error: message }, { status });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/** Ticker validation: letters, digits and a few separators used by exchanges. */
export const SYMBOL_RE = /^[\^A-Za-z0-9.\-=&_]{1,24}$/;
