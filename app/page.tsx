import { APP_NAME, BINS } from "@/lib/constants";
import BinReminder from "./components/BinReminder";
import { BIN_CLASS } from "./components/CollectionList";
import { BellIcon, TipIcon } from "./components/icons";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.shell}>
      <main className={styles.page}>
        <header className={styles.header}>
          <p className={styles.breadcrumb}>
            Auckland <span aria-hidden="true">/</span> Rubbish &amp; recycling
          </p>
          <h1 className={styles.title}>{APP_NAME}</h1>
          <p className={styles.subtitle}>Never miss rubbish day again</p>
          <div className={styles.chips}>
            {BINS.map((b) => (
              <span key={b.key} className={`${styles.chip} ${BIN_CLASS[b.key]}`}>
                {b.label}
              </span>
            ))}
          </div>
        </header>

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

        <div className={styles.intro}>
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
        </div>

        <div className={styles.tip}>
          <p className={styles.tipLabel}>
            <TipIcon /> Tip
          </p>
          <p>
            This page remembers your device. Come back any time to check your
            collection days, send a test notification or change your address.
          </p>
        </div>

        <hr className={styles.divider} />

        <BinReminder />

        <footer className={styles.footer}>
          Collection days come from Auckland Council. This app isn&apos;t
          affiliated with the council.
        </footer>
      </main>
    </div>
  );
}
