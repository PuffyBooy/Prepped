"use server";
/** Eigene Übungen: Set bauen lassen, Ergebnisse melden (Fehlerheft), Prüfungsmodus speichern. Siehe lib/uebungen.ts. */
import { antwortenMerken } from "@/lib/aufgaben-antworten";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { fehlerheft, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import { pruefeAuswahl, pruefeText, pruefeTexte, pruefeWahr, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { budgetStand } from "@/lib/ki-bau";
import { pruefungLesen } from "@/lib/pruefungen";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { ANZAHLEN, ergebnisseSpeichern, fehlerGeuebt, fehlerSetAnlegen, maturaSetAnlegen, noteAus, SCHWIERIGKEITEN, SET_ARTEN, setAnlegen, setBauen, setLesen, type Schwierigkeit } from "@/lib/uebungen";
import { istFehlerart } from "@/lib/fehlerarten";
import { maturaFach } from "@/lib/matura";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { inhaltOptionen } from "@/lib/zugang";
import { plusGrund } from "@/lib/plaene";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperreStreng, kiSperrGrund } from "@/lib/eltern";
import { istTrainingFokus, trainingErgebnis } from "@/lib/fehler-training";
import type { Funktion } from "@/lib/plaene-katalog";
import type { BlockTyp } from "@/lib/bloecke";
import { funktionAn, funktionPflicht } from "@/lib/funktion-pflicht";
import { lernAktivitaet } from "@/lib/dranbleiben";
import { ERSTE_FRAGEN_ID, schrittMerken } from "@/lib/erste-schritte";

type Ergebnis = { ok: boolean; text: string; id?: number };

/** Welche Plus-Funktion ein Set braucht: Matura-Training, Probe-Schularbeit (Probetest) oder eigene Übungen */
function setFunktion(fokus: string | null): Funktion {
  return fokus?.startsWith("matura:") ? "matura" : fokus === "fehler" ? "probetest" : "ki_uebungen";
}

/** Neues Übungsset: wird im Hintergrund gebaut, die Seite des Sets fragt nach dem Stand. */
export async function setNeuAktion(fach: string, themen: string[], arten: string[], schwierigkeit: string, anzahl: number, pruefungId: number | null): Promise<Ergebnis> {
  await funktionPflicht("uebungen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  fach = pruefeText(fach, "fach", 60);
  themen = pruefeTexte(themen, "themen", 120);
  arten = pruefeTexte(arten, "arten", 30);
  schwierigkeit = pruefeAuswahl(schwierigkeit, Object.keys(SCHWIERIGKEITEN) as Schwierigkeit[], "schwierigkeit");
  anzahl = pruefeAuswahl(anzahl, [...ANZAHLEN], "anzahl");
  pruefungId = pruefeZahlOderNull(pruefungId, "pruefungId");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!themen.length || themen.length > 8) return { ok: false, text: "Bitte 1 bis 8 Themen wählen." };
  const gueltig = arten.filter((a): a is BlockTyp => SET_ARTEN.some((x) => x.typ === a));
  if (!gueltig.length) return { ok: false, text: "Bitte mindestens eine Übungsart wählen." };
  // Etappe 3: eigene Übungen mit KI sind Plus (lib/plaene.ts)
  const plus = await plusGrund(ich, "ki_uebungen");
  if (plus) return { ok: false, text: plus };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  // Themen, eigene Fehler bzw. das Wunsch-Thema gehen an den KI-Anbieter: Schüler:innen brauchen die KI-Einwilligung (lib/einwilligung.ts)
  const einwilligung = await schuelerKiEinwilligungGrund(ich);
  if (einwilligung) return { ok: false, text: einwilligung };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  // Prüfung: nur eine, die die Person auch sieht
  let pruefungTitel: string | null = null;
  if (pruefungId) {
    const p = await pruefungLesen(String(pruefungId), await inhaltOptionen(ich));
    if (!p) return { ok: false, text: "Diese Prüfung gibt es für dich nicht." };
    pruefungTitel = p.titel;
  }
  try {
    const id = await setAnlegen(ich, { fach, themen, arten: gueltig, schwierigkeit: schwierigkeit as Schwierigkeit, anzahl, pruefungId, pruefungTitel });
    after(() => setBauen(ich, id));
    revalidatePath("/uebungen");
    return { ok: true, text: "Die KI baut dein Set …", id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "uebungsset") };
  }
}

/**
 * Set aus dem eigenen Fehlerheft: art = gezielt eine Fehlerart üben; sonst Probe-Schularbeit für das Fach.
 * Wird im Hintergrund gebaut wie ein normales Set.
 */
export async function fehlerSetAktion(art: string | null, fach: string | null): Promise<Ergebnis> {
  await funktionPflicht("fehlerheft");
  art = art === null ? null : pruefeText(art, "art", 40);
  fach = fach === null ? null : pruefeText(fach, "fach", 60);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (art !== null && !istFehlerart(art)) return { ok: false, text: "Diese Fehlerart gibt es nicht." };
  if (art === null && !fach) return { ok: false, text: "Bitte ein Fach wählen." };
  // Etappe 3: gezielt üben = eigene Übungen mit KI, Probe-Schularbeit = Probetest (beides Plus, lib/plaene.ts)
  const plus = await plusGrund(ich, art === null ? "probetest" : "ki_uebungen");
  if (plus) return { ok: false, text: plus };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  // Themen, eigene Fehler bzw. das Wunsch-Thema gehen an den KI-Anbieter: Schüler:innen brauchen die KI-Einwilligung (lib/einwilligung.ts)
  const einwilligung = await schuelerKiEinwilligungGrund(ich);
  if (einwilligung) return { ok: false, text: einwilligung };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("fehlerSet", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const id = await fehlerSetAnlegen(ich, { fach, art: art as Parameters<typeof fehlerSetAnlegen>[1]["art"] });
    after(() => setBauen(ich, id));
    revalidatePath("/uebungen");
    return { ok: true, text: "Die KI baut dein Set aus deinen Fehlern …", id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "uebungsset") };
  }
}

/** Matura-Training: Set im Format der Matura (Fach, Teil, optional Bereich/Niveau/Thema) */
export async function maturaSetAktion(fach: string, teil: string, bereich: string, niveau: string, thema: string): Promise<Ergebnis> {
  await funktionPflicht("matura");
  fach = pruefeText(fach, "fach", 40);
  teil = pruefeText(teil, "teil", 40);
  bereich = pruefeText(bereich, "bereich", 20);
  niveau = pruefeText(niveau, "niveau", 4);
  thema = pruefeText(thema, "thema", 120).trim();
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const f = maturaFach(fach);
  if (!f || !f.teile.some((t) => t.id === teil)) return { ok: false, text: "Bitte Fach und Teil wählen." };
  if (bereich && !f.bereiche?.some((b) => b.id === bereich)) return { ok: false, text: "Diesen Bereich gibt es nicht." };
  if (niveau && !f.niveaus?.includes(niveau)) return { ok: false, text: "Dieses Niveau gibt es nicht." };
  // Etappe 3: Matura-Training ist Plus (lib/plaene.ts)
  const plus = await plusGrund(ich, "matura");
  if (plus) return { ok: false, text: plus };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  // Themen, eigene Fehler bzw. das Wunsch-Thema gehen an den KI-Anbieter: Schüler:innen brauchen die KI-Einwilligung (lib/einwilligung.ts)
  const einwilligung = await schuelerKiEinwilligungGrund(ich);
  if (einwilligung) return { ok: false, text: einwilligung };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const id = await maturaSetAnlegen(ich, { fach, teil, bereich: bereich || undefined, niveau: niveau || undefined, thema: thema || undefined });
    after(() => setBauen(ich, id));
    revalidatePath("/uebungen");
    return { ok: true, text: "Die KI baut dein Matura-Training …", id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "uebungsset") };
  }
}

/** Stand eines Sets (für die Seite, solange die KI baut) */
export async function setStatus(id: number): Promise<{ status: string; fehler: string | null } | null> {
  await funktionPflicht("uebungen");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const [s] = await db.select({ status: uebungsset.status, fehler: uebungsset.fehler }).from(uebungsset).where(and(eq(uebungsset.id, id), eq(uebungsset.userId, ich.id)));
  return s ?? null;
}

/** Kurzansicht eines fertigen Sets für die Karte im Tutor: Titel, Anzahl, 2 Lernkarten bzw. 3 Stichpunkte der Zusammenfassung */
export async function setVorschau(id: number): Promise<{ titel: string; status: string; fehler: string | null; karten: number; vorne: { vorne: string; hinten: string }[]; punkte: string[] } | null> {
  await funktionPflicht("uebungen");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const set = await setLesen(ich.id, id);
  if (!set) return null;
  const kurz = (t: string, n: number) => {
    const x = t.replace(/\s+/g, " ").trim();
    return x.length > n ? x.slice(0, n - 1) + "…" : x;
  };
  const karten = set.bloecke.flatMap((b) => (b.typ === "lernkarten" ? b.karten : []));
  // Stichpunkte: aus dem ersten Kasten („Das Wichtigste“), sonst die ersten Sätze der Texte
  const kasten = set.bloecke.find((b) => b.typ === "kasten");
  let punkte = kasten && kasten.typ === "kasten" ? [...kasten.md.matchAll(/^\s*(?:[-*•]|\d+\.)\s+(.+)$/gm)].map((m) => m[1]) : [];
  if (!punkte.length)
    punkte = set.bloecke
      .flatMap((b) => (b.typ === "text" || b.typ === "kasten" ? b.md.split(/(?<=[.!?])\s+|\n+/) : []))
      .map((x) => x.replace(/^[#>*\-\s]+/, ""))
      .filter((x) => x.trim().length > 8);
  return {
    titel: set.titel,
    status: set.status,
    fehler: set.fehler,
    karten: karten.length,
    vorne: karten.slice(0, 2).map((k) => ({ vorne: kurz(k.vorne, 60), hinten: kurz(k.hinten, 80) })),
    punkte: set.fokus === "zusammenfassung" ? punkte.slice(0, 3).map((x) => kurz(x, 140)) : [],
  };
}

/** „Mehr Aufgaben dazu“ bzw. nach einem Fehler nochmal bauen */
export async function setMehrAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("uebungen");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const set = await setLesen(ich.id, id);
  if (!set) return { ok: false, text: "Dieses Set gibt es nicht." };
  if (set.status === "laeuft" || set.status === "wartet") return { ok: false, text: "Die KI arbeitet schon daran." };
  // Etappe 3: „Mehr Aufgaben“ baut wieder mit der KI – je nach Art des Sets Plus (lib/plaene.ts)
  const plus = await plusGrund(ich, setFunktion(set.fokus));
  if (plus) return { ok: false, text: plus };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts); Fehler-Training: strenge Regel (kiSperreStreng)
  const eltern = istTrainingFokus(set.fokus) ? ((await kiSperreStreng(ich))?.text ?? null) : await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  // Themen, eigene Fehler bzw. das Wunsch-Thema gehen an den KI-Anbieter: Schüler:innen brauchen die KI-Einwilligung (lib/einwilligung.ts)
  const einwilligung = await schuelerKiEinwilligungGrund(ich);
  if (einwilligung) return { ok: false, text: einwilligung };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const mehr = set.bloecke.length > 0;
  await db.update(uebungsset).set({ status: "wartet", fehler: null }).where(eq(uebungsset.id, id));
  after(() => setBauen(ich, id, mehr));
  revalidatePath(`/uebungen/${id}`);
  return { ok: true, text: mehr ? "Die KI schreibt neue Aufgaben dazu …" : "Die KI versucht es nochmal …" };
}

export async function setLoeschen(id: number): Promise<Ergebnis> {
  await funktionPflicht("uebungen");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  await db.delete(uebungsset).where(and(eq(uebungsset.id, id), eq(uebungsset.userId, ich.id)));
  revalidatePath("/uebungen");
  return { ok: true, text: "Gelöscht." };
}

const meldungSchema = z
  .array(
    z.object({
      blockId: z.string().min(1).max(60),
      nr: z.number().int().min(0).max(1000),
      frage: z.string().max(4000),
      deine: z.string().max(2000),
      loesung: z.string().max(4000),
      richtig: z.boolean(),
      tipps: z.number().int().min(0).max(3).optional(),
      variante: z.boolean().optional(),
    }),
  )
  .max(200);

/** Ergebnisse einer Übung (Set oder Lernseite): Falsches ins Fehlerheft, wieder Richtiges abhaken. Nur für Schüler:innen. */
export async function ergebnisseMelden(quelle: string, liste: unknown): Promise<{ neu: number }> {
  quelle = pruefeText(quelle, "quelle", 40);
  const g = meldungSchema.safeParse(liste);
  if (!g.success) return { neu: 0 };
  const ich = await nutzerPflicht();
  // Etappe 14: zählt fürs Tagesziel (nur mit Schalter „tagesziel“, lib/dranbleiben.ts)
  if (!ich.ansichtVon) await lernAktivitaet(ich, { aufgaben: g.data.length });
  if (ich.rolle !== "mitglied") return { neu: 0 };
  // „Erste Fragen beantworten“ auf Heute abhaken (lib/erste-schritte.ts) – unabhängig von Fehlerheft und Antworten-Sammeln
  if (!ich.ansichtVon && !ich.demo) await schrittMerken(ich.id, ERSTE_FRAGEN_ID);
  // Ausbau interaktiv (lehrer_live, stolperstellen): je Aufgabe richtig/falsch beim ersten Versuch merken, ohne Antworttext
  await antwortenMerken(ich, quelle, g.data);
  // Fehlerheft abgeschaltet (lib/schalter.ts): still nichts sammeln, die Lernseite läuft normal weiter
  if (!(await funktionAn("fehlerheft"))) return { neu: 0 };
  const neu = await ergebnisseSpeichern(ich, quelle, g.data);
  if (neu) revalidatePath("/uebungen");
  return { neu };
}

/** Prüfungsmodus abgegeben: Ergebnis mit Note speichern */
export async function versuchSpeichern(setId: number, richtig: number, gesamt: number, dauerSek: number): Promise<{ note: number | null }> {
  await funktionPflicht("uebungen");
  setId = pruefeZahl(setId, "setId");
  richtig = pruefeZahl(richtig, "richtig");
  gesamt = pruefeZahl(gesamt, "gesamt");
  dauerSek = pruefeZahl(dauerSek, "dauerSek");
  const ich = await nutzerPflicht();
  if (gesamt <= 0 || richtig < 0 || richtig > gesamt || gesamt > 2000) return { note: null };
  const set = await setLesen(ich.id, setId);
  if (!set) return { note: null };
  const note = noteAus(richtig, gesamt);
  await db.insert(uebungsVersuch).values({ setId, userId: ich.id, modus: "pruefung", richtig, gesamt, note, dauerSek: Math.min(dauerSek, 6 * 3600) });
  revalidatePath(`/uebungen/${setId}`);
  return { note };
}

/** Im Fehlerheft geübt */
export async function fehlerGeuebtAktion(id: number, richtig: boolean): Promise<void> {
  await funktionPflicht("fehlerheft");
  id = pruefeZahl(id, "id");
  richtig = pruefeWahr(richtig, "richtig");
  const ich = await nutzerPflicht();
  // Fehler-Training (Schalter „fehler_training“): richtig heißt nicht gleich erledigt, sondern eine Stufe weiter (Leitner)
  if (await funktionAn("fehler_training")) await trainingErgebnis(ich.id, id, richtig);
  else await fehlerGeuebt(ich.id, id, richtig);
  await lernAktivitaet(ich, { aufgaben: 1 });
}

export async function fehlerLoeschenAktion(id: number): Promise<void> {
  await funktionPflicht("fehlerheft");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  await db.delete(fehlerheft).where(and(eq(fehlerheft.id, id), eq(fehlerheft.userId, ich.id)));
  revalidatePath("/uebungen/fehlerheft");
}
