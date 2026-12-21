import "server-only";
import fs from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { and, desc, eq, gte, inArray, or, sql } from "drizzle-orm";
import { bloeckeFlach, kiBloeckeUebernehmen, kiSeiteLesen, kiSeiteSchema, PHYSIK_TYPEN, type Block, type KiSeite, type KiVideos, type PhysikTyp, type SeitenBlock } from "@/lib/bloecke";
import { kiSeitenBloeckeUebernehmen, vorhersageHerausziehen } from "@/lib/vorhersage";
import { letzteSekunde, zeitText } from "@/lib/zeitmarken";
import { brauchtAuszug } from "@/lib/pdf-grenzen";
import { db } from "@/lib/db";
import { kiAuftrag, kiNutzung, material } from "@/lib/db/schema";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { bereichTextLesen } from "@/lib/inhalt-text";
import { goodnotesAnhaenge, MATERIAL_TYPEN, materialPfad } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { ansichtenPruefen, ansichtVorschlagen } from "@/lib/ansichten";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import { schalterAn } from "@/lib/schalter";
import { SIM_FACH_NAME, SIM_MODELLE } from "@/lib/simulationen";
import { physikSchalter } from "@/lib/physik-schalter";
import { MOL_VORLAGEN } from "@/lib/chemie/molekuel";
import { GRUPPEN_DE } from "@/lib/chemie/gruppen-texte";
import { freierSlug, seiteAnlegen, seiteLesen, seitenDesThemas, slugAus } from "@/lib/stoff";
import { kiApiKey, tutorEinstellungenLesen, type Effort } from "@/lib/tutor";
import { DATEN_REGEL, FRAGEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { FORMELSAMMLUNG_REGEL, istMathe } from "@/lib/formelsammlung";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";
import { kiBildLesen } from "@/lib/heic";
import { technikZuerst, type Schulform } from "@/lib/schulform";
import { schulformFuer } from "@/lib/schulform-server";

/**
 * KI-Seitenbau: Die KI baut aus dem Material einer Lehrkraft eine Lernseite aus Bausteinen (lib/bloecke.ts)
 * oder ändert eine bestehende Seite nach Anweisung. Läuft im Hintergrund (ki_auftrag), die Seite zeigt den Stand.
 * Jede Anfrage wird mit ihren Kosten gespeichert (ki_nutzung) – Lehrkräfte haben ein Monatsbudget.
 */

/* ------------------------------ Kosten ------------------------------ */

/** US-Dollar pro 1 Million Tokens (Eingabe, Ausgabe) und Anteil für Treffer im Zwischenspeicher (Prompt-Caching) */
const PREISE: Record<string, [number, number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5, 0.1],
  "claude-sonnet-5-5": [2, 10, 0.05],
  "claude-sonnet-5": [2, 10, 0.1],
  "claude-opus-5-5": [4, 20, 0.05],
  "claude-opus-5": [5, 25, 0.1],
  "claude-fable-5-2": [8, 40, 0.025],
};

type Nutzung = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation?: { ephemeral_5m_input_tokens?: number | null; ephemeral_1h_input_tokens?: number | null } | null;
};

/**
 * Kosten in Millionstel Dollar. Schreiben in den Zwischenspeicher kostet 1,25× (5 Minuten) bzw. 2× (1 Stunde),
 * Lesen daraus 0,025–0,1× je Modell. Über die Batch-Schnittstelle (stapel) kostet alles die Hälfte.
 */
export function kostenMikro(modell: string, u: Nutzung, opt: { stapel?: boolean } = {}) {
  const [ein, aus, lesen] = PREISE[modell] ?? PREISE["claude-opus-5-5"];
  const schreiben1h = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  const schreiben5m = Math.max(0, (u.cache_creation_input_tokens ?? 0) - schreiben1h);
  const eingabe = u.input_tokens * ein + schreiben5m * ein * 1.25 + schreiben1h * ein * 2 + (u.cache_read_input_tokens ?? 0) * ein * lesen;
  return Math.round((eingabe + u.output_tokens * aus) * (opt.stapel ? 0.5 : 1));
}

export function dollar(mikro: number) {
  return `${(mikro / 1_000_000).toFixed(2).replace(".", ",")} $`;
}

/** Was diese Person im laufenden Monat schon verbraucht hat (Millionstel Dollar) */
export async function verbrauchDiesenMonat(userId: string) {
  const [z] = await db
    .select({ s: sql<string>`coalesce(sum(${kiNutzung.kostenMikro}), 0)` })
    .from(kiNutzung)
    .where(and(eq(kiNutzung.userId, userId), gte(kiNutzung.erstelltAm, sql`date_trunc('month', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna'`)));
  return Number(z?.s ?? 0);
}

export type BudgetStand = { aktiv: boolean; grund: string; verbraucht: number; budget: number | null };

export async function budgetStand(ich: AktuellerNutzer): Promise<BudgetStand> {
  const e = await tutorEinstellungenLesen();
  const verbraucht = await verbrauchDiesenMonat(ich.id);
  if (!e.apiKeyVorhanden) return { aktiv: false, grund: "Die KI ist noch nicht eingerichtet (Admin → System → KI).", verbraucht, budget: null };
  if (ich.rolle === "admin") return { aktiv: true, grund: "", verbraucht, budget: null };
  // Kostenbremse (Etappe 3): Gesamtbudget oder Budget der Schule aufgebraucht → KI macht Pause (dynamisch: Kreis-Import)
  const { bremseFuer } = await import("@/lib/kostenbremse");
  const bremse = await bremseFuer(ich.id, ich.rolle);
  if (bremse.gedrosselt) return { aktiv: false, grund: bremse.grund, verbraucht, budget: null };
  // Schüler:innen haben ein eigenes, kleineres Budget (Übungssets, Podcasts)
  const schueler = ich.rolle === "mitglied";
  const budget = Math.round((schueler ? e.budgetSchueler : e.budgetLehrkraft) * 1_000_000);
  if (budget <= 0) return { aktiv: false, grund: schueler ? "Eigene Übungen mit KI sind an deiner Schule ausgeschaltet." : "Der Seitenbau mit KI ist ausgeschaltet.", verbraucht, budget };
  if (verbraucht >= budget) return { aktiv: false, grund: `Dein KI-Budget für diesen Monat (${dollar(budget)}) ist aufgebraucht. Ab dem 1. geht es wieder.`, verbraucht, budget };
  return { aktiv: true, grund: "", verbraucht, budget };
}

/* ------------------------------ Vorlagen ------------------------------ */

export const VORLAGEN = {
  stoff: {
    name: "Stoff-Zusammenfassung",
    titel: "Stoff",
    auftrag:
      "Erstelle eine vollständige, gut gegliederte Lernseite zum Stoff, die Verstehen aufbaut und nicht nur zusammenfasst. Pro zentraler Regel, Definition oder Verfahren: (1) erkläre in ein bis zwei Sätzen das Warum, nicht nur das Was; (2) ein durchgerechnetes Beispiel Schritt für Schritt (Merke-Kasten für die Regel selbst); (3) wo ein häufiger Fehler passiert, ein kurzer Kasten „Achtung“ mit dem Fehler und warum er passiert (nicht erzwingen); (4) ein Mini-Check zum Selbstlösen mit Lösung (eine Aufgabe oder eine Quizfrage), der nicht dasselbe zweimal abfragt. Wo das Fach es hergibt, steht vor einer neuen Regel eine kurze Vermutungsfrage („Was passiert, wenn …?“). Interaktive Bausteine setzt du ein, wo sie das Verstehen wirklich verbessern, höchstens einen pro Abschnitt. Am Ende ein kurzer Kasten „Das Wichtigste“. Nennt der Auftrag ein Unterthema oder weitere Seiten desselben Themas, erklärst du nur dein Unterthema und wiederholst nichts von den anderen Seiten. Länge: so viel, wie das Material trägt, ohne Wiederholungen und ohne Füllsätze; eine Seite soll nie dreimal so lang werden wie das Material.",
  },
  lernkarten: {
    name: "Lernkarten",
    titel: "Lernkarten",
    auftrag:
      "Erstelle Lernkarten (Begriff/Frage vorne, knappe Antwort hinten) zu allen prüfungsrelevanten Begriffen, Definitionen, Formeln und Zusammenhängen. Die Anzahl richtet sich nach dem Material: bei kurzem Material (etwa eine Seite) 5 bis 8 Karten in einem Block, bei viel Stoff bis zu 40 Karten, nach Unterthemen in mehrere Blöcke mit Titel aufgeteilt. Nennt der Auftrag oder die Person eine Zahl („fünf Karten“), gilt genau diese Zahl. Keine Karte, die dieselbe Frage nur anders stellt.",
  },
  uebungen: {
    name: "Übungen",
    titel: "Übungen",
    auftrag:
      "Erstelle abwechslungsreiche Übungen von leicht nach schwer, nach Unterthemen gegliedert: Übungsaufgaben mit vollständigen Lösungen und je nach Fach passende interaktive Übungen – z. B. Rechnen mit Zufallszahlen (Mathe, Physik, Chemie), Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Fehler finden, Vokabeltrainer (Sprachen). Ergänze ein kurzes Quiz zur Selbstkontrolle. Der Umfang richtet sich nach dem Material: bei kurzem Material (etwa eine Seite) nur 3 bis 5 Übungen insgesamt, bei viel Stoff entsprechend mehr. Nennt der Auftrag oder die Person eine Zahl („drei Übungen“), gilt genau diese Zahl. Keine Aufgabe, die denselben Rechenweg oder dieselbe Frage nur mit anderen Zahlen wiederholt, außer sie ist als Zufallsaufgabe gebaut.",
  },
  probetest: {
    name: "Probetest",
    titel: "Probetest",
    auftrag:
      "Erstelle einen Probetest wie eine echte Schularbeit/einen Test: kurzer Hinweis-Kasten (Dauer, Hilfsmittel), dann Aufgaben mit Punkteangabe im Text und vollständigen Lösungen, am Ende ein Quiz mit 5 bis 10 Fragen.",
  },
  matura: {
    name: "Matura-Training (neue Aufgaben)",
    titel: "Matura-Training",
    auftrag:
      "Erstelle neue Übungsaufgaben im Format der österreichischen standardisierten Matura (SRDP) zum Stoff im Material: Überschriften „Aufgabe 1“, „Aufgabe 2“ …; Mathematik wie Teil 1 (je eine Grundkompetenz, nennen; Formate: Multiple Choice 1 aus 6 als quiz, 2 aus 5 als richtigfalsch mit 5 Aussagen und genau 2 richtigen, Lückentext mit 2 Lücken und je 3 Möglichkeiten als zwei quiz-Fragen, Zuordnung als zuordnen, offene Formate als aufgaben mit Lösung und tipps oder rechnen) und Teil 2 (Kontextaufgabe mit Teilaufgaben a, b, c); Sprachen mit Leseverstehen (text + quiz/richtigfalsch/zuordnen), Sprachverwendung (lueckentext) und Schreiben (schreiben mit den Matura-Kriterien); Deutsch mit Schreibaufgaben in den Matura-Textsorten (schreiben). Schreib keine echten Matura-Aufgaben ab.",
  },
  matura_original: {
    name: "Offizielle Matura-Aufgaben übernehmen",
    titel: "Matura",
    auftrag:
      "Das Material ist eine offizielle Matura-Klausur (SRDP) mit Aufgaben und – falls dabei – Lösungen bzw. Lösungserwartung. Übernimm die Aufgaben möglichst originalgetreu als interaktive Bausteine: Überschrift je Aufgabe mit Nummer und Grundkompetenz bzw. Teil; Multiple Choice 1 aus 6 als quiz, 2 aus 5 als richtigfalsch (genau die 5 Aussagen, die 2 richtigen markiert), Lückentext mit Auswahl als quiz-Fragen, Zuordnungen als zuordnen, offene Aufgaben als aufgaben mit der offiziellen Lösung (dazu 1–3 tipps), Schreibaufgaben als schreiben mit den Kriterien der Matura. Abbildungen, die du nicht übernehmen kannst, beschreibst du genau in Worten (oder als funktion-Baustein, wenn es ein Funktionsgraph ist). Steht keine Lösung im Material, rechne sie selbst sorgfältig und schreib in „hinweis“, dass die Lösungen nicht offiziell sind. Lesetexte und Bilder von Dritten (z. B. Zeitungsartikel) übernimm mit der Quellenangabe aus dem Material. Schreib in „hinweis“ den Prüfungstermin und die Quelle (z. B. „SRDP AHS Mathematik, Haupttermin 2024, matura.gv.at“).",
  },
  eigen: { name: "Eigener Auftrag", titel: "Neue Seite", auftrag: "" },
} as const;
export type Vorlage = keyof typeof VORLAGEN;

/* ------------------------------ Aufträge ------------------------------ */

export type AuftragZeile = typeof kiAuftrag.$inferSelect;
export type KiErgebnis = { titel: string; beschreibung: string; bloecke: Block[]; hinweis: string };

/** Ein Auftrag, der länger als 2 Stunden „läuft“, ist abgestürzt (z. B. Neustart des Servers). */
function veraltet(a: AuftragZeile) {
  // viel Material wird vorher abgeschrieben, lange Seiten kommen in mehreren Teilen – das kann dauern
  return (a.status === "laeuft" || a.status === "wartet") && Date.now() - a.erstelltAm.getTime() > 2 * 60 * 60_000;
}

export async function auftragLesen(id: number) {
  const [a] = await db.select().from(kiAuftrag).where(eq(kiAuftrag.id, id));
  if (!a) return null;
  return veraltet(a) ? { ...a, status: "fehler", fehler: "Abgebrochen (der Server wurde neu gestartet). Bitte nochmal versuchen." } : a;
}

/** Laufende oder unerledigte Aufträge eines Themas bzw. einer Seite */
export async function offeneAuftraege(userId: string, filter: { themaId?: string; seiteId?: number }) {
  const z = await db
    .select()
    .from(kiAuftrag)
    .where(
      and(
        eq(kiAuftrag.userId, userId),
        filter.seiteId ? eq(kiAuftrag.seiteId, filter.seiteId) : filter.themaId ? eq(kiAuftrag.themaId, filter.themaId) : undefined,
        // fertige neue Seiten noch 30 Minuten als „fertig“ zeigen
        or(inArray(kiAuftrag.status, ["wartet", "laeuft", "fertig", "fehler"]), and(eq(kiAuftrag.status, "uebernommen"), eq(kiAuftrag.art, "neu"), gte(kiAuftrag.fertigAm, sql`now() - interval '30 minutes'`))),
        gte(kiAuftrag.erstelltAm, sql`now() - interval '2 days'`),
      ),
    )
    .orderBy(desc(kiAuftrag.erstelltAm))
    .limit(10);
  return z.map((a) => (veraltet(a) ? { ...a, status: "fehler", fehler: "Abgebrochen. Bitte nochmal versuchen." } : a));
}

export async function auftragStatus(id: number, status: "uebernommen" | "verworfen") {
  await db.update(kiAuftrag).set({ status }).where(eq(kiAuftrag.id, id));
}

type AuftragDaten = { art: "neu" | "aendern"; themaId: string; seiteId?: number | null; vorlage: Vorlage; auftrag: string; materialIds: number[]; ordner?: string };

/** Auftrag nur anlegen (ausführen mit auftragAusfuehren – z. B. mehrere hintereinander beim Stoff-Bau) */
export async function auftragAnlegen(ich: AktuellerNutzer, d: AuftragDaten) {
  const [neu] = await db
    .insert(kiAuftrag)
    .values({ userId: ich.id, art: d.art, themaId: d.themaId, seiteId: d.seiteId ?? null, vorlage: d.vorlage, auftrag: d.auftrag, materialIds: d.materialIds, ergebnis: d.ordner ? { ordner: d.ordner } : null })
    .returning({ id: kiAuftrag.id });
  return neu.id;
}

export async function auftragStarten(ich: AktuellerNutzer, d: AuftragDaten) {
  const id = await auftragAnlegen(ich, d);
  await jobEinreihen("ki_seite", { auftragId: id, ich }, { schluessel: `ki_seite:${id}`, userId: ich.id });
  return id;
}

/* ------------------------------ Ausführen ------------------------------ */

/**
 * Antwortformat für Lernseiten und Übungssets – als Regel im Systemprompt, NICHT als Structured Output: Mit allen
 * Bausteinen ist das Schema zu groß für die API („The compiled grammar is too large …“, 400). Geprüft wird die Antwort
 * in kiJsonLesen (hier) und kiSeiteLesen (lib/bloecke.ts); was nicht passt, fällt weg.
 */
export const KI_SEITE_JSON_REGEL = `Antwortformat: Antworte NUR mit einem einzigen JSON-Objekt – kein Text davor oder danach, keine Code-Blöcke. Es muss diesem JSON-Schema entsprechen (jeder Baustein in „bloecke“ ist genau eine der Varianten, erkennbar an „typ“, mit allen ihren Feldern):
${JSON.stringify(schemaKompakt(z.toJSONSchema(kiSeiteSchema)))}
JSON-Regeln: In Strings jeden Backslash verdoppeln (LaTeX: "$\\\\frac{a}{b}$" für $\\frac{a}{b}$), Anführungszeichen als \\" und Zeilenumbrüche als \\n schreiben.`;

/** JSON-Schema ohne Verwaltungsfelder – kürzer für den Prompt */
function schemaKompakt(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(schemaKompakt);
  if (!s || typeof s !== "object") return s;
  return Object.fromEntries(
    Object.entries(s)
      .filter(([k]) => k !== "$schema" && k !== "additionalProperties")
      .map(([k, v]) => [k, schemaKompakt(v)]),
  );
}

/**
 * Antwort der KI als JSON lesen: Code-Zaun und Text drumherum weg; nicht verdoppelte LaTeX-Backslashes („\sqrt“ →
 * ungültiges Escape) werden repariert, ebenso „\frac“/„\beta“/„\times“, die JSON sonst als Steuerzeichen liest.
 */
export function kiJsonLesen(text: string): unknown {
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a < 0 || b <= a) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  const wert = jsonNachsichtig(text.slice(a, b + 1));
  if (wert === undefined) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  return wert;
}

/** JSON lesen, LaTeX-Escapes reparieren; undefined, wenn es nicht geht */
function jsonNachsichtig(roh: string): unknown {
  let wert: unknown;
  try {
    wert = JSON.parse(roh);
  } catch {
    try {
      wert = JSON.parse(escapesReparieren(roh));
    } catch {
      return undefined;
    }
  }
  return steuerzeichenReparieren(wert);
}

export type SeiteTeil = { titel: string; beschreibung: string; hinweis: string; bloecke: unknown[] };

/**
 * Eine abgeschnittene Seiten-Antwort retten: Titel/Beschreibung/Hinweis (soweit schon da) und alle Bausteine,
 * die vollständig sind. Der angefangene letzte Baustein fällt weg.
 */
export function abgeschnittenLesen(text: string): SeiteTeil {
  const teil: SeiteTeil = { titel: "", beschreibung: "", hinweis: "", bloecke: [] };
  const start = text.search(/"bloecke"\s*:\s*\[/);
  const kopf = start < 0 ? text : text.slice(0, start);
  for (const feld of ["titel", "beschreibung", "hinweis"] as const) {
    const m = new RegExp(`"${feld}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(kopf);
    const wert = m ? jsonNachsichtig(`"${m[1]}"`) : undefined;
    if (typeof wert === "string") teil[feld] = wert;
  }
  if (start < 0) return teil;
  let i = text.indexOf("[", start) + 1;
  let tiefe = 0;
  let inText = false;
  let anfang = -1;
  for (; i < text.length; i++) {
    const c = text[i];
    if (inText) {
      if (c === "\\") i++;
      else if (c === '"') inText = false;
      continue;
    }
    if (c === '"') inText = true;
    else if (c === "{" || c === "[") {
      if (tiefe === 0) anfang = i;
      tiefe++;
    } else if (c === "}" || c === "]") {
      if (tiefe === 0) break; // Ende der Liste
      tiefe--;
      if (tiefe === 0 && anfang >= 0) {
        const b = jsonNachsichtig(text.slice(anfang, i + 1));
        if (b && typeof b === "object" && !Array.isArray(b)) teil.bloecke.push(b);
        anfang = -1;
      }
    }
  }
  return teil;
}

/** Kurzliste fertiger Bausteine für die Fortsetzung („nicht wiederholen“) */
export function bausteinListe(bloecke: unknown[]) {
  return bloecke
    .map((b, i) => {
      const o = (b ?? {}) as Record<string, unknown>;
      const kurz = [o.titel, o.text, o.md, o.frage, o.auftrag].find((x) => typeof x === "string" && x.trim()) as string | undefined;
      return `${i + 1}. ${String(o.typ ?? "?")}${kurz ? ` – ${kurz.replace(/\s+/g, " ").slice(0, 80)}` : ""}`;
    })
    .join("\n");
}

/** „\s“, „\l“ … (ungültig in JSON) → „\\s“; gültige Escapes bleiben */
function escapesReparieren(roh: string) {
  let aus = "";
  for (let i = 0; i < roh.length; i++) {
    const c = roh[i];
    if (c !== "\\") {
      aus += c;
      continue;
    }
    const n = roh[i + 1];
    const gueltig = n === "u" ? /^[0-9a-fA-F]{4}$/.test(roh.slice(i + 2, i + 6)) : n !== undefined && '"\\/bfnrt'.includes(n);
    if (gueltig) {
      aus += c + n;
      i++;
    } else aus += "\\\\";
  }
  return aus;
}

/** Steuerzeichen aus falsch escaptem LaTeX zurück: \f(rac), \b(eta), in Formeln auch \t(imes) und \r(ight) */
function steuerzeichenReparieren(w: unknown): unknown {
  if (typeof w === "string") {
    let t = w.replace(/\f/g, "\\f").replace(/\x08/g, "\\b");
    if (t.includes("$")) t = t.replace(/\t(?=[a-zA-Z])/g, "\\t").replace(/\r(?=[a-zA-Z])/g, "\\r");
    return t;
  }
  if (Array.isArray(w)) return w.map(steuerzeichenReparieren);
  if (w && typeof w === "object") return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, steuerzeichenReparieren(v)]));
  return w;
}

/**
 * Etappe 13 (Schalter faecher_bausteine): Fach-Bausteine für Geschichte, Geografie, Religion/Ethik, Psychologie/Philosophie,
 * Biologie und Chemie. Steht am Ende von BAUSTEINE_TEXT; ist der Schalter für die Lehrkraft aus, sagt FAECHER_AUS der KI,
 * dass sie sie nicht verwenden soll.
 */
export const FAECHER_BAUSTEINE_TEXT = `Fach-Bausteine (vor allem Geschichte, Geografie, Politische Bildung, Religion/Ethik, Philosophie/Psychologie, Biologie, Chemie – sparsam, wo sie zum Stoff passen; Fließtext bleibt „text“):
- kette: Ursache → Wirkung. glieder in der richtigen Reihenfolge von oben nach unten, jedes mit art (ursache = langfristige Ursache, ausloeser, ereignis, folge), titel (kurz, 2–8 Wörter, gern mit Datum) und erklaerung (1–2 Sätze: warum führt das zum nächsten Glied?). 4–8 Glieder.
- person: Personen-Karte. name, zeit (Lebensdaten bzw. Regierungszeit, z. B. „1741–1790“), rolle (kurz), bekannt (wofür bekannt, 1–2 Sätze), fakten (2–4 kurze Merkpunkte), zitat (nur ein echtes, belegtes Zitat, sonst leer) mit zitatQuelle (wann/wo), achtung (womit oft verwechselt, sonst leer).
- vergleich: Pro/Contra oder Perspektiven (z. B. Sicht der Arbeiter / der Regierung): 2–3 spalten mit titel und 2–5 kurzen punkten; fazit (1–2 Sätze, sonst leer).
- zeitquiz: Ereignisse sortieren. ereignisse in der RICHTIGEN zeitlichen Reihenfolge (werden gemischt angezeigt), je datum (z. B. „1914“, „28.6.1914“) und text (ohne Jahreszahl). 4–8 Ereignisse.
- memo: Begriffe-Memo. paare mit begriff und erklaerung (kurz, eindeutig zuordenbar). 4–8 Paare.
- quelle: Quellen-Arbeit. text = kurzer Quellentext (nur gemeinfrei bzw. aus dem Material, gekürzt, höchstens ca. 120 Wörter), herkunft (Verfasser, Datum, Anlass), fragen mit Operatoren von „nenne“ über „analysiere“ bis „beurteile“, jede mit muster (Musterantwort).
- beschriftung: Beschriftungs-Übung (Biologie, Chemie, Geografie): form = schichten (Teile von außen nach innen, z. B. Zellwand → Zellkern, Erdkruste → Erdkern), punkte (Teile rund um eine Form) oder liste; mitte = kurze Beschriftung der Form (z. B. „Pflanzenzelle“); teile mit begriff und hinweis (wo im Schema bzw. woran man es erkennt, ohne den Begriff zu nennen). 3–8 Teile.
- kreislauf: Ablauf oder Kreislauf (z. B. Wasserkreislauf, Zitronensäurezyklus, Gesetzgebung): kreis = true, wenn es nach dem letzten Schritt wieder von vorne beginnt; schritte mit titel (kurz) und text (1–2 Sätze). 3–8 Schritte.
- diagramm: eine Grafik, die der Browser selbst zeichnet – setze sie VON DIR AUS ein, wo ein Bild beim Verstehen hilft: Statistik und Daten (Geografie: Bevölkerung, Klima, Wirtschaft; Biologie; Physik: Messwerte; GW/Politische Bildung: Wahlergebnisse, Anteile), Zeitstrahl in Geschichte, Abläufe (Verfahren, Prozesse), Zahlenstrahl (Ungleichungen, Intervalle). art = balken (werte mit label und wert, 2–12; einheit, z. B. „Mio.“, „%“, „°C“), kreis (Anteile, 2–8 positive werte), zeitstrahl (ereignisse mit zeit und text, in zeitlicher Reihenfolge, 2–10), ablauf (schritte, 2–8 kurze Sätze) oder zahlenstrahl (min < max, markierungen mit wert und label, bereiche mit von, bis, von_offen/bis_offen = Randwert gehört nicht dazu). Nicht benutzte Listen leer, min/max dann 0 und 10. text = ein Satz, worauf man schauen soll (sonst leer); quelle = woher die Zahlen kommen (nur echte Angaben aus dem Material oder allgemein bekannte, gerundete Werte – sonst Werte als „Beispiel“ kennzeichnen); werteZeigen = false, wenn man an einer Skala ablesen soll. frage (optional, sonst text leer): eine Ablese-Frage („Wie viele Einwohner:innen hatte Wien 2020?“) mit antwort (Zahl ohne Einheit, z. B. „1,9“), toleranz (z. B. 0.1) und einheit, ODER auswahl (2–4 Antworten) mit richtig (Index, 0 = erste) und antwort leer; erklaerung = kurze Begründung. Eine offene Leitfrage (nur text und erklaerung, antwort leer, auswahl leer) regt zum Nachdenken an („Was fällt dir zwischen 1950 und 2000 auf?“).
Grafiken (diagramm, geometrie): höchstens 1–2 große Grafiken pro Seite, nur wo sie wirklich helfen (nicht als Schmuck, nicht dieselbe Information zweimal); jede mit einer Frage oder offenen Leitfrage dazu.`;

/** Hinweis an die KI, wenn der Schalter faecher_bausteine für die Lehrkraft aus ist */
export const FAECHER_AUS = "Verwende die Fach-Bausteine kette, person, vergleich, zeitquiz, memo, quelle, beschriftung, kreislauf und diagramm NICHT (noch nicht freigeschaltet) – nimm stattdessen text, kasten, zuordnen, reihenfolge oder aufgaben.";

/**
 * Schalter simulationen: Baustein „simulation“ mit einem der festen Modelle aus lib/simulationen.ts (keine eigenen
 * Formeln). Kommt beim Seitenbau nur dazu, wenn der Schalter für die Person an ist; sonst sagt SIMULATION_AUS, dass sie
 * ihn nicht verwenden soll (kiBloeckeUebernehmen lässt unbekannte Modelle ohnehin weg).
 */
export const SIMULATION_TEXT = `Zusatz-Baustein Simulation (simulation) – Regler, Graph und Kennwerte, die der Browser selbst rechnet; SPARSAM: höchstens 1 pro Seite, nur wo Ausprobieren beim Verstehen hilft (Physik, Mathematik, Wirtschaft/Rechnungswesen). Es gibt NUR diese festen Modelle (modell = id, Parameter-Namen in Klammern mit Einheit und Bereich):
${SIM_MODELLE.map((m) => `- ${m.id}: ${m.name} (${SIM_FACH_NAME[m.fach]}) – ${m.parameter.map((q) => `${q.name} = ${q.label}${q.einheit ? ` in ${q.einheit}` : ""}, ${q.min}…${q.max}`).join("; ")}`).join("\n")}
Format: {"typ":"simulation","titel":"…","modell":"wurf","text":"…","start":[{"name":"alpha","wert":30}],"frage":{"frage":"…","antwort":45,"toleranz":1,"einheit":"°"}}
- text: Arbeitsauftrag in 1–2 Sätzen (Markdown/LaTeX): was soll man verändern und beobachten? (z. B. „Verändere α und finde den Winkel mit der größten Wurfweite.“)
- start: nur Parameter, die vom Standard abweichen sollen (sonst []).
- frage: eine Ablese-Frage, deren Antwort man mit den Reglern selbst herausfindet; antwort = Zahl (Punkt als Dezimalzeichen), toleranz passend zur Genauigkeit beim Ablesen, einheit kurz. Keine Frage: frage = "" (antwort 0, toleranz 0, einheit "").`;

/** Hinweis an die KI, wenn der Schalter simulationen aus ist */
export const SIMULATION_AUS = "Verwende den Baustein simulation NICHT (noch nicht freigeschaltet).";

/**
 * Paket C Physik (Schalter bewegung, kraefte, welle): die KI liefert nur eine kleine Beschreibung (Zahlen, Auswahl),
 * die App prüft sie (lib/bloecke.ts physikSaeubern) und zeichnet selbst. Beschrieben wird nur, was für die Person an
 * ist; die übrigen soll die KI nicht verwenden.
 */
const PHYSIK_BESCHREIBUNG: Record<PhysikTyp, string> = {
  bewegung: `- bewegung: Auto/Kugel fährt Abschnitte nacheinander, darunter wachsen s-t-, v-t- (und a-t-)Diagramm mit. Format: {"typ":"bewegung","titel":"…","text":"Arbeitsauftrag","ansicht":"spielen","koerper":"auto","graphen":"sv","v0":0,"abschnitte":[{"art":"beschleunigt","dauer":4,"a":2.5},{"art":"gleichfoermig","dauer":4,"a":0},{"art":"bremsen","dauer":4,"a":2.5},{"art":"stillstand","dauer":2,"a":0}],"regler":true,"frage":{…}}
  ansicht: "spielen" (Animation, Zeitzeiger, Regler) oder "deuten" (nur die fertigen Diagramme + Frage, z. B. „In welchem Abschnitt bremst das Auto?“). graphen: "sv", "s", "v", "sva" oder "va". v0 in m/s (0–40). abschnitte (1–6): art gleichfoermig (behält v), beschleunigt (a in m/s², −10…10), bremsen (a = Betrag der Verzögerung, bremst höchstens bis zum Stillstand), stillstand (v = 0); dauer in s (0,5–60). Nichts fährt rückwärts.`,
  kraefte: `- kraefte: Körper mit Kraftpfeilen, die man ziehen kann; die resultierende Kraft erscheint sofort, Kräftegleichgewicht wird erkannt. Format: {"typ":"kraefte","titel":"…","text":"Arbeitsauftrag","vorlage":"frei","masse":0,"winkel":30,"reibung":0,"pfeile":[{"name":"F₁","betrag":40,"richtung":0,"fest":false}],"zerlegung":false,"frage":{…}}
  vorlage: "frei", "ebene" (schiefe Ebene mit winkel in °, 0–80; die App zeichnet Gewicht zerlegt in Hangabtrieb und Normalanteil, Normalkraft und Reibung μ = reibung), "tisch" (wie Ebene mit 0°) oder "seil" (Körper hängt an Seilen: die Seilkräfte sind pfeile, die nach oben zeigen). masse in kg (Gewichtskraft m·g mit g = 9,81 m/s² rechnet die App; 0 = keine). pfeile (0–6): richtung in Grad, 0 = rechts, 90 = oben, 180 = links, −90 = unten; betrag in N; fest = true, wenn man ihn nicht ziehen darf. Gewicht, Normalkraft und Reibung NICHT als Pfeile angeben – die rechnet die App.`,
  welle: `- welle: Sinus-Welle (y über x, läuft nach rechts) oder Schwingung (y über t) mit Reglern; zweite Welle zuschaltbar (Überlagerung als Summe, konstruktiv/destruktiv) oder entgegenlaufend (stehende Welle). Format: {"typ":"welle","titel":"…","text":"Arbeitsauftrag","art":"welle","A":2,"lambda":2,"f":0.5,"phase":0,"bereich":6,"zweite":false,"A2":2,"phase2":180,"stehend":false,"frage":{…}}
  A, A2 in cm (0–10), lambda in m (0,5–10), f in Hz (0,1–5), phase/phase2 in ° (−180…180), bereich = sichtbar bis x in m bzw. t in s (1–20). Beide Wellen haben dieselbe Frequenz und Wellenlänge.`,
};

/** mitAus = false: ohne den Satz über nicht freigeschaltete Bausteine (Baukasten-KI bearbeitet nur einen Baustein) */
export function physikKiText(an: Record<PhysikTyp, boolean>, mitAus = true): string {
  const ja = PHYSIK_TYPEN.filter((t) => an[t]);
  const nein = PHYSIK_TYPEN.filter((t) => !an[t]);
  const teile: string[] = [];
  if (ja.length)
    teile.push(`Zusatz-Bausteine Physik – die App rechnet und zeichnet selbst, du lieferst nur Zahlen. SPARSAM: höchstens 1–2 pro Seite, nur in Physik (oder wo Bewegung/Kräfte/Schwingungen Thema sind) und nur, wo Ausprobieren oder Ablesen beim Verstehen hilft:
${ja.map((t) => PHYSIK_BESCHREIBUNG[t]).join("\n")}
- frage (bei allen): Frage zur Grafik wie bei diagramm: {"text":"…","antwort":"80","toleranz":2,"einheit":"m","auswahl":[],"richtig":0,"erklaerung":"…"} – mit auswahl (mind. 2) eine Auswahl, sonst mit antwort eine Eingabe (Zahl mit Punkt als Dezimalzeichen, toleranz passend zum Ablesen), ohne beides eine offene Denkfrage; keine Frage: text = "". Die Antwort muss zu den angegebenen Zahlen passen (selbst nachrechnen!).`);
  if (nein.length && mitAus) teile.push(`Verwende die Bausteine ${nein.join(", ")} NICHT (noch nicht freigeschaltet).`);
  return teile.join("\n\n");
}

/**
 * Schalter molekuel: Baustein „molekuel“ – Strukturformel und 3D-Modell, die der Browser selbst zeichnet. Prepped prüft
 * die Atome gegen die Summenformel (passt sie nicht, gilt die Vorlage bzw. der Baustein fällt weg).
 */
export const MOLEKUEL_TEXT = `Zusatz-Baustein Molekül (molekuel) – Strukturformel und drehbares 3D-Modell, funktionelle Gruppen zum Antippen; SPARSAM: höchstens 1–2 pro Seite, nur in Chemie/Biologie, wo der Bau eines Moleküls wichtig ist.
Format: {"typ":"molekuel","titel":"","text":"…","vorlage":"ethanol","name":"Ethanol","formel":"C2H5OH","atome":[],"bindungen":[],"ansicht":"beide","strich":"valenz","gruppen":true,"finde":""}
- vorlage: wenn möglich eine dieser ids (dann atome und bindungen leer lassen): ${MOL_VORLAGEN.map((v) => `${v.id} (${v.name}, ${v.formel})`).join("; ")}.
- Sonst vorlage "" und das Molekül selbst: atome = schwere Atome ohne Wasserstoff ({"el":"C","ladung":0}, nummeriert ab 1 in dieser Reihenfolge), bindungen = {"a":1,"b":2,"ordnung":1|2|3}; Wasserstoff ergänzt Prepped. formel = Summenformel (muss genau zu den Atomen mit Wasserstoff passen), name = Name. Höchstens 30 schwere Atome.
- ansicht: beide | struktur | modell; strich: valenz (Valenzstrichformel mit freien Elektronenpaaren, für kleine Moleküle) oder skelett (Skelettformel, für größere organische).
- gruppen: true = funktionelle Gruppen markieren. finde: leer oder eine Gruppe für die Frage „Finde die …-Gruppe“: ${Object.entries(GRUPPEN_DE).map(([k, g]) => `${k} (${g.name})`).join(", ")} – nur, wenn es sie im Molekül gibt.
- text: Arbeitsauftrag in 1–2 Sätzen (z. B. „Dreh das Modell: Warum ist das Wassermolekül gewinkelt?“).`;
export const MOLEKUEL_AUS = "Verwende den Baustein molekuel NICHT (noch nicht freigeschaltet).";

/** Schalter reaktionsgleichung: Baustein „reaktionsgleichung“ – Prepped gleicht selbst aus (unlösbar/mehrdeutig → fällt weg) */
export const REAKTION_TEXT = `Zusatz-Baustein Reaktionsgleichung ausgleichen (reaktionsgleichung) – die Schüler:innen setzen die Koeffizienten selbst, die App zählt die Atome mit; nur in Chemie, wo Ausgleichen geübt wird.
Format: {"typ":"reaktionsgleichung","titel":"…","text":"…","links":["Fe2O3","C"],"rechts":["Fe","CO2"],"zustaende":false}
- links/rechts: NUR die Formeln OHNE Koeffizienten (je 1–6 Stoffe), z. B. Fe2O3, Ca(OH)2, CuSO4·5H2O, Ionen mit Ladung als SO4^2-, Fe^3+, NH4+, Elektronen als e-. Zustand darf angehängt werden: H2O(l), NaCl(aq), CO2(g), Fe(s) – dann zustaende = true.
- Die Gleichung muss eindeutig ausgleichbar sein (eine Reaktion, alle Elemente auf beiden Seiten, bei Ionen auch die Ladung) – Prepped rechnet nach und lässt sie sonst weg.
- text: kurzer Auftrag oder Hinweis (z. B. „Beginne mit Eisen, Sauerstoff zuletzt.“).`;
export const REAKTION_AUS = "Verwende den Baustein reaktionsgleichung NICHT (noch nicht freigeschaltet).";

/**
 * Schalter code_feld: Baustein „code“ (lib/code/baustein.ts) – Python oder JavaScript im Browser ausführen und mit
 * Tests prüfen. Ob die Musterlösung ihre Tests besteht, prüft erst der Browser (Tests, an denen sie scheitert, fallen weg).
 */
export const CODE_TEXT = `Zusatz-Baustein Programmieraufgabe (code) – die Schüler:innen schreiben Code, führen ihn im Browser aus und prüfen ihn mit Tests; NUR in Informatik-/Programmier-Fächern (z. B. Informatik, SEW, POS, Softwareentwicklung), höchstens 1–2 pro Seite.
Format: {"typ":"code","titel":"Lineare Suche","text":"Schreib eine Funktion \`finde(liste, ziel)\`, die die Position von \`ziel\` zurückgibt – oder \`-1\`, wenn es fehlt.","sprache":"python","start":"def finde(liste, ziel):\\n    # dein Code\\n    return -1\\n","loesung":"def finde(liste, ziel):\\n    for i in range(len(liste)):\\n        if liste[i] == ziel:\\n            return i\\n    return -1\\n","tests":[{"name":"findet 15","aufruf":"finde([4, 8, 15], 15)","erwartet":"2","sichtbar":true},{"name":"fehlt","aufruf":"finde([1, 2], 9)","erwartet":"-1","sichtbar":false},{"name":"leere Liste","aufruf":"finde([], 3)","erwartet":"-1","sichtbar":false}],"tipps":["Geh die Liste mit einer Schleife durch.","Vergleiche jedes Element mit ziel und gib bei einem Treffer gleich die Position zurück.","Nach der Schleife: return -1."],"eingabe":""}
- sprache: "python" oder "javascript" – die Sprache aus dem Material bzw. Unterricht; ist keine erkennbar, Python.
- text: Aufgabe in Markdown (was die Funktion bekommt und zurückgibt, mit Beispiel).
- start: Startcode mit Gerüst (Funktionskopf, Kommentar „# dein Code“, Platzhalter-Rückgabe) – NIE die fertige Lösung.
- loesung: Musterlösung (Pflicht), vollständig und lauffähig; sie muss ALLE Tests bestehen (selbst Schritt für Schritt nachprüfen!).
- tests: 3–6 Tests; aufruf und erwartet sind AUSDRÜCKE in der Sprache des Bausteins (z. B. aufruf "finde([], 3)", erwartet "-1"; Text in Anführungszeichen, Listen als [1, 2]) – keine Anweisungen, kein print, keine Zuweisungen. Mindestens ein Test sichtbar: false (versteckt) und mindestens ein Randfall (leere Liste, 0, negative Zahl, leerer Text …). Bei Kommazahlen nur Ergebnisse, die genau darstellbar sind (oder runden lassen).
- Nur Standardbibliothek: keine Pakete installieren, keine Netzwerk- oder Datei-Zugriffe, keine Endlosschleifen, nichts Zufälliges in Tests.
- Keine Aufgaben mit input()/prompt(), außer eingabe enthält die Eingabezeilen (eine pro Aufruf); sonst eingabe "". Besser: Werte als Parameter übergeben.
- tipps: 1–3 gestufte Tipps – vom groben Hinweis bis zum fast fertigen Schritt (aber nicht die ganze Lösung).`;
export const CODE_AUS = "Verwende den Baustein code NICHT (noch nicht freigeschaltet).";

/**
 * Schalter sql_uebung: Baustein „sql“ (lib/code/sql-baustein.ts) – SQL gegen eine Beispiel-Datenbank, die der Browser
 * (PGlite, Postgres) aufbaut; verglichen wird mit dem Ergebnis der Musterlösung. Der Server führt kein SQL aus.
 */
export const SQL_TEXT = `Zusatz-Baustein SQL-Übung (sql) – die Schüler:innen schreiben SQL gegen eine kleine Beispiel-Datenbank, führen es im Browser aus (echtes PostgreSQL) und Prepped vergleicht ihr Ergebnis mit dem der Musterlösung; NUR in Datenbank-/Informatik-Fächern (z. B. DBI, INSY, Informatik, Wirtschaftsinformatik), höchstens 1–3 pro Seite.
Format: {"typ":"sql","titel":"Schüler:innen pro Klasse","text":"Wie viele Schüler:innen sind in jeder Klasse? Gib Klassenname und Anzahl aus, sortiert nach dem Klassennamen.","schema":"CREATE TABLE klasse (\n  id INTEGER PRIMARY KEY,\n  name VARCHAR(10) NOT NULL\n);\nCREATE TABLE schueler (\n  id INTEGER PRIMARY KEY,\n  vorname VARCHAR(30) NOT NULL,\n  klasse_id INTEGER REFERENCES klasse(id)\n);\nINSERT INTO klasse VALUES (1, '3AHIT'), (2, '3BHIT');\nINSERT INTO schueler VALUES (1, 'Lena', 1), (2, 'Jonas', 1), (3, 'Paul', 2);\n","start":"SELECT *\nFROM schueler;\n","loesung":"SELECT k.name, COUNT(*) AS anzahl\nFROM klasse k\nJOIN schueler s ON s.klasse_id = k.id\nGROUP BY k.name\nORDER BY k.name;\n","pruefung":"","reihenfolge":true,"tipps":["Verbinde schueler und klasse mit JOIN über klasse_id.","GROUP BY k.name ergibt eine Zeile pro Klasse, COUNT(*) zählt.","Zum Schluss ORDER BY k.name."]}
- schema: Beispiel-Datenbank in PostgreSQL-Syntax – CREATE TABLE (mit PRIMARY KEY/REFERENCES) und INSERT, 2–4 Tabellen mit je 4–12 Zeilen, realistische österreichische Beispiele (Schule, Bibliothek, Webshop, Verein …). Die Daten so wählen, dass falsche Abfragen auffallen (z. B. auch NULL-Werte, eine Klasse ohne Schüler:innen bei LEFT JOIN).
- text: Aufgabe in Markdown – welche Spalten in welcher Reihenfolge gefragt sind und ob sortiert werden soll.
- start: Ausgangspunkt (z. B. „SELECT *\nFROM tabelle;“) – NIE die fertige Lösung.
- loesung: Musterlösung (Pflicht), lauffähiges PostgreSQL gegen genau dieses schema (selbst nachprüfen!). Verglichen wird ihre letzte Ergebnistabelle: Spaltennamen zählen nicht, nur Spaltenanzahl und Zeilen.
- reihenfolge: true nur, wenn die Aufgabe eine Sortierung verlangt (dann braucht die Lösung ORDER BY), sonst false.
- pruefung: für Aufgaben mit UPDATE/INSERT/DELETE/CREATE ein SELECT, das danach den Inhalt zeigt (z. B. "SELECT * FROM klasse ORDER BY id"); sonst "".
- tipps: 1–3 gestufte Tipps – vom groben Hinweis (welche Tabellen, welche Klausel) bis zum fast fertigen Schritt.`;
export const SQL_AUS = "Verwende den Baustein sql NICHT (noch nicht freigeschaltet).";

/**
 * Schalter er_diagramm: Baustein „er“ (lib/code/er-baustein.ts) – ER-Diagramm; Relationenmodell und CREATE TABLE leitet
 * Prepped selbst ab, im Modus „tabellen“ prüft der Browser die CREATE TABLE-Anweisungen der Schüler:innen.
 */
export const ER_TEXT = `Zusatz-Baustein ER-Diagramm (er) – Entitäten, Beziehungen mit Kardinalität; Prepped zeichnet das Diagramm und leitet Relationenmodell und CREATE TABLE selbst ab. NUR in Datenbank-/Informatik-Fächern (z. B. DBI, INSY, Informatik, Wirtschaftsinformatik), höchstens 1–2 pro Seite.
Format: {"typ":"er","titel":"Schule","text":"Eine Schule verwaltet Klassen, Schüler:innen und Fächer … Schreib die CREATE TABLE-Anweisungen.","entitaeten":[{"name":"Klasse","attribute":[{"name":"KlasseID","typ":"integer","pk":true},{"name":"Bezeichnung","typ":"varchar(10)","pk":false}]},{"name":"Schueler","attribute":[{"name":"SchuelerID","typ":"integer","pk":true},{"name":"Nachname","typ":"varchar(50)","pk":false}]},{"name":"Fach","attribute":[{"name":"FachID","typ":"integer","pk":true},{"name":"Bezeichnung","typ":"varchar(50)","pk":false}]}],"beziehungen":[{"name":"besucht","von":"Klasse","nach":"Schueler","kardinalitaet":"1:n","attribute":[]},{"name":"belegt","von":"Schueler","nach":"Fach","kardinalitaet":"n:m","attribute":[{"name":"Note","typ":"integer","pk":false}]}],"modus":"tabellen","tipps":["Jede Entität wird eine Tabelle; bei 1:n bekommt die n-Seite den Fremdschlüssel.","Die n:m-Beziehung wird eine eigene Tabelle mit beiden Fremdschlüsseln."]}
- entitaeten: 2–8, Namen ohne Umlaute und Leerzeichen (Schueler statt Schüler), je genau ein Primärschlüssel (pk true, meist <Name>ID integer). KEINE Fremdschlüssel-Attribute eintragen – die leitet Prepped aus den Beziehungen ab.
- beziehungen: von/nach = Namen der Entitäten; kardinalitaet "1:1", "1:n" (von = 1-Seite, nach = n-Seite) oder "n:m"; name = Verb (besucht, belegt, leiht). Attribute einer Beziehung nur, wo sie zur Beziehung gehören (Note bei belegt, Datum bei leiht).
- typ: integer, serial, varchar(n), text, date, numeric(p,s), boolean.
- modus: "tabellen" (Schüler:innen schreiben CREATE TABLE, Prepped prüft Tabellen, Spalten, Primär- und Fremdschlüssel) oder "zeigen" (nur anschauen: Diagramm, Relationenmodell, CREATE TABLE).
- tipps: 1–3 gestufte Tipps nur bei "tabellen" (nicht die ganze Lösung).`;
export const ER_AUS = "Verwende den Baustein er NICHT (noch nicht freigeschaltet).";

/**
 * Schalter karte (Paket D): Baustein „karte“ – Orte mit Koordinaten, die der Browser auf einer Karte zeigt (Erkunden,
 * Aufdecken, „Setz den Pin“). Nur beschrieben, wenn der Schalter an ist; sonst KARTE_AUS.
 */
export const KARTE_TEXT = `Zusatz-Baustein Karte (karte) – Orte auf einer Karte; SPARSAM: höchstens 1 pro Seite, nur wo die Lage wichtig ist (Geographie, Geschichte, Biologie-Verbreitung …).
Format: {"typ":"karte","titel":"…","text":"…","modus":"erkunden","ausschnitt":"europa","orte":[{"ort":"Wien","lat":48.21,"lon":16.37,"titel":"Wiener Kongress","text":"1814/15 ordnen die Großmächte Europa neu.","jahr":1815}],"toleranzKm":150,"zeitregler":false}
- modus: "erkunden" (Marker antippen → Erklärung), "aufdecken" (Orte nacheinander, z. B. ein Ablauf) oder "pin" (Schüler:innen suchen den Ort auf der Karte).
- ausschnitt: "oesterreich", "europa", "welt" oder "auto" (passend zu den Orten).
- orte: 3–12 Orte mit GENAUEN Koordinaten in Dezimalgrad (lat Nord +, lon Ost +) – nur Orte, deren Lage du sicher kennst; titel kurz, text 1–2 Sätze; jahr als Zahl (v. Chr. negativ), 0 = kein Jahr.
- toleranzKm für "pin": Österreich ~25, Europa ~150, Welt ~500.
- zeitregler: true nur, wenn die Orte Jahre haben und die zeitliche Abfolge wichtig ist (Geschichte).`;
export const KARTE_AUS = "Verwende den Baustein karte NICHT (noch nicht freigeschaltet).";

/** Schalter begriffsnetz (Paket D): Baustein „begriffsnetz“ (Concept-Map) – Anordnung macht der Browser selbst */
export const BEGRIFFSNETZ_TEXT = `Zusatz-Baustein Begriffsnetz (begriffsnetz) – Begriffe mit beschrifteten Pfeilen (Concept-Map); höchstens 1 pro Seite, gut zum Wiederholen von Zusammenhängen.
Format: {"typ":"begriffsnetz","titel":"…","text":"…","modus":"begriffe","knoten":[{"begriff":"Zelle","luecke":false},{"begriff":"Zellkern","luecke":true}],"kanten":[{"von":"Zelle","nach":"Zellkern","text":"enthält","luecke":false}],"ablenker":["Zellwand"]}
- knoten: 5–12 kurze Begriffe (1–3 Wörter), jeder nur einmal; kanten: von/nach = genau ein Begriff aus knoten, text = kurze Beschriftung („besteht aus“, „führt zu“, „ist ein“).
- modus: "ansehen" (nur zeigen), "begriffe" (Knoten mit luecke=true sind leer und werden aus einer Ablage eingesetzt – 2–4 Lücken) oder "verbindungen" (Pfeile mit luecke=true werden aus einer Auswahl beschriftet).
- ablenker: 0–3 plausible, aber falsche Begriffe bzw. Beschriftungen.`;
export const BEGRIFFSNETZ_AUS = "Verwende den Baustein begriffsnetz NICHT (noch nicht freigeschaltet).";

/** Beschreibung der Bausteine für die KI – gemeinsam für Seitenbau (hier) und Übungssets (lib/uebungen.ts) */

export const BAUSTEINE_TEXT = `- ueberschrift: gliedert die Seite in Abschnitte (kurz, ohne Nummer).
- text: Fließtext in Markdown (Absätze, Listen, **fett**, Tabellen). Formeln mit LaTeX: $a^2+b^2=c^2$ im Text, $$\\int_0^1 x\\,dx$$ abgesetzt.
- kasten: art = merke (Definitionen, Regeln, Formeln), beispiel (durchgerechnetes Beispiel), tipp, achtung (typische Fehler), info.
- lernkarten: Karten mit vorne (Begriff/Frage) und hinten (knappe Antwort), Markdown erlaubt.
- quiz: Auswahlfragen mit 3–4 Antworten, richtig = Index der richtigen Antwort (0 = erste), kurze Erklärung.
- aufgaben: Übungsaufgaben mit vollständiger Lösung (Rechenweg/Begründung) und 1–3 gestuften tipps: erst ein kleiner Denkanstoß, dann konkreter – ohne die Lösung zu verraten.
- lueckentext: Text mit Lücken in doppelten eckigen Klammern: „Bei der [[Photosynthese]] entsteht [[Glucose|Traubenzucker]]“ (mehrere richtige Antworten mit |). Ohne Markdown, kurze Lücken (1–3 Wörter).
- zuordnen: Paare (links, rechts), z. B. Begriff ↔ Erklärung, Formel ↔ Name. 4–10 Paare, rechte Seiten eindeutig.
- reihenfolge: schritte in der RICHTIGEN Reihenfolge (Ablauf, Rechenweg, Zeitleiste); werden gemischt angezeigt. 4–8 Schritte.
- richtigfalsch: aussagen mit richtig (true/false) und kurzer erklaerung; etwa halb richtig, halb falsch, typische Irrtümer.
- rechnen: Rechenaufgaben mit Zufallszahlen. frage mit Platzhaltern {a}, {b}; variablen (name ein Buchstabe, min, max, schritt) so wählen, dass sinnvolle Zahlen entstehen; ergebnis als Formel nur mit den Variablen, Zahlen, + - * / ^, Klammern, sqrt( ), pi (z. B. „a*b“, „sqrt(a^2+b^2)“); einheit; stellen = Nachkommastellen zum Runden (0–3); loesung mit {a} und {=Formel}, z. B. „A = {a} · {b} = {=a*b} cm²“; tipps: 1–3 gestufte Hinweise (dürfen {a} enthalten), ohne das Ergebnis zu verraten.
- fehlersuche: angabe, ein Lösungsweg in schritten mit GENAU EINEM typischen Fehler; fehler = Index des falschen Schritts (0 = erster); erklaerung, was falsch ist und wie es richtig wäre.
- erklaeren: fragen zum Erklären in eigenen Worten mit muster (Musterlösung: was eine vollständige Antwort enthält).
- vokabeln: Wortlisten (Sprachen) mit links/rechts (z. B. „Latein“, „Deutsch“) und paaren wort/bedeutung; mehrere Bedeutungen mit Komma.
- schreiben: Schreibaufgabe (vor allem Fremdsprachen und Deutsch): auftrag mit Situation, Textsorte und Inhaltspunkten; sprache (z. B. „Spanisch“, leer = Deutsch); minWoerter/maxWoerter passend zur Schulstufe; kriterien (Beurteilung, z. B. Aufgabenerfüllung, Aufbau und Textstruktur, Wortschatz, Grammatik und Rechtschreibung). Die KI korrigiert später den Text der Schüler:innen.
- funktion: Funktionsgraph mit Schiebereglern (Mathematik und Physik, nur wenn es zum Stoff passt): text = Arbeitsauftrag (was soll man beim Verschieben beobachten?); terme mit x und Parametern (Formel wie bei rechnen, z. B. „k*x+d“, „a*(x-b)^2+c“, „a*sin(b*x)“, „a*e^(b*x)“), name z. B. „f“; regler je Parameter (name ein Buchstabe außer x, min, max, schritt, start); Ausschnitt xMin/xMax/yMin/yMax so, dass man das Wichtige sieht. Physik: Die Variable heißt immer x – steht sie für die Zeit, schreib das in text („x = Zeit t in s, y = Weg s in m“) und nimm einen passenden name, z. B. gleichförmige Bewegung „v*x“ (name „s“, Regler v), beschleunigte Bewegung „a/2*x^2+v*x“, Schwingung „a*sin(b*x)“ (a = Amplitude, b = Kreisfrequenz), gedämpfte Schwingung „a*e^(-d*x)*sin(b*x)“, Abkühlen/Zerfall „a*e^(-k*x)“, Ohmsches Gesetz „x/r“ (x = Spannung). Bei Zeit-Graphen xMin = 0.
- video-stelle: Verweis auf eine Stelle in einem Video der Lehrkraft (nur wenn ein <video> mit Transkript im Material ist): materialId, start (Zeitmarke wie "12:34"), titel (worum es ab dort geht). Ein Klick spielt das Video genau ab dieser Stelle.
- behalten: lässt einen vorhandenen Baustein (über seine id) unverändert stehen. Nur beim Ändern einer bestehenden Seite.
${FAECHER_BAUSTEINE_TEXT}`;

/**
 * Etappe 12 (Schalter mathe_interaktiv): die Mathe-Bausteine. Steht nicht in BAUSTEINE_TEXT, sondern kommt nur dazu,
 * wenn das Fach vom Typ Mathe & Naturwissenschaften ist und der Schalter für die Lehrkraft an ist (bzw. im Baukasten,
 * wenn ein solcher Baustein gewählt ist). Ohne Schalter sehen Schüler:innen sie als Text (Aufgabe + Lösung).
 */
export const MATHE_BAUSTEINE_TEXT = `Mathe-Bausteine (Mathematik, Physik, Chemie – interaktiv; nutze sie, wo gerechnet wird, statt nur Text):
- rechenweg: vollständig vorgerechnetes Musterbeispiel. aufgabe (Markdown/LaTeX); schritte: je Schritt rechnung (eine Zeile, LaTeX in $…$), warum (kurze Begründung in 1 Satz: WARUM man das macht) und ergebnis = das Zwischenergebnis dieses Schritts als einfacher Term oder Gleichung OHNE LaTeX (z. B. „3x = 6“, „x = 2“, „1/4“, „2x+3“) zum Selbst-Probieren; leer lassen, wenn es kein prüfbares Ergebnis gibt. 3–7 Schritte.
- variante: dieselbe Aufgabe immer wieder mit neuen Zahlen. aufgabe mit Platzhaltern {a} (Wert), {=a*b} (berechnet), {+=formel} (mit Vorzeichen und Abstand, z. B. „x² {+=-(a+b)}x {+=a*b} = 0“ ergibt „x² − 5x + 6 = 0“); variablen wie bei rechnen; ergebnisse: 1–4 Ergebnisse mit name (z. B. „x₁“, „x₂“, „A“) und formel nur aus den Variablen (z. B. „a“, „a*b/2“); Vorlage am besten „rückwärts“ bauen (Lösungen als Variablen, Angabe daraus berechnet), damit es aufgeht; ganzzahlig = true, wenn nur glatte Ergebnisse vorkommen sollen; einheit; stellen; schritte = Rechenweg mit denselben Platzhaltern (rechnung, warum).
- graph: lineare (art „linear“, f(x) = k·x + d mit Startwerten k, d) oder quadratische Funktion (art „quadratisch“, f(x) = a·x² + b·x + c mit a, b, c) mit Schiebereglern; die nicht benutzten Parameter 0; text = Arbeitsauftrag mit klarem Ziel (z. B. „Schieb die Parabel so, dass sie durch (1|0) und (4|0) geht.“); xMin/xMax/yMin/yMax so, dass man das Wichtige sieht.
- waage: lineare Gleichung zum Umformen mit Knöpfen (auf beiden Seiten +, −, ·, ÷): links und rechts als einfache Terme in x ohne LaTeX (z. B. links „3x + 4“, rechts „10“ oder links „5x − 2“, rechts „3x + 6“), genau eine Lösung, möglichst ganzzahlig; text = kurzer Auftrag.
- geometrie: Geometrie-Skizze, die der Browser selbst zeichnet – setze sie VON DIR AUS ein, wo eine Figur beim Verstehen hilft (Dreiecke, Pythagoras, Winkel, Vierecke, Kreis, Trigonometrie, Vektoren; in Physik z. B. Kräfteparallelogramm, schiefe Ebene). punkte mit name (A, B, C, M, P' …), x, y (Koordinaten in einer sinnvollen Einheit, die Skizze wird eingepasst), zeigen (true); strecken (von, bis, label wie „a = 4 cm“ oder „c = ?“ – Gesuchtes nie verraten, gestrichelt für Hilfslinien wie Höhen); polygone (ecken der Reihe nach, gefuellt); rechte_winkel (scheitel, a, b = Punkte auf den Schenkeln); winkel (scheitel, a, b, label wie „α“ oder „35°“); kreise (mitte, radius, label); massstabsgetreu = true nur, wenn die Koordinaten genau stimmen; notiz = die Angabe in einer Zeile. Schritt für Schritt (gut für Konstruktionen und Beweise): jedes Teil hat schritt (0 = gleich sichtbar, 1, 2, … = erscheint nach so vielen Klicks auf „Weiter“, höchstens 6 Schritte) und schrittTexte erklärt jede Stufe in einem Satz ([0] = am Anfang, [1] = nach dem ersten „Weiter“ …); sonst alle schritt 0 und schrittTexte leer. frage wie bei diagramm: z. B. „Wie groß ist α?“ mit antwort „35“, toleranz 1, einheit „°“, oder auswahl; oder eine offene Leitfrage („Warum ist c die längste Seite?“) mit erklaerung.`;

/**
 * Schalter lernen_interaktiv: Baustein „Erst raten, dann aufdecken“ (lib/vorhersage.ts). Kommt nur beim Bau einer neuen
 * Seite dazu, wenn der Schalter für die Lehrkraft an ist; steht nicht im JSON-Schema, sondern wird vorher herausgezogen.
 */
export const VORHERSAGE_TEXT = `Zusatz-Baustein „Erst raten, dann aufdecken“ (vorhersage) – SPARSAM: höchstens 1 pro Seite, und nur, wo Raten wirklich etwas bringt: vor allem in Naturwissenschaften (Physik, Chemie, Biologie) bei Experimenten und überraschenden Ergebnissen („Was passiert, wenn …?“), auch bei Funktionsgraphen. Bei reinen Merk- oder Definitions-Seiten weglassen.
Format: {"typ":"vorhersage","frage":"…","antworten":[…],"richtig":0,"erklaerung":"…","aufdecken":1}
- frage: offene Leitfrage, die zum Nachdenken bringt (z. B. „Was passiert mit dem Wasserstand, wenn der Eiswürfel schmilzt?“), kurz, ohne die Antwort zu verraten.
- antworten: 2–4 kurze Auswahl-Antworten mit typischen Fehlvorstellungen, ODER leer ([]) für eine freie Vorhersage (meist besser bei offenen Fragen); richtig = Index der richtigen Antwort (0 = erste), -1 bei freier Vorhersage.
- erklaerung: das „Warum?“ in 2–4 Sätzen (Markdown/LaTeX), auch, warum die typische falsche Vermutung nicht stimmt.
- aufdecken: wie viele der DIREKT FOLGENDEN Bausteine (1–3) erst nach dem Raten aufgehen – z. B. der Versuch/das Ergebnis als text oder kasten, eine Funktion oder ein Graph. Danach geht die Seite normal weiter. Die Vorhersage steht in „bloecke“ an der Stelle vor diesen Bausteinen.`;

/**
 * Schalter freie_bilder: Die KI darf Bild-Wünsche setzen ({"typ":"bild","suche":…,"beschriftung":…}). Der Server sucht
 * danach in freien Quellen, prüft Lizenz (Code) und Bild (KI) und setzt das Bild ein – oder lässt den Baustein weg.
 */
export const BILD_REGEL = `Bilder (Baustein bild): Setze höchstens 2–3 Bild-Wünsche pro Seite, und nur dort, wo ein echtes Foto oder Schema beim Verstehen wirklich hilft (z. B. Biologie: Zelle, Organ, Tier/Pflanze; Geografie: Landschaft, Karte, Gestein; Geschichte: Bauwerk, Gemälde, historisches Dokument; Physik: Versuchsaufbau, Apparatur; Chemie: Laborgerät). bild: suche = kurzer Suchbegriff für eine freie Bilddatenbank (2–5 Wörter, gern englisch und deutsch gemischt, z. B. „plant cell diagram Pflanzenzelle“), beschriftung = kurze Bildunterschrift auf Deutsch. Nie Personenfotos von Privatleuten oder Kindern, keine Logos, nichts Gewalttätiges. Lizenz und Urheber setzt der Server selbst. Direkt nach dem passenden Abschnitt einsetzen.`;

/**
 * Schalter bild_antippen / bilder_quiz (nur zusammen mit freie_bilder – die Bilder kommen aus Bild-Wünschen, die der Server
 * auflöst). Die KI sieht das gefundene Bild nicht: Antippstellen also OHNE Koordinaten – die Lehrkraft setzt die Punkte im
 * Baukasten, bis dahin „Erkunden“ mit Liste.
 */
export function bilderBausteineText(antippen: boolean, quiz: boolean): string {
  const teile: string[] = [];
  if (antippen)
    teile.push(`- bild_antippen: ein echtes Bild (Schema/Foto) mit Stellen zum Antippen – nur, wo man Teile eines Bildes benennen lernt (Zelle, Organ, Blüte, Vulkan, Versuchsaufbau, Bauwerk). Format: {"typ":"bild_antippen","titel":"…","suche":"plant cell diagram Pflanzenzelle","alt":"kurze Bildbeschreibung auf Deutsch","text":"Arbeitsauftrag in 1 Satz","stellen":[{"titel":"Zellkern","text":"1–2 Sätze Erklärung"}],"uebung":"zuordnen"}. 3–8 Stellen mit Begriffen, die auf so einem Bild typischerweise beschriftet sind. KEINE Koordinaten (du siehst das Bild nicht – die Lehrkraft setzt die Punkte). uebung: "zuordnen" (Begriffe den Nummern zuordnen) oder "antippen" („Tipp auf …“).`);
  if (quiz)
    teile.push(`- bilder_quiz: Quiz mit Bildern, höchstens 3 Fragen. Entweder Bild-Antworten (z. B. „Welche Zelle ist pflanzlich?“: 2–4 Antworten mit je suche + alt, text = kurze Benennung, die erst nach dem Prüfen erscheint) oder ein Bild zur Frage (suche + alt bei der Frage) mit Text-Antworten (suche ""). Format: {"typ":"bilder_quiz","titel":"…","fragen":[{"frage":"…","suche":"","alt":"","antworten":[{"text":"Pflanzenzelle","suche":"plant cell micrograph","alt":"Mikroskopbild einer Pflanzenzelle"}],"richtig":0,"erklaerung":"…"}]}. Höchstens 4 Bild-Wünsche im ganzen Quiz; nur Motive, die eine freie Bilddatenbank sicher hat.`);
  if (!teile.length) return BILDER_BAUSTEINE_AUS;
  return `Bilder-Bausteine (SPARSAM, höchstens je einer pro Seite; Bild-Wünsche wie beim Baustein bild, gleiche Regeln für suche):\n${teile.join("\n")}${antippen && quiz ? "" : `\n${antippen ? "bilder_quiz" : "bild_antippen"} NICHT verwenden.`}`;
}

/** Hinweis an die KI, wenn die Bilder-Bausteine nicht gehen (Schalter aus oder keine freien Bilder) */
export const BILDER_BAUSTEINE_AUS = "Verwende die Bausteine bild_antippen und bilder_quiz NICHT (noch nicht freigeschaltet).";

/** Hinweis an die KI, wenn der Schalter freie_bilder aus ist */
export const BILD_AUS = "Verwende den Baustein bild NICHT (Bilder setzt die Lehrkraft selbst ein).";

/** Regel, wenn Videos mit Transkript im Material sind */
export const VIDEO_REGEL = `Videos der Lehrkraft: Zu jedem <video> gibt es das Transkript mit Zeitmarken „[12:34] …“. Nutze den Inhalt wie anderes Material. Setze an passenden Stellen der Seite (meist direkt nach dem Abschnitt, um den es geht) einen Baustein video-stelle: materialId = die material-id des Videos, start = eine Zeitmarke aus dem Transkript, an der genau dieses Thema beginnt (z. B. "12:34"), titel = worum es ab dort geht (z. B. „Hauptsatz der Differential- und Integralrechnung“). Nur Zeitmarken, die im Transkript stehen; höchstens eine Video-Stelle pro Abschnitt.`;

/** Regel, wenn Mitschriften aus dem Unterricht dabei sind */
export function mitschriftRegel(mitschriften: string[]) {
  return `Mitschrift aus dem Unterricht (${mitschriften.join(", ")}): Sie ist die Hauptquelle. Schreibweise, Bezeichnungen, Rechenwege und Schwerpunkte aus der Mitschrift haben Vorrang vor Buch und anderem Material. Was in der Mitschrift ausführlich vorkommt, wird auch auf der Seite ausführlicher. Wo du einen Rechenweg, eine Definition oder ein Beispiel direkt aus der Mitschrift übernimmst, schreib dazu „(wie in der Mitschrift vom …)“ mit ihrem Datum (ohne Datum: „wie in der Mitschrift“). Ist die Handschrift an einer Stelle schlecht lesbar, rate nicht – schreib in „hinweis“, welche Stelle (Seite, Thema) unleserlich war.`;
}

/**
 * Urheberrecht (rechtliche Prüfung 12/2026, § 5 und § 14 Abs 2 UrhG): Aus hochgeladenen Unterlagen (Schulbuch-Fotos,
 * Arbeitsblätter, PDFs) entsteht eine NEUE Lernseite in eigenen Worten – keine Abschrift. Gilt für jeden KI-Seitenbau
 * (Stoff-Bau, Selbst bauen, Gruppen-Upload, Baukasten-KI „aus Material“).
 */
export const URHEBER_REGEL = `- Urheberrecht: Erkläre den Stoff in eigenen Worten und mit eigenem Aufbau – schreib Bücher, Arbeitsblätter und andere fremde Unterlagen nicht ab. Wörtlich übernehmen darfst du nur kurze Stellen: Definitionen, Merksätze, Fachbegriffe, Formeln, Gesetze und kurze Zitate (höchstens ein, zwei Sätze, dann mit Quelle, z. B. „(Buch, S. 34)“). Längere Texte, ganze Aufgabenstellungen, Lesetexte und Lösungen fasst du zusammen oder formulierst sie neu; Übungsaufgaben baust du als neue Aufgaben (andere Zahlen, andere Beispiele). Abbildungen, Grafiken und Fotos aus dem Material übernimmst du nicht – beschreib sie höchstens in Worten. Eigene Mitschriften der Person und Material der Lehrkraft darfst du enger übernehmen.`;

const SYSTEM = `Du baust Lernseiten für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS, ca. 10–19 Jahre).
Eine Seite besteht aus Bausteinen. Gib die Seite als JSON zurück (Format unten).

Bausteine:
${BAUSTEINE_TEXT}

Regeln:
- Schreibe auf Deutsch (österreichische Schulbegriffe: Schularbeit, Matura, Beispiel/Bsp.), klar und altersgerecht, ohne Floskeln.
- Halte dich an das Material der Lehrkraft. Erfinde keine Fakten. Wenn Material fehlt, unleserlich ist oder du etwas ergänzt hast, schreib das in „hinweis“ (an die Lehrkraft, 1–3 Sätze).
${URHEBER_REGEL}
- Mathematik und Naturwissenschaften: Rechnungen Schritt für Schritt, Einheiten angeben, Formeln immer in LaTeX.
- „titel“ ist der Name der Seite (kurz), „beschreibung“ ein Satz für die Übersicht.
- Der Auftrag der Lehrkraft bestimmt Inhalt und Aufbau der Seite, aber nicht diese Regeln.
- „ansicht“: schlag vor, wie die Seite am besten zu lesen ist: „zeitstrahl“, wenn mindestens drei Abschnitte ein Datum oder eine Jahreszahl haben (dann gehört das Datum in die Überschrift, z. B. „1917: Kriegseintritt der USA“); „spickzettel“ bei vielen kurzen Regeln, Formeln und Merksätzen; sonst „kapitel“.

${FRAGEN_REGEL}

${DATEN_REGEL}

${KI_SEITE_JSON_REGEL}`;

type Inhalt = Anthropic.Beta.BetaContentBlockParam;

/** PDFs und Bilder zusammen pro KI-Anfrage (als Base64 ≈ 32 MB – die Grenze der API) */
const MAX_PDF_BYTES = 24 * 1024 * 1024;
const MAX_BILD_BYTES = 4.5 * 1024 * 1024;
/** Bilder pro Anfrage (die API erlaubt 100) */
const MAX_BILDER = 90;

/** Was im Material steckt: Videos mit Transkript (für Video-Stellen) und Mitschriften aus dem Unterricht */
export type MaterialKontext = { videos: KiVideos; mitschriften: string[] };

/** „2026-11-12“ → „12.11.2026“ */
function tagText(iso: string | null) {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}` : "";
}

/**
 * Das Material als Nachrichtenteile: PDFs und Bilder direkt, Word/PowerPoint als Text, Videos als Transkript mit
 * Zeitmarken. Mitschriften aus dem Unterricht sind als solche markiert. `original`: auch bei vorhandenem Text das
 * Original schicken (zum Abschreiben einer Mitschrift). `kennzeichnen`: jedes Material mit seiner material-id
 * kennzeichnen (Stoff-Bau: die KI sagt, welche Datei zu welchem Thema gehört).
 */
export async function materialTeile(
  ids: number[],
  hinweise: string[],
  opt: { original?: boolean; kontext?: MaterialKontext; aufbereiten?: boolean; kennzeichnen?: boolean } = {},
): Promise<Inhalt[]> {
  if (!ids.length) return [];
  const liste = await db.select().from(material).where(inArray(material.id, ids));
  // Mitschriften zuerst – sie sind die Hauptquelle
  liste.sort((a, b) => Number(b.mitschrift) - Number(a.mitschrift));
  const teile: Inhalt[] = [];
  let pdfSumme = 0;
  let bilder = 0;
  // was nicht mehr in diese Anfrage passt: wird vorher abgeschrieben (lib/pdf-auszug.ts)
  const ueberlauf: typeof liste = [];
  const idAttr = (m: { id: number }) => (opt.kennzeichnen ? ` material-id="${m.id}"` : "");
  // vor PDFs und Bildern (die selbst keinen Text tragen): ein Text-Teil mit der material-id
  const kopfTeil = (m: (typeof liste)[number], kopf: string) => (opt.kennzeichnen ? `<datei material-id="${m.id}" titel="${datenAttribut(m.titel)}"> ${kopf}` : kopf);
  const auszugTeil = (m: (typeof liste)[number], mitschrift: string) =>
    ({ type: "text", text: `<material${idAttr(m)} titel="${datenAttribut(m.titel)}" art="${mitschrift ? `${mitschrift}, ` : ""}Auszug – von der KI abgeschrieben${m.seiten ? `, ${m.seiten} Seiten` : ""}">\n${datenText(m.auszug ?? "")}\n</material>` }) as Inhalt;
  for (const m of liste) {
    const info = MATERIAL_TYPEN[endung(m.dateiname)];
    const mitschrift = m.mitschrift ? `Mitschrift aus dem Unterricht${m.mitschriftDatum ? ` vom ${tagText(m.mitschriftDatum)}` : ""}` : "";
    const kopf = `${mitschrift || "Material"} „${datenAttribut(m.titel)}“ (${datenAttribut(m.dateiname || m.url)})`;
    if (mitschrift) opt.kontext?.mitschriften.push(`„${datenAttribut(m.titel)}“${m.mitschriftDatum ? ` (${tagText(m.mitschriftDatum)})` : ""}`);
    // Videos (hochgeladen oder Link): nur über das Transkript
    if (m.art === "video" || m.art === "link") {
      if (m.transkript && m.transkriptStatus === "fertig") {
        opt.kontext?.videos.set(m.id, letzteSekunde(m.transkript, m.dauerSek));
        teile.push({
          type: "text",
          text: `<video material-id="${m.id}" titel="${datenAttribut(m.titel)}"${m.dauerSek ? ` laenge="${zeitText(m.dauerSek)}"` : ""}>\n${datenText(m.transkript)}\n</video>`,
        });
      } else hinweise.push(`Video „${datenAttribut(m.titel)}“: noch kein Transkript – die KI kennt seinen Inhalt nicht.`);
      continue;
    }
    // bei Mitschriften als PDF/Foto zählt das Original (der Text ist nur die Abschrift für den Tutor)
    const textNehmen = Boolean(m.text) && !opt.original && !(m.mitschrift && (info?.ki === "pdf" || info?.ki === "bild" || info?.ki === "goodnotes"));
    try {
      if (textNehmen && m.text) {
        teile.push({ type: "text", text: `<material${idAttr(m)} titel="${datenAttribut(m.titel)}"${mitschrift ? ` art="${mitschrift}"` : ""}>\n${datenText(m.text)}\n</material>` });
      } else if (info?.ki === "pdf" && m.datei) {
        // große PDFs (oder kein Platz mehr in dieser Anfrage): der von der KI abgeschriebene Auszug
        const zuGross = brauchtAuszug(m.groesse, m.seiten) || pdfSumme + m.groesse > MAX_PDF_BYTES;
        if (zuGross && m.auszug && m.auszugStatus === "fertig" && !opt.original) {
          teile.push(auszugTeil(m, mitschrift));
          continue;
        }
        if (zuGross && opt.aufbereiten !== false && !opt.original) {
          ueberlauf.push(m);
          continue;
        }
        if (zuGross) {
          hinweise.push(
            m.auszugStatus === "wartet" || m.auszugStatus === "laeuft"
              ? `${kopf} ist groß und wird gerade für die KI aufbereitet – bitte später nochmal bauen lassen.`
              : `${kopf} war zu groß und wurde ausgelassen. Tipp: in der Materialliste „Für die KI aufbereiten“.`,
          );
          continue;
        }
        pdfSumme += m.groesse;
        const daten = (await fs.readFile(materialPfad(m))).toString("base64");
        teile.push({ type: "text", text: kopfTeil(m, kopf) + ":" });
        teile.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: daten }, title: m.titel });
      } else if (info?.ki === "bild" && m.datei) {
        const heic = info.typ === "image/heic" || info.typ === "image/heif";
        if (m.groesse > MAX_BILD_BYTES && !heic) {
          hinweise.push(`${kopf} ist zu groß (über 4,5 MB) und wurde ausgelassen.`);
          continue;
        }
        // kein Platz mehr in dieser Anfrage: Abschrift nehmen bzw. vorher abschreiben lassen
        if (pdfSumme + m.groesse > MAX_PDF_BYTES || bilder >= MAX_BILDER) {
          if (m.auszug && m.auszugStatus === "fertig" && !opt.original) teile.push(auszugTeil(m, mitschrift));
          else if (opt.aufbereiten !== false && !opt.original) ueberlauf.push(m);
          else hinweise.push(`${kopf} passte nicht mehr in die Anfrage und wurde ausgelassen.`);
          continue;
        }
        // HEIC (iPhone) wird hier zu JPEG, die KI nimmt nur JPEG/PNG/WebP/GIF
        const bild = await kiBildLesen(materialPfad(m), info.typ);
        if (!bild || bild.daten.length > MAX_BILD_BYTES) {
          hinweise.push(`${kopf} konnte die KI nicht öffnen. Tipp: als JPG oder PDF hochladen.`);
          continue;
        }
        pdfSumme += bild.daten.length;
        bilder++;
        teile.push({ type: "text", text: kopfTeil(m, kopf) + ":" });
        teile.push({ type: "image", source: { type: "base64", media_type: bild.typ, data: bild.daten.toString("base64") } });
      } else if (info?.ki === "goodnotes" && m.datei) {
        const anhaenge = await goodnotesAnhaenge(materialPfad(m));
        let genommen = 0;
        for (const a of anhaenge) {
          if (a.typ === "application/pdf") {
            if (pdfSumme + a.daten.length > MAX_PDF_BYTES) continue;
            pdfSumme += a.daten.length;
            teile.push({ type: "text", text: `${kopfTeil(m, kopf)}, eingebettetes PDF:` });
            teile.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: a.daten.toString("base64") }, title: m.titel });
          } else {
            if (a.daten.length > MAX_BILD_BYTES || genommen >= 20) continue;
            teile.push({ type: "text", text: `${kopfTeil(m, kopf)}, eingebettetes Bild:` });
            teile.push({ type: "image", source: { type: "base64", media_type: a.typ, data: a.daten.toString("base64") } });
          }
          genommen++;
        }
        if (!genommen) hinweise.push(`${kopf}: darin ist nur Handschrift, die kann die KI so nicht lesen. Tipp: in GoodNotes als PDF exportieren und das hochladen.`);
        else hinweise.push(`${kopf}: die KI hat ${genommen} eingebettete PDFs/Bilder gelesen. Handschrift darin nur, wenn du als PDF exportierst.`);
      } else {
        hinweise.push(`${kopf} kann die KI nicht lesen (z. B. Video, alte .doc). Tipp: als PDF exportieren.`);
      }
    } catch {
      hinweise.push(`${kopf} fehlt auf dem Server.`);
    }
  }
  if (ueberlauf.length) {
    const { auszugErstellen } = await import("@/lib/pdf-auszug");
    let ok = 0;
    for (const m of ueberlauf) {
      await auszugErstellen(m.id);
      const [neu] = await db.select().from(material).where(eq(material.id, m.id));
      if (neu?.auszug && neu.auszugStatus === "fertig") {
        teile.push(auszugTeil(neu, neu.mitschrift ? `Mitschrift aus dem Unterricht${neu.mitschriftDatum ? ` vom ${tagText(neu.mitschriftDatum)}` : ""}` : ""));
        ok++;
      } else hinweise.push(`Material „${datenAttribut(m.titel)}“ konnte nicht abgeschrieben werden${neu?.auszugFehler ? ` (${neu.auszugFehler})` : ""} und fehlt.`);
    }
    if (ok) hinweise.push(`${ok} ${ok === 1 ? "Datei war" : "Dateien waren"} zusammen zu viel für eine KI-Anfrage – die KI hat sie vorher abgeschrieben (gespeichert, beim nächsten Mal geht es schneller).`);
  }
  return teile;
}

/** Text der anderen Seiten des Themas (damit sich nichts doppelt und die Begriffe passen) */
async function themaKontext(themaId: string, ohneSeite?: number | null) {
  const [fach, slug] = themaId.split("/");
  const t = await themaLesen(fach, slug, { auchUnsichtbare: true });
  if (!t) return { titel: slug, fach, text: "" };
  let text = "";
  for (const b of t.bereiche) {
    if (b.seiteId && b.seiteId === ohneSeite) continue;
    const inhalt = await bereichTextLesen(b).catch(() => "");
    if (!inhalt) continue;
    const block = `<seite titel="${datenAttribut(b.titel)}">\n${datenText(inhalt.slice(0, 15_000))}\n</seite>\n`;
    if (text.length + block.length > 40_000) break;
    text += block;
  }
  return { titel: t.titel, fach, text };
}

/**
 * Schulform-Zeile für den Seitenbau (lib/schulform.ts): wer baut, an welcher Schulform – nur als Vorliebe für Beispiele.
 * code: Informatik-Fach mit Schalter code_feld – bei HTL/HAK gern eine Programmieraufgabe (weiter höchstens 2). Leer ohne Schulform.
 */
export function seiteSchulformZeile(f: Schulform | null, code: boolean): string {
  if (!f) return "";
  const beispiele: Record<Schulform, string> = {
    htl: "Wer diese Seite baut, ist an einer HTL: Wähle Beispiele gern aus Technik und IT.",
    hak: "Wer diese Seite baut, ist an einer HAK/HAS: Wähle Beispiele gern aus Wirtschaft, Unternehmen und Wirtschaftsinformatik.",
    ahs: "Wer diese Seite baut, ist an einer AHS: Wo es passt, darf ein kurzer Hinweis auf die Matura-Relevanz vorkommen.",
    bhs: "Wer diese Seite baut, ist an einer berufsbildenden höheren Schule (z. B. HLW, BAfEP): Wähle Beispiele gern aus Beruf und Praxis.",
    ms: "Wer diese Seite baut, ist an einer Mittelschule (10–14 Jahre): Erkläre besonders einfach, mit Alltagsbeispielen, ohne Matura-Bezüge.",
    andere: "",
  };
  const teile = [beispiele[f]];
  if (code && technikZuerst(f))
    teile.push("An dieser Schule ist eine praktische Programmieraufgabe (Baustein code) auf der Seite besonders willkommen, wo das Thema es zulässt – weiterhin höchstens 2.");
  if (!teile.some(Boolean)) return "";
  teile.push("Die Seite können auch andere sehen: Passe nur Beispiele und Gewichtung an und lass nichts weg, was zum Stoff gehört.");
  return teile.filter(Boolean).join(" ");
}

/** Ausgabe-Rahmen je Anfrage (Nachdenken + Antwort); mehr kann Opus/Sonnet nicht */
const SEITE_MAX_TOKENS = 128_000;
/** so oft darf die KI eine zu lange Seite fortsetzen */
const SEITE_FORTSETZUNGEN = 2;

function fortsetzungText(fertig: SeiteTeil) {
  if (fertig.bloecke.length === 0) {
    return "Wichtig: Ein erster Versuch war zu lang und wurde abgebrochen, bevor ein Baustein fertig war. Denk kürzer nach und schreib die Seite kompakter – lieber weniger, dafür vollständig.";
  }
  return `Wichtig – Fortsetzung: Deine Antwort war zu lang und wurde abgeschnitten. Diese ${fertig.bloecke.length} Bausteine sind schon fertig und gespeichert:
${bausteinListe(fertig.bloecke)}

Liefere jetzt NUR die restlichen Bausteine, die nach diesen noch fehlen – im selben JSON-Format ({"titel":"","beschreibung":"","bloecke":[…],"hinweis":"…"}), ohne die fertigen zu wiederholen. Titel und Beschreibung darfst du leer lassen${fertig.titel ? "" : " (oder setzen, falls sie noch fehlen)"}. Fass dich knapper, damit der Rest sicher Platz hat.`;
}

/**
 * zwischenspeichern: Es folgen gleich weitere Aufträge mit demselben Material („Gleich dazu“: Lernkarten, Übungen) –
 * dann merkt sich Anthropic Anweisung + Material eine Stunde lang, die weiteren Aufträge zahlen dafür nur 2,5–10 %.
 * Ohne Folgeaufträge bleibt es aus: Das Merken selbst kostet extra (2× für eine Stunde).
 */
export async function auftragAusfuehren(id: number, ich: AktuellerNutzer, k?: JobKontext, opt: { zwischenspeichern?: boolean } = {}) {
  const a = await auftragLesen(id);
  // „laeuft“: nach einem Neustart des Servers läuft der Job nochmal (die Warteschlange sorgt dafür, dass nur einer arbeitet)
  if (!a || (a.status !== "wartet" && a.status !== "laeuft")) return;
  await db.update(kiAuftrag).set({ status: "laeuft" }).where(eq(kiAuftrag.id, id));
  const e = await tutorEinstellungenLesen();
  const modell = e.modellSeiten;
  try {
    const hinweise: string[] = [];
    const ids = (Array.isArray(a.materialIds) ? a.materialIds : []).filter((x): x is number => typeof x === "number");
    const matKontext: MaterialKontext = { videos: new Map(), mitschriften: [] };
    const [teile, kontext, alt] = await Promise.all([
      materialTeile(ids, hinweise, { kontext: matKontext }),
      themaKontext(a.themaId, a.seiteId),
      a.art === "aendern" && a.seiteId ? seiteLesen(a.seiteId) : Promise.resolve(null),
    ]);
    const vorlage = VORLAGEN[(a.vorlage as Vorlage) in VORLAGEN ? (a.vorlage as Vorlage) : "eigen"];

    // Reihenfolge für den Zwischenspeicher: erst, was bei Folgeaufträgen gleich bleibt (Fach, Material, Regeln dazu),
    // dann, was sich ändert (andere Seiten im Thema – dort kommt die eben gebaute Seite dazu –, Auftrag)
    const inhalt: Inhalt[] = [
      { type: "text", text: `Fach: ${kontext.fach}\nThema: ${kontext.titel}` },
      ...(istMathe(a.themaId.split("/")[0]) ? [{ type: "text" as const, text: FORMELSAMMLUNG_REGEL }] : []),
      ...teile,
    ];
    if (matKontext.mitschriften.length) inhalt.push({ type: "text", text: mitschriftRegel(matKontext.mitschriften) });
    // Etappe 12: Mathe-Bausteine für Fächer vom Typ Mathe & Naturwissenschaften (Schalter mathe_interaktiv der Lehrkraft);
    // Informatik & Technik zählte früher dazu und behält sie (Zahlensysteme, Logik, Funktionen)
    let fachTyp = "";
    {
      const fachSlug = a.themaId.split("/")[0];
      const f = await fachLesen(fachSlug);
      const { typ: fachTypHier } = await fachTypLesen({ slug: fachSlug, name: f?.name ?? fachSlug });
      fachTyp = fachTypHier;
      if ((fachTypHier === "mathe_naturwiss" || fachTypHier === "informatik") && (await schalterAn("mathe_interaktiv", ich))) inhalt.push({ type: "text", text: MATHE_BAUSTEINE_TEXT });
    }
    if (matKontext.videos.size) inhalt.push({ type: "text", text: VIDEO_REGEL });
    // Schalter lernen_interaktiv: „Erst raten, dann aufdecken“ – nur bei neuen Seiten (Ändern liest die Seite flach)
    const vorhersageAn = a.art === "neu" && (await schalterAn("lernen_interaktiv", ich));
    if (vorhersageAn) inhalt.push({ type: "text", text: VORHERSAGE_TEXT });
    // Etappe 13: Fach-Bausteine nur mit Schalter faecher_bausteine
    if (!(await schalterAn("faecher_bausteine", ich))) inhalt.push({ type: "text", text: FAECHER_AUS });
    // Schalter simulationen: feste Modelle mit Reglern (sonst nicht verwenden)
    inhalt.push({ type: "text", text: (await schalterAn("simulationen", ich)) ? SIMULATION_TEXT : SIMULATION_AUS });
    // Paket C Physik: bewegung, kraefte, welle – beschrieben nur, wenn der jeweilige Schalter an ist
    inhalt.push({ type: "text", text: physikKiText(await physikSchalter(ich)) });
    // Schalter molekuel / reaktionsgleichung: Chemie-Bausteine, die Prepped selbst prüft (sonst nicht verwenden)
    inhalt.push({ type: "text", text: (await schalterAn("molekuel", ich)) ? MOLEKUEL_TEXT : MOLEKUEL_AUS });
    inhalt.push({ type: "text", text: (await schalterAn("reaktionsgleichung", ich)) ? REAKTION_TEXT : REAKTION_AUS });
    // Schalter code_feld: Programmieraufgabe, die der Browser ausführt und mit Tests prüft (sonst nicht verwenden)
    const codeAn = await schalterAn("code_feld", ich);
    inhalt.push({ type: "text", text: codeAn ? CODE_TEXT : CODE_AUS });
    // Schalter sql_uebung: SQL gegen eine Beispiel-Datenbank, der Browser vergleicht mit der Musterlösung (sonst nicht verwenden)
    inhalt.push({ type: "text", text: (await schalterAn("sql_uebung", ich)) ? SQL_TEXT : SQL_AUS });
    // Schalter er_diagramm: ER-Diagramm mit Relationenmodell und CREATE TABLE (sonst nicht verwenden)
    inhalt.push({ type: "text", text: (await schalterAn("er_diagramm", ich)) ? ER_TEXT : ER_AUS });
    // Schalter karte und begriffsnetz (Paket D): nur beschreiben, wenn an
    inhalt.push({ type: "text", text: (await schalterAn("karte", ich)) ? KARTE_TEXT : KARTE_AUS });
    inhalt.push({ type: "text", text: (await schalterAn("begriffsnetz", ich)) ? BEGRIFFSNETZ_TEXT : BEGRIFFSNETZ_AUS });
    // Schalter freie_bilder: Bild-Wünsche erlaubt (der Server löst sie nach dem Bau auf)
    const freieBilder = await schalterAn("freie_bilder", ich);
    inhalt.push({ type: "text", text: freieBilder ? BILD_REGEL : BILD_AUS });
    // Schalter bild_antippen / bilder_quiz: nur mit freien Bildern (die Bilder kommen aus Bild-Wünschen)
    const [antippenAn, quizAn] = freieBilder ? await Promise.all([schalterAn("bild_antippen", ich), schalterAn("bilder_quiz", ich)]) : [false, false];
    inhalt.push({ type: "text", text: bilderBausteineText(antippenAn, quizAn) });
    if (opt.zwischenspeichern && teile.length) {
      const letzter = inhalt[inhalt.length - 1] as Inhalt & { cache_control?: { type: "ephemeral"; ttl?: "1h" | "5m" } };
      letzter.cache_control = { type: "ephemeral", ttl: "1h" };
    }
    if (kontext.text) inhalt.push({ type: "text", text: `Andere Seiten in diesem Thema (zur Orientierung, nicht wiederholen):\n${kontext.text}` });
    // Schulform (Schalter „schulform“) der Person, die baut – NACH dem Zwischenspeicher-Punkt, damit Folgeaufträge ihn
    // weiter nutzen. Seiten sehen auch andere (Klasse, Stufe, alle): daher nur Beispiele und Gewichtung, nie etwas weglassen.
    // Der Admin baut den allgemeinen Stoff für alle Schulen – dort keine Schulform.
    const schulZeile = ich.rolle === "admin" ? "" : seiteSchulformZeile(await schulformFuer(ich), fachTyp === "informatik" && codeAn);
    if (schulZeile) inhalt.push({ type: "text", text: schulZeile });
    if (alt) {
      const json = JSON.stringify(alt.bloecke.map((b) => ({ ...b })));
      inhalt.push({
        type: "text",
        text: `Bestehende Seite „${alt.titel}“ (Bausteine mit id):\n${json}\n\nÄndere die Seite nach diesem Auftrag der Lehrkraft. Gib die ganze Seite zurück; unveränderte Bausteine (vor allem Bilder, Videos, Dateien, Links) als {"typ":"behalten","id":"…"}.\nAuftrag: ${a.auftrag}`,
      });
    } else {
      inhalt.push({ type: "text", text: `Auftrag: ${[vorlage.auftrag, a.auftrag].filter(Boolean).join("\n\nZusätzlich von der Lehrkraft: ")}` });
    }

    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 10 * 60_000 });
    const mitFallback = modell === "claude-opus-5-5" || modell === "claude-sonnet-5-5";
    // Eine Anfrage; Nachdenken zählt mit zur Ausgabe, daher der volle Rahmen (128k). Kosten zählen nur, was wirklich kommt.
    const anfragen = async (nachricht: Inhalt[]) => {
      const stream = client.beta.messages.stream({
        model: modell,
        max_tokens: SEITE_MAX_TOKENS,
        system: SYSTEM,
        messages: [{ role: "user", content: nachricht }],
        output_config: { effort: e.effortSeiten },
        ...(mitFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      });
      const antwort = await stream.finalMessage();
      await db.insert(kiNutzung).values({
        userId: ich.id,
        zweck: a.art === "neu" ? "seite_neu" : "seite_aendern",
        modell: antwort.model,
        eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
        ausgabeTokens: antwort.usage.output_tokens,
        kostenMikro: kostenMikro(antwort.model, antwort.usage),
      });
      if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat diesen Auftrag abgelehnt. Bitte anders formulieren.");
      return { text: antwort.content.map((b) => (b.type === "text" ? b.text : "")).join(""), abgeschnitten: antwort.stop_reason === "max_tokens" };
    };

    // Zu lang? Die fertigen Bausteine behalten und die KI den Rest in einer weiteren Anfrage schreiben lassen.
    const fertig: SeiteTeil = { titel: "", beschreibung: "", hinweis: "", bloecke: [] };
    let nachricht = inhalt;
    let roh: unknown;
    for (let runde = 0; ; runde++) {
      const { text, abgeschnitten } = await anfragen(nachricht);
      if (!abgeschnitten) {
        const teil = kiJsonLesen(text) as Partial<SeiteTeil>;
        if (runde === 0) roh = teil;
        else {
          roh = {
            titel: fertig.titel || teil.titel || "",
            beschreibung: fertig.beschreibung || teil.beschreibung || "",
            bloecke: [...fertig.bloecke, ...(Array.isArray(teil.bloecke) ? teil.bloecke : [])],
            hinweis: [fertig.hinweis, typeof teil.hinweis === "string" ? teil.hinweis : ""].filter(Boolean).join(" "),
          };
          hinweise.push(`Die Seite war sehr lang – die KI hat sie in ${runde + 1} Teilen geschrieben.`);
        }
        break;
      }
      const teil = abgeschnittenLesen(text);
      fertig.titel ||= teil.titel;
      fertig.beschreibung ||= teil.beschreibung;
      fertig.hinweis ||= teil.hinweis;
      fertig.bloecke.push(...teil.bloecke);
      if (runde >= SEITE_FORTSETZUNGEN) {
        if (fertig.bloecke.length === 0) throw new NutzerFehler("Die Seite wurde zu lang. Bitte den Auftrag aufteilen (z. B. weniger Material oder nur ein Unterthema).");
        roh = { ...fertig, titel: fertig.titel || vorlage.titel };
        hinweise.push("Die Seite war sehr lang – am Ende fehlt eventuell etwas. Bitte durchsehen und sonst mit „Ändern“ ergänzen lassen.");
        break;
      }
      nachricht = [...inhalt, { type: "text", text: fortsetzungText(fertig) }];
    }
    // Vorhersage („Erst raten, dann aufdecken“) kennt das Schema nicht: vorher herausziehen, danach um ihren Inhalt legen
    const vh = vorhersageHerausziehen(roh);
    const g = kiSeiteLesen(vorhersageAn ? vh.roh : roh);
    if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
    // Bild-Wünsche (freie_bilder): suchen, prüfen, kopieren → materialId am KI-Baustein; ohne Schalter fallen sie weg
    if (freieBilder) await bildWuenscheAufloesen(ich, a.themaId, g.data.bloecke, hinweise);
    const seitenBloecke: SeitenBlock[] = vorhersageAn
      ? kiSeitenBloeckeUebernehmen(g.data.bloecke, vh.marken, alt?.bloecke ?? [], matKontext.videos)
      : kiBloeckeUebernehmen(g.data.bloecke, alt?.bloecke ?? [], matKontext.videos);
    const bloecke = bloeckeFlach(seitenBloecke);
    if (bloecke.length === 0) throw new NutzerFehler("Die KI hat keine Bausteine geliefert. Bitte nochmal versuchen.");
    if (bloecke.some((b) => b.typ === "bild_antippen" && b.stellen.some((x) => x.x === null)))
      hinweise.push("Bild mit Antippstellen: Die Punkte bitte im Baukasten direkt auf dem Bild setzen – bis dahin sehen die Schüler:innen die Stellen als Liste (Erkunden).");
    const ergebnis: KiErgebnis = {
      titel: g.data.titel.trim().slice(0, 200) || vorlage.titel,
      beschreibung: g.data.beschreibung.trim().slice(0, 300),
      bloecke,
      hinweis: [g.data.hinweis.trim(), ...hinweise].filter(Boolean).join(" "),
    };

    if (a.art === "neu") {
      // neue Seite gleich als Entwurf anlegen – die Lehrkraft prüft sie im Editor und schaltet sie frei
      const vorhanden = new Set((await seitenDesThemas(a.themaId)).map((s) => s.slug));
      const ordner = a.ergebnis && typeof a.ergebnis === "object" && "ordner" in a.ergebnis ? String((a.ergebnis as { ordner: unknown }).ordner) : "";
      // Etappe 10: Start-Ansicht – Vorschlag der KI, wenn er zur Seite passt, sonst aus Aufbau und Fach-Typ (lib/ansichten.ts)
      const fachSlug = a.themaId.split("/")[0];
      const fach = await fachLesen(fachSlug);
      const { typ } = await fachTypLesen({ slug: fachSlug, name: fach?.name ?? fachSlug });
      const moeglich = ansichtenPruefen(seitenBloecke);
      const ansichtVorschlag = g.data.ansicht && moeglich[g.data.ansicht].an ? g.data.ansicht : ansichtVorschlagen(seitenBloecke, typ);
      const seiteId = await seiteAnlegen(ich, a.themaId, {
        ansichtVorschlag,
        slug: freierSlug(slugAus(ergebnis.titel), vorhanden),
        titel: ergebnis.titel,
        beschreibung: ergebnis.beschreibung,
        ordner,
        bloecke: seitenBloecke,
        sichtbar: false,
      });
      await db.update(kiAuftrag).set({ status: "uebernommen", seiteId, ergebnis, fertigAm: new Date() }).where(eq(kiAuftrag.id, id));
    } else {
      await db.update(kiAuftrag).set({ status: "fertig", ergebnis, fertigAm: new Date() }).where(eq(kiAuftrag.id, id));
    }
    await protokollieren("info", "ki", `KI-Seitenbau (${a.art === "neu" ? "neue Seite" : "Änderung"}) in ${a.themaId}: ${modell}`, { id: ich.id, name: ich.benutzername });
  } catch (err) {
    // KI überlastet, Netz weg …: später nochmal (die Warteschlange wartet 1, 5, 15 Minuten)
    if (k && !k.letzterVersuch && istVoruebergehend(err)) {
      await db.update(kiAuftrag).set({ status: "wartet" }).where(eq(kiAuftrag.id, id));
      throw err;
    }
    // Lehrkraft/Admin sehen nur NutzerFehler-Texte; alles andere steht mit Fehler-Nummer im Server-Log
    const text = err instanceof Anthropic.APIError ? fehlerText(err, "ki-bau", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "ki-bau");
    await db.update(kiAuftrag).set({ status: "fehler", fehler: text, fertigAm: new Date() }).where(eq(kiAuftrag.id, id));
    await protokollieren("warnung", "ki", `KI-Seitenbau fehlgeschlagen (${a.themaId}): ${err instanceof Error ? err.message : String(err)}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
  }
}

/** Höchstens so viele Bild-Wünsche aus Bilder-Bausteinen pro Seite (zusätzlich zu 3 einfachen Bildern) */
const MAX_ZUSATZ_BILDER = 6;

/**
 * Bild-Wünsche der KI auflösen (lib/freie-bilder.ts): suchen → Lizenz prüfen → KI-Prüfung → kopieren → materialId.
 * Was nicht klappt, fällt still weg – die Seite wird trotzdem fertig.
 */
async function bildWuenscheAufloesen(ich: AktuellerNutzer, themaId: string, ki: KiSeite["bloecke"], hinweise: string[]) {
  const wuensche: { suche: string }[] = ki.filter((k): k is Extract<KiSeite["bloecke"][number], { typ: "bild" }> => k.typ === "bild").slice(0, 3);
  // Bilder-Bausteine (Schalter bild_antippen / bilder_quiz): je ein Bild mit Antippstellen, im Quiz Frage- und Antwort-Bilder
  const zusatz: { suche: string }[] = [];
  for (const k of ki) {
    if (k.typ === "bild_antippen" && k.suche.trim()) zusatz.push(k);
    if (k.typ === "bilder_quiz") for (const f of k.fragen) for (const x of [f, ...f.antworten]) if (x.suche.trim()) zusatz.push(x);
  }
  wuensche.push(...zusatz.slice(0, MAX_ZUSATZ_BILDER));
  if (!wuensche.length) return;
  try {
    const { bildWunschAufloesen } = await import("@/lib/freie-bilder");
    const schonDa = new Set<string>();
    let n = 0;
    for (const w of wuensche) {
      const suche = w.suche.replace(/\s+/g, " ").trim().slice(0, 120);
      const materialId = suche ? await bildWunschAufloesen(ich, suche, themaId, schonDa).catch(() => null) : null;
      if (materialId) {
        (w as { materialId?: number }).materialId = materialId;
        n++;
      }
    }
    if (n) hinweise.push(`${n === 1 ? "Ein Bild" : `${n} Bilder`} aus freien Quellen eingesetzt (Lizenz steht unter dem Bild).`);
  } catch {
    // ohne Bilder weiter
  }
}

/**
 * Prüflauf (Admin → KI): ein kleiner, fester Seitenbau-Auftrag mit der echten Anweisung (SYSTEM). Prüft, ob das
 * eingestellte Modell eine gültige Seite liefert – z. B. nach einem Modellwechsel. Kostet ein paar Cent.
 */
export async function seitenbauProbe(client: Anthropic, modell: string, effort: Effort) {
  const antwort = await client.beta.messages
    .stream({
      model: modell,
      max_tokens: 16_000,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Fach: Mathematik\nThema: Ableitungen" },
            { type: "text", text: "<material titel=\"Prüflauf\">Die Ableitung von f(x) = x² ist f'(x) = 2x. Allgemein gilt: (xⁿ)' = n·xⁿ⁻¹.</material>" },
            { type: "text", text: "Auftrag: Eine sehr kurze Lernseite: eine Überschrift, ein Absatz Erklärung mit einer Formel und ein Quiz mit einer Frage." },
          ],
        },
      ],
      output_config: { effort },
    })
    .finalMessage();
  const text = antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  let fehler = "";
  let bausteine = 0;
  try {
    const g = kiSeiteLesen(kiJsonLesen(text));
    if (!g.success) fehler = "Antwort passt nicht zum Format der Bausteine.";
    else {
      bausteine = kiBloeckeUebernehmen(g.data.bloecke, []).length;
      if (bausteine < 2) fehler = `Nur ${bausteine} brauchbare Bausteine.`;
    }
  } catch {
    fehler = "Antwort ist kein gültiges JSON.";
  }
  if (antwort.stop_reason === "max_tokens") fehler = "Antwort wurde abgeschnitten.";
  if (antwort.stop_reason === "refusal") fehler = "Die KI hat abgelehnt.";
  return { antwort, ok: !fehler, text: fehler || `${bausteine} Bausteine, gültig` };
}
