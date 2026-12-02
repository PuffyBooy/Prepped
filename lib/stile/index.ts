/**
 * Stile (Etappe 1b): eingebaute Aussehen der Lernseiten. Jeder Stil ist eine CSS-Datei mit denselben
 * Token-Namen (--paper, --card, --ink, --muted, --line, --accent, --lime …) für Hell und Dunkel.
 * Komponenten verwenden nur die Tokens – ein neuer Stil braucht also nur eine neue Datei + einen Eintrag hier.
 *
 * Heute gibt es genau einen Stil: „checkliste“. Er hängt als data-stil am <html> (app/layout.tsx).
 * Schul-Akzent (Etappe 2): schulAkzent() liefert die CSS-Variablen --schule/--schule-text/--schule-soft.
 */
import type { CSSProperties } from "react";

export type StilId = "checkliste";

export type Stil = {
  id: StilId;
  name: string;
  beschreibung: string;
  /** Datei in lib/stile/ mit den Tokens */
  datei: string;
};

export const STILE: Record<StilId, Stil> = {
  checkliste: {
    id: "checkliste",
    name: "Checkliste",
    beschreibung: "Ruhig und aufgeräumt wie eine gute To-do-App: Schwarz auf hellem Papier, Limette zum Abhaken.",
    datei: "checkliste.css",
  },
};

export const STANDARD_STIL: StilId = "checkliste";

/** Gültiger Stil oder der Standard */
export function stilWaehlen(id: string | null | undefined): StilId {
  return id && id in STILE ? (id as StilId) : STANDARD_STIL;
}

/** Relative Leuchtdichte nach WCAG für #rrggbb */
function leuchtdichte(hex: string): number {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  const kanal = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * kanal((n >> 16) & 255) + 0.7152 * kanal((n >> 8) & 255) + 0.0722 * kanal(n & 255);
}

/** Kontrast zweier Farben (#rrggbb) nach WCAG, 1 … 21 */
export function kontrast(a: string, b: string): number {
  const [x, y] = [leuchtdichte(a), leuchtdichte(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

function mischen(hex: string, ziel: number, anteil: number): string {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  const k = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (ziel - c) * anteil));
  return `#${k.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Schul-Akzent (Etappe 2): aus einer beliebigen Schulfarbe die Variablen für Hell bzw. Dunkel.
 * Zu helle Farben werden abgedunkelt (im Dunkelmodus: aufgehellt), bis Text darauf ≥ 4,5 : 1 hat.
 */
export function schulAkzent(farbe: string, dunkel = false): CSSProperties {
  if (!/^#[0-9a-f]{6}$/i.test(farbe)) return {};
  const hintergrund = dunkel ? "#1a1b17" : "#ffffff";
  let f = farbe;
  for (let i = 1; i <= 20 && kontrast(f, hintergrund) < 4.5; i++) f = mischen(farbe, dunkel ? 255 : 0, i * 0.05);
  const text = kontrast(f, "#ffffff") >= kontrast(f, "#111111") ? "#ffffff" : "#111111";
  return {
    "--schule": f,
    "--schule-text": text,
    "--schule-soft": `color-mix(in srgb, ${f} ${dunkel ? 16 : 13}%, transparent)`,
  } as CSSProperties;
}
