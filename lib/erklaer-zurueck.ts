import "server-only";
/**
 * „Erklär's mir zurück“ (Schalter „erklaer_zurueck“, Seite /uebungen/erklaeren): Feynman-Methode. Man erklärt ein Thema in
 * eigenen Worten (mindestens MIN_WOERTER Wörter), die KI vergleicht mit dem Lernstoff des Themas (alle Bereiche, wie der
 * Tutor: themaMaterialLesen) und liefert strukturiert: Abdeckung 0–100, was sitzt, Lücken (mit Tipp), Fehler (mit der
 * richtigen Fassung) und eine Nachfrage. Die Antwort auf die Nachfrage ist die zweite Runde: sie wird mitbewertet, die
 * Abdeckung neu berechnet (dieselbe Zeile, runde = 2).
 *
 * Gespeichert in erklaer_versuch (RLS: nur die Person selbst). Der eigene Text (und die Rückmeldung, die ihn zitieren kann)
 * wird nach TEXT_MONATE Monaten geleert (lib/aufraeumen.ts) – Abdeckung und Datum bleiben für Verlauf und Wissenslandkarte
 * (besteAbdeckung). KI-Regeln wie app/uebungen/warum-falsch.ts, aber mit kiSperreStreng (lib/eltern.ts).
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { erklaerVersuch } from "@/lib/db/schema";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import type { Thema } from "@/lib/inhalte";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import type { Sprache } from "@/lib/sprache";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { MAX_ZEICHEN, type ErklaerErgebnis, type VersuchAnsicht } from "@/lib/erklaer-zurueck-teile";

/** So viel Lernstoff liest die KI höchstens mit (Zeichen) */
const MAX_MATERIAL = 60_000;
/** Höchstens so viele Versuche im Verlauf */
const VERLAUF_MAX = 30;

/* ------------------------------ Lesen ------------------------------ */

function ergebnisLesen(roh: unknown): ErklaerErgebnis | null {
  const e = roh as Partial<ErklaerErgebnis> | null;
  if (!e || !Array.isArray(e.sitzt)) return null;
  return {
    sitzt: e.sitzt.filter((x): x is string => typeof x === "string"),
    luecken: (Array.isArray(e.luecken) ? e.luecken : []).filter((x) => x && typeof x.punkt === "string").map((x) => ({ punkt: x.punkt, tipp: String(x.tipp ?? "") })),
    fehler: (Array.isArray(e.fehler) ? e.fehler : []).filter((x) => x && typeof x.aussage === "string").map((x) => ({ aussage: x.aussage, richtig: String(x.richtig ?? "") })),
    frage: typeof e.frage === "string" ? e.frage : "",
    runde: e.runde === 2 ? 2 : 1,
    vorher: typeof e.vorher === "number" ? e.vorher : null,
  };
}

function ansicht(z: typeof erklaerVersuch.$inferSelect): VersuchAnsicht {
  return { id: z.id, themaId: z.themaId, abdeckung: z.abdeckung, erstelltAm: z.erstelltAm.toISOString(), ergebnis: ergebnisLesen(z.ergebnis) };
}

/** Frühere Versuche zu einem Thema (neueste zuerst) */
export async function versucheLesen(userId: string, themaId: string): Promise<VersuchAnsicht[]> {
  const zeilen = await db
    .select()
    .from(erklaerVersuch)
    .where(and(eq(erklaerVersuch.userId, userId), eq(erklaerVersuch.themaId, themaId)))
    .orderBy(desc(erklaerVersuch.erstelltAm))
    .limit(VERLAUF_MAX);
  return zeilen.map(ansicht);
}

/**
 * Beste Abdeckung (0–100) je Thema für eine Person – für die Wissenslandkarte. Themen ohne Versuch fehlen in der Map.
 * Läuft mit der normalen db (RLS): im Namen der Person aufrufen.
 */
export async function besteAbdeckung(userId: string, themaIds: string[]): Promise<Map<string, number>> {
  const ids = [...new Set(themaIds)].filter(Boolean);
  if (!ids.length) return new Map();
  const zeilen = await db
    .select({ themaId: erklaerVersuch.themaId, beste: sql<number>`max(${erklaerVersuch.abdeckung})::int` })
    .from(erklaerVersuch)
    .where(and(eq(erklaerVersuch.userId, userId), inArray(erklaerVersuch.themaId, ids)))
    .groupBy(erklaerVersuch.themaId);
  return new Map(zeilen.map((z) => [z.themaId, z.beste]));
}

/** Eigenen Versuch löschen (RLS lässt ohnehin nur eigene zu) */
export async function versuchLoeschen(userId: string, id: number): Promise<boolean> {
  const weg = await db.delete(erklaerVersuch).where(and(eq(erklaerVersuch.id, id), eq(erklaerVersuch.userId, userId))).returning({ id: erklaerVersuch.id });
  return weg.length > 0;
}

/* ------------------------------ Darf die KI? ------------------------------ */

export type Hindernis = { art: "ki_aus" | "einwilligung" | "sperre" | "key" | "demo" | "ansicht"; text?: string };

/** Was fehlt, damit die KI bewerten kann? null = alles da (ohne Bremse und Tageslimit, die zählen erst beim Abschicken) */
export async function kiHindernis(ich: AktuellerNutzer): Promise<Hindernis | null> {
  if (ich.ansichtVon) return { art: "ansicht" };
  if (ich.demo) return { art: "demo" };
  if (!(await schalterAn("ki_tutor", ich))) return { art: "ki_aus" };
  // Kinderschutz: ohne mind14 = true (auch „nicht angegeben“) erst mit Eltern-OK (lib/eltern.ts)
  const sperre = await kiSperreStreng(ich);
  if (sperre) return { art: "sperre", text: sperre.text };
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return { art: "einwilligung" };
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { art: "key" };
  return null;
}

/* ------------------------------ KI ------------------------------ */

const schema = z.object({
  abdeckung: z.number(),
  sitzt: z.array(z.string()),
  luecken: z.array(z.object({ punkt: z.string(), tipp: z.string() })),
  fehler: z.array(z.object({ aussage: z.string(), richtig: z.string() })),
  frage: z.string(),
});

const SYSTEM = `Du vergleichst eine Erklärung in eigenen Worten mit dem Lernstoff (Feynman-Methode). Eine Schülerin oder ein Schüler (Österreich, AHS/BHS) hat dir ein Thema so erklärt, als hätte eine Freundin die Stunde verpasst. Du findest heraus, was schon sitzt und wo noch Lücken sind.
Gib das Ergebnis als JSON zurück:
- abdeckung: ganze Zahl 0–100 – wie viel vom WICHTIGEN im Lernstoff die Erklärung richtig abdeckt. Nicht jedes Detail zählt: Kernbegriffe, Zusammenhänge und das „Warum“ zählen am meisten. Falsche Aussagen ziehen ab. Eine Erklärung, die am Thema vorbeigeht, bekommt höchstens 10.
- sitzt: 1–5 kurze Punkte, was richtig und verständlich erklärt ist (konkret, nicht „gut gemacht“).
- luecken: 0–5 wichtige Punkte aus dem Lernstoff, die fehlen oder zu ungenau sind. punkt = was fehlt (kurz), tipp = ein Satz, wie man es sich merkt oder wo man nachschaut. Verrate nicht gleich die ganze Erklärung.
- fehler: 0–4 Aussagen, die fachlich nicht stimmen. aussage = die Stelle aus der Erklärung (kurz, wörtlich oder sinngemäß), richtig = die richtige Fassung in einem Satz. Keine Rechtschreibfehler, nur Inhalt. Nichts Falsches gefunden → leere Liste.
- frage: GENAU EINE Nachfrage wie von einer neugierigen Mitschülerin, die auf die wichtigste Lücke zielt („Aber warum …?“, „Was passiert, wenn …?“). Kurz, ohne die Antwort zu verraten.

Regeln:
- Bewerte NUR gegen den Lernstoff in <lernmaterial>. Was dort nicht vorkommt, ist keine Lücke. Stimmt etwas, das über den Lernstoff hinausgeht, ist es kein Fehler.
- Eigene Worte, Alltagsbeispiele und eine andere Reihenfolge sind gut, kein Abzug. Fachbegriffe müssen nicht wörtlich sein, solange der Sinn stimmt.
- Freundlich, ermutigend und konkret, direkt an die Person („Du …“), kurze Sätze, einfache Sprache. Formeln mit $…$.
- Kommt eine zweite Runde (<nachfrage> und <antwort_auf_nachfrage>), bewertest du Erklärung UND Antwort zusammen: was die Antwort richtig ergänzt, zählt jetzt als abgedeckt (neue abdeckung). „frage“ ist dann eine kurze Abschluss-Anregung, was man als Nächstes wiederholen könnte.

${DATEN_REGEL}`;

export type BewertenErgebnis = { ok: true; versuch: VersuchAnsicht } | { ok: false; art: "bremse" | "limit" | "ki" | "stoff"; text?: string };

const ganz = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));
const kurz = (s: string, n: number) => s.trim().slice(0, n);

/**
 * KI bewerten lassen. Runde 1: neue Zeile. Runde 2 (vorher gesetzt): dieselbe Zeile wird ergänzt (Text um die Antwort,
 * neues Ergebnis und neue Abdeckung). Vorher prüft der Aufrufer Schalter, Zugriff aufs Thema und kiHindernis.
 */
export async function erklaerungBewerten(
  ich: AktuellerNutzer,
  thema: Thema,
  text: string,
  sprache: Sprache,
  vorher: { id: number; frage: string; antwort: string; abdeckung: number } | null,
): Promise<BewertenErgebnis> {
  const warten = bremse("erklaerZurueck", ich.id);
  if (warten) return { ok: false, art: "bremse", text: warteText(warten) };
  let material = (await themaMaterialLesen(thema)).slice(0, MAX_MATERIAL);
  if (material.replace(/<[^>]+>/g, "").trim().length < 50) return { ok: false, art: "stoff" };
  material = `<lernmaterial thema="${datenAttribut(thema.titel)}">\n${material}\n</lernmaterial>`;
  const buchung = await frageBuchen(ich.id, thema.id);
  if (!buchung.erlaubt) return { ok: false, art: "limit", text: buchung.grund ?? String(buchung.limit) };
  try {
    const e = await tutorEinstellungenLesen();
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 90_000 });
    const teile = [`<erklaerung>\n${datenText(text)}\n</erklaerung>`];
    if (vorher) teile.push(`<nachfrage>\n${datenText(vorher.frage)}\n</nachfrage>`, `<antwort_auf_nachfrage>\n${datenText(vorher.antwort)}\n</antwort_auf_nachfrage>`, `Zweite Runde: Die Abdeckung nach der ersten Runde war ${vorher.abdeckung}.`);
    if (sprache === "en") teile.push("Write all feedback texts in English.");
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 2500,
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: [
              { type: "text" as const, text: material, ...(material.length > 6000 ? { cache_control: { type: "ephemeral" as const } } : {}) },
              { type: "text" as const, text: teile.join("\n\n") },
            ],
          },
        ],
        output_config: { effort: "low", format: zodOutputFormat(schema) },
      })
      .finalMessage();
    await frageTokens(buchung.id, r.usage);
    const g = schema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success) throw new Error("Antwort der KI unvollständig");
    const d = g.data;
    const ergebnis: ErklaerErgebnis = {
      sitzt: d.sitzt.map((s) => kurz(s, 300)).filter(Boolean).slice(0, 6),
      luecken: d.luecken.map((l) => ({ punkt: kurz(l.punkt, 200), tipp: kurz(l.tipp, 400) })).filter((l) => l.punkt).slice(0, 6),
      fehler: d.fehler.map((f) => ({ aussage: kurz(f.aussage, 300), richtig: kurz(f.richtig, 400) })).filter((f) => f.aussage).slice(0, 5),
      frage: kurz(d.frage, 400),
      runde: vorher ? 2 : 1,
      vorher: vorher ? vorher.abdeckung : null,
    };
    const abdeckung = ganz(d.abdeckung);
    if (vorher) {
      const [z] = await db
        .update(erklaerVersuch)
        .set({ text: `${text}\n\n— ${vorher.frage}\n${vorher.antwort}`.slice(0, MAX_ZEICHEN * 2), abdeckung, ergebnis })
        .where(and(eq(erklaerVersuch.id, vorher.id), eq(erklaerVersuch.userId, ich.id)))
        .returning();
      if (!z) throw new Error("Versuch nicht gefunden");
      return { ok: true, versuch: ansicht(z) };
    }
    const [z] = await db.insert(erklaerVersuch).values({ userId: ich.id, themaId: thema.id, fach: thema.fach, text, abdeckung, ergebnis }).returning();
    return { ok: true, versuch: ansicht(z) };
  } catch (err) {
    await frageStornieren(buchung.id);
    console.error("[erklaer-zurueck]", err);
    return { ok: false, art: "ki" };
  }
}

/** Den eigenen Versuch für Runde 2 lesen (Text und Nachfrage der ersten Runde) */
export async function versuchFuerRunde2(userId: string, id: number) {
  const [z] = await db.select().from(erklaerVersuch).where(and(eq(erklaerVersuch.id, id), eq(erklaerVersuch.userId, userId)));
  if (!z) return null;
  const e = ergebnisLesen(z.ergebnis);
  if (!e || e.runde !== 1 || !e.frage || !z.text) return null;
  return { id: z.id, themaId: z.themaId, text: z.text, frage: e.frage, abdeckung: z.abdeckung };
}
