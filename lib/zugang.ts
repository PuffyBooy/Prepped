import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { kursLehrkraft, kursThema, stoffThema, themaInfo } from "@/lib/db/schema";
import { kursIdsDesSchuelers } from "@/lib/kurse";
import { gruppenIdsDerPerson } from "@/lib/gruppen";
import { klassenDesSchuelers } from "@/lib/klassen";
import { parallelGeteilteThemen } from "@/lib/teilen";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Wer welchen Stoff sieht:
 * - Admin und Lehrkräfte: alles (Lehrkräfte brauchen den Überblick, um Stoff zuzuweisen) – außer Stoff einer Gruppe.
 * - Stoff einer Gruppe (Etappe 4, Schüler-Upload: thema_info.klasse_id): nur die Mitglieder dieser Gruppe und der Admin,
 *   auch keine anderen Lehrkräfte. Das gilt vor allen anderen Regeln.
 *   Etappe 5 (Schalter teilen, lib/teilen.ts): hat der Gruppen-Admin das Thema für die Parallelgruppen freigegeben
 *   (thema_info.teilen = "parallel"), lesen es auch die Mitglieder der Gruppen und Klassen derselben Schule und Stufe.
 * - Schüler:
 *   - allgemeiner Stoff (gehört niemandem): der ihrer Schulstufe und aller Stufen davor; Stoff ohne Stufe sieht jeder.
 *     Wer in keiner Klasse mit Stufe ist, sieht allen allgemeinen Stoff.
 *   - Stoff einer Lehrkraft: nur, wenn er einem ihrer Kurse zugewiesen ist (oder „für alle“ freigegeben).
 *   - Zuweisen von allgemeinem Stoff an einen Kurs schränkt nichts ein – es markiert ihn nur als „Im Unterricht“.
 */
export type Zugang = {
  themaErlaubt: (themaId: string) => boolean;
  kursIds: Set<number> | null;
  /** Klassen der Person (nur Schüler, sonst null) – für Prüfungen, die nur für bestimmte Klassen gelten */
  klassenIds: Set<number> | null;
  /** höchste Schulstufe der eigenen Klassen (nur Schüler) */
  stufe: number | null;
  /** Gruppen der Person (alle Rollen): Prüfungen, die nur für Gruppen gelten, sehen nur deren Mitglieder */
  gruppenIds: Set<number>;
  /** Themen, die einem der eigenen Kurse zugewiesen sind („Im Unterricht“) */
  imUnterricht: Set<string>;
  /** Stufe eines Themas (allgemeiner Stoff), sonst null */
  themaStufe: (themaId: string) => number | null;
};

export const zugangLesen = cache(async (nutzer: AktuellerNutzer | null): Promise<Zugang> => {
  if (nutzer?.demo) return demoZugang(nutzer);
  const infos = await db.select().from(themaInfo);
  const stufeVon = new Map(infos.filter((i) => i.stufe !== null && !i.besitzerId).map((i) => [i.themaId, i.stufe as number]));
  const themaStufe = (id: string) => stufeVon.get(id) ?? null;
  const gruppenIds = new Set(nutzer ? await gruppenIdsDerPerson(nutzer.id) : []);
  // Stoff einer Gruppe: themaId → Gruppe (der Admin sieht ihn wie alles andere)
  const gruppeVon = new Map(infos.filter((i) => i.klasseId !== null).map((i) => [i.themaId, i.klasseId as number]));
  // Etappe 5: von einer Parallelgruppe freigegeben (nur lesen – Bearbeiten hängt weiter an der Mitgliedschaft)
  const parallel = nutzer && nutzer.rolle !== "admin" ? await parallelGeteilteThemen(nutzer, infos) : new Set<string>();
  const gruppeErlaubt = (id: string) => {
    const g = gruppeVon.get(id);
    return g === undefined ? null : gruppenIds.has(g) || parallel.has(id);
  };
  if (nutzer?.rolle === "admin") return { themaErlaubt: () => true, kursIds: null, klassenIds: null, gruppenIds, stufe: null, imUnterricht: new Set(), themaStufe };
  if (!nutzer || nutzer.rolle !== "mitglied") return { themaErlaubt: (id) => gruppeErlaubt(id) ?? true, kursIds: null, klassenIds: null, gruppenIds, stufe: null, imUnterricht: new Set(), themaStufe };
  const [kursIds, zuweisungen, klassen] = await Promise.all([
    kursIdsDesSchuelers(nutzer.id),
    db.select({ themaId: kursThema.themaId, kursId: kursThema.kursId }).from(kursThema),
    klassenDesSchuelers(nutzer.id),
  ]);
  const meine = new Set(kursIds);
  const stufen = klassen.map((k) => k.stufe).filter((s): s is number => s !== null);
  const meineStufe = stufen.length ? Math.max(...stufen) : null;
  const fuerAlle = new Set(infos.filter((i) => i.fuerAlle).map((i) => i.themaId));
  const mitBesitzer = new Set(infos.filter((i) => i.besitzerId).map((i) => i.themaId));
  const erlaubt = new Set(zuweisungen.filter((z) => meine.has(z.kursId)).map((z) => z.themaId));
  return {
    themaErlaubt: (id) => {
      const g = gruppeErlaubt(id);
      if (g !== null) return g;
      if (fuerAlle.has(id) || erlaubt.has(id)) return true;
      if (mitBesitzer.has(id)) return false;
      const st = stufeVon.get(id);
      return st === undefined || meineStufe === null || st <= meineStufe;
    },
    kursIds: meine,
    klassenIds: new Set(klassen.map((k) => k.id)),
    gruppenIds,
    stufe: meineStufe,
    imUnterricht: erlaubt,
    themaStufe,
  };
});

/** Optionen für die Inhalts-Funktionen (faecherLesen, themaLesen, bereichLesen, pruefungenLesen) */
export async function inhaltOptionen(nutzer: AktuellerNutzer | null) {
  const z = await zugangLesen(nutzer);
  return {
    auchUnsichtbare: nutzer?.rolle === "admin" && !nutzer.demo,
    zugang: z.themaErlaubt,
    kursIds: z.kursIds,
    klassenIds: z.klassenIds,
    gruppenIds: z.gruppenIds,
    nurKurse: Boolean(nutzer?.demo),
    // eigene Prüfungen (lib/pruefungen.ts) nur für die Person selbst – nicht beim „Ansehen als“ und nicht in der Demo
    nutzerId: nutzer && !nutzer.ansichtVon && !nutzer.demo ? nutzer.id : null,
  };
}

/**
 * Demo (anonyme Besucher): nur der allgemeine Stoff aus dem Ordner inhalte/ – nichts, was eine Lehrkraft selbst
 * angelegt hat oder was jemandem gehört – und nur Prüfungen der eigenen Demo-Kurse.
 */
export function demoThemaErlaubtAus(infos: { themaId: string; besitzerId: string | null }[], dbThemen: { fach: string; slug: string }[]) {
  const gesperrt = new Set([...infos.filter((i) => i.besitzerId).map((i) => i.themaId), ...dbThemen.map((t) => `${t.fach}/${t.slug}`)]);
  return (id: string) => !gesperrt.has(id);
}

async function demoZugang(nutzer: AktuellerNutzer): Promise<Zugang> {
  const [infos, dbThemen, kursIds, klassen] = await Promise.all([
    db.select({ themaId: themaInfo.themaId, besitzerId: themaInfo.besitzerId }).from(themaInfo),
    db.select({ fach: stoffThema.fach, slug: stoffThema.slug }).from(stoffThema),
    nutzer.rolle === "mitglied"
      ? kursIdsDesSchuelers(nutzer.id)
      : db
          .select({ id: kursLehrkraft.kursId })
          .from(kursLehrkraft)
          .where(eq(kursLehrkraft.userId, nutzer.id))
          .then((z) => z.map((x) => x.id)),
    nutzer.rolle === "mitglied" ? klassenDesSchuelers(nutzer.id) : Promise.resolve(null),
  ]);
  const zuweisungen = kursIds.length ? await db.select({ themaId: kursThema.themaId, kursId: kursThema.kursId }).from(kursThema) : [];
  const meine = new Set(kursIds);
  return {
    themaErlaubt: demoThemaErlaubtAus(infos, dbThemen),
    kursIds: meine,
    klassenIds: klassen ? new Set(klassen.map((k) => k.id)) : null,
    gruppenIds: new Set(),
    stufe: 7,
    imUnterricht: new Set(zuweisungen.filter((z) => meine.has(z.kursId)).map((z) => z.themaId)),
    themaStufe: () => null,
  };
}
