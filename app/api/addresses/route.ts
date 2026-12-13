import type { NextRequest } from "next/server";
import { MIN_ADDRESS_QUERY } from "@/lib/constants";
import { searchAddresses } from "@/lib/council";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < MIN_ADDRESS_QUERY || q.length > 100) {
    return Response.json({ items: [] });
  }

  try {
    const items = await searchAddresses(q);
    return Response.json(
      { items },
      // s-maxage lets the CDN share one response between visitors
      { headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" } },
    );
  } catch (err) {
    console.error("Address search failed:", err);
    return Response.json(
      { error: "Address search is unavailable right now." },
      { status: 502 },
    );
  }
}
