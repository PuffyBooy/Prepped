/**
 * Baustein „Begriffsnetz“ (Schalter begriffsnetz, Concept-Map): reine Rechnungen – Layout, Lücken, Text ohne Schalter.
 * Läuft im Browser und am Server, ohne Zufall: gleiche Daten ergeben immer dasselbe Bild.
 *
 * Knoten werden über ihren Begriff angesprochen (Verbindungen: von/nach = Begriff), Begriffe sind darum eindeutig.
 * Positionen (aus dem Baukasten, „Knoten ziehen“) sind Prozent der Breite/Höhe (0…100) und gelten für die breite
 * Anordnung; am Handy wird das Bild gekippt (x ↔ y), damit es hochkant passt.
 *
 * Automatisches Layout: Startplätze nach Schichten wie die Wissenslandkarte (lib/wissenslandkarte-netz.ts → anordnen),
 * dann eine einfache Kraftsimulation (Abstoßung aller Knoten, Federn entlang der Verbindungen, sinkende Temperatur)
 * und zuletzt Überlappungen auflösen.
 */
import { anordnen } from "./wissenslandkarte-netz";

export const NETZ_MODI = ["ansehen", "begriffe", "verbindungen"] as const;
export type NetzModus = (typeof NETZ_MODI)[number];
export const NETZ_MODUS_NAME: Record<NetzModus, string> = {
  ansehen: "Nur ansehen",
  begriffe: "Lücken-Begriffe (Begriffe einsetzen)",
  verbindungen: "Verbindung beschriften (auswählen)",
};

export type NetzKnoten = { begriff: string; luecke?: boolean };
export type NetzKante = { von: string; nach: string; text: string; luecke?: boolean };
export type NetzPosition = { begriff: string; x: number; y: number };
export type Netz = { knoten: NetzKnoten[]; kanten: NetzKante[]; positionen?: NetzPosition[] };

/** Zeichenfläche in Einheiten: breit (Desktop) bzw. hochkant (Handy); Knoten-Größe passend */
export const FLAECHE = {
  quer: { b: 800, h: 470, kb: 136, kh: 50 },
  hoch: { b: 400, h: 640, kb: 124, kh: 50 },
} as const;
export type NetzArt = keyof typeof FLAECHE;

const sauberBegriff = (s: string) => s.replace(/\s+/g, " ").trim();

/** Knoten ohne leere/doppelte Begriffe, Verbindungen nur zwischen vorhandenen Knoten (ohne Schleifen und Doppelte) */
export function netzSaeubern<T extends Netz>(n: T): T {
  const gesehen = new Set<string>();
  const knoten: NetzKnoten[] = [];
  for (const k of n.knoten) {
    const begriff = sauberBegriff(k.begriff);
    if (!begriff || gesehen.has(begriff)) continue;
    gesehen.add(begriff);
    knoten.push({ begriff, luecke: Boolean(k.luecke) });
  }
  const paare = new Set<string>();
  const kanten: NetzKante[] = [];
  for (const k of n.kanten) {
    const von = sauberBegriff(k.von);
    const nach = sauberBegriff(k.nach);
    if (!gesehen.has(von) || !gesehen.has(nach) || von === nach || paare.has(`${von}\u0000${nach}`)) continue;
    paare.add(`${von}\u0000${nach}`);
    kanten.push({ von, nach, text: sauberBegriff(k.text), luecke: Boolean(k.luecke) });
  }
  const positionen = (n.positionen ?? [])
    .filter((p) => gesehen.has(sauberBegriff(p.begriff)) && Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({ begriff: sauberBegriff(p.begriff), x: Math.min(100, Math.max(0, p.x)), y: Math.min(100, Math.max(0, p.y)) }));
  return { ...n, knoten, kanten, positionen };
}

/** Welche Knoten bzw. Verbindungen sind im Übungsmodus Lücken? Ohne Markierung: jeder dritte (mindestens einer). */
export function lueckenKnoten(n: Netz, modus: NetzModus): string[] {
  if (modus !== "begriffe" || n.knoten.length < 2) return [];
  const markiert = n.knoten.filter((k) => k.luecke).map((k) => k.begriff);
  if (markiert.length) return markiert.length === n.knoten.length ? markiert.slice(0, -1) : markiert;
  return n.knoten.filter((_, i) => i % 3 === 1).map((k) => k.begriff);
}
export function lueckenKanten(n: Netz, modus: NetzModus): number[] {
  if (modus !== "verbindungen" || !n.kanten.length) return [];
  const markiert = n.kanten.map((k, i) => (k.luecke && k.text ? i : -1)).filter((i) => i >= 0);
  if (markiert.length) return markiert;
  const alle = n.kanten.map((k, i) => (k.text ? i : -1)).filter((i) => i >= 0);
  return alle.filter((_, j) => j % 2 === 0);
}

/** Stimmt ein eingesetzter Begriff/eine gewählte Verbindung? (Groß/klein und Leerzeichen egal) */
export function netzStimmt(eingesetzt: string | undefined, richtig: string): boolean {
  const n = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  return Boolean(eingesetzt) && n(eingesetzt!) === n(richtig);
}

/** Begriffsnetz als Text: „A – Verbindung → B“, Begriffe ohne Verbindung am Ende */
export function netzAlsText(n: Netz & { titel?: string; text?: string }): string {
  const s = netzSaeubern(n);
  const verbunden = new Set(s.kanten.flatMap((k) => [k.von, k.nach]));
  const allein = s.knoten.filter((k) => !verbunden.has(k.begriff)).map((k) => k.begriff);
  return [
    `**Begriffsnetz${n.titel?.trim() ? `: ${n.titel.trim()}` : ""}**`,
    ...(n.text?.trim() ? ["", n.text.trim()] : []),
    "",
    ...s.kanten.map((k) => `- ${k.von} – ${k.text || "hängt zusammen mit"} → ${k.nach}`),
    ...(allein.length ? [`- Weitere Begriffe: ${allein.join(", ")}`] : []),
  ]
    .join("\n")
    .trim();
}

/* ------------------------------ Layout ------------------------------ */

export type Platz = { x: number; y: number };

/**
 * Automatisches Layout in Prozent (0…100) der breiten Fläche. Deterministisch: Startplätze aus den Schichten,
 * danach 300 Schritte Kraftsimulation.
 */
export function autoLayout(n: Netz): Map<string, Platz> {
  const namen = n.knoten.map((k) => k.begriff);
  const aus = new Map<string, Platz>();
  if (!namen.length) return aus;
  if (namen.length === 1) return aus.set(namen[0], { x: 50, y: 50 });
  // Startplätze: Schichten von links nach rechts (Pfeilrichtung), in der Schicht gleichmäßig verteilt
  const reihen = anordnen(namen, n.kanten.map((k) => ({ themaId: k.nach, brauchtId: k.von })));
  const { b: B, h: H, kb, kh } = FLAECHE.quer;
  const pos = new Map<string, { x: number; y: number }>();
  reihen.forEach((reihe, s) => {
    reihe.forEach((id, i) => {
      // leichter Versatz je Schicht, damit Knoten nie exakt übereinander starten
      pos.set(id, { x: ((s + 0.5) / reihen.length) * B, y: ((i + 0.5 + (s % 2) * 0.25) / (reihe.length + 0.25)) * H });
    });
  });
  const k = Math.sqrt((B * H) / namen.length) * 0.75;
  const kanten = n.kanten.filter((x) => pos.has(x.von) && pos.has(x.nach));
  let temp = B / 8;
  for (let runde = 0; runde < 300; runde++) {
    const d = new Map(namen.map((id) => [id, { x: 0, y: 0 }]));
    for (let i = 0; i < namen.length; i++) {
      for (let j = i + 1; j < namen.length; j++) {
        const a = pos.get(namen[i])!, b = pos.get(namen[j])!;
        let dx = a.x - b.x, dy = (a.y - b.y) * 1.6; // Knoten sind breiter als hoch: waagrecht mehr Platz lassen
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          dx = 0.01 * (i + 1);
          dy = 0.01 * (j + 1);
          dist = Math.hypot(dx, dy);
        }
        const f = (k * k) / dist;
        d.get(namen[i])!.x += (dx / dist) * f;
        d.get(namen[i])!.y += (dy / dist) * f;
        d.get(namen[j])!.x -= (dx / dist) * f;
        d.get(namen[j])!.y -= (dy / dist) * f;
      }
    }
    for (const e of kanten) {
      const a = pos.get(e.von)!, b = pos.get(e.nach)!;
      const dx = a.x - b.x, dy = a.y - b.y;
      const dist = Math.max(0.01, Math.hypot(dx, dy));
      const f = (dist * dist) / k;
      d.get(e.von)!.x -= (dx / dist) * f;
      d.get(e.von)!.y -= (dy / dist) * f;
      d.get(e.nach)!.x += (dx / dist) * f;
      d.get(e.nach)!.y += (dy / dist) * f;
      // Pfeile möglichst nach rechts: das Ziel sanft rechts vom Start halten
      if (b.x < a.x + kb * 0.6) {
        d.get(e.nach)!.x += 0.15 * k;
        d.get(e.von)!.x -= 0.15 * k;
      }
    }
    for (const id of namen) {
      const p = pos.get(id)!, v = d.get(id)!;
      const len = Math.max(0.01, Math.hypot(v.x, v.y));
      p.x = Math.min(B - kb / 2, Math.max(kb / 2, p.x + (v.x / len) * Math.min(len, temp)));
      p.y = Math.min(H - kh / 2, Math.max(kh / 2, p.y + (v.y / len) * Math.min(len, temp)));
    }
    temp = Math.max(1, temp * 0.985);
  }
  // auf die Fläche strecken (mit halbem Knoten Rand)
  const xs = namen.map((id) => pos.get(id)!.x), ys = namen.map((id) => pos.get(id)!.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const rx = (kb / 2 + 4) / B, ry = (kh / 2 + 4) / H;
  for (const id of namen) {
    const p = pos.get(id)!;
    const fx = x1 - x0 < 1 ? 0.5 : (p.x - x0) / (x1 - x0);
    const fy = y1 - y0 < 1 ? 0.5 : (p.y - y0) / (y1 - y0);
    aus.set(id, { x: Math.round((rx + fx * (1 - 2 * rx)) * 1000) / 10, y: Math.round((ry + fy * (1 - 2 * ry)) * 1000) / 10 });
  }
  return aus;
}

/** Plätze in Prozent: gespeicherte Positionen, wenn alle Knoten eine haben, sonst automatisch */
export function netzPlaetze(n: Netz): { plaetze: Map<string, Platz>; fest: boolean } {
  const gespeichert = new Map((n.positionen ?? []).map((p) => [p.begriff, { x: p.x, y: p.y }]));
  if (n.knoten.length && n.knoten.every((k) => gespeichert.has(k.begriff))) return { plaetze: gespeichert, fest: true };
  return { plaetze: autoLayout(n), fest: false };
}

/**
 * Plätze in Einheiten der Zeichenfläche (Mitte des Knotens). Hochkant wird das breite Layout gekippt (x ↔ y), dann
 * werden Überlappungen aufgelöst (deterministisch). Die Fläche darf dabei nach unten wachsen (viele Begriffe
 * nebeneinander passen am Handy nicht in eine Zeile) – `hoehe` ist die tatsächliche Höhe.
 */
export function netzInFlaeche(plaetze: Map<string, Platz>, art: NetzArt): { p: Map<string, Platz>; hoehe: number } {
  const { b: B, h: H, kb, kh } = FLAECHE[art];
  const ids = [...plaetze.keys()];
  const p = new Map(
    ids.map((id) => {
      const q = plaetze.get(id)!;
      const [fx, fy] = art === "hoch" ? [q.y / 100, q.x / 100] : [q.x / 100, q.y / 100];
      return [id, { x: kb / 2 + fx * (B - kb), y: kh / 2 + fy * (H - kh) }];
    }),
  );
  // Abstand so groß, dass eine Pfeil-Beschriftung zwischen zwei Nachbarn Platz hat
  const abstandX = kb + 36, abstandY = kh + (art === "hoch" ? 56 : 36);
  // der Reihe nach (oben → unten) einsetzen: jeder Knoten bekommt den nächsten freien Platz um seinen Wunschplatz
  // (Suche in wachsenden Ringen; nach unten darf die Fläche wachsen) – endet immer und lässt keine Überlappung übrig
  const reihe = [...ids].sort((x, y) => p.get(x)!.y - p.get(y)!.y || p.get(x)!.x - p.get(y)!.x || (x < y ? -1 : 1));
  const gesetzt: Platz[] = [];
  const frei = (q: Platz) => gesetzt.every((g) => Math.abs(g.x - q.x) >= abstandX - 0.01 || Math.abs(g.y - q.y) >= abstandY - 0.01);
  const xMin = kb / 2, xMax = B - kb / 2, yMin = kh / 2;
  for (const id of reihe) {
    const w = p.get(id)!;
    let bester: Platz | null = frei(w) ? w : null;
    for (let ring = 1; !bester && ring < 400; ring++) {
      const d = ring * 6;
      let bestD = Infinity;
      for (let i = -ring; i <= ring; i++) {
        for (const [dx, dy] of [[i * 6, -d], [i * 6, d], [-d, i * 6], [d, i * 6]]) {
          const q = { x: w.x + dx, y: w.y + dy };
          if (q.x < xMin - 0.01 || q.x > xMax + 0.01 || q.y < yMin - 0.01) continue;
          const dist = Math.hypot(dx * (art === "hoch" ? 1 : 0.6), dy);
          if (dist < bestD && frei(q)) {
            bestD = dist;
            bester = q;
          }
        }
      }
    }
    const q = bester ?? { x: w.x, y: Math.max(...gesetzt.map((g) => g.y), 0) + abstandY };
    p.set(id, q);
    gesetzt.push(q);
  }
  const hoehe = Math.max(H, ...[...p.values()].map((q) => Math.ceil(q.y + kh / 2 + 4)));
  return { p, hoehe };
}

/** Punkt auf dem Rand eines Knotens (Rechteck um `m`) in Richtung `zu` – dort beginnt bzw. endet der Pfeil */
export function randPunkt(m: Platz, zu: Platz, kb: number, kh: number, luft = 3): Platz {
  const dx = zu.x - m.x, dy = zu.y - m.y;
  if (!dx && !dy) return m;
  const sx = dx ? (kb / 2 + luft) / Math.abs(dx) : Infinity;
  const sy = dy ? (kh / 2 + luft) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: m.x + dx * s, y: m.y + dy * s };
}
