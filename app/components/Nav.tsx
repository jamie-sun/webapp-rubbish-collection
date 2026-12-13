"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { InfoIcon, SetupIcon } from "./icons";
import styles from "../page.module.css";

const LINKS = [
  { href: "/", label: "Set up", Icon: SetupIcon },
  { href: "/info", label: "Info", Icon: InfoIcon },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Sections">
      {LINKS.map(({ href, label, Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
