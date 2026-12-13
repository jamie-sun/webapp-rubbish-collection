"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MIN_ADDRESS_QUERY } from "@/lib/constants";
import type { Address } from "@/lib/council";
import styles from "../page.module.css";

type Props = {
  onSelect: (address: Address) => void;
  autoFocus?: boolean;
};

export default function AddressSearch({ onSelect, autoFocus }: Props) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Address[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [searchStatus, setSearchStatus] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const skipNextSearch = useRef(false);

  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }
    const q = query.trim();
    if (q.length < MIN_ADDRESS_QUERY) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchStatus("loading");
      try {
        const res = await fetch(`/api/addresses?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        const data: { items: Address[] } = await res.json();
        setFound(data.items);
        setActive(-1);
        setOpen(true);
        setSearchStatus("idle");
      } catch {
        if (!controller.signal.aborted) setSearchStatus("error");
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Below the minimum length there's no search: hide stale results and status
  const searching = query.trim().length >= MIN_ADDRESS_QUERY;
  const results = searching ? found : [];
  const status = searching ? searchStatus : "idle";
  const showEmpty =
    open && status === "idle" && searching && results.length === 0;

  function choose(address: Address) {
    skipNextSearch.current = true;
    setQuery(address.address);
    setOpen(false);
    setFound([]);
    onSelect(address);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className={styles.search}>
      <label className={styles.label} htmlFor={`${listId}-input`}>
        Your address
      </label>
      <div className={styles.searchField}>
        <input
          id={`${listId}-input`}
          className={styles.input}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-activedescendant={
            active >= 0 ? `${listId}-${active}` : undefined
          }
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="Start typing, e.g. 1 Queen Street"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => results.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
        />
        {status === "loading" && (
          <span className={`${styles.spinner} ${styles.searchSpinner}`} />
        )}
      </div>

      {open && results.length > 0 && (
        <ul id={listId} role="listbox" className={styles.results}>
          {results.map((r, i) => (
            <li
              key={r.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={`${styles.result} ${i === active ? styles.resultActive : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(r)}
              onMouseEnter={() => setActive(i)}
            >
              {r.address}
            </li>
          ))}
        </ul>
      )}

      {showEmpty && (
        <p className={styles.hint}>No Auckland addresses match that search.</p>
      )}
      {status === "error" && (
        <p className={styles.errorText}>
          Address search isn't working right now. Try again in a moment.
        </p>
      )}
    </div>
  );
}
