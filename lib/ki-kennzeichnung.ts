import type { Metadata } from "next";

/**
 * AI Act Art. 50 Abs. 2: KI-erzeugte Inhalte maschinenlesbar kennzeichnen – einfach und überall gleich:
 *   - im <head>: <meta name="ai-generated" content="true"> (über generateMetadata: { ...kiMeta(true) })
 *   - am Inhalt: data-ki-erstellt="true" (KI_ATTR auf <main> bzw. der Tutor-Antwort)
 * Sichtbar steht dazu jeweils „Von KI erstellt – kann Fehler enthalten“ (Lernseiten, Übungssets, Vorschauen, Tutor).
 */
export const KI_ATTR = { "data-ki-erstellt": "true" } as const;

/** Teil der Metadaten für Seiten mit KI-Inhalt (leer, wenn ki = false) */
export function kiMeta(ki: boolean): Pick<Metadata, "other"> {
  return ki ? { other: { "ai-generated": "true" } } : {};
}
