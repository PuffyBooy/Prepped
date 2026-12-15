import "server-only";
/**
 * „Gemeinsam lernen“ (lib/lernraum.ts): was die KI im Lernraum macht – immer aus dem Lernstoff des Themas
 * (themaMaterialLesen, wie Tutor und Probeschularbeit), mit DATEN_REGEL (lib/ki-sicher.ts), Kosten in ki_nutzung
 * (Budget über budgetStand) und strukturierter Ausgabe (zod).
 *   - Inhalte je Modus EINMAL pro Raum (der Ersteller zahlt, alle sehen dasselbe): Kopf an Kopf (Fragen auf 5 Niveaus),
 *     Fehler finden (Text mit versteckten Fehlern), Teamaufgabe (verteilte Quellen), Probetest (Aufgaben mit Raster)
 *   - „Jetzt du“: Fehlertext aus einer Lernseite + zweiter Blick, ob die Fehler eindeutig sind
 *   - freie Antworten (Kopf an Kopf, Niveau 4–5) bewerten und die Korrektur über Kreuz gegenprüfen (Probetest)
 * Ob die Person KI nutzen darf (Eltern-Zustimmung unter 14 …), prüft lib/lernraum.ts vorher (kiHindernis).
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import type { Bereich, Thema } from "@/lib/inhalte";
import { bereichTextLesen } from "@/lib/inhalt-text";
import { budgetStand, kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { kiKostenMelden } from "@/lib/nutzung-server";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import {
  FEHLER_ARTEN,
  FEHLER_MAX,
  FEHLER_MIN,
  kopfArt,
  RUNDE_FRAGEN,
  type FehlerText,
  type KopfInhalt,
  type ProbeInhalt,
  type TeamInhalt,
} from "@/lib/lernraum-teile";

const MAX_MATERIAL = 40_000;
const kurz = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

type Person = Pick<AktuellerNutzer, "id" | "rolle" | "benutzername" | "demo" | "ansichtVon">;

/** Eine Anfrage an die KI mit strukturierter Antwort; Kosten auf die Person. Wirft NutzerFehler mit freundlichem Text. */
async function fragen<T extends z.ZodType>(
  ich: Person,
  zweck: string,
  system: string,
  teile: string[],
  schema: T,
  opt: { maxTokens?: number; seitenModell?: boolean } = {},
): Promise<z.infer<T>> {
  const budget = await budgetStand(ich as AktuellerNutzer);
  if (!budget.aktiv) throw new NutzerFehler(budget.grund);
  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 3 * 60_000 });
  const r = await client.messages
    .stream({
      model: opt.seitenModell ? e.modellSeiten : e.modell,
      max_tokens: opt.maxTokens ?? 4000,
      system: `${system}\n\n${DATEN_REGEL}`,
      messages: [
        {
          role: "user",
          content: teile.map((text, i) => ({ type: "text" as const, text, ...(i === 0 && text.length > 6000 ? { cache_control: { type: "ephemeral" as const } } : {}) })),
        },
      ],
      output_config: { effort: "low", format: zodOutputFormat(schema) },
    })
    .finalMessage();
  const mikro = kostenMikro(r.model, r.usage);
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck,
    modell: r.model,
    eingabeTokens: r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0) + (r.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: r.usage.output_tokens,
    kostenMikro: mikro,
  });
  void kiKostenMelden(ich, zweck, mikro);
  if (r.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das abgelehnt. Bitte ein anderes Thema wählen.");
  const g = schema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("") || "{}"));
  if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  return g.data;
}

/** Lernstoff des Themas für die KI */
async function stoff(thema: Thema): Promise<string> {
  const material = (await themaMaterialLesen(thema)).slice(0, MAX_MATERIAL);
  if (material.replace(/<[^>]+>/g, "").trim().length < 50) throw new NutzerFehler("Zu diesem Thema gibt es noch zu wenig Lernstoff.");
  return `<lernmaterial thema="${datenAttribut(thema.titel)}">\n${material}\n</lernmaterial>`;
}

const FACH_REGEL = (fachName: string, sprache: boolean) =>
  `Fach: ${datenAttribut(fachName)}. ${
    sprache
      ? "Sprachfach: Fragen zu Grammatik, Wortschatz und Satzbau (z. B. Lücke füllen, umformen, übersetzen). Die Aufgabe selbst darf in der Zielsprache stehen."
      : "Fragen so, wie sie in diesem Fach geprüft werden (z. B. Geschichte: Ursachen, Folgen, Daten, Begriffe; Naturwissenschaften: Vorgänge, Begriffe, Zahlen; Mathematik: Rechnen, Umformen, Begründen)."
  }`;

/* ------------------------------ Kopf an Kopf ------------------------------ */

const kopfSchema = z.object({
  slots: z.array(
    z.object({
      thema: z.string(),
      fragen: z.array(
        z.object({
          niveau: z.number().int(),
          frage: z.string(),
          zusatz: z.string(),
          optionen: z.array(z.string()),
          richtig: z.number().int(),
          akzeptiert: z.array(z.string()),
          muster: z.string(),
          erklaerung: z.string(),
        }),
      ),
    }),
  ),
});

const KOPF_SYSTEM = `Prepped-Lernraum: Kopf an Kopf. Du erstellst Fragen für ein Lern-Duell von 2–4 Schülerinnen und Schülern (Österreich, AHS/BHS) zum selben Thema. Alle bekommen gleichzeitig dieselbe Frage-Nummer zum selben Teilthema, aber jede Person auf ihrem eigenen Niveau.
Gib JSON zurück: slots = genau ${RUNDE_FRAGEN} Teilthemen (thema = 2–5 Wörter), jedes mit GENAU 5 Fragen, niveau 1 bis 5 (eine je Niveau, aufsteigend):
- niveau 1: Ankreuzen mit 3 optionen (eine richtig, richtig = Index ab 0), leicht.
- niveau 2: Ankreuzen mit 4 optionen, mittel.
- niveau 3: kurze Antwort (ein Wort, eine Zahl, eine kurze Form). akzeptiert = alle richtigen Schreibweisen (1–4). optionen leer, richtig 0.
- niveau 4: freie Antwort: Umformung, Rechnung oder Begründung in einem Satz. akzeptiert = 1–3 typische richtige Antworten. zusatz = Ausgangssatz/Angabe, falls nötig.
- niveau 5: anspruchsvolle freie Antwort (Transfer, mehrschrittig), sonst wie niveau 4.
- muster: die vollständige richtige Antwort; erklaerung: ein kurzer Satz, warum.
Regeln: Nur Inhalte aus dem Lernmaterial. Fachlich korrekt – prüfe jede Lösung. Auf Deutsch (außer die Sprache selbst ist der Stoff), kurze klare Sätze, Formeln in LaTeX ($…$). Keine Namen echter Personen aus der Klasse.`;

export async function kopfErzeugen(ich: Person, thema: Thema, fachName: string, sprache: boolean): Promise<KopfInhalt> {
  const d = await fragen(ich, "lernraum_kopf", KOPF_SYSTEM, [await stoff(thema), FACH_REGEL(fachName, sprache)], kopfSchema, { maxTokens: 12_000, seitenModell: true });
  const slots = d.slots
    .map((s) => {
      const fragen = [1, 2, 3, 4, 5].map((n) => {
        const f = s.fragen.find((x) => x.niveau === n) ?? s.fragen[n - 1];
        if (!f || !f.frage.trim()) return null;
        const art = kopfArt(n);
        const optionen = art === "wahl" ? f.optionen.map((o) => kurz(o, 300)).filter(Boolean).slice(0, 5) : [];
        if (art === "wahl" && (optionen.length < 2 || f.richtig < 0 || f.richtig >= optionen.length)) return null;
        const akzeptiert = f.akzeptiert.map((a) => kurz(a, 300)).filter(Boolean).slice(0, 6);
        if (art === "kurz" && !akzeptiert.length) return null;
        return { niveau: n, art, frage: kurz(f.frage, 600), zusatz: kurz(f.zusatz, 600), optionen, richtig: art === "wahl" ? f.richtig : 0, akzeptiert, muster: kurz(f.muster, 800), erklaerung: kurz(f.erklaerung, 600) };
      });
      return fragen.every(Boolean) ? { thema: kurz(s.thema, 80), fragen: fragen as KopfInhalt["slots"][number]["fragen"] } : null;
    })
    .filter((s): s is KopfInhalt["slots"][number] => s !== null)
    .slice(0, RUNDE_FRAGEN);
  if (slots.length < 3) throw new NutzerFehler("Die KI hat zu wenige brauchbare Fragen geliefert. Bitte nochmal versuchen.");
  return { slots };
}

const freiSchema = z.object({ richtig: z.boolean(), rueckmeldung: z.string() });
const FREI_SYSTEM = `Prepped-Lernraum: freie Antwort bewerten. Eine Schülerin oder ein Schüler hat in einem Lern-Duell eine Frage frei beantwortet. Entscheide, ob die Antwort inhaltlich richtig ist (richtig = true/false). Maßstab ist die Musterlösung; andere Formulierungen, kleine Tippfehler und andere richtige Wege zählen als richtig. Bei Sprachaufgaben zählen Bedeutung und Grammatik. rueckmeldung: ein kurzer, freundlicher Satz („Du …“).`;

export async function freiBewerten(ich: Person, f: { frage: string; zusatz: string; muster: string; akzeptiert: string[] }, antwort: string): Promise<{ richtig: boolean; rueckmeldung: string }> {
  const d = await fragen(
    ich,
    "lernraum_bewerten",
    FREI_SYSTEM,
    [`<frage>\n${datenText(f.frage)}\n${datenText(f.zusatz)}\n</frage>\n<musterloesung>\n${datenText(f.muster)}\n${f.akzeptiert.map(datenText).join("\n")}\n</musterloesung>\n<antwort>\n${datenText(antwort)}\n</antwort>`],
    freiSchema,
    { maxTokens: 600 },
  );
  return { richtig: d.richtig, rueckmeldung: kurz(d.rueckmeldung, 300) };
}

/* ------------------------------ Fehler finden ------------------------------ */

const fehlerSchema = z.object({
  quelle: z.string(),
  saetze: z.array(z.object({ text: z.string(), fehler: z.boolean(), art: z.enum(FEHLER_ARTEN), richtig: z.string() })),
});

const FEHLER_SYSTEM = `Prepped-Lernraum: Fehlertext. Du schreibst einen kurzen fachlichen Text (6–9 Sätze) aus dem Lernmaterial und baust GENAU die verlangte Zahl inhaltlicher Fehler ein – jeder in einem eigenen Satz. Schülerinnen und Schüler sollen die falschen Sätze finden.
Gib JSON zurück: quelle = Titel des Abschnitts, aus dem der Text stammt; saetze = alle Sätze in der richtigen Reihenfolge. Je Satz: text; fehler (true/false); art (bei fehler: vertauscht = zwei Dinge vertauscht/umgekehrt, ort_zeit = falscher Ort, falsche Zeit oder falsches Datum, zahl = falsche Zahl/Menge, teilweise = gilt nur teilweise/zu stark verallgemeinert; bei richtigen Sätzen beliebig, z. B. vertauscht); richtig = bei fehler die richtige Fassung in einem Satz, sonst leer.
Regeln: Jeder Fehler muss eindeutig und mit dem Lernmaterial klar widerlegbar sein (keine Ansichtssache, keine Rechtschreibung). Die richtigen Sätze sind wirklich richtig. Fehler unauffällig formulieren, gleicher Ton wie die übrigen Sätze. Auf Deutsch (oder in der Sprache des Stoffs), einfache klare Sätze.`;

function fehlerTextAus(d: z.infer<typeof fehlerSchema>, anzahl: number, id: string, von: number | null): FehlerText {
  const saetze = d.saetze
    .map((s) => ({ text: kurz(s.text, 500), fehler: s.fehler ? { art: s.art, richtig: kurz(s.richtig, 500) } : null }))
    .filter((s) => s.text)
    .slice(0, 12);
  const n = saetze.filter((s) => s.fehler).length;
  if (saetze.length < 4 || n < 1 || n > Math.max(anzahl, FEHLER_MAX)) throw new NutzerFehler("Die KI hat keinen brauchbaren Fehlertext geliefert. Bitte nochmal versuchen.");
  return { id, von, quelle: kurz(d.quelle, 120), saetze };
}

export async function fehlerErzeugen(ich: Person, thema: Thema, fachName: string, sprache: boolean): Promise<FehlerText> {
  const anzahl = FEHLER_MIN;
  const d = await fragen(ich, "lernraum_fehler", FEHLER_SYSTEM, [await stoff(thema), FACH_REGEL(fachName, sprache), `Baue genau ${anzahl} Fehler ein.`], fehlerSchema, { maxTokens: 3000 });
  return fehlerTextAus(d, anzahl, "p1", null);
}

const pruefSchema = z.object({ gefunden: z.array(z.number().int()), eindeutig: z.boolean(), grund: z.string() });
const PRUEF_SYSTEM = `Prepped-Lernraum: Fehlertext prüfen. Du bekommst einen nummerierten Text und das Lernmaterial. Finde ALLE Sätze, die dem Lernmaterial widersprechen (gefunden = Nummern ab 0). eindeutig = true, wenn jeder dieser Fehler klar und ohne Ansichtssache mit dem Lernmaterial widerlegbar ist. grund: ein kurzer Satz.`;

/**
 * „Jetzt du“: aus einer Lernseite einen Fehlertext für die anderen bauen. Die KI baut die Fehler ein; ein zweiter Blick
 * (ohne die Lösung) muss genau dieselben Sätze finden – sonst ein neuer Versuch, danach ein freundlicher Fehler.
 */
export async function eigenenFehlertextBauen(ich: Person, bereich: Bereich, anzahl: number, id: string, von: number): Promise<FehlerText> {
  const text = (await bereichTextLesen(bereich)).slice(0, MAX_MATERIAL);
  if (text.trim().length < 80) throw new NutzerFehler("Auf dieser Lernseite steht zu wenig Text. Bitte eine andere wählen.");
  const material = `<lernmaterial seite="${datenAttribut(bereich.titel)}">\n${datenText(text)}\n</lernmaterial>`;
  for (let versuch = 0; versuch < 2; versuch++) {
    const d = await fragen(ich, "lernraum_fehler", FEHLER_SYSTEM, [material, `Baue genau ${anzahl} Fehler ein. Quelle ist die Lernseite „${datenAttribut(bereich.titel)}“.`], fehlerSchema, { maxTokens: 3000 });
    const t = fehlerTextAus(d, anzahl, id, von);
    const nummeriert = t.saetze.map((s, i) => `${i}: ${datenText(s.text)}`).join("\n");
    const p = await fragen(ich, "lernraum_fehler_pruefen", PRUEF_SYSTEM, [material, `<text>\n${nummeriert}\n</text>`], pruefSchema, { maxTokens: 800 });
    const soll = t.saetze.map((s, i) => (s.fehler ? i : -1)).filter((i) => i >= 0);
    const gleich = p.eindeutig && soll.length === new Set(p.gefunden).size && soll.every((i) => p.gefunden.includes(i));
    if (gleich) return { ...t, quelle: bereich.titel.slice(0, 120) };
  }
  throw new NutzerFehler("Die Fehler waren nicht eindeutig genug. Bitte nochmal versuchen oder eine andere Lernseite wählen.");
}

/* ------------------------------ Teamaufgabe ------------------------------ */

const teamSchema = z.object({
  aufgaben: z.array(
    z.object({
      frage: z.string(),
      einleitung: z.string(),
      art: z.enum(["kette", "zuordnung", "zahl"]),
      quellen: z.array(z.object({ titel: z.string(), herkunft: z.string(), text: z.string(), kernsatz: z.string() })),
      schritte: z.array(z.string()),
      paare: z.array(z.object({ links: z.string(), rechts: z.string() })),
      wert: z.number(),
      einheit: z.string(),
      toleranz: z.number(),
      hinweise: z.array(z.string()),
      erklaerung: z.string(),
    }),
  ),
});

const TEAM_SYSTEM = `Prepped-Lernraum: Teamaufgabe. Du baust aus dem Lernmaterial 2–3 Aufgaben, die 2–4 Schülerinnen und Schüler nur GEMEINSAM lösen können: Die Informationen sind auf 4 Quellen verteilt, jede Person sieht nur ihre eigene(n).
Je Aufgabe: frage (kurz, als Frage), einleitung (1 Satz), art und GENAU 4 quellen (titel, herkunft = z. B. „Zeitungsbericht, Juli 1914“ oder „Lehrbuch, Kapitel Zellatmung“ – erfunden, aber plausibel und als Material gekennzeichnet, keine echten Zitate echter Personen erfinden; text = 2–4 Sätze; kernsatz = der wichtigste Satz der Quelle zum Weitergeben, wörtlich aus text).
- art „kette“: Ursache-Wirkungs-Kette oder Ablauf. schritte = 4–6 kurze Schritte (je 2–6 Wörter) in der RICHTIGEN Reihenfolge. Die Reihenfolge darf sich nur mit mehreren Quellen zusammen ergeben. paare leer, wert 0, einheit leer, toleranz 0.
- art „zuordnung“: paare = 3–5 Paare (links → rechts), schritte leer, wert 0.
- art „zahl“: eine Größe, die man aus Angaben mehrerer Quellen berechnet; wert, einheit, toleranz (absolut). schritte und paare leer.
- hinweise: 1–2 kurze Hinweise, die helfen, ohne die Lösung zu verraten; erklaerung: 1–2 Sätze zur Lösung.
Mindestens eine Aufgabe ist eine „kette“. Fachlich korrekt, nur aus dem Lernmaterial, auf Deutsch.`;

export async function teamErzeugen(ich: Person, thema: Thema, fachName: string, sprache: boolean): Promise<TeamInhalt> {
  const d = await fragen(ich, "lernraum_team", TEAM_SYSTEM, [await stoff(thema), FACH_REGEL(fachName, sprache)], teamSchema, { maxTokens: 8000, seitenModell: true });
  const aufgaben = d.aufgaben
    .map((a, i) => {
      const quellen = a.quellen.map((q) => ({ titel: kurz(q.titel, 120), herkunft: kurz(q.herkunft, 120), text: kurz(q.text, 1200), kernsatz: kurz(q.kernsatz, 400) })).filter((q) => q.text).slice(0, 4);
      const schritte = a.schritte.map((s) => kurz(s, 120)).filter(Boolean).slice(0, 7);
      const paare = a.paare.map((p) => ({ links: kurz(p.links, 160), rechts: kurz(p.rechts, 160) })).filter((p) => p.links && p.rechts).slice(0, 6);
      if (quellen.length < 2) return null;
      if (a.art === "kette" && schritte.length < 3) return null;
      if (a.art === "zuordnung" && paare.length < 2) return null;
      if (a.art === "zahl" && !Number.isFinite(a.wert)) return null;
      return {
        id: `t${i + 1}`,
        frage: kurz(a.frage, 200),
        einleitung: kurz(a.einleitung, 400),
        art: a.art,
        quellen,
        schritte: a.art === "kette" ? schritte : [],
        paare: a.art === "zuordnung" ? paare : [],
        wert: a.art === "zahl" ? a.wert : 0,
        einheit: kurz(a.einheit, 30),
        toleranz: Math.max(0, Math.abs(a.toleranz) || 0),
        hinweise: a.hinweise.map((h) => kurz(h, 300)).filter(Boolean).slice(0, 2),
        erklaerung: kurz(a.erklaerung, 600),
      };
    })
    .filter((a): a is TeamInhalt["aufgaben"][number] => a !== null)
    .slice(0, 3);
  if (!aufgaben.length) throw new NutzerFehler("Die KI hat keine brauchbare Teamaufgabe geliefert. Bitte nochmal versuchen.");
  return { aufgaben };
}

/* ------------------------------ Probetest zu zweit ------------------------------ */

const probeSchema = z.object({
  titel: z.string(),
  aufgaben: z.array(z.object({ frage: z.string(), raster: z.array(z.object({ punkt: z.string(), punkte: z.number().int() })), muster: z.string() })),
});

const PROBE_SYSTEM = `Prepped-Lernraum: Probetest. Du stellst einen kurzen, prüfungsnahen Test (wie Schularbeit/Test, Österreich AHS/BHS) aus dem Lernmaterial zusammen: 3–4 offene Aufgaben (erklären, begründen, rechnen, vergleichen), von leicht nach schwer. Zwei Schüler:innen schreiben ihn ohne Hilfen und korrigieren sich danach gegenseitig nach einem Bewertungsraster.
Gib JSON zurück: titel (kurz), aufgaben: frage; raster = 2–4 überprüfbare Punkte (punkt = was in der Antwort stehen muss, konkret; punkte = 1–3); muster = vollständige Musterlösung.
Fachlich korrekt, nur aus dem Lernmaterial, auf Deutsch, Formeln in LaTeX ($…$). Keine Punktzahlen in die Frage schreiben.`;

export async function probeErzeugen(ich: Person, thema: Thema, fachName: string, sprache: boolean): Promise<ProbeInhalt> {
  const d = await fragen(ich, "lernraum_probe", PROBE_SYSTEM, [await stoff(thema), FACH_REGEL(fachName, sprache)], probeSchema, { maxTokens: 5000, seitenModell: true });
  const aufgaben = d.aufgaben
    .map((a, i) => ({
      id: `a${i + 1}`,
      frage: kurz(a.frage, 800),
      raster: a.raster.map((r) => ({ punkt: kurz(r.punkt, 300), punkte: Math.max(1, Math.min(3, Math.round(r.punkte) || 1)) })).filter((r) => r.punkt).slice(0, 4),
      muster: kurz(a.muster, 1500),
    }))
    .filter((a) => a.frage && a.raster.length)
    .slice(0, 4);
  if (aufgaben.length < 2) throw new NutzerFehler("Die KI hat zu wenige brauchbare Aufgaben geliefert. Bitte nochmal versuchen.");
  return { titel: kurz(d.titel, 120) || thema.titel, aufgaben };
}

const gegenSchema = z.object({ aufgaben: z.array(z.object({ id: z.string(), punkte: z.array(z.number().int()), kommentar: z.string() })) });
const GEGEN_SYSTEM = `Prepped-Lernraum: Korrektur gegenprüfen. Eine Schülerin oder ein Schüler hat die Antworten einer anderen Person nach einem Bewertungsraster korrigiert. Bewerte die Antworten selbst unabhängig nach demselben Raster: je Aufgabe (gleiche id) punkte = für jeden Rasterpunkt in derselben Reihenfolge die Punkte (0 bis Höchstpunkte des Rasterpunkts). Eigene Formulierungen zählen, wenn der Inhalt stimmt. kommentar: ein kurzer Satz, was fehlt oder stimmt.`;

/** Prepped prüft die Korrektur über Kreuz: eigene Punkte je Rasterpunkt (nur für Antworten von Personen mit KI-Erlaubnis) */
export async function korrekturGegenpruefen(ich: Person, inhalt: ProbeInhalt, antworten: Record<string, string>): Promise<Record<string, { punkte: number[]; kommentar: string }>> {
  const teile = inhalt.aufgaben
    .map(
      (a) =>
        `<aufgabe id="${a.id}">\n<frage>${datenText(a.frage)}</frage>\n<raster>\n${a.raster.map((r, i) => `${i + 1}. ${datenText(r.punkt)} (höchstens ${r.punkte})`).join("\n")}\n</raster>\n<musterloesung>${datenText(a.muster)}</musterloesung>\n<antwort>${datenText(antworten[a.id] ?? "")}</antwort>\n</aufgabe>`,
    )
    .join("\n\n");
  const d = await fragen(ich, "lernraum_gegenpruefen", GEGEN_SYSTEM, [teile], gegenSchema, { maxTokens: 2000 });
  const aus: Record<string, { punkte: number[]; kommentar: string }> = {};
  for (const a of inhalt.aufgaben) {
    const z = d.aufgaben.find((x) => x.id === a.id);
    if (!z) continue;
    aus[a.id] = { punkte: a.raster.map((r, i) => Math.max(0, Math.min(r.punkte, Math.round(z.punkte[i] ?? 0)))), kommentar: kurz(z.kommentar, 300) };
  }
  return aus;
}
