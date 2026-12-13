import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";

export type PushKeys = { p256dh: string; auth: string };

export type Subscriber = {
  id: string;
  endpoint: string;
  keys: PushKeys;
  addressId: string;
  address: string;
  createdAt: string;
  updatedAt: string;
};

export interface SubscriberStore {
  get(id: string): Promise<Subscriber | null>;
  put(sub: Subscriber): Promise<void>;
  remove(id: string): Promise<void>;
  all(): Promise<Subscriber[]>;
}

/** Stable id for a push endpoint, so re-subscribing the same device upserts. */
export function subscriberId(endpoint: string) {
  return createHash("sha256").update(endpoint).digest("hex").slice(0, 32);
}

// Upstash Redis (Vercel Marketplace). Redis.fromEnv() reads
// UPSTASH_REDIS_REST_URL/TOKEN or the KV_REST_API_URL/TOKEN names Vercel injects.
class RedisStore implements SubscriberStore {
  private redis = Redis.fromEnv();
  private key = (id: string) => `sub:${id}`;

  async get(id: string) {
    return this.redis.get<Subscriber>(this.key(id));
  }

  async put(sub: Subscriber) {
    await this.redis
      .multi()
      .set(this.key(sub.id), sub)
      .sadd("subs", sub.id)
      .exec();
  }

  async remove(id: string) {
    await this.redis.multi().del(this.key(id)).srem("subs", id).exec();
  }

  async all() {
    const ids = await this.redis.smembers("subs");
    const batches: string[][] = [];
    for (let i = 0; i < ids.length; i += 100) batches.push(ids.slice(i, i + 100));

    const results = await Promise.all(
      batches.map((batch) =>
        this.redis.mget<(Subscriber | null)[]>(...batch.map(this.key)),
      ),
    );
    return results.flat().filter((v): v is Subscriber => v !== null);
  }
}

// Local development fallback: a JSON file in .data/ (gitignored).
class FileStore implements SubscriberStore {
  private file = path.join(process.cwd(), ".data", "subscribers.json");

  private async read(): Promise<Record<string, Subscriber>> {
    try {
      return JSON.parse(await fs.readFile(this.file, "utf8"));
    } catch {
      return {};
    }
  }

  private async write(data: Record<string, Subscriber>) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    await fs.writeFile(this.file, JSON.stringify(data, null, 2));
  }

  async get(id: string) {
    return (await this.read())[id] ?? null;
  }

  async put(sub: Subscriber) {
    const data = await this.read();
    data[sub.id] = sub;
    await this.write(data);
  }

  async remove(id: string) {
    const data = await this.read();
    delete data[id];
    await this.write(data);
  }

  async all() {
    return Object.values(await this.read());
  }
}

let store: SubscriberStore | null = null;

export function getStore(): SubscriberStore {
  if (store) return store;
  const hasRedis =
    (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) &&
    (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN);

  if (hasRedis) {
    store = new RedisStore();
  } else if (process.env.VERCEL) {
    throw new Error(
      "No database configured. Connect Upstash Redis to this Vercel project.",
    );
  } else {
    store = new FileStore();
  }
  return store;
}
