/**
 * Das Admin-Menü: links die Dinge der Schule (Fächer, Klassen, Kurse, Personen, Prüfungen, Postfach),
 * unten die Technik („Einstellungen“). Bereiche mit mehreren Seiten zeigen oben Tabs.
 * Wird von der Seitenleiste (Client) und vom Kopf der Admin-Seiten benutzt.
 */

export type AdminZaehler = "postfach" | "anfragen" | "mitschriften" | "wuensche" | "vorschlaege";
export type AdminSeite = { href: string; name: string; zaehler?: AdminZaehler };
export type AdminBereich = { name: string; href: string; seiten: AdminSeite[]; zaehler?: AdminZaehler; unten?: boolean };

export const ADMIN_BEREICHE: AdminBereich[] = [
  { name: "Übersicht", href: "/admin", seiten: [{ href: "/admin", name: "Übersicht" }] },
  {
    name: "Fächer",
    href: "/admin/faecher",
    seiten: [
      { href: "/admin/faecher", name: "Alle Fächer" },
      { href: "/admin/hochladen", name: "Stoff hochladen" },
      { href: "/admin/stoff", name: "Alle Themen" },
    ],
  },
  { name: "Klassen", href: "/admin/klassen", seiten: [{ href: "/admin/klassen", name: "Klassen" }] },
  { name: "Kurse", href: "/admin/kurse", seiten: [{ href: "/admin/kurse", name: "Kurse" }] },
  {
    name: "Personen",
    href: "/admin/nutzer",
    seiten: [
      { href: "/admin/nutzer", name: "Alle Personen" },
      { href: "/admin/einladungen", name: "Einladungen & Codes" },
    ],
  },
  { name: "Prüfungen", href: "/admin/pruefungen", seiten: [{ href: "/admin/pruefungen", name: "Prüfungen" }] },
  {
    name: "Postfach",
    href: "/admin/postfach",
    zaehler: "postfach",
    seiten: [
      { href: "/admin/postfach", name: "Alles" },
      { href: "/admin/anfragen", name: "Anfragen", zaehler: "anfragen" },
      { href: "/admin/vorschlaege", name: "Vorschläge", zaehler: "vorschlaege" },
      { href: "/admin/mitschriften", name: "Mitschriften", zaehler: "mitschriften" },
      { href: "/admin/wuensche", name: "Wünsche", zaehler: "wuensche" },
    ],
  },
  {
    name: "Einstellungen",
    href: "/admin/email",
    unten: true,
    seiten: [
      { href: "/admin/email", name: "E-Mail" },
      { href: "/admin/ki", name: "KI" },
      { href: "/admin/material", name: "Material & Videos" },
      { href: "/admin/system", name: "Zustand & Backup" },
      { href: "/admin/jobs", name: "Hintergrund" },
      { href: "/admin/updates", name: "Updates" },
      { href: "/admin/ueberwachung", name: "Überwachung" },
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
