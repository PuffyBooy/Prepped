/**
 * Etappe 14: Notenschlüssel und österreichische Noten 1–5 – an EINER Stelle für Probeschularbeit (lib/probeschularbeit.ts),
 * Notenrechner (lib/notenrechner-rechnen.ts) und die Anzeige im Browser. Ohne Server-Code.
 *
 * Ein Schlüssel ist eine Liste von vier Grenzen in Prozent: ab wie viel Prozent der Punkte es Note 1, 2, 3 und 4 gibt.
 * Darunter ist es ein Fünfer. Standard (Beispiel-Schlüssel): ab 89 % Einser, 76 % Zweier, 63 % Dreier, 50 % Vierer.
 * Die Lehrkraft kann bei einer Prüfung einen eigenen Schlüssel eintragen, die Person pro Fach ihren eigenen.
 */

export const STANDARD_SCHLUESSEL: readonly number[] = [89, 76, 63, 50];

export const NOTE_TEXT = ["", "Sehr gut", "Gut", "Befriedigend", "Genügend", "Nicht genügend"] as const;
/** „Einser“, „Zweier“ … (so sagt man in Österreich) */
export const NOTE_NAME = ["", "Einser", "Zweier", "Dreier", "Vierer", "Fünfer"] as const;

/** Gültiger Schlüssel? Vier ganze Zahlen 1–100, streng fallend. Gibt den bereinigten Schlüssel zurück oder null. */
export function schluesselPruefen(wert: unknown): number[] | null {
  if (!Array.isArray(wert) || wert.length !== 4) return null;
  const z = wert.map((x) => (typeof x === "number" ? x : Number(x)));
  if (z.some((x) => !Number.isInteger(x) || x < 1 || x > 100)) return null;
  for (let i = 1; i < 4; i++) if (z[i] >= z[i - 1]) return null;
  return z;
}

/** Schlüssel lesen, sonst der Standard */
export function schluesselOderStandard(wert: unknown): number[] {
  return schluesselPruefen(wert) ?? [...STANDARD_SCHLUESSEL];
}

export const istStandard = (s: readonly number[]) => s.every((x, i) => x === STANDARD_SCHLUESSEL[i]);

/**
 * Note aus Punkten nach dem Schlüssel (max = 0 → null).
 * schritt = kleinste Punktestufe: 1 = ganze Punkte (Standard), 0,5 = halbe Punkte.
 */
export function noteAusPunkten(punkte: number, max: number, schluessel: readonly number[] = STANDARD_SCHLUESSEL, schritt = 1): number | null {
  if (max <= 0) return null;
  // in Punkten vergleichen (wie auf dem Blatt der Lehrkraft): „ab 89 %“ von 48 Punkten = ab 42,72 → ab 43 Punkten
  for (let n = 1; n <= 4; n++) if (punkte >= ab(n, max, schluessel, schritt)) return n;
  return 5;
}

/**
 * Ab wie vielen Punkten gibt es Note n (1–4)? Auf die nächste Punktestufe aufgerundet (schritt 1 = ganze, 0,5 = halbe Punkte).
 * Beispiel 48 Punkte, 76 %: exakt 36,48 → ganze Punkte ab 37, halbe Punkte ab 36,5. Note 5: 0.
 */
export function ab(note: number, max: number, schluessel: readonly number[] = STANDARD_SCHLUESSEL, schritt = 1): number {
  if (note >= 5) return 0;
  return Math.ceil((max * schluessel[note - 1]) / 100 / schritt - 1e-9) * schritt;
}

/** Die Punkte-Bereiche je Note, z. B. für die Tabelle „Notenschlüssel · 48 Punkte“ */
export function schluesselTabelle(max: number, schluessel: readonly number[] = STANDARD_SCHLUESSEL, schritt = 1) {
  return [1, 2, 3, 4, 5].map((n) => {
    const von = ab(n, max, schluessel, schritt);
    const bis = n === 1 ? max : ab(n - 1, max, schluessel, schritt) - schritt;
    return { note: n, text: NOTE_TEXT[n], von, bis, prozent: n < 5 ? schluessel[n - 1] : 0 };
  });
}

/** Zahl mit Komma (2,4) */
export const komma = (x: number, stellen = 1) => x.toFixed(stellen).replace(".", ",");
