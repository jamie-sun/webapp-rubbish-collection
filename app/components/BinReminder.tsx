"use client";

import { useEffect, useState } from "react";
import {
  getSubscription,
  sendTestNotification,
  subscribe,
  unsubscribe,
  type Result,
  type SubscriptionInfo,
} from "../actions";
import type { Address, Collection } from "@/lib/council";
import AddressSearch from "./AddressSearch";
import CollectionList from "./CollectionList";
import { TipIcon } from "./icons";
import styles from "../page.module.css";

type Support = "checking" | "supported" | "ios-install" | "unsupported";
type Notice = { kind: "error" | "success"; text: string } | null;

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function detectSupport(): Support {
  if (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  ) {
    return "supported";
  }
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  return isIOS && !standalone ? "ios-install" : "unsupported";
}

async function restoreDevice(): Promise<{
  support: Support;
  sub: PushSubscription | null;
  info: SubscriptionInfo | null;
}> {
  const support = detectSupport();
  if (support !== "supported") return { support, sub: null, info: null };
  try {
    const reg = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    const sub = await reg.pushManager.getSubscription();
    const info = sub ? await getSubscription(sub.endpoint) : null;
    return { support, sub, info };
  } catch (err) {
    console.error("Service worker setup failed", err);
    return { support, sub: null, info: null };
  }
}

function useCollections(addressId: string | undefined) {
  const [state, setState] = useState<{
    id?: string;
    collections?: Collection[];
    error?: string;
  }>({});

  useEffect(() => {
    if (!addressId) return;
    let cancelled = false;
    fetch(`/api/collections/${addressId}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        setState(
          res.ok
            ? { id: addressId, collections: data.collections }
            : { id: addressId, error: data.error ?? "Something went wrong." },
        );
      })
      .catch(() => {
        if (!cancelled) {
          setState({ id: addressId, error: "Couldn't reach the server." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [addressId]);

  const current = state.id === addressId;
  return {
    loading: Boolean(addressId) && !current,
    collections: current ? state.collections : undefined,
    error: current ? state.error : undefined,
  };
}

export default function BinReminder() {
  const [support, setSupport] = useState<Support>("checking");
  const [pushSub, setPushSub] = useState<PushSubscription | null>(null);
  const [info, setInfo] = useState<SubscriptionInfo | null>(null);
  const [changing, setChanging] = useState(false);
  const [selected, setSelected] = useState<Address | null>(null);
  const [busy, setBusy] = useState<null | "subscribe" | "test" | "off">(null);
  const [notice, setNotice] = useState<Notice>(null);

  // Register the service worker and restore any existing sign-up on this device
  useEffect(() => {
    let cancelled = false;
    restoreDevice().then((device) => {
      if (cancelled) return;
      setSupport(device.support);
      setPushSub(device.sub);
      setInfo(device.info);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const signedUp = Boolean(pushSub && info);
  const showingSaved = signedUp && !changing;
  const addressId = showingSaved ? info?.addressId : selected?.id;
  const { loading, collections, error } = useCollections(addressId);

  function setChangingAddress(value: boolean) {
    setChanging(value);
    setSelected(null);
    setNotice(null);
  }

  /** Forget this device's sign-up locally, e.g. after the server reports it gone. */
  async function forgetDevice() {
    await pushSub?.unsubscribe().catch(() => {});
    setPushSub(null);
    setInfo(null);
  }

  async function turnOn() {
    if (!selected) return;
    setBusy("subscribe");
    setNotice(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setNotice({
          kind: "error",
          text: "Notifications are blocked for this site. Allow them in your browser settings, then try again.",
        });
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        }));

      const result = await subscribe(
        sub.toJSON(),
        selected.id,
        selected.address,
      );
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setPushSub(sub);
      setInfo({ addressId: selected.id, address: selected.address });
      setChanging(false);
      setSelected(null);
      setNotice({
        kind: "success",
        text: "You're all set. We'll remind you the evening before each collection.",
      });
    } catch (err) {
      console.error(err);
      setNotice({
        kind: "error",
        text: "Couldn't turn on notifications in this browser. Try again, or try a different browser.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function sendTest() {
    if (!pushSub) return;
    setBusy("test");
    setNotice(null);
    const result: Result = await sendTestNotification(pushSub.endpoint).catch(
      () => ({ ok: false, error: "Couldn't reach the server." }),
    );
    setBusy(null);
    if (result.ok) {
      setNotice({
        kind: "success",
        text: "Test notification sent. It should arrive in a few seconds.",
      });
      return;
    }
    if (result.gone) await forgetDevice();
    setNotice({ kind: "error", text: result.error });
  }

  async function turnOff() {
    if (!pushSub) return;
    setBusy("off");
    setNotice(null);
    const result: Result = await unsubscribe(pushSub.endpoint).catch(() => ({
      ok: false,
      error: "Couldn't reach the server.",
    }));
    if (result.ok) {
      await forgetDevice();
      setNotice({
        kind: "success",
        text: "Reminders turned off for this device.",
      });
    } else {
      setNotice({
        kind: "error",
        text: "Couldn't turn off reminders. Try again.",
      });
    }
    setBusy(null);
  }

  if (support === "checking") {
    return (
      <section className={styles.step} aria-busy="true">
        <p className={styles.hint}>
          <span className={styles.spinner} /> Loading…
        </p>
      </section>
    );
  }

  const noticeEl = notice && (
    <p
      role={notice.kind === "error" ? "alert" : "status"}
      className={
        notice.kind === "error" ? styles.noticeError : styles.noticeSuccess
      }
    >
      {notice.text}
    </p>
  );

  const collectionsEl = (
    <>
      {loading && (
        <p className={styles.hint}>
          <span className={styles.spinner} /> Loading collection days...
        </p>
      )}
      {error && <p className={styles.errorText}>{error}</p>}
      {collections && <CollectionList collections={collections} />}
    </>
  );

  if (showingSaved && info) {
    return (
      <section className={styles.step}>
        <div className={styles.stepHeader}>
          <h2 className={styles.stepTitle}>Your reminders</h2>
          <span className={styles.badgeOn}>
            <span className={styles.badgeDot} /> Active
          </span>
        </div>
        <p className={styles.address}>{info.address}</p>
        <p className={styles.text}>
          You'll get a notification on this device the evening before each
          collection.
        </p>
        {collectionsEl}
        <div className={styles.actions}>
          <button className={styles.pill} onClick={sendTest} disabled={!!busy}>
            {busy === "test" ? (
              <span className={styles.spinner} />
            ) : (
              "Send a test"
            )}
          </button>
          <button
            className={styles.pill}
            onClick={() => setChangingAddress(true)}
            disabled={!!busy}
          >
            Change address
          </button>
          <button
            className={styles.pillDanger}
            onClick={turnOff}
            disabled={!!busy}
          >
            {busy === "off" ? <span className={styles.spinner} /> : "Turn off"}
          </button>
        </div>
        {noticeEl}
      </section>
    );
  }

  return (
    <>
      <section className={styles.step}>
        <div className={styles.stepHeader}>
          <h2 className={styles.stepTitle}>
            {changing ? "Change your address" : "1. Find your address"}
          </h2>
          {changing && (
            <button
              className={styles.linkButton}
              onClick={() => setChangingAddress(false)}
            >
              Cancel
            </button>
          )}
        </div>
        <p className={styles.text}>
          Search for your street address. Results come straight from Auckland
          Council.
        </p>
        <AddressSearch onSelect={setSelected} autoFocus={changing} />
        {!selected && noticeEl}
      </section>

      {selected && (
        <>
          <hr className={styles.divider} />
          <section className={styles.step}>
            <h2 className={styles.stepTitle}>2. Check your collection days</h2>
            <p className={styles.address}>{selected.address}</p>
            {collectionsEl}
          </section>

          <hr className={styles.divider} />
          <section className={styles.step}>
            <h2 className={styles.stepTitle}>3. Turn on reminders</h2>

            {support === "supported" && (
              <>
                <p className={styles.text}>
                  Your browser will ask for permission to show notifications.
                  You'll get one the evening before each collection.
                </p>
                <button
                  className={styles.button}
                  onClick={turnOn}
                  disabled={!!busy || !collections?.length}
                >
                  {busy === "subscribe" ? (
                    <span className={styles.spinner} />
                  ) : changing ? (
                    "Switch reminders to this address"
                  ) : (
                    "Remind me the night before"
                  )}
                </button>
              </>
            )}

            {support === "ios-install" && (
              <div className={styles.tip}>
                <p className={styles.tipLabel}>
                  <TipIcon /> Using an iPhone?
                </p>
                <p>
                  Tap <strong>Share</strong>, choose{" "}
                  <strong>Add to Home Screen</strong>, then open Bin Day from
                  your Home Screen and come back to this step. iOS only lets
                  Home Screen apps send notifications.
                </p>
              </div>
            )}

            {support === "unsupported" && (
              <p className={styles.text}>
                This browser can't receive push notifications. Try Chrome, Edge,
                Firefox or Safari.
              </p>
            )}

            {noticeEl}
          </section>
        </>
      )}
    </>
  );
}
