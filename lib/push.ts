import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import type { Subscriber } from "./store";

export type PushPayload = {
  title: string;
  body: string;
  tag?: string;
  url?: string;
};

let configured = false;

function configure() {
  if (configured) return;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    throw new Error(
      "VAPID keys are not set. Run `pnpm vapid` and add them to your environment.",
    );
  }
  setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@example.com",
    publicKey,
    privateKey,
  );
  configured = true;
}

/**
 * Sends a push. Returns "gone" when the push service says the subscription
 * no longer exists (the user revoked permission or uninstalled), so the
 * caller can delete it.
 */
export async function sendPush(
  sub: Pick<Subscriber, "endpoint" | "keys">,
  payload: PushPayload,
): Promise<"sent" | "gone"> {
  configure();
  try {
    await sendNotification(
      { endpoint: sub.endpoint, keys: sub.keys },
      JSON.stringify(payload),
      { TTL: 12 * 60 * 60, urgency: "high", timeout: 10_000 },
    );
    return "sent";
  } catch (err) {
    if (
      err instanceof WebPushError &&
      (err.statusCode === 404 || err.statusCode === 410)
    ) {
      return "gone";
    }
    throw err;
  }
}
