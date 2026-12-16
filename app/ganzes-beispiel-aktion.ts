"use server";
/**
 * „Ganzes Beispiel durchrechnen“ (Schalter ganzes_beispiel): Die KI erstellt EIN typisches Beispiel zum Thema einer
 * Lernseite (Schularbeit-/Matura-Niveau, österreichischer Lehrplan) und rechnet bzw. löst es vollständig vor:
 * Angabe, 3–8 Schritte (was man tut + „Warum?“), Ergebnis, „Darauf achten“, ähnliche Aufgabe „Jetzt du“.
 *
 * Fach, Thema und Seiteninhalt lädt der Server selbst über die Bereich-Id „fach/thema/bereich“ – mit derselben
 * Zugriffsprüfung wie die Lernseite (inhaltOptionen + bereichLesen). Aus dem Browser kommen nur ein kurzer
 * Abschnitt-Text (`kontext`, ≤ MAX_KONTEXT) und die Angabe des vorigen Beispiels (`bisher`), beide als markierte Daten.
 * Jede Anfrage zählt als Tutor-Frage (frageBuchen); gespeichert wird nichts.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { pruefeText } from "@/lib/eingaben";
import { MAX_BISHER, MAX_KONTEXT, MAX_SCHRITTE, MIN_SCHRITTE, kontextKuerzen, type BeispielAntwort } from "@/lib/ganzes-beispiel";
import { bereichTextLesen } from "@/lib/inhalt-text";
import { bereichLesen, fachLesen } from "@/lib/inhalte";
import { KRISEN_REGEL_KURZ } from "@/lib/ki-krise";
import { DATEN_REGEL, datenAttribut, datenText as datenTextAllgemein } from "@/lib/ki-sicher";
import { schalterAn } from "@/lib/schalter";
import { kiFuerSchuleErlaubt } from "@/lib/schul-verwaltung";
import { kiSperre } from "@/lib/schritt-loesen-server";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { inhaltOptionen } from "@/lib/zugang";

/** So viel Seiteninhalt geht höchstens an die KI (reicht für Thema und Niveau, hält die Anfrage klein) */
const MAX_SEITE = 12_000;

const schema = z.object({
  titel: z.string(),
  angabe: z.string(),
  schritte: z.array(z.object({ tun: z.string(), warum: z.string() })),
  ergebnis: z.string(),
  achtung: z.string(),
  jetzt_du: z.string(),
});

// „ein ganzes Beispiel Schritt für Schritt VORZURECHNEN“ ist zugleich die Markierung für den Test-Server (tests/e2e/mock.js, P212)
const SYSTEM = (sprache: "de" | "en") => `Du hilfst Schülerinnen und Schülern (Österreich, AHS/BHS, Unterstufe bis Matura), indem du ihnen ein ganzes Beispiel Schritt für Schritt VORZURECHNEN bzw. vorzuzeigen.
Du bekommst Fach, Thema und Titel einer Lernseite, ihren Inhalt (<seite>) und manchmal einen bestimmten Abschnitt (<abschnitt>), zu dem das Beispiel passen soll. Steht in <bisher> ein früheres Beispiel, mach ein ANDERES (andere Zahlen, anderer Fall).

Erstelle GENAU EIN typisches Beispiel, wie es in einer Schularbeit oder bei der Matura (österreichischer Lehrplan) kommen könnte – passend zum Fach, zum Thema und zum Niveau der Seite (bzw. des Abschnitts) – und löse es vollständig vor:
- titel: sehr kurz, worum es geht (höchstens 6 Wörter).
- angabe: die vollständige Aufgabenstellung, so wie sie auf dem Blatt stünde (mit allen Zahlen bzw. dem nötigen Text; kurze Texte/Quellen direkt einbauen, höchstens ca. 8 Zeilen).
- schritte: 3 bis 8 Schritte in sinnvoller Reihenfolge. Je Schritt:
  - tun: was man in diesem Schritt macht – kurz, als Rechnung/Formel oder als ein, zwei Sätze. Formeln immer mit $…$ (KaTeX), z. B. $2x + 3 = 11 \\Rightarrow 2x = 8$.
  - warum: warum man das so macht, in 1–2 kurzen Sätzen.
- ergebnis: das Endergebnis bzw. die fertige Lösung, kurz (bei Textaufgaben: die fertige Antwort/der fertige Absatz in Kurzform).
- achtung: der häufigste Fehler bei so einer Aufgabe, in 1 Satz.
- jetzt_du: eine ähnliche, neue Aufgabe zum Selbst-Probieren (ohne Lösung), vollständig angegeben.
Das gilt für ALLE Fächer: In Mathematik, Physik, Chemie wird gerechnet. In Deutsch z. B. eine Textanalyse oder Erörterung Absatz für Absatz, in Geschichte eine Quellenarbeit (Quelle einordnen, beschreiben, analysieren, beurteilen), in Englisch oder anderen Sprachen z. B. ein Writing-Absatz oder eine Grammatik-Aufgabe – Schritt für Schritt vorgezeigt.
- Stimmen muss alles: Rechne jeden Schritt sorgfältig nach. Erfinde keine Fakten; bei Geschichte/Geografie nur gesicherte Fakten.
- ${sprache === "en" ? "Schreib die Texte auf Englisch (in Sprachfächern die Aufgabe in der Zielsprache)." : "Schreib die Texte auf Deutsch (in Sprachfächern die Aufgabe in der Zielsprache, die Erklärungen auf Deutsch)."} Sprich die Person mit „du“ an, freundlich und klar. Kein HTML, keine Links.
- ${KRISEN_REGEL_KURZ} Das schreibst du dann in angabe und lässt die Schritte leer.

${DATEN_REGEL}`;

/** wie datenText (lib/ki-sicher.ts), dazu die eigenen Markierungen dieses Prompts */
function datenText(text: string): string {
  return datenTextAllgemein(text).replace(/<\s*(\/?)\s*(abschnitt|bisher|seite)\b/gi, (_, schraeg: string, name: string) => `‹${schraeg}${name}`);
}

const ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;

/** Ein Beispiel zur Lernseite `bereichId` („fach/thema/bereich“) erstellen lassen – optional zu einem Abschnitt */
export async function ganzesBeispielErstellen(roh: { bereichId: string; kontext?: string; bisher?: string }): Promise<BeispielAntwort> {
  const bereichId = pruefeText(roh?.bereichId ?? "", "bereich", 200);
  // etwas Luft für Steuerzeichen/Zeilenenden; danach selbst kürzen
  const kontext = kontextKuerzen(pruefeText(roh?.kontext ?? "", "kontext", MAX_KONTEXT + 200));
  const bisher = pruefeText(roh?.bisher ?? "", "bisher", MAX_BISHER * 4).trim().slice(0, MAX_BISHER);
  const ich = await nutzerPflicht();
  if (!(await schalterAn("ganzes_beispiel", ich))) return { ok: false, art: "aus" };
  if (ich.demo) return { ok: false, art: "ansicht" };
  if (!ID.test(bereichId)) return { ok: false, art: "seite" };

  // Seite laden – nur, wenn die Person sie sehen darf (wie app/[fach]/[thema]/[bereich]/page.tsx)
  const [fachSlug, themaSlug, bereichSlug] = bereichId.split("/");
  const [fach, optionen] = await Promise.all([fachLesen(fachSlug), inhaltOptionen(ich)]);
  const gefunden = fach ? await bereichLesen(fach.slug, themaSlug, bereichSlug, optionen) : null;
  if (!fach || !gefunden) return { ok: false, art: "seite" };

  // Sperren wie bei „Schritt für Schritt lösen“: Ansicht, Tutor-Schalter, Einwilligung, Kinderschutz, Key; dazu die Schule
  const sperre = await kiSperre(ich);
  if (sperre) return { ok: false, art: sperre.art, text: sperre.text };
  if (ich.rolle !== "admin" && !(await kiFuerSchuleErlaubt(ich.id))) return { ok: false, art: "schule" };
  const warten = bremse("ganzesBeispiel", ich.id);
  if (warten) return { ok: false, art: "bremse", text: warteText(warten) };

  const seite = (await bereichTextLesen(gefunden.bereich).catch(() => "")).slice(0, MAX_SEITE);
  const sprache = await spracheAktuell();
  const inhalt = [
    `<lernseite fach="${datenAttribut(fach.name)}" thema="${datenAttribut(gefunden.thema.titel)}" titel="${datenAttribut(gefunden.bereich.titel)}" />`,
    `<seite>\n${datenText(seite || "(kein Text)")}\n</seite>`,
    kontext ? `<abschnitt>\n${datenText(kontext)}\n</abschnitt>` : "",
    bisher ? `<bisher>\n${datenText(bisher)}\n</bisher>` : "",
    kontext ? "Erstelle das Beispiel passend zu diesem Abschnitt." : "Erstelle ein typisches Beispiel zum Thema dieser Seite.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const e = await tutorEinstellungenLesen();
  const buchung = await frageBuchen(ich.id, gefunden.bereich.id);
  if (!buchung.erlaubt) return { ok: false, art: "limit", text: buchung.grund };
  try {
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 90_000 });
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 3000,
        system: SYSTEM(sprache === "en" ? "en" : "de"),
        messages: [{ role: "user", content: inhalt }],
        output_config: { effort: "low", format: zodOutputFormat(schema) },
      })
      .finalMessage();
    await frageTokens(buchung.id, r.usage);
    if (r.stop_reason === "refusal") return { ok: false, art: "ki" };
    const g = schema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success) throw new Error("Antwort der KI unvollständig");
    const d = g.data;
    const kurz = (s: string, max: number) => s.trim().slice(0, max);
    const schritte = d.schritte
      .map((s) => ({ tun: kurz(s.tun, 900), warum: kurz(s.warum, 500) }))
      .filter((s) => s.tun)
      .slice(0, MAX_SCHRITTE);
    const angabe = kurz(d.angabe, 2500);
    if (!angabe) throw new Error("Antwort der KI ohne Angabe");
    // Krisen-Antwort (Schritte leer) wird trotzdem gezeigt – dann eben nur der Text
    if (schritte.length > 0 && schritte.length < MIN_SCHRITTE) console.warn("[ganzes-beispiel] nur", schritte.length, "Schritte");
    return {
      ok: true,
      beispiel: { titel: kurz(d.titel, 120), angabe, schritte, ergebnis: kurz(d.ergebnis, 900), achtung: kurz(d.achtung, 400), jetztDu: kurz(d.jetzt_du, 1500) },
    };
  } catch (err) {
    await frageStornieren(buchung.id);
    console.error("[ganzes-beispiel]", err);
    return { ok: false, art: "ki" };
  }
}
