import { FARBE, FAVICON, SYMBOL, symbolSvg, wortmarkeRahmen, wortmarkeSvg } from "@/lib/logo";

/**
 * Logo-Dateien für /presse – alle aus lib/logo.ts erzeugt (app/presse/logo/[datei]/route.tsx), damit sie bei einer
 * Logo-Änderung automatisch mitwandern. PNG rendert next/og aus demselben SVG.
 */
type Logo = { svg: () => string; breite: number; hoehe: number; hintergrund?: string };

const WM_HOEHE = 256;
const WM_BREITE = Math.round(WM_HOEHE * wortmarkeRahmen().verhaeltnis);

/** Für dunklen Grund: Schatten und Schrift in Papier, Funken in Limette (wie app/globals.css im Dunkelmodus) */
function aufDunkel(svg: string) {
  return svg
    .replace(/(class="logo-(?:schatten|schrift)"[^>]*?)fill="#111111"/g, `$1fill="${FARBE.papier}"`)
    .replace(/(class="logo-funken"[^>]*?)stroke="#111111"/g, `$1stroke="${FARBE.limette}"`);
}

export const PRESSE_LOGOS: Record<string, Logo> = {
  "prepped-wortmarke": { svg: () => wortmarkeSvg({ hoehe: WM_HOEHE }), breite: WM_BREITE, hoehe: WM_HOEHE },
  "prepped-wortmarke-dunkel": { svg: () => aufDunkel(wortmarkeSvg({ hoehe: WM_HOEHE })), breite: WM_BREITE, hoehe: WM_HOEHE },
  "prepped-app-icon": { svg: () => symbolSvg(SYMBOL, { groesse: 512 }), breite: 512, hoehe: 512 },
  "prepped-favicon": { svg: () => symbolSvg(FAVICON, { groesse: 32 }), breite: 32, hoehe: 32 },
};

export type PresseDatei = { name: string; endung: "svg" | "png" };

/** „prepped-wortmarke.svg“ → { name, endung } oder null */
export function presseDatei(datei: string): PresseDatei | null {
  const m = /^([a-z-]+)\.(svg|png)$/.exec(datei);
  if (!m || !(m[1] in PRESSE_LOGOS)) return null;
  return { name: m[1], endung: m[2] as "svg" | "png" };
}

export const presseDateien = () => Object.keys(PRESSE_LOGOS).flatMap((n) => [`${n}.svg`, `${n}.png`]);
