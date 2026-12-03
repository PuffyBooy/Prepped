/**
 * Schuladressen (Straße, Hausnummer, PLZ) aus dem BEV-Adressregister „Adresse Relationale Tabellen – Stichtagsdaten“
 * (CC BY 4.0, lib/bev-adressen.ts). Das Schulverzeichnis von Statistik Austria hat keine Adressen, aber einen Punkt
 * und die Gemeinde – genommen wird die nächste Adresse in derselben Gemeinde (höchstens 150 m entfernt).
 *
 * Von Hand eingetragene Adressen (adresse_stand null und Straße nicht leer) werden nie überschrieben. Was aus dem
 * Register kommt, trägt dessen Stichtag in adresse_stand – die Schulseite zeigt dann die Pflicht-Namensnennung.
 *
 * Ohne Datenbank-Paket und ohne „server-only“, damit scripts/schuladressen.ts die Datei benutzen kann.
 */
import { createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebStream } from "node:stream/web";
import { adressenZuordnen, bevZipKandidaten } from "./bev-adressen";
import { schulOrteAusCsv, type Abfrager } from "./schulverzeichnis";

export type AdressErgebnis = {
  stichtag: string;
  /** Schulen mit Punkt im Verzeichnis, deren Adresse ergänzt werden durfte */
  gesucht: number;
  gefunden: number;
  /** davon tatsächlich geändert */
  geaendert: number;
  ohne: number;
  /** von Hand gepflegt, nicht angefasst */
  vonHand: number;
  zeilen: number;
  trocken: boolean;
  hinweis: string;
};

/** Neueste verfügbare ZIP des Adressregisters herunterladen (in eine temporäre Datei); probiert die Stichtage der Reihe nach */
export async function bevZipHolen(heute = new Date()): Promise<{ datei: string; stichtag: string; url: string }> {
  const versucht: string[] = [];
  for (const k of bevZipKandidaten(heute)) {
    const r = await fetch(k.url, { signal: AbortSignal.timeout(15 * 60_000) }).catch(() => null);
    if (!r?.ok || !r.body) {
      versucht.push(`${k.url} (${r ? r.status : "nicht erreichbar"})`);
      await r?.body?.cancel().catch(() => undefined);
      continue;
    }
    const datei = path.join(tmpdir(), `bev-adressen-${process.pid}-${Date.now()}.zip`);
    await pipeline(Readable.fromWeb(r.body as unknown as WebStream), createWriteStream(datei));
    return { datei, stichtag: k.stichtag, url: k.url };
  }
  throw new Error(`Keine ZIP des BEV-Adressregisters gefunden. Versucht: ${versucht.join(", ")}`);
}

/**
 * Adressen zuordnen und (außer bei trocken) schreiben. `csv` = Schulverzeichnis von Statistik Austria mit Punkten
 * (quelleHolen(…, true)). `db` = eine Verbindung (pg.Client oder ausgeliehener Pool-Client).
 */
export async function adressenImportieren(
  db: Abfrager,
  opt: { zipDatei: string; stichtag: string; csv: string; trocken?: boolean; maxAbstand?: number },
): Promise<AdressErgebnis> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(opt.stichtag)) throw new Error(`Ungültiger Stichtag: ${opt.stichtag}`);
  const orte = schulOrteAusCsv(opt.csv);
  if (!orte.length) throw new Error("Im Schulverzeichnis stehen keine Schulen mit Lage (Spalten SKZ, GMNR, TYP, geom).");
  const r = await db.query(`select skz, strasse, plz, adresse_stand::text as adresse_stand from schule where skz is not null`);
  const bestand = new Map(r.rows.map((z) => [String(z.skz), { strasse: String(z.strasse ?? ""), plz: String(z.plz ?? ""), stand: (z.adresse_stand as string | null) ?? null }]));
  const darf = (skz: string) => {
    const b = bestand.get(skz);
    return Boolean(b) && (b!.stand !== null || b!.strasse === "");
  };
  const gesucht = orte.filter((o) => darf(o.skz));
  const vonHand = orte.filter((o) => bestand.has(o.skz) && !darf(o.skz)).length;
  const z = await adressenZuordnen(opt.zipDatei, gesucht, opt.maxAbstand ?? 150);
  const aenderungen = z.adressen.filter((a) => {
    const b = bestand.get(a.skz)!;
    return b.strasse !== a.strasse || b.plz !== a.plz || b.stand !== opt.stichtag;
  });
  const ergebnis: AdressErgebnis = {
    stichtag: opt.stichtag,
    gesucht: gesucht.length,
    gefunden: z.adressen.length,
    geaendert: aenderungen.length,
    ohne: z.ohne.length,
    vonHand,
    zeilen: z.zeilen,
    trocken: Boolean(opt.trocken),
    hinweis: `${z.adressen.length} von ${gesucht.length} Schulen mit Adresse (${z.ohne.length} ohne Adresse in 150 m, ${vonHand} von Hand gepflegt), ${z.zeilen} Adressen gelesen.`,
  };
  if (opt.trocken) return ergebnis;
  try {
    await db.query("begin");
    for (let i = 0; i < aenderungen.length; i += 500) {
      const teil = aenderungen.slice(i, i + 500);
      // nur, wenn sich niemand inzwischen von Hand eingetragen hat (gleiche Bedingung wie oben)
      await db.query(
        `update schule s set strasse = n.strasse, plz = n.plz, adresse_stand = $4::date
         from unnest($1::text[], $2::text[], $3::text[]) as n(skz, strasse, plz)
         where s.skz = n.skz and (s.adresse_stand is not null or s.strasse = '')`,
        [teil.map((a) => a.skz), teil.map((a) => a.strasse.slice(0, 160)), teil.map((a) => a.plz.slice(0, 10)), opt.stichtag],
      );
    }
    await db.query(
      `insert into schulverzeichnis_import (quelle, stand, neu, geaendert, aufgelassen, unveraendert, hinweis) values ($1, $2::date, 0, $3, 0, $4, $5)`,
      [`BEV – Österreichisches Adressregister (CC BY 4.0), Stichtag ${opt.stichtag}`, opt.stichtag, aenderungen.length, z.adressen.length - aenderungen.length, ergebnis.hinweis],
    );
    await db.query("commit");
  } catch (e) {
    await db.query("rollback").catch(() => undefined);
    throw e;
  }
  return ergebnis;
}

/** Temporäre ZIP wieder weg (Fehler egal) */
export async function zipWeg(datei: string): Promise<void> {
  await unlink(datei).catch(() => undefined);
}
