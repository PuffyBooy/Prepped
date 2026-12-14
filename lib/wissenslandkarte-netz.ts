/**
 * Wissenslandkarte (Schalter „wissenslandkarte“): reine Rechnungen auf dem Netz der Themen – ohne Datenbank, darum
 * auch im Browser nutzbar (Bearbeiten-Modus, Vorschläge der KI). Die Daten liest lib/wissenslandkarte.ts.
 *
 * Begriffe:
 *   Kante  { themaId, brauchtId } = „themaId braucht brauchtId vorher“ (Tabelle thema_voraussetzung).
 *          Gezeichnet als Pfeil VON der Voraussetzung ZUM Thema (links → rechts am Desktop, oben → unten am Handy).
 *   Schicht  Wie viele Voraussetzungen höchstens hintereinander vor einem Thema liegen (längster Weg, topologisch).
 *            Themen ohne Voraussetzung stehen in Schicht 0 ganz links bzw. oben.
 */

export type Kante = { themaId: string; brauchtId: string };
export type Stufe = "neu" | "angeschaut" | "geuebt" | "sitzt";

/** Erzeugt diese Kante einen Kreis (oder zeigt auf sich selbst)? Kreis = brauchtId braucht über andere Kanten schon themaId. */
export function machtKreis(kanten: Kante[], neu: Kante): boolean {
  if (neu.themaId === neu.brauchtId) return true;
  const braucht = new Map<string, string[]>();
  for (const k of kanten) braucht.set(k.themaId, [...(braucht.get(k.themaId) ?? []), k.brauchtId]);
  // von brauchtId aus den Voraussetzungen folgen: kommen wir bei themaId an, wäre es ein Kreis
  const offen = [neu.brauchtId];
  const gesehen = new Set<string>();
  while (offen.length) {
    const x = offen.pop()!;
    if (x === neu.themaId) return true;
    if (gesehen.has(x)) continue;
    gesehen.add(x);
    offen.push(...(braucht.get(x) ?? []));
  }
  return false;
}

/** Nur Kanten zwischen diesen Themen (z. B. was die Person sehen darf), ohne doppelte */
export function kantenZwischen(kanten: Kante[], ids: Iterable<string>): Kante[] {
  const da = new Set(ids);
  const schon = new Set<string>();
  return kanten.filter((k) => {
    const s = `${k.themaId}>${k.brauchtId}`;
    if (!da.has(k.themaId) || !da.has(k.brauchtId) || k.themaId === k.brauchtId || schon.has(s)) return false;
    schon.add(s);
    return true;
  });
}

/**
 * Schicht je Thema (längster Weg von einem Thema ohne Voraussetzung). `reihenfolge` = Themen in ihrer normalen
 * Reihenfolge (nach Datum); sie entscheidet bei Gleichstand. Sollte trotz Prüfung ein Kreis in den Daten stehen,
 * landen die Themen darin einfach in der Schicht nach ihren übrigen Voraussetzungen – die Karte bricht nicht.
 */
export function schichten(reihenfolge: string[], kanten: Kante[]): Map<string, number> {
  const ks = kantenZwischen(kanten, reihenfolge);
  const braucht = new Map<string, string[]>(reihenfolge.map((id) => [id, []]));
  for (const k of ks) braucht.get(k.themaId)!.push(k.brauchtId);
  const schicht = new Map<string, number>();
  const unterwegs = new Set<string>();
  const tiefe = (id: string): number => {
    const fertig = schicht.get(id);
    if (fertig !== undefined) return fertig;
    if (unterwegs.has(id)) return 0; // Kreis: hier abbrechen
    unterwegs.add(id);
    let s = 0;
    for (const b of braucht.get(id) ?? []) s = Math.max(s, tiefe(b) + 1);
    unterwegs.delete(id);
    schicht.set(id, s);
    return s;
  };
  for (const id of reihenfolge) tiefe(id);
  return schicht;
}

/**
 * Reihenfolge in jeder Schicht: zuerst nach Datum, dann zweimal nach dem Durchschnitt der Plätze der verbundenen
 * Themen in der Nachbarschicht verschoben (Baryzentren) – so kreuzen sich weniger Pfeile.
 */
export function anordnen(reihenfolge: string[], kanten: Kante[]): string[][] {
  const schicht = schichten(reihenfolge, kanten);
  const ks = kantenZwischen(kanten, reihenfolge);
  const anzahl = Math.max(0, ...schicht.values()) + 1;
  const reihen: string[][] = Array.from({ length: anzahl }, () => []);
  for (const id of reihenfolge) reihen[schicht.get(id) ?? 0].push(id);
  const nachbarn = new Map<string, string[]>();
  for (const k of ks) {
    nachbarn.set(k.themaId, [...(nachbarn.get(k.themaId) ?? []), k.brauchtId]);
    nachbarn.set(k.brauchtId, [...(nachbarn.get(k.brauchtId) ?? []), k.themaId]);
  }
  const ordnen = (r: number, nach: number) => {
    const platz = new Map(reihen[nach]?.map((id, i) => [id, i]) ?? []);
    const wert = (id: string, i: number) => {
      const p = (nachbarn.get(id) ?? []).map((n) => platz.get(n)).filter((x): x is number => x !== undefined);
      return p.length ? p.reduce((a, b) => a + b, 0) / p.length : i;
    };
    reihen[r] = reihen[r].map((id, i) => ({ id, w: wert(id, i), i })).sort((a, b) => a.w - b.w || a.i - b.i).map((x) => x.id);
  };
  for (let runde = 0; runde < 2; runde++) {
    for (let r = 1; r < anzahl; r++) ordnen(r, r - 1);
    for (let r = anzahl - 2; r >= 0; r--) ordnen(r, r + 1);
  }
  return reihen;
}

export type Platz = { id: string; x: number; y: number; b: number; h: number };
export type Plan = { plaetze: Map<string, Platz>; breite: number; hoehe: number };

/**
 * Plätze der Knoten fürs SVG.
 *   quer (Desktop): jede Schicht eine Spalte, links → rechts
 *   hoch (Handy): jede Schicht eine Zeile, oben → unten; mehr als `proZeile` Themen in einer Schicht brechen um
 */
export function plan(reihen: string[][], art: "quer" | "hoch"): Plan {
  const plaetze = new Map<string, Platz>();
  if (art === "quer") {
    const b = 176, h = 62, abstandX = 56, abstandY = 20, rand = 8;
    const hoechste = Math.max(1, ...reihen.map((r) => r.length));
    const hoehe = rand * 2 + hoechste * h + (hoechste - 1) * abstandY;
    reihen.forEach((reihe, s) => {
      const gesamt = reihe.length * h + (reihe.length - 1) * abstandY;
      const start = rand + (hoehe - rand * 2 - gesamt) / 2;
      reihe.forEach((id, i) => plaetze.set(id, { id, x: rand + s * (b + abstandX), y: start + i * (h + abstandY), b, h }));
    });
    return { plaetze, breite: rand * 2 + reihen.length * b + (reihen.length - 1) * abstandX, hoehe };
  }
  const proZeile = 2, b = 168, h = 60, abstandX = 14, abstandY = 46, unterzeile = 14, rand = 6;
  const breite = rand * 2 + proZeile * b + (proZeile - 1) * abstandX;
  let y = rand;
  for (const reihe of reihen) {
    for (let i = 0; i < reihe.length; i += proZeile) {
      const stueck = reihe.slice(i, i + proZeile);
      const gesamt = stueck.length * b + (stueck.length - 1) * abstandX;
      const start = (breite - gesamt) / 2;
      stueck.forEach((id, j) => plaetze.set(id, { id, x: start + j * (b + abstandX), y, b, h }));
      y += h + (i + proZeile < reihe.length ? unterzeile : abstandY);
    }
  }
  return { plaetze, breite, hoehe: y - abstandY + rand };
}

/** Pfad eines Pfeils von der Voraussetzung (von) zum Thema (zu) – sanfte Kurve */
export function pfeilPfad(von: Platz, zu: Platz, art: "quer" | "hoch"): string {
  if (art === "quer") {
    const x1 = von.x + von.b, y1 = von.y + von.h / 2, x2 = zu.x - 6, y2 = zu.y + zu.h / 2;
    // rückwärts (nur bei gestrichelten Vorschlägen möglich): außen herum
    const d = Math.max(40, Math.abs(x2 - x1) / 2);
    return `M ${x1} ${y1} C ${x1 + d} ${y1}, ${x2 - d} ${y2}, ${x2} ${y2}`;
  }
  const x1 = von.x + von.b / 2, y1 = von.y + von.h, x2 = zu.x + zu.b / 2, y2 = zu.y - 6;
  const d = Math.max(24, Math.abs(y2 - y1) / 2);
  return `M ${x1} ${y1} C ${x1} ${y1 + d}, ${x2} ${y2 - d}, ${x2} ${y2}`;
}

/** häufige Wortenden zusammengesetzter Fachbegriffe – dort wird zuerst getrennt */
const WORTENDEN = ["rechnung", "funktionen", "funktion", "gleichungen", "gleichung", "systeme", "system", "mengen", "lehre", "kunde", "wissenschaft", "geschichte", "verfahren", "theorie", "zahlen"];
const VOKAL = /[aeiouäöüy]/i;

/** Ein zu langes Wort in zwei Stücke mit Bindestrich: am Wortende eines Begriffs, sonst an einer Silbengrenze, sonst hart */
function trennen(w: string, zeichen: number): string[] {
  const klein = w.toLowerCase();
  for (const e of WORTENDEN) {
    const i = klein.lastIndexOf(e);
    if (i >= 3 && i + 1 <= zeichen && klein.endsWith(e)) return [w.slice(0, i) + "-", w.slice(i)];
  }
  // Silbengrenzen: Vokal | Konsonant Vokal („Diffe|renz“) oder Konsonant | Konsonant Vokal („lich|keit“).
  // Am liebsten so, dass der Rest in eine Zeile passt und beide Teile ähnlich lang sind.
  let best = -1, wert = Infinity;
  for (let i = 3; i <= Math.min(zeichen - 1, w.length - 2); i++) {
    if (VOKAL.test(w[i]) || !VOKAL.test(w[i + 1] ?? "")) continue;
    if (["ch", "ck", "ph", "th", "sc"].includes((w[i - 1] + w[i]).toLowerCase())) continue; // Laute nicht zerreißen
    const w2 = (w.length - i > zeichen ? 100 : 0) + Math.abs(i - w.length / 2);
    if (w2 < wert) [best, wert] = [i, w2];
  }
  if (best > 0) return [w.slice(0, best) + "-", w.slice(best)];
  return [w.slice(0, zeichen - 1) + "-", w.slice(zeichen - 1)];
}

/** Titel in höchstens zwei Zeilen (ungefähr nach Zeichen), zu langes mit „…“ */
export function zeilen(titel: string, zeichen: number): string[] {
  // ein Wort, das allein zu lang ist, mit Bindestrich trennen („Differential-rechnung“)
  const woerter = titel
    .trim()
    .split(/\s+/)
    .flatMap((w) => (w.length > zeichen ? trennen(w, zeichen) : [w]));
  const out: string[] = [""];
  for (const w of woerter) {
    const z = out[out.length - 1];
    if (!z) out[out.length - 1] = w;
    else if (z.endsWith("-") && out.length === 1) out.push(w);
    else if ((z + " " + w).length <= zeichen) out[out.length - 1] = z + " " + w;
    else if (out.length < 2) out.push(w);
    else {
      out[1] = (out[1] + " " + w).slice(0, zeichen - 1).trimEnd() + "…";
      break;
    }
  }
  return out.map((z) => (z.length > zeichen ? z.slice(0, zeichen - 1) + "…" : z));
}

/**
 * „Als Nächstes sinnvoll“: das erste Thema (Schicht für Schicht, darin wie angeordnet), dessen Voraussetzungen alle
 * sitzen und das selbst noch nicht sitzt. Angefangene Themen (angeschaut/geübt) kommen vor ganz neuen.
 */
export function alsNaechstes(reihen: string[][], kanten: Kante[], stufe: (id: string) => Stufe): string | null {
  const alle = reihen.flat();
  const ks = kantenZwischen(kanten, alle);
  const bereit = alle.filter((id) => stufe(id) !== "sitzt" && ks.filter((k) => k.themaId === id).every((k) => stufe(k.brauchtId) === "sitzt"));
  return bereit.find((id) => stufe(id) !== "neu") ?? bereit[0] ?? null;
}
