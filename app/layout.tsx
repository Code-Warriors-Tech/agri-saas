import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppShell } from "../components/AppShell";
import { PwaRegister } from "../components/PwaRegister";

export const metadata: Metadata = {
  title: "AgriSaaS | Farm Operations Platform",
  description:
    "Cloud-based farm management for Nigerian agribusiness — crops, inventory, analytics, and team operations",
  applicationName: "AgriSaaS",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AgriSaaS",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { url: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/pwa-icon/180", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#14532d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <PwaRegister />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
