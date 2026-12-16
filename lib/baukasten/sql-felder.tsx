"use client";

/**
 * Baukasten-Felder der SQL-Übung (Schalter sql_uebung), eingebunden in lib/baukasten/puck-config.tsx: Titel, Aufgabe,
 * Beispiel-Datenbank (großes Monospace-Feld mit CREATE TABLE + INSERT), Start-SQL, Musterlösung, optionale
 * Prüf-Abfrage (für UPDATE/INSERT/DELETE-Aufgaben), „Reihenfolge zählt“ und bis zu 3 gestufte Tipps.
 */
import type { ReactElement } from "react";
import type { CustomField, Field, Fields } from "@puckeditor/core";
import { MAX_SQL, MAX_SQL_PRUEFUNG, MAX_SQL_SCHEMA, SCHUL_DB } from "@/lib/code/sql-baustein";
import { tippsFeld } from "./code-felder";

const text = (label: string): Field => ({ type: "text", label });
const lang = (label: string): Field => ({ type: "textarea", label });

/** SQL-Feld: Textarea in Monospace; Tab fügt 4 Leerzeichen ein */
function sqlFeld(label: string, feld: string, max: number, hilfe: string, groesse = 20): CustomField<string | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const wert = value ?? "";
      return (
        <label className="bk-feld-liste" data-feld={feld}>
          <span className="bk-feld-titel">{label}</span>
          <textarea
            className="mono"
            name={name}
            rows={Math.min(groesse, Math.max(3, wert.split("\n").length + 1))}
            readOnly={readOnly}
            value={wert}
            maxLength={max}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            style={{ whiteSpace: "pre", overflowX: "auto", tabSize: 4 }}
            onKeyDown={(e) => {
              if (e.key !== "Tab" || e.shiftKey || readOnly) return;
              e.preventDefault();
              const t = e.currentTarget;
              const von = t.selectionStart;
              onChange(wert.slice(0, von) + "    " + wert.slice(t.selectionEnd));
              requestAnimationFrame(() => t.setSelectionRange(von + 4, von + 4));
            }}
            onChange={(e) => onChange(e.target.value)}
          />
          <span className="klein leise">{hilfe}</span>
          {feld === "sql-schema" && !readOnly && !wert.trim() && (
            <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => onChange(SCHUL_DB)}>
              Beispiel einfügen: Schul-Datenbank (klasse, schueler, note)
            </button>
          )}
        </label>
      );
    },
  };
}

export const SQL_FELDER: Fields = {
  titel: text("Titel"),
  text: lang("Aufgabe (Markdown) – z. B. „Wie viele Schüler:innen sind in jeder Klasse?“"),
  schema: sqlFeld("Beispiel-Datenbank (CREATE TABLE und INSERT)", "sql-schema", MAX_SQL_SCHEMA, "Läuft vor jedem Ausführen in einer frischen Datenbank (Postgres). Die Schüler:innen sehen die Tabellen und können sie durchblättern.", 30) as Field,
  start: sqlFeld("Start-SQL (steht am Anfang im Feld der Schüler:innen)", "sql-start", MAX_SQL, "Darf leer sein.", 12) as Field,
  loesung: sqlFeld("Musterlösung (Pflicht; ihr Ergebnis ist der Maßstab, sichtbar nach 3 Prüf-Versuchen)", "sql-loesung", MAX_SQL, "Verglichen wird die letzte Ergebnistabelle – Spaltennamen zählen nicht, nur die Anzahl der Spalten und die Zeilen.", 16) as Field,
  pruefung: sqlFeld(
    "Prüf-Abfrage (optional, für UPDATE/INSERT/DELETE/CREATE-Aufgaben)",
    "sql-pruefung",
    MAX_SQL_PRUEFUNG,
    "Ein SELECT, das nach dem SQL der Schüler:innen läuft – z. B. SELECT * FROM klasse ORDER BY id. Dann wird dessen Ergebnis verglichen.",
    8,
  ) as Field,
  reihenfolge: {
    type: "radio",
    label: "Zählt die Reihenfolge der Zeilen?",
    options: [
      { label: "Nein (beliebige Reihenfolge)", value: false },
      { label: "Ja (ORDER BY verlangt)", value: true },
    ],
  },
  tipps: tippsFeld as Field,
};
