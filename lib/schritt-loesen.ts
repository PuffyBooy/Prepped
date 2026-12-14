/**
 * „Schritt für Schritt selbst lösen“ (Schalter „schritt_loesen“, /uebungen/schritte): reine Helfer für Browser und
 * Server, ohne Datenbank.
 *
 * Eine Aufgabe kommt auf zwei Wegen auf die Seite:
 *   - als Text: /uebungen/schritte?aufgabe=… (frei eingetippt oder z. B. aus dem Fehlerheft) – ohne Musterlösung
 *   - als Referenz auf eine Übung: ?quelle=seite:45&block=abc&nr=0[&werte=a:12,b:5]
 *     (Lernseite bzw. „set:12“ für ein Übungsset, Baustein-Id, Nummer der Aufgabe, bei Rechen-Aufgaben die Zahlen,
 *     die die Person gesehen hat). Die Musterlösung steht NIE in der Adresse: der Server lädt sie aus der Quelle
 *     (mit derselben Zugriffsprüfung wie beim Lesen der Seite, lib/schritt-loesen-server.ts) und rechnet bei
 *     Rechen-Aufgaben das Ergebnis selbst.
 */

export const SCHRITTE_PFAD = "/uebungen/schritte";
/** Längen und Mengen, die Browser und Server gleich begrenzen */
export const MAX_AUFGABE = 2000;
export const MAX_SCHRITT = 400;
export const MAX_SCHRITTE = 30;
/** Tipp-Stufen pro Schritt: 1 allgemein, 2 konkreter, 3 sehr konkret (nie die Lösung) */
export const MAX_TIPP_STUFE = 3;

export type SchrittReferenz = { quelle: string; blockId: string; nr: number; werte?: Record<string, number> };
export type Stimmt = "ja" | "teilweise" | "nein";

const QUELLE = /^(seite|set):\d{1,10}$/;
const BLOCK = /^[A-Za-z0-9_-]{1,60}$/;

/** Zahlen einer Rechen-Aufgabe für die Adresse: {a: 12, b: 5} → „a:12,b:5“ */
function wertePacken(werte: Record<string, number>): string {
  return Object.entries(werte)
    .filter(([k, v]) => /^[a-z]$/.test(k) && Number.isFinite(v))
    .map(([k, v]) => `${k}:${v}`)
    .join(",");
}

function werteLesen(text: string): Record<string, number> | undefined {
  const aus: Record<string, number> = {};
  for (const teil of text.split(",").slice(0, 6)) {
    const m = /^([a-z]):(-?\d{1,9}(?:\.\d{1,9})?(?:e-?\d{1,3})?)$/.exec(teil.trim());
    if (m) aus[m[1]] = Number(m[2]);
  }
  return Object.keys(aus).length ? aus : undefined;
}

/** Adresse der Seite – mit Text-Auftrag oder Referenz (die Lösung nie) */
export function schrittePfad(opt: { aufgabe?: string; referenz?: SchrittReferenz | null }): string {
  const p = new URLSearchParams();
  if (opt.referenz) {
    p.set("quelle", opt.referenz.quelle);
    p.set("block", opt.referenz.blockId);
    p.set("nr", String(opt.referenz.nr));
    const w = opt.referenz.werte ? wertePacken(opt.referenz.werte) : "";
    if (w) p.set("werte", w);
  } else if (opt.aufgabe?.trim()) {
    p.set("aufgabe", opt.aufgabe.trim().slice(0, MAX_AUFGABE));
  }
  const q = p.toString();
  return q ? `${SCHRITTE_PFAD}?${q}` : SCHRITTE_PFAD;
}

/** Referenz aus den Parametern der Adresse (oder aus dem Browser) – null, wenn etwas nicht passt */
export function referenzLesen(q: { quelle?: unknown; block?: unknown; blockId?: unknown; nr?: unknown; werte?: unknown }): SchrittReferenz | null {
  const quelle = typeof q.quelle === "string" ? q.quelle : "";
  const blockId = typeof q.block === "string" ? q.block : typeof q.blockId === "string" ? q.blockId : "";
  const nr = typeof q.nr === "number" ? q.nr : typeof q.nr === "string" && /^\d{1,4}$/.test(q.nr) ? Number(q.nr) : NaN;
  if (!QUELLE.test(quelle) || !BLOCK.test(blockId) || !Number.isInteger(nr) || nr < 0 || nr > 999) return null;
  let werte: Record<string, number> | undefined;
  if (typeof q.werte === "string") werte = werteLesen(q.werte.slice(0, 200));
  else if (q.werte && typeof q.werte === "object") werte = werteLesen(wertePacken(q.werte as Record<string, number>));
  return { quelle, blockId, nr, ...(werte ? { werte } : {}) };
}

/** Für den Vergleich: ohne Leerzeichen, klein, „·“/„*“ gleich, Komma = Punkt */
export function normal(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[·⋅*]/g, "*")
    .replace(/,/g, ".")
    .replace(/[$\\{}]/g, "");
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Lösungsfilter (wie ohneLoesung in app/uebungen/warum-falsch.ts, etwas großzügiger): Kommt das Endergebnis wörtlich
 * im Text der KI vor, wird es durch „…“ ersetzt – auch mit anderen Leerzeichen („x=4“ statt „x = 4“). Zahlen werden
 * nur als ganze Zahl ersetzt (aus „4“ wird nicht „4x“ zerlegt). Kürzer als 2 Zeichen: zu riskant, bleibt.
 * `eigene`: was die Person selbst schon hingeschrieben hat – das darf die Rückmeldung natürlich wiederholen.
 */
export function ohneLoesung(text: string, verbote: (string | null | undefined)[], eigene: string[] = []): string {
  const schonDa = eigene.map(normal).join("\n");
  let aus = text;
  for (const roh of verbote) {
    const l = (roh ?? "").trim();
    if (l.length < 2 || l.length > 200) continue;
    if (schonDa.includes(normal(l))) continue;
    // Leerzeichen dürfen fehlen oder mehr sein
    const muster = l
      .split(/\s+/)
      .map((t) => escape(t).replace(/=/g, "\\s*=\\s*"))
      .join("\\s*");
    const zahl = /^[-+]?\d/.test(l) ? "(?<![\\d.,])" : "";
    const ende = /\d$/.test(l) ? "(?![\\d]|[.,]\\d)" : "";
    aus = aus.replace(new RegExp(zahl + muster + ende, "gi"), "…");
  }
  return aus;
}
