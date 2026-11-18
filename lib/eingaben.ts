import "server-only";
import { NutzerFehler } from "@/lib/fehler";

/**
 * Prüfung aller Eingaben in Server-Funktionen („use server“). Der Browser kann jeder Server-Funktion beliebiges JSON
 * schicken – die TypeScript-Typen gelten zur Laufzeit nicht. Darum steht am Anfang jeder Server-Funktion eine Prüfung
 * von Typ und Länge; das genaue Format (E-Mail, Fach, Datum …) prüfen danach die zod-Schemas der einzelnen Funktionen.
 * Passt etwas nicht, wird die Anfrage mit EingabeFehler abgelehnt, bevor irgendetwas passiert.
 *
 * Bereinigt wird nur, was nirgends hingehört: Steuerzeichen (außer Zeilenumbruch und Tab) – u. a. das Null-Byte, das
 * PostgreSQL ablehnt. HTML wird nicht hier entfernt: React maskiert jede Ausgabe, eigene Bausteine prüft lib/bloecke.ts.
 */
export class EingabeFehler extends NutzerFehler {
  constructor(feld: string, grund: string) {
    super(`Ungültige Eingabe (${feld}: ${grund}).`);
    this.name = "EingabeFehler";
  }
}

/** Höchstlänge für Texte, wenn die Funktion selbst nichts Strengeres vorgibt (lange Lernseiten-Texte gehen über unknown + zod). */
export const MAX_TEXT = 20_000;
const MAX_LISTE = 500;
 
const STEUERZEICHEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function pruefeZahl(wert: unknown, feld = "Zahl"): number {
  if (typeof wert !== "number" || !Number.isSafeInteger(wert) || Math.abs(wert) > 2_147_483_647) throw new EingabeFehler(feld, "keine ganze Zahl");
  return wert;
}

export function pruefeZahlOderNull(wert: unknown, feld = "Zahl"): number | null {
  return wert === null ? null : pruefeZahl(wert, feld);
}

export function pruefeText(wert: unknown, feld = "Text", max = MAX_TEXT): string {
  if (typeof wert !== "string") throw new EingabeFehler(feld, "kein Text");
  if (wert.length > max) throw new EingabeFehler(feld, `länger als ${max} Zeichen`);
  return wert.replace(STEUERZEICHEN, "");
}

export function pruefeTextOderNull(wert: unknown, feld = "Text", max = MAX_TEXT): string | null {
  return wert === null ? null : pruefeText(wert, feld, max);
}

export function pruefeWahr(wert: unknown, feld = "Schalter"): boolean {
  if (typeof wert !== "boolean") throw new EingabeFehler(feld, "nicht ja/nein");
  return wert;
}

export function pruefeWahrOderNull(wert: unknown, feld = "Schalter"): boolean | null {
  return wert === null ? null : pruefeWahr(wert, feld);
}

export function pruefeZahlen(wert: unknown, feld = "Liste"): number[] {
  if (!Array.isArray(wert) || wert.length > MAX_LISTE) throw new EingabeFehler(feld, "keine Liste");
  return wert.map((x) => pruefeZahl(x, feld));
}

export function pruefeTexte(wert: unknown, feld = "Liste", max = 200): string[] {
  if (!Array.isArray(wert) || wert.length > MAX_LISTE) throw new EingabeFehler(feld, "keine Liste");
  return wert.map((x) => pruefeText(x, feld, max));
}

export function pruefeAuswahl<T extends string | number>(wert: unknown, erlaubt: readonly T[], feld = "Auswahl"): T {
  if (!erlaubt.includes(wert as T)) throw new EingabeFehler(feld, "nicht erlaubt");
  return wert as T;
}

/** Formulare: wirklich ein FormData, nicht zu viele Felder, jedes Textfeld begrenzt; Steuerzeichen werden entfernt. */
export function pruefeFormular(wert: unknown, feld = "Formular"): FormData {
  if (!(wert instanceof FormData)) throw new EingabeFehler(feld, "kein Formular");
  const eintraege = [...wert.entries()];
  if (eintraege.length > 300) throw new EingabeFehler(feld, "zu viele Felder");
  for (const [name, inhalt] of eintraege) {
    if (typeof inhalt === "string" && inhalt.length > 100_000) throw new EingabeFehler(name, "zu lang");
  }
  // bereinigen (gleiche Reihenfolge, mehrfache Felder bleiben erhalten)
  for (const name of new Set(eintraege.map(([n]) => n))) wert.delete(name);
  for (const [name, inhalt] of eintraege) wert.append(name, typeof inhalt === "string" ? inhalt.replace(STEUERZEICHEN, "") : inhalt);
  return wert;
}

/** ID aus der Adresse (z. B. /api/material/12): nur Ziffern, ohne Vorzeichen, Leerzeichen oder Anhängsel; sonst null. */
export function idAusText(wert: unknown): number | null {
  if (typeof wert !== "string" || !/^[1-9]\d{0,9}$/.test(wert)) return null;
  const n = Number(wert);
  return n <= 2_147_483_647 ? n : null;
}
