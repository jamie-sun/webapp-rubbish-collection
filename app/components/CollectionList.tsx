import { BINS } from "@/lib/constants";
import type { Collection } from "@/lib/council";
import { formatCollectionDate, nzDate, nzTomorrow } from "@/lib/dates";
import styles from "../page.module.css";

/** Colour-dot class for each bin, shared with the page header chips. */
export const BIN_CLASS: Record<(typeof BINS)[number]["key"], string> = {
  isRubbish: styles.binRubbish,
  isFoodScraps: styles.binFood,
  isRecycling: styles.binRecycling,
};

export default function CollectionList({
  collections,
}: {
  collections: Collection[];
}) {
  if (collections.length === 0) {
    return (
      <p className={styles.hint}>
        Auckland Council has no upcoming collections listed for this address.
      </p>
    );
  }

  const today = nzDate();
  const tomorrow = nzTomorrow();

  return (
    <ul className={styles.collections}>
      {collections.slice(0, 4).map((c) => (
        <li key={c.date} className={styles.collection}>
          <span className={styles.collectionDate}>
            {c.date === today && <span className={styles.when}>Today</span>}
            {c.date === tomorrow && <span className={styles.when}>Tomorrow</span>}
            {formatCollectionDate(c.date)}
          </span>
          <span className={styles.bins}>
            {BINS.filter((b) => c[b.key]).map((b) => (
              <span key={b.key} className={`${styles.bin} ${BIN_CLASS[b.key]}`}>
                {b.label}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
