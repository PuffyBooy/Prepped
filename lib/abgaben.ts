import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { and, asc, desc, eq, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { abgabe, abgabeDatei, abgabeFrage, abgabeKommentar, aufgabenblatt, klasse, klassenMitglied, user } from "@/lib/db/schema";
import { endung, UPLOAD_ORDNER } from "@/lib/mitschriften";
import { dateiInhaltPasst, FALSCHER_INHALT } from "@/lib/dateipruefung";
import { aufPlatte, nameGueltig, neueDatei, UploadFehler, verschieben, zuGrossText } from "@/lib/hochladen";
import { maxDateiMb } from "@/lib/material-einstellungen";
import { darfKlasse } from "@/lib/klassen";
import { darfKurs, kursIdsDesSchuelers, kursLesen, kursSchueler } from "@/lib/kurse";
import { fachNamen } from "@/lib/inhalte";
import type { AktuellerNutzer } from "@/lib/session";
import { alleBeispielIds, aufgabenZerlegen, bonusVerdient, bonusZerlegen, noetigeAnzahl, type Beispiel, type BonusGruppe } from "@/lib/aufgaben-parser";

/**
 * Aufgabenblätter und Abgaben ("Hausübung abhaken").
 * Schüler haken ab, welche Beispiele sie gerechnet haben, und können zu einem Beispiel eine Frage stellen.
 * Die Lehrkraft der Klasse sieht, wer wie viel hat, und die Fragen gesammelt.
 * Rechte werden in den Server-Funktionen geprüft (darfKlasse bzw. istSchuelerDerKlasse).
 */

export type Blatt = typeof aufgabenblatt.$inferSelect;
export type BlattDaten = {
  titel: string;
  eingabe: string;
  frist: Date | null;
  nachFrist: "verspaetet" | "sperren";
  schwelle: number;
  dateiAbgabe?: boolean;
  /** freiwillige Beispiele mit Belohnung (z. B. „Plus“) – zählen nicht zur Schwelle */
  bonus?: { belohnung: string; eingabe: string }[];
};
export type Stand = { erledigt: number; noetig: number; gesamt: number; erfuellt: boolean };

export const MAX_FRAGE = 500;
export const MAX_KOMMENTAR = 1000;

export function standBerechnen(erledigt: number, gesamt: number, schwelle: number): Stand {
  const noetig = noetigeAnzahl(gesamt, schwelle);
  return { erledigt, noetig, gesamt, erfuellt: erledigt >= noetig };
}

/** Ist die Frist vorbei? */
export function fristVorbei(blatt: Pick<Blatt, "frist">, jetzt = new Date()) {
  return Boolean(blatt.frist && jetzt > blatt.frist);
}

/** Darf man (noch) abhaken? Nach der Frist nur, wenn die Lehrkraft "verspätet erlauben" gewählt hat. */
export function abhakenErlaubt(blatt: Pick<Blatt, "frist" | "nachFrist">, jetzt = new Date()) {
  return !fristVorbei(blatt, jetzt) || blatt.nachFrist !== "sperren";
}

function beispieleAus(eingabe: string, bonusRoh: BlattDaten["bonus"] = []): { beispiele: Beispiel[]; bonus: BonusGruppe[]; fehler?: string } {
  const z = aufgabenZerlegen(eingabe);
  if (!z.beispiele.length) return { beispiele: [], bonus: [], fehler: "In der Eingabe wurde kein Beispiel erkannt (z. B. „2.16a-d 2.18 3.1-3.4“)." };
  if (z.unbekannt.length) return { beispiele: [], bonus: [], fehler: `Nicht verstanden: „${z.unbekannt.slice(0, 5).join("“, „")}“.` };
  const b = bonusZerlegen(bonusRoh, z.beispiele.map((x) => x.id));
  if (b.fehler) return { beispiele: [], bonus: [], fehler: b.fehler };
  return { beispiele: z.beispiele, bonus: b.gruppen };
}

/** Neues Blatt für einen Kurs (oder – wie früher – direkt für eine Klasse). */
export async function blattAnlegen(
  ziel: { kursId: number } | { klasseId: number },
  von: string,
  d: BlattDaten,
): Promise<{ ok: true; id: number } | { ok: false; text: string }> {
  const { beispiele, bonus, fehler } = beispieleAus(d.eingabe, d.bonus);
  if (fehler) return { ok: false, text: fehler };
  const [neu] = await db
    .insert(aufgabenblatt)
    .values({
      ...ziel,
      titel: d.titel,
      eingabe: d.eingabe,
      beispiele,
      bonus,
      frist: d.frist,
      nachFrist: d.nachFrist,
      schwelle: d.schwelle,
      dateiAbgabe: d.dateiAbgabe ?? false,
      erstelltVon: von,
    })
    .returning({ id: aufgabenblatt.id });
  return { ok: true, id: neu.id };
}

/** Blatt ändern. Abgehakte Beispiele, die es danach nicht mehr gibt, werden entfernt. */
export async function blattAendern(blattId: number, d: BlattDaten): Promise<{ ok: boolean; text: string }> {
  const { beispiele, bonus, fehler } = beispieleAus(d.eingabe, d.bonus);
  if (fehler) return { ok: false, text: fehler };
  const ids = alleBeispielIds({ beispiele, bonus });
  await db.transaction(async (tx) => {
    await tx
      .update(aufgabenblatt)
      .set({ titel: d.titel, eingabe: d.eingabe, beispiele, bonus, frist: d.frist, nachFrist: d.nachFrist, schwelle: d.schwelle, dateiAbgabe: d.dateiAbgabe ?? false })
      .where(eq(aufgabenblatt.id, blattId));
    await tx.delete(abgabe).where(and(eq(abgabe.blattId, blattId), notInArray(abgabe.beispiel, ids)));
    await tx.delete(abgabeFrage).where(and(eq(abgabeFrage.blattId, blattId), notInArray(abgabeFrage.beispiel, ids)));
  });
  return { ok: true, text: "Gespeichert." };
}

export async function blattLoeschen(blattId: number) {
  await db.delete(aufgabenblatt).where(eq(aufgabenblatt.id, blattId));
}

export async function blattLesen(blattId: number): Promise<Blatt | null> {
  const [b] = await db.select().from(aufgabenblatt).where(eq(aufgabenblatt.id, blattId));
  return b ?? null;
}

export async function blaetterDerKlasse(klasseId: number): Promise<Blatt[]> {
  return db
    .select()
    .from(aufgabenblatt)
    .where(eq(aufgabenblatt.klasseId, klasseId))
    .orderBy(sql`${aufgabenblatt.frist} desc nulls first`, desc(aufgabenblatt.erstelltAm));
}

export async function blaetterDesKurses(kursId: number): Promise<Blatt[]> {
  return db
    .select()
    .from(aufgabenblatt)
    .where(eq(aufgabenblatt.kursId, kursId))
    .orderBy(sql`${aufgabenblatt.frist} desc nulls first`, desc(aufgabenblatt.erstelltAm));
}

/** Schüler eines Blatts: alle Schüler der Klassen seines Kurses (bzw. seiner Klasse bei älteren Blättern) */
async function schuelerDesBlatts(blatt: Pick<Blatt, "kursId" | "klasseId">) {
  if (blatt.kursId) return (await kursSchueler(blatt.kursId)).map(({ userId, name }) => ({ userId, name }));
  return blatt.klasseId ? schuelerDerKlasse(blatt.klasseId) : [];
}

/** Gehört dieses Blatt zu einem Kurs/einer Klasse, in der die Person Schüler ist? */
export async function darfBlattSehen(userId: string, blatt: Pick<Blatt, "kursId" | "klasseId">) {
  if (blatt.kursId) return (await kursIdsDesSchuelers(userId)).includes(blatt.kursId);
  return blatt.klasseId ? istSchuelerDerKlasse(userId, blatt.klasseId) : false;
}

/** Darf diese Lehrkraft das Blatt verwalten? */
export async function darfBlatt(nutzer: AktuellerNutzer, blatt: Pick<Blatt, "kursId" | "klasseId">) {
  if (blatt.kursId) return darfKurs(nutzer, blatt.kursId);
  return blatt.klasseId ? darfKlasse(nutzer, blatt.klasseId) : nutzer.rolle === "admin";
}

/** Wohin das Blatt gehört, als Text („Mathematik 8a“ bzw. Klassenname) */
export async function blattOrt(blatt: Pick<Blatt, "kursId" | "klasseId">) {
  if (blatt.kursId) return (await kursLesen(blatt.kursId, await fachNamen()))?.anzeige ?? "";
  if (!blatt.klasseId) return "";
  const [k] = await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, blatt.klasseId));
  return k?.name ?? "";
}

async function schuelerDerKlasse(klasseId: number) {
  return db
    .select({ userId: user.id, name: sql<string>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})` })
    .from(klassenMitglied)
    .innerJoin(user, eq(user.id, klassenMitglied.userId))
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.rolle, "schueler")))
    .orderBy(asc(user.username));
}

export async function istSchuelerDerKlasse(userId: string, klasseId: number) {
  const [m] = await db
    .select({ rolle: klassenMitglied.rolle })
    .from(klassenMitglied)
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
  return m?.rolle === "schueler";
}

/* ---------------------------- Lehrkraft ---------------------------- */

export type SchuelerZeile = {
  userId: string;
  name: string;
  erledigt: Map<string, { verspaetet: boolean }>;
  /** abgehakte Bonus-Beispiele */
  bonusErledigt: Map<string, { verspaetet: boolean }>;
  /** verdiente Belohnungen (z. B. ["Plus"]) */
  bonus: string[];
  fragen: Map<string, { text: string; beantwortet: boolean }>;
  kommentar: string | null;
  stand: Stand;
};

/** Ein Blatt aus Sicht der Lehrkraft: alle Schüler mit ihren Häkchen, Fragen und Kommentaren. */
export async function blattUebersicht(blatt: Blatt) {
  const schueler = await schuelerDesBlatts(blatt);
  const [haken, fragen, kommentare] = await Promise.all([
    db.select().from(abgabe).where(eq(abgabe.blattId, blatt.id)),
    db.select().from(abgabeFrage).where(eq(abgabeFrage.blattId, blatt.id)),
    db.select().from(abgabeKommentar).where(eq(abgabeKommentar.blattId, blatt.id)),
  ]);
  const gueltig = new Set(blatt.beispiele.map((b) => b.id));
  const bonusIds = new Set(blatt.bonus.flatMap((g) => g.beispiele.map((b) => b.id)));
  const alle = new Set(alleBeispielIds(blatt));
  const zeilen: SchuelerZeile[] = schueler.map((s) => {
    const meine = haken.filter((h) => h.userId === s.userId);
    const erledigt = new Map(meine.filter((h) => gueltig.has(h.beispiel)).map((h) => [h.beispiel, { verspaetet: h.verspaetet }]));
    const bonusErledigt = new Map(meine.filter((h) => bonusIds.has(h.beispiel)).map((h) => [h.beispiel, { verspaetet: h.verspaetet }]));
    return {
      userId: s.userId,
      name: s.name,
      erledigt,
      bonusErledigt,
      bonus: bonusVerdient(blatt.bonus, (id) => bonusErledigt.has(id)),
      fragen: new Map(fragen.filter((f) => f.userId === s.userId && alle.has(f.beispiel)).map((f) => [f.beispiel, { text: f.text, beantwortet: f.beantwortet }])),
      kommentar: kommentare.find((k) => k.userId === s.userId)?.text ?? null,
      stand: standBerechnen(erledigt.size, blatt.beispiele.length, blatt.schwelle),
    };
  });

  // Fragen nach Beispiel gruppiert, die meistgefragten zuerst
  const namen = new Map(schueler.map((s) => [s.userId, s.name]));
  const gruppen = new Map<string, { userId: string; name: string; text: string; beantwortet: boolean }[]>();
  for (const f of fragen) {
    if (!namen.has(f.userId) || !alle.has(f.beispiel)) continue;
    gruppen.set(f.beispiel, [...(gruppen.get(f.beispiel) ?? []), { userId: f.userId, name: namen.get(f.userId)!, text: f.text, beantwortet: f.beantwortet }]);
  }
  const reihenfolge = new Map([...alle].map((id, i) => [id, i]));
  const fragenNachBeispiel = [...gruppen.entries()]
    .map(([beispiel, liste]) => ({ beispiel, liste, offen: liste.filter((x) => !x.beantwortet).length }))
    .sort((a, b) => b.offen - a.offen || b.liste.length - a.liste.length || reihenfolge.get(a.beispiel)! - reihenfolge.get(b.beispiel)!);

  // wie viele haben welches Beispiel
  const proBeispiel = new Map([...alle].map((id) => [id, zeilen.filter((z) => z.erledigt.has(id) || z.bonusErledigt.has(id)).length]));

  return { zeilen, fragenNachBeispiel, proBeispiel };
}

/** Ganze Klasse bzw. ganzer Kurs: Schüler × Blätter mit dem Stand. */
export async function klassenUebersicht(klasseId: number) {
  return uebersicht(await schuelerDerKlasse(klasseId), await blaetterDerKlasse(klasseId));
}

export async function kursUebersicht(kursId: number) {
  return uebersicht(
    (await kursSchueler(kursId)).map(({ userId, name }) => ({ userId, name })),
    (await blaetterDesKurses(kursId)).filter((b) => !b.archiviert),
  );
}

async function uebersicht(schueler: { userId: string; name: string }[], blaetter: Blatt[]) {
  const zaehler = blaetter.length
    ? await db
        .select({ blattId: abgabe.blattId, userId: abgabe.userId, beispiel: abgabe.beispiel })
        .from(abgabe)
        .where(inArray(abgabe.blattId, blaetter.map((b) => b.id)))
    : [];
  const zellen = new Map<string, number>();
  const bonusHaken = new Set<string>();
  for (const b of blaetter) {
    const gueltig = new Set(b.beispiele.map((x) => x.id));
    for (const z of zaehler) {
      if (z.blattId !== b.id) continue;
      if (gueltig.has(z.beispiel)) zellen.set(`${b.id}:${z.userId}`, (zellen.get(`${b.id}:${z.userId}`) ?? 0) + 1);
      else bonusHaken.add(`${b.id}:${z.userId}:${z.beispiel}`);
    }
  }
  return {
    schueler,
    blaetter,
    stand: (blattId: number, userId: string) => {
      const b = blaetter.find((x) => x.id === blattId)!;
      return standBerechnen(zellen.get(`${blattId}:${userId}`) ?? 0, b.beispiele.length, b.schwelle);
    },
    /** verdiente Belohnungen (Bonus-Stufen ganz abgehakt) */
    bonus: (blattId: number, userId: string) => {
      const b = blaetter.find((x) => x.id === blattId)!;
      return bonusVerdient(b.bonus, (id) => bonusHaken.has(`${blattId}:${userId}:${id}`));
    },
  };
}

export async function frageBeantwortetSetzen(blattId: number, userId: string, beispiel: string, wert: boolean) {
  await db
    .update(abgabeFrage)
    .set({ beantwortet: wert })
    .where(and(eq(abgabeFrage.blattId, blattId), eq(abgabeFrage.userId, userId), eq(abgabeFrage.beispiel, beispiel)));
}

/** CSV für Excel (Strichpunkt, weil Excel auf Deutsch das erwartet). */
export async function blattCsv(blatt: Blatt) {
  const { zeilen } = await blattUebersicht(blatt);
  const zelle = (s: string) => (/[;"\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s);
  const bonusBsp = blatt.bonus.flatMap((g) => g.beispiele.map((b) => ({ id: b.id, belohnung: g.belohnung })));
  const kreuz = (e?: { verspaetet: boolean }) => (e ? (e.verspaetet ? "x (verspätet)" : "x") : "");
  const kopf = ["Schüler", ...blatt.beispiele.map((b) => b.id), ...bonusBsp.map((b) => `${b.id} (Bonus ${b.belohnung})`), "Erledigt", "Nötig", "Erfüllt", ...(bonusBsp.length ? ["Bonus"] : []), "Kommentar"];
  const daten = zeilen.map((z) => [
    z.name,
    ...blatt.beispiele.map((b) => kreuz(z.erledigt.get(b.id))),
    ...bonusBsp.map((b) => kreuz(z.bonusErledigt.get(b.id))),
    String(z.stand.erledigt),
    String(z.stand.noetig),
    z.stand.erfuellt ? "ja" : "nein",
    ...(bonusBsp.length ? [z.bonus.join(", ")] : []),
    z.kommentar ?? "",
  ]);
  return "﻿" + [kopf, ...daten].map((r) => r.map(zelle).join(";")).join("\r\n");
}

/* ----------------------------- Schüler ----------------------------- */

/** Alle (nicht archivierten) Blätter aus meinen Kursen und Klassen, mit meinem Stand. */
/** Blätter dieser Person mit ihrem Stand (ohne Kurs-/Klassennamen) – pro Anfrage einmal (Kopfzeile, Postfach, Seite) */
const meineBlaetterRoh = cache(async (userId: string) => {
  const [kursIds, klassen] = await Promise.all([
    kursIdsDesSchuelers(userId),
    db
      .select({ id: klassenMitglied.klasseId })
      .from(klassenMitglied)
      .where(and(eq(klassenMitglied.userId, userId), eq(klassenMitglied.rolle, "schueler"))),
  ]);
  const klassenIds = klassen.map((k) => k.id);
  const bed = [
    kursIds.length ? inArray(aufgabenblatt.kursId, kursIds) : undefined,
    klassenIds.length ? and(isNull(aufgabenblatt.kursId), inArray(aufgabenblatt.klasseId, klassenIds)) : undefined,
  ].filter(Boolean);
  if (!bed.length) return [] as { blatt: Blatt; stand: Stand; bonus: string[]; abgehakt: string[] }[];
  const blaetter = await db
    .select()
    .from(aufgabenblatt)
    .where(and(eq(aufgabenblatt.archiviert, false), or(...bed)))
    .orderBy(sql`${aufgabenblatt.frist} asc nulls last`, desc(aufgabenblatt.erstelltAm));
  const haken = blaetter.length
    ? await db
        .select({ blattId: abgabe.blattId, beispiel: abgabe.beispiel })
        .from(abgabe)
        .where(and(eq(abgabe.userId, userId), inArray(abgabe.blattId, blaetter.map((b) => b.id))))
    : [];
  return blaetter.map((blatt) => {
    const gueltig = new Set(blatt.beispiele.map((b) => b.id));
    const meine = new Set(haken.filter((h) => h.blattId === blatt.id).map((h) => h.beispiel));
    const erledigt = [...meine].filter((id) => gueltig.has(id)).length;
    // abgehakt: alle eigenen Haken (Pflicht und Bonus), z. B. für die Karte im Tutor
    return { blatt, stand: standBerechnen(erledigt, blatt.beispiele.length, blatt.schwelle), bonus: bonusVerdient(blatt.bonus, (id) => meine.has(id)), abgehakt: [...meine] };
  });
});

export async function meineBlaetter(userId: string) {
  const liste = await meineBlaetterRoh(userId);
  // Kurs- bzw. Klassenname je Ort einmal, alle gleichzeitig
  const einzeln = new Map<string, (typeof liste)[number]["blatt"]>();
  for (const { blatt: b } of liste) if (!einzeln.has(`${b.kursId}:${b.klasseId}`)) einzeln.set(`${b.kursId}:${b.klasseId}`, b);
  const orte = new Map(await Promise.all([...einzeln].map(async ([schl, b]) => [schl, await blattOrt(b)] as const)));
  return liste.map((x) => ({ ...x, klasseName: orte.get(`${x.blatt.kursId}:${x.blatt.klasseId}`) ?? "" }));
}

/** Für die Zahl in der Leiste: Blätter, bei denen noch etwas fehlt und abhaken noch geht */
export async function offeneBlaetterAnzahl(userId: string) {
  return (await meineBlaetterRoh(userId)).filter((x) => !x.stand.erfuellt && abhakenErlaubt(x.blatt)).length;
}

/** Mein Stand bei einem Blatt (oder null, wenn ich nicht in der Klasse bin). */
export async function meinBlatt(userId: string, blattId: number) {
  const blatt = await blattLesen(blattId);
  if (!blatt || !(await darfBlattSehen(userId, blatt))) return null;
  const ort = await blattOrt(blatt);
  const [haken, fragen, kommentar] = await Promise.all([
    db.select().from(abgabe).where(and(eq(abgabe.blattId, blattId), eq(abgabe.userId, userId))),
    db.select().from(abgabeFrage).where(and(eq(abgabeFrage.blattId, blattId), eq(abgabeFrage.userId, userId))),
    db.select().from(abgabeKommentar).where(and(eq(abgabeKommentar.blattId, blattId), eq(abgabeKommentar.userId, userId))),
  ]);
  return {
    blatt,
    klasseName: ort,
    erledigt: Object.fromEntries(haken.map((h) => [h.beispiel, { verspaetet: h.verspaetet }])) as Record<string, { verspaetet: boolean }>,
    fragen: Object.fromEntries(fragen.map((f) => [f.beispiel, { text: f.text, beantwortet: f.beantwortet }])) as Record<
      string,
      { text: string; beantwortet: boolean }
    >,
    kommentar: kommentar[0]?.text ?? "",
  };
}

/** Beispiel abhaken oder den Haken wieder entfernen. */
export async function abgabeSetzen(userId: string, blatt: Blatt, beispiel: string, erledigt: boolean): Promise<{ ok: boolean; text?: string; verspaetet?: boolean }> {
  if (!alleBeispielIds(blatt).includes(beispiel)) return { ok: false, text: "Dieses Beispiel gibt es auf dem Blatt nicht." };
  if (!abhakenErlaubt(blatt)) return { ok: false, text: "Die Frist ist vorbei, das Blatt ist gesperrt." };
  if (erledigt) {
    const verspaetet = fristVorbei(blatt);
    await db.insert(abgabe).values({ blattId: blatt.id, userId, beispiel, verspaetet }).onConflictDoNothing();
    return { ok: true, verspaetet };
  }
  await db.delete(abgabe).where(and(eq(abgabe.blattId, blatt.id), eq(abgabe.userId, userId), eq(abgabe.beispiel, beispiel)));
  return { ok: true };
}

/** Frage zu einem Beispiel setzen (leerer Text = Frage zurückziehen). */
export async function frageSetzen(userId: string, blatt: Blatt, beispiel: string, text: string | null) {
  if (!alleBeispielIds(blatt).includes(beispiel)) return;
  if (text === null) {
    await db.delete(abgabeFrage).where(and(eq(abgabeFrage.blattId, blatt.id), eq(abgabeFrage.userId, userId), eq(abgabeFrage.beispiel, beispiel)));
    return;
  }
  const t = text.trim().slice(0, MAX_FRAGE);
  await db
    .insert(abgabeFrage)
    .values({ blattId: blatt.id, userId, beispiel, text: t })
    .onConflictDoUpdate({
      target: [abgabeFrage.blattId, abgabeFrage.userId, abgabeFrage.beispiel],
      set: { text: t, beantwortet: false, aktualisiertAm: new Date() },
    });
}

export async function kommentarSetzen(userId: string, blattId: number, text: string) {
  const t = text.trim().slice(0, MAX_KOMMENTAR);
  if (!t) {
    await db.delete(abgabeKommentar).where(and(eq(abgabeKommentar.blattId, blattId), eq(abgabeKommentar.userId, userId)));
    return;
  }
  await db
    .insert(abgabeKommentar)
    .values({ blattId, userId, text: t })
    .onConflictDoUpdate({ target: [abgabeKommentar.blattId, abgabeKommentar.userId], set: { text: t, aktualisiertAm: new Date() } });
}

/* ------------------------ Datei-/Foto-Abgabe ------------------------ */

// Größte Datei: pro Rolle im Admin (lib/material-einstellungen.ts maxDateiMb)
export const DATEI_MAX_PRO_BLATT = 10;
export const DATEI_TYPEN: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  pdf: "application/pdf",
};

const abgabenOrdner = () => path.join(UPLOAD_ORDNER, "abgaben");

export async function abgabeDateienDesBlatts(blattId: number) {
  return db.select().from(abgabeDatei).where(eq(abgabeDatei.blattId, blattId)).orderBy(abgabeDatei.erstelltAm);
}

export async function meineAbgabeDateien(blattId: number, userId: string) {
  return db
    .select({ id: abgabeDatei.id, dateiname: abgabeDatei.dateiname, groesse: abgabeDatei.groesse, erstelltAm: abgabeDatei.erstelltAm })
    .from(abgabeDatei)
    .where(and(eq(abgabeDatei.blattId, blattId), eq(abgabeDatei.userId, userId)))
    .orderBy(abgabeDatei.erstelltAm);
}

/**
 * Vor dem Hochladen (am Stück oder in Teilen, app/api/hochladen/…): Blatt sichtbar, Datei-Abgabe an, nicht gesperrt,
 * Dateiart und Anzahl passen. Liefert die größte erlaubte Datei.
 */
export async function abgabeDateiPruefen(ich: AktuellerNutzer, blattId: number | null, name: string) {
  const blatt = blattId ? await blattLesen(blattId) : null;
  if (!blatt || !(await darfBlattSehen(ich.id, blatt))) throw new UploadFehler(404, "Dieses Blatt gibt es für dich nicht.");
  if (!blatt.dateiAbgabe) throw new UploadFehler(400, "Bei diesem Blatt gibt es keine Datei-Abgabe.");
  if (!abhakenErlaubt(blatt)) throw new UploadFehler(400, "Die Frist ist vorbei, das Blatt ist gesperrt.");
  if (!nameGueltig(name)) throw new UploadFehler(400, "Ungültiger Dateiname.");
  if (!DATEI_TYPEN[endung(name)]) throw new UploadFehler(415, "Nur Fotos (JPG, PNG, HEIC, WebP) oder PDF.");
  if ((await meineAbgabeDateien(blatt.id, ich.id)).length >= DATEI_MAX_PRO_BLATT) throw new UploadFehler(400, `Höchstens ${DATEI_MAX_PRO_BLATT} Dateien pro Blatt.`);
  const mb = await maxDateiMb(ich.rolle);
  return { blattId: blatt.id, mb, bytes: mb * 1024 * 1024 };
}

/** Am Stück: Körper direkt auf die Platte (gezählt, nie ganz im Speicher), dann übernehmen */
export async function abgabeDateiAusStrom(ich: AktuellerNutzer, blattId: number, name: string, max: { mb: number; bytes: number }, koerper: ReadableStream<Uint8Array>, laenge?: number) {
  if (laenge && laenge > max.bytes) throw new UploadFehler(413, zuGrossText(max.mb));
  const pfad = await neueDatei();
  const groesse = await aufPlatte(koerper, pfad, max.bytes, { zuGross: zuGrossText(max.mb) });
  return abgabeDateiAusDatei(ich, blattId, name, pfad, groesse);
}

/** Fertige Datei auf der Platte (Strom oder alle Teile) prüfen und eintragen. Die Quelle ist danach weg. */
export async function abgabeDateiAusDatei(ich: AktuellerNutzer, blattId: number, name: string, quelle: string, groesse: number) {
  const ext = endung(name);
  try {
    if (groesse === 0) throw new UploadFehler(400, "Bitte eine Datei auswählen (diese ist leer).");
    // Inhalt prüfen, nicht nur die Endung (lib/dateipruefung.ts)
    if (!(await dateiInhaltPasst(ext, quelle).catch(() => false))) throw new UploadFehler(415, FALSCHER_INHALT);
  } catch (e) {
    await fs.rm(quelle, { force: true });
    throw e;
  }
  // eigener, zufälliger Name: nichts vom Original-Namen landet im Pfad
  const intern = `${randomUUID()}.${ext}`;
  await fs.mkdir(abgabenOrdner(), { recursive: true });
  const pfad = path.join(/*turbopackIgnore: true*/ abgabenOrdner(), intern);
  await verschieben(quelle, pfad);
  try {
    const [neu] = await db
      .insert(abgabeDatei)
      .values({ blattId, userId: ich.id, dateiname: name.slice(0, 200), datei: intern, groesse, typ: DATEI_TYPEN[ext] ?? "application/octet-stream" })
      .returning({ id: abgabeDatei.id });
    return neu.id;
  } catch (e) {
    await fs.rm(pfad, { force: true });
    throw e;
  }
}

export async function abgabeDateiLesen(id: number) {
  const [d] = await db.select().from(abgabeDatei).where(eq(abgabeDatei.id, id));
  return d ? { ...d, pfad: path.join(/*turbopackIgnore: true*/ abgabenOrdner(), path.basename(d.datei)) } : null;
}

export async function abgabeDateiLoeschen(id: number) {
  const [weg] = await db.delete(abgabeDatei).where(eq(abgabeDatei.id, id)).returning({ datei: abgabeDatei.datei });
  if (weg) await fs.rm(path.join(/*turbopackIgnore: true*/ abgabenOrdner(), path.basename(weg.datei)), { force: true });
}

/**
 * Dateien im Abgaben-Ordner, zu denen es keinen Datenbank-Eintrag mehr gibt (Blatt, Kurs, Klasse oder Konto
 * gelöscht – die Zeilen gehen per „cascade“ mit), älter als 1 Stunde → löschen.
 */
export async function verwaisteAbgabeDateienLoeschen() {
  let namen: string[];
  try {
    namen = await fs.readdir(abgabenOrdner());
  } catch {
    return 0;
  }
  if (!namen.length) return 0;
  const bekannt = new Set((await db.select({ datei: abgabeDatei.datei }).from(abgabeDatei)).map((d) => d.datei));
  let geloescht = 0;
  for (const n of namen) {
    if (bekannt.has(n)) continue;
    const pfad = path.join(/*turbopackIgnore: true*/ abgabenOrdner(), path.basename(n));
    const info = await fs.stat(pfad).catch(() => null);
    if (info && Date.now() - info.mtimeMs > 60 * 60 * 1000) {
      await fs.rm(pfad, { force: true });
      geloescht++;
    }
  }
  return geloescht;
}
