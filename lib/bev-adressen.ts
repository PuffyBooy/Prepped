/**
 * Schuladressen aus dem Adressregister des BEV: Straße, Hausnummer und PLZ für die Schulen aus dem Verzeichnis von
 * Statistik Austria (dort nur Punkt + Gemeindekennziffer). Zugeordnet wird die nächste Adresse in derselben Gemeinde.
 *
 *   Quelle:  BEV „Adresse Relationale Tabellen – Stichtagsdaten“ (ZIP, Stichtage 01.04. und 01.10., ca. 14 Tage später
 *            online), Schnittstellenbeschreibung V1.5
 *   Lizenz:  Creative Commons Namensnennung 4.0 International (CC BY 4.0)
 *   Pflicht: „© Österreichisches Adressregister, Stichtagsdaten vom TT.MM.JJJJ“ (siehe `bevNamensnennung`)
 *
 * Die ZIP-Datei (100+ MB) liegt auf der Platte und wird nie ganz geladen: das zentrale Verzeichnis wird gelesen, die
 * nötigen Einträge (ADRESSE.csv, STRASSE.csv) werden gestreamt und zeilenweise ausgewertet.
 * Koordinaten: RW/HW in Gauß-Krüger MGI (EPSG 31254/31255/31256), Umrechnung von/nach WGS84 hier selbst (Krüger-n-Reihe
 * + 7-Parameter-Helmert „MGI to WGS 84 (3)“).
 *
 * Ohne „server-only“ und ohne Datenbank, damit Skripte und Tests die Datei benutzen können.
 */
import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { StringDecoder } from "node:string_decoder";
import { createInflateRaw } from "node:zlib";

export const BEV_QUELLE_URL = "https://data.bev.gv.at/geonetwork/srv/api/records/88d7de1e-27e2-4a10-a229-274bd693eaa8";
export const BEV_LIZENZ_URL = "https://creativecommons.org/licenses/by/4.0/deed.de";

const DOWNLOAD_URL = "https://data.bev.gv.at/download/Adressregister";
const ZIP_NAME = "Adresse_Relationale_Tabellen_Stichtagsdaten_";

/** "2025-10-01" → "© Österreichisches Adressregister, Stichtagsdaten vom 01.10.2025" */
export function bevNamensnennung(stichtag: string): string {
  const [j, m, t] = stichtag.slice(0, 10).split("-");
  return `© Österreichisches Adressregister, Stichtagsdaten vom ${t}.${m}.${j}`;
}

/** Kandidaten neueste zuerst: die letzten 6 Stichtage (01.04./01.10.) bis `heute` (nur wenn heute ≥ Stichtag+14 Tage), je erst Haupt-, dann Archiv-URL */
export function bevZipKandidaten(heute: Date): { url: string; stichtag: string }[] {
  const grenze = Date.UTC(heute.getUTCFullYear(), heute.getUTCMonth(), heute.getUTCDate()) - 14 * 86_400_000;
  const kandidaten: { url: string; stichtag: string }[] = [];
  let jahr = heute.getUTCFullYear();
  let monat = 10;
  while (kandidaten.length < 12) {
    if (Date.UTC(jahr, monat - 1, 1) <= grenze) {
      const kurz = `${jahr}${String(monat).padStart(2, "0")}01`;
      const stichtag = `${jahr}-${String(monat).padStart(2, "0")}-01`;
      kandidaten.push({ url: `${DOWNLOAD_URL}/${ZIP_NAME}${kurz}.zip`, stichtag });
      kandidaten.push({ url: `${DOWNLOAD_URL}/Archiv_Adressregister/${ZIP_NAME}${kurz}.zip`, stichtag });
    }
    if (monat === 10) monat = 4;
    else {
      monat = 10;
      jahr--;
    }
  }
  return kandidaten;
}

/** Stichtag aus einem Dateinamen/einer URL (..._20241001.zip → "2024-10-01") oder null */
export function stichtagAusName(name: string): string | null {
  const treffer = [...name.matchAll(/(?<!\d)((?:19|20)\d{2})(\d{2})(\d{2})(?!\d)/g)];
  for (const m of treffer.reverse()) {
    const monat = Number(m[2]);
    const tag = Number(m[3]);
    if (monat >= 1 && monat <= 12 && tag >= 1 && tag <= 31) return `${m[1]}-${m[2]}-${m[3]}`;
  }
  return null;
}

// ─── Koordinaten ────────────────────────────────────────────────────────────────────────────────────────────────────

export type GkEpsg = 31254 | 31255 | 31256;

const GRAD = Math.PI / 180;
const MERIDIAN: Record<GkEpsg, number> = { 31254: 10 + 1 / 3, 31255: 13 + 1 / 3, 31256: 16 + 1 / 3 };
const Y0 = -5_000_000;

type Ellipsoid = { a: number; f: number; e2: number; e: number };
function ellipsoid(a: number, kehrwertF: number): Ellipsoid {
  const f = 1 / kehrwertF;
  const e2 = f * (2 - f);
  return { a, f, e2, e: Math.sqrt(e2) };
}
const BESSEL = ellipsoid(6377397.155, 299.1528128);
const WGS84 = ellipsoid(6378137, 298.257223563);

/** Krüger-n-Reihe (6. Ordnung, nach Karney 2011) für Bessel */
const TM = (() => {
  const n = BESSEL.f / (2 - BESSEL.f);
  const [n2, n3, n4, n5, n6] = [n ** 2, n ** 3, n ** 4, n ** 5, n ** 6];
  const A = (BESSEL.a / (1 + n)) * (1 + n2 / 4 + n4 / 64 + n6 / 256);
  const alpha = [
    n / 2 - (2 * n2) / 3 + (5 * n3) / 16 + (41 * n4) / 180 - (127 * n5) / 288 + (7891 * n6) / 37800,
    (13 * n2) / 48 - (3 * n3) / 5 + (557 * n4) / 1440 + (281 * n5) / 630 - (1983433 * n6) / 1935360,
    (61 * n3) / 240 - (103 * n4) / 140 + (15061 * n5) / 26880 + (167603 * n6) / 181440,
    (49561 * n4) / 161280 - (179 * n5) / 168 + (6601661 * n6) / 7257600,
    (34729 * n5) / 80640 - (3418889 * n6) / 1995840,
    (212378941 * n6) / 319334400,
  ];
  const beta = [
    n / 2 - (2 * n2) / 3 + (37 * n3) / 96 - n4 / 360 - (81 * n5) / 512 + (96199 * n6) / 604800,
    n2 / 48 + n3 / 15 - (437 * n4) / 1440 + (46 * n5) / 105 - (1118711 * n6) / 3870720,
    (17 * n3) / 480 - (37 * n4) / 840 - (209 * n5) / 4480 + (5569 * n6) / 90720,
    (4397 * n4) / 161280 - (11 * n5) / 504 - (830251 * n6) / 7257600,
    (4583 * n5) / 161280 - (108847 * n6) / 3991680,
    (20648693 * n6) / 638668800,
  ];
  return { A, alpha, beta };
})();

/** Bessel-Länge/Breite (Grad) → GK (x = Rechtswert, y = Hochwert), k0 = 1 */
function tmVor(lon: number, lat: number, lon0: number): { x: number; y: number } {
  const phi = lat * GRAD;
  const dl = (lon - lon0) * GRAD;
  const s = Math.sin(phi);
  const t = Math.sinh(Math.atanh(s) - BESSEL.e * Math.atanh(BESSEL.e * s));
  const xi1 = Math.atan2(t, Math.cos(dl));
  const eta1 = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
  let xi = xi1;
  let eta = eta1;
  TM.alpha.forEach((a, i) => {
    const j = 2 * (i + 1);
    xi += a * Math.sin(j * xi1) * Math.cosh(j * eta1);
    eta += a * Math.cos(j * xi1) * Math.sinh(j * eta1);
  });
  return { x: TM.A * eta, y: TM.A * xi + Y0 };
}

/** GK → Bessel-Länge/Breite (Grad) */
function tmZurueck(x: number, y: number, lon0: number): { lon: number; lat: number } {
  const xi = (y - Y0) / TM.A;
  const eta = x / TM.A;
  let xi1 = xi;
  let eta1 = eta;
  TM.beta.forEach((b, i) => {
    const j = 2 * (i + 1);
    xi1 -= b * Math.sin(j * xi) * Math.cosh(j * eta);
    eta1 -= b * Math.cos(j * xi) * Math.sinh(j * eta);
  });
  const chi = Math.asin(Math.sin(xi1) / Math.cosh(eta1));
  const e = BESSEL.e;
  let phi = chi;
  for (let k = 0; k < 20; k++) {
    const es = e * Math.sin(phi);
    const neu = 2 * Math.atan(Math.tan(Math.PI / 4 + chi / 2) * ((1 + es) / (1 - es)) ** (e / 2)) - Math.PI / 2;
    if (Math.abs(neu - phi) < 1e-15) {
      phi = neu;
      break;
    }
    phi = neu;
  }
  return { lon: lon0 + Math.atan2(Math.sinh(eta1), Math.cos(xi1)) / GRAD, lat: phi / GRAD };
}

type Vektor = [number, number, number];

function geozentrisch(lon: number, lat: number, el: Ellipsoid): Vektor {
  const phi = lat * GRAD;
  const l = lon * GRAD;
  const N = el.a / Math.sqrt(1 - el.e2 * Math.sin(phi) ** 2);
  return [N * Math.cos(phi) * Math.cos(l), N * Math.cos(phi) * Math.sin(l), N * (1 - el.e2) * Math.sin(phi)];
}

function geodaetisch([X, Y, Z]: Vektor, el: Ellipsoid): { lon: number; lat: number } {
  const p = Math.hypot(X, Y);
  let phi = Math.atan2(Z, p * (1 - el.e2));
  for (let k = 0; k < 10; k++) {
    const N = el.a / Math.sqrt(1 - el.e2 * Math.sin(phi) ** 2);
    const h = p / Math.cos(phi) - N;
    phi = Math.atan2(Z, p * (1 - (el.e2 * N) / (N + h)));
  }
  return { lon: Math.atan2(Y, X) / GRAD, lat: phi / GRAD };
}

/** Helmert MGI → WGS84 (Position Vector, „MGI to WGS 84 (3)“) und die exakte Umkehrung */
const HELMERT = (() => {
  const sek = GRAD / 3600;
  const [rx, ry, rz] = [5.137 * sek, 1.474 * sek, 5.297 * sek];
  const m = 1 + 2.4232e-6;
  const T: Vektor = [577.326, 90.129, 463.919];
  const R = [
    [m, -m * rz, m * ry],
    [m * rz, m, -m * rx],
    [-m * ry, m * rx, m],
  ];
  // Inverse der 3×3-Matrix
  const [[a, b, c], [d, e, f], [g, h, i]] = R;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const Ri = [
    [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det],
    [(f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det],
    [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det],
  ];
  return { T, R, Ri };
})();

function mal(M: number[][], v: Vektor): Vektor {
  return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
}

export function wgs84ZuGk(lon: number, lat: number, epsg: GkEpsg): { x: number; y: number } {
  const w = geozentrisch(lon, lat, WGS84);
  const T = HELMERT.T;
  const mgi = geodaetisch(mal(HELMERT.Ri, [w[0] - T[0], w[1] - T[1], w[2] - T[2]]), BESSEL);
  return tmVor(mgi.lon, mgi.lat, MERIDIAN[epsg]);
}

export function gkZuWgs84(x: number, y: number, epsg: GkEpsg): { lon: number; lat: number } {
  const mgi = tmZurueck(x, y, MERIDIAN[epsg]);
  const v = mal(HELMERT.R, geozentrisch(mgi.lon, mgi.lat, BESSEL));
  const T = HELMERT.T;
  return geodaetisch([v[0] + T[0], v[1] + T[1], v[2] + T[2]], WGS84);
}

const plausibel = (lon: number, lat: number) => lon >= 9 && lon <= 17.5 && lat >= 46 && lat <= 49.2;

/** "POINT (16.37 48.21)" oder "POINT (48.21 16.37)" (Achsen vertauscht) → WGS84; nur plausible Österreich-Werte (lon 9–17.5, lat 46–49.2), sonst null */
export function punktAusGeom(geom: string): { lon: number; lat: number } | null {
  const m = /POINT\s*Z?\s*\(\s*(-?\d+(?:\.\d+)?(?:e-?\d+)?)\s+(-?\d+(?:\.\d+)?(?:e-?\d+)?)/i.exec(geom ?? "");
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (plausibel(a, b)) return { lon: a, lat: b };
  if (plausibel(b, a)) return { lon: b, lat: a };
  return null;
}

// ─── ZIP ────────────────────────────────────────────────────────────────────────────────────────────────────────────

type ZipEintrag = { name: string; methode: number; flags: number; groesse: number; kopf: number };

/** Zentrales Verzeichnis lesen (Ende der Datei, ZIP64 falls nötig) */
async function zipVerzeichnis(zipDatei: string): Promise<{ eintraege: ZipEintrag[]; lesen: (pos: number, laenge: number) => Promise<Buffer>; schliessen: () => Promise<void> }> {
  const datei = await open(zipDatei, "r");
  const lesen = async (pos: number, laenge: number) => {
    const puffer = Buffer.alloc(laenge);
    const { bytesRead } = await datei.read(puffer, 0, laenge, pos);
    if (bytesRead !== laenge) throw new Error(`ZIP ${zipDatei}: unerwartetes Dateiende`);
    return puffer;
  };
  try {
    const gesamt = (await datei.stat()).size;
    const ende = Math.min(gesamt, 22 + 65535 + 20);
    const schwanz = await lesen(gesamt - ende, ende);
    let eocd = -1;
    for (let i = schwanz.length - 22; i >= 0; i--) {
      if (schwanz.readUInt32LE(i) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error(`ZIP ${zipDatei}: kein zentrales Verzeichnis gefunden (keine ZIP-Datei?)`);
    let anzahl = schwanz.readUInt16LE(eocd + 10);
    let cdGroesse = schwanz.readUInt32LE(eocd + 12);
    let cdStart = schwanz.readUInt32LE(eocd + 16);
    if (anzahl === 0xffff || cdGroesse === 0xffffffff || cdStart === 0xffffffff) {
      const loc = eocd - 20;
      if (loc < 0 || schwanz.readUInt32LE(loc) !== 0x07064b50) throw new Error(`ZIP ${zipDatei}: ZIP64 nötig, aber kein ZIP64-Verzeichnis gefunden`);
      const z64 = await lesen(Number(schwanz.readBigUInt64LE(loc + 8)), 56);
      if (z64.readUInt32LE(0) !== 0x06064b50) throw new Error(`ZIP ${zipDatei}: ZIP64-Ende-Eintrag ungültig`);
      anzahl = Number(z64.readBigUInt64LE(32));
      cdGroesse = Number(z64.readBigUInt64LE(40));
      cdStart = Number(z64.readBigUInt64LE(48));
    }
    const cd = await lesen(cdStart, cdGroesse);
    const eintraege: ZipEintrag[] = [];
    let p = 0;
    for (let k = 0; k < anzahl; k++) {
      if (cd.readUInt32LE(p) !== 0x02014b50) throw new Error(`ZIP ${zipDatei}: zentrales Verzeichnis beschädigt`);
      const flags = cd.readUInt16LE(p + 8);
      const methode = cd.readUInt16LE(p + 10);
      let groesse = cd.readUInt32LE(p + 20);
      let unkomprimiert = cd.readUInt32LE(p + 24);
      const nameLaenge = cd.readUInt16LE(p + 28);
      const extraLaenge = cd.readUInt16LE(p + 30);
      const kommentarLaenge = cd.readUInt16LE(p + 32);
      let kopf = cd.readUInt32LE(p + 42);
      const name = cd.toString(flags & 0x800 ? "utf8" : "latin1", p + 46, p + 46 + nameLaenge);
      // ZIP64-Zusatzfeld: nur die Werte, die im Kopf 0xFFFFFFFF sind, in fester Reihenfolge
      let e = p + 46 + nameLaenge;
      const extraEnde = e + extraLaenge;
      while (e + 4 <= extraEnde) {
        const id = cd.readUInt16LE(e);
        const laenge = cd.readUInt16LE(e + 2);
        if (id === 0x0001) {
          let q = e + 4;
          if (unkomprimiert === 0xffffffff) {
            unkomprimiert = Number(cd.readBigUInt64LE(q));
            q += 8;
          }
          if (groesse === 0xffffffff) {
            groesse = Number(cd.readBigUInt64LE(q));
            q += 8;
          }
          if (kopf === 0xffffffff) kopf = Number(cd.readBigUInt64LE(q));
        }
        e += 4 + laenge;
      }
      eintraege.push({ name, methode, flags, groesse, kopf });
      p = extraEnde + kommentarLaenge;
    }
    return { eintraege, lesen, schliessen: () => datei.close() };
  } catch (fehler) {
    await datei.close();
    throw fehler;
  }
}

/** Zeilen eines Eintrags einer ZIP-Datei auf der Platte (stored oder deflate), gestreamt; liest das zentrale Verzeichnis (auch ZIP64 wenn nötig, sonst klarer Fehler) */
export async function* zipEintragZeilen(zipDatei: string, dateiname: string): AsyncIterable<string> {
  const { eintraege, lesen, schliessen } = await zipVerzeichnis(zipDatei);
  let start: number;
  let eintrag: ZipEintrag | undefined;
  try {
    const gesucht = dateiname.toLowerCase();
    eintrag = eintraege.find((z) => {
      const n = z.name.toLowerCase();
      return n === gesucht || n.endsWith("/" + gesucht) || n.endsWith("\\" + gesucht);
    });
    if (!eintrag) throw new Error(`ZIP ${zipDatei}: Eintrag ${dateiname} fehlt (vorhanden: ${eintraege.map((z) => z.name).join(", ")})`);
    if (eintrag.flags & 1) throw new Error(`ZIP ${zipDatei}: ${eintrag.name} ist verschlüsselt`);
    if (eintrag.methode !== 0 && eintrag.methode !== 8) throw new Error(`ZIP ${zipDatei}: ${eintrag.name} hat Kompression ${eintrag.methode} (nur stored/deflate)`);
    const lokal = await lesen(eintrag.kopf, 30);
    if (lokal.readUInt32LE(0) !== 0x04034b50) throw new Error(`ZIP ${zipDatei}: lokaler Kopf von ${eintrag.name} ungültig`);
    start = eintrag.kopf + 30 + lokal.readUInt16LE(26) + lokal.readUInt16LE(28);
  } finally {
    await schliessen();
  }
  if (eintrag.groesse === 0) return;
  const roh = createReadStream(zipDatei, { start, end: start + eintrag.groesse - 1, highWaterMark: 1 << 20 });
  const strom = eintrag.methode === 8 ? roh.pipe(createInflateRaw()) : roh;
  roh.on("error", (f) => strom.destroy(f));
  const decoder = new StringDecoder("utf8");
  let rest = "";
  let erste = true;
  try {
    for await (const stueck of strom as AsyncIterable<Buffer>) {
      let text = rest + decoder.write(stueck);
      if (erste && text.length > 0) {
        if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
        erste = false;
      }
      const zeilen = text.split("\n");
      rest = zeilen.pop()!;
      for (const z of zeilen) yield z.endsWith("\r") ? z.slice(0, -1) : z;
    }
    rest += decoder.end();
    if (erste && rest.charCodeAt(0) === 0xfeff) rest = rest.slice(1);
    if (rest.endsWith("\r")) rest = rest.slice(0, -1);
    if (rest.length > 0) yield rest;
  } finally {
    roh.destroy();
    strom.destroy();
  }
}

// ─── CSV ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Semikolon-CSV-Zeile → Felder (Anführungszeichen, "" Escape). Mehrzeilige Felder kommen im BEV nicht vor. */
export function bevZeile(zeile: string): string[] {
  if (!zeile.includes('"')) return zeile.split(";");
  const felder: string[] = [];
  let feld = "";
  let inText = false;
  for (let i = 0; i < zeile.length; i++) {
    const c = zeile[i];
    if (inText) {
      if (c === '"') {
        if (zeile[i + 1] === '"') {
          feld += '"';
          i++;
        } else inText = false;
      } else feld += c;
    } else if (c === '"') inText = true;
    else if (c === ";") {
      felder.push(feld);
      feld = "";
    } else feld += c;
  }
  felder.push(feld);
  return felder;
}

/** Spaltenpositionen aus der Kopfzeile; fehlende → Fehler mit Liste */
function spalten<T extends string>(kopf: string | undefined, datei: string, noetig: readonly T[]): Record<T, number> {
  const namen = bevZeile(kopf ?? "").map((s) => s.trim().toUpperCase());
  const fehlend = noetig.filter((n) => !namen.includes(n));
  if (fehlend.length) throw new Error(`${datei}: Spalten fehlen: ${fehlend.join(", ")}`);
  return Object.fromEntries(noetig.map((n) => [n, namen.indexOf(n)])) as Record<T, number>;
}

// ─── Zuordnung ──────────────────────────────────────────────────────────────────────────────────────────────────────

export type SchulOrt = { skz: string; gkz: string; lon: number; lat: number };
export type SchulAdresse = { skz: string; plz: string; strasse: string; abstand: number };

/**
 * Gemeindeschlüssel für den Vergleich: führende Nullen weg; Wien (Statistik Austria zählt die Bezirke als 90101–92301,
 * das Adressregister führt Wien als 90001) wird auf eine Gemeinde gefaltet, egal welche Form eine Seite benutzt.
 */
function gemeinde(gkz: string): string {
  const g = gkz.trim().replace(/^0+/, "");
  return /^9\d{4}$/.test(g) ? "90001" : g;
}

const leer = (s: string) => s.replace(/\s+/g, " ").trim();

type Bester = { abstand: number; strassenSkz: string; hnr: string; hof: string; plz: string };

/** Für jede Schule die nächste Adresse in DERSELBEN Gemeinde (ADRESSE.GKZ = SchulOrt.gkz), höchstens maxAbstand Meter entfernt. strasse = "STRASSENNAME HNR_ADR_ZUSAMMEN" (getrimmt, Mehrfach-Leerzeichen weg; ohne Straßenname nur wenn HOFNAME da: "HOFNAME HNR"), plz = PLZ. Schulen ohne Treffer in `ohne`. Effizient: Schul-Punkte vorab in alle 3 GK-Systeme umrechnen, dann Abstand in der Ebene der jeweiligen Zeilen-EPSG; ADRESSE.csv einmal streamen, nur Zeilen mit GKZ einer Schule ansehen; STRASSE.csv danach nur für die gebrauchten SKZ. `zeilen` meldet die gelesene Anzahl. */
export async function adressenZuordnen(zipDatei: string, schulen: SchulOrt[], maxAbstand = 150): Promise<{ adressen: SchulAdresse[]; ohne: string[]; zeilen: number }> {
  type Vorbereitet = { schule: SchulOrt; gk: Record<GkEpsg, { x: number; y: number }>; bester: Bester | null };
  const vorbereitet: Vorbereitet[] = schulen.map((schule) => ({
    schule,
    gk: { 31254: wgs84ZuGk(schule.lon, schule.lat, 31254), 31255: wgs84ZuGk(schule.lon, schule.lat, 31255), 31256: wgs84ZuGk(schule.lon, schule.lat, 31256) },
    bester: null,
  }));
  const proGemeinde = new Map<string, Vorbereitet[]>();
  for (const v of vorbereitet) {
    const g = gemeinde(v.schule.gkz);
    const liste = proGemeinde.get(g);
    if (liste) liste.push(v);
    else proGemeinde.set(g, [v]);
  }

  // 1. ADRESSE.csv einmal durchgehen
  let zeilen = 0;
  let a: Record<"GKZ" | "PLZ" | "SKZ" | "HNR_ADR_ZUSAMMEN" | "HOFNAME" | "RW" | "HW" | "EPSG", number> | null = null;
  for await (const zeile of zipEintragZeilen(zipDatei, "ADRESSE.csv")) {
    if (!a) {
      a = spalten(zeile, "ADRESSE.csv", ["GKZ", "PLZ", "SKZ", "HNR_ADR_ZUSAMMEN", "HOFNAME", "RW", "HW", "EPSG"] as const);
      continue;
    }
    if (zeile === "") continue;
    zeilen++;
    const f = bevZeile(zeile);
    const kandidaten = proGemeinde.get(gemeinde(f[a.GKZ] ?? ""));
    if (!kandidaten) continue;
    const rw = (f[a.RW] ?? "").trim();
    const hw = (f[a.HW] ?? "").trim();
    if (!rw || !hw || rw === "#" || hw === "#") continue;
    const x = Number(rw);
    const y = Number(hw);
    const epsg = Number(f[a.EPSG]) as GkEpsg;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !(epsg in MERIDIAN)) continue;
    const strassenSkz = (f[a.SKZ] ?? "").trim();
    const hof = leer(f[a.HOFNAME] ?? "");
    if (!strassenSkz && !hof) continue;
    for (const v of kandidaten) {
      const p = v.gk[epsg];
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= maxAbstand && (!v.bester || d < v.bester.abstand)) {
        v.bester = { abstand: d, strassenSkz, hnr: leer(f[a.HNR_ADR_ZUSAMMEN] ?? ""), hof, plz: (f[a.PLZ] ?? "").trim() };
      }
    }
  }
  if (!a) throw new Error("ADRESSE.csv: leer (keine Kopfzeile)");

  // 2. STRASSE.csv nur für die gebrauchten Straßenkennziffern
  const gebraucht = new Map<string, string>();
  for (const v of vorbereitet) if (v.bester?.strassenSkz) gebraucht.set(v.bester.strassenSkz, "");
  if (gebraucht.size) {
    let s: Record<"SKZ" | "STRASSENNAME", number> | null = null;
    for await (const zeile of zipEintragZeilen(zipDatei, "STRASSE.csv")) {
      if (!s) {
        s = spalten(zeile, "STRASSE.csv", ["SKZ", "STRASSENNAME"] as const);
        continue;
      }
      if (zeile === "") continue;
      const f = bevZeile(zeile);
      const skz = (f[s.SKZ] ?? "").trim();
      if (gebraucht.has(skz)) gebraucht.set(skz, leer(f[s.STRASSENNAME] ?? ""));
    }
  }

  const adressen: SchulAdresse[] = [];
  const ohne: string[] = [];
  for (const v of vorbereitet) {
    const b = v.bester;
    const name = b ? (b.strassenSkz ? gebraucht.get(b.strassenSkz) : "") || b.hof : "";
    if (!b || !name) ohne.push(v.schule.skz);
    else adressen.push({ skz: v.schule.skz, plz: b.plz, strasse: leer(`${name} ${b.hnr}`), abstand: Math.round(b.abstand * 10) / 10 });
  }
  return { adressen, ohne, zeilen };
}
