/**
 * Meldungen vom Server auf Englisch (Etappe 2, lib/sprache.ts): Fehler- und Erfolgsmeldungen, die als deutscher Text
 * aus lib/ und Server-Funktionen kommen (z. B. NutzerFehler), werden beim Anzeigen übersetzt: meldung(text, sprache).
 * Genau gleicher deutscher Text → englischer Text. Unbekannte Meldungen bleiben Deutsch (nie leer).
 * Eine Datei pro Bereich, damit nichts kollidiert; alle hier gesammelt.
 * Für Meldungen mit Zahlen/Namen: ein Muster (RegExp) mit Ersetzung in MUSTER der Bereichsdatei.
 */
import type { Sprache } from "@/lib/sprache";
import * as anmelden from "./anmelden";
import * as rahmen from "./rahmen";
import * as tutor from "./tutor";
import * as lernen from "./lernen";
import * as ueben from "./ueben";
import * as konto from "./konto";
import * as allgemein from "./allgemein";
import * as sozial from "./sozial";
import * as abgaben from "./abgaben";
import * as unterricht from "./unterricht";
import * as stoff from "./stoff";
import * as baukasten from "./baukasten";
import * as lehrkraft from "./lehrkraft";
import * as admin from "./admin";
import * as adminSystem from "./admin-system";
import * as adminInhalte from "./admin-inhalte";

export type Bereich = { EN: Record<string, string>; MUSTER?: [RegExp, string][] };

const BEREICHE: Bereich[] = [allgemein, anmelden, rahmen, tutor, lernen, ueben, konto, sozial, abgaben, unterricht, stoff, baukasten, lehrkraft, admin, adminSystem, adminInhalte];
const EN: Record<string, string> = Object.assign({}, ...BEREICHE.map((b) => b.EN));
const MUSTER: [RegExp, string][] = BEREICHE.flatMap((b) => b.MUSTER ?? []);

export function meldung(text: string, sprache: Sprache): string;
export function meldung(text: string | null | undefined, sprache: Sprache): string | null | undefined;
export function meldung(text: string | null | undefined, sprache: Sprache) {
  if (!text || sprache === "de") return text;
  const genau = EN[text];
  if (genau) return genau;
  for (const [m, ersatz] of MUSTER) if (m.test(text)) return text.replace(m, ersatz);
  return text;
}
