/**
 * Die offizielle Formelsammlung für die schriftliche Mathematik-Matura (SRDP: Mathematik AHS, Angewandte Mathematik BHS,
 * Berufsreifeprüfung), herausgegeben vom Bildungsministerium. Die Datei liegt in public/formelsammlung/ und wird über
 * /api/formelsammlung ausgeliefert (nur angemeldet). Neue Fassung: PDF ersetzen und STAND/KAPITEL anpassen.
 * Läuft im Browser und am Server.
 */

export const FORMELSAMMLUNG = {
  titel: "Formelsammlung Mathematik (SRDP)",
  untertitel: "Mathematik (AHS) · Angewandte Mathematik (BHS) · Berufsreifeprüfung Mathematik",
  stand: "1. Dezember 2022",
  herausgeber: "Bundesministerium für Bildung, Wissenschaft und Forschung",
  /** neueste Fassung immer dort */
  original: "https://www.matura.gv.at/",
  /** Lizenz der SRDP-Materialien (matura.gv.at): CC BY 4.0 – Quelle und Lizenz müssen dabeistehen, kein Wappen */
  lizenzUrl: "https://creativecommons.org/licenses/by/4.0/deed.de",
  datei: "public/formelsammlung/srdp-mathematik.pdf",
  dateiname: "SRDP-Formelsammlung-Mathematik.pdf",
  seiten: 24,
};

/** Kapitel mit Seite im PDF (Seitenzahl im Heft = Seite im PDF) */
export const FORMELSAMMLUNG_KAPITEL: { nr: number; titel: string; seite: number }[] = [
  { nr: 1, titel: "Mengen", seite: 3 },
  { nr: 2, titel: "Vorsilben", seite: 3 },
  { nr: 3, titel: "Potenzen", seite: 3 },
  { nr: 4, titel: "Logarithmen", seite: 4 },
  { nr: 5, titel: "Quadratische Gleichungen", seite: 4 },
  { nr: 6, titel: "Ebene Figuren", seite: 5 },
  { nr: 7, titel: "Körper", seite: 6 },
  { nr: 8, titel: "Trigonometrie", seite: 7 },
  { nr: 9, titel: "Komplexe Zahlen", seite: 8 },
  { nr: 10, titel: "Vektoren", seite: 8 },
  { nr: 11, titel: "Geraden", seite: 9 },
  { nr: 12, titel: "Matrizen", seite: 10 },
  { nr: 13, titel: "Folgen und Reihen", seite: 11 },
  { nr: 14, titel: "Änderungsmaße", seite: 11 },
  { nr: 15, titel: "Wachstums- und Abnahmeprozesse", seite: 12 },
  { nr: 16, titel: "Ableitung und Integral", seite: 13 },
  { nr: 17, titel: "Differenzialgleichungen 1. Ordnung", seite: 14 },
  { nr: 18, titel: "Statistik", seite: 15 },
  { nr: 19, titel: "Wahrscheinlichkeit", seite: 16 },
  { nr: 20, titel: "Lineare Regression", seite: 18 },
  { nr: 21, titel: "Finanzmathematik", seite: 19 },
  { nr: 22, titel: "Investitionsrechnung", seite: 20 },
  { nr: 23, titel: "Kosten- und Preistheorie", seite: 21 },
  { nr: 24, titel: "Technisch-naturwissenschaftliche Grundlagen", seite: 22 },
];

/** Adresse des PDFs; mit Seite springt der PDF-Betrachter des Browsers gleich dorthin */
export function formelsammlungPdf(seite?: number) {
  return `/api/formelsammlung${seite ? `#page=${seite}` : ""}`;
}

/** Gehört ein Fach (Slug) dazu? */
export function istMathe(fach: string | null | undefined) {
  return Boolean(fach) && /^(mathematik|mathe|angewandte-mathematik)/.test(String(fach));
}

/** Für die KI (Matura-Training, Übungssets, Lernseiten in Mathematik, Tutor): Schreibweise wie in der Formelsammlung */
export const FORMELSAMMLUNG_REGEL = `Offizielle Formelsammlung: Bei der Mathematik-Matura (AHS, BHS, Berufsreifeprüfung) ist die SRDP-Formelsammlung des Bildungsministeriums (Stand ${FORMELSAMMLUNG.stand}) erlaubt; Prepped zeigt sie unter /formelsammlung. Halte dich an ihre Schreibweise: Malpunkt ($a \\cdot b$), Intervalle mit Strichpunkt ($[a; b]$), Dezimalkomma, $\\ln$, $\\lg$, $\\log_a$, Stammfunktion $F$ mit $F' = f$, bestimmtes Integral $\\int_a^b f(x)\\,\\mathrm{d}x = F(b) - F(a)$, Rotationsvolumen $V_x = \\pi \\cdot \\int_a^b y^2\\,\\mathrm{d}x$, Normalverteilung $N(\\mu; \\sigma^2)$. Was dort steht, muss niemand auswendig können – frag es nicht als reines Auswendigwissen ab; in Tipps darfst du auf das Kapitel verweisen (z. B. „Formelsammlung, Kap. 16 Ableitung und Integral“). Kapitel: ${FORMELSAMMLUNG_KAPITEL.map((k) => `${k.nr} ${k.titel}`).join(", ")}.`;
