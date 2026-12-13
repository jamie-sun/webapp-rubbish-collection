import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import {
  ACCENT,
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
  BINS,
} from "@/lib/constants";
import { BIN_CLASS } from "./components/CollectionList";
import Nav from "./components/Nav";
import styles from "./page.module.css";
import "./globals.css";

const segoeUI = localFont({
  src: [
    {
      path: "./fonts/Segoe UI/Segoe UI.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Segoe UI/Segoe UI Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/Segoe UI/Segoe UI Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/Segoe UI/Segoe UI Bold Italic.ttf",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-segoe-ui",
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  appleWebApp: {
    capable: true,
    title: APP_SHORT_NAME,
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: ACCENT,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${segoeUI.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className={styles.shell}>
          <div className={styles.page}>
            <header className={styles.header}>
              <p className={styles.breadcrumb}>
                Auckland <span aria-hidden="true">/</span> Rubbish & recycling
              </p>
              <h1 className={styles.title}>{APP_NAME}</h1>
              <p className={styles.subtitle}>Never miss rubbish day again</p>
              <div className={styles.chips}>
                {BINS.map((b) => (
                  <span
                    key={b.key}
                    className={`${styles.chip} ${BIN_CLASS[b.key]}`}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            </header>

            <Nav />

            <main className={styles.content}>{children}</main>

            <footer className={styles.footer}>
              Collection days come from Auckland Council. This app isn't
              affiliated with the council.
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
