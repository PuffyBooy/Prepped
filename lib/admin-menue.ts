/**
 * Das Admin-Menü (Plattform-Admin), gruppiert nach Bereichen (Etappe 1):
 * Übersicht · Schulen · Inhalte · Personen · Pläne · KI · Postfach, unten die Technik (Server · System).
 * Bereiche mit mehreren Seiten zeigen oben Tabs. Wird von der Seitenleiste (Client) und vom Kopf der Admin-Seiten benutzt.
 * Was es noch nicht gibt (Verzeichnis-Import, Botschafter, Meldungen, Vorlagen & Stile …), kommt mit seiner Etappe dazu.
 * Klassen, Kurse und Prüfungen stehen bis zum Schul-Admin (Etappe 2) unter „Schulen“.
 * Etappe 3: „Pläne“ (/admin/plaene: Startphase, Pläne, Zuweisungen, Einlösecodes).
 * Etappe 2: „Schulen“ beginnt mit „Alle Schulen“ (/admin/schulen: nach aktiven Schülern, Schwelle, CSV, Schule bearbeiten).
 */

export type AdminZaehler = "postfach" | "anfragen" | "mitschriften" | "wuensche" | "vorschlaege";
export type AdminSeite = { href: string; name: string; zaehler?: AdminZaehler };
export type AdminBereich = { name: string; href: string; seiten: AdminSeite[]; zaehler?: AdminZaehler; unten?: boolean };

export const ADMIN_BEREICHE: AdminBereich[] = [
  { name: "Übersicht", href: "/admin", seiten: [{ href: "/admin", name: "Übersicht" }] },
  {
    name: "Schulen",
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
    name: "Inhalte",
    href: "/admin/faecher",
    seiten: [
      { href: "/admin/faecher", name: "Alle Fächer" },
      { href: "/admin/stoff", name: "Alle Themen" },
      { href: "/admin/hochladen", name: "Stoff hochladen" },
    ],
  },
  {
    name: "Personen",
    href: "/admin/nutzer",
    seiten: [
      { href: "/admin/nutzer", name: "Alle Personen" },
      { href: "/admin/einladungen", name: "Einladungen & Codes" },
    ],
  },
  { name: "Pläne", href: "/admin/plaene", seiten: [{ href: "/admin/plaene", name: "Pläne" }] },
  { name: "KI", href: "/admin/ki", seiten: [{ href: "/admin/ki", name: "KI" }] },
  {
    name: "Postfach",
    href: "/admin/postfach",
    zaehler: "postfach",
    seiten: [
      { href: "/admin/postfach", name: "Alles" },
      { href: "/admin/vorschlaege", name: "Vorschläge", zaehler: "vorschlaege" },
      { href: "/admin/mitschriften", name: "Mitschriften", zaehler: "mitschriften" },
      { href: "/admin/wuensche", name: "Wünsche", zaehler: "wuensche" },
    ],
  },
  {
    name: "Server",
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
    href: "/admin/email",
    unten: true,
    seiten: [
      { href: "/admin/email", name: "E-Mail" },
      { href: "/admin/material", name: "Material & Videos" },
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
