"use server";
/** Probe-Matura (Schalter „probe_matura“, lib/probe-matura.ts): anlegen, Stand, Uhr, Zwischenspeichern, Pause, Abgabe, nochmal. */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { probeschularbeit, uebungsset } from "@/lib/db/schema";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { plusGrund } from "@/lib/plaene";
import { pmAbgeben, pmAnlegen, pmBauen, pmKiSperre, pmLesen, pmPause, pmSpeichern, UMFAENGE, type PmWahl, type Umfang } from "@/lib/probe-matura";
import { probeStarten } from "@/lib/probeschularbeit";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { bremse, warteText } from "@/lib/versuchsbremse";

type Ergebnis = { ok: boolean; text: string; id?: number };

async function neuAnlegen(w: PmWahl): Promise<Ergebnis> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Beim „Als Nutzer ansehen“ geht das nicht." };
  const plus = await plusGrund(ich, "matura");
  if (plus) return { ok: false, text: plus };
  const sperre = await pmKiSperre(ich);
  if (sperre) return { ok: false, text: sperre };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const id = await pmAnlegen(ich, w);
    after(() => pmBauen(ich, id));
    revalidatePath("/uebungen/probe-matura");
    return { ok: true, text: "Die KI stellt deine Probe-Matura zusammen …", id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "probe_matura") };
  }
}

/** Neue Probe-Matura: Matura-Fach, Umfang (ganz/kurz), optional Bereich, Niveau, Thema */
export async function pmNeuAktion(fach: string, umfang: string, bereich: string, niveau: string, thema: string): Promise<Ergebnis> {
  await funktionPflicht("probe_matura");
  fach = pruefeText(fach, "fach", 60);
  umfang = pruefeText(umfang, "umfang", 10);
  bereich = pruefeText(bereich, "bereich", 20);
  niveau = pruefeText(niveau, "niveau", 10);
  thema = pruefeText(thema, "thema", 200);
  if (!(UMFAENGE as readonly string[]).includes(umfang)) return { ok: false, text: "Bitte einen Umfang wählen." };
  return neuAnlegen({ fach, umfang: umfang as Umfang, bereich, niveau, thema });
}

/** „Nochmal mit neuen Aufgaben“: gleiche Einstellungen, neue Probe-Matura */
export async function pmNochmalNeuAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const p = await pmLesen(ich.id, id);
  if (!p) return { ok: false, text: "Diese Probe-Matura gibt es nicht." };
  return neuAnlegen(p.wahl);
}

/** Stand, solange die KI baut */
export async function pmStatusAktion(id: number): Promise<{ status: string; fehler: string | null } | null> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const p = await pmLesen(ich.id, id);
  return p ? { status: p.set.status, fehler: p.set.fehler } : null;
}

/** Nochmal bauen lassen, wenn die KI einen Fehler hatte */
export async function pmNeuBauenAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const p = await pmLesen(ich.id, id);
  if (!p || p.set.status !== "fehler") return { ok: false, text: "Geht gerade nicht." };
  const sperre = await pmKiSperre(ich);
  if (sperre) return { ok: false, text: sperre };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  await db.update(uebungsset).set({ status: "wartet", fehler: null }).where(eq(uebungsset.id, p.set.id));
  after(() => pmBauen(ich, id));
  return { ok: true, text: "Die KI versucht es nochmal …" };
}

/** „Los“: Uhr starten (bleibt beim Neuladen) */
export async function pmStartenAktion(id: number): Promise<{ gestartet: string | null }> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!(await pmLesen(ich.id, id))) return { gestartet: null };
  const g = await probeStarten(ich.id, id);
  return { gestartet: g ? g.toISOString() : null };
}

/** Eingaben zwischenspeichern (damit ein Neuladen nichts verliert) */
export async function pmSpeichernAktion(id: number, antworten: Record<string, unknown>, teil: string): Promise<{ ok: boolean }> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  teil = pruefeText(teil, "teil", 40);
  if (!antworten || typeof antworten !== "object" || Array.isArray(antworten)) return { ok: false };
  const ich = await nutzerPflicht();
  return { ok: await pmSpeichern(ich.id, id, antworten, teil) };
}

/** Pause an/aus – die Pausenzeit zählt nicht */
export async function pmPauseAktion(id: number, an: boolean): Promise<{ gestartet: string | null; pauseSeit: string | null }> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  an = pruefeWahr(an, "an");
  const ich = await nutzerPflicht();
  return pmPause(ich.id, id, an);
}

export async function pmAbgebenAktion(id: number, liste: unknown, dauerSek: number): Promise<{ ok: boolean; text: string; note?: number }> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  dauerSek = pruefeZahl(dauerSek, "dauerSek");
  const ich = await nutzerPflicht();
  const warten = bremse("uebungBewerten", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const r = await pmAbgeben(ich, id, liste, dauerSek);
    revalidatePath(`/uebungen/probe-matura/${id}`);
    revalidatePath("/uebungen/fehlerheft");
    return r;
  } catch (e) {
    return { ok: false, text: fehlerText(e, "probe_matura") };
  }
}

export async function pmLoeschenAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("probe_matura");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const [p] = await db.select({ setId: probeschularbeit.setId }).from(probeschularbeit).where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, ich.id), eq(probeschularbeit.art, "matura")));
  if (p) await db.delete(uebungsset).where(and(eq(uebungsset.id, p.setId), eq(uebungsset.userId, ich.id)));
  revalidatePath("/uebungen/probe-matura");
  return { ok: true, text: "Gelöscht." };
}
