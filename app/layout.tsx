import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import {
  ACCENT,
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
} from "@/lib/constants";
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
  title: APP_NAME,
  description: APP_DESCRIPTION,
  appleWebApp: { capable: true, title: APP_SHORT_NAME, statusBarStyle: "default" },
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
    <html
      lang="en"
      className={`${segoeUI.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
