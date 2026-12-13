import { timingSafeEqual } from "node:crypto";
import { runReminders } from "@/lib/reminders";

// Called once a day (evening, NZ time) by the external cron job or Vercel Cron.
// Both send `Authorization: Bearer <CRON_SECRET>`.
export const maxDuration = 60;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runReminders();
  console.log("Reminder run:", JSON.stringify(summary));
  return Response.json(summary, {
    status: summary.errors.length ? 207 : 200,
  });
}

export { handle as GET, handle as POST };
