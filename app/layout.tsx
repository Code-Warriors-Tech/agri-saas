import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppShell } from "../components/AppShell";
import { ServiceWorkerCleanup } from "../components/ServiceWorkerCleanup";

export const metadata: Metadata = {
  title: "AgriSaaS | Farm Operations Platform",
  description:
    "Cloud-based farm management for Nigerian agribusiness — crops, inventory, analytics, and team operations",
  formatDetection: {
    telephone: false,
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
        <ServiceWorkerCleanup />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
