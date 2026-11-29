/**
 * Zeichnungen des KI-Tutors (Werkzeug „zeichnen“, lib/tutor-werkzeuge.ts): Die KI schickt NIE SVG oder HTML, sondern
 * eine kleine, streng geprüfte Beschreibung – Funktionsgraph (mit Schiebereglern), Geometrie-Skizze oder Diagramm.
 * Gezeichnet wird im Browser (components/TutorZeichnung.tsx). Texte werden gekürzt und von Steuerzeichen befreit,
 * Anzahl und Zahlen sind begrenzt. Läuft im Browser und am Server.
 */
import { z } from "zod";
import { kiBlockSaeubern } from "@/lib/bloecke";

/** Text säubern: Steuer- und Richtungszeichen raus, Leerraum zusammen, auf n Zeichen kürzen */
const sauber = (s: string, n: number) =>
  s
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
const txt = (n: number) => z.string().max(2000).transform((s) => sauber(s, n));
const zahl = z.number().finite().min(-10_000).max(10_000);
/** Punktname: A, B, C1, P' … */
const pname = z.string().regex(/^[A-Za-zα-ω][A-Za-z0-9']{0,3}$/);

const reglerSchema = z.object({ name: z.string().regex(/^[a-wyz]$/), min: zahl, max: zahl, schritt: z.number().positive().max(1000), start: zahl });

export const funktionZeichnung = z.object({
  typ: z.literal("funktion"),
  titel: txt(80).default(""),
  /** kurzer Satz unter dem Titel, z. B. „Zieh an k und d“ */
  text: txt(200).default(""),
  terme: z.array(z.object({ term: z.string().min(1).max(200), name: txt(12).default("f") })).min(1).max(3),
  regler: z.array(reglerSchema).max(4).default([]),
  xMin: zahl,
  xMax: zahl,
  yMin: zahl,
  yMax: zahl,
});

export const geometrieZeichnung = z
  .object({
    typ: z.literal("geometrie"),
    titel: txt(80).default(""),
    /** eine Zeile über der Skizze, z. B. die Angabe */
    notiz: txt(120).default(""),
    punkte: z.array(z.object({ name: pname, x: zahl, y: zahl, zeigen: z.boolean().default(true) })).min(2).max(16),
    strecken: z.array(z.object({ von: pname, bis: pname, label: txt(24).default(""), gestrichelt: z.boolean().default(false) })).max(24).default([]),
    polygone: z.array(z.object({ ecken: z.array(pname).min(3).max(8), gefuellt: z.boolean().default(true) })).max(4).default([]),
    rechte_winkel: z.array(z.object({ scheitel: pname, a: pname, b: pname })).max(6).default([]),
    winkel: z.array(z.object({ scheitel: pname, a: pname, b: pname, label: txt(16).default("") })).max(6).default([]),
    kreise: z.array(z.object({ mitte: pname, radius: z.number().positive().max(10_000), label: txt(24).default("") })).max(3).default([]),
    massstabsgetreu: z.boolean().default(false),
  })
  .superRefine((g, ctx) => {
    const namen = new Set(g.punkte.map((p) => p.name));
    if (namen.size !== g.punkte.length) ctx.addIssue({ code: "custom", message: "Punktnamen doppelt" });
    const alle = [
      ...g.strecken.flatMap((s) => [s.von, s.bis]),
      ...g.polygone.flatMap((p) => p.ecken),
      ...g.rechte_winkel.flatMap((w) => [w.scheitel, w.a, w.b]),
      ...g.winkel.flatMap((w) => [w.scheitel, w.a, w.b]),
      ...g.kreise.map((k) => k.mitte),
    ];
    const fehlt = alle.filter((n) => !namen.has(n));
    if (fehlt.length) ctx.addIssue({ code: "custom", message: `Unbekannte Punkte: ${[...new Set(fehlt)].join(", ")}` });
  });

const DIAGRAMM_ARTEN = ["balken", "kreis", "zeitstrahl", "ablauf", "zahlenstrahl"] as const;

export const diagrammZeichnung = z
  .object({
    typ: z.literal("diagramm"),
    art: z.enum(DIAGRAMM_ARTEN),
    titel: txt(80).default(""),
    /** balken, kreis */
    werte: z.array(z.object({ label: txt(32), wert: zahl })).max(12).default([]),
    einheit: txt(12).default(""),
    /** zeitstrahl: in zeitlicher Reihenfolge */
    ereignisse: z.array(z.object({ zeit: txt(16), text: txt(80) })).max(10).default([]),
    /** ablauf: Schritte in Reihenfolge */
    schritte: z.array(txt(80)).max(8).default([]),
    /** zahlenstrahl */
    min: zahl.optional(),
    max: zahl.optional(),
    markierungen: z.array(z.object({ wert: zahl, label: txt(16).default("") })).max(8).default([]),
    bereiche: z.array(z.object({ von: zahl, bis: zahl, von_offen: z.boolean().default(false), bis_offen: z.boolean().default(false), label: txt(24).default("") })).max(3).default([]),
  })
  .superRefine((d, ctx) => {
    const fehler = (message: string) => ctx.addIssue({ code: "custom", message });
    if (d.art === "balken" && d.werte.length < 2) fehler("balken braucht mindestens 2 werte");
    if (d.art === "kreis") {
      if (d.werte.length < 2 || d.werte.length > 8) fehler("kreis braucht 2 bis 8 werte");
      if (d.werte.some((w) => w.wert < 0) || !(d.werte.reduce((s, w) => s + w.wert, 0) > 0)) fehler("kreis: werte müssen positiv sein");
    }
    if (d.art === "zeitstrahl" && d.ereignisse.length < 2) fehler("zeitstrahl braucht mindestens 2 ereignisse");
    if (d.art === "ablauf" && d.schritte.length < 2) fehler("ablauf braucht mindestens 2 schritte");
    if (d.art === "zahlenstrahl" && !(d.min !== undefined && d.max !== undefined && d.min < d.max)) fehler("zahlenstrahl braucht min < max");
  });

export const zeichnungSchema = z.union([funktionZeichnung, geometrieZeichnung, diagrammZeichnung]);
export type Zeichnung = z.output<typeof zeichnungSchema>;
export type FunktionZeichnung = z.output<typeof funktionZeichnung>;
export type GeometrieZeichnung = z.output<typeof geometrieZeichnung>;
export type DiagrammZeichnung = z.output<typeof diagrammZeichnung>;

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
