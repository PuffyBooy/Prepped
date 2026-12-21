import "server-only";
/**
 * Etappe 14: Probeschularbeit (Schalter „probeschularbeit“).
 *
 * Ablauf: Fach + Themen (oder eine Prüfung aus dem Kalender) und Dauer wählen → die KI stellt aus dem Lernstoff (Lernseiten
 * samt ihren Übungen) eine Schularbeit mit gemischten Aufgaben zusammen → Uhr, Abgabe → Punkte je Aufgabe und Note nach dem
 * Notenschlüssel (lib/notenschluessel.ts). Offene Antworten („In eigenen Worten“) bewertet die KI wie eine Schreibaufgabe
 * (Kriterien mit Punkten, Fehler, Gesamteindruck – gleiche Anzeige wie beim Schreibversuch). Falsches kommt ins Fehlerheft.
 *
 * Gespeichert wird als Übungsset (fokus „probeschularbeit“, die Bausteine) plus eine Zeile in probeschularbeit (Dauer,
 * Schlüssel, Punkte je Aufgabe, Ergebnis). Die Punkte vergibt der Server nach festen Regeln (PUNKTE), nicht die KI –
 * so stimmt die Summe immer. Ausgewertet werden die geschlossenen Aufgaben im Browser (wie im Prüfungsmodus eines Sets);
 * der Server zählt daraus die Punkte. Wer sich selbst betrügt, betrügt nur die eigene Übung.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { bloeckeSchema, kiBloeckeUebernehmen, kiSeiteLesen, lueckenTeilen, type Block, type BlockTyp } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { alsNutzer } from "@/lib/db/rls";
import { kiNutzung, probeschularbeit, pruefung, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import { lernAktivitaet } from "@/lib/dranbleiben";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { FORMELSAMMLUNG_REGEL, istMathe } from "@/lib/formelsammlung";
import { BAUSTEINE_TEXT, budgetStand, KI_SEITE_JSON_REGEL, kiJsonLesen, kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, FRAGEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { noteAusPunkten, schluesselOderStandard, schluesselPruefen } from "@/lib/notenschluessel";
import { darfKurs } from "@/lib/kurse";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { ergebnisseSpeichern, fehlerEintragen, themenPruefen, type Meldung } from "@/lib/uebungen";
import type { Korrektur } from "@/app/uebungen/lernhilfen";
import { kiKostenMelden } from "@/lib/nutzung-server";

export const PROBE_FOKUS = "probeschularbeit";
/** Dauer zur Auswahl (Minuten) und wie viele Aufgaben die KI dafür zusammenstellt */
export const DAUERN = [
  { minuten: 20, name: "Kurz", aufgaben: 4 },
  { minuten: 30, name: "Halbe Stunde", aufgaben: 5 },
  { minuten: 50, name: "Wie echt", aufgaben: 7 },
] as const;
export const PROBE_ARTEN: BlockTyp[] = ["quiz", "richtigfalsch", "lueckentext", "zuordnen", "reihenfolge", "rechnen", "fehlersuche", "vokabeln", "erklaeren"];
/** offene Antworten: bewertet die KI bei der Abgabe */
const OFFEN: BlockTyp[] = ["erklaeren"];
const MAX_MATERIAL = 60_000;
const MAX_OFFEN = 3;

/** Punkte je Teil einer Aufgabe (eine Quizfrage, eine Lücke, eine Rechnung …); Reihenfolge zählt als Ganzes */
export const PUNKTE: Partial<Record<BlockTyp, number>> = { quiz: 1, richtigfalsch: 1, lueckentext: 1, zuordnen: 1, vokabeln: 1, reihenfolge: 3, rechnen: 2, fehlersuche: 2, erklaeren: 4 };

export type ProbeAufgabe = { nr: number; blockId: string; typ: BlockTyp; titel: string; teile: number; proTeil: number; punkte: number };
export type AufgabenErgebnis = {
  nr: number;
  titel: string;
  typ: BlockTyp;
  punkte: number;
  max: number;
  /** falsche Teile (höchstens 3) – für „Hier hast du Punkte verloren“ */
  fehler: { frage: string; deine: string; loesung: string }[];
  /** offene Antworten: Bewertung wie beim Schreibversuch (null = nicht bewertet) */
  bewertungen?: { frage: string; antwort: string; korrektur: Korrektur | null; punkte: number; max: number; hinweis?: string }[];
};
export type ProbeErgebnis = { aufgaben: AufgabenErgebnis[]; prozent: number; hinweis: string };

/**
 * Abweichungen bei der Abgabe für die Probe-Matura (lib/probe-matura.ts, art „matura“). Ohne Angaben: genau wie die
 * Probeschularbeit (Note nach dem Prozent-Schlüssel, KI-Sperre kiSperrGrund).
 */
export type AbgabeOptionen = {
  /** Darf die KI offene Antworten bewerten? null = ja, sonst der Grund */
  sperre?: (ich: AktuellerNutzer) => Promise<string | null>;
  /** System-Prompt für die Bewertung offener Antworten und Zweck für die Kosten */
  bewertungSystem?: string;
  zweck?: string;
  /** Note selbst berechnen; extra kommt zusätzlich ins Ergebnis */
  benoten?: (aufgaben: AufgabenErgebnis[], probeAufgaben: ProbeAufgabe[]) => { note: number; extra: Record<string, unknown> };
};

/** Teile einer Aufgabe – genau so gezählt wie die Bausteine im Browser melden (components/bloecke) */
export function teileVon(b: Block): number {
  switch (b.typ) {
    case "quiz":
      return b.fragen.filter((f) => f.frage.trim() && f.antworten.length >= 2).length;
    case "richtigfalsch":
      return b.aussagen.filter((a) => a.aussage.trim()).length;
    case "lueckentext":
      return lueckenTeilen(b.text).filter((t) => t.art === "luecke").length;
    case "zuordnen":
      return b.paare.filter((p) => p.links.trim() && p.rechts.trim()).length;
    case "vokabeln":
      return b.paare.filter((p) => p.wort.trim() && p.bedeutung.trim()).length;
    case "reihenfolge":
      return b.schritte.length >= 2 ? 1 : 0;
    case "rechnen":
    case "fehlersuche":
      return b.aufgaben.length;
    case "erklaeren":
      return b.fragen.length;
    default:
      return 0;
  }
}

/** Aufgaben mit Punkten aus den Bausteinen (Überschriften „Aufgabe 1 · 4 Punkte“ werden davor gesetzt) */
export function aufgabenMitPunkten(bloecke: Block[], max: number): { aufgaben: ProbeAufgabe[]; bloecke: Block[] } {
  const aufgaben: ProbeAufgabe[] = [];
  const aus: Block[] = [];
  let offen = 0;
  for (const b of bloecke) {
    if (!PROBE_ARTEN.includes(b.typ) || aufgaben.length >= max) continue;
    let block = b;
    // offene Fragen begrenzen (jede kostet bei der Abgabe eine Bewertung durch die KI)
    if (block.typ === "erklaeren") {
      if (offen >= MAX_OFFEN) continue;
      block = { ...block, fragen: block.fragen.slice(0, MAX_OFFEN - offen) };
      offen += block.fragen.length;
    }
    const teile = teileVon(block);
    const proTeil = PUNKTE[block.typ] ?? 1;
    if (!teile) continue;
    const nr = aufgaben.length + 1;
    const titel = ("titel" in block && typeof block.titel === "string" && block.titel.trim()) || `Aufgabe ${nr}`;
    aufgaben.push({ nr, blockId: block.id, typ: block.typ, titel: titel.slice(0, 120), teile, proTeil, punkte: teile * proTeil });
    aus.push({ id: `pa-${nr}`, typ: "ueberschrift", text: `Aufgabe ${nr} · ${teile * proTeil} ${teile * proTeil === 1 ? "Punkt" : "Punkte"}` } as Block, block);
  }
  return { aufgaben, bloecke: aus };
}

/* ------------------------------ Lesen ------------------------------ */

export type ProbeZeile = typeof probeschularbeit.$inferSelect;

export async function probeLesen(userId: string, id: number) {
  const [p] = await db.select().from(probeschularbeit).where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, userId)));
  if (!p) return null;
  const [s] = await db.select().from(uebungsset).where(and(eq(uebungsset.id, p.setId), eq(uebungsset.userId, userId)));
  if (!s) return null;
  const g = bloeckeSchema.safeParse(s.bloecke);
  return { probe: p, set: { ...s, bloecke: g.success ? g.data : ([] as Block[]) }, aufgaben: (p.aufgaben as ProbeAufgabe[]) ?? [], ergebnis: (p.ergebnis as ProbeErgebnis | null) ?? null };
}

/** Probeschularbeit zu einem Übungsset (für Links auf /uebungen/[id]) */
export async function probeZuSet(userId: string, setId: number): Promise<number | null> {
  const [p] = await db.select({ id: probeschularbeit.id }).from(probeschularbeit).where(and(eq(probeschularbeit.setId, setId), eq(probeschularbeit.userId, userId)));
  return p?.id ?? null;
}

export async function probenLesen(userId: string) {
  return db
    .select({
      id: probeschularbeit.id,
      fach: probeschularbeit.fach,
      minuten: probeschularbeit.minuten,
      status: probeschularbeit.status,
      punkte: probeschularbeit.punkte,
      maxPunkte: probeschularbeit.maxPunkte,
      note: probeschularbeit.note,
      erstelltAm: probeschularbeit.erstelltAm,
      titel: uebungsset.titel,
      setStatus: uebungsset.status,
    })
    .from(probeschularbeit)
    .innerJoin(uebungsset, eq(uebungsset.id, probeschularbeit.setId))
    .where(and(eq(probeschularbeit.userId, userId), eq(probeschularbeit.art, "schularbeit")))
    .orderBy(desc(probeschularbeit.erstelltAm))
    .limit(30);
}

/** Die letzte abgegebene Probeschularbeit im selben Fach (für den Vergleich „+8 Punkte“) */
export async function vorigeProbe(userId: string, fach: string, vorId: number) {
  const [p] = await db
    .select({ id: probeschularbeit.id, punkte: probeschularbeit.punkte, maxPunkte: probeschularbeit.maxPunkte, note: probeschularbeit.note })
    .from(probeschularbeit)
    .where(and(eq(probeschularbeit.userId, userId), eq(probeschularbeit.fach, fach), eq(probeschularbeit.art, "schularbeit"), eq(probeschularbeit.status, "abgegeben"), ne(probeschularbeit.id, vorId)))
    .orderBy(desc(probeschularbeit.abgegebenAm))
    .limit(1);
  return p ?? null;
}

/* ------------------------------ Anlegen und bauen ------------------------------ */

export type ProbeDaten = { fach: string; themen: string[]; minuten: number; schluessel: number[]; pruefung: { ref: string; dbId: number | null; titel: string } | null };

export async function probeAnlegen(ich: AktuellerNutzer, d: ProbeDaten): Promise<number> {
  const themen = await themenPruefen(ich, d.fach, d.themen);
  if (!themen?.length) throw new NutzerFehler("Bitte mindestens ein Thema wählen, das du sehen kannst.");
  const dauer = DAUERN.find((x) => x.minuten === d.minuten) ?? DAUERN[1];
  const titel = `Probeschularbeit: ${d.pruefung ? d.pruefung.titel : themen.map((t) => t.titel).join(", ")}`.slice(0, 120);
  const [set] = await db
    .insert(uebungsset)
    .values({ userId: ich.id, titel, fach: d.fach, themen: d.themen, arten: PROBE_ARTEN, schwierigkeit: "schwer", anzahl: dauer.aufgaben, pruefungId: d.pruefung?.dbId ?? null, fokus: PROBE_FOKUS, status: "wartet" })
    .returning({ id: uebungsset.id });
  const [p] = await db
    .insert(probeschularbeit)
    .values({ userId: ich.id, setId: set.id, fach: d.fach, minuten: dauer.minuten, pruefungRef: d.pruefung?.ref ?? null, schluessel: schluesselOderStandard(d.schluessel) })
    .returning({ id: probeschularbeit.id });
  return p.id;
}

const SYSTEM = `Du stellst eine Probeschularbeit für „Prepped“ zusammen, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS). Eine Schülerin oder ein Schüler will vor der echten Schularbeit unter echten Bedingungen üben: mit Uhr, ohne Hilfen, mit Punkten und Note.
Gib die Schularbeit als JSON zurück (titel, beschreibung, bloecke, hinweis – Format unten).

Bausteine (jeder Übungs-Baustein ist GENAU EINE Aufgabe der Schularbeit; keine Überschriften, keine Texte, keine Kästen, keine Lernkarten):
${BAUSTEINE_TEXT}

Regeln:
- Stelle die Aufgaben aus dem Lernmaterial zusammen. Die Lernseiten enthalten oft schon Übungen: nimm sie als Vorlage, wandle sie ab (andere Zahlen, andere Beispiele) und mische sie. Erfinde keine Inhalte, die dort nicht vorkommen.
- Aufbau wie eine echte Schularbeit, von leicht nach schwer: zuerst kurze geschlossene Aufgaben (quiz, richtigfalsch, lueckentext, zuordnen, vokabeln), dann Rechnen/Fehler finden/Reihenfolge, zum Schluss höchstens EINE offene Aufgabe „erklaeren“ mit 1–2 Fragen (mit vollständiger Musterlösung in „muster“).
- Erlaubte Bausteine: quiz, richtigfalsch, lueckentext, zuordnen, reihenfolge, rechnen, fehlersuche, vokabeln, erklaeren. KEINE aufgaben-, schreiben- oder lernkarten-Bausteine.
- Jede Aufgabe bekommt einen kurzen „titel“, der sagt, worum es geht (z. B. „Steigung ablesen“). Pro Aufgabe 2–6 Teile (Fragen, Aussagen, Lücken, Paare, Rechnungen).
- Fachlich korrekt: Prüfe jede Lösung, jede richtige Antwort und jede Rechnung, bevor du sie hinschreibst.
- Auf Deutsch (österreichische Schulbegriffe), Formeln in LaTeX ($…$). Die Punkte vergibt Prepped selbst – schreib keine Punkte dazu.
- „titel“: kurzer Name; „beschreibung“: ein Satz; „hinweis“: leer, außer etwas war unklar.

${FRAGEN_REGEL}

${DATEN_REGEL}

${KI_SEITE_JSON_REGEL}`;

/** KI stellt die Schularbeit zusammen. Läuft im Hintergrund (after) im Namen der Person. */
export async function probeBauen(ich: AktuellerNutzer, probeId: number) {
  return alsNutzer({ id: ich.id, rolle: ich.rolle }, async () => {
    const p = await probeLesen(ich.id, probeId);
    if (!p) return;
    const setId = p.set.id;
    await db.update(uebungsset).set({ status: "laeuft", fehler: null, aktualisiertAm: new Date() }).where(eq(uebungsset.id, setId));
    try {
      const themen = await themenPruefen(ich, p.set.fach, p.set.themen as string[]);
      if (!themen?.length) throw new NutzerFehler("Diese Themen gibt es für dich nicht mehr.");
      let material = "";
      for (const t of themen) {
        const teil = `<lernmaterial thema="${datenAttribut(t.titel)}">\n${await themaMaterialLesen(t)}\n</lernmaterial>\n\n`;
        material += teil.slice(0, Math.max(0, MAX_MATERIAL - material.length));
        if (material.length >= MAX_MATERIAL) break;
      }
      if (material.replace(/<[^>]+>/g, "").trim().length < 50) throw new NutzerFehler("Zu diesen Themen gibt es noch zu wenig Lernstoff.");
      const dauer = DAUERN.find((x) => x.minuten === p.probe.minuten) ?? DAUERN[1];
      const auftrag = [
        istMathe(p.set.fach) ? FORMELSAMMLUNG_REGEL : "",
        `Probeschularbeit: ${dauer.minuten} Minuten, genau ${dauer.aufgaben} Aufgaben. Niveau wie bei der echten Schularbeit.`,
        p.set.pruefungId || p.probe.pruefungRef ? `Sie bereitet auf die Prüfung „${datenAttribut(p.set.titel.replace(/^Probeschularbeit: /, ""))}“ vor – so, wie es dort drankommen kann.` : "",
      ]
        .filter(Boolean)
        .join("\n");
      const e = await tutorEinstellungenLesen();
      const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
      const antwort = await client.messages
        .stream({
          model: e.modellSeiten,
          max_tokens: 16_000,
          system: SYSTEM,
          messages: [
            {
              role: "user",
              content: [
                { type: "text" as const, text: material, ...(material.length > 6000 ? { cache_control: { type: "ephemeral" as const } } : {}) },
                { type: "text", text: auftrag },
              ],
            },
          ],
          output_config: { effort: "low" },
        })
        .finalMessage();
      await db.insert(kiNutzung).values({
        userId: ich.id,
        zweck: "probeschularbeit",
        modell: antwort.model,
        eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
        ausgabeTokens: antwort.usage.output_tokens,
        kostenMikro: kostenMikro(antwort.model, antwort.usage),
      });
      void kiKostenMelden(ich, "probeschularbeit", kostenMikro(antwort.model, antwort.usage));
      if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat die Probeschularbeit abgelehnt. Bitte andere Themen wählen.");
      const g = kiSeiteLesen(kiJsonLesen(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
      if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
      const neu = kiBloeckeUebernehmen(
        g.data.bloecke.filter((b) => (PROBE_ARTEN as string[]).includes(b.typ)),
        [],
      );
      const { aufgaben, bloecke } = aufgabenMitPunkten(neu, dauer.aufgaben + 2);
      if (aufgaben.length < 2) throw new NutzerFehler("Die KI hat zu wenige brauchbare Aufgaben geliefert. Bitte nochmal versuchen.");
      const geprueft = bloeckeSchema.safeParse(bloecke);
      if (!geprueft.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
      await db.update(uebungsset).set({ bloecke: geprueft.data, status: "fertig", anzahl: aufgaben.length, aktualisiertAm: new Date() }).where(eq(uebungsset.id, setId));
      await db
        .update(probeschularbeit)
        .set({ aufgaben, maxPunkte: aufgaben.reduce((s, a) => s + a.punkte, 0) })
        .where(eq(probeschularbeit.id, probeId));
    } catch (err) {
      const text = err instanceof Anthropic.APIError ? fehlerText(err, "probeschularbeit", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "probeschularbeit");
      await db.update(uebungsset).set({ status: "fehler", fehler: text, aktualisiertAm: new Date() }).where(eq(uebungsset.id, setId));
    }
  });
}

/** Die Uhr startet beim ersten „Los“ (und läuft beim Neuladen weiter) */
export async function probeStarten(userId: string, id: number): Promise<Date | null> {
  await db
    .update(probeschularbeit)
    .set({ gestartetAm: new Date() })
    .where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, userId), isNull(probeschularbeit.gestartetAm), eq(probeschularbeit.status, "offen")));
  const [p] = await db.select({ g: probeschularbeit.gestartetAm }).from(probeschularbeit).where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, userId)));
  return p?.g ?? null;
}

/* ------------------------------ Abgabe und Auswertung ------------------------------ */

const KRITERIEN = ["Inhalt", "Vollständigkeit", "Fachsprache"];
/** Arten wie bei der Schreibaufgabe (app/uebungen/lernhilfen.ts), damit dieselbe Anzeige passt */
const FEHLER_ARTEN = ["inhalt", "rechtschreibung", "grammatik", "wortschatz", "satzbau", "zeichensetzung"] as const;

const bewertungSchema = z.object({
  antworten: z.array(
    z.object({
      nr: z.number().int(),
      kriterien: z.array(z.object({ name: z.string(), punkte: z.number().int(), kommentar: z.string() })),
      fehler: z.array(z.object({ original: z.string(), korrektur: z.string(), erklaerung: z.string(), art: z.enum(FEHLER_ARTEN) })),
      gesamteindruck: z.string(),
      verbessert: z.string(),
    }),
  ),
});

export const BEWERTUNG_SYSTEM = `Du bist eine erfahrene, freundliche Lehrkraft (Österreich, AHS/BHS) und korrigierst die offenen Antworten einer Probeschularbeit. Zu jeder Antwort bekommst du die Frage und die Musterlösung.
Für JEDE Antwort (gleiche nr):
- kriterien: genau diese drei, in dieser Reihenfolge – ${KRITERIEN.join(", ")} – je punkte 0–3 (0 = nicht erfüllt, 1 = ansatzweise, 2 = überwiegend, 3 = vollständig) und ein kurzer kommentar (1 Satz, Deutsch). Inhalt: stimmt es fachlich? Vollständigkeit: ist alles Wichtige der Musterlösung drin? Fachsprache: passende Fachbegriffe, verständlich formuliert. Eigene Worte und andere Reihenfolge sind kein Abzug. Eine leere oder unpassende Antwort bekommt überall 0.
- fehler: die wichtigsten falschen Stellen (höchstens 5), original = wörtlich aus der Antwort, korrektur = richtig, erklaerung = ein Satz, art = Art des Fehlers.
- gesamteindruck: 1–2 Sätze direkt an die Person („Du …“): was gelungen ist, was fehlt.
- verbessert: die Antwort in verbesserter Fassung (kurz, eigene Formulierungen möglichst erhalten).

${FRAGEN_REGEL}

${DATEN_REGEL}`;

const meldungSchema = z
  .array(
    z.object({
      blockId: z.string().min(1).max(60),
      nr: z.number().int().min(0).max(1000),
      typ: z.string().max(30),
      frage: z.string().max(4000),
      deine: z.string().max(2000),
      loesung: z.string().max(4000),
      richtig: z.boolean(),
    }),
  )
  .max(400);

/**
 * Abgabe: Punkte je Aufgabe, offene Antworten durch die KI, Note nach dem Schlüssel; Falsches ins Fehlerheft;
 * zählt fürs Tagesziel. Gibt die Note zurück (oder einen Fehlertext).
 */
export async function probeAbgeben(ich: AktuellerNutzer, id: number, roh: unknown, dauerSek: number, opt: AbgabeOptionen = {}): Promise<{ ok: boolean; text: string; note?: number }> {
  const g = meldungSchema.safeParse(roh);
  if (!g.success) return { ok: false, text: "Die Abgabe war unvollständig. Bitte nochmal abgeben." };
  const p = await probeLesen(ich.id, id);
  if (!p || p.set.status !== "fertig") return { ok: false, text: "Diese Probeschularbeit gibt es nicht." };
  if (p.probe.status === "abgegeben") return { ok: true, text: "Schon abgegeben.", note: p.probe.note ?? undefined };
  // je Baustein und Teil die letzte Meldung (Nummern außerhalb der Aufgabe zählen nicht)
  const nachBlock = new Map<string, Map<number, (typeof g.data)[number]>>();
  for (const m of g.data) {
    const a = p.aufgaben.find((x) => x.blockId === m.blockId);
    if (!a || m.nr >= a.teile) continue;
    if (!nachBlock.has(m.blockId)) nachBlock.set(m.blockId, new Map());
    nachBlock.get(m.blockId)!.set(m.nr, m);
  }
  const bloecke = new Map(p.set.bloecke.map((b) => [b.id, b]));

  // offene Antworten sammeln und (falls möglich) in EINER Anfrage bewerten lassen
  const offene: { aufgabe: ProbeAufgabe; nr: number; frage: string; muster: string; antwort: string; schluessel: number }[] = [];
  for (const a of p.aufgaben) {
    const b = bloecke.get(a.blockId);
    if (!b || !OFFEN.includes(a.typ) || b.typ !== "erklaeren") continue;
    b.fragen.slice(0, a.teile).forEach((f, i) => offene.push({ aufgabe: a, nr: i, frage: f.frage, muster: f.muster, antwort: (nachBlock.get(a.blockId)?.get(i)?.deine ?? "").trim(), schluessel: offene.length + 1 }));
  }
  const korrekturen = new Map<number, Korrektur>();
  let hinweis = "";
  const zuBewerten = offene.filter((o) => o.antwort.length >= 3);
  if (zuBewerten.length) {
    const grund = await (opt.sperre ?? bewertungSperre)(ich);
    if (grund) hinweis = `Offene Antworten nicht bewertet: ${grund}`;
    else {
      try {
        for (const [k, v] of await offeneBewerten(ich, zuBewerten, opt.bewertungSystem, opt.zweck)) korrekturen.set(k, v);
      } catch (err) {
        console.error("[probeschularbeit-bewerten]", err);
        hinweis = "Die KI war gerade nicht erreichbar – offene Antworten zählen diesmal mit 0 Punkten.";
      }
    }
  }

  // Punkte je Aufgabe
  const aufgaben: AufgabenErgebnis[] = [];
  const fehlerMeldungen: Meldung[] = [];
  let teileGesamt = 0;
  for (const a of p.aufgaben) {
    const meldungen = nachBlock.get(a.blockId) ?? new Map();
    teileGesamt += a.teile;
    if (OFFEN.includes(a.typ)) {
      const eigene = offene.filter((o) => o.aufgabe.blockId === a.blockId);
      const bewertungen = eigene.map((o) => {
        const k = korrekturen.get(o.schluessel) ?? null;
        const punkte = k ? Math.round((a.proTeil * k.punkte) / Math.max(1, k.maxPunkte)) : 0;
        return { frage: o.frage, antwort: o.antwort, korrektur: k, punkte, max: a.proTeil, ...(o.antwort.length < 3 ? { hinweis: "Keine Antwort." } : !k ? { hinweis: "Nicht bewertet." } : {}) };
      });
      const punkte = bewertungen.reduce((s, x) => s + x.punkte, 0);
      aufgaben.push({
        nr: a.nr,
        titel: a.titel,
        typ: a.typ,
        punkte,
        max: a.punkte,
        fehler: eigene.filter((o, i) => bewertungen[i].punkte < a.proTeil).slice(0, 3).map((o) => ({ frage: o.frage, deine: o.antwort || "–", loesung: o.muster })),
        bewertungen,
      });
      continue;
    }
    let richtig = 0;
    const falsch: AufgabenErgebnis["fehler"] = [];
    for (let i = 0; i < a.teile; i++) {
      const m = meldungen.get(i);
      if (m?.richtig) richtig++;
      else {
        if (falsch.length < 3) falsch.push({ frage: m?.frage ?? "", deine: m?.deine || "–", loesung: m?.loesung ?? "" });
      }
      if (m) fehlerMeldungen.push({ blockId: m.blockId, nr: m.nr, frage: m.frage, deine: m.deine, loesung: m.loesung, richtig: m.richtig });
    }
    aufgaben.push({ nr: a.nr, titel: a.titel, typ: a.typ, punkte: Math.min(a.punkte, richtig * a.proTeil), max: a.punkte, fehler: falsch.filter((f) => f.frage) });
  }
  const punkte = aufgaben.reduce((s, x) => s + x.punkte, 0);
  const max = p.probe.maxPunkte || aufgaben.reduce((s, x) => s + x.max, 0);
  const schluessel = schluesselOderStandard(p.probe.schluessel);
  const eigen = opt.benoten?.(aufgaben, p.aufgaben);
  const note = eigen ? eigen.note : (noteAusPunkten(punkte, max, schluessel) ?? 5);
  const dauer = Math.max(0, Math.min(Math.round(dauerSek), p.probe.minuten * 60 + 120));
  const ergebnis: ProbeErgebnis = { aufgaben, prozent: max ? Math.round((punkte / max) * 100) : 0, hinweis, ...(eigen?.extra ?? {}) };

  await db
    .update(probeschularbeit)
    .set({ status: "abgegeben", abgegebenAm: new Date(), punkte, note, dauerSek: dauer, ergebnis })
    .where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, ich.id)));
  await db.insert(uebungsVersuch).values({ setId: p.set.id, userId: ich.id, modus: PROBE_FOKUS, richtig: punkte, gesamt: max, note, dauerSek: dauer });

  // Fehlerheft (wie bei jeder Übung nur für Schüler:innen und mit Schalter „fehlerheft“)
  if (ich.rolle === "mitglied" && (await schalterAn("fehlerheft", ich))) {
    const quelle = `set:${p.set.id}`;
    try {
      await ergebnisseSpeichern(ich, quelle, fehlerMeldungen);
      for (const o of offene) {
        const a = aufgaben.find((x) => x.nr === o.aufgabe.nr);
        const bew = a?.bewertungen?.[o.nr];
        if (!bew || bew.punkte * 3 >= o.aufgabe.proTeil * 2) continue;
        await fehlerEintragen(ich, {
          schluessel: `${quelle}:${o.aufgabe.blockId}:${o.nr}`,
          quelle,
          themaId: (p.set.themen as string[])[0] ?? null,
          fach: p.set.fach,
          titel: p.set.titel,
          frage: o.frage,
          deine: o.antwort || "–",
          loesung: o.muster,
          block: { id: `${o.aufgabe.blockId}-${o.nr}`, typ: "erklaeren", titel: "", fragen: [{ frage: o.frage, muster: o.muster }] } as Block,
          fehlerart: null,
        });
      }
    } catch (e) {
      console.error("[probeschularbeit-fehlerheft]", e);
    }
  }
  await lernAktivitaet(ich, { aufgaben: teileGesamt, sekunden: dauer });
  return { ok: true, text: "Abgegeben.", note };
}

/** Darf die KI jetzt offene Antworten bewerten? (Budget, Eltern, Einwilligung) – sonst der Grund */
async function bewertungSperre(ich: AktuellerNutzer): Promise<string | null> {
  const eltern = await kiSperrGrund(ich);
  if (eltern) return eltern;
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return "Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.";
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return budget.grund;
  return null;
}

async function offeneBewerten(ich: AktuellerNutzer, liste: { schluessel: number; frage: string; muster: string; antwort: string }[], system = BEWERTUNG_SYSTEM, zweck = "probeschularbeit_bewerten"): Promise<Map<number, Korrektur>> {
  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 120_000 });
  const inhalt = liste
    .map((o) => `<antwort nr="${o.schluessel}">\n<frage>\n${datenText(o.frage)}\n</frage>\n<musterloesung>\n${datenText(o.muster)}\n</musterloesung>\n<text>\n${datenText(o.antwort.slice(0, 3000))}\n</text>\n</antwort>`)
    .join("\n\n");
  const r = await client.messages
    .stream({
      model: e.modell,
      max_tokens: 8000,
      system,
      messages: [{ role: "user", content: `Kriterien: ${KRITERIEN.join(" | ")}\n\n${inhalt}` }],
      output_config: { effort: "low", format: zodOutputFormat(bewertungSchema) },
    })
    .finalMessage();
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck,
    modell: r.model,
    eingabeTokens: r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0) + (r.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: r.usage.output_tokens,
    kostenMikro: kostenMikro(r.model, r.usage),
  });
  void kiKostenMelden(ich, zweck, kostenMikro(r.model, r.usage));
  if (r.stop_reason === "refusal") throw new Error("abgelehnt");
  const g = bewertungSchema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
  if (!g.success) throw new Error("Antwort der KI unvollständig");
  const aus = new Map<number, Korrektur>();
  for (const o of liste) {
    const a = g.data.antworten.find((x) => x.nr === o.schluessel);
    if (!a) continue;
    const kriterien = KRITERIEN.map((name, i) => {
      const x = a.kriterien.find((y) => y.name.trim().toLowerCase() === name.toLowerCase()) ?? a.kriterien[i];
      return { name, punkte: Math.min(3, Math.max(0, Math.round(x?.punkte ?? 0))), kommentar: (x?.kommentar ?? "").slice(0, 400) };
    });
    aus.set(o.schluessel, {
      kriterien,
      fehler: a.fehler.slice(0, 5).map((f) => ({ original: f.original.slice(0, 200), korrektur: f.korrektur.slice(0, 200), erklaerung: f.erklaerung.slice(0, 400), art: f.art })),
      gesamteindruck: a.gesamteindruck.slice(0, 1000),
      verbessert: a.verbessert.slice(0, 4000),
      punkte: kriterien.reduce((s, x) => s + x.punkte, 0),
      maxPunkte: kriterien.length * 3,
      woerter: o.antwort.split(/\s+/).filter(Boolean).length,
    });
  }
  return aus;
}

/* ------------------------------ Notenschlüssel der Lehrkraft (bei der Prüfung) ------------------------------ */

/** Schlüssel der Lehrkraft zu Prüfungen aus der Datenbank (dbId → Schlüssel), nur wo einer eingetragen ist */
export async function pruefungsSchluessel(dbIds: number[]): Promise<Map<number, number[]>> {
  const aus = new Map<number, number[]>();
  if (!dbIds.length) return aus;
  const zeilen = await db.select({ id: pruefung.id, s: pruefung.notenschluessel }).from(pruefung).where(inArray(pruefung.id, dbIds));
  for (const z of zeilen) {
    const s = schluesselPruefen(z.s);
    if (s) aus.set(z.id, s);
  }
  return aus;
}

/** Darf die Person den Schlüssel dieser Prüfung setzen? Lehrkraft des Kurses oder Admin (Prüfungen ohne Kurs: nur Admin). */
export async function darfPruefungsSchluessel(ich: AktuellerNutzer, dbId: number): Promise<boolean> {
  if (ich.rolle === "admin") return true;
  if (ich.rolle !== "lehrkraft") return false;
  const [p] = await db.select({ kursId: pruefung.kursId }).from(pruefung).where(eq(pruefung.id, dbId));
  return Boolean(p?.kursId && (await darfKurs(ich, p.kursId)));
}

export async function pruefungsSchluesselSetzen(dbId: number, schluessel: number[] | null) {
  await db.update(pruefung).set({ notenschluessel: schluessel }).where(eq(pruefung.id, dbId));
}
