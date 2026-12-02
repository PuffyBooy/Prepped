import { HILFE, type HilfeArtikel, type HilfeGruppe } from "@/lib/hilfe";

/**
 * Themen der Hilfe-Seite (Etappe 6, Vorlage hilfe): ordnet die Anleitungen aus lib/hilfe.ts in Karten.
 * Die Texte bleiben in lib/hilfe.ts; hier nur Gruppierung, Untertitel und Symbol (SVG-Pfade, 24 × 24).
 * Anleitungen ohne Thema landen unter „Weitere“, damit beim Ergänzen von lib/hilfe.ts nichts verloren geht.
 */
export type HilfeThema = { id: string; gruppe: HilfeGruppe; titel: string; unter: string; symbol: string[]; artikel: string[] };

export const HILFE_THEMEN: HilfeThema[] = [
  { id: "konto", gruppe: "schueler", titel: "Erste Schritte & Konto", unter: "Anmelden, App, Sicherheit", symbol: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"], artikel: ["anmelden", "app", "passkeys", "zwei-faktor", "code-per-mail", "konto"] },
  { id: "lernen", gruppe: "schueler", titel: "Lernen", unter: "Stoff finden und lesen", symbol: ["M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6"], artikel: ["stoff", "podcast", "formelsammlung", "postfach"] },
  { id: "ueben", gruppe: "schueler", titel: "Üben & Prüfungen", unter: "Übungen, Probetest, Matura", symbol: ["M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"], artikel: ["pruefungen", "uebungssets", "fehlerheft", "typische-fehler", "matura", "kalender"] },
  { id: "ki-tutor", gruppe: "schueler", titel: "KI-Tutor", unter: "Fragen, Tipps, Foto prüfen", symbol: ["M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z", "M9 11h.01M12 11h.01M15 11h.01"], artikel: ["tutor", "erklaeren", "lernhilfen", "schreiben"] },
  { id: "abgaben-s", gruppe: "schueler", titel: "Abgaben", unter: "Aufgabenblätter abhaken", symbol: ["M9 4h6v3H9zM7 5H5v16h14V5h-2M9 13l2 2 4-4"], artikel: ["abgaben", "teams-schueler", "lehrkraft-fragen"] },
  { id: "gruppen", gruppe: "schueler", titel: "Gruppen & Freund:innen", unter: "Challenges, Kalender, Einladen", symbol: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"], artikel: ["gruppen-challenges", "gruppen-kalender", "gruppen-wer-lernt-was", "gruppen-teilen", "gruppen-baukasten", "einladen"] },
  { id: "kurse", gruppe: "lehrkraft", titel: "Kurse", unter: "Anlegen, einladen, zuweisen", symbol: ["M3 7l9-4 9 4-9 4zM7 9v5c0 1.7 2.2 3 5 3s5-1.3 5-3V9"], artikel: ["kurs-anlegen", "zuweisen", "vorschau", "beispielkurs"] },
  { id: "stoff-bauen", gruppe: "lehrkraft", titel: "Stoff bauen", unter: "Baukasten mit KI", symbol: ["M4 20h4L19 9l-4-4L4 16zM13 7l4 4"], artikel: ["lernseite", "mitschrift-unterricht", "gleich-dazu", "matura-lehrkraft", "neue-bausteine"] },
  { id: "material", gruppe: "lehrkraft", titel: "Material & Videos", unter: "Mediathek, Transkript", symbol: ["M3 6h18v12H3zM10 9l5 3-5 3z"], artikel: ["videos", "mediathek"] },
  { id: "abgaben-l", gruppe: "lehrkraft", titel: "Abgaben & Prüfungen", unter: "80-%-Regel, Termine", symbol: ["M9 4h6v3H9zM7 5H5v16h14V5h-2M9 13l2 2 4-4"], artikel: ["blatt", "teams", "pruefung-eintragen"] },
  { id: "klasse", gruppe: "lehrkraft", titel: "Mit der Klasse", unter: "Mitteilungen, Fragen", symbol: ["M4 4h16v12H8l-4 4z"], artikel: ["mitteilung", "rueckmeldungen"] },
  { id: "verwaltung", gruppe: "admin", titel: "Verwaltung", unter: "KI, Personen, Schalter", symbol: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"], artikel: [] },
];

/** Themen mit ihren Anleitungen; nicht zugeordnete Anleitungen kommen je Gruppe in „Weitere“ bzw. ins Admin-Thema */
export function hilfeThemen(gruppen: readonly HilfeGruppe[]): (HilfeThema & { liste: HilfeArtikel[] })[] {
  const nachId = new Map(HILFE.map((a) => [a.id, a]));
  const vergeben = new Set(HILFE_THEMEN.flatMap((t) => t.artikel));
  const themen: (HilfeThema & { liste: HilfeArtikel[] })[] = [];
  for (const g of gruppen) {
    const rest = HILFE.filter((a) => a.gruppe === g && !vergeben.has(a.id));
    for (const t of HILFE_THEMEN.filter((t) => t.gruppe === g)) {
      const liste = t.artikel.map((id) => nachId.get(id)).filter((a): a is HilfeArtikel => Boolean(a && a.gruppe === g));
      if (t.artikel.length === 0) liste.push(...rest.splice(0));
      if (liste.length) themen.push({ ...t, liste });
    }
    if (rest.length) themen.push({ id: `weitere-${g}`, gruppe: g, titel: "Weitere", unter: "Was sonst noch hilft", symbol: ["M12 5v14M5 12h14"], artikel: [], liste: rest });
  }
  return themen;
}
