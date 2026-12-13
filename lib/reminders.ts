import { binsLabel } from "./constants";
import { getCollectionDates, type Collection } from "./council";
import { formatCollectionDate, nzTomorrow } from "./dates";
import { sendPush, type PushPayload } from "./push";
import { getStore, type Subscriber } from "./store";

// Addresses looked up at once during the daily run. Modest, to be gentle on the council site.
const ADDRESS_CONCURRENCY = 4;

export function reminderPayload(collection: Collection): PushPayload {
  return {
    title: "Rubbish out tonight",
    body: `♻️ ${binsLabel(collection)} collection tomorrow, ${formatCollectionDate(collection.date)}.`,
    tag: `collection-${collection.date}`,
    url: "/",
  };
}

/**
 * Sends a push to one subscriber. If the push service says the subscription
 * no longer exists, the subscriber is deleted so it isn't tried again.
 */
export async function notifySubscriber(sub: Subscriber, payload: PushPayload) {
  const result = await sendPush(sub, payload);
  if (result === "gone") await getStore().remove(sub.id);
  return result;
}

export type RunSummary = {
  targetDate: string;
  subscribers: number;
  addresses: number;
  sent: number;
  removed: number;
  errors: string[];
};

/** Sends a push to everyone whose address has a collection tomorrow (NZ time). */
export async function runReminders(now = new Date()): Promise<RunSummary> {
  const targetDate = nzTomorrow(now);
  const subscribers = await getStore().all();

  // One council lookup per address, however many devices are subscribed to it
  const byAddress = new Map<string, Subscriber[]>();
  for (const sub of subscribers) {
    const list = byAddress.get(sub.addressId);
    if (list) list.push(sub);
    else byAddress.set(sub.addressId, [sub]);
  }

  const summary: RunSummary = {
    targetDate,
    subscribers: subscribers.length,
    addresses: byAddress.size,
    sent: 0,
    removed: 0,
    errors: [],
  };

  async function remindAddress(addressId: string, subs: Subscriber[]) {
    let collection: Collection | undefined;
    try {
      const dates = await getCollectionDates(addressId);
      collection = dates.find((c) => c.date === targetDate);
    } catch (err) {
      summary.errors.push(`address ${addressId}: ${(err as Error).message}`);
      return;
    }
    if (!collection) return;

    const payload = reminderPayload(collection);
    await Promise.all(
      subs.map(async (sub) => {
        try {
          if ((await notifySubscriber(sub, payload)) === "gone")
            summary.removed++;
          else summary.sent++;
        } catch (err) {
          summary.errors.push(`sub ${sub.id}: ${(err as Error).message}`);
        }
      }),
    );
  }

  // A small pool of workers, each taking the next address until none are left
  const queue = [...byAddress];
  await Promise.all(
    Array.from({ length: ADDRESS_CONCURRENCY }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        await remindAddress(...next);
      }
    }),
  );

  return summary;
}
