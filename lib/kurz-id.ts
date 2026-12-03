/**
 * Etappe 8: öffentliche Kurz-IDs. Jede Person, Gruppe, Schule, jedes Thema und jede Lernseite hat eine zufällige
 * Kennung aus 6 Zeichen (Spalte kurz_id, vergibt die Datenbank selbst: prepped_kurz_id() in drizzle/0054_konten.sql).
 * Angezeigt wird sie mit einem Buchstaben davor, der sagt, was es ist: P-7K2M9X (Person), G-4HQ8TW (Gruppe) …
 *
 * Zeichen: 2–9 und A–Z ohne I, L, O (31 Zeichen) → nichts zum Verwechseln, rund 887 Mio. Möglichkeiten je Art.
 * Wird es irgendwann eng, kann der Standardwert in der Datenbank auf 7 Zeichen gehen; alte IDs bleiben gültig.
 * Läuft im Browser und am Server.
 */

export const KURZ_ID_ZEICHEN = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const KURZ_ID_ARTEN = {
  P: "Person",
  G: "Gruppe",
  S: "Schule",
  T: "Thema",
  L: "Lernseite",
} as const;

export type KurzIdArt = keyof typeof KURZ_ID_ARTEN;

/** „7K2M9X“ + „P“ → „P-7K2M9X“ */
export function kurzIdAnzeigen(art: KurzIdArt, kurzId: string): string {
  return `${art}-${kurzId}`;
}

/**
 * Eingabe aus Suche oder Link lesen: „p-7k2m9x“, „P 7K2M9X“, „7k2m9x“ → { art?: "P", id: "7K2M9X" }.
 * Verwechsler werden großzügig umgedeutet (O → 0 gibt es nicht, also O/o → nichts; I/l/1 sind nie gültig).
 * null, wenn es keine Kurz-ID sein kann.
 */
export function kurzIdLesen(roh: string): { art?: KurzIdArt; id: string } | null {
  const t = roh.trim().toUpperCase().replace(/\s+/g, "");
  const m = /^(?:([PGSTL])-?)?([0-9A-Z]{6,7})$/.exec(t);
  if (!m) return null;
  const id = m[2];
  for (const z of id) if (!KURZ_ID_ZEICHEN.includes(z)) return null;
  // Ohne Vorsatz auch ganz ohne Ziffer (rund jede sechste ID hat keine): Aufrufer verknüpfen das mit „oder“ (Suche) oder
  // verlangen einen genauen Treffer (Personenkarte), ein gewöhnliches Wort schadet also nicht
  return { art: (m[1] as KurzIdArt | undefined) ?? undefined, id };
}

/** Name für Links: „Physik für Träumer 7A“ → „physik-fuer-traeumer-7a“ (max. 40 Zeichen) */
export function linkName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "") || "gruppe"
  );
}

/** Gruppen-Link: /gruppen/physik-fuer-traeumer-7a-k2m9wr (der Name vorne ist nur zum Lesen, die ID hinten zählt) */
export function gruppenPfad(g: { name: string; kurzId: string }): string {
  return `/gruppen/${linkName(g.name)}-${g.kurzId.toLowerCase()}`;
}

/** Aus „physik-fuer-traeumer-7a-k2m9wr“ (oder „12“ für alte Links) die Kurz-ID bzw. alte Zahl holen */
export function gruppenPfadLesen(teil: string): { kurzId: string } | { altId: number } | null {
  if (/^\d+$/.test(teil)) return { altId: Number(teil) };
  const m = /(?:^|-)([0-9a-z]{6,7})$/i.exec(teil);
  if (!m) return null;
  const id = m[1].toUpperCase();
  for (const z of id) if (!KURZ_ID_ZEICHEN.includes(z)) return null;
  return { kurzId: id };
}
