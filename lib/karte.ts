/**
 * Baustein „Karte mit Markern“ (Schalter karte): reine Rechnungen – Ausschnitt, Projektion (Web-Mercator, wie
 * MapLibre), Abstand in km, Bewertung beim „Setz den Pin“ und der Text ohne Schalter. Läuft im Browser und am Server.
 *
 * Kartengrundlage im Browser (components/bloecke/Karte.tsx):
 *   - mit Kartendatei: selbst gehostete PMTiles-Datei (app/api/karten/[datei], docs/karten.md) über maplibre-gl
 *   - ohne: eingebaute Umrisskarte als SVG (lib/karten/umrisse.json, Natural Earth, gemeinfrei) – dieselbe Projektion
 */
import { zahlDe } from "./simulationen";

export const KARTEN_MODI = ["erkunden", "aufdecken", "pin"] as const;
export type KartenModus = (typeof KARTEN_MODI)[number];
export const KARTEN_MODUS_NAME: Record<KartenModus, string> = {
  erkunden: "Erkunden (Marker antippen)",
  aufdecken: "Aufdecken (Orte nacheinander)",
  pin: "Setz den Pin (Ort suchen)",
};

export const KARTEN_AUSSCHNITTE = ["auto", "welt", "europa", "oesterreich"] as const;
export type KartenAusschnitt = (typeof KARTEN_AUSSCHNITTE)[number];
export const KARTEN_AUSSCHNITT_NAME: Record<KartenAusschnitt, string> = {
  auto: "Passend zu den Orten",
  welt: "Welt",
  europa: "Europa",
  oesterreich: "Österreich",
};

export type KartenOrt = { ort: string; lat: number; lon: number; titel: string; text: string; jahr?: number | null };

/** Rechteck in Grad (West, Süd, Ost, Nord) */
export type Bereich = { west: number; sued: number; ost: number; nord: number };

export const AUSSCHNITTE: Record<Exclude<KartenAusschnitt, "auto">, Bereich> = {
  welt: { west: -170, sued: -56, ost: 190, nord: 76 },
  europa: { west: -12, sued: 34, ost: 42, nord: 71 },
  oesterreich: { west: 9.3, sued: 46.25, ost: 17.35, nord: 49.1 },
};

const MAX_BREITE = 84;
const klemm = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Web-Mercator: Länge/Breite → 0…1 (x nach Osten, y nach Süden), wie die Kacheln */
export function mercator(lon: number, lat: number): { x: number; y: number } {
  const phi = (klemm(lat, -MAX_BREITE, MAX_BREITE) * Math.PI) / 180;
  return { x: (lon + 180) / 360, y: (1 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI) / 2 };
}

/** Umkehrung von mercator */
export function mercatorZurueck(x: number, y: number): { lon: number; lat: number } {
  const lon = x * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
  return { lon, lat };
}

/** Gültige Orte (Koordinaten im Bereich, Name da) */
export function gueltigeOrte(orte: KartenOrt[]): KartenOrt[] {
  return orte.filter((o) => o.ort.trim() && Number.isFinite(o.lat) && Number.isFinite(o.lon) && Math.abs(o.lat) <= 85 && Math.abs(o.lon) <= 180);
}

/** Ausschnitt der Karte: fest gewählt oder passend zu den Orten (mit Rand, mindestens ~3° groß) */
export function bereichFuer(ausschnitt: KartenAusschnitt, orte: KartenOrt[]): Bereich {
  if (ausschnitt !== "auto") return AUSSCHNITTE[ausschnitt];
  const g = gueltigeOrte(orte);
  if (!g.length) return AUSSCHNITTE.europa;
  let west = Math.min(...g.map((o) => o.lon));
  let ost = Math.max(...g.map((o) => o.lon));
  let sued = Math.min(...g.map((o) => o.lat));
  let nord = Math.max(...g.map((o) => o.lat));
  const rx = Math.max(1.5, (ost - west) * 0.25);
  const ry = Math.max(1, (nord - sued) * 0.25);
  west -= rx;
  ost += rx;
  sued -= ry;
  nord += ry;
  // ganz in Österreich: der Österreich-Ausschnitt sieht vertrauter aus
  const at = AUSSCHNITTE.oesterreich;
  if (west >= at.west - 1 && ost <= at.ost + 1 && sued >= at.sued - 1 && nord <= at.nord + 1) return at;
  return { west: klemm(west, -180, 180), ost: klemm(ost, -180, 190), sued: klemm(sued, -80, 80), nord: klemm(nord, -80, 82) };
}

export type Projektion = {
  breite: number;
  hoehe: number;
  /** Länge/Breite → Punkt im Bild (Pixel des viewBox) */
  punkt: (lon: number, lat: number) => { x: number; y: number };
  /** Punkt im Bild → Länge/Breite */
  zurueck: (x: number, y: number) => { lon: number; lat: number };
  /** tatsächlich sichtbarer Bereich (nach dem Anpassen ans Seitenverhältnis) */
  bereich: Bereich;
};

/**
 * Projektion für ein Bild der Breite `breite`: der Bereich wird so erweitert, dass das Seitenverhältnis zwischen
 * `minVerh` und `maxVerh` (Höhe/Breite) liegt – so passt eine Welt- und eine Österreich-Karte gleich gut ins Bild.
 */
export function projektion(b: Bereich, breite: number, minVerh = 0.5, maxVerh = 0.85): Projektion {
  const a = mercator(b.west, b.nord);
  const z = mercator(b.ost, b.sued);
  let x0 = a.x, x1 = z.x, y0 = a.y, y1 = z.y;
  const verh = (y1 - y0) / (x1 - x0);
  if (verh < minVerh) {
    const mitte = (y0 + y1) / 2;
    const h = (x1 - x0) * minVerh;
    y0 = mitte - h / 2;
    y1 = mitte + h / 2;
  } else if (verh > maxVerh) {
    const mitte = (x0 + x1) / 2;
    const w = (y1 - y0) / maxVerh;
    x0 = mitte - w / 2;
    x1 = mitte + w / 2;
  }
  const s = breite / (x1 - x0);
  const hoehe = Math.round((y1 - y0) * s);
  const punkt = (lon: number, lat: number) => {
    const m = mercator(lon, lat);
    // Orte östlich von 180° (Datumsgrenze) im Welt-Ausschnitt rechts weiterzeichnen
    const mx = m.x < x0 - 0.0001 && m.x + 1 <= x1 ? m.x + 1 : m.x;
    return { x: (mx - x0) * s, y: (m.y - y0) * s };
  };
  const zurueck = (x: number, y: number) => {
    const g = mercatorZurueck(x / s + x0, y / s + y0);
    return { lon: g.lon > 180 ? g.lon - 360 : g.lon, lat: g.lat };
  };
  const nw = mercatorZurueck(x0, y0);
  const so = mercatorZurueck(x1, y1);
  return { breite, hoehe, punkt, zurueck, bereich: { west: nw.lon, nord: nw.lat, ost: so.lon, sued: so.lat } };
}

/** Großkreis-Abstand in km (Haversine, Erdradius 6371 km) */
export function abstandKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type PinBewertung = "richtig" | "knapp" | "daneben";

/** Bewertung beim „Setz den Pin“: innerhalb der Toleranz richtig, bis zum Dreifachen knapp daneben */
export function pinBewerten(km: number, toleranzKm: number): PinBewertung {
  const t = Math.max(1, toleranzKm);
  if (km <= t) return "richtig";
  if (km <= t * 3) return "knapp";
  return "daneben";
}

/** Abstand für Texte: unter 10 km mit einer Stelle („3,4 km“), sonst ganz („1.234 km“) */
export function kmText(km: number): string {
  return `${zahlDe(km, km < 10 ? 1 : 0)} km`;
}

/** Jahr für Texte (negativ = v. Chr.) */
export function jahrText(j: number): string {
  return j < 0 ? `${-j} v. Chr.` : String(j);
}

/** Toleranz passend zum Ausschnitt (Vorschlag im Baukasten und für die KI) */
export function toleranzVorschlag(ausschnitt: KartenAusschnitt): number {
  return ausschnitt === "welt" ? 500 : ausschnitt === "europa" ? 150 : ausschnitt === "oesterreich" ? 25 : 100;
}

/** Jahre der Orte (sortiert, ohne doppelte) – Grundlage des Zeitreglers */
export function jahreDerOrte(orte: KartenOrt[]): number[] {
  return [...new Set(orte.map((o) => o.jahr).filter((j): j is number => typeof j === "number" && Number.isFinite(j)))].sort((a, b) => a - b);
}

/** Zeitregler: sichtbar sind Orte ohne Jahr und alle bis einschließlich `bis` */
export function orteBis(orte: KartenOrt[], bis: number | null): KartenOrt[] {
  if (bis === null) return orte;
  return orte.filter((o) => typeof o.jahr !== "number" || o.jahr <= bis);
}

/** Koordinaten für Texte: „48,21° N, 16,37° O“ */
export function koordText(lat: number, lon: number): string {
  return `${zahlDe(Math.abs(lat), 2)}° ${lat >= 0 ? "N" : "S"}, ${zahlDe(Math.abs(lon), 2)}° ${lon >= 0 ? "O" : "W"}`;
}

/** Karte als lesbarer Text (Ersatz ohne Schalter, Tutor, Suche): Orte als Liste, nach Jahr sortiert, wenn es Jahre gibt */
export function karteAlsText(k: { titel: string; text: string; modus: KartenModus; orte: KartenOrt[] }): string {
  const orte = gueltigeOrte(k.orte);
  const mitJahr = orte.some((o) => typeof o.jahr === "number");
  const liste = mitJahr ? [...orte].sort((a, b) => (a.jahr ?? Infinity) - (b.jahr ?? Infinity)) : orte;
  const zeilen = [
    `**Karte${k.titel.trim() ? `: ${k.titel.trim()}` : ""}**`,
    ...(k.text.trim() ? ["", k.text.trim()] : []),
    "",
    ...liste.map((o) => {
      const kopf = [typeof o.jahr === "number" ? jahrText(o.jahr) : "", o.ort.trim(), o.titel.trim() && o.titel.trim() !== o.ort.trim() ? `– ${o.titel.trim()}` : ""].filter(Boolean).join(" ");
      return `- **${kopf}** (${koordText(o.lat, o.lon)})${o.text.trim() ? `: ${o.text.trim().replace(/\s+/g, " ")}` : ""}`;
    }),
  ];
  return zeilen.join("\n").trim();
}

/**
 * HTTP-Range-Kopf („bytes=0-1023“, „bytes=500-“, „bytes=-200“) für eine Datei der Größe `groesse` lesen
 * (app/api/karten/[datei]/route.ts). null = kein/ungültiges Format (ganze Datei), „ungueltig“ = außerhalb (416).
 * Nur ein Bereich – PMTiles fragt nie mehrere auf einmal.
 */
export function rangeLesen(kopf: string | null, groesse: number): { start: number; ende: number } | "ungueltig" | null {
  if (!kopf) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(kopf.trim());
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) {
    const n = Number(m[2]);
    if (!n) return "ungueltig";
    return { start: Math.max(0, groesse - n), ende: groesse - 1 };
  }
  const start = Number(m[1]);
  const ende = m[2] ? Math.min(Number(m[2]), groesse - 1) : groesse - 1;
  if (start >= groesse || ende < start) return "ungueltig";
  return { start, ende };
}
