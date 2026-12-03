/**
 * Etappe 8: sortierbare Spalten in Admin-Listen (?sort=<spalte>&richtung=auf|ab), dazu components/SortierKopf.tsx.
 * Läuft im Browser und am Server.
 */

export type Richtung = "auf" | "ab";
export type Sortierung<S extends string = string> = { nach: S; richtung: Richtung };

/** ?sort= und ?richtung= lesen; Unbekanntes → Vorgabe */
export function sortierungLesen<S extends string>(sp: { sort?: string; richtung?: string }, erlaubt: readonly S[], vorgabe: Sortierung<S>): Sortierung<S> {
  const nach = (erlaubt as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as S) : vorgabe.nach;
  const richtung: Richtung = sp.richtung === "auf" || sp.richtung === "ab" ? sp.richtung : nach === vorgabe.nach ? vorgabe.richtung : "auf";
  return { nach, richtung };
}

/** Link-Adresse: gleiche Filter, neue Sortierung (Seitenzahl fällt weg) */
export function sortierLink(pfad: string, params: Record<string, string | undefined>, nach: string, richtung: Richtung): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && k !== "sort" && k !== "richtung" && k !== "seite") q.set(k, v);
  q.set("sort", nach);
  q.set("richtung", richtung);
  return `${pfad}?${q.toString()}`;
}

/** Vergleich für Listen im Speicher: null/leer immer ans Ende */
export function vergleichen(a: string | number | Date | null | undefined, b: string | number | Date | null | undefined, richtung: Richtung): number {
  const leer = (x: unknown) => x === null || x === undefined || x === "";
  if (leer(a) && leer(b)) return 0;
  if (leer(a)) return 1;
  if (leer(b)) return -1;
  const x = a instanceof Date ? a.getTime() : a!;
  const y = b instanceof Date ? b.getTime() : b!;
  const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "de", { sensitivity: "base", numeric: true });
  return richtung === "auf" ? r : -r;
}
