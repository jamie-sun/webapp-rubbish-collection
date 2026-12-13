import type { MetadataRoute } from "next";
import {
  ACCENT,
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
  ICON_SIZES,
} from "@/lib/constants";

export default function manifest(): MetadataRoute.Manifest {
  const largest = ICON_SIZES.at(-1);
  return {
    name: APP_NAME,
    short_name: APP_SHORT_NAME,
    description: APP_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: ACCENT,
    icons: [
      ...ICON_SIZES.map((size) => ({
        src: `/icons/${size}`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose: "any" as const,
      })),
      {
        src: `/icons/${largest}`,
        sizes: `${largest}x${largest}`,
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
