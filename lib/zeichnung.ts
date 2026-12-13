/**
 * Zeichnungen des KI-Tutors (Werkzeug „zeichnen“, lib/tutor-werkzeuge.ts): Die KI schickt NIE SVG oder HTML, sondern
 * eine kleine, streng geprüfte Beschreibung – Funktionsgraph (mit Schiebereglern), Geometrie-Skizze oder Diagramm.
 * Gezeichnet wird im Browser (components/TutorZeichnung.tsx). Texte werden gekürzt und von Steuerzeichen befreit,
 * Anzahl und Zahlen sind begrenzt. Läuft im Browser und am Server.
 */
import { z } from "zod";
import { kiBlockSaeubern } from "@/lib/bloecke";
import { diagrammZeichnung, funktionZeichnung, geometrieZeichnung, type DiagrammZeichnung, type GeometrieZeichnung } from "@/lib/zeichnung-schema";

// Schemas liegen in lib/zeichnung-schema.ts (gemeinsam mit den Lernseiten-Bausteinen „geometrie“ und „diagramm“)
export { diagrammZeichnung, funktionZeichnung, geometrieZeichnung, type DiagrammZeichnung, type GeometrieZeichnung };

export const zeichnungSchema = z.union([funktionZeichnung, geometrieZeichnung, diagrammZeichnung]);
export type Zeichnung = z.output<typeof zeichnungSchema>;
export type FunktionZeichnung = z.output<typeof funktionZeichnung>;

/** Eingabe der KI prüfen. Bei Fehlern ein kurzer Text für die KI (sie kann es nochmal versuchen). */
export function zeichnungPruefen(roh: unknown): { ok: true; z: Zeichnung } | { ok: false; fehler: string } {
  const typ = roh && typeof roh === "object" ? (roh as { typ?: unknown }).typ : undefined;
  const schema = typ === "funktion" ? funktionZeichnung : typ === "geometrie" ? geometrieZeichnung : typ === "diagramm" ? diagrammZeichnung : null;
  if (!schema) return { ok: false, fehler: "typ muss „funktion“, „geometrie“ oder „diagramm“ sein." };
  const g = schema.safeParse(roh);
  if (!g.success) return { ok: false, fehler: g.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || typ}: ${i.message}`).join("; ") };
  const zeichnung = g.data as Zeichnung;
  if (zeichnung.typ === "funktion") {
    // gleiche Prüfung wie der Baustein „Funktion“ auf Lernseiten (Terme rechenbar, Grenzen sinnvoll)
    const b = funktionAlsBlock(zeichnung);
    const s = kiBlockSaeubern(b);
    if (!s || s.typ !== "funktion" || s.terme.length !== zeichnung.terme.length) return { ok: false, fehler: "Ein Term ist nicht rechenbar oder xMin/xMax bzw. yMin/yMax passen nicht (erlaubt: Zahlen, x, Parameter mit einem Buchstaben, + - * / ^, sqrt, abs, sin, cos, tan, ln, log, pi)." };
    return { ok: true, z: { ...zeichnung, regler: s.regler, terme: s.terme.map((t) => ({ term: t.term, name: t.name || "f" })) } };
  }
  return { ok: true, z: zeichnung };
}

/** Funktionsgraph als Baustein „funktion“ (gleiche Anzeige wie auf Lernseiten) */
export function funktionAlsBlock(f: FunktionZeichnung) {
  return { id: "tutor-graph", typ: "funktion" as const, titel: f.titel, text: f.text, terme: f.terme, regler: f.regler, xMin: f.xMin, xMax: f.xMax, yMin: f.yMin, yMax: f.yMax };
}

/** Kurzbeschreibung (für den Verlauf an die KI und als Bildbeschreibung) */
export function zeichnungKurz(z: Zeichnung): string {
  if (z.typ === "funktion") return `Graph ${z.terme.map((t) => `${t.name}(x) = ${t.term}`).join("; ")}${z.regler.length ? ` mit Reglern ${z.regler.map((r) => r.name).join(", ")}` : ""}`;
  if (z.typ === "geometrie") return `Skizze ${z.titel || ""} mit Punkten ${z.punkte.map((p) => p.name).join(", ")}`.replace(/\s+/g, " ");
  const namen = { balken: "Balkendiagramm", kreis: "Kreisdiagramm", zeitstrahl: "Zeitstrahl", ablauf: "Ablauf", zahlenstrahl: "Zahlenstrahl" };
  return `${namen[z.art]}${z.titel ? ` „${z.titel}“` : ""}`;
}
