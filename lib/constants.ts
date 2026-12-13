// Values shared by the server, the client, the manifest and the icons.
// Keep this file free of server-only imports: client components use it.

export const APP_NAME = "♻️ Rubbish Day Reminder";
export const APP_SHORT_NAME = "Rubbish Reminder";
export const APP_DESCRIPTION =
  "Get a notification the night before your Auckland rubbish, recycling and food scraps collection.";

// Mirror --colour-accent-100 and --colour-accent-fg in app/globals.css
export const ACCENT = "#f3f4f6";
export const ACCENT_FG = "#374151";

export const ICON_SIZES = [192, 512] as const;

/** Address searches shorter than this aren't sent to the council. */
export const MIN_ADDRESS_QUERY = 3;

/** The bins a collection can include, in display order. */
export const BINS = [
  { key: "isRubbish", label: "Rubbish" },
  { key: "isFoodScraps", label: "Food scraps" },
  { key: "isRecycling", label: "Recycling" },
] as const;

export type BinFlags = Record<(typeof BINS)[number]["key"], boolean>;

/** "Rubbish, Food scraps & Recycling" for the bins in a collection. */
export function binsLabel(collection: BinFlags) {
  const bins = BINS.filter((b) => collection[b.key]).map((b) => b.label);
  if (bins.length <= 1) return bins[0] ?? "Collection";
  return `${bins.slice(0, -1).join(", ")} & ${bins.at(-1)}`;
}
