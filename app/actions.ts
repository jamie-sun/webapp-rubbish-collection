"use server";

import {
  getCollectionDates,
  getUpcomingCollections,
  isValidAddressId,
} from "@/lib/council";
import { notifySubscriber, reminderPayload } from "@/lib/reminders";
import { getStore, subscriberId, type PushKeys } from "@/lib/store";

type SerializedSubscription = { endpoint: string; keys: PushKeys };

/** `gone`: the browser's push subscription is dead and has been deleted. */
export type Result = { ok: true } | { ok: false; error: string; gone?: true };

export type SubscriptionInfo = { addressId: string; address: string };

function isPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1024) return false;
  try {
    return new URL(endpoint).protocol === "https:";
  } catch {
    return false;
  }
}

function parseSubscription(input: unknown): SerializedSubscription | null {
  const s = input as Partial<SerializedSubscription> | null;
  if (!s || !isPushEndpoint(s.endpoint)) return null;
  const { p256dh, auth } = s.keys ?? {};
  if (typeof p256dh !== "string" || typeof auth !== "string") return null;
  if (p256dh.length > 256 || auth.length > 64) return null;
  return { endpoint: s.endpoint, keys: { p256dh, auth } };
}

async function findSubscriber(endpoint: unknown) {
  return isPushEndpoint(endpoint)
    ? getStore().get(subscriberId(endpoint))
    : null;
}

export async function subscribe(
  subscription: unknown,
  addressId: string,
  address: string,
): Promise<Result> {
  const sub = parseSubscription(subscription);
  if (!sub) return { ok: false, error: "Invalid push subscription." };
  if (!isValidAddressId(addressId)) {
    return { ok: false, error: "Invalid address." };
  }

  const store = getStore();
  const id = subscriberId(sub.endpoint);
  // Confirm the council knows this address, and read any existing sign-up, together
  const [known, existing] = await Promise.all([
    getCollectionDates(addressId).then(
      () => true,
      () => false,
    ),
    store.get(id),
  ]);
  if (!known) {
    return {
      ok: false,
      error: "Couldn't confirm that address with Auckland Council. Try again.",
    };
  }

  const now = new Date().toISOString();
  await store.put({
    id,
    ...sub,
    addressId,
    address: String(address ?? "").trim().slice(0, 200),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });
  return { ok: true };
}

export async function unsubscribe(endpoint: string): Promise<Result> {
  if (!isPushEndpoint(endpoint)) return { ok: false, error: "Invalid request." };
  await getStore().remove(subscriberId(endpoint));
  return { ok: true };
}

export async function getSubscription(
  endpoint: string,
): Promise<SubscriptionInfo | null> {
  const sub = await findSubscriber(endpoint);
  return sub ? { addressId: sub.addressId, address: sub.address } : null;
}

/** Sends this device a sample of the reminder for its next collection. */
export async function sendTestNotification(endpoint: string): Promise<Result> {
  const sub = await findSubscriber(endpoint);
  if (!sub) return { ok: false, error: "This device isn't signed up." };

  try {
    const [next] = await getUpcomingCollections(sub.addressId);
    const payload = next
      ? reminderPayload(next)
      : { title: "Bin reminders are on", body: "No upcoming collections found." };

    const result = await notifySubscriber(sub, {
      ...payload,
      title: `Test: ${payload.title}`,
      tag: "test",
    });
    if (result === "gone") {
      return {
        ok: false,
        gone: true,
        error: "This device's notification subscription expired. Sign up again.",
      };
    }
    return { ok: true };
  } catch (err) {
    console.error("Test notification failed:", err);
    return { ok: false, error: "Couldn't send the test notification." };
  }
}
