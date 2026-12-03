"use server";
/** Etappe 11: Vokabeln & Verben (Schalter sprachen_trainer) – Server-Funktionen. Siehe lib/sprachen-speicher.ts. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { pruefeAuswahl, pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { budgetStand } from "@/lib/ki-bau";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { hatKonjugation, RICHTUNGEN, vokabelnAusText, type Pruefung } from "@/lib/sprachen";
import {
  antwortSpeichern,
  listeAendern,
  listeAnlegen,
  listeLoeschen,
  sprachThemaAusId,
  verbAnlegen,
  verbLoeschen,
  verbMitKi,
  vokabelnMitKi,
} from "@/lib/sprachen-speicher";
import { bremse, warteText } from "@/lib/versuchsbremse";

type Ergebnis = { ok: boolean; text: string; id?: number };

async function vorbereiten(themaId: unknown, schreiben = true) {
  await funktionPflicht("sprachen_trainer");
  const id = pruefeText(themaId, "thema", 130);
  const ich = await nutzerPflicht();
  if (schreiben) {
    const demo = demoSperre(ich);
    if (demo) throw new NutzerFehler(demo);
    if (ich.ansichtVon) throw new NutzerFehler("Beim „Ansehen als“ kannst du nichts anlegen.");
  }
  const t = await sprachThemaAusId(ich, id);
  if (!t) throw new NutzerFehler("Dieses Thema gibt es für dich nicht (oder es ist kein Sprach-Fach).");
  return { ich, t };
}

function pfad(themaId: string) {
  return `/sprachen/${themaId}`;
}

/** KI-Funktionen: Kostenbremse, Budget, Eltern-Zustimmung unter 14, KI-Einwilligung für Schüler:innen (der „Wunsch“ bzw. das Verb geht an die KI) und Versuchsbremse wie bei den Übungssets */
async function kiErlaubt(ich: Awaited<ReturnType<typeof nutzerPflicht>>): Promise<string | null> {
  const eltern = await kiSperrGrund(ich);
  if (eltern) return eltern;
  const einwilligung = await schuelerKiEinwilligungGrund(ich);
  if (einwilligung) return einwilligung;
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return budget.grund;
  const warten = bremse("uebungsset", ich.id);
  return warten ? warteText(warten) : null;
}

/* ------------------------------ Vokabellisten ------------------------------ */

/** Neue Liste aus eingefügtem Text („wort – übersetzung“ pro Zeile) */
export async function listeEinfuegenAktion(themaId: string, titel: string, text: string, artikelOptional: boolean, teilen: boolean): Promise<Ergebnis & { uebersprungen?: number }> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    titel = pruefeText(titel, "titel", 120).trim();
    text = pruefeText(text, "text", 60_000);
    const { paare, uebersprungen } = vokabelnAusText(text);
    if (!paare.length) return { ok: false, text: "Keine Vokabeln gefunden. Schreib pro Zeile „wort – übersetzung“." };
    const id = await listeAnlegen(ich, t.thema.id, { titel: titel || `Vokabeln: ${t.thema.titel}`, paare, artikelOptional: pruefeWahr(artikelOptional), geteilt: t.darfTeilen && pruefeWahr(teilen), quelle: "eingabe" });
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: `${paare.length} Vokabeln gespeichert.${uebersprungen ? ` ${uebersprungen} Zeilen ohne „–“ übersprungen.` : ""}`, id, uebersprungen };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen") };
  }
}

/** Neue Liste: die KI sucht die Vokabeln aus den Lernseiten des Themas */
export async function listeKiAktion(themaId: string, wunsch: string, artikelOptional: boolean, teilen: boolean): Promise<Ergebnis> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    wunsch = pruefeText(wunsch, "wunsch", 200).trim();
    const sperre = await kiErlaubt(ich);
    if (sperre) return { ok: false, text: sperre };
    const d = await vokabelnMitKi(ich, t, wunsch);
    const id = await listeAnlegen(ich, t.thema.id, { titel: d.titel, paare: d.paare, artikelOptional: pruefeWahr(artikelOptional), geteilt: t.darfTeilen && pruefeWahr(teilen), quelle: "ki" });
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: `Die KI hat ${d.paare.length} Vokabeln gefunden.`, id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen-ki") };
  }
}

export async function listeAendernAktion(themaId: string, id: number, titel: string, text: string, artikelOptional: boolean): Promise<Ergebnis> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    id = pruefeZahl(id, "id");
    const { paare } = vokabelnAusText(pruefeText(text, "text", 60_000));
    if (!paare.length) return { ok: false, text: "Keine Vokabeln gefunden. Schreib pro Zeile „wort – übersetzung“." };
    await listeAendern(ich, id, { titel: pruefeText(titel, "titel", 120).trim() || "Vokabeln", paare, artikelOptional: pruefeWahr(artikelOptional) });
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: "Gespeichert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen") };
  }
}

export async function listeLoeschenAktion(themaId: string, id: number): Promise<Ergebnis> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    await listeLoeschen(ich, pruefeZahl(id, "id"));
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen") };
  }
}

/** Eine getippte Antwort prüfen und den Lernstand speichern */
export async function antwortAktion(listeId: number, eintragId: string, richtung: string, eingabe: string): Promise<{ ok: true; p: Pruefung; fach: number; tage: number } | { ok: false; text: string }> {
  try {
    await funktionPflicht("sprachen_trainer");
    listeId = pruefeZahl(listeId, "liste");
    eintragId = pruefeText(eintragId, "eintrag", 20);
    const r = pruefeAuswahl(richtung, RICHTUNGEN, "richtung");
    eingabe = pruefeText(eingabe, "eingabe", 300);
    const ich = await nutzerPflicht();
    const e = await antwortSpeichern(ich, listeId, eintragId, r, eingabe);
    return { ok: true, p: { urteil: e.urteil, loesung: e.loesung, hinweis: e.hinweis }, fach: e.fach, tage: e.tage };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen-antwort") };
  }
}

/* ------------------------------ Verben ------------------------------ */

const zeitenSchema = z.array(z.object({ name: z.string().max(40), formen: z.array(z.string().max(80)).max(6) })).min(1).max(6);

/** Verb-Tabelle von Hand: Verb, Bedeutung und je Zeit die sechs Formen */
export async function verbEingebenAktion(themaId: string, verb: string, bedeutung: string, zeiten: { name: string; formen: string[] }[], teilen: boolean): Promise<Ergebnis> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    if (!hatKonjugation(t.sprache)) return { ok: false, text: "Für diese Sprache gibt es keine Konjugationstabelle." };
    verb = pruefeText(verb, "verb", 60).trim();
    if (!verb) return { ok: false, text: "Bitte das Verb eintragen." };
    const g = zeitenSchema.safeParse(zeiten);
    if (!g.success) return { ok: false, text: "Bitte mindestens eine Zeit ausfüllen." };
    const id = await verbAnlegen(ich, t.thema.id, { verb, bedeutung: pruefeText(bedeutung, "bedeutung", 120), personen: t.sprache.personen, zeiten: g.data, geteilt: t.darfTeilen && pruefeWahr(teilen), quelle: "eingabe" });
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: "Verb gespeichert.", id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen") };
  }
}

/** Verb-Tabelle von der KI: Verb eintippen, Zeiten wählen */
export async function verbKiAktion(themaId: string, verb: string, zeiten: string[], teilen: boolean): Promise<Ergebnis> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    if (!hatKonjugation(t.sprache)) return { ok: false, text: "Für diese Sprache gibt es keine Konjugationstabelle." };
    verb = pruefeText(verb, "verb", 60).trim();
    if (!verb) return { ok: false, text: "Bitte das Verb eintragen." };
    const gewaehlt = z.array(z.string().max(40)).max(6).safeParse(zeiten);
    const liste = gewaehlt.success ? gewaehlt.data.filter((x) => t.sprache!.zeiten.includes(x)) : [];
    if (!liste.length) return { ok: false, text: "Bitte mindestens eine Zeit wählen." };
    const sperre = await kiErlaubt(ich);
    if (sperre) return { ok: false, text: sperre };
    const d = await verbMitKi(ich, t.sprache, verb, liste);
    const id = await verbAnlegen(ich, t.thema.id, { ...d, personen: t.sprache.personen, geteilt: t.darfTeilen && pruefeWahr(teilen), quelle: "ki" });
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: `„${d.verb}“ ist fertig.`, id };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen-ki") };
  }
}

export async function verbLoeschenAktion(themaId: string, id: number): Promise<Ergebnis> {
  try {
    const { ich, t } = await vorbereiten(themaId);
    await verbLoeschen(ich, pruefeZahl(id, "id"));
    revalidatePath(pfad(t.thema.id));
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "sprachen") };
  }
}
