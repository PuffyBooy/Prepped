"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { seiteMerken } from "@/lib/app-dienst";

/**
 * Etappe 17 („Prepped als App“, Schalter „app_installieren“): Diese Lernseite bittet den Service Worker (public/sw.js),
 * sie fürs Lesen ohne Netz zu speichern. Nur auf Lernseiten, nie in der Demo oder beim „Als Nutzer ansehen“.
 */
export default function OfflineMerken() {
  const pfad = usePathname();
  useEffect(() => {
    void seiteMerken(pfad);
  }, [pfad]);
  return null;
}
