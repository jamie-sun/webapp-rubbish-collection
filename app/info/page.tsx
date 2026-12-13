import type { Metadata } from "next";
import Link from "next/link";
import { BellIcon, TipIcon } from "../components/icons";
import styles from "../page.module.css";

export const metadata: Metadata = { title: "Info" };

export default function InfoPage() {
  return (
    <>
      <div className={styles.infoCard}>
        <span className={styles.infoIcon}>
          <BellIcon />
        </span>
        <div>
          <p className={styles.infoTitle}>Reminders straight to your phone</p>
          <p className={styles.infoText}>
            No account or app store download. Just pick your address and allow
            notifications.
          </p>
        </div>
      </div>

      <section className={styles.step}>
        <h2 className={styles.stepTitle}>What it does</h2>
        <p className={styles.text}>
          Bin Day Reminder sends a notification the evening before your{" "}
          <strong>Auckland Council</strong> collection:
        </p>
        <ul className={styles.features}>
          <li>Collection days for rubbish, recycling and food scraps</li>
          <li>A notification the evening before each collection</li>
          <li>Works on Android, iPhone and desktop browsers</li>
          <li>Change your address or turn reminders off any time</li>
        </ul>
      </section>

      <hr className={styles.divider} />

      <section className={styles.step}>
        <h2 className={styles.stepTitle}>How it works</h2>
        <ol className={styles.howList}>
          <li>
            <strong>Find your address.</strong> Search for your street address
            on the Set up page.
          </li>
          <li>
            <strong>Turn on reminders.</strong> Your browser asks for permission
            to show notifications.
          </li>
          <li>
            <strong>Get a notification.</strong> The evening before each
            collection, you&apos;ll get a notification saying which bins are
            going out.
          </li>
        </ol>
      </section>

      <div className={styles.tip}>
        <p className={styles.tipLabel}>
          <TipIcon /> Using an iPhone?
        </p>
        <p>
          In Safari, tap <strong>Share</strong>, then{" "}
          <strong>Add to Home Screen</strong>. Open Rubbish Reminder from your
          Home Screen and set up reminders there. iOS only lets Home Screen apps
          send notifications.
        </p>
      </div>

      <div className={styles.tip}>
        <p className={styles.tipLabel}>
          <TipIcon /> Tip
        </p>
        <p>
          This app remembers your device. Come back to the Set up page any time
          to check your collection days, send a test notification or change your
          address.
        </p>
      </div>

      <Link href="/" className={styles.button}>
        Set up reminders
      </Link>
    </>
  );
}
