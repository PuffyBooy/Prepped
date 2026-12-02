"use server";
/**
 * Server-Funktionen für Admin → Pläne (Etappe 3). JEDE Funktion prüft zuerst mit adminPflicht(), dass wirklich der Admin sie aufruft.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { pruefeFormular, pruefeText, pruefeTexte, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { nutzerSuchen, type NutzerTreffer } from "@/lib/nutzer-suche";
import { codeAnzeigen, codesErzeugen, plaeneLesen, planSpeichern, startphaseSpeichern, zuweisen, zuweisungBeenden } from "@/lib/plaene";
import { codeAktivSetzen, ZIEL_ARTEN, ZIEL_TEXT, zielName, type ZielArt } from "@/lib/plaene-admin";
import { AUFGABEN, FUNKTIONS_LISTE, GRENZEN_LISTE } from "@/lib/plaene-katalog";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, planZuweisung } from "@/lib/db/schema";
import { datumKurz, heuteInWien, wienZuDate } from "@/lib/zeit";

export type PlanErgebnis = { ok: boolean; text: string; codes?: string[] };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
/** Worauf sich eine Plan-Zuweisung bezieht – für die Filter im Protokoll (Person → zielId, Schule/Klasse → schuleId) */
async function zuweisungBezug(art: string, zielId: string): Promise<{ schuleId?: number | null; zielId?: string | null }> {
  if (art === "person") return { zielId };
  const n = Number(zielId);
  if (!Number.isSafeInteger(n) || n <= 0) return {};
  if (art === "schule") return { schuleId: n };
  if (art === "klasse") {
    const [k] = await db.select({ schuleId: klasse.schuleId }).from(klasse).where(eq(klasse.id, n));
    return { schuleId: k?.schuleId ?? null };
  }
  return {};
}

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const datumGueltig = (d: string) => DATUM.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z"));

function neuLaden() {
  revalidatePath("/admin/plaene");
}

/* ---------- Startphase ---------- */

export async function startphaseAktion(_v: PlanErgebnis | null, formular: FormData): Promise<PlanErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = z
    .object({
      an: z.boolean(),
      bis: z.string().refine(datumGueltig, "Bitte ein gültiges Enddatum angeben."),
      vorlaufTage: z.coerce.number({ message: "Vorlauf: bitte eine Zahl." }).int("Vorlauf: bitte ganze Tage.").min(0).max(365, "Vorlauf: höchstens 365 Tage."),
      gruenderMonate: z.coerce.number({ message: "Gründer-Vorteil: bitte eine Zahl." }).int("Gründer-Vorteil: bitte ganze Monate.").min(0).max(36, "Gründer-Vorteil: höchstens 36 Monate."),
    })
    .safeParse({
      an: formular.get("an") === "on",
      bis: text(formular, "bis"),
      vorlaufTage: text(formular, "vorlaufTage") || "0",
      gruenderMonate: text(formular, "gruenderMonate") || "0",
    });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  await startphaseSpeichern(g.data);
  await protokollieren(
    "info",
    "plaene",
    `Startphase ${g.data.an ? "an" : "aus"}, bis ${g.data.bis}, Vorlauf ${g.data.vorlaufTage} Tage, Gründer-Vorteil ${g.data.gruenderMonate} Monate`,
    wer(ich),
  );
  neuLaden();
  return { ok: true, text: "Gespeichert." };
}

/* ---------- Pläne ---------- */

export async function planAktion(planId: number, _v: PlanErgebnis | null, formular: FormData): Promise<PlanErgebnis> {
  planId = pruefeZahl(planId, "plan");
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const p = (await plaeneLesen()).find((x) => x.id === planId);
  if (!p) return { ok: false, text: "Diesen Plan gibt es nicht." };
  const name = text(formular, "name");
  if (name.length < 2 || name.length > 60) return { ok: false, text: "Bitte einen Namen mit 2 bis 60 Zeichen angeben." };
  const beschreibung = text(formular, "beschreibung").slice(0, 500);
  // unbekannte Schlüssel (z. B. aus einer neueren Version) bleiben erhalten
  const flags: Record<string, boolean> = { ...(p.flags ?? {}) };
  for (const f of FUNKTIONS_LISTE) flags[f] = formular.get(`flag_${f}`) === "on";
  const limits: Record<string, number> = { ...(p.limits ?? {}) };
  for (const g of GRENZEN_LISTE) {
    const roh = text(formular, `limit_${g}`);
    const n = Number(roh);
    if (roh === "" || !Number.isInteger(n) || n < 0 || n > 100_000) return { ok: false, text: "Grenzen: bitte ganze Zahlen von 0 bis 100000." };
    limits[g] = n;
  }
  const modelle: Record<string, string> = { ...(p.modelle ?? {}) };
  for (const a of Object.keys(AUFGABEN)) {
    const m = text(formular, `modell_${a}`).slice(0, 100);
    if (m && !/^[A-Za-z0-9._:\-/@]+$/.test(m)) return { ok: false, text: "Modell: nur Buchstaben, Ziffern, Punkt, Strich." };
    if (m) modelle[a] = m;
    else delete modelle[a];
  }
  await planSpeichern(planId, { name, beschreibung, aktiv: formular.get("aktiv") === "on", flags, limits, modelle });
  await protokollieren("info", "plaene", `Plan „${name}“ (${p.schluessel}) geändert`, wer(ich));
  neuLaden();
  return { ok: true, text: `„${name}“ gespeichert.` };
}

/* ---------- Zuweisungen ---------- */

/** Suchfeld „Person“: Schüler und Lehrkräfte zusammen (der Admin sieht auch E-Mails) */
export async function personSuchenAktion(suche: string, _art: "schueler" | "lehrkraft", ohne: string[] = []): Promise<NutzerTreffer[]> {
  suche = pruefeText(suche, "suche", 200);
  ohne = ohne === undefined ? [] : pruefeTexte(ohne, "ohne");
  await adminPflicht();
  const [a, b] = await Promise.all([nutzerSuchen(suche, "schueler", ohne, { mitEmail: true }), nutzerSuchen(suche, "lehrkraft", ohne, { mitEmail: true })]);
  return [...a, ...b].slice(0, 12);
}

export async function zuweisenAktion(_v: PlanErgebnis | null, formular: FormData): Promise<PlanErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const art = text(formular, "zielArt") as ZielArt;
  if (!ZIEL_ARTEN.includes(art)) return { ok: false, text: "Bitte wählen: Person, Klasse oder Schule." };
  const zielId = text(formular, `ziel_${art}`).slice(0, 100);
  if (!zielId) return { ok: false, text: art === "person" ? "Bitte zuerst eine Person suchen und auswählen." : `Bitte eine ${ZIEL_TEXT[art]} wählen.` };
  const name = await zielName(art, zielId);
  if (!name) return { ok: false, text: `Diese ${ZIEL_TEXT[art]} gibt es nicht.` };
  const planId = Number(text(formular, "planId"));
  const p = (await plaeneLesen()).find((x) => x.id === planId);
  if (!p) return { ok: false, text: "Bitte einen Plan wählen." };
  const bisText = text(formular, "bis");
  let bis: Date | null = null;
  if (bisText) {
    if (!datumGueltig(bisText)) return { ok: false, text: "Bitte ein gültiges Datum angeben (oder leer lassen)." };
    if (bisText < heuteInWien()) return { ok: false, text: "Das Datum liegt in der Vergangenheit." };
    // gilt bis einschließlich diesem Tag (Wiener Zeit)
    bis = wienZuDate(`${bisText}T23:59`);
  }
  const notiz = text(formular, "notiz").slice(0, 300);
  await zuweisen({ planId: p.id, zielArt: art, zielId, bis, notiz, grund: "manuell", erstelltVon: ich.id });
  const bisWort = bis ? `bis ${datumKurz(bis)}` : "ohne Ende";
  await protokollieren("info", "plaene", `Plan „${p.name}“ an ${ZIEL_TEXT[art]} ${name} gegeben (${bisWort})`, wer(ich), await zuweisungBezug(art, zielId));
  neuLaden();
  return { ok: true, text: `${name} hat jetzt ${p.name} (${bisWort}).` };
}

export async function zuweisungBeendenAktion(id: number): Promise<PlanErgebnis> {
  id = pruefeZahl(id, "id");
  const ich = await adminPflicht();
  const [zw] = await db.select({ zielArt: planZuweisung.zielArt, zielId: planZuweisung.zielId }).from(planZuweisung).where(eq(planZuweisung.id, id));
  await zuweisungBeenden(id);
  const zielText = zw ? ` (${ZIEL_TEXT[zw.zielArt as ZielArt] ?? zw.zielArt} ${(await zielName(zw.zielArt as ZielArt, zw.zielId)) ?? zw.zielId})` : "";
  await protokollieren("info", "plaene", `Plan-Zuweisung #${id} beendet (Plan entzogen)${zielText}`, wer(ich), zw ? await zuweisungBezug(zw.zielArt, zw.zielId) : undefined);
  neuLaden();
  return { ok: true, text: "Beendet." };
}

/* ---------- Einlösecodes ---------- */

export async function codesAktion(_v: PlanErgebnis | null, formular: FormData): Promise<PlanErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = z
    .object({
      planId: z.coerce.number().int(),
      laufzeitTage: z.coerce.number({ message: "Laufzeit: bitte eine Zahl." }).int().min(1, "Laufzeit: mindestens 1 Tag.").max(3650, "Laufzeit: höchstens 3650 Tage."),
      maxEinloesungen: z.coerce.number({ message: "Einlösungen: bitte eine Zahl." }).int().min(1, "Einlösungen: mindestens 1.").max(100_000),
      anzahl: z.coerce.number({ message: "Anzahl: bitte eine Zahl." }).int().min(1, "Anzahl: mindestens 1.").max(500, "Höchstens 500 Codes auf einmal."),
      gueltigBis: z.string().refine((d) => d === "" || datumGueltig(d), "Gültig bis: bitte ein gültiges Datum (oder leer)."),
      vorsilbe: z.string().regex(/^[A-Za-z0-9-]{0,8}$/, "Vorsilbe: höchstens 8 Buchstaben oder Ziffern."),
      notiz: z.string().max(300),
    })
    .safeParse({
      planId: text(formular, "planId") || "0",
      laufzeitTage: text(formular, "laufzeitTage"),
      maxEinloesungen: text(formular, "maxEinloesungen"),
      anzahl: text(formular, "anzahl"),
      gueltigBis: text(formular, "gueltigBis"),
      vorsilbe: text(formular, "vorsilbe"),
      notiz: text(formular, "notiz"),
    });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const p = (await plaeneLesen()).find((x) => x.id === g.data.planId);
  if (!p) return { ok: false, text: "Bitte einen Plan wählen." };
  const codes = await codesErzeugen({ ...g.data, gueltigBis: g.data.gueltigBis || null, erstelltVon: ich.id });
  if (!codes.length) return { ok: false, text: "Es konnten keine Codes erzeugt werden. Bitte nochmal versuchen." };
  await protokollieren("info", "plaene", `${codes.length} Einlösecode(s) für „${p.name}“ erzeugt (${g.data.laufzeitTage} Tage${g.data.notiz ? ", " + g.data.notiz : ""})`, wer(ich));
  neuLaden();
  return { ok: true, text: `${codes.length} ${codes.length === 1 ? "Code" : "Codes"} für ${p.name} erzeugt.`, codes: codes.map(codeAnzeigen) };
}

export async function codeAktivAktion(id: number, aktiv: boolean): Promise<PlanErgebnis> {
  id = pruefeZahl(id, "id");
  aktiv = pruefeWahr(aktiv, "aktiv");
  const ich = await adminPflicht();
  const code = await codeAktivSetzen(id, aktiv);
  if (!code) return { ok: false, text: "Diesen Code gibt es nicht." };
  await protokollieren("info", "plaene", `Einlösecode ${codeAnzeigen(code)} ${aktiv ? "wieder aktiviert" : "deaktiviert"}`, wer(ich));
  neuLaden();
  return { ok: true, text: aktiv ? "Aktiviert." : "Deaktiviert." };
}
