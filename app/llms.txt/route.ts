import { headers } from "next/headers";
import { ARTIKEL, ARTIKEL_EN } from "@/lib/ratgeber";
import { link } from "@/lib/sprache";
import { BESCHREIBUNG, basis, gesperrt, hostAus } from "@/lib/suchmaschinen";
import { KONTAKT_MAIL } from "@/lib/kontakt";

/**
 * /llms.txt (Vorschlag llmstxt.org): kurze Übersicht in Markdown für KI-Suchen wie ChatGPT, Perplexity oder Claude –
 * was Prepped ist und welche öffentlichen Seiten es gibt. Nur öffentliche Seiten, nichts aus der App.
 * Auf gesperrten Adressen (Schul-Installation, Testsysteme, SUCHMASCHINEN=aus) gibt es die Datei nicht.
 * Ohne Login abrufbar: steht im Matcher-Ausschluss von proxy.ts.
 */
export const dynamic = "force-dynamic";

const SEITEN: [string, string, string][] = [
  ["/funktionen", "Funktionen", "Lernseiten, Lernkarten, Übungen mit neuen Zahlen, Probetest mit Note, KI-Tutor, Checkliste, Gruppen"],
  ["/so-funktionierts", "So funktioniert's", "vom Foto aus dem Heft bis zur Schularbeit"],
  ["/preise", "Preise", "Gratis-Plan, Plus und Angebote für Schulen"],
  ["/fuer-schulen", "Für Schulen", "für Lehrkräfte, Schulen und Schulträger"],
  ["/fuer-eltern", "Für Eltern", "was Prepped ist, was der KI-Tutor darf, Zustimmung unter 14, Daten und Kosten"],
  ["/notenrechner", "Notenrechner", "Punkte der Schularbeit in eine Note von 1 bis 5 umrechnen, ohne Konto"],
  ["/faq", "Häufige Fragen", "Kosten, KI-Tutor, Datenschutz, Fragen von Eltern"],
  ["/hilfe", "Hilfe", "Anleitungen zu allen Funktionen"],
  ["/schulen", "Schulen", "Schulverzeichnis Österreich"],
];

export async function GET() {
  if (gesperrt(hostAus(await headers()))) return new Response("Nicht gefunden", { status: 404 });
  const url = basis();
  const zeile = (pfad: string, titel: string, text: string) => `- [${titel}](${url}${pfad}): ${text}`;
  const text = [
    "# Prepped",
    "",
    `> ${BESCHREIBUNG}`,
    "",
    "Prepped ist eine Web-App für Schüler:innen und Lehrkräfte in Österreich. Man lädt Fotos von Heft, Tafel oder Arbeitsblatt hoch (auch PDF, Word, GoodNotes); Prepped macht daraus Lernseite, Lernkarten und Übungen. Dazu gibt es eine Checkliste für jede Schularbeit, Probetests mit Note und einen KI-Tutor, der Tipps gibt statt fertiger Lösungen. Läuft im Browser, ohne App aus dem Store. Sprache: Deutsch (Österreich).",
    "",
    "## Seiten",
    "",
    ...SEITEN.map(([p, t, x]) => zeile(p, t, x)),
    "",
    "## Ratgeber: Lern-Tipps",
    "",
    zeile("/ratgeber/matura-countdown", "Matura 2027: Termine und Countdown", "alle amtlichen Termine der Matura 2027 in Österreich (Haupttermin, Kompensation, Herbst- und Wintertermin) mit Tagen bis zur nächsten Klausur"),
    ...ARTIKEL.filter((a) => a.art === "ratgeber").map((a) => zeile(`/ratgeber/${a.slug}`, a.titel, a.beschreibung)),
    "",
    "## Ratgeber: nach Fach",
    "",
    ...ARTIKEL.filter((a) => a.art === "fach").map((a) => zeile(`/ratgeber/${a.slug}`, a.titel, a.beschreibung)),
    "",
    // englische Ratgeber-Artikel (lib/ratgeber/en): eigene Texte, keine Übersetzungen
    "## Guides (English)",
    "",
    ...ARTIKEL_EN.map((a) => zeile(link("en", `/ratgeber/${a.slug}`), a.titel, a.beschreibung)),
    "",
    "## Optional",
    "",
    zeile("/ueber-uns", "Über uns", "wer Prepped baut und was uns wichtig ist"),
    zeile("/fuer-firmen", "Zusammenarbeit & Sponsoring", "eine Schule unterstützen oder zusammenarbeiten, ohne Werbung in der App"),
    zeile("/presse", "Presse", "Kurzbeschreibung, Logos, Pressekontakt"),
    zeile("/impressum", "Impressum", "Betreiber"),
    zeile("/datenschutz", "Datenschutz", "Datenschutzerklärung"),
    `- Kontakt: ${KONTAKT_MAIL}`,
    "",
  ].join("\n");
  return new Response(text, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
