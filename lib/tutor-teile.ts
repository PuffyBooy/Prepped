/**
 * Antworten des Tutors mit Werkzeugen (lib/tutor-werkzeuge.ts): Statt nur Text besteht eine Antwort aus Teilen in
 * ihrer Reihenfolge – Text, eine Zeile „✓ Hat deine Abgaben nachgeschaut“ und Karten (Abgabe, typische Fehler,
 * „abhaken?“). So kommen sie als NDJSON vom Server (app/api/tutor/route.ts) und so werden sie gespeichert
 * (tutor_nachricht.teile). Ältere Antworten haben nur Text. Läuft im Browser und am Server.
 */
import { z } from "zod";
import { zeichnungKurz, zeichnungSchema } from "@/lib/zeichnung";

const kurz = (n: number) => z.string().max(n);

export const abgabeKarteSchema = z.object({
  art: z.literal("abgabe"),
  blattId: z.number().int(),
  titel: kurz(200),
  ort: kurz(200),
  /** ISO-Zeit oder null */
  frist: z.string().max(40).nullable(),
  erledigt: z.number().int(),
  noetig: z.number().int(),
  gesamt: z.number().int(),
  schwelle: z.number().int(),
  beispiele: z.array(z.object({ id: kurz(40), text: kurz(60), erledigt: z.boolean(), bonus: kurz(40).nullable() })).max(120),
  abhakenErlaubt: z.boolean(),
});

export const fehlerKarteSchema = z.object({
  art: z.literal("fehler"),
  fach: kurz(80).nullable(),
  offen: z.number().int(),
  fehler: z.array(z.object({ name: kurz(80), beispiel: kurz(160), anzahl: z.number().int() })).max(8),
});

export const abhakenKarteSchema = z.object({
  art: z.literal("abhaken"),
  /** zufällige id: damit findet die Server-Funktion die Karte im gespeicherten Gespräch */
  id: kurz(40),
  blattId: z.number().int(),
  titel: kurz(200),
  beispiel: kurz(40),
  /** offen = wartet auf Ja/Nein; erledigt = abgehakt; nein = abgelehnt; fehler = ging nicht (hinweis) */
  status: z.enum(["offen", "erledigt", "nein", "fehler"]),
  verspaetet: z.boolean().optional(),
  hinweis: kurz(300).optional(),
  stand: z.object({ erledigt: z.number().int(), noetig: z.number().int(), gesamt: z.number().int(), schwelle: z.number().int().optional() }).optional(),
});

/** Übungsset, Lernkarten oder Zusammenfassung, die der Tutor anlegen ließ. Der Stand (wird gebaut/fertig) kommt live von setStatus. */
export const setKarteSchema = z.object({
  art: z.literal("set"),
  setId: z.number().int().positive(),
  sorte: z.enum(["uebungen", "gezielt", "probe", "lernkarten", "zusammenfassung"]),
  titel: kurz(160),
  /** „10 Aufgaben · gemischt“ */
  info: kurz(160),
});

/** Zeichnung (Graph, Skizze, Diagramm) – nur als geprüfte Beschreibung, gezeichnet wird im Browser */
export const zeichnungKarteSchema = z.object({ art: z.literal("zeichnung"), zeichnung: zeichnungSchema });

export const karteSchema = z.discriminatedUnion("art", [abgabeKarteSchema, fehlerKarteSchema, abhakenKarteSchema, setKarteSchema, zeichnungKarteSchema]);
export type Karte = z.infer<typeof karteSchema>;
export type AbgabeKarte = z.infer<typeof abgabeKarteSchema>;
export type FehlerKarte = z.infer<typeof fehlerKarteSchema>;
export type AbhakenKarte = z.infer<typeof abhakenKarteSchema>;
export type SetKarte = z.infer<typeof setKarteSchema>;
export type ZeichnungKarte = z.infer<typeof zeichnungKarteSchema>;

export const teilSchema = z.discriminatedUnion("typ", [
  z.object({ typ: z.literal("text"), text: z.string().max(40_000) }),
  /** „Schaut deine Abgaben nach …“ bzw. fertig „Hat deine Abgaben nachgeschaut“ */
  z.object({ typ: z.literal("werkzeug"), id: kurz(80), text: kurz(120), fertig: z.boolean() }),
  z.object({ typ: z.literal("karte"), karte: karteSchema }),
]);
export type Teil = z.infer<typeof teilSchema>;
/** Höchstens so viele Teile pro Antwort werden gespeichert (lib/chats.ts) */
export const MAX_TEILE = 60;
export const teileSchema = z.array(teilSchema).max(MAX_TEILE);

/**
 * Vor dem Speichern: Teile so zurechtstutzen, dass teileLesen sie sicher wieder lesen kann (sonst gingen alle Karten verloren).
 * Ungültige Teile fallen weg, zu langer Text wird gekürzt; sind es zu viele, fallen zuerst die ✓-Zeilen weg, dann der Rest am Ende.
 */
export function teileKuerzen(teile: Teil[]): Teil[] {
  let gut = teile
    .map((t): Teil => (t.typ === "text" ? { typ: "text", text: t.text.slice(0, 40_000) } : t))
    .filter((t) => teilSchema.safeParse(t).success);
  if (gut.length > MAX_TEILE) {
    // ohne ✓-Zeilen: benachbarte Textstücke wieder zusammenfügen
    gut = gut.reduce<Teil[]>((alle, t) => {
      if (t.typ === "werkzeug") return alle;
      const letzt = alle.at(-1);
      if (t.typ === "text" && letzt?.typ === "text") return [...alle.slice(0, -1), { typ: "text", text: (letzt.text + t.text).slice(0, 40_000) }];
      return [...alle, t];
    }, []);
  }
  return gut.slice(0, MAX_TEILE);
}

/** Gespeicherte Teile lesen (unbekanntes/kaputtes → null, dann gilt nur der Text) */
export function teileLesen(roh: unknown): Teil[] | null {
  if (roh == null) return null;
  const g = teileSchema.safeParse(roh);
  return g.success ? g.data : null;
}

/**
 * Ereignisse im Antwort-Strom (eine JSON-Zeile je Ereignis):
 * text (ein Stück Antwort), werkzeug (Start bzw. fertig, gleiche id), karte, ende (Quellen-Anhang/Hinweis als Text).
 */
export type Ereignis =
  | { t: "text"; d: string }
  | { t: "werkzeug"; id: string; text: string; fertig: boolean }
  | { t: "karte"; karte: Karte };

/** Ein Ereignis an die Teile einer Antwort anhängen (gleich im Browser und am Server) */
export function teilAnhaengen(teile: Teil[], e: Ereignis): Teil[] {
  if (e.t === "text") {
    const letzt = teile.at(-1);
    if (letzt?.typ === "text") return [...teile.slice(0, -1), { typ: "text", text: letzt.text + e.d }];
    return [...teile, { typ: "text", text: e.d }];
  }
  if (e.t === "werkzeug") {
    const i = teile.findIndex((t) => t.typ === "werkzeug" && t.id === e.id);
    const neu: Teil = { typ: "werkzeug", id: e.id, text: e.text, fertig: e.fertig };
    if (i >= 0) return teile.map((t, j) => (j === i ? neu : t));
    return [...teile, neu];
  }
  return [...teile, { typ: "karte", karte: e.karte }];
}

/** Kurzfassung der Karten für den Verlauf an die KI (damit sie weiß, was angezeigt und bestätigt wurde) */
export function teileFuerKi(teile: Teil[] | null | undefined): string {
  if (!teile) return "";
  const zeilen: string[] = [];
  for (const t of teile) {
    if (t.typ !== "karte") continue;
    const k = t.karte;
    if (k.art === "abgabe") zeilen.push(`Karte Abgabe „${k.titel}“ (blatt_id ${k.blattId}): ${k.erledigt} von ${k.gesamt} erledigt, nötig ${k.noetig}`);
    else if (k.art === "fehler") zeilen.push(`Karte typische Fehler: ${k.fehler.map((f) => `${f.name} ${f.anzahl}×`).join(", ")}`);
    else if (k.art === "set") zeilen.push(`Karte ${k.sorte === "lernkarten" ? "Lernkarten" : k.sorte === "zusammenfassung" ? "Zusammenfassung" : "Übungsset"} „${k.titel}“ angelegt (liegt unter Üben)`);
    else if (k.art === "zeichnung") zeilen.push(`Zeichnung: ${zeichnungKurz(k.zeichnung)}`);
    else
      zeilen.push(
        `Karte „${k.beispiel} abhaken?“ (${k.titel}): ${
          k.status === "offen" ? "noch nicht bestätigt" : k.status === "erledigt" ? `von der Person bestätigt und abgehakt${k.stand ? `, jetzt ${k.stand.erledigt} von ${k.stand.gesamt}` : ""}` : k.status === "nein" ? "die Person hat abgelehnt" : `ging nicht: ${k.hinweis ?? ""}`
        }`,
      );
  }
  return zeilen.length ? `(Angezeigt: ${zeilen.join("; ")})` : "";
}
