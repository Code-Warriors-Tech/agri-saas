import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppShell } from "../components/AppShell";

export const metadata: Metadata = {
  title: "AgriSaaS | Farm Operations Platform",
  description: "Cloud-based farm management for Nigerian agribusiness — crops, inventory, analytics, and team operations",
  icons: {
    icon: "/agrisaas-logo.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
