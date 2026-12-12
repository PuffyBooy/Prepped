"use client";
import "./unterwegs.css";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { NAV_TEXTE } from "./texte";

/** so lange höchstens zeigen (falls die Navigation abbricht und sich die Adresse nie ändert) */
const HOECHSTENS_MS = 10_000;

/** Interner Link, der eine andere Seite öffnet (kein neuer Tab, kein Download, nicht nur #Anker oder ?Filter) */
function seitenwechsel(e: MouseEvent): boolean {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const a = (e.target as Element | null)?.closest?.("a[href]");
  if (!(a instanceof HTMLAnchorElement)) return false;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download") || a.dataset.keinFortschritt !== undefined) return false;
  const ziel = new URL(a.href, location.href);
  return ziel.origin === location.origin && ziel.pathname !== location.pathname && !ziel.pathname.startsWith("/api/");
}

/**
 * Rückmeldung, solange nach einem Klick die nächste Seite lädt. Seiten werden am Server erzeugt; ohne Rückmeldung
 * passiert nach dem Tippen am Handy oft eine Sekunde lang nichts – und man tippt nochmal.
 * - Balken oben: sofort sichtbar, läuft in der ersten Sekunde schnell an (unterwegs.css).
 * - <html data-unterwegs>: die alte Seite wird leicht blass (nach 120 ms, schnelle Wechsel flackern nicht) und der
 *   angetippte Link bekommt data-unterwegs-ziel – man sieht sofort, dass der Klick angekommen ist.
 */
export default function Unterwegs() {
  const pfad = usePathname();
  const sprache = useSprache();
  const [laedt, setLaedt] = useState<string | null>(null);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const klick = (e: MouseEvent) => {
      if (!seitenwechsel(e)) return;
      (e.target as Element).closest("a[href]")?.setAttribute("data-unterwegs-ziel", "");
      setLaedt(location.pathname);
      if (uhr.current) clearTimeout(uhr.current);
      uhr.current = setTimeout(() => setLaedt(null), HOECHSTENS_MS);
    };
    const zurueck = () => setLaedt(null);
    // nach den Klick-Handlern der Seite (die eine Navigation noch verhindern könnten)
    document.addEventListener("click", klick);
    window.addEventListener("popstate", zurueck);
    window.addEventListener("pageshow", zurueck);
    return () => {
      document.removeEventListener("click", klick);
      window.removeEventListener("popstate", zurueck);
      window.removeEventListener("pageshow", zurueck);
      if (uhr.current) clearTimeout(uhr.current);
    };
  }, []);

  // neue Seite ist da: zurücksetzen (beim Rendern, wie von React für abgeleiteten Zustand empfohlen)
  if (laedt !== null && laedt !== pfad) setLaedt(null);
  const aktiv = laedt !== null && laedt === pfad;

  // <html data-unterwegs> für das CSS (alte Seite blass, angetippter Link markiert)
  useEffect(() => {
    if (!aktiv) return;
    document.documentElement.setAttribute("data-unterwegs", "");
    return () => {
      document.documentElement.removeAttribute("data-unterwegs");
      document.querySelectorAll("[data-unterwegs-ziel]").forEach((el) => el.removeAttribute("data-unterwegs-ziel"));
    };
  }, [aktiv]);

  if (!aktiv) return null;
  return <div className="unterwegs" role="progressbar" aria-label={NAV_TEXTE[sprache].laedt} />;
}
