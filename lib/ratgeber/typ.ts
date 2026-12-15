/**
 * Ratgeber (öffentlich, für Google und KI-Suche): Artikel zu echten Suchfragen wie „Schularbeit vorbereiten“ oder
 * „Zentralmatura Mathematik“, dazu Fach-Seiten. Jeder Artikel ist eine Datei in lib/ratgeber/artikel/, gesammelt in
 * lib/ratgeber/index.ts. Seiten: app/ratgeber/page.tsx (Übersicht) und app/ratgeber/[slug]/page.tsx.
 */

/** Ein Absatz-Block unter einer Zwischenüberschrift (h2). Text ist reiner Text; **fett** ist erlaubt. */
export type Abschnitt = {
  h2: string;
  absaetze: string[];
  /** optionale Aufzählung nach den Absätzen */
  liste?: string[];
  /** true: Liste nummeriert (Schritte) */
  nummeriert?: boolean;
};

/**
 * Kasten „So geht's in Prepped“ mitten im Text: zeigt mit einem echten Bildschirmfoto aus der App, wie man genau den
 * Schritt, den der Abschnitt davor beschreibt, in Prepped macht. Die Tipps im Text bleiben ohne Prepped hilfreich.
 */
export type InPrepped = {
  /** Index in abschnitte: der Kasten steht nach diesem Abschnitt */
  nachAbschnitt: number;
  /** kurze Überschrift, z. B. „Lernkarten aus deinem Heftfoto“ */
  titel: string;
  /** 1–3 kurze Sätze, per du, nur Funktionen, die es wirklich gibt (lib/faq.ts, /funktionen, /so-funktionierts) */
  text: string;
  /** Bild unter public/bilder/ratgeber/, z. B. "/bilder/ratgeber/lernkarten.webp" (Breite 1200, WebP) */
  bild: string;
  /** Höhe des Bildes in Pixel bei Breite 1200 (für width/height, gegen Springen beim Laden) */
  bildHoehe: number;
  alt: string;
  /** "/registrieren" oder "/demo" (ist die Demo aus, zeigt die Seite stattdessen „Kostenlos ausprobieren“ → /registrieren) */
  knopf: { text: string; href: "/registrieren" | "/demo" };
};

/** Themen-Gruppen der Ratgeber-Übersicht, in dieser Reihenfolge (Texte: app/ratgeber/texte.ts gruppen) */
export const RATGEBER_THEMEN = ["matura", "schularbeit", "lernen", "eltern"] as const;
export type RatgeberThema = (typeof RATGEBER_THEMEN)[number];

export type RatgeberArtikel = {
  /** Adresse: /ratgeber/<slug> (Englisch: /en/guides/<slug>) – klein, mit Bindestrich, ohne Umlaute (ae, oe, ue, ss) */
  slug: string;
  /** "ratgeber" = Lern-Tipps-Artikel, "fach" = Seite zu einem Schulfach */
  art: "ratgeber" | "fach";
  /** Gruppe auf der Übersicht /ratgeber (nur art "ratgeber"; Fach-Seiten stehen unter „Nach Fach“) */
  thema?: RatgeberThema;
  /** <title> ohne „| Prepped“ (wird angehängt), höchstens 55 Zeichen, Suchbegriff vorne */
  titel: string;
  /** sichtbare Hauptüberschrift */
  h1: string;
  /** Meta-Beschreibung, 120–155 Zeichen */
  beschreibung: string;
  /** Kurzantwort ganz oben (2–3 Sätze, 40–70 Wörter): beantwortet die Suchfrage direkt – für Google-Snippets und KI-Antworten */
  kurz: string;
  abschnitte: Abschnitt[];
  /** 3–5 Fragen mit Antwort (je 1–3 Sätze) – sichtbar am Ende und als FAQPage für Google */
  fragen: { f: string; a: string }[];
  /** 2–4 Slugs anderer Ratgeber-Artikel zum Weiterlesen */
  verwandt: string[];
  /** Kurzer Hinweis, wie Prepped bei genau diesem Thema hilft (1–2 Sätze, sachlich, kein Werbeton) */
  prepped: string;
  /** Werkzeug zum Artikel (z. B. Notenrechner), als Kasten gleich unter „Kurz gesagt“ */
  werkzeug?: { titel: string; text: string; href: string; knopf: string };
  /** 1–2 Kästen „So geht's in Prepped“ im Text (Fach-Seiten: 1) */
  inPrepped?: InPrepped[];
  /**
   * Slug des passenden Artikels in der anderen Sprache (nur wenn es wirklich denselben Artikel gibt): steht beim
   * englischen Artikel und gilt in beide Richtungen (lib/ratgeber/index.ts artikelFassungen). Artikel sind pro Sprache
   * eigene Texte, keine Übersetzungen.
   */
  gegenstueck?: string;
  /** Datum der letzten inhaltlichen Prüfung, JJJJ-MM-TT */
  aktualisiert: string;
  /** Quellen für Fakten (amtliche Seiten wie matura.gv.at, bmb.gv.at, ris.bka.gv.at) – werden unten verlinkt */
  quellen?: { titel: string; url: string }[];
};
