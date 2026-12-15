"use client";

/**
 * Baukasten-Felder des Informatik-Bausteins „code“ (Schalter code_feld), eingebunden in lib/baukasten/puck-config.tsx:
 * Sprache (Python/JavaScript), Titel, Aufgabe (Markdown), Startcode und Musterlösung (Monospace, Tab rückt ein),
 * Tests (Aufruf + erwartetes Ergebnis, sichtbar oder versteckt), bis zu 3 gestufte Tipps, Eingabe für input()/prompt().
 */
import type { ReactElement } from "react";
import type { CustomField, Field, Fields } from "@puckeditor/core";
import { CODE_SPRACHE_NAME, CODE_SPRACHEN, MAX_CODE, MAX_TESTS, MAX_TIPPS } from "@/lib/code/baustein";

type Props = Record<string, unknown>;

const text = (label: string): Field => ({ type: "text", label });
const lang = (label: string): Field => ({ type: "textarea", label });

/** Code-Feld: Textarea in Monospace; Tab fügt 4 Leerzeichen ein (statt zum nächsten Feld zu springen) */
function codeFeld(label: string, feld: string): CustomField<string | undefined> {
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
            rows={Math.min(20, Math.max(4, wert.split("\n").length + 1))}
            readOnly={readOnly}
            value={wert}
            maxLength={MAX_CODE}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            style={{ whiteSpace: "pre", overflowX: "auto", tabSize: 4 }}
            onKeyDown={(e) => {
              if (e.key !== "Tab" || e.shiftKey || readOnly) return;
              e.preventDefault();
              const t = e.currentTarget;
              const von = t.selectionStart;
              const bis = t.selectionEnd;
              const neu = wert.slice(0, von) + "    " + wert.slice(bis);
              onChange(neu);
              requestAnimationFrame(() => t.setSelectionRange(von + 4, von + 4));
            }}
            onChange={(e) => onChange(e.target.value)}
          />
          <span className="klein leise">Tab rückt um 4 Leerzeichen ein. Mit Umschalt+Tab verlässt du das Feld.</span>
        </label>
      );
    },
  };
}

/** Gestufte Tipps (höchstens 3): erst ein Denkanstoß, dann konkreter – ohne die Lösung */
export const tippsFeld: CustomField<string[] | undefined> = {
  type: "custom",
  label: "Tipps",
  render: ({ value, onChange, readOnly, name }): ReactElement => {
    const werte = value ?? [];
    return (
      <div className="bk-feld-liste" data-feld="code-tipps">
        <span className="bk-feld-titel">Gestufte Tipps (höchstens {MAX_TIPPS}, ohne die Lösung)</span>
        {werte.map((w, i) => (
          <div key={i} className="reihe">
            <textarea name={`${name}.${i}`} value={w} rows={2} readOnly={readOnly} placeholder={i === 0 ? "Erst ein Denkanstoß …" : `Tipp ${i + 1} (konkreter)`} onChange={(e) => onChange(werte.map((x, j) => (j === i ? e.target.value : x)))} />
            {!readOnly && (
              <button type="button" className="knopf geist klein" aria-label="Tipp entfernen" onClick={() => onChange(werte.filter((_, j) => j !== i))}>
                ✕
              </button>
            )}
          </div>
        ))}
        {!readOnly && werte.length < MAX_TIPPS && (
          <button type="button" className="knopf geist klein" onClick={() => onChange([...werte, ""])}>
            + Tipp
          </button>
        )}
      </div>
    );
  },
};

export const CODE_FELDER: Fields = {
  sprache: { type: "radio", label: "Sprache", options: CODE_SPRACHEN.map((s) => ({ label: CODE_SPRACHE_NAME[s], value: s })) },
  titel: text("Titel"),
  text: lang("Aufgabe (Markdown) – z. B. „Schreib eine Funktion finde(liste, ziel) …“"),
  start: codeFeld("Startcode (steht am Anfang im Feld der Schüler:innen)", "code-start") as Field,
  loesung: codeFeld("Musterlösung (erst nach 3 Versuchen sichtbar; Tests, an denen sie scheitert, fallen weg)", "code-loesung") as Field,
  tests: {
    type: "array",
    label: `Tests (höchstens ${MAX_TESTS}) – Aufruf und erwartetes Ergebnis in der Sprache des Bausteins`,
    arrayFields: {
      name: text("Name (z. B. findet 15)"),
      aufruf: text("Aufruf (z. B. finde([4, 8, 15], 15))"),
      erwartet: text("Erwartet (z. B. 2)"),
      sichtbar: {
        type: "radio",
        label: "Sichtbar?",
        options: [
          { label: "Sichtbar", value: true },
          { label: "Versteckt (erst nach dem Prüfen)", value: false },
        ],
      },
    },
    defaultItemProps: { name: "", aufruf: "", erwartet: "", sichtbar: true },
    getItemSummary: (x: Props, i?: number) => String((x.name as string) || (x.aufruf as string) || `Test ${(i ?? 0) + 1}`).slice(0, 60) + (x.sichtbar === false ? " (versteckt)" : ""),
    max: MAX_TESTS,
  },
  tipps: tippsFeld as Field,
  eingabe: lang("Eingabe für input() / prompt() – eine Zeile pro Aufruf (darf leer sein)"),
};
