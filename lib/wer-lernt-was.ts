import "server-only";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { seitenaufruf, uebungsset, uebungsVersuch, user } from "@/lib/db/schema";
import { alsSystem } from "@/lib/db/rls";
import type { faecherLesen } from "@/lib/inhalte";
import type { ThemaInfo } from "@/lib/kurse";

/**
 * Etappe 5 · „Wer lernt was“ in der Gruppe (Schalter „wer_lernt_was“, components/WerLerntWas.tsx):
 * pro Mitglied die zuletzt geöffneten oder geübten Themen der letzten 7 Tage – NUR Thema und wann, keine Punkte,
 * keine Ergebnisse, keine Bereiche.
 *
 * Quellen (beide schon da): seitenaufruf (Lernseite geöffnet, thema_id = "fach/thema/bereich") und uebungs_versuch mit
 * uebungsset.themen (Übungsset gemacht, Themen als "fach/thema").
 *
 * Datenschutz:
 * - Nur Mitglieder der Gruppe sehen den Abschnitt (die Seite prüft das über lib/gruppen.ts: rolle). Erst danach liest
 *   diese Datei mit alsSystem() – die Tabellen haben RLS (jede Person sieht sonst nur ihre eigenen Zeilen).
 * - Nur wer im Konto „In meinen Gruppen zeigen, was ich lerne“ einschaltet (user.lernen_zeigen, Vorgabe aus), kommt vor.
 * - Nur Themen, die die ganze Gruppe sehen darf: Lernstoff DIESER Gruppe (thema_info.klasse_id) oder allgemeiner Stoff,
 *   der niemandem gehört bzw. „für alle“ freigegeben ist – und den auch die ansehende Person sieht (faecher mit ihren
 *   Rechten gelesen). Stoff aus Kursen einer Lehrkraft, Lernstoff anderer Gruppen (auch von Parallelgruppen geteilt)
 *   und unsichtbare Themen bleiben weg, damit nichts Privates anderer verraten wird.
 */

export const TAGE = 7;
export const PRO_PERSON = 3;

type Faecher = Awaited<ReturnType<typeof faecherLesen>>;

export type LernEintrag = { userId: string; name: string; themen: { id: string; titel: string; href: string; zuletzt: Date }[] };

/** Welche Themen dürfen hier gezeigt werden? themaId ("fach/thema") → Titel und Link */
export function gruppenThemen(faecher: Faecher, infos: Map<string, ThemaInfo>, klasseId: number) {
  const aus = new Map<string, { titel: string; href: string }>();
  for (const f of faecher)
    for (const t of f.themen) {
      if (!t.sichtbar) continue;
      const i = infos.get(t.id);
      const erlaubt = i?.klasseId != null ? i.klasseId === klasseId : !i || i.fuerAlle || !i.besitzerId;
      if (erlaubt) aus.set(t.id, { titel: t.titel, href: `/${f.slug}/${t.slug}` });
    }
  return aus;
}

/**
 * „Wer lernt was“ für eine Gruppe. mitglieder = Mitglieder der Gruppe (aus gruppeMitRechten), themen = gruppenThemen(…).
 * Neueste Aktivität zuerst, pro Person höchstens PRO_PERSON Themen (das jüngste zuerst).
 */
export async function werLerntWas(mitglieder: { userId: string; name: string }[], themen: Map<string, { titel: string; href: string }>): Promise<LernEintrag[]> {
  if (!mitglieder.length || !themen.size) return [];
  const ids = mitglieder.map((m) => m.userId);
  const zeigen = await db
    .select({ id: user.id })
    .from(user)
    .where(and(inArray(user.id, ids), eq(user.lernenZeigen, true)));
  const erlaubt = zeigen.map((z) => z.id);
  if (!erlaubt.length) return [];
  const seit = new Date(Date.now() - TAGE * 86_400_000);
  const themaAusBereich = sql<string>`split_part(${seitenaufruf.themaId}, '/', 1) || '/' || split_part(${seitenaufruf.themaId}, '/', 2)`;
  const setThema = sql<string>`jsonb_array_elements_text(${uebungsset.themen})`;

  const [geoeffnet, geuebt] = await alsSystem(() =>
    Promise.all([
      db
        .select({ userId: seitenaufruf.userId, thema: themaAusBereich, zuletzt: sql<Date>`max(${seitenaufruf.erstelltAm})`.mapWith(seitenaufruf.erstelltAm) })
        .from(seitenaufruf)
        .where(and(inArray(seitenaufruf.userId, erlaubt), gte(seitenaufruf.erstelltAm, seit)))
        .groupBy(seitenaufruf.userId, themaAusBereich),
      db
        .select({ userId: uebungsVersuch.userId, thema: setThema, zuletzt: sql<Date>`max(${uebungsVersuch.erstelltAm})`.mapWith(uebungsVersuch.erstelltAm) })
        .from(uebungsVersuch)
        .innerJoin(uebungsset, eq(uebungsset.id, uebungsVersuch.setId))
        .where(and(inArray(uebungsVersuch.userId, erlaubt), gte(uebungsVersuch.erstelltAm, seit)))
        .groupBy(uebungsVersuch.userId, setThema),
    ]),
  );

  // pro Person und Thema der jüngste Zeitpunkt
  const jePerson = new Map<string, Map<string, Date>>();
  for (const z of [...geoeffnet, ...geuebt]) {
    if (!z.userId || !themen.has(z.thema)) continue;
    const wann = new Date(z.zuletzt);
    const m = jePerson.get(z.userId) ?? new Map<string, Date>();
    if (!m.has(z.thema) || m.get(z.thema)! < wann) m.set(z.thema, wann);
    jePerson.set(z.userId, m);
  }

  const name = new Map(mitglieder.map((m) => [m.userId, m.name]));
  return [...jePerson.entries()]
    .map(([userId, m]) => ({
      userId,
      name: name.get(userId) ?? "",
      themen: [...m.entries()]
        .sort((a, b) => b[1].getTime() - a[1].getTime())
        .slice(0, PRO_PERSON)
        .map(([id, zuletzt]) => ({ id, ...themen.get(id)!, zuletzt })),
    }))
    .sort((a, b) => b.themen[0].zuletzt.getTime() - a.themen[0].zuletzt.getTime());
}

/** Konto: zeigt diese Person ihren Gruppen, was sie lernt? (user.lernen_zeigen, Vorgabe aus – erst nach Einschalten) */
export async function lernenZeigenLesen(userId: string): Promise<boolean> {
  const [z] = await db.select({ an: user.lernenZeigen }).from(user).where(eq(user.id, userId));
  return z?.an ?? false;
}
