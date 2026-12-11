"use client";
import { gemerkteSprache, spracheMerken } from "./sprach-cookie";

/**
 * Link von einer übersetzten Rechtsseite zur verbindlichen deutschen Fassung. Hat die Person schon eine andere Sprache
 * gemerkt (Cookie, lib/sprache.ts), würde proxy.ts sie sonst gleich wieder zur Übersetzung schicken – deshalb wird die
 * gemerkte Wahl beim Klick auf Deutsch umgestellt. Ohne gemerkte Wahl setzt der Link kein Cookie.
 */
export default function ZumOriginal({ href, text }: { href: string; text: string }) {
  return (
    <a
      href={href}
      hrefLang="de"
      onClick={() => {
        if (gemerkteSprache()) spracheMerken("de");
      }}
    >
      {text}
    </a>
  );
}
