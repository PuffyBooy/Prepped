"use client";
import type { FocusEvent, FormEvent } from "react";

/**
 * „Wirkt sofort“ für Formulare (wie in den iPhone-Einstellungen): Auswahllisten, Häkchen und Schalter speichern beim
 * Ändern, Text- und Zahlenfelder beim Verlassen des Feldes – ohne „Speichern“-Knopf.
 * Ausgenommen: Felder ohne name, Passwörter, Dateien und alles mit data-kein-auto (z. B. „Key löschen“).
 *
 * Verwendung: <form action={…} {...AUTO_SPEICHERN}>
 */

type Feld = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function sofort(el: Element): el is HTMLSelectElement | HTMLInputElement {
  return el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && ["checkbox", "radio", "range", "date", "color"].includes(el.type));
}

function ausgenommen(el: Feld) {
  return !el.name || el.dataset.keinAuto !== undefined || (el instanceof HTMLInputElement && (el.type === "password" || el.type === "file"));
}

/** Damit das Formular nach dem Speichern (React setzt es zurück) den neuen Wert behält */
function alsGespeichertMerken(el: Feld) {
  if (el instanceof HTMLSelectElement) for (const o of el.options) o.defaultSelected = o.selected;
  else if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) el.defaultChecked = el.checked;
  else el.defaultValue = el.value;
}

function speichern(form: HTMLFormElement) {
  // alle Felder als gespeichert merken (bei Radio-Gruppen auch die anderen)
  for (const el of Array.from(form.elements)) {
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
      if (!ausgenommen(el)) alsGespeichertMerken(el);
    }
  }
  form.requestSubmit();
}

export const AUTO_SPEICHERN = {
  onChange(e: FormEvent<HTMLFormElement>) {
    const t = e.target as Element;
    if (sofort(t) && !ausgenommen(t)) speichern(e.currentTarget);
  },
  onBlur(e: FocusEvent<HTMLFormElement>) {
    const t = e.target as Element;
    if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) || sofort(t) || ausgenommen(t)) return;
    if (t.value !== t.defaultValue) speichern(e.currentTarget);
  },
};
