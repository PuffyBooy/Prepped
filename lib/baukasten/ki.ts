import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { bloeckeFlach, bloeckeZuText, kiBlockSchema, kiBloeckeUebernehmen, MATHE_TYPEN, type Block, type BlockTyp, type SeitenBlock } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { BAUSTEINE_TEXT, kostenMikro, MATHE_BAUSTEINE_TEXT, materialTeile } from "@/lib/ki-bau";
import { DATEN_REGEL, datenText } from "@/lib/ki-sicher";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";

/**
 * KI im Baukasten: arbeitet an einem gewählten Block (oder einem Layout-Block mit seinem Inhalt) und gibt Blöcke
 * zurück – als Structured Output nach Schema, nie als HTML. Modell und Aufwand kommen aus den Admin-Einstellungen
 * (tutorEinstellungenLesen: modellSeiten/effortSeiten), wie beim KI-Seitenbau.
 *
 * Das Schema enthält je Aufgabe nur die passenden Block-Typen: Mit allen 18 wäre die Grammatik zu groß für die API
 * (siehe KI_SEITE_JSON_REGEL in lib/ki-bau.ts).
 */

export const KI_AKTIONEN = {
  verbessern: { name: "Verbessern", auftrag: "Verbessere diesen Block: klarer, fachlich richtig, gut gegliedert. Gleicher Inhalt und Umfang, gleicher Block-Typ." },
  einfacher: { name: "Einfacher erklären", auftrag: "Erkläre denselben Inhalt einfacher: kürzere Sätze, ein Alltagsbeispiel, Fachbegriffe kurz erklärt. Gleicher Block-Typ." },
  uebung: { name: "Übung daraus erzeugen", auftrag: "Erzeuge eine passende Übung zu diesem Inhalt (ein Block). Wähle die Übungsart, die am besten passt." },
  upload: { name: "Aus Upload ergänzen", auftrag: "Ergänze diesen Inhalt mit dem, was im Material der Lehrkraft dazu steht und hier noch fehlt (1–3 neue Blöcke). Nichts wiederholen, was schon da ist." },
  /** „Eigener Wunsch …“: freier (meist vorher mit der KI geklärter) Auftrag der Lehrkraft */
  wunsch: { name: "Eigener Wunsch", auftrag: "Setze den Wunsch der Lehrkraft am gewählten Block um." },
  /** Etappe 15 (Einfach-Modus): „Mach daraus eine Lernseite“ – die ganze Seite (oder nur ein Thema) wird zur Lernseite */
  lernseite: {
    name: "Mach daraus eine Lernseite",
    auftrag:
      "Mach aus dem Inhalt im gewählten Block (Text der ganzen Seite oder nur ein Thema in ein paar Wörtern) eine vollständige, gut gegliederte Lernseite für Schülerinnen und Schüler: Überschriften für die Abschnitte, kurze klare Erklärungen, Merke-Kästen für Definitionen und Regeln, am Ende Lernkarten oder ein kurzes Quiz zur Selbstkontrolle. Was schon da ist, bleibt inhaltlich erhalten. Die Bausteine ersetzen die ganze Seite.",
  },
} as const;
export type KiAktion = keyof typeof KI_AKTIONEN;

const UEBUNGEN: BlockTyp[] = ["quiz", "aufgaben", "lueckentext", "richtigfalsch", "zuordnen"];
const ERGAENZEN: BlockTyp[] = ["ueberschrift", "text", "kasten", "quiz", "aufgaben"];
/** Block-Typen, die die KI überhaupt schreiben kann (kiBlockSchema ohne „behalten“, „video-stelle“) */
const KI_TYPEN = new Set<string>(kiBlockSchema.options.map((o) => o.shape.typ.value).filter((t) => t !== "behalten" && t !== "video-stelle"));
/** „Eigener Wunsch“: die häufigsten Inhalts- und Übungsarten; dazu kommen die Typen des gewählten Blocks */
/** „Mach daraus eine Lernseite“: die Bausteine des Einfach-Modus (ohne Bild – das schreibt die KI nicht) */
const LERNSEITE: BlockTyp[] = ["ueberschrift", "text", "kasten", "lernkarten", "quiz"];
const WUNSCH: BlockTyp[] = ["ueberschrift", "text", "kasten", "quiz", "aufgaben", "lueckentext", "richtigfalsch", "zuordnen", "lernkarten", "reihenfolge"];
/** Höchstens so viele Objekte im Schema (die API lehnt zu große Grammatiken ab) */
const MAX_OBJEKTE = 18;

function antwortSchema(typen: string[], mitErsetzen = false) {
  const varianten = kiBlockSchema.options.filter((o) => typen.includes(o.shape.typ.value));
  const block = varianten.length === 1 ? varianten[0] : z.discriminatedUnion("typ", varianten as unknown as [(typeof varianten)[number], ...(typeof varianten)[number][]]);
  return mitErsetzen ? z.object({ bloecke: z.array(block), hinweis: z.string(), ersetzen: z.boolean() }) : z.object({ bloecke: z.array(block), hinweis: z.string() });
}

function objekte(typen: string[]) {
  return (JSON.stringify(zodOutputFormat(antwortSchema(typen, true))).match(/"type":"object"/g) ?? []).length;
}

/** Typen für „Eigener Wunsch“: die des gewählten Blocks zuerst, dann die üblichen – so viele, wie ins Schema passen */
function wunschTypen(eigene: string[]) {
  const typen = [...new Set([...eigene, ...WUNSCH])];
  while (typen.length > Math.max(1, eigene.length) && objekte(typen) > MAX_OBJEKTE) typen.pop();
  return typen;
}

/** Typen für „Mach daraus eine Lernseite“: so viele aus LERNSEITE, wie ins Schema passen (Überschrift und Text immer) */
function lernseiteTypen() {
  const typen: string[] = [...LERNSEITE];
  while (typen.length > 2 && objekte(typen) > MAX_OBJEKTE) typen.pop();
  return typen;
}

const SYSTEM = `Du bist die Baukasten-KI von „Prepped“, einer Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS, ca. 10–19 Jahre).
Eine Lehrkraft bearbeitet eine Lernseite aus Bausteinen und bittet dich, an einem Teil der Seite zu arbeiten. Du antwortest nur mit Bausteinen im vorgegebenen Format.

Bausteine:
${BAUSTEINE_TEXT}

Regeln:
- Schreibe auf Deutsch (österreichische Schulbegriffe), klar und altersgerecht, ohne Floskeln.
- Halte dich an den Inhalt und das Material. Erfinde keine Fakten. Was unsicher ist oder fehlt, kommt kurz in „hinweis“ (an die Lehrkraft, 1–2 Sätze, sonst leer).
- Mathematik und Naturwissenschaften: Formeln in LaTeX ($…$ im Text, $$…$$ abgesetzt), Einheiten angeben.
- Kein HTML.

${DATEN_REGEL}`;

export type KiBausteinErgebnis = { bloecke: Block[]; hinweis: string; ersetzen: boolean };

/**
 * @param auswahl der gewählte Block (Inhalts- oder Layout-Block, so wie gespeichert)
 * @param umfeld Text der ganzen Seite zur Orientierung
 */
export async function kiBaustein(
  ich: AktuellerNutzer,
  d: { aktion: KiAktion; auswahl: SeitenBlock; seitenTitel: string; fach: string; umfeld: Block[]; materialIds: number[]; wunsch?: string },
): Promise<KiBausteinErgebnis> {
  const inhalt = bloeckeFlach([d.auswahl]);
  const einzeln = inhalt.length === 1 && inhalt[0] === d.auswahl ? (d.auswahl as Block) : null;
  // Verbessern/Einfacher: derselbe Typ wie der gewählte Block; bei Layouts die Typen darin
  let typen: string[];
  const eigene = [...new Set((einzeln ? [einzeln] : inhalt).map((b) => b.typ))].filter((t) => KI_TYPEN.has(t));
  const wunsch = (d.wunsch ?? "").trim().slice(0, 4000);
  if (d.aktion === "uebung") typen = UEBUNGEN;
  else if (d.aktion === "upload") typen = ERGAENZEN;
  else if (d.aktion === "wunsch") typen = wunschTypen(eigene);
  else if (d.aktion === "lernseite") typen = lernseiteTypen();
  else typen = eigene;
  if (!typen.length) throw new NutzerFehler("Diesen Block kann die KI nicht bearbeiten (Bilder, Videos, Dateien und Links bleiben, wie sie sind).");
  if (d.aktion === "upload" && !d.materialIds.length) throw new NutzerFehler("Bitte zuerst Material auswählen.");
  if (d.aktion === "wunsch" && wunsch.length < 3) throw new NutzerFehler("Bitte beschreibe kurz, was die KI tun soll.");
  const schema = antwortSchema(typen, d.aktion === "wunsch");

  const e = await tutorEinstellungenLesen();
  const hinweise: string[] = [];
  const material = d.aktion === "upload" ? await materialTeile(d.materialIds.slice(0, 20), hinweise) : [];
  const ohneIds = (b: SeitenBlock) => JSON.parse(JSON.stringify(b, (k, v) => (k === "id" ? undefined : v)));
  const nachricht: Anthropic.Beta.BetaContentBlockParam[] = [
    { type: "text", text: `Fach: ${d.fach}\nSeite: ${datenText(d.seitenTitel)}` },
    { type: "text", text: `<seite>\n${datenText(bloeckeZuText(d.umfeld).slice(0, 12_000))}\n</seite>` },
    ...material,
    { type: "text", text: `Gewählter Block:\n<auftrag>\n${datenText(JSON.stringify(ohneIds(d.auswahl)).slice(0, 20_000))}\n</auftrag>` },
    // Etappe 12: Beschreibung der Mathe-Bausteine nur, wenn einer davon bearbeitet wird
    ...(typen.some((t) => (MATHE_TYPEN as string[]).includes(t)) ? [{ type: "text" as const, text: MATHE_BAUSTEINE_TEXT }] : []),
    { type: "text", text: `Aufgabe: ${KI_AKTIONEN[d.aktion].auftrag}` },
    ...(d.aktion === "wunsch"
      ? [
          {
            type: "text" as const,
            text: `Wunsch der Lehrkraft:\n<auftrag>\n${datenText(wunsch)}\n</auftrag>\n„ersetzen“: true, wenn deine Bausteine den gewählten Block ersetzen sollen (er wird geändert, gekürzt, umgeschrieben), false, wenn sie nach ihm eingefügt werden (Ergänzung). Erlaubte Bausteine: ${typen.join(", ")}.`,
          },
        ]
      : []),
  ];

  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
  let antwort: Anthropic.Beta.BetaMessage;
  try {
    antwort = await client.beta.messages
      .stream({
        model: e.modellSeiten,
        max_tokens: 16_000,
        system: SYSTEM,
        messages: [{ role: "user", content: nachricht }],
        output_config: { effort: e.effortSeiten, format: zodOutputFormat(schema) },
      })
      .finalMessage();
  } catch (err) {
    await protokollieren("warnung", "ki", `Baukasten-KI (${d.aktion}) fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
    throw new NutzerFehler(err instanceof Anthropic.APIError ? fehlerText(err, "baukasten-ki", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : "Die KI ist gerade nicht erreichbar. Bitte später nochmal versuchen.");
  }
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: `baukasten_${d.aktion}`,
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
    throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  }
  // aufgaben ohne tipps (ältere Modelle) nicht verwerfen
  for (const b of ((roh as { bloecke?: Record<string, unknown>[] })?.bloecke ?? []) as Record<string, unknown>[])
    if (b?.typ === "aufgaben" && Array.isArray(b.aufgaben)) for (const a of b.aufgaben as Record<string, unknown>[]) if (a && !Array.isArray(a.tipps)) a.tipps = [];
  // „ersetzen“ fehlt → einfügen (sicherer: nichts geht verloren)
  if (d.aktion === "wunsch" && roh && typeof roh === "object" && typeof (roh as { ersetzen?: unknown }).ersetzen !== "boolean") (roh as { ersetzen: boolean }).ersetzen = false;
  const g = schema.safeParse(roh);
  if (!g.success) throw new NutzerFehler("Die Antwort der KI passt nicht zum Format. Bitte nochmal versuchen.");
  const bloecke = kiBloeckeUebernehmen(g.data.bloecke as Parameters<typeof kiBloeckeUebernehmen>[0], []);
  if (!bloecke.length) throw new NutzerFehler("Die KI hat keine Bausteine geliefert. Bitte nochmal versuchen.");
  await protokollieren("info", "ki", `Baukasten-KI (${KI_AKTIONEN[d.aktion].name}): ${e.modellSeiten}`, { id: ich.id, name: ich.benutzername });
  return {
    bloecke,
    hinweis: [g.data.hinweis.trim(), ...hinweise].filter(Boolean).join(" "),
    ersetzen: d.aktion === "verbessern" || d.aktion === "einfacher" || d.aktion === "lernseite" || (d.aktion === "wunsch" && "ersetzen" in g.data && g.data.ersetzen === true),
  };
}
