/**
 * „Was ist neu?“ auf der Startseite: kurze Hinweise nach einem Update. Jede Person sieht nur, was nach ihrer
 * Registrierung dazugekommen ist und was sie noch nicht weggeklickt hat. Neue Einträge oben anfügen.
 */
export type Neuigkeit = { id: string; datum: string; titel: string; text: string; link?: { href: string; text: string }; fuer: ("mitglied" | "lehrkraft" | "admin")[] };

const ALLE = ["mitglied", "lehrkraft", "admin"] as Neuigkeit["fuer"];
const LEHRKRAEFTE = ["lehrkraft", "admin"] as Neuigkeit["fuer"];

export const NEUIGKEITEN: Neuigkeit[] = [
  { id: "hilfe", datum: "2026-11-19", titel: "Hilfe zu allem", text: "Kurze Anleitungen zu jeder Funktion – auch über Strg+K findbar. Der Tutor weiß jetzt auch, wo in Prepped was ist.", link: { href: "/hilfe", text: "Zur Hilfe" }, fuer: ALLE },
  { id: "beispielkurs", datum: "2026-11-19", titel: "Beispielkurs und Schüler-Vorschau", text: "Probier alles gefahrlos in einem Beispielkurs mit erfundenen Schüler:innen aus – und sieh dir deine Kurse so an, wie deine Klasse sie sieht.", link: { href: "/unterricht", text: "Zu Meine Kurse" }, fuer: LEHRKRAEFTE },
  { id: "teams", datum: "2026-11-19", titel: "Aufgabenblätter in Teams", text: "Auf der Seite eines Aufgabenblatts: „Als Teams-Aufgabe anlegen“ – Link, Titel und Anleitung sind schon ausgefüllt.", fuer: LEHRKRAEFTE },
  { id: "erklaeren", datum: "2026-11-19", titel: "Erklär's mir", text: "Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse fragt nach – am Ende sagt sie dir, was gefehlt hat.", link: { href: "/uebungen", text: "Ausprobieren" }, fuer: ["mitglied"] },
  { id: "heute", datum: "2026-11-18", titel: "Neue Startseite", text: "„Heute“ zeigt, was ansteht und wo du zuletzt warst. Der große Tutor hat jetzt seinen eigenen Platz in der Leiste.", fuer: ALLE },
  { id: "ueben", datum: "2026-11-18", titel: "Eigene Übungen, Fehlerheft, Podcasts", text: "Lass dir Übungssets aus deinem Stoff bauen, wiederhole Fehler im Fehlerheft und hör dir Themen als Podcast an.", link: { href: "/uebungen", text: "Zu Üben" }, fuer: ["mitglied"] },
];

/** Was diese Person noch nicht kennt (neuer als Registrierung und als „gelesen bis“), höchstens 4 */
export function neuigkeitenFuer(rolle: Neuigkeit["fuer"][number], erstelltAm: Date, gelesenAm: Date | null): Neuigkeit[] {
  const tag = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(d);
  const ab = [tag(erstelltAm), gelesenAm ? tag(gelesenAm) : ""].sort().at(-1)!;
  return NEUIGKEITEN.filter((n) => n.fuer.includes(rolle) && n.datum > ab).slice(0, 4);
}
