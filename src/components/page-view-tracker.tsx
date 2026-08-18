"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Traceur first-party : envoie la page vue à chaque changement de route.
// Aucun cookie, aucune donnée personnelle stockée côté client.
export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // On ne trace pas les zones privées
    if (/^\/(admin|espace|login|api)(\/|$)/.test(pathname)) return;
    try {
      const payload = JSON.stringify({
        path: pathname,
        referrer: document.referrer || undefined,
      });
      navigator.sendBeacon("/api/pv", payload);
    } catch {}
  }, [pathname]);

  return null;
}
