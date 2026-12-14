import "server-only";
/**
 * „Heute weiß, was gestern war“ (Schalter „heute_gestern“): die Daten fürs letzte Lernen – nur, was es schon gibt
 * (uebungs_versuch, fehlerheft, seitenaufruf, Lernplan rückwärts). Regeln und Sätze: lib/heute-gestern.ts.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { fehlerheft, seitenaufruf, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import type { Lernplan } from "@/lib/dranbleiben";
import { MAX_TAGE, type GesternEingabe } from "@/lib/heute-gestern";
import type { Fach, Thema } from "@/lib/inhalte";
import { heuteInWien } from "@/lib/zeit";

type Zuletzt = { thema: Thema; fach: Fach; bereich: Thema["bereiche"][number] | null }[];

const fachSpalte = sql<string>`coalesce(${fehlerheft.fach}, split_part(coalesce(${fehlerheft.themaId}, ''), '/', 1))`;
const tagVon = (d: Date | string) => heuteInWien(new Date(d));

export async function gesternDaten(userId: string, zuletzt: Zuletzt, plaene: Lernplan[], training: boolean): Promise<GesternEingabe> {
  const grenze = sql`now() - make_interval(days => ${MAX_TAGE + 1})`;
  const [[v], [f], [s]] = await Promise.all([
    db
      .select({ setId: uebungsVersuch.setId, richtig: uebungsVersuch.richtig, gesamt: uebungsVersuch.gesamt, am: uebungsVersuch.erstelltAm, titel: uebungsset.titel, fach: uebungsset.fach })
      .from(uebungsVersuch)
      .innerJoin(uebungsset, eq(uebungsset.id, uebungsVersuch.setId))
      .where(and(eq(uebungsVersuch.userId, userId), sql`${uebungsVersuch.erstelltAm} > ${grenze}`))
      .orderBy(desc(uebungsVersuch.erstelltAm))
      .limit(1),
    db
      .select({ titel: fehlerheft.titel, fach: fachSpalte, offen: sql<number>`count(*)::int`, am: sql<string>`max(${fehlerheft.aktualisiertAm})` })
      .from(fehlerheft)
      .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, false), sql`${fehlerheft.titel} <> ''`, sql`${fehlerheft.aktualisiertAm} > ${grenze}`))
      .groupBy(fehlerheft.titel, fachSpalte)
      .orderBy(sql`max(${fehlerheft.aktualisiertAm}) desc`)
      .limit(1),
    db
      .select({ id: seitenaufruf.themaId, am: seitenaufruf.erstelltAm })
      .from(seitenaufruf)
      .where(and(eq(seitenaufruf.userId, userId), sql`${seitenaufruf.erstelltAm} > ${grenze}`))
      .orderBy(desc(seitenaufruf.erstelltAm))
      .limit(1),
  ]);
  let offen = 0;
  if (v) {
    const [o] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(fehlerheft)
      .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, false), eq(fehlerheft.quelle, `set:${v.setId}`)));
    offen = o?.n ?? 0;
  }
  // gelesene Seite: nur, wenn man sie noch sehen darf (zuletztGelernt in lib/start.ts hat schon gefiltert)
  const z = s ? zuletzt.find((x) => x.bereich?.id === s.id || x.thema.id === s.id) : undefined;
  const heute = heuteInWien();
  const tag = plaene.flatMap((p) => p.tage).find((t) => t.datum === heute && !t.erledigt && t.punkte.length > 0);
  return {
    heute,
    wer: userId,
    versuch: v ? { setId: v.setId, titel: v.titel, fach: v.fach, richtig: v.richtig, gesamt: v.gesamt, tag: tagVon(v.am), offen } : null,
    fehler: f && f.am ? { titel: f.titel, fach: f.fach, offen: f.offen, tag: tagVon(f.am) } : null,
    seite: s && z ? { bereich: z.bereich?.titel ?? z.thema.titel, thema: z.bereich ? z.thema.titel : z.fach.name, href: z.bereich ? `/${z.bereich.id}` : `/${z.thema.id}`, tag: tagVon(s.am) } : null,
    planHeute: tag ? { titel: tag.punkte[0].titel, href: tag.punkte[0].href, mehr: tag.punkte.length - 1 } : null,
    training,
  };
}
