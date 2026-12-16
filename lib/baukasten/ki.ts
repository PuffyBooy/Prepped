import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { bloeckeFlach, bloeckeZuText, kiBlockSchema, istPhysikTyp, kiBloeckeUebernehmen, MATHE_TYPEN, type Block, type BlockTyp, type SeitenBlock } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { BAUSTEINE_TEXT, kostenMikro, MATHE_BAUSTEINE_TEXT, materialTeile, MOLEKUEL_TEXT, physikKiText, REAKTION_TEXT, CODE_TEXT, SQL_TEXT, ER_TEXT, seiteSchulformZeile, SIMULATION_TEXT, URHEBER_REGEL, BEGRIFFSNETZ_TEXT, KARTE_TEXT } from "@/lib/ki-bau";
import { DATEN_REGEL, datenText } from "@/lib/ki-sicher";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { kiKostenMelden } from "@/lib/nutzung-server";
import { schulformFuer } from "@/lib/schulform-server";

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
// Bilder-Bausteine nicht: ihre Bilder kämen hier nicht zurück (Bild-Wünsche löst nur der Seitenbau auf)
const KI_TYPEN = new Set<string>(kiBlockSchema.options.map((o) => o.shape.typ.value).filter((t) => t !== "behalten" && t !== "video-stelle" && t !== "bild_antippen" && t !== "bilder_quiz"));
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
${URHEBER_REGEL}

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

  const hinweise: string[] = [];
  const material = d.aktion === "upload" ? await materialTeile(d.materialIds.slice(0, 20), hinweise) : [];
  const nachricht: Anthropic.Beta.BetaContentBlockParam[] = [
    { type: "text", text: `Fach: ${d.fach}\nSeite: ${datenText(d.seitenTitel)}` },
    ...(await schulformTeil(ich)),
    { type: "text", text: `<seite>\n${datenText(bloeckeZuText(d.umfeld).slice(0, 12_000))}\n</seite>` },
    ...material,
    { type: "text", text: `Gewählter Block:\n<auftrag>\n${datenText(JSON.stringify(ohneIds(d.auswahl)).slice(0, 20_000))}\n</auftrag>` },
    // Etappe 12: Beschreibung der Mathe-Bausteine nur, wenn einer davon bearbeitet wird
    ...(typen.some((t) => (MATHE_TYPEN as string[]).includes(t)) ? [{ type: "text" as const, text: MATHE_BAUSTEINE_TEXT }] : []),
    // Schalter simulationen: nur, wenn eine Simulation bearbeitet wird (ohne Schalter gibt es sie nicht in der Palette)
    ...(typen.includes("simulation") ? [{ type: "text" as const, text: SIMULATION_TEXT }] : []),
    // Paket C Physik: nur die Physik-Bausteine, die gerade bearbeitet werden (ohne Schalter gibt es sie nicht in der Palette)
    ...(typen.some(istPhysikTyp) ? [{ type: "text" as const, text: physikKiText({ bewegung: typen.includes("bewegung"), kraefte: typen.includes("kraefte"), welle: typen.includes("welle") }, false) }] : []),
    // Schalter molekuel / reaktionsgleichung: nur, wenn ein solcher Baustein bearbeitet wird
    ...(typen.includes("molekuel") ? [{ type: "text" as const, text: MOLEKUEL_TEXT }] : []),
    ...(typen.includes("reaktionsgleichung") ? [{ type: "text" as const, text: REAKTION_TEXT }] : []),
    // Schalter code_feld: nur, wenn eine Programmieraufgabe bearbeitet wird
    ...(typen.includes("code") ? [{ type: "text" as const, text: CODE_TEXT }] : []),
    // Schalter sql_uebung: nur, wenn eine SQL-Übung bearbeitet wird
    ...(typen.includes("sql") ? [{ type: "text" as const, text: SQL_TEXT }] : []),
    // Schalter er_diagramm: nur, wenn ein ER-Diagramm bearbeitet wird
    ...(typen.includes("er") ? [{ type: "text" as const, text: ER_TEXT }] : []),
    // Schalter karte bzw. begriffsnetz: nur, wenn so ein Baustein bearbeitet wird (ohne Schalter nicht in der Palette)
    ...(typen.includes("karte") ? [{ type: "text" as const, text: KARTE_TEXT }] : []),
    ...(typen.includes("begriffsnetz") ? [{ type: "text" as const, text: BEGRIFFSNETZ_TEXT }] : []),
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

  const daten = await kiAnfrage(ich, { schema, nachricht, zweck: `baukasten_${d.aktion}`, name: KI_AKTIONEN[d.aktion].name, ersetzenStandard: d.aktion === "wunsch" });
  const bloecke = kiBloeckeUebernehmen(daten.bloecke as Parameters<typeof kiBloeckeUebernehmen>[0], []);
  if (!bloecke.length) throw new NutzerFehler("Die KI hat keine Bausteine geliefert. Bitte nochmal versuchen.");
  return {
    bloecke,
    hinweis: [daten.hinweis.trim(), ...hinweise].filter(Boolean).join(" "),
    ersetzen: d.aktion === "verbessern" || d.aktion === "einfacher" || d.aktion === "lernseite" || (d.aktion === "wunsch" && "ersetzen" in daten && daten.ersetzen === true),
  };
}

/**
 * Schulform (Schalter „schulform“) der Lehrkraft als Vorliebe für Beispiele (lib/ki-bau.ts seiteSchulformZeile) – ohne
 * Code-Wunsch (CODE_TEXT kommt hier nur mit, wenn ein code-Baustein bearbeitet wird). Admin: allgemeiner Stoff, keine.
 */
async function schulformTeil(ich: AktuellerNutzer): Promise<Anthropic.Beta.BetaContentBlockParam[]> {
  if (ich.rolle === "admin") return [];
  const zeile = seiteSchulformZeile(await schulformFuer(ich), false);
  return zeile ? [{ type: "text", text: zeile }] : [];
}

/** Ohne ids (die braucht die KI beim einzelnen Block nicht) */
const ohneIds = (b: unknown) => JSON.parse(JSON.stringify(b, (k, v) => (k === "id" ? undefined : v)));

/**
 * Ein Aufruf der Baukasten-KI (Structured Output nach `schema`): Modell und Aufwand aus den Admin-Einstellungen,
 * Kosten in ki_nutzung (`zweck`), Fehler als NutzerFehler. Gibt die geprüften Daten zurück.
 */
async function kiAnfrage<S extends z.ZodType>(
  ich: AktuellerNutzer,
  a: { schema: S; nachricht: Anthropic.Beta.BetaContentBlockParam[]; zweck: string; name: string; ersetzenStandard?: boolean; maxTokens?: number; zuLang?: string },
): Promise<z.infer<S>> {
  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
  let antwort: Anthropic.Beta.BetaMessage;
  try {
    antwort = await client.beta.messages
      .stream({
        model: e.modellSeiten,
        max_tokens: a.maxTokens ?? 16_000,
        system: SYSTEM,
        messages: [{ role: "user", content: a.nachricht }],
        output_config: { effort: e.effortSeiten, format: zodOutputFormat(a.schema) },
      })
      .finalMessage();
  } catch (err) {
    await protokollieren("warnung", "ki", `Baukasten-KI (${a.name}) fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
    throw new NutzerFehler(err instanceof Anthropic.APIError ? fehlerText(err, "baukasten-ki", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : "Die KI ist gerade nicht erreichbar. Bitte später nochmal versuchen.");
  }
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: a.zweck,
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  void kiKostenMelden(ich, a.zweck, kostenMikro(antwort.model, antwort.usage));
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat diesen Auftrag abgelehnt.");
  let roh: unknown;
  try {
    roh = JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join(""));
  } catch {
    throw new NutzerFehler(antwort.stop_reason === "max_tokens" && a.zuLang ? a.zuLang : "Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  }
  // aufgaben ohne tipps (ältere Modelle) nicht verwerfen
  for (const b of ((roh as { bloecke?: Record<string, unknown>[] })?.bloecke ?? []) as Record<string, unknown>[])
    if (b?.typ === "aufgaben" && Array.isArray(b.aufgaben)) for (const x of b.aufgaben as Record<string, unknown>[]) if (x && !Array.isArray(x.tipps)) x.tipps = [];
  // „ersetzen“ fehlt → einfügen (sicherer: nichts geht verloren)
  if (a.ersetzenStandard && roh && typeof roh === "object" && typeof (roh as { ersetzen?: unknown }).ersetzen !== "boolean") (roh as { ersetzen: boolean }).ersetzen = false;
  const g = a.schema.safeParse(roh);
  if (!g.success) throw new NutzerFehler("Die Antwort der KI passt nicht zum Format. Bitte nochmal versuchen.");
  await protokollieren("info", "ki", `Baukasten-KI (${a.name}): ${e.modellSeiten}`, { id: ich.id, name: ich.benutzername });
  return g.data;
}

/* ------------------------------ Ganze Seite ------------------------------ */

/** Größte Seite (JSON ohne ids, in Zeichen), die die KI auf einmal überarbeitet – sonst einen Abschnitt wählen */
export const KI_SEITE_MAX_ZEICHEN = 24_000;
/** Höchstens so viele Bausteine (oberste Ebene) auf einmal */
export const KI_SEITE_MAX_BLOECKE = 60;
export const KI_SEITE_ZU_GROSS = "Die Seite ist zu groß, um sie auf einmal mit der KI zu überarbeiten. Wähle einen Abschnitt (Baustein) aus und nutze „KI für diesen Baustein“.";

export type KiSeitenErgebnis = { bloecke: SeitenBlock[]; hinweis: string; ersetzen: boolean; neu: number; behalten: number };

/** Typen für „Ganze Seite“: „behalten“ immer, dann die Typen der Seite, dann die üblichen – so viele, wie ins Schema passen */
function seitenTypen(eigene: string[]) {
  const typen = [...new Set(["behalten", ...eigene, ...WUNSCH])];
  while (typen.length > 2 && objekte(typen) > MAX_OBJEKTE) typen.pop();
  return typen;
}

/** Ist die Seite klein genug für „Ganze Seite mit KI verbessern“? (null = ja, sonst der Grund) */
export function kiSeiteZuGross(bloecke: SeitenBlock[]): string | null {
  if (bloecke.length > KI_SEITE_MAX_BLOECKE || JSON.stringify(ohneIds(bloecke)).length > KI_SEITE_MAX_ZEICHEN) return KI_SEITE_ZU_GROSS;
  return null;
}

/**
 * „Ganze Seite mit KI verbessern“: die KI bekommt alle Bausteine der Seite (mit ids, so wie im Editor) und den Wunsch.
 * Sie gibt entweder die ganze neue Seite zurück (ersetzen = true; unveränderte Bausteine als {"typ":"behalten","id":…}
 * – so bleiben Bilder, Videos und Layout-Blöcke erhalten) oder nur neue Bausteine für das Ende (ersetzen = false).
 */
export async function kiGanzeSeite(
  ich: AktuellerNutzer,
  d: { bloecke: SeitenBlock[]; seitenTitel: string; fach: string; wunsch: string },
): Promise<KiSeitenErgebnis> {
  const wunsch = d.wunsch.trim().slice(0, 4000);
  if (wunsch.length < 3) throw new NutzerFehler("Bitte beschreibe kurz, was die KI mit der Seite tun soll.");
  if (!d.bloecke.length) throw new NutzerFehler("Die Seite ist noch leer – zuerst etwas daraufschreiben oder „Mit KI aus Material“ bauen.");
  const zuGross = kiSeiteZuGross(d.bloecke);
  if (zuGross) throw new NutzerFehler(zuGross);
  const flach = bloeckeFlach(d.bloecke);
  if (!flach.some((b) => KI_TYPEN.has(b.typ))) throw new NutzerFehler("Auf dieser Seite gibt es nichts, was die KI bearbeiten kann (Bilder, Videos, Dateien und Links bleiben, wie sie sind).");
  const typen = seitenTypen([...new Set(flach.map((b) => b.typ))].filter((t) => KI_TYPEN.has(t)));
  const schema = antwortSchema(typen, true);
  const nachricht: Anthropic.Beta.BetaContentBlockParam[] = [
    { type: "text", text: `Fach: ${d.fach}\nSeite: ${datenText(d.seitenTitel)}` },
    ...(await schulformTeil(ich)),
    { type: "text", text: `Die ganze Seite (Bausteine mit id, in dieser Reihenfolge):\n<auftrag>\n${datenText(JSON.stringify(d.bloecke))}\n</auftrag>` },
    ...(typen.some((t) => (MATHE_TYPEN as string[]).includes(t)) ? [{ type: "text" as const, text: MATHE_BAUSTEINE_TEXT }] : []),
    {
      type: "text",
      text: [
        "Aufgabe: Überarbeite die GANZE Seite nach dem Wunsch der Lehrkraft.",
        "„ersetzen“: true = deine Bausteine sind die ganze neue Seite in der neuen Reihenfolge. Unveränderte Bausteine gibst du als {\"typ\":\"behalten\",\"id\":\"…\"} zurück (vor allem Bilder, Videos, Dateien, Links und Layout-Blöcke wie Spalten, Tabs, Abschnitte – die kannst du nur ganz behalten oder weglassen). Was du nicht zurückgibst, fällt weg – lass nur weg, was der Wunsch verlangt (z. B. „kürzer“).",
        "„ersetzen“: false = deine Bausteine kommen ans Ende der Seite, alles andere bleibt (z. B. „Übungen am Ende dazu“). Dann kein „behalten“.",
        `Erlaubte Bausteine: ${typen.join(", ")}.`,
      ].join("\n"),
    },
    { type: "text", text: `Wunsch der Lehrkraft:\n<auftrag>\n${datenText(wunsch)}\n</auftrag>` },
  ];
  const daten = await kiAnfrage(ich, {
    schema,
    nachricht,
    zweck: "baukasten_seite",
    name: "Ganze Seite",
    ersetzenStandard: true,
    maxTokens: 32_000,
    zuLang: KI_SEITE_ZU_GROSS,
  });
  const ersetzen = "ersetzen" in daten && daten.ersetzen === true;
  // „behalten“: den Baustein aus der Seite holen (oberste Ebene oder in einem Layout), jeden nur einmal
  const nachId = new Map<string, SeitenBlock>();
  for (const b of d.bloecke) nachId.set(b.id, b);
  for (const b of flach) if (!nachId.has(b.id)) nachId.set(b.id, b);
  const schonDa = new Set<string>();
  const bloecke: SeitenBlock[] = [];
  let neu = 0;
  let behalten = 0;
  for (const k of daten.bloecke as { typ: string; id?: string }[]) {
    if (k.typ === "behalten") {
      const b = k.id ? nachId.get(k.id) : undefined;
      if (!ersetzen || !b || schonDa.has(b.id)) continue;
      schonDa.add(b.id);
      // ein behaltener Layout-Block bringt seinen Inhalt mit – der darf nicht noch einmal einzeln kommen
      for (const x of bloeckeFlach([b])) schonDa.add(x.id);
      bloecke.push(b);
      behalten++;
      continue;
    }
    const [b] = kiBloeckeUebernehmen([k] as Parameters<typeof kiBloeckeUebernehmen>[0], []);
    if (!b) continue;
    bloecke.push(b);
    neu++;
  }
  if (!neu && !(ersetzen && behalten)) throw new NutzerFehler("Die KI hat keine Bausteine geliefert. Bitte nochmal versuchen.");
  return { bloecke, hinweis: daten.hinweis.trim(), ersetzen, neu, behalten };
}
