import { ICON_SIZES } from "@/lib/constants";
import { binIcon } from "@/lib/icon";

export const dynamicParams = false;

export function generateStaticParams() {
  return ICON_SIZES.map((size) => ({ size: String(size) }));
}

export async function GET(_request: Request, ctx: RouteContext<"/icons/[size]">) {
  const { size } = await ctx.params;
  return binIcon(Number(size));
}
