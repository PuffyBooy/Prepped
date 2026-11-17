/**
 * Das Admin-Menü: vier Gruppen, jede Seite genau einmal.
 * Wird von der Seitenleiste (Client) und vom Kopf der Admin-Seiten benutzt.
 */

export type AdminSeite = { href: string; name: string; zaehler?: AdminZaehler };
export type AdminGruppe = { name: string; seiten: AdminSeite[] };
export type AdminZaehler = "anfragen" | "mitschriften" | "wuensche" | "vorschlaege";

export const ADMIN_MENUE: AdminGruppe[] = [
  {
    name: "Überblick",
    seiten: [
      { href: "/admin", name: "Start" },
      { href: "/admin/nutzung", name: "Nutzung & Besucher" },
      { href: "/admin/anfragen", name: "Anfragen von Schulen", zaehler: "anfragen" },
      { href: "/admin/protokoll", name: "Protokoll" },
    ],
  },
  {
    name: "Stoff",
    seiten: [
      { href: "/admin/hochladen", name: "Stoff hochladen" },
      { href: "/admin/themen", name: "Fächer & Themen" },
      { href: "/admin/stoff", name: "Zuordnung & Stufen" },
      { href: "/admin/vorschlaege", name: "Vorschläge freigeben", zaehler: "vorschlaege" },
      { href: "/admin/mitschriften", name: "Mitschriften", zaehler: "mitschriften" },
      { href: "/admin/wuensche", name: "Wünsche", zaehler: "wuensche" },
    ],
  },
  {
    name: "Schule",
    seiten: [
      { href: "/admin/klassen", name: "Klassen & Kurse" },
      { href: "/admin/nutzer", name: "Nutzer" },
      { href: "/admin/einladungen", name: "Einladungen & Codes" },
      { href: "/admin/pruefungen", name: "Prüfungen" },
    ],
  },
  {
    name: "System",
    seiten: [
      { href: "/admin/system", name: "Zustand & Backup" },
      { href: "/admin/email", name: "E-Mail" },
      { href: "/admin/ki", name: "KI" },
      { href: "/admin/rechtliches", name: "Impressum & Datenschutz" },
    ],
  },
];

/** Welche Seite (und Gruppe) zu einem Pfad gehört – auch für Unterseiten wie /admin/nutzer/123 */
export function adminSeiteZu(pfad: string): { gruppe: AdminGruppe; seite: AdminSeite } | null {
  let treffer: { gruppe: AdminGruppe; seite: AdminSeite } | null = null;
  for (const gruppe of ADMIN_MENUE) {
    for (const seite of gruppe.seiten) {
      const passt = seite.href === "/admin" ? pfad === "/admin" : pfad === seite.href || pfad.startsWith(seite.href + "/");
      if (passt && (!treffer || seite.href.length > treffer.seite.href.length)) treffer = { gruppe, seite };
    }
  }
  return treffer;
}
