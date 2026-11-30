/**
 * Fachfarben (Etappe 1b): NUR für den kleinen Punkt vor dem Fachnamen (Variable --fach).
 * Knöpfe, Häkchen und Kästen bleiben in allen Fächern gleich (schwarz, weiß, Limette).
 *
 * Jede Farbe hat ≥ 4,5 : 1 Kontrast zur Karte (hell: #ffffff, dunkel: #1c1c1a) – geprüft in tests/e2e/p73.js.
 * Werte aus den Entwürfen (etappe-1b-entwuerfe/html/stile.css); Fächer ohne Eintrag bekommen
 * anhand ihres Namens immer dieselbe Farbe aus der Liste.
 */
import type { CSSProperties } from "react";

export type FachFarbe = { hell: string; dunkel: string };

export const FACH_FARBEN: Record<string, FachFarbe> = {
  mathematik: { hell: "#2b55c9", dunkel: "#86a6ff" },
  latein: { hell: "#b23c22", dunkel: "#ff9b7d" },
  englisch: { hell: "#0d7a80", dunkel: "#4fd3d9" },
  deutsch: { hell: "#b3195a", dunkel: "#ff86b5" },
  biologie: { hell: "#2a7a3a", dunkel: "#7fd88f" },
  geschichte: { hell: "#8a5a00", dunkel: "#f0bf55" },
  chemie: { hell: "#7139c2", dunkel: "#c3a1ff" },
  physik: { hell: "#1f5f8f", dunkel: "#7cc2f2" },
  spanisch: { hell: "#b0451b", dunkel: "#ffa66e" },
  franzoesisch: { hell: "#2f4fa0", dunkel: "#9db3ff" },
  geographie: { hell: "#4d6b12", dunkel: "#b5db6a" },
  informatik: { hell: "#5b4a9e", dunkel: "#b8a9ff" },
};

const REIHE = Object.values(FACH_FARBEN);

/** Farbe eines Fachs (bekannt oder stabil aus dem Namen gewählt) */
export function fachFarbe(slug: string): FachFarbe {
  const bekannt = FACH_FARBEN[slug];
  if (bekannt) return bekannt;
  let h = 0;
  for (const z of slug) h = (h * 31 + z.charCodeAt(0)) >>> 0;
  return REIHE[h % REIHE.length];
}

/** CSS-Variablen für ein Element: --fach-hell/--fach-dunkel; die Umschaltung macht app/globals.css (.fach-farbe) */
export function fachStil(slug: string): CSSProperties {
  const f = fachFarbe(slug);
  return { "--fach-hell": f.hell, "--fach-dunkel": f.dunkel } as CSSProperties;
}
