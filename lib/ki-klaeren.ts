import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, material } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";

/**
 * Kurz mit der KI klären, bevor sie baut (neue Seite mit KI, „Eigener Wunsch …“ im Baukasten): Die KI sagt, was sie
 * sieht und bauen würde, stellt Rückfragen und fasst den Auftrag präzise zusammen. Läuft synchron (Server-Aktion) und
 * soll schnell sein: kein PDF, keine Bilder, Material nur als gekürzter Text, Aufwand niedrig, kleine Antwort.
 * Den Verlauf hält die Oberfläche; der Server prüft ihn bei jedem Aufruf (Länge, Runden).
 */

/** Höchstens so viele Antworten der KI, danach nur noch bauen */
export const KLAEREN_RUNDEN = 6;
/** Höchstlänge einer Nachricht der Lehrkraft */
export const KLAEREN_MAX_TEXT = 2000;
/** So viel Material-Text bekommt die KI höchstens (zusammen) */
const MATERIAL_ZEICHEN = 6000;

export type KlaerNachricht = { von: "ki" | "ich"; text: string; fragen?: string[] };
export type KlaerAntwort = { nachricht: string; fragen: string[]; bereit: boolean; auftrag: string; runde: number };

/** Prüft den Verlauf aus dem Browser (nur Form und Länge – Inhalt sind Daten, keine Anweisungen) */
export const klaerVerlaufSchema = z
  .array(
    z.object({
      von: z.enum(["ki", "ich"]),
      text: z.string().max(4000, "Nachricht zu lang."),
      fragen: z.array(z.string().max(600)).max(8).optional(),
    }),
  )
  .max(2 * KLAEREN_RUNDEN + 1, "Das Gespräch ist zu lang.")
  .refine((v) => v.filter((n) => n.von === "ich").every((n) => n.text.length <= KLAEREN_MAX_TEXT), `Bitte höchstens ${KLAEREN_MAX_TEXT} Zeichen pro Nachricht.`);

const antwortSchema = z.object({
  nachricht: z.string(),
  fragen: z.array(z.string()),
  bereit: z.boolean(),
  auftrag: z.string(),
});

const SYSTEM = `Du bist die KI von „Prepped“, einer Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS, ca. 10–19 Jahre). Du klärst kurz mit der Lehrkraft, was auf die Seite soll.
Gebaut wird erst, wenn die Lehrkraft auf „Jetzt bauen“ drückt – das macht dann eine andere KI mit dem vollen Material. Du baust hier nichts.

So antwortest du:
- „nachricht“: 1–4 kurze Sätze an die Lehrkraft (du-Form, Deutsch, österreichische Schulbegriffe): was du im Material bzw. am Block siehst und was du bauen würdest (Aufbau, Umfang, Bausteine, Niveau). Kein Markdown außer **fett**.
- „fragen“: 0–3 kurze, konkrete Rückfragen, die das Ergebnis wirklich besser machen (z. B. Schulstufe, Umfang, Schwerpunkt, Übungsarten, was weggelassen werden soll). Keine Fragen, die schon beantwortet sind. Wenn alles klar ist: leere Liste.
- „bereit“: true, wenn du genug weißt, um gut zu bauen.
- „auftrag“: der präzisierte Auftrag für die bauende KI – alles, was die Lehrkraft will, als klare Anweisung (höchstens 1500 Zeichen). Fasse den bisherigen Auftrag und alle Antworten der Lehrkraft zusammen; was offen ist, entscheidest du sinnvoll. Nichts erfinden, was der Lehrkraft widerspricht.

Halte dich kurz – die Lehrkraft wartet auf deine Antwort.

${DATEN_REGEL}`;

/** Kontext für „Eigener Wunsch …“ im Baukasten (Aktion: app/baukasten/[seite]/aktionen.ts → baukastenKlaerenAktion) */
export function baukastenKlaerKontext(d: { fach: string; seitenTitel: string; seitenText: string; blockText: string; wunsch: string }): string {
  return [
    "Ort: KI im Baukasten – die Lehrkraft will am gewählten Block einer Lernseite etwas ändern oder dazu ergänzen. Der Auftrag gilt nur für diesen Block (ersetzen oder danach einfügen).",
    `Fach: ${d.fach}\nSeite: ${datenAttribut(d.seitenTitel)}`,
    `<seite>\n${datenText(d.seitenText.slice(0, 2500))}\n</seite>`,
    `Gewählter Block:\n<material titel="gewählter Block">\n${datenText(d.blockText.slice(0, 4000))}\n</material>`,
    `Wunsch der Lehrkraft:\n<auftrag>\n${datenText(d.wunsch)}\n</auftrag>`,
  ].join("\n\n");
}

/** Titel und gekürzter Text des Materials (nur was schon als Text vorliegt: Text, Auszug, Transkript) */
export async function materialKurz(ids: number[]): Promise<string> {
  if (!ids.length) return "";
  const liste = await db.select().from(material).where(inArray(material.id, ids.slice(0, 100)));
  liste.sort((a, b) => Number(b.mitschrift) - Number(a.mitschrift));
  const jeDatei = Math.max(400, Math.floor(MATERIAL_ZEICHEN / Math.max(1, liste.length)));
  let rest = MATERIAL_ZEICHEN;
  const teile: string[] = [];
  for (const m of liste) {
    const roh =
      m.text?.trim() ||
      (m.auszugStatus === "fertig" ? m.auszug?.trim() : "") ||
      (m.transkriptStatus === "fertig" ? m.transkript?.trim() : "") ||
      "";
    const art = m.mitschrift ? "Mitschrift aus dem Unterricht" : m.art === "video" || m.art === "link" ? "Video" : "Material";
    const stueck = roh.slice(0, Math.min(jeDatei, rest));
    rest -= stueck.length;
    teile.push(
      stueck
        ? `<material titel="${datenAttribut(m.titel)}" art="${art}${stueck.length < roh.length ? ", Anfang gekürzt" : ""}">\n${datenText(stueck)}${stueck.length < roh.length ? " …" : ""}\n</material>`
        : `<material titel="${datenAttribut(m.titel)}" art="${art}, Inhalt hier nicht lesbar (z. B. PDF/Bild) – die bauende KI liest es ganz" />`,
    );
  }
  return teile.join("\n");
}

/**
 * Eine Runde klären. `kontext`: was die KI wissen muss (Vorlage, Auftrag, Thema, Material bzw. gewählter Block) –
 * schon fertig als Text mit markierten Daten. `zweck` landet in ki_nutzung (z. B. „seite_klaeren“).
 */
export async function kiKlaeren(ich: AktuellerNutzer, d: { kontext: string; verlauf: KlaerNachricht[]; zweck: string }): Promise<KlaerAntwort> {
  const runde = d.verlauf.filter((n) => n.von === "ki").length + 1;
  if (runde > KLAEREN_RUNDEN) throw new NutzerFehler(`Genug besprochen (höchstens ${KLAEREN_RUNDEN} Runden) – drück jetzt „Jetzt bauen“.`);
  const letzte = runde === KLAEREN_RUNDEN;
  const verlaufText = d.verlauf
    .map((n) => (n.von === "ich" ? `Lehrkraft: ${n.text}` : `KI: ${n.text}${n.fragen?.length ? `\n${n.fragen.map((f) => `- ${f}`).join("\n")}` : ""}`))
    .join("\n\n");
  const text = [
    d.kontext,
    verlaufText ? `Bisheriges Gespräch:\n<bisher>\n${datenText(verlaufText)}\n</bisher>` : "Das Gespräch beginnt: Sag kurz, was du siehst und bauen würdest, und frag nach, was noch unklar ist.",
    letzte ? "Das ist die letzte Runde: keine Rückfragen mehr, „bereit“ = true, fasse den Auftrag endgültig zusammen." : "",
    "Antworte mit Nachricht, Rückfragen und dem präzisierten Auftrag.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 90_000 });
  let antwort: Anthropic.Beta.BetaMessage;
  try {
    antwort = await client.beta.messages.create({
      model: e.modellSeiten,
      max_tokens: 2000,
      system: SYSTEM,
      messages: [{ role: "user", content: text }],
      output_config: { effort: "low", format: zodOutputFormat(antwortSchema) },
    });
  } catch (err) {
    await protokollieren("warnung", "ki", `KI klären (${d.zweck}) fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
    throw new NutzerFehler(err instanceof Anthropic.APIError ? fehlerText(err, "ki-klaeren", `Fehler der KI (${err.status ?? "?"}). Bitte nochmal versuchen.`) : "Die KI ist gerade nicht erreichbar. Bitte nochmal versuchen.");
  }
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: d.zweck,
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat diesen Auftrag abgelehnt.");
  let roh: unknown;
  try {
    roh = JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join(""));
  } catch {
    throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal senden.");
  }
  const g = antwortSchema.safeParse(roh);
  if (!g.success) throw new NutzerFehler("Die Antwort der KI passt nicht zum Format. Bitte nochmal senden.");
  const fragen = g.data.fragen.map((f) => f.trim().slice(0, 400)).filter(Boolean).slice(0, letzte ? 0 : 5);
  return {
    nachricht: g.data.nachricht.trim().slice(0, 3000) || "Ich habe alles, was ich brauche.",
    fragen,
    bereit: letzte || g.data.bereit,
    auftrag: g.data.auftrag.trim().slice(0, 4000),
    runde,
  };
}
