// Client for the Auckland Council "experience" site, which has no public API.
//
// The site is a Next.js app. Its /nextapi endpoints need a short-lived JWT,
// which is issued by a React Server Action called "getSessionToken". Server
// Actions are addressed by a hash that is baked into the JS bundles at build
// time, so we scrape a page, scan its chunks for that hash, then call the action.
// The hash, the token and recent collection dates are cached in memory.

import type { BinFlags } from "./constants";
import { nzDate } from "./dates";

const AC_HOST = "https://experience.aucklandcouncil.govt.nz";
const LOOKUP_PAGE = `${AC_HOST}/en/rubbish-recycling/rubbish-recycling-collections/rubbish-recycling-collection-days.html`;
const USER_AGENT = "bin-reminder-bot/1.0";
const CHUNK_BATCH = 4; // parallel JS chunk downloads while looking for the hash
const COLLECTIONS_TTL = 15 * 60 * 1000;

export type Address = { id: string; address: string };

export type Collection = BinFlags & {
  date: string; // YYYY-MM-DD, NZ local date
};

let actionHash: string | null = null;
let session: { token: string; expiresAt: number } | null = null;
let pendingToken: Promise<string> | null = null;
const collectionsCache = new Map<
  string,
  { expiresAt: number; value: Promise<Collection[]> }
>();

async function fetchText(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Fetch failed (${res.status}): ${url}`);
  return res.text();
}

async function resolveActionHash() {
  const html = await fetchText(LOOKUP_PAGE);
  const chunks = [
    ...new Set(
      [...html.matchAll(/\/_next\/static\/chunks\/[^"]+\.js/g)].map((m) => m[0]),
    ),
  ];

  for (let i = 0; i < chunks.length; i += CHUNK_BATCH) {
    const scripts = await Promise.all(
      chunks
        .slice(i, i + CHUNK_BATCH)
        .map((path) => fetchText(`${AC_HOST}${path}`).catch(() => "")),
    );
    for (const js of scripts) {
      const m = js.match(
        /createServerReference[^"]*"([0-9a-f]{32,64})"[^"]*"getSessionToken"/,
      );
      if (m) return m[1];
    }
  }
  throw new Error("Could not find the council session action in its JS bundles");
}

function jwtExpiry(token: string) {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );
    if (typeof payload.exp === "number") return payload.exp * 1000;
  } catch {}
  return Date.now() + 5 * 60 * 1000;
}

async function requestToken(hash: string): Promise<string> {
  const res = await fetch(`${AC_HOST}/`, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=UTF-8",
      "Next-Action": hash,
      "User-Agent": USER_AGENT,
    },
    body: "[]",
  });
  const text = res.ok ? await res.text() : "";
  const match = text.match(/\d+:"(eyJ[^"]+)"/);
  if (!match) throw new Error(`Council session token request failed (${res.status})`);
  return match[1];
}

/** Gets a token, re-scraping the action hash once if the cached one is stale. */
async function fetchToken(): Promise<string> {
  let token: string;
  try {
    actionHash ??= await resolveActionHash();
    token = await requestToken(actionHash);
  } catch {
    // The council probably redeployed, which changes the hash
    actionHash = await resolveActionHash();
    token = await requestToken(actionHash);
  }
  session = { token, expiresAt: jwtExpiry(token) - 30_000 };
  return token;
}

async function getToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && session && session.expiresAt > Date.now()) {
    return session.token;
  }
  // Share one in-flight request between concurrent callers
  pendingToken ??= fetchToken().finally(() => {
    pendingToken = null;
  });
  return pendingToken;
}

async function councilApi<T>(path: string): Promise<T> {
  const call = async (token: string) =>
    fetch(`${AC_HOST}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      cache: "no-store",
    });

  let res = await call(await getToken());
  if (res.status === 401 || res.status === 403) {
    res = await call(await getToken(true));
  }
  if (!res.ok) throw new Error(`Council API error ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

export function isValidAddressId(id: unknown): id is string {
  return typeof id === "string" && /^\d{1,20}$/.test(id);
}

export async function searchAddresses(query: string): Promise<Address[]> {
  const data = await councilApi<{ items?: { id: unknown; address: unknown }[] }>(
    `/nextapi/property?query=${encodeURIComponent(query)}&pageSize=10`,
  );
  return (data.items ?? [])
    .map((item) => ({ id: String(item.id), address: String(item.address) }))
    .filter((a) => isValidAddressId(a.id) && a.address);
}

async function fetchCollectionDates(addressId: string): Promise<Collection[]> {
  const data = await councilApi<{
    collectionDates?: ({ collectionDate: string } & BinFlags)[];
  }>(`/nextapi/property/${addressId}/rubbish-collection`);

  return (data.collectionDates ?? [])
    .map((c) => ({
      date: c.collectionDate.split("T")[0],
      isRubbish: Boolean(c.isRubbish),
      isRecycling: Boolean(c.isRecycling),
      isFoodScraps: Boolean(c.isFoodScraps),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** All collection dates the council lists for an address, cached for 15 minutes. */
export function getCollectionDates(addressId: string): Promise<Collection[]> {
  if (!isValidAddressId(addressId)) {
    return Promise.reject(new Error("Invalid address id"));
  }

  const now = Date.now();
  const cached = collectionsCache.get(addressId);
  if (cached && cached.expiresAt > now) return cached.value;

  // Keep a long-running server from accumulating expired entries
  if (collectionsCache.size > 1000) {
    for (const [id, entry] of collectionsCache) {
      if (entry.expiresAt <= now) collectionsCache.delete(id);
    }
  }

  const value = fetchCollectionDates(addressId);
  collectionsCache.set(addressId, { expiresAt: now + COLLECTIONS_TTL, value });
  // Don't cache failures
  value.catch(() => {
    if (collectionsCache.get(addressId)?.value === value) {
      collectionsCache.delete(addressId);
    }
  });
  return value;
}

/** Collection dates from today (NZ time) onwards. */
export async function getUpcomingCollections(addressId: string) {
  const today = nzDate();
  return (await getCollectionDates(addressId)).filter((c) => c.date >= today);
}
