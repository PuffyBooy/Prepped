/**
 * Amtliche Termine der standardisierten Reife- und Diplomprüfung 2027 (schriftliche Klausuren und mündliche
 * Kompensationsprüfungen) für die Seite /ratgeber/matura-countdown.
 *
 * NUR AMTLICHE DATEN: abgeschrieben aus der Verordnung BGBl. II Nr. 19/2025 (Prüfungstermine 2026, 2027 und 2028) und
 * gegengeprüft mit matura.gv.at/pruefungstermine. Uhrzeiten nennt keine der beiden Quellen – deshalb gibt es hier nur
 * Daten. Neue Termine erst eintragen, wenn sie amtlich veröffentlicht sind, und dann STAND anpassen.
 *
 * Schularten laut matura.gv.at: AHS, BHS (berufsbildende höhere Schulen) und BRP (Berufsreifeprüfung).
 * Die Termine sind für alle Schularten gleich; manche Fächer gibt es nur an der AHS (Latein, Griechisch).
 */

/** Tag, an dem die Daten zuletzt mit den Quellen verglichen wurden (JJJJ-MM-TT) – steht auf der Seite */
export const STAND = "2026-12-11";

export const QUELLEN = [
  {
    titel: "matura.gv.at: Prüfungstermine (BMB)",
    url: "https://www.matura.gv.at/pruefungstermine",
  },
  {
    titel:
      "BGBl. II Nr. 19/2025: Verordnung über Prüfungstermine 2026, 2027 und 2028 (RIS)",
    url: "https://ris.bka.gv.at/Dokumente/BgblAuth/BGBLA_2025_II_19/BGBLA_2025_II_19.html",
  },
];

export type Schulart = "AHS" | "BHS" | "BRP";

export type Pruefung = {
  /** z. B. "Deutsch" */
  fach: string;
  /** kurzer Zusatz unter dem Fach, z. B. „als Unterrichtssprache“ */
  zusatz?: string;
  /** JJJJ-MM-TT */
  datum: string;
  schularten: Schulart[];
};

export type Termin = {
  id: "winter" | "haupt" | "herbst";
  /** „Haupttermin 2027“ */
  titel: string;
  /** Schuljahr, zu dem der Termin gehört */
  schuljahr: string;
  /** Satz unter der Überschrift */
  text: string;
  klausuren: Pruefung[];
  /** mündliche Kompensationsprüfung(en) */
  kompensation: Pruefung[];
};

const ALLE: Schulart[] = ["AHS", "BHS", "BRP"];
const AB: Schulart[] = ["AHS", "BHS"];
const AHS: Schulart[] = ["AHS"];
const KOMP = "Mündliche Kompensationsprüfung";

export const TERMINE: Termin[] = [
  {
    id: "haupt",
    titel: "Haupttermin 2027",
    schuljahr: "2026/27",
    text: "Die schriftliche Matura im Frühjahr: der erste Antritt für den Jahrgang 2026/27.",
    klausuren: [
      { fach: "Deutsch", datum: "2027-05-05", schularten: ALLE },
      { fach: "Italienisch", datum: "2027-05-07", schularten: AB },
      {
        fach: "Mathematik / Angewandte Mathematik",
        datum: "2027-05-10",
        schularten: ALLE,
      },
      { fach: "Englisch", datum: "2027-05-11", schularten: ALLE },
      { fach: "Latein", datum: "2027-05-12", schularten: AHS },
      { fach: "Französisch", datum: "2027-05-13", schularten: AB },
      { fach: "Spanisch", datum: "2027-05-14", schularten: AB },
      {
        fach: "Slowenisch, Kroatisch, Ungarisch",
        zusatz: "als Unterrichtssprache",
        datum: "2027-05-14",
        schularten: AB,
      },
      { fach: "Griechisch", datum: "2027-05-21", schularten: AHS },
    ],
    kompensation: [
      { fach: KOMP, datum: "2027-06-01", schularten: ALLE },
      { fach: KOMP, datum: "2027-06-02", schularten: ALLE },
    ],
  },
  {
    id: "herbst",
    titel: "Herbsttermin 2027",
    schuljahr: "2026/27",
    text: "Zweiter Antritt nach dem Haupttermin, z. B. nach einem Nicht genügend.",
    klausuren: [
      { fach: "Griechisch", datum: "2027-09-15", schularten: AHS },
      { fach: "Deutsch", datum: "2027-09-16", schularten: ALLE },
      { fach: "Englisch", datum: "2027-09-17", schularten: ALLE },
      { fach: "Französisch", datum: "2027-09-20", schularten: AB },
      {
        fach: "Mathematik / Angewandte Mathematik",
        datum: "2027-09-21",
        schularten: ALLE,
      },
      { fach: "Spanisch", datum: "2027-09-22", schularten: AB },
      {
        fach: "Slowenisch, Kroatisch, Ungarisch",
        zusatz: "als Unterrichtssprache",
        datum: "2027-09-22",
        schularten: AB,
      },
      { fach: "Italienisch", datum: "2027-09-23", schularten: AB },
      { fach: "Latein", datum: "2027-09-27", schularten: AHS },
    ],
    kompensation: [{ fach: KOMP, datum: "2027-10-12", schularten: ALLE }],
  },
  {
    id: "winter",
    titel: "Wintertermin 2027",
    schuljahr: "2025/26",
    text: "Gehört noch zum Schuljahr 2025/26: für alle, die 2026 maturiert haben und eine Klausur wiederholen.",
    klausuren: [
      { fach: "Latein", datum: "2027-01-08", schularten: AHS },
      { fach: "Deutsch", datum: "2027-01-11", schularten: ALLE },
      { fach: "Englisch", datum: "2027-01-12", schularten: ALLE },
      {
        fach: "Mathematik / Angewandte Mathematik",
        datum: "2027-01-13",
        schularten: ALLE,
      },
      { fach: "Französisch", datum: "2027-01-14", schularten: AB },
      { fach: "Spanisch", datum: "2027-01-15", schularten: AB },
      {
        fach: "Slowenisch, Kroatisch, Ungarisch",
        zusatz: "als Unterrichtssprache",
        datum: "2027-01-15",
        schularten: AB,
      },
      { fach: "Italienisch", datum: "2027-01-18", schularten: AB },
      { fach: "Griechisch", datum: "2027-01-19", schularten: AHS },
    ],
    kompensation: [{ fach: KOMP, datum: "2027-01-28", schularten: ALLE }],
  },
];

/** Heutiges Datum in Wien als JJJJ-MM-TT (der Server läuft evtl. in UTC) */
export function heuteWien(jetzt = new Date()) {
  return jetzt.toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
}

/** Ganze Tage von heute bis zum Datum (beide JJJJ-MM-TT); 0 = heute, negativ = vorbei */
export function tageBis(datum: string, heute: string) {
  return Math.round(
    (Date.parse(`${datum}T00:00:00Z`) - Date.parse(`${heute}T00:00:00Z`)) /
      86_400_000,
  );
}

/** Alle Prüfungen eines Termins, nach Datum */
export function allePruefungen(t: Termin) {
  return [...t.klausuren, ...t.kompensation].sort((a, b) =>
    a.datum.localeCompare(b.datum),
  );
}

export type Ziel = {
  pruefung: Pruefung;
  termin: Termin;
  tage: number;
  erste: boolean;
};

/**
 * Ziel des großen Countdowns: die nächste Prüfung des Jahrgangs 2026/27 (Haupttermin, dann Kompensation, dann Herbst).
 * Der Wintertermin gehört zum Schuljahr davor und zählt hier nicht mit (er steht mit eigener Tageszahl in der Tabelle).
 * undefined = alle Termine 2027 vorbei.
 */
export function naechstesZiel(heute: string): Ziel | undefined {
  const reihe = TERMINE.filter((t) => t.schuljahr === "2026/27").flatMap((t) =>
    allePruefungen(t).map((p) => ({ pruefung: p, termin: t })),
  );
  reihe.sort((a, b) => a.pruefung.datum.localeCompare(b.pruefung.datum));
  const i = reihe.findIndex((x) => tageBis(x.pruefung.datum, heute) >= 0);
  if (i < 0) return undefined;
  return {
    ...reihe[i],
    tage: tageBis(reihe[i].pruefung.datum, heute),
    erste: i === 0,
  };
}

/** Letzter amtlicher Termin 2027 (JJJJ-MM-TT) */
export const LETZTER = TERMINE.flatMap((t) =>
  allePruefungen(t).map((p) => p.datum),
)
  .sort()
  .at(-1)!;

/** „Mi., 5. Mai 2027“ */
export function datumMitTag(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("de-AT", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Vienna",
  });
}

/** „Mittwoch“ */
export function wochentag(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("de-AT", {
    weekday: "long",
    timeZone: "Europe/Vienna",
  });
}

/** „5. Mai 2027“ */
export function datumKurz(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("de-AT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Vienna",
  });
}
