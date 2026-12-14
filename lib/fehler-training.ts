import "server-only";
/**
 * Fehler-Training (Schalter „fehler_training“): Das Fehlerheft bekommt eine Wiederholungslogik nach Leitner – ohne KI,
 * für alle (auch unter 14). Spalten in `fehlerheft` (drizzle/0073_lernen_tiefer.sql): stufe 0–4, faellig_am, richtig_serie,
 * geuebt_am.
 *   - Neuer (oder wieder falscher) Eintrag: Stufe 0, sofort fällig (faellig_am = null).
 *   - Richtig geübt: Stufe +1, wieder fällig nach 1, 3, 7 bzw. 14 Tagen (ab Mitternacht in Wien).
 *   - Richtig auf Stufe 4: erledigt („gelernt“).
 *   - Falsch geübt: Stufe 0, morgen wieder; wie_oft +1 und die neue Antwort im selben Eintrag (keine Doppelten).
 * Mit KI: „Ähnliche Aufgaben üben“ baut aus offenen/fälligen Einträgen ein Übungsset (fokus „fehlertraining“ bzw.
 * „fehlertraining:<id>“ für einen Eintrag), gebaut von setBauen in lib/uebungen.ts wie alle Sets.
 * Alles läuft über die normale db (RLS: nur die Person selbst).
 */
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { blockSchema, type Block } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { fehlerheft, uebungsset } from "@/lib/db/schema";
import { FEHLERARTEN, fehlerartErkennen, istFehlerart } from "@/lib/fehlerarten";
import { NutzerFehler } from "@/lib/fehler";
import { datenAttribut, datenText } from "@/lib/ki-sicher";
import { themaLesen } from "@/lib/inhalte";
import type { AktuellerNutzer } from "@/lib/session";
import { heuteInWien, wienZuDate } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

/** Abstände der Leitner-Kästen: nach richtig auf Stufe 0, 1, 2, 3 kommt der Fehler nach so vielen Tagen wieder */
export const ABSTAENDE = [1, 3, 7, 14] as const;
/** höchste Stufe – richtig auf dieser Stufe = gelernt */
export const MAX_STUFE = ABSTAENDE.length;
/** fokus eines Übungssets „Ähnliche Aufgaben“ (mit „:<id>“ für einen einzelnen Eintrag) */
export const TRAINING_FOKUS = "fehlertraining";
/** wie viele Einträge höchstens in ein Training bzw. in ein KI-Set kommen */
const MAX_TRAINING = 30;
const MAX_KI_EINTRAEGE = 12;

/** Werte für einen neuen oder wieder falschen Eintrag (beim Eintragen ins Fehlerheft): von vorne, sofort fällig */
export const WIEDER_VON_VORNE = { stufe: 0, faelligAm: null, richtigSerie: 0 } as const;

/** Nächster Schritt nach Leitner (rein rechnerisch, ohne Datenbank) */
export function leitnerSchritt(stufe: number, richtig: boolean): { stufe: number; tage: number | null; gelernt: boolean } {
  const s = Math.min(MAX_STUFE, Math.max(0, Math.trunc(stufe) || 0));
  if (!richtig) return { stufe: 0, tage: 1, gelernt: false };
  if (s >= MAX_STUFE) return { stufe: MAX_STUFE, tage: null, gelernt: true };
  return { stufe: s + 1, tage: ABSTAENDE[s], gelernt: false };
}

/** Mitternacht (Wien) in `tage` Tagen – ab dann ist der Eintrag wieder fällig */
export function faelligIn(tage: number, jetzt = new Date()): Date {
  const [j, m, t] = heuteInWien(jetzt).split("-").map(Number);
  const tag = new Date(Date.UTC(j, m - 1, t + tage)).toISOString().slice(0, 10);
  return wienZuDate(`${tag}T00:00`) ?? new Date(jetzt.getTime() + tage * 86_400_000);
}

/** offen und fällig (faellig_am leer oder schon erreicht) */
const istFaellig = sql`(${fehlerheft.faelligAm} is null or ${fehlerheft.faelligAm} <= now())`;
/** Fach eines Eintrags: eigene Spalte, sonst aus dem Thema */
const fachSpalte = sql<string>`coalesce(${fehlerheft.fach}, split_part(coalesce(${fehlerheft.themaId}, ''), '/', 1))`;

export type TrainingEintrag = { id: number; block: Block; titel: string; stufe: number; wieOft: number; fehlerart: string | null; fach: string };

/** Die heute fälligen Fehler (älteste zuerst, sonst die häufigsten), optional nur eines Fachs */
export async function faelligeLesen(userId: string, fach: string | null = null): Promise<TrainingEintrag[]> {
  const zeilen = await db
    .select({ id: fehlerheft.id, block: fehlerheft.block, titel: fehlerheft.titel, stufe: fehlerheft.stufe, wieOft: fehlerheft.wieOft, fehlerart: fehlerheft.fehlerart, fach: fachSpalte })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, false), istFaellig, fach === null ? undefined : sql`${fachSpalte} = ${fach}`))
    .orderBy(sql`${fehlerheft.faelligAm} asc nulls first`, desc(fehlerheft.wieOft), asc(fehlerheft.id))
    .limit(MAX_TRAINING * 2);
  const liste: TrainingEintrag[] = [];
  for (const z of zeilen) {
    const g = blockSchema.safeParse(z.block);
    if (g.success) liste.push({ ...z, block: g.data });
    if (liste.length >= MAX_TRAINING) break;
  }
  return liste;
}

/** Stand für die Karte „Heute dran“: fällig heute, diese Woche gelernt, wann der nächste wieder kommt */
export async function trainingStand(userId: string): Promise<{ faellig: number; gelerntWoche: number; naechste: Date | null }> {
  const [z] = await db
    .select({
      faellig: sql<number>`count(*) filter (where not ${fehlerheft.erledigt} and ${istFaellig} and ${fehlerheft.block} is not null)::int`,
      // „diese Woche“ = seit Montag 0 Uhr in Wien; gelernt = im Training auf Stufe 4 richtig
      gelerntWoche: sql<number>`count(*) filter (where ${fehlerheft.erledigt} and ${fehlerheft.stufe} >= ${MAX_STUFE} and ${fehlerheft.geuebtAm} >= (date_trunc('week', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna'))::int`,
      naechste: sql<string | null>`min(${fehlerheft.faelligAm}) filter (where not ${fehlerheft.erledigt} and ${fehlerheft.faelligAm} > now())`,
    })
    .from(fehlerheft)
    .where(eq(fehlerheft.userId, userId));
  return { faellig: z?.faellig ?? 0, gelerntWoche: z?.gelerntWoche ?? 0, naechste: z?.naechste ? new Date(z.naechste) : null };
}

/** Nur die Zahl der heute fälligen Fehler (Startseite) */
export async function faelligZahl(userId: string): Promise<number> {
  return (await trainingStand(userId)).faellig;
}

/** Übungsarten, die sich selbst auswerten – nur die kommen als Kurz-Revanche auf die Startseite */
export const REVANCHE_TYPEN = ["quiz", "richtigfalsch", "lueckentext", "zuordnen", "reihenfolge", "rechnen", "fehlersuche", "vokabeln"] as const;

/**
 * Kurz-Revanche (Schalter „fehler_revanche“): genau EIN fälliger Fehler für die Startseite – dieselbe Leitner-Logik und
 * dieselben Spalten wie das Fehler-Training (auch wenn dessen Schalter aus ist). Ein Fehler kommt frühestens am Tag nach
 * dem Eintragen; höchstens eine Revanche pro Tag (heute schon etwas aus dem Fehlerheft geübt → keine).
 */
export async function revancheLesen(userId: string): Promise<TrainingEintrag | null> {
  const mitternacht = wienZuDate(`${heuteInWien()}T00:00`) ?? new Date();
  const [heuteGeuebt] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), sql`${fehlerheft.geuebtAm} >= ${mitternacht.toISOString()}::timestamptz`));
  if ((heuteGeuebt?.n ?? 0) > 0) return null;
  const typen = sql.join(
    REVANCHE_TYPEN.map((t) => sql`${t}`),
    sql`, `,
  );
  const zeilen = await db
    .select({ id: fehlerheft.id, block: fehlerheft.block, titel: fehlerheft.titel, stufe: fehlerheft.stufe, wieOft: fehlerheft.wieOft, fehlerart: fehlerheft.fehlerart, fach: fachSpalte })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, false), istFaellig, sql`${fehlerheft.block}->>'typ' in (${typen})`, sql`(${fehlerheft.faelligAm} is not null or ${fehlerheft.aktualisiertAm} < ${mitternacht.toISOString()}::timestamptz)`))
    .orderBy(sql`${fehlerheft.faelligAm} asc nulls last`, asc(fehlerheft.aktualisiertAm), asc(fehlerheft.id))
    .limit(10);
  for (const z of zeilen) {
    const g = blockSchema.safeParse(z.block);
    if (g.success) return { ...z, block: g.data };
  }
  return null;
}

export type TrainingAntwort = { frage: string; deine: string; loesung: string };
export type TrainingErgebnis = { stufe: number; tage: number | null; gelernt: boolean };

/**
 * Ergebnis einer Übung im Training (oder beim Üben im Fehlerheft, wenn der Schalter an ist).
 * Falsch: Eintrag bekommt die neue Antwort (bei Rechenaufgaben mit den neuen Zahlen), wie_oft +1, Stufe 0, morgen wieder.
 */
export async function trainingErgebnis(userId: string, id: number, richtig: boolean, antwort: TrainingAntwort | null = null): Promise<TrainingErgebnis | null> {
  const [z] = await db
    .select({ stufe: fehlerheft.stufe, block: fehlerheft.block })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.id, id), eq(fehlerheft.userId, userId)));
  if (!z) return null;
  const s = leitnerSchritt(z.stufe, richtig);
  const jetzt = new Date();
  const basis = { stufe: s.stufe, faelligAm: s.tage === null ? null : faelligIn(s.tage, jetzt), geuebtAm: jetzt, aktualisiertAm: jetzt };
  if (richtig) {
    await db
      .update(fehlerheft)
      .set({ ...basis, erledigt: s.gelernt, richtigSerie: sql`${fehlerheft.richtigSerie} + 1` })
      .where(and(eq(fehlerheft.id, id), eq(fehlerheft.userId, userId)));
  } else {
    const typ = (z.block as { typ?: string } | null)?.typ ?? "";
    const neu =
      antwort && antwort.deine.trim()
        ? {
            deine: antwort.deine.slice(0, 1000),
            ...(antwort.frage.trim() ? { frage: antwort.frage.slice(0, 2000) } : {}),
            ...(antwort.loesung.trim() ? { loesung: antwort.loesung.slice(0, 2000) } : {}),
            fehlerart: fehlerartErkennen(typ, antwort.deine, antwort.loesung) ?? undefined,
          }
        : {};
    await db
      .update(fehlerheft)
      .set({ ...basis, ...neu, erledigt: false, richtigSerie: 0, wieOft: sql`${fehlerheft.wieOft} + 1` })
      .where(and(eq(fehlerheft.id, id), eq(fehlerheft.userId, userId)));
  }
  return s;
}

/* ------------------------------ Mit KI: ähnliche Aufgaben ------------------------------ */

/** Einträge für „Ähnliche Aufgaben“: ein bestimmter (id) oder die fälligen, aufgefüllt mit offenen – eines Fachs */
async function kiEintraege(userId: string, fach: string | null, id: number | null) {
  const felder = { id: fehlerheft.id, frage: fehlerheft.frage, deine: fehlerheft.deine, loesung: fehlerheft.loesung, fehlerart: fehlerheft.fehlerart, themaId: fehlerheft.themaId, titel: fehlerheft.titel, fach: fachSpalte, typ: sql<string>`${fehlerheft.block}->>'typ'` };
  if (id !== null) return db.select(felder).from(fehlerheft).where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.id, id)));
  return db
    .select(felder)
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, false), fach === null ? undefined : sql`${fachSpalte} = ${fach}`))
    .orderBy(sql`case when ${istFaellig} then 0 else 1 end`, desc(fehlerheft.wieOft), desc(fehlerheft.aktualisiertAm))
    .limit(MAX_KI_EINTRAEGE);
}

/**
 * Die eigenen Fehler als Material für die KI, gruppiert nach Thema und Fehlerart (alles, was Nutzer:innen geschrieben
 * haben, über datenText/datenAttribut). Leer, wenn nichts passt.
 */
export async function fehlerFuerTraining(userId: string, fach: string, fokus: string): Promise<string> {
  const rest = fokus.slice(TRAINING_FOKUS.length + 1);
  const id = /^\d{1,10}$/.test(rest) ? Number(rest) : null;
  const zeilen = await kiEintraege(userId, id === null ? fach : null, id);
  const gruppen = new Map<string, typeof zeilen>();
  for (const z of zeilen) {
    const k = `${z.titel}\u0000${z.fehlerart ?? ""}`;
    gruppen.set(k, [...(gruppen.get(k) ?? []), z]);
  }
  return [...gruppen.values()]
    .map((liste) => {
      const art = liste[0].fehlerart && istFehlerart(liste[0].fehlerart) ? FEHLERARTEN[liste[0].fehlerart] : null;
      const kopf = `<fehlergruppe thema="${datenAttribut(liste[0].titel || "ohne Thema")}"${art ? ` falle="${art.name}" tipp="${datenAttribut(art.tipp)}"` : ""}>`;
      const fehler = liste.map((z) => `<fehler typ="${datenAttribut(z.typ || "")}">\nAufgabe: ${datenText(z.frage.slice(0, 600))}\nMeine Antwort: ${datenText(z.deine.slice(0, 300))}\nRichtig: ${datenText(z.loesung.slice(0, 400))}\n</fehler>`);
      return [kopf, ...fehler, "</fehlergruppe>"].join("\n");
    })
    .join("\n")
    .slice(0, 30_000);
}

/** Übungsarten, die sich selbst auswerten (für „Ähnliche Aufgaben“) */
const KI_ARTEN = ["quiz", "richtigfalsch", "lueckentext", "zuordnen", "reihenfolge", "rechnen", "fehlersuche", "vokabeln"];

/**
 * Set „Ähnliche Aufgaben“ anlegen (wird danach mit setBauen gebaut). id = ein einzelner Eintrag („3 ähnliche Aufgaben“),
 * sonst die fälligen/offenen Einträge eines Fachs (Vorgabe: das Fach mit den meisten). Gibt die Set-id zurück.
 */
export async function trainingSetAnlegen(ich: AktuellerNutzer, d: { fach: string | null; id: number | null }): Promise<number> {
  let eintraege = await kiEintraege(ich.id, d.fach, d.id);
  if (d.id === null && d.fach === null && eintraege.length) {
    // ohne Fach: das häufigste unter den gewählten Einträgen
    const zaehler = new Map<string, number>();
    for (const z of eintraege) zaehler.set(z.fach, (zaehler.get(z.fach) ?? 0) + 1);
    const fach = [...zaehler.entries()].sort((a, b) => b[1] - a[1])[0][0];
    eintraege = eintraege.filter((z) => z.fach === fach);
  }
  if (!eintraege.length) throw new NutzerFehler("Im Fehlerheft ist dazu gerade nichts offen.");
  const fach = eintraege[0].fach || "fehler";
  // Themen (nur solche, die die Person sehen darf) – liefern den Lernstoff dazu
  const optionen = await inhaltOptionen(ich);
  const themen: string[] = [];
  for (const t of new Set(eintraege.map((z) => z.themaId).filter((x): x is string => Boolean(x) && x!.split("/")[0] === fach))) {
    const [f, slug] = t.split("/");
    if (themen.length < 4 && (await themaLesen(f, slug, optionen))) themen.push(t);
  }
  const einzeln = d.id !== null;
  const titel = einzeln ? `Ähnliche Aufgaben: ${eintraege[0].frage.replace(/\s+/g, " ").slice(0, 70)}` : `Ähnliche Aufgaben zu ${eintraege.length === 1 ? "einem Fehler" : `${eintraege.length} Fehlern`}`;
  const arten = [...new Set([...KI_ARTEN, ...eintraege.map((z) => z.typ).filter((t) => t === "aufgaben")])];
  const [neu] = await db
    .insert(uebungsset)
    .values({
      userId: ich.id,
      titel: titel.slice(0, 120),
      fach: fach.slice(0, 40),
      themen,
      arten,
      schwierigkeit: "gemischt",
      anzahl: einzeln ? 3 : Math.min(15, Math.max(6, eintraege.length * 2)),
      fokus: einzeln ? `${TRAINING_FOKUS}:${d.id}` : TRAINING_FOKUS,
      status: "wartet",
    })
    .returning({ id: uebungsset.id });
  return neu.id;
}

/** Ist das ein Set „Ähnliche Aufgaben“? */
export function istTrainingFokus(fokus: string | null | undefined): boolean {
  return fokus === TRAINING_FOKUS || Boolean(fokus?.startsWith(`${TRAINING_FOKUS}:`));
}
