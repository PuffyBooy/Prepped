/**
 * Gemeinsame Schemas der Zeichnungen (Geometrie-Skizze, Diagramm): für den KI-Tutor (lib/zeichnung.ts) und die
 * Lernseiten-Bausteine „geometrie“ und „diagramm“ (lib/bloecke.ts). Die KI schickt nie SVG/HTML, nur diese Beschreibung;
 * gezeichnet wird im Browser (components/zeichnung/Zeichnungen.tsx). Texte werden gekürzt und von Steuerzeichen befreit,
 * Anzahl und Zahlen sind begrenzt. Bewusst ohne Abhängigkeit zu lib/bloecke.ts (sonst Kreis-Import).
 *
 * `schritt` (Geometrie): 0 = gleich sichtbar, 1, 2 … = erscheint erst nach „Weiter“ (Schritt-für-Schritt-Aufbau auf
 * Lernseiten; der Tutor zeigt immer alles).
 */
import { z } from "zod";

/** Text säubern: Steuer- und Richtungszeichen raus, Leerraum zusammen, auf n Zeichen kürzen */
export const sauber = (s: string, n: number) =>
  s
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
export const txt = (n: number) => z.string().max(2000).transform((s) => sauber(s, n));
export const zahl = z.number().finite().min(-10_000).max(10_000);
/** Punktname: A, B, C1, P' … */
export const pname = z.string().regex(/^[A-Za-zα-ω][A-Za-z0-9']{0,3}$/);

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

/** Schritt-für-Schritt-Aufbau (nur Lernseiten): 0 = gleich sichtbar, 1 … 12 = erscheint nach so vielen „Weiter“ */
export const schritt = z.number().int().min(0).max(12).default(0);
export const MAX_SCHRITT = 12;

export const geometrieZeichnung = z
  .object({
    typ: z.literal("geometrie"),
    titel: txt(80).default(""),
    /** eine Zeile über der Skizze, z. B. die Angabe */
    notiz: txt(120).default(""),
    punkte: z.array(z.object({ name: pname, x: zahl, y: zahl, zeigen: z.boolean().default(true), schritt })).min(2).max(16),
    strecken: z.array(z.object({ von: pname, bis: pname, label: txt(24).default(""), gestrichelt: z.boolean().default(false), schritt })).max(24).default([]),
    polygone: z.array(z.object({ ecken: z.array(pname).min(3).max(8), gefuellt: z.boolean().default(true), schritt })).max(4).default([]),
    rechte_winkel: z.array(z.object({ scheitel: pname, a: pname, b: pname, schritt })).max(6).default([]),
    winkel: z.array(z.object({ scheitel: pname, a: pname, b: pname, label: txt(16).default(""), schritt })).max(6).default([]),
    kreise: z.array(z.object({ mitte: pname, radius: z.number().positive().max(10_000), label: txt(24).default(""), schritt })).max(3).default([]),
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

export const DIAGRAMM_ARTEN = ["balken", "kreis", "zeitstrahl", "ablauf", "zahlenstrahl"] as const;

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

export type GeometrieZeichnung = z.output<typeof geometrieZeichnung>;
export type DiagrammZeichnung = z.output<typeof diagrammZeichnung>;
