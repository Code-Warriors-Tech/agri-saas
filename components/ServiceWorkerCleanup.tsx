"use client";

import { useEffect } from "react";

const LEGACY_CACHE_PREFIXES = ["workbox-", "next-static", "next-image", "google-fonts"];

/** Removes service workers and caches created by the retired PWA integration. */
export function ServiceWorkerCleanup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
      await Promise.all(registrations.map((registration) => registration.unregister()));
      if (!("caches" in window)) return;
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => LEGACY_CACHE_PREFIXES.some((prefix) => name.startsWith(prefix)))
          .map((name) => caches.delete(name)),
      );
    });
  }, []);

  return null;
}
