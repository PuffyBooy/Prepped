/**
 * Kleine Brücke zur Nutzungsmessung (components/NutzungMessen.tsx) für andere Teile der App – ohne PostHog-Code zu laden.
 * Ist die Messung aus (keine Einwilligung, unter 14, kein Schlüssel), passiert nichts.
 *
 * Eigene Ereignisse stehen alle in NutzungEreignisse (Name → Merkmale), damit sich niemand vertippt. Merkmale NUR
 * feste Wörter, Wahrheitswerte, kleine Zahlen und Slugs aus unseren Inhalten (Fach, Thema) – nie Namen, Eingetipptes,
 * Suchtext oder Titel von selbst angelegten Sachen.
 */
type Merkmale = Record<string, string | number | boolean>;

type Fenster = Window & {
  __preppedNutzung?: { ereignis: (name: string, eigenschaften?: Merkmale) => void; stoppen: () => void };
};

/** Funktionen für „funktion_genutzt“ */
export type NutzungFunktion =
  | "tutor"
  | "hochladen"
  | "uebung"
  | "karteikarten"
  | "formelsammlung"
  | "lernseite"
  | "mitschriften"
  | "pruefungen"
  | "suche"
  | "baukasten"
  | "gruppen"
  | "kalender";

/** Wo gesucht wurde (für „suche_ohne_treffer“) */
export type SuchBereich = "sofort" | "suche" | "schnellsuche" | "schulsuche";

/** Wie eine Einladung weitergegeben wurde */
export type EinladeWeg = "link_kopiert" | "whatsapp" | "benutzername";

/** Alle eigenen Ereignisse mit ihren Merkmalen */
export type NutzungEreignisse = {
  /** Trichter Startseite → Registrieren → Schritt 2 → abgeschickt → fertig */
  registrierung_schritt_2: { einladung: boolean };
  registrierung_abgeschickt: { einladung: boolean };
  /** Konto wirklich angelegt (einmal je Konto); weg: Formular mit E-Mail oder Google/Apple */
  registrierung_fertig: { einladung: boolean; rolle: string; weg: "email" | "sozial" };
  /** Funktion benutzt – höchstens einmal je Funktion und Seite, bis neu geladen wird (funktionGenutzt) */
  funktion_genutzt: { funktion: NutzungFunktion };
  /** Erster Erfolg: Lernseite ganz abgehakt, Übung fertig, Lernkarten-Runde geschafft */
  lern_erfolg: { art: "lernseite" | "uebung" | "karteikarten"; fach?: string };
  /** Übungsset angefangen, aber vor dem Ende verlassen */
  uebung_abgebrochen: { erledigt: number; gesamt: number; modus: "ueben" | "pruefung"; fach?: string };
  /** Seite verlassen oder neues Gespräch, während die Tutor-Antwort noch lief */
  tutor_abgebrochen: { wie: "verlassen" | "neues_gespraech"; seite: boolean };
  /** Suche ohne Treffer (nur die letzte Suche nach einer Pause, ohne Suchtext) */
  suche_ohne_treffer: { bereich: SuchBereich; woerter: number; fach?: string };
  /** Einladung weitergegeben; ort: Freunde-Seite, Konto oder Gruppe */
  einladung_geteilt: { weg: EinladeWeg; ort: "freunde" | "konto" | "gruppe" };
};
export type NutzungEreignisName = keyof NutzungEreignisse;

/** Ereignisse, bevor die Messung bereit ist (die Brücke kommt erst nach der Seite, PostHog lädt nach) */
const vorgemerkt: [string, Merkmale][] = [];

/** Für components/NutzungMessen.tsx: ein Ereignis aufheben, bis PostHog geladen ist (höchstens 30) */
export function nutzungVormerken(name: string, eigenschaften?: Merkmale) {
  if (vorgemerkt.length < 30) vorgemerkt.push([name, eigenschaften ?? {}]);
}

/** Für components/NutzungMessen.tsx: aufgehobene Ereignisse herausnehmen (zum Schicken oder Verwerfen) */
export function nutzungVorgemerkte(): [string, Merkmale][] {
  return vorgemerkt.splice(0);
}

/** Eigenes Ereignis, z. B. „registrierung_schritt_2“. Keine Personendaten oder Eingaben als Eigenschaften! */
export function nutzungEreignis<N extends NutzungEreignisName>(name: N, eigenschaften: NutzungEreignisse[N]) {
  try {
    const m: Merkmale = {};
    for (const [k, w] of Object.entries(eigenschaften)) if (w !== undefined) m[k] = w as string | number | boolean;
    const bruecke = (window as Fenster).__preppedNutzung;
    if (bruecke) bruecke.ereignis(name, m);
    else nutzungVormerken(name, m);
  } catch {
    /* Messung darf nie stören */
  }
}

/** sessionStorage: Registrierung abgeschickt ({ einladung }) – BestaetigenFormular meldet dann einmal „registrierung_fertig“ */
export const REGISTRIERUNG_NEU = "prepped_registrierung_neu";

/** schon gemeldet (diese Seite, bis neu geladen wird) */
const einmal = new Set<string>();

/** true beim ersten Aufruf mit diesem Schlüssel, danach false (bis die Seite neu geladen wird) */
export function nutzungEinmal(schluessel: string): boolean {
  if (einmal.has(schluessel)) return false;
  einmal.add(schluessel);
  return true;
}

/** „funktion_genutzt“ – je Funktion und Adresse nur einmal, nicht bei jedem Tippen oder Klick */
export function funktionGenutzt(funktion: NutzungFunktion) {
  let pfad = "";
  try {
    pfad = location.pathname;
  } catch {
    /* ohne Fenster */
  }
  if (nutzungEinmal(`funktion:${funktion}:${pfad}`)) nutzungEreignis("funktion_genutzt", { funktion });
}

const SUCH_FUNKTION: Record<SuchBereich, NutzungFunktion | null> = { sofort: "suche", suche: "suche", schnellsuche: "suche", schulsuche: null };
const suchUhren = new Map<SuchBereich, ReturnType<typeof setTimeout>>();

/**
 * Ergebnis einer Suche melden – OHNE Suchtext, nur die Zahl der Wörter. Gezählt wird nur die letzte Suche nach 1,5 s
 * Pause (jede neue Meldung ersetzt die vorige): dann „funktion_genutzt“ (suche) und bei 0 Treffern „suche_ohne_treffer“.
 * treffer = null: noch keine Antwort bzw. Suche geändert/geleert → nichts melden.
 */
export function sucheGemeldet(bereich: SuchBereich, woerter: number, treffer: number | null, fach?: string) {
  clearTimeout(suchUhren.get(bereich));
  suchUhren.delete(bereich);
  if (treffer === null || woerter <= 0) return;
  suchUhren.set(
    bereich,
    setTimeout(() => {
      suchUhren.delete(bereich);
      const f = SUCH_FUNKTION[bereich];
      if (f) funktionGenutzt(f);
      if (treffer === 0) nutzungEreignis("suche_ohne_treffer", { bereich, woerter, fach });
    }, 1500),
  );
}

/** Wörter in einer Suche zählen (nur die Zahl verlässt das Gerät) */
export function woerterZaehlen(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Ab sofort nicht mehr messen und die Kennung am Gerät löschen (z. B. „unter 14“ bei der Registrierung) */
export function nutzungStoppen() {
  nutzungVorgemerkte();
  try {
    (window as Fenster).__preppedNutzung?.stoppen();
    sessionStorage.setItem("prepped_nutzung_aus", "1");
  } catch {
    /* egal */
  }
  phLoeschen();
}

/** PostHog-Einträge im localStorage/sessionStorage entfernen */
export function phLoeschen() {
  for (const speicher of [globalThis.localStorage, globalThis.sessionStorage]) {
    try {
      for (const k of Object.keys(speicher ?? {})) if (k.startsWith("ph_") || k.startsWith("__ph")) speicher.removeItem(k);
    } catch {
      /* privat */
    }
  }
}
