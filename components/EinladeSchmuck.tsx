"use client";
import { BILD_FARBEN, bildFarbeOder } from "@/lib/konto-bereiche";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

/**
 * Etappe 9 · Belohnungen der Einladungs-Leiter (lib/einladen-programm.ts) zum Anzeigen – ohne Server-Code (Browser-Komponente wegen der Sprache).
 *   EinladeSticker  die Sticker „Erste:r“ (1), „Botschafter:in“ (5) und das Abzeichen „10 Freund:innen“ (10)
 *   EinladeRahmen   Ring um den Avatar (ab Stufe 1, Farbe ab Stufe 3 wählbar)
 */
// Sticker-Namen: components/kleine-texte.ts (einladen.sticker)
export function EinladeSticker({ stufen }: { stufen: number[] }) {
  const t = TEXTE[useSprache()].einladen;
  const STICKER = t.sticker;
  const da = stufen.filter((s) => s in STICKER);
  if (!da.length) return null;
  return (
    <ul className="einlade-sticker" aria-label={t.label} data-test="einlade-sticker">
      {da.map((s) => (
        <li key={s} data-stufe={s}>
          {STICKER[s]}
        </li>
      ))}
    </ul>
  );
}

export function EinladeRahmen({ rahmen, children }: { rahmen: string | null; children: React.ReactNode }) {
  if (!rahmen) return <>{children}</>;
  return (
    <span className="einlade-rahmen" data-rahmen={rahmen} style={{ "--rahmen": BILD_FARBEN[bildFarbeOder(rahmen)].farbe } as React.CSSProperties}>
      {children}
    </span>
  );
}
