import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, material } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { kostenMikro, VORLAGEN, type Vorlage } from "@/lib/ki-bau";
import { KRISEN_REGEL_KURZ } from "@/lib/ki-krise";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { kiKostenMelden } from "@/lib/nutzung-server";

/**
 * Kurz mit der KI klären, bevor sie baut („Eigener Wunsch …“ im Baukasten; „KI schlägt vor“ bei neuen Seiten: kiVorschlagen): Die KI sagt, was sie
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
Im Baukasten schreiben dir auch Schüler:innen (Lerngruppe, Selbst bauen). ${KRISEN_REGEL_KURZ} Dann gilt „nachricht“ dafür, „fragen“ bleibt leer und „bereit“ false.
Du bist eine KI und gibst nie vor, ein Mensch zu sein.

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

/** Antwort der KI holen (strukturiert), Kosten in ki_nutzung, Ablehnung/Format prüfen – gemeinsam für Klären und Vorschlag */
export async function klaerAufruf<T extends z.ZodType>(ich: AktuellerNutzer, d: { system: string; text: string; schema: T; zweck: string }): Promise<z.infer<T>> {
  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 90_000 });
  let antwort: Anthropic.Beta.BetaMessage;
  try {
    antwort = await client.beta.messages.create({
      model: e.modellSeiten,
      max_tokens: 2000,
      system: d.system,
      messages: [{ role: "user", content: d.text }],
      output_config: { effort: "low", format: zodOutputFormat(d.schema) },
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
  void kiKostenMelden(ich, d.zweck, kostenMikro(antwort.model, antwort.usage));
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat diesen Auftrag abgelehnt.");
  let roh: unknown;
  try {
    roh = JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join(""));
  } catch {
    throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal senden.");
  }
  const g = d.schema.safeParse(roh);
  if (!g.success) throw new NutzerFehler("Die Antwort der KI passt nicht zum Format. Bitte nochmal senden.");
  return g.data;
}

/** Bisheriges Gespräch als Text für den Prompt (oder der Einstieg in die erste Runde) */
function gespraech(verlauf: KlaerNachricht[], einstieg: string) {
  const verlaufText = verlauf
    .map((n) => (n.von === "ich" ? `Lehrkraft: ${n.text}` : `KI: ${n.text}${n.fragen?.length ? `\n${n.fragen.map((f) => `- ${f}`).join("\n")}` : ""}`))
    .join("\n\n");
  return verlaufText ? `Bisheriges Gespräch:\n<bisher>\n${datenText(verlaufText)}\n</bisher>` : einstieg;
}

function rundePruefen(verlauf: KlaerNachricht[]) {
  const runde = verlauf.filter((n) => n.von === "ki").length + 1;
  if (runde > KLAEREN_RUNDEN) throw new NutzerFehler(`Genug besprochen (höchstens ${KLAEREN_RUNDEN} Runden) – drück jetzt „Jetzt bauen“.`);
  return { runde, letzte: runde === KLAEREN_RUNDEN };
}

/**
 * Eine Runde klären. `kontext`: was die KI wissen muss (Vorlage, Auftrag, Thema, Material bzw. gewählter Block) –
 * schon fertig als Text mit markierten Daten. `zweck` landet in ki_nutzung (z. B. „baukasten_klaeren“).
 */
export async function kiKlaeren(ich: AktuellerNutzer, d: { kontext: string; verlauf: KlaerNachricht[]; zweck: string }): Promise<KlaerAntwort> {
  const { runde, letzte } = rundePruefen(d.verlauf);
  const text = [
    d.kontext,
    gespraech(d.verlauf, "Das Gespräch beginnt: Sag kurz, was du siehst und bauen würdest, und frag nach, was noch unklar ist."),
    letzte ? "Das ist die letzte Runde: keine Rückfragen mehr, „bereit“ = true, fasse den Auftrag endgültig zusammen." : "",
    "Antworte mit Nachricht, Rückfragen und dem präzisierten Auftrag.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const g = await klaerAufruf(ich, { system: SYSTEM, text, schema: antwortSchema, zweck: d.zweck });
  const fragen = g.fragen.map((f) => f.trim().slice(0, 400)).filter(Boolean).slice(0, letzte ? 0 : 5);
  return {
    nachricht: g.nachricht.trim().slice(0, 3000) || "Ich habe alles, was ich brauche.",
    fragen,
    bereit: letzte || g.bereit,
    auftrag: g.auftrag.trim().slice(0, 4000),
    runde,
  };
}

/* ------------------------------ Vorschlag: welche Seiten soll die KI bauen? ------------------------------ */

/** Höchstens so viele Seiten schlägt die KI auf einmal vor (und so viele baut „Jetzt bauen“ auf einmal) */
export const VORSCHLAG_MAX_SEITEN = 6;

const VORSCHLAG_SYSTEM = `Du bist die KI von „Prepped“, einer Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS, ca. 10–19 Jahre). Du schlägst der Lehrkraft vor, welche Seiten die KI in diesem Thema aus dem Material bauen soll.
Gebaut wird erst, wenn die Lehrkraft auf „Jetzt bauen“ drückt – das macht dann eine andere KI mit dem vollen Material, eine Seite nach der anderen. Danach überarbeitet die Lehrkraft die Entwürfe selbst. Du baust hier nichts.

So antwortest du:
- „seiten“: der Vorschlag – 1 bis ${VORSCHLAG_MAX_SEITEN} Seiten, die zum Material wirklich passen, in sinnvoller Reihenfolge (meist zuerst die Zusammenfassung, dann Übungen, Lernkarten, ggf. Probetest). Je Seite „art“ (nur eine der erlaubten Arten) und „schwerpunkt“: ein kurzer Satz, was genau auf diese Seite kommt (Unterthemen, Umfang, Niveau). Bei „eigen“ beschreibt der Schwerpunkt die ganze Seite. Schlag nichts vor, was es im Thema schon gibt, außer die Lehrkraft will es. Viel Material darf auf mehrere Seiten derselben Art aufgeteilt werden (z. B. zwei Zusammenfassungen mit verschiedenen Schwerpunkten). Ändert die Lehrkraft etwas, passe den Vorschlag an.
- „nachricht“: 1–4 kurze Sätze an die Lehrkraft (du-Form, Deutsch, österreichische Schulbegriffe): was du im Material siehst und warum du diese Seiten vorschlägst. Kein Markdown außer **fett**.
- „fragen“: 0–3 kurze, konkrete Rückfragen, die das Ergebnis wirklich besser machen (z. B. Schulstufe, Umfang, ob ein Probetest gewünscht ist). Keine Fragen, die schon beantwortet sind. Wenn alles klar ist: leere Liste.
- „bereit“: true, wenn du genug weißt, um gut zu bauen.
- „auftrag“: was für alle Seiten gilt (Schulstufe, Niveau, Stil, was weggelassen werden soll …) als klare Anweisung für die bauende KI (höchstens 1500 Zeichen). Fasse den Wunsch und alle Antworten der Lehrkraft zusammen. Nichts erfinden, was der Lehrkraft widerspricht.

Halte dich kurz – die Lehrkraft wartet auf deine Antwort.

${DATEN_REGEL}`;

/** Kurzbeschreibung je Vorlage für den Vorschlag (die KI wählt daraus) */
const VORLAGE_INFO: Record<Vorlage, string> = {
  stoff: "Zusammenfassung des Stoffs: Erklärungen, Merke- und Beispiel-Kästen, „Das Wichtigste“",
  lernkarten: "Lernkarten zum Wiederholen (Begriffe, Definitionen, Formeln)",
  uebungen: "Übungen von leicht bis schwer mit Lösungen, auch interaktiv",
  probetest: "Probetest wie eine Schularbeit/ein Test, mit Punkten und Lösungen",
  matura: "neue Aufgaben im Format der standardisierten Matura (SRDP) – nur bei Matura-Bezug",
  matura_original: "offizielle Matura-Klausur originalgetreu übernehmen – nur wenn das Material eine offizielle Klausur ist",
  eigen: "freie Seite genau nach dem Schwerpunkt (z. B. Glossar, Zeitleiste, Versuchsanleitung, Formelsammlung)",
};

/** Zusätze, die keine eigene Lernseite sind (brauchen ElevenLabs): laufen nach den Seiten */
export const VORSCHLAG_ZUSAETZE = {
  hoerfassung: { name: "Hörfassung", info: "die erste neue Seite zum Anhören (vorgelesen)" },
  podcast: { name: "Podcast fürs Thema", info: "Gespräch Lehrerin/Schüler über das ganze Thema" },
} as const;

/** Arten, aus denen die KI vorschlagen darf (Hörfassung/Podcast nur, wenn eine Stimme eingerichtet ist) */
export function vorschlagArten(stimme: boolean) {
  const seiten = (Object.keys(VORLAGEN) as Vorlage[]).map((id) => ({ id: id as string, name: VORLAGEN[id].name, info: VORLAGE_INFO[id] }));
  const extra = stimme ? Object.entries(VORSCHLAG_ZUSAETZE).map(([id, x]) => ({ id, name: x.name, info: x.info })) : [];
  return [...seiten, ...extra];
}

export type VorschlagSeite = { vorlage: string; name: string; schwerpunkt: string };
export type VorschlagAntwort = KlaerAntwort & { seiten: VorschlagSeite[] };

/**
 * Eine Runde „KI schlägt vor“: Die KI sieht Material, eingefügten Text und Wunsch und schlägt eine Liste von Seiten
 * vor (je Art aus `arten` und Schwerpunkt); sie darf nachfragen, die Antworten ändern den Vorschlag.
 * `arten`: erlaubte Arten (id → Name und kurze Beschreibung für die KI).
 */
export async function kiVorschlagen(
  ich: AktuellerNutzer,
  d: { kontext: string; verlauf: KlaerNachricht[]; arten: { id: string; name: string; info: string }[]; zweck: string },
): Promise<VorschlagAntwort> {
  const { runde, letzte } = rundePruefen(d.verlauf);
  const ids = d.arten.map((a) => a.id);
  if (!ids.length) throw new NutzerFehler("Keine Seitenarten verfügbar.");
  const schema = antwortSchema.extend({
    seiten: z.array(z.object({ art: z.enum(ids as [string, ...string[]]), schwerpunkt: z.string() })),
  });
  const text = [
    d.kontext,
    `Erlaubte Arten für „art“:\n${d.arten.map((a) => `- ${a.id}: ${a.name}${a.info ? ` – ${a.info}` : ""}`).join("\n")}`,
    gespraech(d.verlauf, "Das Gespräch beginnt: Schlag die Seiten vor, sag kurz warum, und frag nach, was noch unklar ist."),
    letzte ? "Das ist die letzte Runde: keine Rückfragen mehr, „bereit“ = true, mach den endgültigen Vorschlag." : "",
    "Antworte mit Nachricht, Rückfragen, dem Auftrag für alle Seiten und der Liste der Seiten.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const g = await klaerAufruf(ich, { system: VORSCHLAG_SYSTEM, text, schema, zweck: d.zweck });
  const name = new Map(d.arten.map((a) => [a.id, a.name]));
  const seiten = g.seiten
    .filter((s) => name.has(s.art))
    .slice(0, VORSCHLAG_MAX_SEITEN)
    .map((s) => ({ vorlage: s.art, name: name.get(s.art) ?? s.art, schwerpunkt: s.schwerpunkt.trim().slice(0, 600) }));
  return {
    nachricht: g.nachricht.trim().slice(0, 3000) || "Das würde ich bauen.",
    fragen: g.fragen.map((f) => f.trim().slice(0, 400)).filter(Boolean).slice(0, letzte ? 0 : 5),
    bereit: letzte || g.bereit,
    auftrag: g.auftrag.trim().slice(0, 4000),
    runde,
    seiten,
  };
}
