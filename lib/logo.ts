/**
 * Das Prepped-Logo (Etappe 6, Richtung 8 „Sticker“): ein leicht gedrehtes Limetten-Kästchen mit Haken und hartem Schatten,
 * kleine Funkenstriche, daneben die Wortmarke „prepped“ (Inter Tight Black) mit Limetten-Versatz.
 *
 * EINZIGE Quelle der Form. components/Logo.tsx, app/opengraph-image.tsx, app/icon.svg und die PNG-Symbole in public/
 * (scripts/logo-bilder.ts) bauen alles hieraus. Ändert sich das Logo: Werte hier tauschen, dann
 * `npx tsx scripts/logo-bilder.ts` – fertig.
 *
 * Die Teile tragen Klassen (logo-schatten, logo-funken, logo-schrift), damit die App sie per CSS umfärben kann
 * (dunkel: Schatten und Schrift Papier, Funken Limette – app/globals.css). Die Farben in den Attributen gelten für Hell
 * und überall dort, wo kein CSS greift (Vorschaubild, Symbole). Die Schrift ist als Umriss hinterlegt
 * (Inter Tight 900, 46 px, Laufweite −2), damit das Logo überall gleich aussieht.
 */

export const FARBE = { tinte: "#111111", papier: "#f2f2ec", limette: "#c6f432" } as const;

/** Das Kästchen im Raster 100 × 100 */
export const ZEICHEN = {
  drehung: "rotate(-9 50 52)",
  schatten: { x: 30, y: 32, b: 50, h: 50, rx: 12 },
  kasten: { x: 24, y: 26, b: 50, h: 50, rx: 12 },
  haken: "M36 52 L45.5 61 L63 41",
  funken: "M77 19 L81 12 M83 26 L91 23 M70 14 L70.5 7",
  funkenStrich: 4,
} as const;

/** Strichstärken des Kästchens (Rand, Haken) – kleiner gezeigt braucht es kräftigere Linien */
type Linien = { rand: number; haken: number };

/** Wortmarke: Kästchen (68 px im Raster 257.53 × 64) + Schrift */
export const WORTMARKE = {
  /** mit Funken und Versatz */
  viewBox: { x: 12.5, y: 0, b: 241, h: 61 },
  /** schlicht (kleine Größen, z. B. Kopfzeile): ohne Funken und Versatz, enger zugeschnitten */
  viewBoxSchlicht: { x: 12.5, y: 10.5, b: 238, h: 47.5 },
  zeichen: { x: 0, y: -3, groesse: 68, linien: { rand: 5, haken: 9 } as Linien },
  /** „prepped“ als Umriss */
  schrift: "M79.75 57.39V22.89H88.69V27.29H88.92Q89.41 26.01 90.35 24.93Q91.3 23.85 92.7 23.21Q94.1 22.57 95.97 22.57Q98.46 22.57 100.7 23.9Q102.93 25.22 104.35 28.07Q105.76 30.91 105.76 35.47Q105.76 39.8 104.41 42.65Q103.07 45.51 100.82 46.91Q98.57 48.31 95.88 48.31Q94.13 48.31 92.75 47.73Q91.36 47.15 90.4 46.15Q89.43 45.15 88.92 43.87H88.78V57.39ZM92.55 41.4Q93.81 41.4 94.68 40.69Q95.54 39.98 96 38.65Q96.46 37.31 96.46 35.47Q96.46 33.6 96 32.27Q95.54 30.93 94.68 30.21Q93.81 29.49 92.55 29.49Q91.32 29.49 90.42 30.21Q89.52 30.93 89.04 32.27Q88.56 33.6 88.56 35.47Q88.56 37.29 89.04 38.61Q89.52 39.94 90.42 40.67Q91.32 41.4 92.55 41.4ZM106.37 48V22.89H115.13V27.7H115.4Q116.07 25.02 117.56 23.8Q119.06 22.57 121.06 22.57Q121.64 22.57 122.22 22.66Q122.81 22.75 123.35 22.93V30.62Q122.67 30.37 121.7 30.27Q120.72 30.17 120.02 30.17Q118.7 30.17 117.64 30.76Q116.59 31.36 115.99 32.42Q115.4 33.49 115.4 34.93V48ZM133.84 48.45Q129.82 48.45 126.91 46.91Q124 45.37 122.45 42.47Q120.9 39.58 120.9 35.51Q120.9 31.63 122.46 28.72Q124.02 25.81 126.87 24.19Q129.73 22.57 133.61 22.57Q136.46 22.57 138.77 23.46Q141.07 24.35 142.71 26.02Q144.35 27.7 145.22 30.08Q146.1 32.46 146.1 35.47V37.53H123.68V32.59H141.88L137.65 33.62Q137.65 32.1 137.21 31.05Q136.76 30.01 135.88 29.46Q135 28.91 133.7 28.91Q132.4 28.91 131.52 29.46Q130.65 30.01 130.2 31.05Q129.75 32.1 129.75 33.62V37.22Q129.75 38.7 130.28 39.8Q130.8 40.9 131.77 41.51Q132.74 42.12 134.02 42.12Q134.94 42.12 135.69 41.86Q136.44 41.6 136.98 41.1Q137.52 40.61 137.79 39.91H146.01Q145.58 42.52 144.02 44.44Q142.46 46.36 139.89 47.4Q137.32 48.45 133.84 48.45ZM146.62 57.39V22.89H155.55V27.29H155.78Q156.27 26.01 157.22 24.93Q158.16 23.85 159.56 23.21Q160.97 22.57 162.83 22.57Q165.33 22.57 167.56 23.9Q169.79 25.22 171.21 28.07Q172.62 30.91 172.62 35.47Q172.62 39.8 171.28 42.65Q169.93 45.51 167.68 46.91Q165.44 48.31 162.74 48.31Q160.99 48.31 159.61 47.73Q158.23 47.15 157.26 46.15Q156.3 45.15 155.78 43.87H155.64V57.39ZM159.42 41.4Q160.68 41.4 161.54 40.69Q162.41 39.98 162.87 38.65Q163.33 37.31 163.33 35.47Q163.33 33.6 162.87 32.27Q162.41 30.93 161.54 30.21Q160.68 29.49 159.42 29.49Q158.18 29.49 157.28 30.21Q156.39 30.93 155.9 32.27Q155.42 33.6 155.42 35.47Q155.42 37.29 155.9 38.61Q156.39 39.94 157.28 40.67Q158.18 41.4 159.42 41.4ZM173.23 57.39V22.89H182.17V27.29H182.39Q182.89 26.01 183.83 24.93Q184.78 23.85 186.18 23.21Q187.58 22.57 189.45 22.57Q191.94 22.57 194.18 23.9Q196.41 25.22 197.83 28.07Q199.24 30.91 199.24 35.47Q199.24 39.8 197.89 42.65Q196.54 45.51 194.3 46.91Q192.05 48.31 189.36 48.31Q187.61 48.31 186.22 47.73Q184.84 47.15 183.88 46.15Q182.91 45.15 182.39 43.87H182.26V57.39ZM186.03 41.4Q187.29 41.4 188.16 40.69Q189.02 39.98 189.48 38.65Q189.94 37.31 189.94 35.47Q189.94 33.6 189.48 32.27Q189.02 30.93 188.16 30.21Q187.29 29.49 186.03 29.49Q184.8 29.49 183.9 30.21Q183 30.93 182.52 32.27Q182.04 33.6 182.04 35.47Q182.04 37.29 182.52 38.61Q183 39.94 183.9 40.67Q184.8 41.4 186.03 41.4ZM211.88 48.45Q207.86 48.45 204.96 46.91Q202.05 45.37 200.5 42.47Q198.95 39.58 198.95 35.51Q198.95 31.63 200.51 28.72Q202.07 25.81 204.92 24.19Q207.77 22.57 211.66 22.57Q214.51 22.57 216.81 23.46Q219.12 24.35 220.76 26.02Q222.4 27.7 223.27 30.08Q224.15 32.46 224.15 35.47V37.53H201.73V32.59H219.93L215.7 33.62Q215.7 32.1 215.25 31.05Q214.8 30.01 213.93 29.46Q213.05 28.91 211.75 28.91Q210.45 28.91 209.57 29.46Q208.7 30.01 208.25 31.05Q207.8 32.1 207.8 33.62V37.22Q207.8 38.7 208.32 39.8Q208.85 40.9 209.82 41.51Q210.78 42.12 212.06 42.12Q212.99 42.12 213.74 41.86Q214.49 41.6 215.03 41.1Q215.57 40.61 215.84 39.91H224.06Q223.63 42.52 222.07 44.44Q220.51 46.36 217.94 47.4Q215.37 48.45 211.88 48.45ZM233.65 48.31Q230.98 48.31 228.72 46.91Q226.46 45.51 225.11 42.65Q223.77 39.8 223.77 35.47Q223.77 30.91 225.18 28.07Q226.6 25.22 228.84 23.9Q231.09 22.57 233.56 22.57Q235.42 22.57 236.83 23.21Q238.23 23.85 239.19 24.93Q240.14 26.01 240.61 27.29H240.75V14.53H249.78V48H240.84V43.87H240.61Q240.09 45.15 239.13 46.15Q238.16 47.15 236.79 47.73Q235.42 48.31 233.65 48.31ZM236.97 41.4Q238.21 41.4 239.11 40.67Q240 39.94 240.49 38.61Q240.97 37.29 240.97 35.47Q240.97 33.6 240.49 32.27Q240 30.93 239.11 30.21Q238.21 29.49 236.97 29.49Q235.74 29.49 234.86 30.21Q233.99 30.93 233.52 32.27Q233.06 33.6 233.06 35.47Q233.06 37.31 233.52 38.65Q233.99 39.98 234.86 40.69Q235.74 41.4 236.97 41.4Z",
  versatz: { dx: 3, dy: 3, strich: 1 },
} as const;

/** Nur das Kästchen auf einer Fläche 100 × 100 – App-Symbol und Favicon */
export type SymbolForm = { rundung: number; verschieben: string; linien: Linien; funken: boolean };
/** App-Symbol (ab 180 px) */
export const SYMBOL: SymbolForm = { rundung: 22.5, verschieben: "translate(-1 1)", linien: { rand: 4.5, haken: 8.5 }, funken: true };
/** Favicon (16–32 px): größer, kräftiger, ohne Funken */
export const FAVICON: SymbolForm = { rundung: 20, verschieben: "translate(50 50) scale(1.3) translate(-52 -54)", linien: { rand: 6, haken: 11 }, funken: false };

const z = ZEICHEN;

/** Kästchen (Raster 100) als SVG-Teile */
export function zeichenTeile({ linien, funken }: { linien: Linien; funken: boolean }) {
  return (
    `<g transform="${z.drehung}">` +
    `<rect class="logo-schatten" x="${z.schatten.x}" y="${z.schatten.y}" width="${z.schatten.b}" height="${z.schatten.h}" rx="${z.schatten.rx}" fill="${FARBE.tinte}"/>` +
    `<rect x="${z.kasten.x}" y="${z.kasten.y}" width="${z.kasten.b}" height="${z.kasten.h}" rx="${z.kasten.rx}" fill="${FARBE.limette}" stroke="${FARBE.tinte}" stroke-width="${linien.rand}"/>` +
    `<path d="${z.haken}" fill="none" stroke="${FARBE.tinte}" stroke-width="${linien.haken}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `</g>` +
    (funken ? `<path class="logo-funken" d="${z.funken}" fill="none" stroke="${FARBE.tinte}" stroke-width="${z.funkenStrich}" stroke-linecap="round"/>` : "")
  );
}

/** Innenleben der Wortmarke (ohne <svg>-Hülle) – für components/Logo.tsx */
export function wortmarkeTeile({ schlicht = false }: { schlicht?: boolean } = {}) {
  const w = WORTMARKE;
  const zz = w.zeichen;
  return (
    `<svg x="${zz.x}" y="${zz.y}" width="${zz.groesse}" height="${zz.groesse}" viewBox="0 0 100 100" overflow="visible">${zeichenTeile({ linien: zz.linien, funken: !schlicht })}</svg>` +
    (schlicht ? "" : `<path class="logo-versatz" transform="translate(${w.versatz.dx} ${w.versatz.dy})" d="${w.schrift}" fill="${FARBE.limette}" stroke="${FARBE.limette}" stroke-width="${w.versatz.strich}"/>`) +
    `<path class="logo-schrift" d="${w.schrift}" fill="${FARBE.tinte}"/>`
  );
}

/** viewBox und Seitenverhältnis der Wortmarke */
export function wortmarkeRahmen(schlicht = false) {
  const v = schlicht ? WORTMARKE.viewBoxSchlicht : WORTMARKE.viewBox;
  return { viewBox: `${v.x} ${v.y} ${v.b} ${v.h}`, verhaeltnis: v.b / v.h };
}

/** Wortmarke als ganze SVG-Datei (Vorschaubild, Presse) */
export function wortmarkeSvg({ hoehe = 64, schlicht = false }: { hoehe?: number; schlicht?: boolean } = {}) {
  const r = wortmarkeRahmen(schlicht);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r.viewBox}" width="${Math.round(hoehe * r.verhaeltnis)}" height="${hoehe}" role="img" aria-label="prepped">${wortmarkeTeile({ schlicht })}</svg>`;
}

/**
 * Symbol als SVG-Datei. vollflaeche: ohne Rundung bis an den Rand (Apple-Symbol, Android „maskable“);
 * massstab verkleinert das Zeichen um die Mitte (Schutzzone für „maskable“).
 */
export function symbolSvg(s: SymbolForm, { groesse = 512, vollflaeche = false, massstab = 1 }: { groesse?: number; vollflaeche?: boolean; massstab?: number } = {}) {
  const rand = 50 - 50 * massstab;
  const verschieben = (massstab === 1 ? "" : `translate(${rand} ${rand}) scale(${massstab}) `) + s.verschieben;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${groesse}" height="${groesse}">` +
    `<rect width="100" height="100"${vollflaeche ? "" : ` rx="${s.rundung}"`} fill="${FARBE.papier}"/>` +
    `<g transform="${verschieben}">${zeichenTeile({ linien: s.linien, funken: s.funken })}</g></svg>`
  );
}

/** Bild als data:-URL (für next/og, das kein verschachteltes SVG mit Klassen kennt) */
export const alsDatenUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
