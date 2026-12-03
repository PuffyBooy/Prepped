/**
 * Schulverzeichnis (Etappe 2): AHS, BHS/BMS und Mittelschulen aus dem offenen Datensatz
 * „Schulen in Österreich“ von Statistik Austria (OGDEXT_SCHULSRV_1, WFS-Dienst ATLAS_SCHULE_OPEN).
 *
 *   Quelle:  https://data.statistik.gv.at/web/meta.jsp?dataset=OGDEXT_SCHULSRV_1 (auch auf data.gv.at)
 *   Lizenz:  Creative Commons Namensnennung 4.0 International (CC BY 4.0) – kommerzielle Nutzung erlaubt
 *   Pflicht: Namensnennung „Datenquelle: Statistik Austria – data.statistik.gv.at“ (steht auf jeder Schulseite und
 *            in der Hilfe) + Hinweis auf Änderungen (wir übernehmen nur einige Spalten und ergänzen den Ort im Namen).
 *
 * Spalten: FID, SKZ (Schulkennzahl, 6 Ziffern), GMNR, GEMNAME, BEZEICHNUNG, ERHALTER, TYP, geom.
 * Eine Ebene pro Schuljahr (SCHULEN_2024_25 …). Was im neuesten Jahr fehlt, gilt als aufgelassen.
 * Keine Postleitzahl und keine Adresse in der Quelle – gesucht wird über Name und Gemeinde. Ausnahme Wien: Die
 * Gemeindekennziffer nennt den Bezirk (91801 = 18. Bezirk), daraus folgt die PLZ (1180). Straße/PLZ sonst im Admin.
 *
 * Diese Datei ist ohne Datenbank und ohne „server-only“, damit scripts/schulverzeichnis.ts sie benutzen kann.
 */
import { slugAus } from "./schul-text";
import { punktAusGeom, type SchulOrt } from "./bev-adressen";
import { wienPlzAusGemeinde } from "./schulsuche";

export const QUELLE_NAME = "Statistik Austria – Schulen in Österreich (CC BY 4.0)";
export const NAMENSNENNUNG = "Datenquelle: Statistik Austria – data.statistik.gv.at";
export const LIZENZ_URL = "https://creativecommons.org/licenses/by/4.0/deed.de";
export const QUELLE_URL = "https://data.statistik.gv.at/web/meta.jsp?dataset=OGDEXT_SCHULSRV_1";
export const WFS_URL = "https://www.statistik.at/gs-open/ATLAS_SCHULE_OPEN/ows";

/** CSV einer Ebene (Schuljahr); mit `wgs84` die Punkte in Länge/Breite (für den Adress-Abgleich, lib/schul-adressen.ts) */
export function csvUrl(ebene: string, wgs84 = false): string {
  return `${WFS_URL}?service=wfs&version=2.0.0&request=GetFeature&typeNames=ATLAS_SCHULE_OPEN:${encodeURIComponent(ebene)}&outputFormat=csv${wgs84 ? "&srsName=EPSG:4326" : ""}`;
}
export const CAPABILITIES_URL = `${WFS_URL}?service=wfs&version=2.0.0&request=GetCapabilities`;

/** Neueste Ebene („SCHULEN_2024_25“) aus den Capabilities des WFS-Dienstes */
export function neuesteEbene(capabilitiesXml: string): string | null {
  const ebenen = [...capabilitiesXml.matchAll(/SCHULEN_(\d{4})_(\d{2})/g)].map((m) => m[0]);
  return ebenen.sort().at(-1) ?? null;
}

/** Schuljahr einer Ebene als Stand (1. September des Startjahres): SCHULEN_2024_25 → 2024-09-01 */
export function standAusEbene(ebene: string): string | null {
  const m = /SCHULEN_(\d{4})_\d{2}/.exec(ebene);
  return m ? `${m[1]}-09-01` : null;
}

/**
 * Welche Schultypen übernommen werden (TYP der Quelle → unser schultyp). Alles andere (Volksschule, Sonderschule,
 * Polytechnische Schule, Berufsschule, Gesundheits- und Krankenpflege, Statutschulen …) bleibt draußen.
 * BMHS* = berufsbildende mittlere UND höhere Schulen (oft eine Zeile für HAK + HAS) → „BHS“.
 */
export const TYP_ZUORDNUNG: Record<string, "AHS" | "MS" | "BHS"> = {
  AHS: "AHS",
  NMSH: "MS",
  NMSA: "MS",
  BMHST: "BHS",
  BMHSK: "BHS",
  BMHSW: "BHS",
  BMHSP: "BHS",
  BMHSS: "BHS",
  BMHS: "BHS",
  LFHS: "BHS",
};

export const TYP_TEXT: Record<string, string> = {
  AHS: "Allgemeinbildende höhere Schule",
  NMSH: "Mittelschule",
  NMSA: "Mittelschule an einer AHS",
  BMHST: "Berufsbildende Schule (Technik, Gewerbe, Kunst)",
  BMHSK: "Berufsbildende Schule (Wirtschaft, HAK/HAS)",
  BMHSW: "Berufsbildende Schule (wirtschaftliche Berufe)",
  BMHSP: "Bildungsanstalt für Elementar-/Sozialpädagogik",
  BMHSS: "Berufsbildende Schule (Sozialberufe)",
  BMHS: "Berufsbildende mittlere und höhere Schule",
  LFHS: "Höhere land- und forstwirtschaftliche Schule",
};

/** Erste Ziffer der Schulkennzahl = Bundesland */
export const BUNDESLAENDER: Record<string, string> = {
  "1": "Burgenland",
  "2": "Kärnten",
  "3": "Niederösterreich",
  "4": "Oberösterreich",
  "5": "Salzburg",
  "6": "Steiermark",
  "7": "Tirol",
  "8": "Vorarlberg",
  "9": "Wien",
};

/** Eine Schule, wie sie in die Tabelle „schule“ kommt */
export type VerzeichnisSchule = {
  skz: string;
  name: string;
  ort: string;
  /** nur in Wien bekannt (aus dem Bezirk), sonst "" */
  plz: string;
  bundesland: string;
  schultyp: "AHS" | "MS" | "BHS";
  schulart: string;
};

/** Einfacher CSV-Leser (Komma, Anführungszeichen mit "" als Escape, Zeilenumbrüche in Feldern) */
export function csvLesen(text: string): string[][] {
  const zeilen: string[][] = [];
  let feld = "";
  let zeile: string[] = [];
  let inQ = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inQ) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          feld += '"';
          i++;
        } else inQ = false;
      } else feld += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") {
      zeile.push(feld);
      feld = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      zeile.push(feld);
      feld = "";
      if (zeile.some((x) => x !== "")) zeilen.push(zeile);
      zeile = [];
    } else feld += c;
  }
  zeile.push(feld);
  if (zeile.some((x) => x !== "")) zeilen.push(zeile);
  return zeilen;
}

const ohneLeer = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Name für die Suche: Die Quelle nennt manche Schulen nur „Mittelschule“ – dann kommt die Gemeinde dazu
 * („Mittelschule Eisenstadt“). Steht die Gemeinde schon im Namen, bleibt er, wie er ist.
 */
export function nameMitOrt(bezeichnung: string, gemeinde: string): string {
  const name = ohneLeer(bezeichnung);
  const ort = ohneLeer(gemeinde);
  if (!ort) return name;
  const ersterTeil = ort.split(/[\s,-]/)[0].toLowerCase();
  return name.toLowerCase().includes(ersterTeil) ? name : `${name} ${ort}`;
}

/** CSV der Quelle → Schulen (nur AHS/MS/BHS, gültige Schulkennzahl, jede Kennzahl einmal) */
export function schulenAusCsv(text: string): { schulen: VerzeichnisSchule[]; uebersprungen: number; fehlendeSpalten: string[] } {
  const [kopf, ...rest] = csvLesen(text);
  const spalte = (n: string) => (kopf ?? []).findIndex((k) => k.trim().toUpperCase() === n);
  const idx = { skz: spalte("SKZ"), gem: spalte("GEMNAME"), bez: spalte("BEZEICHNUNG"), typ: spalte("TYP"), erh: spalte("ERHALTER"), gmnr: spalte("GMNR") };
  const fehlendeSpalten = Object.entries({ SKZ: idx.skz, GEMNAME: idx.gem, BEZEICHNUNG: idx.bez, TYP: idx.typ })
    .filter(([, i]) => i < 0)
    .map(([n]) => n);
  if (fehlendeSpalten.length) return { schulen: [], uebersprungen: rest.length, fehlendeSpalten };
  const gesehen = new Map<string, VerzeichnisSchule>();
  let uebersprungen = 0;
  for (const z of rest) {
    const skz = ohneLeer(z[idx.skz] ?? "");
    const typ = ohneLeer(z[idx.typ] ?? "").toUpperCase();
    const schultyp = TYP_ZUORDNUNG[typ];
    const bez = ohneLeer(z[idx.bez] ?? "");
    if (!/^\d{6}$/.test(skz) || !schultyp || !bez) {
      uebersprungen++;
      continue;
    }
    const ort = ohneLeer(z[idx.gem] ?? "");
    const erhalter = idx.erh >= 0 ? ohneLeer(z[idx.erh] ?? "") : "";
    gesehen.set(skz, {
      skz,
      name: nameMitOrt(bez, ort).slice(0, 200),
      ort: ort.slice(0, 120),
      plz: (idx.gmnr >= 0 && wienPlzAusGemeinde(ohneLeer(z[idx.gmnr] ?? ""))) || "",
      bundesland: BUNDESLAENDER[skz[0]] ?? "",
      schultyp,
      schulart: [TYP_TEXT[typ] ?? typ, /priv/i.test(erhalter) ? "privat" : ""].filter(Boolean).join(", "),
    });
  }
  return { schulen: [...gesehen.values()], uebersprungen, fehlendeSpalten };
}

/**
 * Lage der Schulen (Schulkennzahl, Gemeindekennziffer, WGS84-Punkt aus „geom“) – für den Adress-Abgleich mit dem
 * BEV-Adressregister. Nur übernommene Schultypen, nur Zeilen mit brauchbarem Punkt.
 */
export function schulOrteAusCsv(text: string): SchulOrt[] {
  const [kopf, ...rest] = csvLesen(text);
  const spalte = (n: string) => (kopf ?? []).findIndex((k) => k.trim().toUpperCase() === n);
  const idx = { skz: spalte("SKZ"), gmnr: spalte("GMNR"), typ: spalte("TYP"), geom: spalte("GEOM") };
  if (Object.values(idx).some((i) => i < 0)) return [];
  const orte = new Map<string, SchulOrt>();
  for (const z of rest) {
    const skz = ohneLeer(z[idx.skz] ?? "");
    const gkz = ohneLeer(z[idx.gmnr] ?? "");
    if (!/^\d{6}$/.test(skz) || !/^\d{5}$/.test(gkz) || !TYP_ZUORDNUNG[ohneLeer(z[idx.typ] ?? "").toUpperCase()]) continue;
    const p = punktAusGeom(z[idx.geom] ?? "");
    if (p) orte.set(skz, { skz, gkz, lon: p.lon, lat: p.lat });
  }
  return [...orte.values()];
}

/** Bestehende Zeile in der Datenbank (nur was der Abgleich braucht) */
export type BestehendeSchule = {
  id: number;
  skz: string | null;
  slug: string;
  name: string;
  ort: string;
  plz: string;
  bundesland: string;
  schultyp: string;
  schulart: string;
  offiziell: boolean;
  aufgelassenAm: string | null;
};

export type Abgleich = {
  neu: (VerzeichnisSchule & { slug: string })[];
  geaendert: { id: number; set: Partial<VerzeichnisSchule> & { aufgelassenAm?: null } }[];
  aufgelassen: number[];
  unveraendert: number;
};

/**
 * Vergleicht Verzeichnis und Datenbank (nach Schulkennzahl). Nichts wird gelöscht: Was im Verzeichnis fehlt, wird
 * nur als aufgelassen markiert. Bei offiziellen Schulen bleibt der Name (den pflegt die Schule selbst).
 */
export function abgleichen(verzeichnis: VerzeichnisSchule[], bestand: BestehendeSchule[]): Abgleich {
  const nachSkz = new Map(bestand.filter((b) => b.skz).map((b) => [b.skz as string, b]));
  const slugs = new Set(bestand.map((b) => b.slug));
  const ergebnis: Abgleich = { neu: [], geaendert: [], aufgelassen: [], unveraendert: 0 };
  const imVerzeichnis = new Set<string>();
  for (const v of verzeichnis) {
    imVerzeichnis.add(v.skz);
    const b = nachSkz.get(v.skz);
    if (!b) {
      ergebnis.neu.push({ ...v, slug: slugFrei(v, slugs) });
      continue;
    }
    const set: Abgleich["geaendert"][number]["set"] = {};
    if (!b.offiziell && b.name !== v.name) set.name = v.name;
    if (b.ort !== v.ort) set.ort = v.ort;
    // PLZ nur ergänzen, nie überschreiben (im Admin von Hand eingetragen geht vor)
    if (!b.plz && v.plz) set.plz = v.plz;
    if (b.bundesland !== v.bundesland) set.bundesland = v.bundesland;
    if (b.schultyp !== v.schultyp) set.schultyp = v.schultyp;
    if (b.schulart !== v.schulart) set.schulart = v.schulart;
    if (b.aufgelassenAm) set.aufgelassenAm = null;
    if (Object.keys(set).length) ergebnis.geaendert.push({ id: b.id, set });
    else ergebnis.unveraendert++;
  }
  for (const b of bestand) if (b.skz && !b.aufgelassenAm && !imVerzeichnis.has(b.skz)) ergebnis.aufgelassen.push(b.id);
  return ergebnis;
}

/** Freier Slug: Name, sonst Name-Ort, sonst Name-Kennzahl (Kennzahl ist eindeutig) */
function slugFrei(v: VerzeichnisSchule, belegt: Set<string>): string {
  const basis = slugAus(v.name) || "schule";
  for (const k of [basis, `${basis}-${slugAus(v.ort)}`, `${basis}-${v.skz}`]) {
    if (k && !belegt.has(k)) {
      belegt.add(k);
      return k;
    }
  }
  let i = 2;
  while (belegt.has(`${basis}-${v.skz}-${i}`)) i++;
  const k = `${basis}-${v.skz}-${i}`;
  belegt.add(k);
  return k;
}

/* ---------- Import in die Datenbank (Skript und Admin-Knopf) ---------- */

/** Was der Import von einer Datenbank-Verbindung braucht (pg.Pool oder pg.Client) */
export type Abfrager = { query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export type ImportErgebnis = {
  neu: number;
  geaendert: number;
  aufgelassen: number;
  unveraendert: number;
  uebersprungen: number;
  trocken: boolean;
  hinweis: string;
};

/** Neueste Ebene beim WFS-Dienst nachsehen und deren CSV holen */
export async function quelleHolen(ebene?: string, wgs84 = false): Promise<{ csv: string; ebene: string }> {
  let e = ebene;
  if (!e) {
    const cap = await fetch(CAPABILITIES_URL, { signal: AbortSignal.timeout(60_000) });
    if (!cap.ok) throw new Error(`Statistik Austria antwortet mit ${cap.status} (Capabilities).`);
    e = neuesteEbene(await cap.text()) ?? undefined;
    if (!e) throw new Error("Keine Ebene SCHULEN_JJJJ_JJ beim Dienst gefunden.");
  }
  if (!/^SCHULEN_\d{4}_\d{2}$/.test(e)) throw new Error(`Ungültige Ebene: ${e}`);
  const r = await fetch(csvUrl(e, wgs84), { signal: AbortSignal.timeout(120_000) });
  if (!r.ok) throw new Error(`Statistik Austria antwortet mit ${r.status} (CSV ${e}).`);
  return { csv: await r.text(), ebene: e };
}

/**
 * Verzeichnis abgleichen und (außer bei trocken) in einer Transaktion schreiben + im Protokoll vermerken.
 * Schutz: Hat die neue Liste weniger als die Hälfte der bisherigen Schulen, bricht der Import ab (falsche Datei?),
 * außer mit erzwingen. `db` ist eine einzelne Verbindung (pg.Client oder ein ausgeliehener Pool-Client).
 */
export async function verzeichnisImportieren(
  db: Abfrager,
  opt: { csv: string; quelle: string; stand: string | null; trocken?: boolean; erzwingen?: boolean },
): Promise<ImportErgebnis> {
  const { schulen, uebersprungen, fehlendeSpalten } = schulenAusCsv(opt.csv);
  if (fehlendeSpalten.length) throw new Error(`In der Datei fehlen Spalten: ${fehlendeSpalten.join(", ")}`);
  if (!schulen.length) throw new Error("Keine passende Schule (AHS, MS, BHS) in der Datei.");
  const r = await db.query(
    `select id, skz, slug, name, ort, plz, bundesland, schultyp, schulart, offiziell, aufgelassen_am::text as aufgelassen_am from schule`,
  );
  const bestand: BestehendeSchule[] = r.rows.map((z) => ({
    id: Number(z.id),
    skz: (z.skz as string | null) ?? null,
    slug: String(z.slug),
    name: String(z.name),
    ort: String(z.ort),
    plz: String(z.plz ?? ""),
    bundesland: String(z.bundesland),
    schultyp: String(z.schultyp),
    schulart: String(z.schulart),
    offiziell: Boolean(z.offiziell),
    aufgelassenAm: (z.aufgelassen_am as string | null) ?? null,
  }));
  const bisher = bestand.filter((b) => b.skz && !b.aufgelassenAm).length;
  if (!opt.erzwingen && bisher > 100 && schulen.length < bisher / 2) {
    throw new Error(`Die neue Liste hat nur ${schulen.length} Schulen, bisher waren es ${bisher}. Abgebrochen (mit „erzwingen“ trotzdem).`);
  }
  const a = abgleichen(schulen, bestand);
  const ergebnis: ImportErgebnis = {
    neu: a.neu.length,
    geaendert: a.geaendert.length,
    aufgelassen: a.aufgelassen.length,
    unveraendert: a.unveraendert,
    uebersprungen,
    trocken: Boolean(opt.trocken),
    hinweis: `${schulen.length} Schulen (AHS, MS, BHS) in der Quelle, ${uebersprungen} andere Zeilen übersprungen.`,
  };
  if (opt.trocken) return ergebnis;

  const SPALTEN: Record<string, string> = { name: "name", ort: "ort", plz: "plz", bundesland: "bundesland", schultyp: "schultyp", schulart: "schulart", aufgelassenAm: "aufgelassen_am" };
  try {
    await db.query("begin");
    for (let i = 0; i < a.neu.length; i += 500) {
      const teil = a.neu.slice(i, i + 500);
      const werte: unknown[] = [];
      const platz = teil.map((s, j) => {
        werte.push(s.skz, s.slug, s.name, s.ort, s.plz, s.bundesland, s.schultyp, s.schulart, opt.stand);
        const b = j * 9;
        return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9}::date, 'verzeichnis')`;
      });
      await db.query(
        `insert into schule (skz, slug, name, ort, plz, bundesland, schultyp, schulart, verzeichnis_stand, status) values ${platz.join(", ")}
         on conflict (skz) do nothing`,
        werte,
      );
    }
    for (const g of a.geaendert) {
      const teile: string[] = [];
      const werte: unknown[] = [];
      for (const [k, v] of Object.entries(g.set)) {
        werte.push(v);
        teile.push(`${SPALTEN[k]} = $${werte.length}`);
      }
      werte.push(g.id);
      await db.query(`update schule set ${teile.join(", ")} where id = $${werte.length}`, werte);
    }
    if (a.aufgelassen.length) {
      await db.query(`update schule set aufgelassen_am = current_date where id = any($1::int[]) and aufgelassen_am is null`, [a.aufgelassen]);
    }
    if (opt.stand) await db.query(`update schule set verzeichnis_stand = $1::date where skz is not null and aufgelassen_am is null`, [opt.stand]);
    await db.query(
      `insert into schulverzeichnis_import (quelle, stand, neu, geaendert, aufgelassen, unveraendert, hinweis) values ($1, $2::date, $3, $4, $5, $6, $7)`,
      [opt.quelle, opt.stand, ergebnis.neu, ergebnis.geaendert, ergebnis.aufgelassen, ergebnis.unveraendert, ergebnis.hinweis],
    );
    await db.query("commit");
  } catch (e) {
    await db.query("rollback").catch(() => undefined);
    throw e;
  }
  return ergebnis;
}
