import "server-only";
/**
 * „So legst du los“ für neue Lehrkräfte (Heute-Karte components/LosLegen.tsx, Streifen auf /unterricht):
 * 1 Kurs anlegen · 2 Schüler:innen einladen · 3 erstes Thema mit Lernseite · 4 Thema für einen Kurs freigeben.
 * Der Beispielkurs zählt nicht – seine Schüler:innen sind erfunden.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import type { KursKurz } from "@/lib/kurse";

/** Kennung in user.hinweise_gesehen, wenn die Karte ausgeblendet wurde (app/tour/aktionen.ts → hinweisGesehen) */
export const LOSLEGEN_HINWEIS = "loslegen";

export type LosStand = {
  /** echte Kurse (ohne Beispielkurs) mit Zahl der Schüler:innen, die meisten zuerst */
  kurse: { id: number; anzeige: string; schueler: number }[];
  /** Kurs-id des Beispielkurses (oder null) */
  beispielKursId: number | null;
  /** erstes eigenes Thema mit Lernseite (sonst das erste eigene Thema) */
  thema: { id: string; titel: string; seiten: number } | null;
  /** ein eigenes Thema, das für einen echten Kurs freigegeben ist */
  freigabe: { titel: string; kurs: string } | null;
  fertig: [boolean, boolean, boolean, boolean];
  /** Index des ersten offenen Schritts (4 = alles erledigt) */
  jetzt: number;
  offen: number;
};

const idListe = (ids: number[]) => sql.raw(`ARRAY[${ids.map((i) => Math.trunc(i)).join(",") || "0"}]::int[]`);

export async function losLegenStand(ichId: string, alleKurse: KursKurz[]): Promise<LosStand> {
  const ids = alleKurse.map((k) => k.id);
  const [beispiel, schueler, themen, zuweisung] = await Promise.all([
    db.execute<{ id: number }>(sql`select k.id from kurs k join demo_welt w on w.id = k.demo_welt
      where w.beispiel and w.lehrer_id = ${ichId} and k.id = any(${idListe(ids)})`),
    db.execute<{ kurs_id: number; n: number }>(sql`select kk.kurs_id, count(distinct m.user_id)::int as n from kurs_klasse kk
      join klassen_mitglied m on m.klasse_id = kk.klasse_id and m.rolle = 'schueler'
      where kk.kurs_id = any(${idListe(ids)}) group by kk.kurs_id`),
    db.execute<{ thema_id: string; titel: string | null; seiten: number }>(sql`select * from (select ti.thema_id, st.titel, st.erstellt_am,
        (select count(*)::int from stoff_seite s where s.thema_id = ti.thema_id) as seiten
      from thema_info ti left join stoff_thema st on st.fach || '/' || st.slug = ti.thema_id
      where ti.besitzer_id = ${ichId} and ti.klasse_id is null) t
      order by t.seiten > 0 desc, t.erstellt_am nulls last`),
    db.execute<{ thema_id: string; kurs_id: number }>(sql`select kt.thema_id, kt.kurs_id from kurs_thema kt
      join thema_info ti on ti.thema_id = kt.thema_id and ti.besitzer_id = ${ichId}
      where kt.kurs_id = any(${idListe(ids)}) order by kt.zugewiesen_am limit 20`),
  ]);
  const beispielKursId = beispiel.rows[0]?.id ?? null;
  const zahl = new Map(schueler.rows.map((z) => [Number(z.kurs_id), Number(z.n)]));
  const kurse = alleKurse
    .filter((k) => k.id !== beispielKursId)
    .map((k) => ({ id: k.id, anzeige: k.anzeige, schueler: zahl.get(k.id) ?? 0 }))
    .sort((a, b) => b.schueler - a.schueler);
  const titelVon = (id: string) => themen.rows.find((t) => t.thema_id === id)?.titel || id.split("/")[1] || id;
  const t = themen.rows[0];
  const thema = t ? { id: t.thema_id, titel: titelVon(t.thema_id), seiten: Number(t.seiten) } : null;
  const z = zuweisung.rows.find((x) => Number(x.kurs_id) !== beispielKursId);
  const freigabe = z ? { titel: titelVon(z.thema_id), kurs: kurse.find((k) => k.id === Number(z.kurs_id))?.anzeige ?? "deinen Kurs" } : null;
  const fertig: LosStand["fertig"] = [kurse.length > 0, kurse.some((k) => k.schueler > 0), Boolean(thema && thema.seiten > 0), Boolean(freigabe)];
  const jetzt = fertig.indexOf(false);
  return { kurse, beispielKursId, thema, freigabe, fertig, jetzt: jetzt < 0 ? 4 : jetzt, offen: fertig.filter((f) => !f).length };
}

/** Hat die Person die Karte ausgeblendet? */
export async function losLegenAusgeblendet(ichId: string) {
  const [z] = await db.select({ h: user.hinweiseGesehen }).from(user).where(eq(user.id, ichId));
  return !z || z.h.includes(LOSLEGEN_HINWEIS);
}

/** Untertitel auf „Heute“, solange die Karte offen ist */
export function losLegenUnter(s: LosStand) {
  if (s.offen === 4) return "Vier Schritte, dann ist deine erste Klasse drin.";
  return `Noch ${s.offen === 1 ? "ein Schritt" : `${s.offen} Schritte`}, dann sehen deine Schüler:innen ihre erste Lernseite.`;
}

/** Für „Heute“: Stand der Checkliste – oder null (Admin, Demo, ausgeblendet, alles erledigt) */
export async function losLegenFuer(ich: { id: string; rolle: string; demo?: unknown }, kurse: KursKurz[]): Promise<LosStand | null> {
  if (ich.rolle !== "lehrkraft" || ich.demo) return null;
  if (await losLegenAusgeblendet(ich.id)) return null;
  const s = await losLegenStand(ich.id, kurse);
  return s.offen ? s : null;
}
