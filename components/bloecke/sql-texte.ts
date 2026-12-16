/** Sprachdatei für den Baustein „sql“ (Schalter sql_uebung, components/bloecke/SqlFeld.tsx) */
import type { Sprachdatei } from "@/lib/sprache";
import type { SqlHinweis } from "@/lib/code/sql-vergleich";

const de = {
  aufgabe: "Aufgabe",
  datenbank: "Beispiel-Datenbank",
  datenbankHilfe: "Tipp auf eine Tabelle, um die ersten Zeilen zu sehen.",
  datenbankLaedt: "Datenbank wird geladen …",
  datenbankLaden: "Tabellen anzeigen",
  datenbankFehler: (zeile: number | null, text: string) => `Fehler in der Beispiel-Datenbank${zeile ? ` (Zeile ${zeile})` : ""}: ${text}`,
  keineTabellen: "Die Beispiel-Datenbank ist leer.",
  zeilenAnzahl: (n: number) => (n === 1 ? "1 Zeile" : `${n} Zeilen`),
  ersteZeilen: (n: number, von: number) => `die ersten ${n} von ${von} Zeilen`,
  schluessel: "Primärschlüssel",
  verweis: (t: string) => `verweist auf ${t}`,
  imBrowser: "läuft in deinem Browser",
  editorLabel: "SQL-Editor. Tab rückt ein, Strg+Enter führt aus.",
  zuruecksetzen: "Zurücksetzen",
  zuruecksetzenFrage: "Dein SQL löschen und neu beginnen?",
  ausfuehren: "Ausführen",
  pruefen: "Prüfen",
  leer: "Noch nichts ausgeführt. Drück „Ausführen“ oder Strg+Enter.",
  laedt: "SQL wird geladen … (nur beim ersten Mal, ein paar Sekunden)",
  laeuft: "läuft …",
  zeit: "Abgebrochen: Die Abfrage lief länger als 6 Sekunden.",
  kaputt: "Die Datenbank konnte nicht geladen werden. Lade die Seite neu oder versuch es später noch einmal.",
  fehler: (zeile: number | null, text: string) => `Fehler${zeile ? ` in Zeile ${zeile}` : ""}: ${text}`,
  ergebnis: (i: number, n: number) => (n > 1 ? `Ergebnis ${i} von ${n}` : "Ergebnis"),
  ok: (betroffen: number | null) => (betroffen === null ? "OK" : betroffen === 1 ? "OK – 1 Zeile betroffen" : `OK – ${betroffen} Zeilen betroffen`),
  keineZeilen: "(keine Zeilen)",
  gekuerzt: (n: number, von: number) => `${n} von ${von} Zeilen angezeigt`,
  weitereErgebnisse: (n: number) => (n === 1 ? "1 weiteres Ergebnis davor ausgeblendet" : `${n} weitere Ergebnisse davor ausgeblendet`),
  nachher: "Danach in der Datenbank",
  urteilOk: "Richtig! Dein Ergebnis stimmt mit der Musterlösung überein.",
  urteilNein: "Noch nicht ganz:",
  urteilFehler: "Dein SQL hat noch einen Fehler – schau dir die Meldung oben an.",
  urteilKeineTabelle: "Deine Abfrage liefert keine Ergebnistabelle – fehlt ein SELECT?",
  urteilMuster: "Die Musterlösung oder die Beispiel-Datenbank dieser Aufgabe läuft selbst nicht. Sag bitte deiner Lehrkraft Bescheid.",
  urteilZeit: "Abgebrochen: Die Abfrage lief länger als 6 Sekunden.",
  hinweis: (h: SqlHinweis): string => {
    switch (h.art) {
      case "spalten":
        return `Dein Ergebnis hat ${h.ich} ${h.ich === 1 ? "Spalte" : "Spalten"}, erwartet ${h.soll === 1 ? "ist 1 Spalte" : `sind ${h.soll} Spalten`}${h.namen.length ? ` (z. B. ${h.namen.join(", ")})` : ""}.`;
      case "zeilen":
        return `${h.ich} statt ${h.soll} Zeilen.`;
      case "fehlen":
        return `Es fehlen Zeilen, z. B. ${h.zeilen.join(", ")}${h.mehr ? ` und ${h.mehr} weitere` : ""}.`;
      case "zuviel":
        return `Diese Zeilen gehören nicht ins Ergebnis: ${h.zeilen.join(", ")}${h.mehr ? ` und ${h.mehr} weitere` : ""}.`;
      case "reihenfolge":
        return "Reihenfolge stimmt nicht – fehlt ORDER BY?";
    }
  },
  versuche: (n: number) => (n === 1 ? "1 Versuch" : `${n} Versuche`),
  reihenfolgeZaehlt: "Die Reihenfolge der Zeilen zählt.",
  tippZeigen: (n: number) => `Tipp ${n} zeigen`,
  tipp: (n: number) => `Tipp ${n}`,
  loesung: "Musterlösung",
  loesungZeigen: "Musterlösung zeigen",
  loesungAb: (n: number) => `ab ${n} Prüf-Versuchen`,
  loesungUebernehmen: "In den Editor übernehmen",
  loesungFrage: "Dein SQL durch die Musterlösung ersetzen?",
  tutor: "Tutor fragen",
  tutorHinweis: "Der Tutor sieht dein SQL und gibt Hinweise, schreibt die Lösung aber nicht für dich.",
  tutorFrage: (aufgabe: string, tabellen: string, code: string, probleme: string) =>
    `Ich arbeite an dieser SQL-Aufgabe:\n${aufgabe}\n${tabellen ? `\nTabellen: ${tabellen}\n` : ""}\nMein SQL:\n\`\`\`sql\n${code}\n\`\`\`\n${probleme ? `\nDas klappt noch nicht:\n${probleme}\n` : ""}\nGib mir bitte einen Hinweis, wo das Problem liegt – aber nicht die fertige Lösung.`,
  sicher: "Die Datenbank läuft nur auf deinem Gerät, abgeschottet und ohne Internet. Jeder Lauf beginnt mit frischen Beispiel-Daten.",
};

export const SQL_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    aufgabe: "Task",
    datenbank: "Sample database",
    datenbankHilfe: "Tap a table to see its first rows.",
    datenbankLaedt: "Loading database …",
    datenbankLaden: "Show tables",
    datenbankFehler: (zeile, text) => `Error in the sample database${zeile ? ` (line ${zeile})` : ""}: ${text}`,
    keineTabellen: "The sample database is empty.",
    zeilenAnzahl: (n) => (n === 1 ? "1 row" : `${n} rows`),
    ersteZeilen: (n, von) => `the first ${n} of ${von} rows`,
    schluessel: "Primary key",
    verweis: (t) => `references ${t}`,
    imBrowser: "runs in your browser",
    editorLabel: "SQL editor. Tab indents, Ctrl+Enter runs.",
    zuruecksetzen: "Reset",
    zuruecksetzenFrage: "Delete your SQL and start again?",
    ausfuehren: "Run",
    pruefen: "Check",
    leer: "Nothing run yet. Press “Run” or Ctrl+Enter.",
    laedt: "Loading SQL … (only the first time, a few seconds)",
    laeuft: "running …",
    zeit: "Stopped: the query ran for more than 6 seconds.",
    kaputt: "The database could not be loaded. Reload the page or try again later.",
    fehler: (zeile, text) => `Error${zeile ? ` in line ${zeile}` : ""}: ${text}`,
    ergebnis: (i, n) => (n > 1 ? `Result ${i} of ${n}` : "Result"),
    ok: (betroffen) => (betroffen === null ? "OK" : betroffen === 1 ? "OK – 1 row affected" : `OK – ${betroffen} rows affected`),
    keineZeilen: "(no rows)",
    gekuerzt: (n, von) => `${n} of ${von} rows shown`,
    weitereErgebnisse: (n) => (n === 1 ? "1 earlier result hidden" : `${n} earlier results hidden`),
    nachher: "Afterwards in the database",
    urteilOk: "Correct! Your result matches the sample solution.",
    urteilNein: "Not quite yet:",
    urteilFehler: "Your SQL still has an error – look at the message above.",
    urteilKeineTabelle: "Your query returns no result table – is a SELECT missing?",
    urteilMuster: "The sample solution or database of this task does not run itself. Please tell your teacher.",
    urteilZeit: "Stopped: the query ran for more than 6 seconds.",
    hinweis: (h) => {
      switch (h.art) {
        case "spalten":
          return `Your result has ${h.ich} ${h.ich === 1 ? "column" : "columns"}, expected ${h.soll}${h.namen.length ? ` (e.g. ${h.namen.join(", ")})` : ""}.`;
        case "zeilen":
          return `${h.ich} instead of ${h.soll} rows.`;
        case "fehlen":
          return `Rows are missing, e.g. ${h.zeilen.join(", ")}${h.mehr ? ` and ${h.mehr} more` : ""}.`;
        case "zuviel":
          return `These rows do not belong in the result: ${h.zeilen.join(", ")}${h.mehr ? ` and ${h.mehr} more` : ""}.`;
        case "reihenfolge":
          return "The order is wrong – is ORDER BY missing?";
      }
    },
    versuche: (n) => (n === 1 ? "1 attempt" : `${n} attempts`),
    reihenfolgeZaehlt: "The order of the rows matters.",
    tippZeigen: (n) => `Show hint ${n}`,
    tipp: (n) => `Hint ${n}`,
    loesung: "Sample solution",
    loesungZeigen: "Show sample solution",
    loesungAb: (n) => `after ${n} checks`,
    loesungUebernehmen: "Copy into the editor",
    loesungFrage: "Replace your SQL with the sample solution?",
    tutor: "Ask the tutor",
    tutorHinweis: "The tutor sees your SQL and gives hints, but does not write the solution for you.",
    tutorFrage: (aufgabe, tabellen, code, probleme) =>
      `I am working on this SQL task:\n${aufgabe}\n${tabellen ? `\nTables: ${tabellen}\n` : ""}\nMy SQL:\n\`\`\`sql\n${code}\n\`\`\`\n${probleme ? `\nThis does not work yet:\n${probleme}\n` : ""}\nPlease give me a hint where the problem is – but not the finished solution.`,
    sicher: "The database only runs on your device, sealed off and without internet. Every run starts with fresh sample data.",
  },
};
