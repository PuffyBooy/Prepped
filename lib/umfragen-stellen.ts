/**
 * Aktives Feedback (In-App-Mikro-Umfragen): welche Stellen es gibt, was dort gefragt wird und welche Antworten es gibt.
 * Gilt im Browser (components/umfrage/*) und am Server (lib/umfragen.ts) – darum ohne "server-only".
 *
 *   art gesichter: 🙁 😐 🙂 → wert 1 · 2 · 3, danach Chips (gruende) und ein freiwilliges Textfeld
 *   art daumen:    👍 / 👎 → wert 3 / 1 (nur Tutor, immer sichtbar, ohne Häufigkeitsgrenze), danach freiwillig Chips/Text
 *   art skala:     0–10 → wert (Weiterempfehlen), danach freiwilliges Textfeld
 *
 * gruende: Chips, die nach einer nicht so guten Antwort angeboten werden (bei gesichter wert ≤ 2, bei daumen 👎).
 * gutGruende: Chips nach einer guten Antwort (optional).
 * quote: Anteil der Gelegenheiten, bei denen überhaupt gefragt wird (1 = jedes Mal, wenn die Grenzen es erlauben).
 * wiederNachTagen: frühestens so viele Tage nach dem letzten Fragen an dieser Stelle wieder.
 */

export type UmfrageArt = "gesichter" | "daumen" | "skala";

export type UmfrageStelleInfo = {
  name: string;
  frage: string;
  art: UmfrageArt;
  gruende: { schluessel: string; text: string }[];
  gutGruende?: { schluessel: string; text: string }[];
  /** Frage nach den Chips („Was war los?“) */
  nachfrage: string;
  quote: number;
  wiederNachTagen: number;
  /** wer gefragt wird (leer = alle Rollen) */
  rollen?: ("mitglied" | "lehrkraft" | "admin")[];
};

export const UMFRAGE_STELLEN = {
  uebung: {
    name: "Übung fertig",
    frage: "Wie war diese Übung?",
    art: "gesichter",
    nachfrage: "Was hat nicht gepasst?",
    gruende: [
      { schluessel: "zu_schwer", text: "zu schwer" },
      { schluessel: "zu_leicht", text: "zu leicht" },
      { schluessel: "fehler", text: "Fehler drin" },
      { schluessel: "unklar", text: "unklar gestellt" },
    ],
    gutGruende: [
      { schluessel: "passt", text: "genau richtig" },
      { schluessel: "wie_pruefung", text: "wie in der Prüfung" },
    ],
    quote: 0.34,
    wiederNachTagen: 14,
  },
  tutor: {
    name: "Tutor-Antwort",
    frage: "War die Antwort hilfreich?",
    art: "daumen",
    nachfrage: "Was hat gefehlt?",
    gruende: [
      { schluessel: "falsch", text: "falsch" },
      { schluessel: "nicht_verstanden", text: "nicht verstanden" },
      { schluessel: "zu_lang", text: "zu lang" },
      { schluessel: "zu_kurz", text: "zu kurz" },
      { schluessel: "thema_verfehlt", text: "an der Frage vorbei" },
    ],
    gutGruende: [
      { schluessel: "verstanden", text: "jetzt verstanden" },
      { schluessel: "gut_erklaert", text: "gut erklärt" },
      { schluessel: "schnell", text: "schnell geholfen" },
    ],
    quote: 1,
    wiederNachTagen: 0,
  },
  abgabe: {
    name: "Abgabe hochgeladen",
    frage: "Wie einfach war das Abgeben?",
    art: "gesichter",
    nachfrage: "Was war mühsam?",
    gruende: [
      { schluessel: "foto", text: "Foto/Datei hochladen" },
      { schluessel: "nicht_gefunden", text: "nicht gleich gefunden" },
      { schluessel: "langsam", text: "langsam" },
      { schluessel: "unklar", text: "unklar, ob es geklappt hat" },
    ],
    quote: 0.5,
    wiederNachTagen: 14,
    rollen: ["mitglied"],
  },
  lernkarten: {
    name: "Lernkarten-Runde",
    frage: "Hat dir die Runde beim Lernen geholfen?",
    art: "gesichter",
    nachfrage: "Was hat nicht gepasst?",
    gruende: [
      { schluessel: "zu_schwer", text: "zu schwer" },
      { schluessel: "zu_leicht", text: "zu leicht" },
      { schluessel: "fehler", text: "Fehler auf Karten" },
      { schluessel: "zu_viele", text: "zu viele Karten" },
    ],
    quote: 0.34,
    wiederNachTagen: 14,
  },
  probe: {
    name: "Probeschularbeit fertig",
    frage: "Wie gut hat dich der Probetest vorbereitet?",
    art: "gesichter",
    nachfrage: "Was hat nicht gepasst?",
    gruende: [
      { schluessel: "anders", text: "anders als die echte" },
      { schluessel: "zu_schwer", text: "zu schwer" },
      { schluessel: "zu_leicht", text: "zu leicht" },
      { schluessel: "bewertung", text: "Bewertung unfair" },
    ],
    quote: 1,
    wiederNachTagen: 14,
  },
  ki_freigabe: {
    name: "KI-Stoff freigegeben (Lehrkraft)",
    frage: "Passt, was die KI gebaut hat?",
    art: "gesichter",
    nachfrage: "Was war nicht gut?",
    gruende: [
      { schluessel: "fachlich", text: "fachlich falsch" },
      { schluessel: "zu_viel", text: "zu viel" },
      { schluessel: "zu_wenig", text: "zu wenig" },
      { schluessel: "unterricht", text: "passt nicht zum Unterricht" },
    ],
    quote: 0.5,
    wiederNachTagen: 14,
    rollen: ["lehrkraft", "admin"],
  },
  tour: {
    name: "Nach der Einführungs-Tour",
    frage: "Findest du dich in Prepped gut zurecht?",
    art: "gesichter",
    nachfrage: "Wo hakt es?",
    gruende: [
      { schluessel: "menue", text: "Menü unklar" },
      { schluessel: "zu_viel", text: "zu viel auf einmal" },
      { schluessel: "nichts_gefunden", text: "finde meinen Stoff nicht" },
    ],
    quote: 1,
    wiederNachTagen: 365,
  },
  empfehlung: {
    name: "Weiterempfehlen (nach 14 Tagen)",
    frage: "Wie wahrscheinlich empfiehlst du Prepped einer Freundin oder einem Freund?",
    art: "skala",
    nachfrage: "Was fehlt dir am meisten?",
    gruende: [],
    quote: 1,
    wiederNachTagen: 120,
  },
} satisfies Record<string, UmfrageStelleInfo>;

export type UmfrageStelle = keyof typeof UMFRAGE_STELLEN;

export function istUmfrageStelle(s: unknown): s is UmfrageStelle {
  return typeof s === "string" && Object.prototype.hasOwnProperty.call(UMFRAGE_STELLEN, s);
}

export function stelleInfo(s: UmfrageStelle): UmfrageStelleInfo {
  return UMFRAGE_STELLEN[s];
}

/** Ist eine Antwort „nicht so gut“? (dann werden die gruende-Chips angeboten) */
export function istSchlecht(art: UmfrageArt, wert: number) {
  if (art === "skala") return wert <= 6;
  return wert <= (art === "daumen" ? 1 : 2);
}

export const GESICHTER = [
  { wert: 1, zeichen: "🙁", text: "nicht gut" },
  { wert: 2, zeichen: "😐", text: "geht so" },
  { wert: 3, zeichen: "🙂", text: "gut" },
] as const;

export const UMFRAGE_TEXT_MAX = 500;
/** Ereignis im Browser: an einer Stelle fragen (components/umfrage/UmfrageHost.tsx) */
export const UMFRAGE_EREIGNIS = "prepped:umfrage";
