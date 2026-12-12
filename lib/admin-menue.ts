/**
 * Das Admin-Menü (Plattform-Admin), gruppiert nach Bereichen (Etappe 1):
 * Übersicht · Schulen · Inhalte · Personen · Pläne · KI · Postfach, unten die Technik (Server · System).
 * Bereiche mit mehreren Seiten zeigen oben Tabs. Wird von der Seitenleiste (Client) und vom Kopf der Admin-Seiten benutzt.
 * Was es noch nicht gibt (Verzeichnis-Import, Botschafter, Vorlagen & Stile …), kommt mit seiner Etappe dazu.
 * Klassen, Kurse und Prüfungen stehen bis zum Schul-Admin (Etappe 2) unter „Schulen“.
 * Etappe 3: „Pläne“ (/admin/plaene: Startphase, Pläne, Zuweisungen, Einlösecodes).
 * Etappe 2: „Schulen“ beginnt mit „Alle Schulen“ (/admin/schulen: nach aktiven Schülern, Schwelle, CSV, Schule bearbeiten).
 * Etappe 3c (Admin-Zentrale): Reihenfolge nach Wichtigkeit bei vielen Schulen – Lernstoff rückt nach unten.
 *   Personen + „Tester & Schalter“, Postfach + „Feedback“, neuer Bereich „Medien“ (Medienablage + Einstellungen,
 *   ersetzt „System → Material & Videos“), Protokoll filterbar nach Schule/Person.
 * Etappe 4: Postfach + „Meldungen“ (Fehler melden auf Lernseiten, Vorprüfung des Schüler-Uploads).
 * Aktives Feedback: Postfach + „Umfragen“ (Auswertung der kurzen Fragen, Stellen an/aus).
 * Selbst bauen: Inhalte + „Von Schüler:innen“ (/admin/schueler-stoff: selbst gebaute Lernseiten für alle oder die Klasse
 *   freigeben oder löschen, lib/schueler-stoff-admin.ts).
 * Etappe 6: jeder Bereich hat ein Strich-Icon (components/Ikon.tsx) – Seitenleiste und Admin-Blatt am Handy.
 */
import type { IkonName } from "@/components/Ikon";

export type AdminZaehler = "postfach" | "anfragen" | "mitschriften" | "wuensche" | "vorschlaege" | "feedback" | "meldungen" | "schuelerStoff";
export type AdminSeite = { href: string; name: string; zaehler?: AdminZaehler };
export type AdminBereich = { name: string; href: string; symbol: IkonName; seiten: AdminSeite[]; zaehler?: AdminZaehler; unten?: boolean };

export const ADMIN_BEREICHE: AdminBereich[] = [
  { name: "Übersicht", symbol: "uebersicht", href: "/admin", seiten: [{ href: "/admin", name: "Übersicht" }] },
  {
    name: "Schulen",
    symbol: "schule",
    href: "/admin/schulen",
    zaehler: "anfragen",
    seiten: [
      { href: "/admin/schulen", name: "Alle Schulen" },
      { href: "/admin/klassen", name: "Klassen" },
      { href: "/admin/kurse", name: "Kurse" },
      { href: "/admin/pruefungen", name: "Prüfungen" },
      { href: "/admin/anfragen", name: "Anfragen", zaehler: "anfragen" },
    ],
  },
  {
    name: "Personen",
    symbol: "personen",
    href: "/admin/nutzer",
    seiten: [
      { href: "/admin/nutzer", name: "Alle Personen" },
      { href: "/admin/namen", name: "Namen prüfen" },
      { href: "/admin/einladungen", name: "Einladungen & Codes" },
      { href: "/admin/einladungslinks", name: "Einladungslinks" },
      { href: "/admin/einladungslinks/programm", name: "Einladungs-Programm" },
      { href: "/admin/tester", name: "Tester & Schalter" },
    ],
  },
  { name: "Pläne", symbol: "stern", href: "/admin/plaene", seiten: [{ href: "/admin/plaene", name: "Pläne" }] },
  {
    name: "Postfach",
    symbol: "postfach",
    href: "/admin/postfach",
    zaehler: "postfach",
    seiten: [
      { href: "/admin/postfach", name: "Alles" },
      { href: "/admin/vorschlaege", name: "Vorschläge", zaehler: "vorschlaege" },
      { href: "/admin/mitschriften", name: "Mitschriften", zaehler: "mitschriften" },
      { href: "/admin/wuensche", name: "Wünsche", zaehler: "wuensche" },
      { href: "/admin/feedback", name: "Feedback", zaehler: "feedback" },
      { href: "/admin/umfragen", name: "Umfragen" },
      { href: "/admin/meldungen", name: "Meldungen", zaehler: "meldungen" },
    ],
  },
  { name: "KI", symbol: "ki", href: "/admin/ki", seiten: [{ href: "/admin/ki", name: "KI" }] },
  {
    name: "Inhalte",
    symbol: "faecher",
    href: "/admin/faecher",
    seiten: [
      { href: "/admin/faecher", name: "Alle Fächer" },
      { href: "/admin/stoff", name: "Alle Themen" },
      { href: "/admin/hochladen", name: "Stoff hochladen" },
      { href: "/admin/schueler-stoff", name: "Von Schüler:innen", zaehler: "schuelerStoff" },
    ],
  },
  {
    name: "Medien",
    symbol: "bild",
    href: "/admin/medien",
    seiten: [
      { href: "/admin/medien", name: "Medienablage" },
      { href: "/admin/material", name: "Einstellungen" },
    ],
  },
  {
    name: "Server",
    symbol: "server",
    href: "/admin/system",
    unten: true,
    seiten: [
      { href: "/admin/system", name: "Zustand & Backup" },
      { href: "/admin/jobs", name: "Hintergrund" },
      { href: "/admin/updates", name: "Updates" },
      { href: "/admin/ueberwachung", name: "Überwachung" },
    ],
  },
  {
    name: "System",
    symbol: "einstellungen",
    href: "/admin/email",
    unten: true,
    seiten: [
      { href: "/admin/email", name: "E-Mail" },
      { href: "/admin/sicherheit", name: "Sicherheit" },
      { href: "/admin/rechtliches", name: "Impressum & Datenschutz" },
      { href: "/admin/nutzung", name: "Nutzung" },
      { href: "/admin/protokoll", name: "Protokoll" },
    ],
  },
];

/**
 * Welcher Bereich und welche Seite zu einem Pfad gehört – auch für Unterseiten wie /admin/klassen/15.
 * detail = true, wenn der Pfad tiefer liegt als die Seite (dann bringt die Seite ihre eigene Überschrift mit).
 */
export function adminSeiteZu(pfad: string): { bereich: AdminBereich; seite: AdminSeite; detail: boolean } | null {
  let treffer: { bereich: AdminBereich; seite: AdminSeite; detail: boolean } | null = null;
  for (const bereich of ADMIN_BEREICHE) {
    for (const seite of bereich.seiten) {
      const genau = pfad === seite.href;
      const darunter = seite.href !== "/admin" && pfad.startsWith(seite.href + "/");
      if ((genau || darunter) && (!treffer || seite.href.length > treffer.seite.href.length)) treffer = { bereich, seite, detail: !genau };
    }
  }
  return treffer;
}
