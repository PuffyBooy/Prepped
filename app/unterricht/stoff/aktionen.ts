"use server";
import { demoGesperrt } from "@/lib/session";
/**
 * Server-Funktionen für den Baukasten: Themen, Seiten, Material, KI-Aufträge.
 * Jede prüft die Rolle (Lehrkraft/Admin) und ob das Thema bzw. Material der Person gehört.
 */
import { revalidatePath } from "next/cache";
import { podcastsBereit } from "@/lib/stimme";
import { redirect } from "next/navigation";
import { z } from "zod";
import { bloeckeSchema, neueId, videoLinkLesen, webLinkLesen } from "@/lib/bloecke";
import { fachLesen, RESERVIERT, SLUG, themaLesen } from "@/lib/inhalte";
import { auftragAnlegen, auftragLesen, auftragStarten, auftragStatus, budgetStand, VORLAGEN, type KiErgebnis, type Vorlage } from "@/lib/ki-bau";
import { darfKurs, kurseDerLehrkraft } from "@/lib/kurse";
import { darfMaterialVerwalten, doppelteZusammenlegen, EINGEFUEGT_MAX, EINGEFUEGT_MIN, linkAnlegen, MATERIAL_TEXT_MAX, materialAendern, materialAusText, materialLesen, materialLoeschen, materialUebernehmen } from "@/lib/material";
import { material as materialTabelle, pruefung as pruefungTabelle } from "@/lib/db/schema";
import { VORSCHLAG_MAX_SEITEN, VORSCHLAG_ZUSAETZE } from "@/lib/ki-klaeren";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { TRANSKRIPT_MAX_ZEICHEN, transkriptAusfuehren, transkriptBereit, transkriptSaeubern, transkriptVormerken } from "@/lib/transkript";
import { mitschriftTextVormerken } from "@/lib/mitschrift-text";
import { auszugAusfuehren, auszugVormerken } from "@/lib/pdf-auszug";
import { jobEinreihen } from "@/lib/jobs";
import { protokollieren } from "@/lib/protokoll";
import { themaInfosLesen } from "@/lib/kurse";
import { vorschlagAnlegen } from "@/lib/vorschlaege";
import { lehrkraftPflicht, type AktuellerNutzer } from "@/lib/session";
import {
  darfThemaBearbeiten,
  dbThemaAendern,
  dbThemaAnlegen,
  dbThemaLesen,
  dbThemaLoeschen,
  fachAnlegen,
  freierSlug,
  seiteAnlegen,
  seiteEinstellungen,
  seiteLesen,
  seiteLoeschen,
  seiteSpeichern,
  seitenDesThemas,
  seitenOrdnen,
  slugAus,
  versionLesen,
} from "@/lib/stoff";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { pruefeAuswahl, pruefeFormular, pruefeText, pruefeTextOderNull, pruefeWahr, pruefeZahl, pruefeZahlen } from "@/lib/eingaben";
import { stapelGrenzen, stapelStartGrund, stoffBauAbbrechen, stoffBauAntworten, stoffBauBauen, stoffBauStarten, stoffBauThemaFreigeben, stoffBauThemaNochmal, stoffBauThemaVerwerfen, stoffBauUebernehmen, stoffBauVerwerfen } from "@/lib/stoff-bau";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { heuteInWien } from "@/lib/zeit";

export type Ergebnis = { ok: boolean; text: string; id?: number };

const wer = (ich: AktuellerNutzer) => ({ id: ich.id, name: ich.benutzername });
const THEMA_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;

async function themaPruefen(themaId: string) {
  const ich = await lehrkraftPflicht();
  if (!THEMA_ID.test(themaId) || !(await darfThemaBearbeiten(ich, themaId))) throw new NutzerFehler("Dieses Thema gehört nicht dir.");
  return ich;
}

async function seitePruefen(seiteId: number) {
  const ich = await lehrkraftPflicht();
  const s = Number.isInteger(seiteId) && seiteId > 0 ? await seiteLesen(seiteId) : null;
  if (!s || !(await darfThemaBearbeiten(ich, s.themaId))) throw new NutzerFehler("Diese Seite gehört nicht dir.");
  return { ich, s };
}

function neuLaden(themaId: string) {
  revalidatePath(`/unterricht/stoff/thema/${themaId}`);
  revalidatePath("/unterricht/stoff");
  revalidatePath(`/${themaId}`, "layout");
}

/* ------------------------------ Themen ------------------------------ */

const datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Bitte ein Datum wählen.");
const themaSchema = z.object({
  titel: z.string().trim().min(2, "Bitte einen Titel eingeben.").max(120),
  datum,
  beschreibung: z.string().trim().max(400),
});

export async function themaAnlegenAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const t = await themaAusFormular(ich, f);
  if ("text" in t) return t;
  redirect(`/unterricht/stoff/thema/${t.themaId}`);
}

/** Thema aus den Feldern fach/fachName/titel/datum/beschreibung/kurs anlegen (Formular „Neues Thema“ und die Start-Karten) */
async function themaAusFormular(ich: AktuellerNutzer, f: FormData): Promise<{ ok: false; text: string } | { themaId: string }> {
  const g = themaSchema.safeParse({ titel: f.get("titel"), datum: f.get("datum"), beschreibung: f.get("beschreibung") ?? "" });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  let fach = String(f.get("fach") ?? "");
  if (fach === "__neu") {
    const name = String(f.get("fachName") ?? "").trim();
    if (name.length < 2 || name.length > 40) return { ok: false, text: "Bitte einen Namen für das neue Fach eingeben." };
    fach = slugAus(name);
    if (RESERVIERT.has(fach)) fach = `${fach}-fach`;
    if (!(await fachLesen(fach))) await fachAnlegen(ich, fach, name);
  }
  if (!SLUG.test(fach) || !(await fachLesen(fach))) return { ok: false, text: "Bitte ein Fach wählen." };
  const kursId = Number(f.get("kurs") || 0) || null;
  if (kursId && !(await darfKurs(ich, kursId))) return { ok: false, text: "Dieser Kurs gehört nicht zu dir." };
  // freie Adresse im Fach (auch Themen aus Dateien beachten)
  const wunsch = slugAus(g.data.titel);
  const belegt = new Set<string>();
  for (let i = 0; i < 50; i++) {
    const kandidat = i === 0 ? wunsch : `${wunsch}-${i + 1}`;
    if (!(await themaLesen(fach, kandidat, { auchUnsichtbare: true })) && !(await dbThemaLesen(fach, kandidat))) break;
    belegt.add(kandidat);
  }
  const slug = freierSlug(wunsch, belegt);
  await dbThemaAnlegen(ich, fach, slug, g.data, kursId);
  await protokollieren("info", "stoff", `Thema „${g.data.titel}“ (${fach}/${slug}) angelegt${kursId ? ` und Kurs #${kursId} zugewiesen` : ""}`, wer(ich));
  revalidatePath("/unterricht/stoff");
  return { themaId: `${fach}/${slug}` };
}

/**
 * Start-Karten im leeren Baukasten: Thema und gleich die erste Seite in einem Schritt.
 *   weg „material“: nur das Thema, dann auf dessen Seite zum Material und „Mit KI aus Material“
 *   weg „vorlage“/„leer“: Thema + leere Seite (Titel wie das Thema), dann in den Baukasten (dort Vorlage oder leer)
 */
export async function themaUndSeiteNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const weg = pruefeAuswahl(String(f.get("weg") ?? ""), ["material", "vorlage", "leer"], "weg");
  if (!f.get("datum")) f.set("datum", heuteInWien());
  const t = await themaAusFormular(ich, f);
  if ("text" in t) return t;
  if (weg === "material") redirect(`/unterricht/stoff/thema/${t.themaId}#material`);
  const id = await seiteErstellen(ich, t.themaId, String(f.get("titel") ?? "").trim(), "");
  redirect(`/baukasten/${id}`);
}

export async function themaAendernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const themaId = String(f.get("themaId") ?? "");
  const ich = await themaPruefen(themaId);
  const [fach, slug] = themaId.split("/");
  const t = await dbThemaLesen(fach, slug);
  if (!t) return { ok: false, text: "Themen aus Dateien kann nur der Admin im Code ändern." };
  const g = themaSchema.safeParse({ titel: f.get("titel"), datum: f.get("datum"), beschreibung: f.get("beschreibung") ?? "" });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  await dbThemaAendern(t.id, { ...g.data, sichtbar: f.get("sichtbar") === "ja", nachschlagen: f.get("nachschlagen") === "ja" });
  await protokollieren("info", "stoff", `Thema ${themaId} geändert`, wer(ich));
  neuLaden(themaId);
  return { ok: true, text: "Gespeichert." };
}

export async function themaLoeschenAktion(themaId: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaId = pruefeText(themaId, "themaId");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await themaPruefen(themaId);
  const [fach, slug] = themaId.split("/");
  const t = await dbThemaLesen(fach, slug);
  if (!t) return { ok: false, text: "Nur im Browser angelegte Themen können hier gelöscht werden." };
  await dbThemaLoeschen(t);
  await protokollieren("warnung", "stoff", `Thema „${t.titel}“ (${themaId}) mit allen Seiten gelöscht`, wer(ich));
  revalidatePath("/unterricht/stoff");
  redirect("/unterricht/stoff");
}

/* ------------------------------ Seiten ------------------------------ */

const ordnerSchema = z.string().trim().max(40, "Ordner: höchstens 40 Zeichen.");

export async function seiteNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const themaId = String(f.get("themaId") ?? "");
  const ich = await themaPruefen(themaId);
  const titel = String(f.get("titel") ?? "").trim();
  if (titel.length < 2 || titel.length > 120) return { ok: false, text: "Bitte einen Titel eingeben." };
  const ordner = ordnerSchema.safeParse(f.get("ordner") ?? "");
  if (!ordner.success) return { ok: false, text: ordner.error.issues[0].message };
  const id = await seiteErstellen(ich, themaId, titel, ordner.data);
  // gleich in den Baukasten (der alte Editor bleibt unter /unterricht/stoff/seite/<id> erreichbar)
  redirect(`/baukasten/${id}`);
}

/** Leere Seite im Thema anlegen (freie Adresse aus dem Titel) */
async function seiteErstellen(ich: AktuellerNutzer, themaId: string, titel: string, ordner: string) {
  const [fach, slug] = themaId.split("/");
  const t = await themaLesen(fach, slug, { auchUnsichtbare: true });
  const belegt = new Set([...(t?.bereiche.map((b) => b.slug) ?? []), ...(await seitenDesThemas(themaId)).map((s) => s.slug)]);
  const id = await seiteAnlegen(ich, themaId, { slug: freierSlug(slugAus(titel), belegt), titel, ordner });
  await protokollieren("info", "stoff", `Seite „${titel}“ in ${themaId} angelegt`, wer(ich));
  neuLaden(themaId);
  return id;
}

const seiteSchema = z.object({
  titel: z.string().trim().min(1, "Bitte einen Titel eingeben.").max(120),
  beschreibung: z.string().trim().max(300),
  ordner: ordnerSchema,
  sichtbar: z.boolean(),
  bloecke: bloeckeSchema,
});

/** Editor: ganze Seite speichern (Bausteine als JSON) */
export async function seiteSpeichernAktion(seiteId: number, daten: unknown, ki = false): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  ki = ki === undefined ? false : pruefeWahr(ki, "ki");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, s } = await seitePruefen(seiteId);
  const g = seiteSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: `Speichern geht nicht: ${g.error.issues[0].path.join(".")} – ${g.error.issues[0].message}` };
  // Links nur mit http(s) – sonst könnte ein „javascript:“-Link auf der Seite landen
  for (const b of g.data.bloecke) {
    if (b.typ !== "link" || !b.url.trim()) continue;
    const l = webLinkLesen(b.url);
    if (!l) return { ok: false, text: `Speichern geht nicht: Der Link „${b.url.slice(0, 60)}“ ist keine gültige Adresse (https://…).` };
    b.url = l.url;
  }
  await seiteSpeichern(ich, seiteId, g.data, ki ? "KI-Änderung" : "Bearbeitung");
  if (s.sichtbar !== g.data.sichtbar) await protokollieren("info", "stoff", `Seite „${g.data.titel}“ (${s.themaId}) ${g.data.sichtbar ? "freigegeben" : "versteckt"}`, wer(ich));
  neuLaden(s.themaId);
  revalidatePath(`/unterricht/stoff/seite/${seiteId}`);
  return { ok: true, text: "Gespeichert." };
}

/** Allgemeiner Stoff (gehört niemandem)? Dann dürfen Lehrkräfte Änderungen nur vorschlagen. */
async function istAllgemein(themaId: string) {
  return !(await themaInfosLesen()).get(themaId)?.besitzerId;
}

/** Lehrkraft schickt eine neue Fassung einer allgemeinen Seite als Vorschlag – gilt erst nach Freigabe durch den Admin. */
export async function vorschlagSchickenAktion(seiteId: number, daten: unknown, notiz: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  notiz = pruefeText(notiz, "notiz");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const s = Number.isInteger(seiteId) && seiteId > 0 ? await seiteLesen(seiteId) : null;
  if (!s || !(await istAllgemein(s.themaId))) return { ok: false, text: "Vorschläge gehen nur für den allgemeinen Stoff." };
  const g = seiteSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: `Schicken geht nicht: ${g.error.issues[0].path.join(".")} – ${g.error.issues[0].message}` };
  for (const b of g.data.bloecke) {
    if (b.typ !== "link" || !b.url.trim()) continue;
    const l = webLinkLesen(b.url);
    if (!l) return { ok: false, text: `Der Link „${b.url.slice(0, 60)}“ ist keine gültige Adresse (https://…).` };
    b.url = l.url;
  }
  await vorschlagAnlegen(ich, { themaId: s.themaId, seiteId, text: notiz, bloecke: g.data.bloecke });
  await protokollieren("info", "stoff", `Vorschlag zu „${s.titel}“ (${s.themaId})`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Geschickt. Sobald der Admin freigibt, gilt es für alle." };
}

/** Nur ein Hinweis (z. B. Fehler auf einer Seite aus einer Datei, die man nicht im Baukasten ändern kann) */
export async function vorschlagHinweisAktion(themaId: string, text: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaId = pruefeText(themaId, "themaId");
  text = pruefeText(text, "text");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  if (!THEMA_ID.test(themaId) || !(await istAllgemein(themaId))) return { ok: false, text: "Vorschläge gehen nur für den allgemeinen Stoff." };
  if (text.trim().length < 3) return { ok: false, text: "Bitte kurz schreiben, was geändert werden soll." };
  await vorschlagAnlegen(ich, { themaId, text });
  await protokollieren("info", "stoff", `Hinweis zu ${themaId}`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Geschickt – danke!" };
}

export async function seiteSichtbarAktion(seiteId: number, sichtbar: boolean): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  sichtbar = pruefeWahr(sichtbar, "sichtbar");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, s } = await seitePruefen(seiteId);
  await seiteEinstellungen(seiteId, { sichtbar });
  await protokollieren("info", "stoff", `Seite „${s.titel}“ (${s.themaId}) ${sichtbar ? "freigegeben" : "versteckt"}`, wer(ich));
  neuLaden(s.themaId);
  return { ok: true, text: sichtbar ? "Freigegeben." : "Versteckt." };
}

export async function seiteVerschiebenAktion(seiteId: number, richtung: -1 | 1): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  richtung = pruefeAuswahl(richtung, [-1, 1] as const, "richtung");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { s } = await seitePruefen(seiteId);
  const liste = (await seitenDesThemas(s.themaId)).map((x) => x.id);
  const i = liste.indexOf(seiteId);
  const j = i + richtung;
  if (i < 0 || j < 0 || j >= liste.length) return { ok: true, text: "" };
  [liste[i], liste[j]] = [liste[j], liste[i]];
  await seitenOrdnen(s.themaId, liste);
  neuLaden(s.themaId);
  return { ok: true, text: "" };
}

export async function seiteLoeschenAktion(seiteId: number): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, s } = await seitePruefen(seiteId);
  await seiteLoeschen(seiteId);
  await protokollieren("warnung", "stoff", `Seite „${s.titel}“ (${s.themaId}) gelöscht`, wer(ich));
  neuLaden(s.themaId);
  redirect(`/unterricht/stoff/thema/${s.themaId}`);
}

export async function versionHolenAktion(seiteId: number, versionId: number) {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  versionId = pruefeZahl(versionId, "versionId");
  await seitePruefen(seiteId);
  return versionLesen(seiteId, versionId);
}

/* ------------------------------ KI ------------------------------ */

const kiSchema = z.object({
  vorlage: z.enum(Object.keys(VORLAGEN) as [Vorlage, ...Vorlage[]]),
  auftrag: z.string().trim().max(4000, "Auftrag: höchstens 4000 Zeichen."),
  materialIds: z.array(z.coerce.number().int().positive()).max(100, "Höchstens 100 Materialien auf einmal."),
  ordner: ordnerSchema,
});

async function materialIdsPruefen(ich: AktuellerNutzer, ids: number[]) {
  for (const id of ids) {
    const m = await materialLesen(id);
    if (!m || !darfMaterialVerwalten(ich, m)) throw new NutzerFehler("Dieses Material gehört nicht dir.");
  }
}

const eingefuegtSchema = z.string().trim().max(MATERIAL_TEXT_MAX, `Der eingefügte Text ist zu lang (höchstens ${MATERIAL_TEXT_MAX.toLocaleString("de-AT")} Zeichen).`);

/** „Stoff als Text einfügen“: als .txt-Material im Thema speichern, damit die KI ihn wie anderes Material liest */
async function eingefuegtAlsMaterial(ich: AktuellerNutzer, themaId: string, text: string): Promise<number | null> {
  if (!text) return null;
  if (text.length < 20) throw new NutzerFehler("Der eingefügte Text ist zu kurz (mindestens 20 Zeichen).");
  return materialAusText(ich, { text, titel: `Eingefügter Text: ${text.split("\n")[0].slice(0, 60).trim()}`, themaId });
}

export async function kiSeiteNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const themaId = String(f.get("themaId") ?? "");
  const ich = await themaPruefen(themaId);
  const warten = bremse("kiSeiten", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const g = kiSchema.safeParse({ vorlage: f.get("vorlage"), auftrag: f.get("auftrag") ?? "", materialIds: f.getAll("material"), ordner: f.get("ordner") ?? "" });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  if (g.data.vorlage === "eigen" && g.data.auftrag.length < 5) return { ok: false, text: "Bitte beschreibe, was die Seite enthalten soll." };
  const t = eingefuegtSchema.safeParse(f.get("text") ?? "");
  if (!t.success) return { ok: false, text: t.error.issues[0].message };
  if (!g.data.materialIds.length && !t.data && g.data.auftrag.length < 5) return { ok: false, text: "Bitte Material auswählen, Stoff als Text einfügen oder einen Auftrag schreiben." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  try {
    await materialIdsPruefen(ich, g.data.materialIds);
    const textId = await eingefuegtAlsMaterial(ich, themaId, t.data);
    if (textId && !g.data.materialIds.includes(textId)) g.data.materialIds.push(textId);
  } catch (e) {
    return { ok: false, text: fehlerText(e, "stoff") };
  }
  // „Gleich dazu erstellen“: weitere Lernarten aus demselben Material, danach Hörfassung und Podcast (ElevenLabs)
  const dazu = new Set(f.getAll("dazu").map(String));
  const stimme = await podcastsBereit();
  const extra = (["lernkarten", "uebungen"] as const).filter((v) => dazu.has(v) && v !== g.data.vorlage);
  const id = await auftragAnlegen(ich, { art: "neu", themaId, ...g.data });
  const weitere: number[] = [];
  // Grundlage ist dasselbe Material und die eben gebaute Seite (steht beim Ausführen schon im Thema)
  const grundlage = `Passend zur neuen Seite in diesem Thema${g.data.auftrag ? ` (Auftrag dafür: ${g.data.auftrag.slice(0, 600)})` : ""}.`;
  for (const v of extra) weitere.push(await auftragAnlegen(ich, { art: "neu", themaId, vorlage: v, auftrag: grundlage, materialIds: g.data.materialIds, ordner: g.data.ordner }));
  const hoer = stimme && dazu.has("hoerfassung");
  const podcast = stimme && dazu.has("podcast");
  // im Hintergrund über die Warteschlange (übersteht Neustarts); mit Extras als ein Job, der alles nacheinander macht
  if (weitere.length || hoer || podcast) await jobEinreihen("gleich_dazu", { id, weitere, themaId, hoer, podcast, ich }, { schluessel: `ki_seite:${id}`, userId: ich.id });
  else await jobEinreihen("ki_seite", { auftragId: id, ich }, { schluessel: `ki_seite:${id}`, userId: ich.id });
  revalidatePath(`/unterricht/stoff/thema/${themaId}`);
  const mehr = [...extra.map((v) => VORLAGEN[v].name), ...(hoer ? ["Hörfassung"] : []), ...(podcast ? ["Podcast"] : [])];
  return {
    ok: true,
    text: `Die KI baut die Seite${mehr.length ? ` und danach ${mehr.join(", ")}` : ""}. Das dauert ${mehr.length ? "ein paar" : "meist 1–3"} Minuten – du kannst inzwischen weiterarbeiten.`,
    id,
  };
}

/* ------------------------------ „KI schlägt vor“ → mehrere Seiten auf einmal bauen ------------------------------ */

const ZUSATZ_IDS = Object.keys(VORSCHLAG_ZUSAETZE) as (keyof typeof VORSCHLAG_ZUSAETZE)[];

const seitenBauSchema = z.object({
  themaId: z.string().max(200),
  materialIds: z.array(z.coerce.number().int().positive()).max(100, "Höchstens 100 Materialien auf einmal."),
  text: eingefuegtSchema.default(""),
  /** Wunsch der Lehrkraft bzw. der Auftrag aus dem Gespräch – gilt für alle Seiten */
  auftrag: z.string().trim().max(4000, "Auftrag: höchstens 4000 Zeichen.").default(""),
  ordner: ordnerSchema.default(""),
  seiten: z
    .array(
      z.object({
        vorlage: z.enum([...(Object.keys(VORLAGEN) as Vorlage[]), ...ZUSATZ_IDS] as [string, ...string[]]),
        schwerpunkt: z.string().trim().max(600, "Schwerpunkt: höchstens 600 Zeichen.").default(""),
      }),
    )
    .max(VORSCHLAG_MAX_SEITEN + ZUSATZ_IDS.length, "Zu viele Seiten auf einmal.")
    .default([]),
});

/** „Ohne Vorschlag gleich bauen“: diese Seiten, wenn nichts gewählt ist */
const STANDARD_SEITEN: { vorlage: Vorlage; schwerpunkt: string }[] = [
  { vorlage: "stoff", schwerpunkt: "" },
  { vorlage: "lernkarten", schwerpunkt: "" },
  { vorlage: "uebungen", schwerpunkt: "" },
];

/**
 * Baut die angehakten Seiten aus dem Vorschlag der KI (oder die Standard-Auswahl) – je Seite ein KI-Auftrag wie bei
 * kiSeiteNeuAktion, alles Entwürfe. Die erste Seite läuft zuerst, die weiteren danach aus demselben (zwischengespeicherten)
 * Material; Hörfassung (der ersten Seite) und Podcast zuletzt – als ein Job „gleich_dazu“.
 */
export async function kiSeitenBauenAktion(daten: unknown): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const g = seitenBauSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const { themaId, auftrag, ordner } = g.data;
  const materialIds = [...new Set(g.data.materialIds)];
  let ich: AktuellerNutzer;
  try {
    ich = await themaPruefen(themaId);
  } catch (e) {
    // direkt aufgerufen (nicht als Formular-Aktion): Meldung zurückgeben statt werfen; Weiterleitungen (Login) durchlassen
    if (e instanceof NutzerFehler) return { ok: false, text: e.message };
    throw e;
  }
  const warten = bremse("kiSeiten", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const gewaehlt = g.data.seiten.length ? g.data.seiten : STANDARD_SEITEN;
  const seiten = gewaehlt.filter((x): x is { vorlage: Vorlage; schwerpunkt: string } => x.vorlage in VORLAGEN).slice(0, VORSCHLAG_MAX_SEITEN);
  const zusatz = new Set(gewaehlt.map((x) => x.vorlage).filter((v) => !(v in VORLAGEN)));
  if (!seiten.length) return { ok: false, text: "Bitte mindestens eine Seite anhaken." };
  if (seiten.some((x) => x.vorlage === "eigen" && x.schwerpunkt.length < 5 && auftrag.length < 5)) return { ok: false, text: "Bitte beschreibe bei „Eigener Auftrag“, was die Seite enthalten soll." };
  if (!materialIds.length && !g.data.text && auftrag.length < 5) return { ok: false, text: "Bitte Material auswählen, Stoff als Text einfügen oder einen Wunsch schreiben." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  try {
    await materialIdsPruefen(ich, materialIds);
    const textId = await eingefuegtAlsMaterial(ich, themaId, g.data.text);
    if (textId && !materialIds.includes(textId)) materialIds.push(textId);
  } catch (e) {
    return { ok: false, text: fehlerText(e, "stoff") };
  }
  const stimme = zusatz.size ? await podcastsBereit() : false;
  const andere = (i: number) =>
    seiten.length > 1
      ? `Teil eines Pakets aus ${seiten.length} neuen Seiten in diesem Thema (${seiten.map((x, j) => (j === i ? `diese: ${VORLAGEN[x.vorlage].name}` : VORLAGEN[x.vorlage].name)).join(", ")}) – bleib bei deinem Schwerpunkt und wiederhole nicht, was auf die anderen Seiten gehört.`
      : "";
  const ids: number[] = [];
  for (const [i, x] of seiten.entries()) {
    const text = [x.schwerpunkt ? `Schwerpunkt dieser Seite: ${x.schwerpunkt}` : "", auftrag ? `Wünsche der Lehrkraft (gelten für alle Seiten): ${auftrag}` : "", andere(i)]
      .filter(Boolean)
      .join("\n\n");
    ids.push(await auftragAnlegen(ich, { art: "neu", themaId, vorlage: x.vorlage, auftrag: text.slice(0, 6000), materialIds, ordner }));
  }
  const [id, ...weitere] = ids;
  const hoer = stimme && zusatz.has("hoerfassung");
  const podcast = stimme && zusatz.has("podcast");
  if (weitere.length || hoer || podcast) await jobEinreihen("gleich_dazu", { id, weitere, themaId, hoer, podcast, ich }, { schluessel: `ki_seite:${id}`, userId: ich.id });
  else await jobEinreihen("ki_seite", { auftragId: id, ich }, { schluessel: `ki_seite:${id}`, userId: ich.id });
  revalidatePath(`/unterricht/stoff/thema/${themaId}`);
  const namen = [...seiten.map((x) => VORLAGEN[x.vorlage].name), ...(hoer ? ["Hörfassung"] : []), ...(podcast ? ["Podcast"] : [])];
  return {
    ok: true,
    text: `Die KI baut ${namen.length === 1 ? `die Seite „${namen[0]}“` : `${namen.length} Teile: ${namen.join(", ")}`}. Das dauert ${namen.length > 1 ? "ein paar" : "meist 1–3"} Minuten – du kannst inzwischen weiterarbeiten. Alles bleibt Entwurf, bis du es freigibst.`,
    id,
  };
}

export async function kiSeiteAendernAktion(seiteId: number, auftrag: string, materialIds: number[]): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  auftrag = pruefeText(auftrag, "auftrag");
  materialIds = pruefeZahlen(materialIds, "materialIds");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, s } = await seitePruefen(seiteId);
  const warten = bremse("kiSeiten", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const text = auftrag.trim();
  if (text.length < 3 || text.length > 4000) return { ok: false, text: "Bitte beschreibe kurz, was die KI ändern soll." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  try {
    await materialIdsPruefen(ich, materialIds.slice(0, 100));
  } catch (e) {
    return { ok: false, text: fehlerText(e, "stoff") };
  }
  const id = await auftragStarten(ich, { art: "aendern", themaId: s.themaId, seiteId, vorlage: "eigen", auftrag: text, materialIds: materialIds.slice(0, 100) });
  return { ok: true, text: "Die KI arbeitet an der Änderung …", id };
}

/** Stand eines KI-Auftrags (der Editor fragt alle paar Sekunden nach) */
export async function auftragAbfragen(id: number): Promise<{ status: string; fehler: string | null; ergebnis: KiErgebnis | null; seiteId: number | null } | null> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await lehrkraftPflicht();
  const a = await auftragLesen(id);
  if (!a || a.userId !== ich.id) return null;
  return { status: a.status, fehler: a.fehler, ergebnis: a.status === "fertig" || a.status === "uebernommen" ? (a.ergebnis as KiErgebnis) : null, seiteId: a.seiteId };
}

export async function auftragErledigt(id: number, uebernommen: boolean): Promise<void> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  uebernommen = pruefeWahr(uebernommen, "uebernommen");
  const ich = await lehrkraftPflicht();
  const a = await auftragLesen(id);
  if (!a || a.userId !== ich.id) return;
  await auftragStatus(id, uebernommen ? "uebernommen" : "verworfen");
  revalidatePath(`/unterricht/stoff/thema/${a.themaId}`);
}

/* ------------------------------ Stoff hochladen: die KI macht Themen ------------------------------ */

const lehrerStoffBauSchema = z.object({
  // "" = die KI erkennt das Fach
  fach: z.string().regex(/^([a-z0-9][a-z0-9-]{0,40})?$/, "Dieses Fach gibt es nicht."),
  wofuer: z.string().trim().max(120, "„Wofür“: höchstens 120 Zeichen."),
  pruefungId: z.number().int().positive().nullable(),
  hinweis: z.string().trim().max(1000, "Hinweis: höchstens 1000 Zeichen."),
  materialIds: z.array(z.number().int().positive()).max(500),
  /** eingefügter Stoff als Text (wird zu einer .txt-Datei, zählt wie eine Datei) */
  text: z.string().max(EINGEFUEGT_MAX, `Text: höchstens ${EINGEFUEGT_MAX.toLocaleString("de-AT")} Zeichen.`).default(""),
  kursId: z.number().int().positive().nullable().optional(),
  /** true = ohne Rückfragen gleich bauen; false = zuerst mit der KI klären */
  gleich: z.boolean().default(false),
});

function stoffBauNeuLaden() {
  revalidatePath("/unterricht/stoff/hochladen");
  revalidatePath("/unterricht/stoff");
}

export async function lehrerStoffBauStartenAktion(daten: unknown): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const warten = bremse("stoffBau", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const g = lehrerStoffBauSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const eingefuegt = g.data.text.trim();
  if (eingefuegt && eingefuegt.length < EINGEFUEGT_MIN) return { ok: false, text: `Der eingefügte Text ist zu kurz (mindestens ${EINGEFUEGT_MIN} Zeichen).` };
  if (!g.data.materialIds.length && !eingefuegt) return { ok: false, text: "Bitte zuerst Dateien hochladen oder Text einfügen." };
  const grenzen = await stapelGrenzen(ich);
  if (g.data.materialIds.length + (eingefuegt ? 1 : 0) > grenzen.maxDateien) return { ok: false, text: `Höchstens ${grenzen.maxDateien} Dateien auf einmal.` };
  // Etappe 3: Stapel pro Monat laut Plan
  const zuViele = await stapelStartGrund(ich, grenzen);
  if (zuViele) return { ok: false, text: zuViele };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const fach = g.data.fach || null;
  if (fach && !(await fachLesen(fach))) return { ok: false, text: "Dieses Fach gibt es nicht." };
  try {
    await materialIdsPruefen(ich, [...new Set(g.data.materialIds)]);
  } catch (e) {
    return { ok: false, text: fehlerText(e, "stoff") };
  }
  const kurse = await kurseDerLehrkraft(ich);
  const kursId = g.data.kursId ?? null;
  if (kursId) {
    const k = kurse.find((x) => x.id === kursId);
    if (!k) return { ok: false, text: "Diesen Kurs unterrichtest du nicht." };
    if (fach && k.fach !== fach) return { ok: false, text: "Dieser Kurs passt nicht zum Fach." };
  }
  let wofuer = g.data.wofuer;
  if (g.data.pruefungId) {
    const [p] = await db.select().from(pruefungTabelle).where(eq(pruefungTabelle.id, g.data.pruefungId));
    // nur Prüfungen der eigenen Kurse (Admin: alle)
    if (!p || (ich.rolle !== "admin" && !kurse.some((k) => k.id === p.kursId))) return { ok: false, text: "Diese Prüfung gibt es in deinen Kursen nicht." };
    if (fach && p.fach !== fach) return { ok: false, text: "Diese Prüfung passt nicht zum Fach." };
    if (!wofuer) wofuer = p.titel;
  }
  // eingefügter Text → eigene .txt-Datei im Stapel (erst jetzt, wenn alle Prüfungen durch sind)
  const materialIds = eingefuegt ? [...g.data.materialIds, await materialAusText(ich, { text: eingefuegt, themaId: null })] : g.data.materialIds;
  const id = await stoffBauStarten(ich, { fach, stufe: null, wofuer, pruefungId: g.data.pruefungId, hinweis: g.data.hinweis, materialIds, kursId, gleich: g.data.gleich });
  await protokollieren("info", "ki", `Stoff-Bau #${id} gestartet (Lehrkraft, ${fach ?? "Fach erkennt die KI"}, ${materialIds.length} Dateien${eingefuegt ? ", davon 1 eingefügter Text" : ""})`, wer(ich));
  stoffBauNeuLaden();
  return {
    ok: true,
    text: g.data.gleich
      ? "Läuft. Die KI liest jetzt das Material – das dauert ein paar Minuten."
      : "Die KI liest jetzt das Material und meldet sich unten mit ihrem Vorschlag und Rückfragen.",
    id,
  };
}

/** Gespräch mit der KI vor dem Bauen: antworten, „Jetzt bauen“ oder abbrechen (Budget bei jeder Antwort und beim Bauen) */
export async function lehrerStoffBauChatAktion(id: number, was: "antworten" | "bauen" | "abbrechen", text?: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  was = pruefeAuswahl(was, ["antworten", "bauen", "abbrechen"] as const, "was");
  const antwort = pruefeTextOderNull(text ?? null, "text", 2000) ?? "";
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  if (was !== "abbrechen") {
    const warten = bremse(was === "antworten" ? "stoffBauChat" : "stoffBau", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const budget = await budgetStand(ich);
    if (!budget.aktiv) return { ok: false, text: budget.grund };
  }
  const r = was === "antworten" ? await stoffBauAntworten(ich, id, antwort) : was === "bauen" ? await stoffBauBauen(ich, id) : await stoffBauAbbrechen(ich, id);
  stoffBauNeuLaden();
  return r;
}

export async function lehrerStoffBauEntscheiden(id: number, uebernehmen: boolean): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  uebernehmen = pruefeWahr(uebernehmen, "uebernehmen");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const r = uebernehmen ? await stoffBauUebernehmen(ich, id) : await stoffBauVerwerfen(ich, id);
  stoffBauNeuLaden();
  revalidatePath("/", "layout");
  return r;
}

/** Ein Thema eines Stapels: freigeben (optional mit Kurs), verwerfen oder mit Hinweis nochmal bauen */
export async function lehrerStoffBauThemaAktion(
  id: number,
  themaId: string,
  was: "freigeben" | "verwerfen" | "nochmal",
  opt?: { kursId?: number | null; hinweis?: string },
): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  themaId = pruefeText(themaId, "themaId", 200);
  was = pruefeAuswahl(was, ["freigeben", "verwerfen", "nochmal"] as const, "was");
  const hinweis = pruefeTextOderNull(opt?.hinweis ?? null, "hinweis", 1000) ?? "";
  const kursRoh = opt?.kursId;
  const kursId = kursRoh === undefined ? undefined : kursRoh === null ? null : pruefeZahl(kursRoh, "kursId");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  if (was === "nochmal") {
    const warten = bremse("stoffBau", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const budget = await budgetStand(ich);
    if (!budget.aktiv) return { ok: false, text: budget.grund };
  }
  const r =
    was === "freigeben"
      ? await stoffBauThemaFreigeben(ich, id, themaId, kursId === undefined ? {} : { kursId })
      : was === "verwerfen"
        ? await stoffBauThemaVerwerfen(ich, id, themaId)
        : await stoffBauThemaNochmal(ich, id, themaId, hinweis);
  stoffBauNeuLaden();
  revalidatePath("/", "layout");
  return r;
}

/* ------------------------------ Material ------------------------------ */

export async function linkAnlegenAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const themaId = String(f.get("themaId") ?? "") || null;
  if (themaId && !(THEMA_ID.test(themaId) && (await darfThemaBearbeiten(ich, themaId)))) return { ok: false, text: "Dieses Thema gehört nicht dir." };
  const url = String(f.get("url") ?? "").trim();
  const titelEingabe = String(f.get("titel") ?? "").trim().slice(0, 200);
  // YouTube/Vimeo werden als Video eingebettet, alle anderen Links (GoodNotes, GeoGebra, Webseiten …) als Link-Karte
  const video = videoLinkLesen(url);
  const web = video ? null : webLinkLesen(url);
  if (!video && !web) return { ok: false, text: "Bitte einen vollständigen Link eingeben, der mit https:// beginnt." };
  if (url.length > 1000) return { ok: false, text: "Dieser Link ist zu lang." };
  const ziel = video ? video.link : web!.url;
  const titel = titelEingabe || (video ? `Video (${video.anbieter === "youtube" ? "YouTube" : "Vimeo"})` : web!.dienst ? `${web!.dienst}-Link` : web!.host);
  await linkAnlegen(ich, { url: ziel, titel, themaId });
  await protokollieren("info", "stoff", `${video ? "Video-Link" : "Link"} hinzugefügt: ${ziel}`, wer(ich));
  if (themaId) revalidatePath(`/unterricht/stoff/thema/${themaId}`);
  revalidatePath("/unterricht/material");
  return { ok: true, text: video ? "Video-Link gespeichert." : "Link gespeichert – im Baukasten mit dem Baustein „Link“ auf eine Seite setzen." };
}

export async function materialAendernAktion(id: number, d: { titel?: string; themaId?: string | null; mitschrift?: boolean; mitschriftDatum?: string | null }): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge, Format) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const g = z
    .object({
      titel: z.string().max(200).optional(),
      themaId: z.string().regex(THEMA_ID).nullable().optional(),
      mitschrift: z.boolean().optional(),
      mitschriftDatum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    })
    .strict()
    .safeParse(d);
  if (!g.success) return { ok: false, text: "Ungültige Eingabe." };
  d = g.data;
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const m = await materialLesen(id);
  if (!m || !darfMaterialVerwalten(ich, m)) return { ok: false, text: "Dieses Material gehört nicht dir." };
  const neu: { titel?: string; themaId?: string | null; mitschrift?: boolean; mitschriftDatum?: string | null } = {};
  if (d.mitschrift !== undefined) {
    if (m.art !== "datei") return { ok: false, text: "Nur Dateien (PDF, Fotos, Word …) können eine Mitschrift sein." };
    neu.mitschrift = d.mitschrift;
    if (!d.mitschrift) neu.mitschriftDatum = null;
  }
  if (d.mitschriftDatum !== undefined && (d.mitschrift ?? m.mitschrift)) neu.mitschriftDatum = d.mitschriftDatum;
  if (d.titel !== undefined) {
    const t = d.titel.trim().slice(0, 200);
    if (!t) return { ok: false, text: "Bitte einen Titel eingeben." };
    neu.titel = t;
  }
  if (d.themaId !== undefined) {
    if (d.themaId && !(THEMA_ID.test(d.themaId) && (await darfThemaBearbeiten(ich, d.themaId)))) return { ok: false, text: "Dieses Thema gehört nicht dir." };
    neu.themaId = d.themaId || null;
  }
  await materialAendern(id, neu);
  // neue Mitschrift (PDF/Foto): für den Tutor einmal abschreiben lassen
  if (neu.mitschrift && !m.mitschrift) await mitschriftTextVormerken(id, ich);
  if (m.themaId) revalidatePath(`/unterricht/stoff/thema/${m.themaId}`);
  if (neu.themaId) revalidatePath(`/unterricht/stoff/thema/${neu.themaId}`);
  revalidatePath("/unterricht/material");
  return { ok: true, text: "Gespeichert." };
}

export async function materialLoeschenAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const m = await materialLesen(id);
  if (!m || !darfMaterialVerwalten(ich, m)) return { ok: false, text: "Dieses Material gehört nicht dir." };
  await materialLoeschen(m);
  await protokollieren("info", "stoff", `Material „${m.titel}“ gelöscht`, wer(ich));
  if (m.themaId) revalidatePath(`/unterricht/stoff/thema/${m.themaId}`);
  revalidatePath("/unterricht/material");
  return { ok: true, text: "Gelöscht." };
}

/**
 * PDF (z. B. eine Mitschrift) unverändert online stellen: neue, sichtbare Seite im Thema des Materials, auf der das PDF
 * direkt angezeigt wird (und heruntergeladen werden kann). Gibt die id der Seite zurück.
 */
export async function pdfSeiteAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const m = await materialLesen(id);
  if (!m || !darfMaterialVerwalten(ich, m)) return { ok: false, text: "Dieses Material gehört nicht dir." };
  if (m.typ !== "application/pdf" || !m.datei) return { ok: false, text: "Das geht nur mit PDFs." };
  if (!m.themaId) return { ok: false, text: "Ordne das PDF erst einem Thema zu – dort kommt die Seite hin." };
  if (!(await darfThemaBearbeiten(ich, m.themaId))) return { ok: false, text: "Dieses Thema gehört nicht dir." };
  const [fach, slug] = m.themaId.split("/");
  const t = await themaLesen(fach, slug, { auchUnsichtbare: true });
  const belegt = new Set([...(t?.bereiche.map((b) => b.slug) ?? []), ...(await seitenDesThemas(m.themaId)).map((s) => s.slug)]);
  const titel = m.titel.trim().slice(0, 120) || "Mitschrift";
  const bloecke = bloeckeSchema.parse([{ id: neueId(), typ: "datei", materialId: m.id, titel: "", anzeigen: true }]);
  const seiteId = await seiteAnlegen(ich, m.themaId, { slug: freierSlug(slugAus(titel), belegt), titel, bloecke, sichtbar: true });
  await protokollieren("info", "stoff", `PDF „${m.titel}“ als Seite in ${m.themaId} online gestellt`, wer(ich));
  neuLaden(m.themaId);
  revalidatePath("/unterricht/material");
  return { ok: true, text: "Online – die Seite zeigt das PDF unverändert.", id: seiteId };
}

/** Mediathek: Material in ein weiteres Thema übernehmen (gleiche Datei, kein zusätzlicher Platz) */
export async function materialUebernehmenAktion(id: number, themaId: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge, Format) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  themaId = pruefeText(themaId, "themaId");
  if (!THEMA_ID.test(themaId)) return { ok: false, text: "Bitte ein Thema wählen." };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const m = await materialLesen(id);
  if (!m || !darfMaterialVerwalten(ich, m)) return { ok: false, text: "Dieses Material gehört nicht dir." };
  if (m.themaId === themaId) return { ok: false, text: "Es ist schon in diesem Thema." };
  if (!(await darfThemaBearbeiten(ich, themaId))) return { ok: false, text: "Dieses Thema gehört nicht dir." };
  await materialUebernehmen(ich, m, themaId);
  await protokollieren("info", "stoff", `Material „${m.titel}“ in ${themaId} übernommen`, wer(ich));
  revalidatePath(`/unterricht/stoff/thema/${themaId}`);
  revalidatePath("/unterricht/material");
  return { ok: true, text: "Übernommen – es braucht keinen zusätzlichen Platz." };
}

/** Mediathek: gleiche Dateien zusammenlegen (eine Datei für alle Einträge) */
export async function doppelteZusammenlegenAktion(sha256: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge, Format) – lib/eingaben.ts
  sha256 = pruefeText(sha256, "sha256");
  if (!/^[0-9a-f]{64}$/.test(sha256)) return { ok: false, text: "Ungültige Eingabe." };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const frei = await doppelteZusammenlegen(ich, sha256);
  const mb = Math.round(frei / 1048576);
  await protokollieren("info", "stoff", `Mediathek: doppelte Dateien zusammengelegt (${mb} MB frei)`, wer(ich));
  revalidatePath("/unterricht/material");
  return { ok: true, text: frei ? `Zusammengelegt – ${mb < 1 ? "unter 1" : mb} MB frei geworden.` : "Zusammengelegt." };
}

/* ------------------------------ Transkripte ------------------------------ */

async function transkriptMaterial(id: number) {
  const ich = await lehrkraftPflicht();
  const m = await materialLesen(pruefeZahl(id, "id"));
  if (!m || !darfMaterialVerwalten(ich, m)) return { ich, m: null };
  return { ich, m };
}

function materialSeitenNeu(m: { themaId: string | null }) {
  if (m.themaId) revalidatePath(`/unterricht/stoff/thema/${m.themaId}`);
  revalidatePath("/unterricht/material");
}

/** Transkript zum Ansehen/Korrigieren laden */
export async function transkriptLesenAktion(id: number): Promise<{ ok: boolean; text: string; transkript?: string }> {
  await funktionPflicht("stoff");
  const { m } = await transkriptMaterial(id);
  if (!m) return { ok: false, text: "Dieses Material gehört nicht dir." };
  return { ok: true, text: "", transkript: m.transkript ?? "" };
}

/** Transkript speichern (korrigiert oder bei Links von Hand eingefügt). Leer = Transkript löschen. */
export async function transkriptSpeichernAktion(id: number, roh: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  if (typeof roh !== "string" || roh.length > TRANSKRIPT_MAX_ZEICHEN + 10_000) return { ok: false, text: "Das Transkript ist zu lang." };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, m } = await transkriptMaterial(id);
  if (!m) return { ok: false, text: "Dieses Material gehört nicht dir." };
  if (m.art !== "video" && !(m.art === "link" && videoLinkLesen(m.url))) return { ok: false, text: "Transkripte gibt es nur für Videos." };
  const text = transkriptSaeubern(roh);
  await db
    .update(materialTabelle)
    .set(text ? { transkript: text, transkriptStatus: "fertig", transkriptQuelle: "hand", transkriptFehler: null, transkriptAm: new Date() } : { transkript: null, transkriptStatus: "", transkriptQuelle: null, transkriptFehler: null })
    .where(eq(materialTabelle.id, m.id));
  await protokollieren("info", "stoff", `Transkript ${text ? "gespeichert" : "gelöscht"}: „${m.titel}“`, { id: ich.id, name: ich.benutzername });
  materialSeitenNeu(m);
  return { ok: true, text: text ? "Transkript gespeichert." : "Transkript gelöscht." };
}

/** Video (nochmal) transkribieren lassen – kostet wieder */
export async function transkriptNeuAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { m } = await transkriptMaterial(id);
  if (!m) return { ok: false, text: "Dieses Material gehört nicht dir." };
  if (m.art !== "video" || !m.datei) return { ok: false, text: "Automatisch transkribieren geht nur bei hochgeladenen Videos." };
  if (!(await transkriptBereit())) return { ok: false, text: "Die Transkription ist ausgeschaltet oder es fehlt der ElevenLabs-Key (Admin → System → Material & Videos)." };
  if (m.transkriptStatus === "wartet" || m.transkriptStatus === "laeuft") {
    if (m.transkriptAm && Date.now() - m.transkriptAm.getTime() < 3 * 60 * 60_000) return { ok: false, text: "Das Transkript wird schon erstellt." };
  }
  await transkriptVormerken(m.id);
  await transkriptAusfuehren(m.id);
  materialSeitenNeu(m);
  return { ok: true, text: "Das Transkript wird neu erstellt …" };
}

/** Großes PDF (nochmal) für die KI aufbereiten – kostet */
export async function auszugNeuAktion(id: number): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, m } = await transkriptMaterial(id);
  if (!m) return { ok: false, text: "Dieses Material gehört nicht dir." };
  if (m.typ !== "application/pdf" || !m.datei) return { ok: false, text: "Aufbereiten geht nur bei PDFs." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  if ((m.auszugStatus === "wartet" || m.auszugStatus === "laeuft") && m.auszugAm && Date.now() - m.auszugAm.getTime() < 3 * 60 * 60_000) return { ok: false, text: "Das PDF wird schon aufbereitet." };
  await auszugVormerken(m.id);
  await auszugAusfuehren(m.id);
  materialSeitenNeu(m);
  return { ok: true, text: "Das PDF wird für die KI aufbereitet …" };
}
