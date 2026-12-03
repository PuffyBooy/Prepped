"use server";
/** Etappe 14: Probeschularbeit anlegen, Stand abfragen, Uhr starten, abgeben, löschen; Notenschlüssel der Lehrkraft (lib/probeschularbeit.ts). */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { probeschularbeit, uebungsset } from "@/lib/db/schema";
import { pruefeText, pruefeTexte, pruefeZahl } from "@/lib/eingaben";
import { kiSperrGrund } from "@/lib/eltern";
import { fehlerText } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { budgetStand } from "@/lib/ki-bau";
import { schluesselSpeichern } from "@/lib/notenrechner";
import { istStandard, schluesselPruefen } from "@/lib/notenschluessel";
import { plusGrund } from "@/lib/plaene";
import { DAUERN, darfPruefungsSchluessel, probeAbgeben, probeAnlegen, probeBauen, probeLesen, probeStarten, pruefungsSchluessel, pruefungsSchluesselSetzen } from "@/lib/probeschularbeit";
import { pruefungLesen } from "@/lib/pruefungen";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { inhaltOptionen } from "@/lib/zugang";

type Ergebnis = { ok: boolean; text: string; id?: number };

/**
 * Neue Probeschularbeit: aus Fach + Themen oder aus einer Prüfung (dann deren Themen, auf Wunsch weniger).
 * Den Notenschlüssel merkt sich Prepped als eigenen Schlüssel fürs Fach, wenn er von dem der Lehrkraft abweicht.
 */
export async function probeNeuAktion(fach: string, themen: string[], minuten: number, pruefungId: string | null, schluessel: number[]): Promise<Ergebnis> {
  await funktionPflicht("probeschularbeit");
  fach = pruefeText(fach, "fach", 60);
  themen = pruefeTexte(themen, "themen", 120);
  minuten = pruefeZahl(minuten, "minuten");
  pruefungId = pruefungId === null ? null : pruefeText(pruefungId, "pruefungId", 80);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!DAUERN.some((d) => d.minuten === minuten)) return { ok: false, text: "Bitte eine Dauer wählen." };
  const s = schluesselPruefen(schluessel);
  if (!s) return { ok: false, text: "Der Notenschlüssel passt nicht: vier Grenzen in Prozent, von oben nach unten kleiner (z. B. 89, 76, 63, 50)." };
  // Etappe 3: Probeschularbeit = Probetest (Plus, lib/plaene.ts); Etappe 4: unter 14 erst mit Zustimmung der Eltern
  const plus = await plusGrund(ich, "probetest");
  if (plus) return { ok: false, text: plus };
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  let pruefung: { ref: string; dbId: number | null; titel: string } | null = null;
  let lehrkraftSchluessel: number[] | null = null;
  if (pruefungId) {
    const p = await pruefungLesen(pruefungId, await inhaltOptionen(ich));
    if (!p) return { ok: false, text: "Diese Prüfung gibt es für dich nicht." };
    const ids = p.themen.map((t) => t.id);
    fach = p.fach;
    themen = themen.filter((t) => ids.includes(t));
    if (!themen.length) themen = ids;
    pruefung = { ref: p.id, dbId: p.dbId, titel: p.titel };
    if (p.dbId) lehrkraftSchluessel = (await pruefungsSchluessel([p.dbId])).get(p.dbId) ?? null;
  }
  if (!themen.length || themen.length > 8) return { ok: false, text: "Bitte 1 bis 8 Themen wählen." };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const id = await probeAnlegen(ich, { fach, themen, minuten, schluessel: s, pruefung });
    // eigener Schlüssel fürs Fach (nicht, wenn es genau der der Lehrkraft ist)
    if (!lehrkraftSchluessel || lehrkraftSchluessel.some((x, i) => x !== s[i])) await schluesselSpeichern(ich.id, fach, istStandard(s) ? null : s);
    after(() => probeBauen(ich, id));
    revalidatePath("/uebungen");
    return { ok: true, text: "Die KI stellt deine Probeschularbeit zusammen …", id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "probeschularbeit") };
  }
}

/** Stand, solange die KI baut */
export async function probeStatusAktion(id: number): Promise<{ status: string; fehler: string | null } | null> {
  await funktionPflicht("probeschularbeit");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const p = await probeLesen(ich.id, id);
  return p ? { status: p.set.status, fehler: p.set.fehler } : null;
}

/** „Los“: Uhr starten (bleibt beim Neuladen) – gibt die Startzeit zurück */
export async function probeStartenAktion(id: number): Promise<{ gestartet: string | null }> {
  await funktionPflicht("probeschularbeit");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const g = await probeStarten(ich.id, id);
  return { gestartet: g ? g.toISOString() : null };
}

export async function probeAbgebenAktion(id: number, liste: unknown, dauerSek: number): Promise<{ ok: boolean; text: string; note?: number }> {
  await funktionPflicht("probeschularbeit");
  id = pruefeZahl(id, "id");
  dauerSek = pruefeZahl(dauerSek, "dauerSek");
  const ich = await nutzerPflicht();
  const warten = bremse("uebungBewerten", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const r = await probeAbgeben(ich, id, liste, dauerSek);
    revalidatePath(`/uebungen/probeschularbeit/${id}`);
    revalidatePath("/uebungen/fehlerheft");
    return r;
  } catch (e) {
    return { ok: false, text: fehlerText(e, "probeschularbeit") };
  }
}

/** Nochmal bauen lassen, wenn die KI einen Fehler hatte */
export async function probeNochmalAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("probeschularbeit");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const p = await probeLesen(ich.id, id);
  if (!p || p.set.status !== "fehler") return { ok: false, text: "Geht gerade nicht." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("uebungsset", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  await db.update(uebungsset).set({ status: "wartet", fehler: null }).where(eq(uebungsset.id, p.set.id));
  after(() => probeBauen(ich, id));
  return { ok: true, text: "Die KI versucht es nochmal …" };
}

export async function probeLoeschenAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("probeschularbeit");
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  const [p] = await db.select({ setId: probeschularbeit.setId }).from(probeschularbeit).where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, ich.id)));
  if (p) await db.delete(uebungsset).where(and(eq(uebungsset.id, p.setId), eq(uebungsset.userId, ich.id)));
  revalidatePath("/uebungen/probeschularbeit");
  return { ok: true, text: "Gelöscht." };
}

/** Lehrkraft: Notenschlüssel einer Prüfung setzen (null = wieder Standard) */
export async function pruefungsSchluesselAktion(dbId: number, schluessel: number[] | null): Promise<Ergebnis> {
  await funktionPflicht("probeschularbeit");
  dbId = pruefeZahl(dbId, "dbId");
  const ich = await nutzerPflicht();
  if (!(await darfPruefungsSchluessel(ich, dbId))) return { ok: false, text: "Den Notenschlüssel dieser Prüfung kannst du nicht ändern." };
  const s = schluessel === null ? null : schluesselPruefen(schluessel);
  if (schluessel !== null && !s) return { ok: false, text: "Vier Grenzen in Prozent, von oben nach unten kleiner (z. B. 89, 76, 63, 50)." };
  await pruefungsSchluesselSetzen(dbId, s && !istStandard(s) ? s : null);
  revalidatePath(`/pruefungen/${dbId}`);
  return { ok: true, text: s && !istStandard(s) ? "Notenschlüssel gespeichert – die Probeschularbeit rechnet ab jetzt damit." : "Wieder der Standard-Schlüssel." };
}
