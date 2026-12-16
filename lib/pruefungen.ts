import "server-only";
import { cache } from "react";
import { promises as fs } from "node:fs";
import path from "node:path";
import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { klasse, pruefung, pruefungKlasse } from "@/lib/db/schema";
import { faecherLesen, fachNamen, INHALTE_ORDNER, type Thema } from "@/lib/inhalte";
import { heuteInWien } from "@/lib/zeit";

/**
 * Prüfungen: Schularbeiten, Tests, Stundenwiederholungen …
 *
 * Sie kommen aus zwei Quellen, die zusammengeführt werden:
 *   1. Admin-Bereich → Tabelle "pruefung" in der Datenbank (per Klick anlegen, ohne Deploy)
 *      Dort stehen auch die eigenen Prüfungen von Schüler:innen (nur_fuer = ihre id): die liefert pruefungenLesen
 *      NUR mit optionen.nutzerId derselben Person – nie an Lehrkraft, Gruppe oder Admin.
 *   2. Datei inhalte/<fach>/pruefungen.json (im Git, wird mit deploy.sh aktualisiert)
 *
 * Beispiel pruefungen.json:
 *   [
 *     { "art": "Schularbeit", "titel": "1. Schularbeit", "datum": "2026-12-10",
 *       "themen": ["kohlenwasserstoffe"], "notiz": "Taschenrechner mitnehmen" }
 *   ]
 */

export const ARTEN = ["Schularbeit", "Test", "Stundenwiederholung", "Mündliche Prüfung", "Sonstiges"] as const;
export type Art = (typeof ARTEN)[number];

/** Kurzform für knappe Stellen (Menü, Abzeichen) */
export const ART_KURZ: Record<Art, string> = {
  Schularbeit: "SA",
  Test: "Test",
  Stundenwiederholung: "SWH",
  "Mündliche Prüfung": "Mündlich",
  Sonstiges: "Termin",
};

export const pruefungSchema = z.object({
  art: z.enum(ARTEN),
  titel: z.string().trim().min(1).max(80),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum bitte als JJJJ-MM-TT"),
  themen: z.array(z.string()).default([]),
  notiz: z.string().max(500).default(""),
});

export type Pruefung = {
  /** "12" für Prüfungen aus dem Admin-Bereich, "d-chemie-0" für Prüfungen aus der Datei */
  id: string;
  quelle: "admin" | "datei";
  /** Datenbank-ID (nur bei quelle = "admin") */
  dbId: number | null;
  fach: string;
  fachName: string;
  art: Art;
  titel: string;
  datum: string;
  notiz: string;
  /** Ordnernamen der Themen, wie gespeichert */
  themenSlugs: string[];
  /** Kurs, zu dem die Prüfung gehört (null = für alle bzw. eigene Prüfung) */
  kursId: number | null;
  /** Eigene Prüfung der Person (nur sie sieht sie, sie darf sie ändern und löschen) */
  eigen: boolean;
  /** Nur für diese Klassen/Gruppen (leer = für alle Klassen des Kurses bzw. alle mit dem Fach) */
  klassen: { id: number; name: string; art: string }[];
  /** Die Themen, die es gibt und die der Nutzer sehen darf, in der Reihenfolge des Fachs */
  themen: Thema[];
};

type Optionen = {
  auchUnsichtbare?: boolean;
  zugang?: (themaId: string) => boolean;
  kursIds?: Set<number> | null;
  /** Klassen der Person (nur Schüler): Prüfungen mit Klassen-Auswahl nur, wenn eine davon dabei ist. null = alle */
  klassenIds?: Set<number> | null;
  /** Gruppen der Person: Prüfungen, die nur für Gruppen gelten, sehen nur deren Mitglieder (und der Admin mit auchUnsichtbare) */
  gruppenIds?: Set<number> | null;
  /** Wer schaut: nur dann kommen ihre eigenen Prüfungen dazu (nie beim „Ansehen als“ – das setzt inhaltOptionen) */
  nutzerId?: string | null;
  /** Demo: keine Termine aus dem Ordner inhalte/ (das sind die echten Termine der Schule) */
  nurKurse?: boolean;
  /** Demo: Themen mit "nurDemo" zählen mit (siehe lib/inhalte.ts) */
  demo?: boolean;
};

async function dateiLesen(fach: string): Promise<z.infer<typeof pruefungSchema>[]> {
  let roh: unknown;
  try {
    roh = JSON.parse(await fs.readFile(path.join(INHALTE_ORDNER, fach, "pruefungen.json"), "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.warn(`[pruefungen] ${fach}/pruefungen.json ist fehlerhaft:`, e);
    return [];
  }
  if (!Array.isArray(roh)) {
    console.warn(`[pruefungen] ${fach}/pruefungen.json muss eine Liste [ … ] sein`);
    return [];
  }
  return roh.flatMap((eintrag, i) => {
    const g = pruefungSchema.safeParse(eintrag);
    if (!g.success) {
      console.warn(`[pruefungen] ${fach}/pruefungen.json, Eintrag ${i + 1} ist fehlerhaft:`, g.error.issues);
      return [];
    }
    return [g.data];
  });
}

/** Alle Prüfungen aller Fächer (Datei + Admin), nach Datum sortiert (nächste zuerst). */
export async function pruefungenLesen(optionen: Optionen = {}): Promise<Pruefung[]> {
  // Alle Fächer mit allen Themen (für Admin) bzw. nur den sichtbaren (für Mitglieder)
  // Prüfungen aus der Datenbank schon nebenher holen
  const ausDb = pruefungZeilen(Boolean(optionen.kursIds), optionen.nutzerId ?? null);
  ausDb.catch(() => {}); // Fehler kommt beim await unten an – hier nur nicht als „unbehandelt“ melden
  const faecher = await faecherLesen(optionen);
  const fachMap = new Map(faecher.map((f) => [f.slug, f]));

  function aufloesen(fach: string, slugs: string[]): Thema[] {
    const f = fachMap.get(fach);
    if (!f) return [];
    const gewaehlt = new Set(slugs);
    return f.themen.filter((t) => gewaehlt.has(t.slug)); // Reihenfolge wie im Fach
  }

  const liste: Pruefung[] = [];

  for (const f of optionen.nurKurse ? [] : faecher) {
    (await dateiLesen(f.slug)).forEach((p, i) =>
      liste.push({
        id: `d-${f.slug}-${i}`,
        quelle: "datei",
        dbId: null,
        fach: f.slug,
        fachName: f.name,
        art: p.art,
        titel: p.titel,
        datum: p.datum,
        notiz: p.notiz,
        themenSlugs: p.themen,
        themen: aufloesen(f.slug, p.themen),
        kursId: null,
        eigen: false,
        klassen: [],
      }),
    );
  }

  const { zeilen, klassenVon } = await ausDb;
  // Fachname auch für Fächer, die die Person sonst nicht sieht (Prüfung ausdrücklich für ihre Klasse)
  const namen = zeilen.some((z) => !fachMap.has(z.fach)) ? await fachNamen() : new Map<string, string>();
  for (const z of zeilen) {
    const f = fachMap.get(z.fach);
    const kl = klassenVon.get(z.id) ?? [];
    const eigen = z.nurFuer !== null && z.nurFuer === optionen.nutzerId;
    const meineKlasse = eigen || kl.some((k) => optionen.klassenIds?.has(k.id) || optionen.gruppenIds?.has(k.id));
    // nur für Gruppen: sehen nur deren Mitglieder – auch Lehrkräfte nicht (die sonst alle Prüfungen sehen)
    if (kl.length && kl.every((k) => k.art === "gruppe") && !optionen.auchUnsichtbare && !kl.some((k) => optionen.gruppenIds?.has(k.id))) continue;
    // Fach gibt es (für Mitglieder) nicht – außer die Prüfung ist ausdrücklich für die eigene Klasse
    if (!f && !optionen.auchUnsichtbare && !z.kursId && !meineKlasse) continue;
    // Prüfungen eines Kurses sehen nur dessen Schüler
    if (z.kursId && optionen.kursIds && !optionen.kursIds.has(z.kursId)) continue;
    // … und mit Klassen-Auswahl nur Schüler dieser Klassen
    if (kl.length && optionen.klassenIds && !meineKlasse) continue;
    const art = (ARTEN as readonly string[]).includes(z.art) ? (z.art as Art) : "Sonstiges";
    liste.push({
      id: String(z.id),
      quelle: "admin",
      dbId: z.id,
      fach: z.fach,
      fachName: f?.name ?? namen.get(z.fach) ?? z.fach,
      art,
      titel: z.titel,
      datum: z.datum,
      notiz: z.notiz,
      themenSlugs: z.themen,
      themen: aufloesen(z.fach, z.themen),
      kursId: z.kursId,
      eigen,
      klassen: kl,
    });
  }

  return liste.sort((a, b) => (a.datum !== b.datum ? (a.datum < b.datum ? -1 : 1) : a.titel.localeCompare(b.titel, "de")));
}

/**
 * Prüfungen aus der Datenbank samt Klassen – pro Anfrage einmal (Kopfzeile und Seite brauchen sie beide).
 * Prüfungen aus Demo-Kursen nur für die Demo selbst (dort sind kursIds gesetzt → mitDemo).
 */
const pruefungZeilen = cache(async (mitDemo: boolean, nutzerId: string | null) => {
  // Prüfungen aus Demo-Kursen nur für die Demo selbst (dort sind kursIds gesetzt).
  // Eigene Prüfungen (nur_fuer) nur für diese eine Person – auch auchUnsichtbare (Admin) ändert daran nichts.
  const zeilen = await db
    .select()
    .from(pruefung)
    .where(
      and(
        nutzerId ? or(isNull(pruefung.nurFuer), eq(pruefung.nurFuer, nutzerId)) : isNull(pruefung.nurFuer),
        mitDemo ? undefined : sql`not exists (select 1 from kurs k where k.id = ${pruefung.kursId} and k.demo_welt is not null)`,
      ),
    )
    .orderBy(asc(pruefung.datum));
  const klassenVon = await klassenDerPruefungen(zeilen.map((z) => z.id));
  return { zeilen, klassenVon };
});

/** Klassen je Prüfung (nur Prüfungen mit Klassen-Auswahl kommen vor) */
export async function klassenDerPruefungen(ids: number[]): Promise<Map<number, { id: number; name: string; art: string }[]>> {
  const aus = new Map<number, { id: number; name: string; art: string }[]>();
  if (!ids.length) return aus;
  const zeilen = await db
    .select({ pruefungId: pruefungKlasse.pruefungId, id: klasse.id, name: klasse.name, art: klasse.art })
    .from(pruefungKlasse)
    .innerJoin(klasse, eq(klasse.id, pruefungKlasse.klasseId))
    .where(inArray(pruefungKlasse.pruefungId, ids))
    .orderBy(asc(klasse.name));
  for (const z of zeilen) aus.set(z.pruefungId, [...(aus.get(z.pruefungId) ?? []), { id: z.id, name: z.name, art: z.art }]);
  return aus;
}

/** Klassen einer Prüfung setzen (leere Liste = für alle). Die Aufruferin prüft, welche Klassen erlaubt sind. */
export async function pruefungKlassenSetzen(pruefungId: number, klassenIds: number[]) {
  await db.delete(pruefungKlasse).where(eq(pruefungKlasse.pruefungId, pruefungId));
  const ids = [...new Set(klassenIds)];
  if (ids.length) await db.insert(pruefungKlasse).values(ids.map((klasseId) => ({ pruefungId, klasseId })));
}

/** Eigene Prüfung lesen (nur die der Person selbst) – zum Bearbeiten */
export async function eigenePruefungLesen(nutzerId: string, id: number) {
  const [p] = await db
    .select()
    .from(pruefung)
    .where(and(eq(pruefung.id, id), eq(pruefung.nurFuer, nutzerId)));
  return p ?? null;
}

/** Wie viele eigene Prüfungen die Person hat (Obergrenze beim Anlegen) */
export async function eigenePruefungenZaehlen(nutzerId: string) {
  const [z] = await db.select({ n: sql<number>`count(*)::int` }).from(pruefung).where(eq(pruefung.nurFuer, nutzerId));
  return z?.n ?? 0;
}

/** Teilt in kommende (ab heute, nächste zuerst) und frühere (neueste zuerst). */
export function aufteilen(liste: Pruefung[]): { kommend: Pruefung[]; frueher: Pruefung[] } {
  const heute = heuteInWien();
  return {
    kommend: liste.filter((p) => p.datum >= heute),
    frueher: liste.filter((p) => p.datum < heute).reverse(),
  };
}

export async function pruefungLesen(id: string, optionen: Optionen = {}): Promise<Pruefung | null> {
  return (await pruefungenLesen(optionen)).find((p) => p.id === id) ?? null;
}

/** "heute", "morgen", "in 5 Tagen", "vor 3 Tagen" */
export function abstandText(datum: string): string {
  const heute = new Date(heuteInWien() + "T00:00:00Z").getTime();
  const tag = new Date(datum + "T00:00:00Z").getTime();
  const tage = Math.round((tag - heute) / 86_400_000);
  if (tage === 0) return "heute";
  if (tage === 1) return "morgen";
  if (tage === -1) return "gestern";
  return tage > 0 ? `in ${tage} Tagen` : `vor ${-tage} Tagen`;
}
