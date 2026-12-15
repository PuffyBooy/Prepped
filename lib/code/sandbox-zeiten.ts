/** Grenzen des Code-Felds (Schalter code_feld) – für den Rahmen (lib/code/sandbox.ts) und die Seite (lib/code/ausfuehren.ts) */

/** Zeitlimit für einen Lauf (ohne das einmalige Laden von Python) */
export const LAUF_MS = 6000;
/** Zeitlimit inklusive Laden von Python (erstes Mal, langsame Leitung) */
export const GESAMT_MS = 90_000;
/** höchstens so viele Zeichen Ausgabe */
export const MAX_AUSGABE = 20_000;
/** SQL: höchstens so viele Zeilen je Ergebnis zurück an die Seite */
export const MAX_SQL_ZEILEN = 200;
