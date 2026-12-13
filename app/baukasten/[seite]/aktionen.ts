"use server";
/**
 * Server-Funktionen des Baukastens (/baukasten/<seite>): Autospeichern mit Layout-Blöcken, Versionen, KI.
 * Rechte wie beim alten Editor (app/unterricht/stoff/aktionen.ts → seitePruefen): Lehrkraft/Admin und
 * darfThemaBearbeiten (Admin alles, Lehrkräfte ihre eigenen Themen).
 * Etappe 5 (Schalter „baukasten_schueler“): auf Gruppen-Lernstoff auch Schüler:innen – geprüft an EINER Stelle,
 * lib/baukasten-schueler.ts (baukastenZugang); die KI dann nur mit Plus, Eltern-OK und Budget (baukastenKiGrund).
 */
import { revalidatePath } from "next/cache";
import { bloeckeFlach, bloeckeZuText, seitenBloeckeSchema, verwendeteMaterialien, webLinkLesen, type SeitenBlock } from "@/lib/bloecke";
import { baukastenKiGrund, baukastenZugang, darfMaterialImBaukasten, originaleGrund } from "@/lib/baukasten-schueler";
import { KI_AKTIONEN, KI_SEITE_ZU_GROSS, kiBaustein, kiGanzeSeite, kiSeiteZuGross, type KiAktion, type KiBausteinErgebnis, type KiSeitenErgebnis } from "@/lib/baukasten/ki";
import { pruefeAuswahl, pruefeText, pruefeWahr, pruefeZahl, pruefeZahlen } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { fachLesen } from "@/lib/inhalte";
import { baukastenKlaerKontext, kiKlaeren, klaerVerlaufSchema, type KlaerAntwort } from "@/lib/ki-klaeren";
import { datenAttribut, datenText } from "@/lib/ki-sicher";
import { materialLesen } from "@/lib/material";
import { demoGesperrt, nutzerPflicht } from "@/lib/session";
import { seiteBaukastenSpeichern, seiteRohLesen, versionenLesen, versionRohLesen } from "@/lib/stoff";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { datumMitZeit } from "@/lib/zeit";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { kiBuchen } from "@/lib/baukasten-modus";

async function seitePruefen(seiteId: number) {
  const ich = await nutzerPflicht();
  const s = Number.isInteger(seiteId) && seiteId > 0 ? await seiteRohLesen(seiteId) : null;
  // Wer darf: lib/baukasten-schueler.ts (Lehrkraft/Admin wie bisher, mit Schalter auch Schüler:innen auf Gruppen-Lernstoff)
  const zugang = s ? await baukastenZugang(ich, s) : null;
  if (!s || !zugang) throw new NutzerFehler("Diese Seite gehört nicht dir.");
  return { ich, s, zugang };
}

export type Versionen = { id: number; text: string }[];
export type SpeichernErgebnis = { ok: boolean; text: string; version?: boolean; versionen?: Versionen };

async function versionenListe(seiteId: number): Promise<Versionen> {
  return (await versionenLesen(seiteId)).map((v) => ({ id: v.id, text: `${datumMitZeit(v.erstelltAm)} – „${v.titel}“${v.grund ? ` (${v.grund})` : ""}` }));
}

/** Prüft und bereinigt die Blöcke (Schema mit Layouts, Links nur http/https) */
function bloeckePruefen(daten: unknown): { ok: true; bloecke: SeitenBlock[] } | { ok: false; text: string } {
  const g = seitenBloeckeSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: `Speichern geht nicht: ${g.error.issues[0].path.join(".")} – ${g.error.issues[0].message}` };
  // Links nur mit http(s) – sonst könnte ein „javascript:“-Link auf der Seite landen (auch in Spalten, Tabs …)
  for (const b of bloeckeFlach(g.data)) {
    if (b.typ !== "link" || !b.url.trim()) continue;
    const l = webLinkLesen(b.url);
    if (!l) return { ok: false, text: `Speichern geht nicht: Der Link „${b.url.slice(0, 60)}“ ist keine gültige Adresse (https://…).` };
    b.url = l.url;
  }
  return { ok: true, bloecke: g.data };
}

/** Autospeichern (und Strg+S mit `version`: die alte Fassung kommt sicher in die Versionen) */
export async function baukastenSpeichernAktion(seiteId: number, daten: unknown, version: boolean): Promise<SpeichernErgebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts; die Blöcke prüft das zod-Schema
  seiteId = pruefeZahl(seiteId, "seiteId");
  version = pruefeWahr(version, "version");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const { ich, s, zugang } = await seitePruefen(seiteId);
    const g = bloeckePruefen(daten);
    if (!g.ok) return g;
    // Schüler-Weg: keine (neuen) Originaldateien auf der Seite – geteilt wird nur die Lernseite (lib/baukasten-schueler.ts)
    const original = originaleGrund(zugang, verwendeteMaterialien(bloeckeFlach(s.bloecke)), verwendeteMaterialien(bloeckeFlach(g.bloecke)));
    if (original) return { ok: false, text: original };
    const r = await seiteBaukastenSpeichern(ich, seiteId, g.bloecke, { version, grund: version ? "gesichert" : "Baukasten" });
    if (r.geaendert) {
      revalidatePath(`/${s.themaId}`, "layout");
      revalidatePath(`/unterricht/stoff/seite/${seiteId}`);
      revalidatePath(`/unterricht/stoff/thema/${s.themaId}`);
    }
    return { ok: true, text: "Gespeichert.", version: r.version, versionen: r.version ? await versionenListe(seiteId) : undefined };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "baukasten") };
  }
}

export async function baukastenVersionenAktion(seiteId: number): Promise<Versionen> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  await seitePruefen(seiteId);
  return versionenListe(seiteId);
}

/** Eine Version mit ihren Layout-Blöcken holen (der Baukasten setzt sie ein und speichert mit Version) */
export async function baukastenVersionHolenAktion(seiteId: number, versionId: number) {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  versionId = pruefeZahl(versionId, "versionId");
  await seitePruefen(seiteId);
  return versionRohLesen(seiteId, versionId);
}

/** KI am gewählten Block: Antwort als Blöcke (Structured Output), der Baukasten setzt sie ein */
export async function baukastenKiAktion(
  seiteId: number,
  aktion: KiAktion,
  auswahl: unknown,
  materialIds: number[],
  wunsch = "",
): Promise<{ ok: true; ergebnis: KiBausteinErgebnis } | { ok: false; text: string }> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  // „lernseite“ nur über ./modus-aktionen.ts (Schalter baukasten_modi)
  aktion = pruefeAuswahl(aktion, (Object.keys(KI_AKTIONEN) as KiAktion[]).filter((a) => a !== "lernseite"), "aktion");
  materialIds = pruefeZahlen(materialIds, "materialIds");
  wunsch = pruefeText(wunsch, "wunsch", 4000);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const { ich, s, zugang } = await seitePruefen(seiteId);
    const g = bloeckePruefen([auswahl]);
    if (!g.ok) return { ok: false, text: "Der gewählte Block ist nicht gültig." };
    const warten = bremse("kiSeiten", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const kiGrund = await baukastenKiGrund(ich, zugang);
    if (kiGrund) return { ok: false, text: kiGrund };
    for (const id of materialIds.slice(0, 20)) {
      const m = await materialLesen(id);
      if (!m || !darfMaterialImBaukasten(ich, m, zugang)) return { ok: false, text: "Dieses Material gehört nicht dir." };
    }
    const fach = await fachLesen(s.themaId.split("/")[0]);
    // Etappe 15 (Schalter baukasten_modi): Schüler:innen buchen ins KI-Tageskontingent, ein Fehlversuch wird storniert
    const buchung = await kiBuchen(ich, zugang);
    if (buchung && !buchung.ok) return { ok: false, text: buchung.text };
    const ergebnis = await kiBaustein(ich, { aktion, auswahl: g.bloecke[0], seitenTitel: s.titel, fach: fach?.name ?? s.themaId.split("/")[0], umfeld: bloeckeFlach(s.bloecke), materialIds: materialIds.slice(0, 20), wunsch }).catch(async (e) => {
      if (buchung?.ok) await buchung.stornieren();
      throw e;
    });
    return { ok: true, ergebnis };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "baukasten-ki") };
  }
}

/** „Eigener Wunsch …“: eine Runde mit der KI klären (Rückfragen zum gewählten Block), danach baukastenKiAktion("wunsch") */
export async function baukastenKlaerenAktion(seiteId: number, auswahl: unknown, wunsch: string, verlauf: unknown): Promise<{ ok: true; antwort: KlaerAntwort } | { ok: false; text: string }> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts; der Verlauf per zod
  seiteId = pruefeZahl(seiteId, "seiteId");
  wunsch = pruefeText(wunsch, "wunsch", 4000).trim();
  const v = klaerVerlaufSchema.safeParse(verlauf);
  if (!v.success) return { ok: false, text: v.error.issues[0].message };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const { ich, s, zugang } = await seitePruefen(seiteId);
    const g = bloeckePruefen([auswahl]);
    if (!g.ok) return { ok: false, text: "Der gewählte Block ist nicht gültig." };
    if (wunsch.length < 3) return { ok: false, text: "Bitte beschreibe kurz, was die KI tun soll." };
    // eigener Zähler (gesprächsartig, nicht die Bau-Grenze „kiSeiten“ verbrauchen)
    const warten = bremse("tutor", `klaeren:${ich.id}`);
    if (warten) return { ok: false, text: warteText(warten) };
    const kiGrund = await baukastenKiGrund(ich, zugang);
    if (kiGrund) return { ok: false, text: kiGrund };
    const fach = await fachLesen(s.themaId.split("/")[0]);
    const kontext = baukastenKlaerKontext({
      fach: fach?.name ?? s.themaId.split("/")[0],
      seitenTitel: s.titel,
      seitenText: bloeckeZuText(bloeckeFlach(s.bloecke)),
      blockText: bloeckeZuText(bloeckeFlach(g.bloecke)) || JSON.stringify(g.bloecke[0]),
      wunsch,
    });
    const antwort = await kiKlaeren(ich, { kontext, verlauf: v.data, zweck: "baukasten_klaeren" });
    return { ok: true, antwort };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "baukasten-ki") };
  }
}

/* ------------------------------ Ganze Seite mit KI verbessern ------------------------------ */

/** Die Bausteine aus dem Editor (auch ungespeicherte) prüfen; zu große Seiten gleich abweisen */
function seitenBloeckePruefen(daten: unknown): { ok: true; bloecke: SeitenBlock[] } | { ok: false; text: string } {
  // grobe Obergrenze vor dem Schema (das Feinere prüft kiSeiteZuGross)
  if (JSON.stringify(daten ?? null).length > 400_000) return { ok: false, text: KI_SEITE_ZU_GROSS };
  const g = bloeckePruefen(daten);
  if (!g.ok) return { ok: false, text: "Die Seite hat ungültige Bausteine – bitte zuerst speichern und neu laden." };
  if (!g.bloecke.length) return { ok: false, text: "Die Seite ist noch leer – zuerst etwas daraufschreiben." };
  const zuGross = kiSeiteZuGross(g.bloecke);
  if (zuGross) return { ok: false, text: zuGross };
  return g;
}

/**
 * „Ganze Seite mit KI verbessern“: alle Bausteine der Seite (so wie im Editor) und ein Wunsch → neue Bausteine für die
 * ganze Seite oder fürs Ende. Dieselben Grenzen wie „KI für diesen Baustein“ (Bremse kiSeiten, baukastenKiGrund,
 * KI-Tageskontingent mit Storno bei Fehlern); Kosten in ki_nutzung (zweck „baukasten_seite“).
 */
export async function baukastenSeiteKiAktion(seiteId: number, bloecke: unknown, wunsch: string): Promise<{ ok: true; ergebnis: KiSeitenErgebnis } | { ok: false; text: string }> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts; die Blöcke prüft das zod-Schema
  seiteId = pruefeZahl(seiteId, "seiteId");
  wunsch = pruefeText(wunsch, "wunsch", 4000).trim();
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const { ich, s, zugang } = await seitePruefen(seiteId);
    const g = seitenBloeckePruefen(bloecke);
    if (!g.ok) return g;
    if (wunsch.length < 3) return { ok: false, text: "Bitte beschreibe kurz, was die KI mit der Seite tun soll." };
    const warten = bremse("kiSeiten", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const kiGrund = await baukastenKiGrund(ich, zugang);
    if (kiGrund) return { ok: false, text: kiGrund };
    const fach = await fachLesen(s.themaId.split("/")[0]);
    // Etappe 15: Schüler:innen buchen ins KI-Tageskontingent, ein Fehlversuch wird storniert
    const buchung = await kiBuchen(ich, zugang);
    if (buchung && !buchung.ok) return { ok: false, text: buchung.text };
    const ergebnis = await kiGanzeSeite(ich, { bloecke: g.bloecke, seitenTitel: s.titel, fach: fach?.name ?? s.themaId.split("/")[0], wunsch }).catch(async (e) => {
      if (buchung?.ok) await buchung.stornieren();
      throw e;
    });
    return { ok: true, ergebnis };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "baukasten-ki") };
  }
}

/** „Ganze Seite“: vorher mit der KI klären (wie „Eigener Wunsch …“, aber für die ganze Seite) */
export async function baukastenSeiteKlaerenAktion(seiteId: number, bloecke: unknown, wunsch: string, verlauf: unknown): Promise<{ ok: true; antwort: KlaerAntwort } | { ok: false; text: string }> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts; der Verlauf per zod
  seiteId = pruefeZahl(seiteId, "seiteId");
  wunsch = pruefeText(wunsch, "wunsch", 4000).trim();
  const v = klaerVerlaufSchema.safeParse(verlauf);
  if (!v.success) return { ok: false, text: v.error.issues[0].message };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const { ich, s, zugang } = await seitePruefen(seiteId);
    const g = seitenBloeckePruefen(bloecke);
    if (!g.ok) return g;
    if (wunsch.length < 3) return { ok: false, text: "Bitte beschreibe kurz, was die KI mit der Seite tun soll." };
    // eigener Zähler (gesprächsartig, nicht die Bau-Grenze „kiSeiten“ verbrauchen)
    const warten = bremse("tutor", `klaeren:${ich.id}`);
    if (warten) return { ok: false, text: warteText(warten) };
    const kiGrund = await baukastenKiGrund(ich, zugang);
    if (kiGrund) return { ok: false, text: kiGrund };
    const fach = await fachLesen(s.themaId.split("/")[0]);
    const kontext = [
      "Ort: KI im Baukasten – die Lehrkraft will die GANZE Lernseite überarbeiten (umschreiben, kürzen, vereinfachen oder am Ende etwas dazu). Der Auftrag gilt für die ganze Seite.",
      `Fach: ${fach?.name ?? s.themaId.split("/")[0]}\nSeite: ${datenAttribut(s.titel)}`,
      `<seite>\n${datenText(bloeckeZuText(bloeckeFlach(g.bloecke)).slice(0, 6000))}\n</seite>`,
      `Wunsch der Lehrkraft:\n<auftrag>\n${datenText(wunsch)}\n</auftrag>`,
    ].join("\n\n");
    const antwort = await kiKlaeren(ich, { kontext, verlauf: v.data, zweck: "baukasten_seite_klaeren" });
    return { ok: true, antwort };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "baukasten-ki") };
  }
}
