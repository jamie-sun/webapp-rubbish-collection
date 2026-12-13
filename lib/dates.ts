// Formatters are built once: creating Intl objects is comparatively expensive.
const nzDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Pacific/Auckland",
});

const longDateFormat = new Intl.DateTimeFormat("en-NZ", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** YYYY-MM-DD for a moment, as a calendar date in Auckland. */
export function nzDate(date = new Date()) {
  return nzDateFormat.format(date);
}

/** Tomorrow's YYYY-MM-DD in Auckland. 00:00 UTC falls around midday in NZ, so DST can't shift the day. */
export function nzTomorrow(now = new Date()) {
  const [y, m, d] = nzDate(now).split("-").map(Number);
  return nzDate(new Date(Date.UTC(y, m - 1, d + 1)));
}

/** "Tuesday 15 December" for a YYYY-MM-DD calendar date. */
export function formatCollectionDate(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return longDateFormat.format(new Date(Date.UTC(y, m - 1, d)));
}
