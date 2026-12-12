"use client";
import type { Sprache } from "@/lib/sprache";
import { spracheMerken } from "./sprach-cookie";

/**
 * Sprach-Umschalter in der Fußzeile der öffentlichen Seiten: Links zur selben Seite in jeder Sprache (gibt es sie dort
 * nicht, zur Startseite der Sprache). Ein Klick merkt die Wahl (Cookie, lib/sprache.ts).
 */
export default function SprachWahl({ jetzt, wahl, label }: { jetzt: Sprache; wahl: { code: Sprache; name: string; href: string }[]; label: string }) {
  return (
    <nav className="o-sprach-wahl" aria-label={label}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      {wahl.map((w) => (
        <a key={w.code} href={w.href} hrefLang={w.code} lang={w.code} aria-current={w.code === jetzt ? "true" : undefined} onClick={() => spracheMerken(w.code)}>
          {w.name}
        </a>
      ))}
    </nav>
  );
}
