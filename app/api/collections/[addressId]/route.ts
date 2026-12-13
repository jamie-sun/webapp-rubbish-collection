import { getUpcomingCollections, isValidAddressId } from "@/lib/council";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/collections/[addressId]">,
) {
  const { addressId } = await ctx.params;
  if (!isValidAddressId(addressId)) {
    return Response.json({ error: "Invalid address." }, { status: 400 });
  }

  try {
    const collections = await getUpcomingCollections(addressId);
    return Response.json(
      { collections },
      // s-maxage lets the CDN share one response between visitors
      { headers: { "Cache-Control": "public, max-age=900, s-maxage=900" } },
    );
  } catch (err) {
    console.error("Collection lookup failed:", err);
    return Response.json(
      { error: "Couldn't load collection days from Auckland Council." },
      { status: 502 },
    );
  }
}
