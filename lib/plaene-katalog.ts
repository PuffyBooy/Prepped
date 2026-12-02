/**
 * Etappe 3: Was ein Plan freischalten kann (Funktionen) und welche Grenzen er setzt. Ohne Server-Code, damit auch
 * Browser-Komponenten (Plus-Abzeichen, „Das kann Plus“) die Texte kennen. Welche Pläne was dürfen, steht in der
 * Datenbank (Tabelle plan) und ist im Admin unter Pläne änderbar – hier stehen nur Namen, Texte und Vorgaben.
 */

export const FUNKTIONEN = {
  tutor_foto: { name: "Fotos im Tutor", text: "Schick dem Tutor ein Foto von Heft, Arbeitsblatt oder Tafel." },
  tutor_muendlich: { name: "Mündlich mit dem Tutor", text: "Sprich mit dem Tutor und lass dich mündlich prüfen." },
  ki_uebungen: { name: "Eigene Übungen mit KI", text: "Lass dir Übungen, Lernkarten und Zusammenfassungen zu deinem Stoff bauen." },
  probetest: { name: "Probetests", text: "Teste dich wie bei einer echten Schularbeit, mit Lösungen." },
  matura: { name: "Matura-Training", text: "Übe mit Aufgaben im Format der Matura." },
  podcast: { name: "Podcasts und Hörfassung", text: "Hör dir den Stoff als Podcast an, zum Beispiel unterwegs." },
  stapel_mehr_seiten: { name: "Hochladen: Übungen und Probetests", text: "Beim Stoff-Hochladen baut die KI auch Übungen und Probetests." },
  stapel_nochmal: { name: "Hochladen: Nochmal mit Hinweis", text: "Lass ein Thema mit eigenem Hinweis neu bauen." },
} as const;
export type Funktion = keyof typeof FUNKTIONEN;
export const FUNKTIONS_LISTE = Object.keys(FUNKTIONEN) as Funktion[];

export const GRENZEN = {
  tutor_fragen_tag: { name: "Tutor-Fragen pro Tag", einheit: "Fragen" },
  stapel_pro_monat: { name: "Hochlade-Stapel pro Monat", einheit: "Stapel" },
  stapel_max_dateien: { name: "Dateien pro Stapel", einheit: "Dateien" },
} as const;
export type Grenze = keyof typeof GRENZEN;
export const GRENZEN_LISTE = Object.keys(GRENZEN) as Grenze[];

/** KI-Aufgaben, für die ein Plan ein eigenes Modell haben kann (leer = Vorgabe aus Admin → KI) */
export const AUFGABEN = {
  tutor: "Tutor und Fragen",
  seiten: "Seitenbau und Werkzeuge",
} as const;
export type Aufgabe = keyof typeof AUFGABEN;

/** Woher jemand seine Rechte hat */
export type PlanQuelle = "admin" | "zuweisung" | "gruppen_pass" | "gruender" | "startphase" | "gratis";

/** Was im Browser über den eigenen Plan bekannt sein darf */
export type PlanInfo = {
  schluessel: string;
  name: string;
  quelle: PlanQuelle;
  /** bis wann der Plan (bzw. die Startphase / der Gründer-Vorteil) gilt, als YYYY-MM-DD; null = ohne Ende */
  bis: string | null;
  /** in der Startphase ist Plus für alle frei */
  startphase: { aktiv: boolean; bis: string | null; vorankuendigung: boolean };
  gruender: boolean;
  /** Funktionen, die diese Person gerade nutzen darf */
  funktionen: Funktion[];
};

/** Text für den Startphase-Hinweis, z. B. „Startphase: Plus gratis bis 31.8.2027“ */
export function startphaseText(bis: string | null) {
  return bis ? `Startphase: Plus gratis bis ${datumDeutsch(bis)}` : "Startphase: Plus gratis";
}

export function datumDeutsch(iso: string) {
  const [j, m, t] = iso.slice(0, 10).split("-").map(Number);
  return `${t}.${m}.${j}`;
}

/** Tooltip am Plus-Abzeichen: in der Startphase „Startphase: Plus gratis bis …“, sonst ein kurzer Satz */
export function plusTitel(startphase: { aktiv: boolean; bis: string | null }) {
  return startphase.aktiv ? startphaseText(startphase.bis) : "Plus-Funktion – unter Konto → Plan mit einem Code freischalten";
}

/**
 * Für die Oberfläche: was diese Person gerade darf (frei), welche Funktionen Plus sind (im Gratis-Plan aus – dort steht
 * das Plus-Abzeichen, auch in der Startphase) und der Tooltip-Text fürs Abzeichen.
 */
export type PlusAnzeige = { frei: Record<Funktion, boolean>; plus: Record<Funktion, boolean>; titel: string };

/** Freundlicher Text, wenn eine Plus-Funktion gesperrt ist (Server-Fehler, Tutor-Werkzeuge) */
export function plusText(f: Funktion) {
  return `${FUNKTIONEN[f].name} gehört zu Plus. Unter Konto → Plan kannst du einen Code einlösen.`;
}
