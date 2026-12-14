"use server";
/**
 * „Schritt für Schritt selbst lösen“ (Schalter „schritt_loesen“): Die KI prüft einen Schritt (stimmt ja/teilweise/nein,
 * kurze Rückmeldung ohne Lösung, fertig?) oder gibt einen Tipp für den nächsten Schritt (Stufe 1 allgemein bis 3 sehr
 * konkret – nie die ganze Lösung). Jede Prüfung und jeder Tipp zählt als eine Tutor-Frage (Tageslimit). Reihenfolge
 * der Prüfungen wie in app/uebungen/warum-falsch.ts; fehlt etwas, kommt ein freundlicher Satz statt eines Fehlers.
 * Gespeichert wird nichts: Aufgabe und Rechenweg schickt der Browser jedes Mal mit. Bei einer Referenz auf eine Übung
 * (Lernseite/Set) lädt der Server Angabe und Musterlösung selbst (lib/schritt-loesen-server.ts).
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { pruefeText, pruefeTexte, pruefeZahl } from "@/lib/eingaben";
import { KRISEN_REGEL_KURZ } from "@/lib/ki-krise";
import { DATEN_REGEL, datenText as datenTextAllgemein } from "@/lib/ki-sicher";
import { nutzerLesen, nutzerPflicht } from "@/lib/session";
import { schalterAn } from "@/lib/schalter";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { ABGESCHALTET_TEXT } from "@/lib/funktion-pflicht";
import { MAX_AUFGABE, MAX_SCHRITT, MAX_SCHRITTE, MAX_TIPP_STUFE, ohneLoesung, referenzLesen, type SchrittReferenz, type Stimmt } from "@/lib/schritt-loesen";
import { aufgabeLaden, kiSperre } from "@/lib/schritt-loesen-server";

const pruefSchema = z.object({
  stimmt: z.enum(["ja", "teilweise", "nein"]),
  rueckmeldung: z.string(),
  fertig: z.boolean(),
  endergebnis: z.string(),
});
const tippSchema = z.object({ tipp: z.string(), endergebnis: z.string() });

// „Schritt für Schritt SELBST zu lösen“ ist zugleich die Markierung für den Test-Server (tests/e2e/mock.js, P161)
const GRUND = `Du begleitest eine Schülerin oder einen Schüler (Österreich, AHS/BHS) dabei, eine Aufgabe Schritt für Schritt SELBST zu lösen. Du bist geduldig, freundlich und ermutigend.
Du bekommst die Aufgabe (<aufgabe>), falls bekannt die richtige Lösung (<musterloesung> – NUR für dich, nie verraten) und die bisherigen, schon geprüften Schritte der Person (<bisherige_schritte>).
- Schreib auf Deutsch, direkt an die Person („Du …“), in höchstens 2 kurzen Sätzen. Formeln mit $…$ sind erlaubt.
- Verrate NIE das Endergebnis und rechne nicht vor. Schreib nie mehrere Schritte auf einmal hin.
- endergebnis: das richtige Endergebnis der Aufgabe, so kurz wie möglich (z. B. „x = 4“ oder „63 cm²“). Es wird der Person NICHT gezeigt, sondern nur genutzt, damit es nirgends verraten wird. Ist die Aufgabe keine Rechnung, ein kurzes Stichwort.
- ${KRISEN_REGEL_KURZ} Das schreibst du dann in das Textfeld.`;

const PRUEF_SYSTEM = `${GRUND}

Jetzt: Prüfe NUR den neuen Schritt (<neuer_schritt>).
- stimmt: „ja“, wenn der Schritt richtig ist und zur Aufgabe und zu den bisherigen Schritten passt – auch wenn er anders ist als in der Musterlösung. „teilweise“, wenn er im Kern stimmt, aber etwas fehlt oder ungenau ist. „nein“, wenn er einen Fehler enthält.
- rueckmeldung: Bei „ja“ kurz bestätigen, was gut war. Bei „teilweise“ oder „nein“ sagen, WO ungefähr der Fehler steckt oder was fehlt – aber nicht, wie die richtige Zeile lautet.
- fertig: true nur, wenn mit diesem Schritt das Endergebnis der ganzen Aufgabe dasteht UND es richtig ist.

${DATEN_REGEL}`;

const TIPP_SYSTEM = `${GRUND}

Jetzt: Gib EINEN Tipp für den nächsten Schritt nach den bisherigen Schritten. Die Stufe steht in <tipp_stufe>:
1 = allgemein: welche Idee, Regel oder Formel jetzt hilft – ohne konkrete Rechnung.
2 = konkreter: welche Umformung bzw. welcher Rechenschritt als Nächstes dran ist.
3 = sehr konkret: wie der nächste Schritt aufgebaut ist – aber ohne sein Ergebnis hinzuschreiben.
Steht in <angefangen> eine halb fertige Zeile, beziehe dich darauf.
- tipp: der Tipp (höchstens 2 kurze Sätze), nie die ganze Lösung.

${DATEN_REGEL}`;

/** wie datenText (lib/ki-sicher.ts), dazu die eigenen Markierungen dieser Prompts */
function datenText(text: string): string {
  return datenTextAllgemein(text).replace(/<\s*(\/?)\s*(aufgabe|bisherige_schritte|neuer_schritt|tipp_stufe|angefangen)\b/gi, (_, schraeg: string, name: string) => `‹${schraeg}${name}`);
}

type Anfrage = { aufgabe: string; referenz: SchrittReferenz | null; schritte: string[] };

/** Eingaben prüfen und die Aufgabe auflösen (bei einer Referenz am Server, sonst der getippte Text) */
async function vorbereiten(roh: unknown) {
  const r = (roh ?? {}) as Record<string, unknown>;
  const referenz = r.referenz ? referenzLesen(r.referenz as Record<string, unknown>) : null;
  const schritte = pruefeTexte(r.schritte ?? [], "schritte", MAX_SCHRITT)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_SCHRITTE);
  const ich = await nutzerPflicht();
  if (!(await schalterAn("schritt_loesen", ich))) return { fehler: ABGESCHALTET_TEXT } as const;
  if (r.referenz && !referenz) return { fehler: "Diese Aufgabe gibt es nicht mehr oder du kannst sie gerade nicht sehen." } as const;
  let aufgabe = pruefeText(r.aufgabe ?? "", "aufgabe", MAX_AUFGABE).trim();
  let loesung: string | null = null;
  let ergebnis: string | null = null;
  let themaId = "uebung/schritte";
  if (referenz) {
    const a = await aufgabeLaden(ich, referenz);
    if (!a) return { fehler: "Diese Aufgabe gibt es nicht mehr oder du kannst sie gerade nicht sehen." } as const;
    aufgabe = a.angabe;
    loesung = a.loesung;
    ergebnis = a.ergebnis;
    if (a.themaId) themaId = a.themaId;
  }
  if (aufgabe.length < 3) return { fehler: "Schreib zuerst die Aufgabe hin." } as const;
  return { ich, anfrage: { aufgabe, referenz, schritte } satisfies Anfrage, loesung, ergebnis, themaId } as const;
}

/** KI-Teil: Sperren, Bremse, Tagesfrage buchen – dann die Anfrage */
async function kiFragen<T extends z.ZodType>(
  ich: Awaited<ReturnType<typeof nutzerPflicht>>,
  themaId: string,
  system: string,
  inhalt: string,
  schema: T,
): Promise<{ ok: true; daten: z.infer<T> } | { ok: false; text: string }> {
  const sperre = await kiSperre(ich);
  if (sperre) return { ok: false, text: sperre.text };
  const e = await tutorEinstellungenLesen();
  const warten = bremse("schrittLoesen", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const buchung = await frageBuchen(ich.id, themaId);
  if (!buchung.erlaubt) return { ok: false, text: buchung.grund ?? `Du hast heute schon alle ${buchung.limit} KI-Fragen gestellt – morgen geht es weiter. Probier den nächsten Schritt einfach selbst!` };
  try {
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 45_000 });
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 800,
        system,
        messages: [{ role: "user", content: inhalt }],
        output_config: { effort: "low", format: zodOutputFormat(schema) },
      })
      .finalMessage();
    await frageTokens(buchung.id, r.usage);
    if (r.stop_reason === "refusal") return { ok: false, text: "Dazu kann die KI leider nichts sagen." };
    const g = schema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success) throw new Error("Antwort der KI unvollständig");
    return { ok: true, daten: g.data };
  } catch (err) {
    await frageStornieren(buchung.id);
    console.error("[schritt-loesen]", err);
    return { ok: false, text: "Die KI ist gerade nicht erreichbar. Versuch es gleich nochmal." };
  }
}

function anfrageText(a: Anfrage, loesung: string | null): string {
  const bisher = a.schritte.length ? a.schritte.map((s, i) => `${i + 1}. ${datenText(s)}`).join("\n") : "(noch keine)";
  return [
    `<aufgabe>\n${datenText(a.aufgabe)}\n</aufgabe>`,
    loesung ? `<musterloesung nur_fuer_dich="ja">\n${datenText(loesung)}\n</musterloesung>` : "",
    `<bisherige_schritte>\n${bisher}\n</bisherige_schritte>`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Was nie in einer Antwort stehen darf: Endergebnis (von der KI und, falls bekannt, vom Server) und eine kurze Musterlösung */
function verbote(endergebnis: string, v: { ergebnis: string | null; loesung: string | null }): (string | null)[] {
  return [endergebnis, v.ergebnis, v.loesung && v.loesung.length <= 60 ? v.loesung : null];
}

export type PruefErgebnis = { ok: boolean; text: string; stimmt?: Stimmt; fertig?: boolean };

/** Einen neuen Schritt prüfen lassen */
export async function schrittPruefen(roh: { aufgabe: string; referenz: SchrittReferenz | null; schritte: string[]; neu: string }): Promise<PruefErgebnis> {
  const neu = pruefeText(roh?.neu ?? "", "neu", MAX_SCHRITT).trim();
  if (!neu) return { ok: false, text: "Schreib zuerst deinen nächsten Schritt hin." };
  const v = await vorbereiten(roh);
  if ("fehler" in v) return { ok: false, text: v.fehler ?? ABGESCHALTET_TEXT };
  if (v.anfrage.schritte.length >= MAX_SCHRITTE) return { ok: false, text: "Das sind schon sehr viele Schritte. Fang die Aufgabe am besten nochmal neu an." };
  const r = await kiFragen(v.ich, v.themaId, PRUEF_SYSTEM, `${anfrageText(v.anfrage, v.loesung)}\n\n<neuer_schritt>\n${datenText(neu)}\n</neuer_schritt>`, pruefSchema);
  if (!r.ok) return r;
  const d = r.daten;
  const eigene = [...v.anfrage.schritte, neu];
  const text = ohneLoesung(d.rueckmeldung.trim(), verbote(d.endergebnis, v), eigene).slice(0, 600) || (d.stimmt === "ja" ? "Passt!" : "Schau dir diesen Schritt nochmal genau an.");
  return { ok: true, stimmt: d.stimmt, fertig: d.stimmt === "ja" && d.fertig, text };
}

/** Tipp für den nächsten Schritt: Stufe 1 (allgemein) bis 3 (sehr konkret) */
export async function tippHolen(roh: { aufgabe: string; referenz: SchrittReferenz | null; schritte: string[]; stufe: number; angefangen?: string }): Promise<{ ok: boolean; text: string; stufe?: number }> {
  const stufe = Math.min(MAX_TIPP_STUFE, Math.max(1, pruefeZahl(roh?.stufe ?? 1, "stufe")));
  const angefangen = pruefeText(roh?.angefangen ?? "", "angefangen", MAX_SCHRITT).trim();
  const v = await vorbereiten(roh);
  if ("fehler" in v) return { ok: false, text: v.fehler ?? ABGESCHALTET_TEXT };
  const inhalt = `${anfrageText(v.anfrage, v.loesung)}${angefangen ? `\n\n<angefangen>\n${datenText(angefangen)}\n</angefangen>` : ""}\n\n<tipp_stufe>${stufe}</tipp_stufe>`;
  const r = await kiFragen(v.ich, v.themaId, TIPP_SYSTEM, inhalt, tippSchema);
  if (!r.ok) return r;
  const eigene = [...v.anfrage.schritte, angefangen];
  const text = ohneLoesung(r.daten.tipp.trim(), verbote(r.daten.endergebnis, v), eigene).slice(0, 600);
  return text ? { ok: true, stufe, text } : { ok: false, text: "Gerade fällt der KI kein Tipp ein. Probier es gleich nochmal." };
}

/** Für den Knopf an Übungen (components/schritt-loesen): ist die Funktion für die angemeldete Person an? */
export async function schrittLoesenSichtbar(): Promise<boolean> {
  const ich = await nutzerLesen();
  return Boolean(ich && !ich.ansichtVon && (await schalterAn("schritt_loesen", ich)));
}
