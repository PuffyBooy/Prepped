/**
 * „Was ist neu?“ auf der Startseite: kurze Hinweise nach einem Update. Jede Person sieht nur, was nach ihrer
 * Registrierung dazugekommen ist und was sie noch nicht weggeklickt hat. Neue Einträge oben anfügen.
 */
export type Neuigkeit = { id: string; datum: string; titel: string; text: string; link?: { href: string; text: string }; fuer: ("mitglied" | "lehrkraft" | "admin")[] };

const ALLE = ["mitglied", "lehrkraft", "admin"] as Neuigkeit["fuer"];
const LEHRKRAEFTE = ["lehrkraft", "admin"] as Neuigkeit["fuer"];

export const NEUIGKEITEN: Neuigkeit[] = [
  { id: "ueberwachung", datum: "2026-11-23", titel: "Überwachung mit Alarmen", text: "Antwortzeiten, Fehler, KI-Dienste, Speicher und Festplatte als Verlauf – und eine Mail, wenn etwas nicht passt (Festplatte fast voll, Backup zu alt …).", link: { href: "/admin/ueberwachung", text: "Ansehen" }, fuer: ["admin"] },
  { id: "updates-knopf", datum: "2026-11-23", titel: "Updates ohne Ausfall, Testsystem", text: "Updates laufen jetzt ohne Unterbrechung, wahlweise nur auf Knopfdruck, mit Rückweg zur vorigen Version. Neu: ein Testsystem mit entschärften Daten zum Ausprobieren.", link: { href: "/admin/updates", text: "Updates" }, fuer: ["admin"] },
  { id: "lueckenlos", datum: "2026-11-23", titel: "Sicherung auf die Minute", text: "Die Datenbank lässt sich jetzt auf jeden Zeitpunkt der letzten 8 Tage zurücksetzen. Jede Nacht wird die Wiederherstellung getestet; außer Haus wird verschlüsselt gesichert.", link: { href: "/admin/system#lueckenlos", text: "Zustand & Backup" }, fuer: ["admin"] },
  { id: "hintergrund", datum: "2026-11-23", titel: "Hintergrund-Arbeit übersteht Neustarts", text: "Transkripte, PDF-Aufbereitung, Seitenbau und Podcasts laufen über eine Warteschlange: nach einem Neustart geht es weiter, bei Überlastung wird später nochmal versucht.", link: { href: "/admin/jobs", text: "Hintergrund" }, fuer: ["admin"] },
  { id: "grosse-pdfs", datum: "2026-11-23", titel: "Große PDFs ganz lesen lassen", text: "PDFs über 20 MB oder 100 Seiten (z. B. ein eingescanntes Buch) bereitet die KI nach dem Hochladen einmal in Teilen auf. Beim Seitenbau fällt dann nichts mehr weg.", link: { href: "/hilfe#lernseite", text: "So geht's" }, fuer: LEHRKRAEFTE },
  { id: "datei-grenze", datum: "2026-11-23", titel: "Grenze für Dateien einstellbar", text: "Unter Material & Videos stellst du jetzt auch ein, wie groß PDFs und andere Dateien sein dürfen (Standard 30 MB, bis 200 MB).", link: { href: "/admin/material", text: "Einstellen" }, fuer: ["admin"] },
  { id: "videos", datum: "2026-11-23", titel: "Videos mit Transkript und Video-Stellen", text: "Hochgeladene Videos werden automatisch abgeschrieben. Die KI baut daraus Seiten mit „📺 ab 12:34“-Verweisen, und der Tutor kennt deine Videos. Neu auch: Mitschriften aus dem Unterricht als Hauptquelle markieren.", link: { href: "/hilfe#videos", text: "So geht's" }, fuer: LEHRKRAEFTE },
  { id: "video-admin", datum: "2026-11-23", titel: "Videos bis 500 MB", text: "Die Grenze für Videos und die automatische Transkription stellst du unter Material & Videos ein.", link: { href: "/admin/material", text: "Einstellen" }, fuer: ["admin"] },
  { id: "formelsammlung", datum: "2026-11-23", titel: "Offizielle Formelsammlung", text: "Die Formelsammlung der Mathematik-Matura ist jetzt in Prepped – mit Sprung zu jedem Kapitel. Beim Üben in Mathe oben auf „📐 Formelsammlung“.", link: { href: "/formelsammlung", text: "Ansehen" }, fuer: ALLE },
  { id: "matura", datum: "2026-11-20", titel: "Matura-Training", text: "Aufgaben wie bei der Matura – Mathe nach Grundkompetenzen, Sprachen, Deutsch, Latein und mündliche Matura für jedes Fach. Am besten im Prüfungsmodus.", link: { href: "/uebungen/matura", text: "Ausprobieren" }, fuer: ["mitglied"] },
  { id: "matura-lehrkraft", datum: "2026-11-20", titel: "Matura-Aufgaben einbauen", text: "Lade offizielle Matura-PDFs als Material hoch – die Vorlage „Offizielle Matura-Aufgaben übernehmen“ macht daraus interaktive Aufgaben mit Lösungen.", link: { href: "/hilfe#matura-lehrkraft", text: "So geht's" }, fuer: LEHRKRAEFTE },
  { id: "websuche", datum: "2026-11-20", titel: "Tutor sucht im Internet – wenn du willst", text: "Steht etwas nicht im Lernstoff, fragt der Tutor, ob er im Internet nachsehen soll. Die Quellen stehen dann unter der Antwort.", link: { href: "/tutor", text: "Zum Tutor" }, fuer: ALLE },
  { id: "lernhilfen", datum: "2026-11-20", titel: "Tipps, Foto-Check und deine typischen Fehler", text: "Hol dir bei Aufgaben erst einen Tipp statt der Lösung, lass die KI dein Foto einer Rechnung prüfen und mach eine Probe-Schularbeit aus deinen eigenen Fehlern.", link: { href: "/uebungen/fehlerheft", text: "Zum Fehlerheft" }, fuer: ["mitglied"] },
  { id: "schreiben-funktion", datum: "2026-11-20", titel: "Schreibaufgaben und Funktionen mit Schiebereglern", text: "Neue Bausteine: Schreibaufgaben mit KI-Korrektur nach Kriterien (die Texte siehst du unter „Texte“) und Funktionsgraphen zum Verschieben. Dazu gestufte Tipps bei Aufgaben.", link: { href: "/hilfe#neue-bausteine", text: "So geht's" }, fuer: LEHRKRAEFTE },
  { id: "bonus", datum: "2026-11-19", titel: "Freiwillige Beispiele für ein Plus", text: "Beim Aufgabenblatt kannst du jetzt Bonus-Beispiele angeben, z. B. für ein Plus oder Doppel-Plus. Wer sie alle hat, ist in der Tabelle gold markiert.", link: { href: "/hilfe#blatt", text: "So geht's" }, fuer: LEHRKRAEFTE },
  { id: "bonus-schueler", datum: "2026-11-19", titel: "Bonus-Beispiele", text: "Goldene Beispiele auf einem Aufgabenblatt sind freiwillig – wer alle schafft, bekommt das Plus.", link: { href: "/abgaben", text: "Zu den Abgaben" }, fuer: ["mitglied"] },
  { id: "gleich-dazu", datum: "2026-11-19", titel: "Lernkarten, Übungen und Hörfassung gleich mit", text: "Beim Seitenbau mit KI: „Gleich dazu erstellen“ anhaken – aus demselben Material entstehen Lernkarten, Übungen und eine Hörfassung zum Anhören.", link: { href: "/hilfe#gleich-dazu", text: "So geht's" }, fuer: LEHRKRAEFTE },
  { id: "hoerfassung", datum: "2026-11-19", titel: "Lernseiten zum Anhören", text: "Manche Lernseiten gibt es jetzt auch als Hörfassung – oben auf der Seite auf ▶ tippen. Die Stimmen klingen natürlicher als bisher.", fuer: ["mitglied"] },
  { id: "monatsbericht", datum: "2026-11-19", titel: "Monatsbericht und natürlichere Stimme", text: "Am Monatsersten kommt eine Mail mit den Zahlen vom letzten Monat. Unter KI → Podcasts: Modell „Eleven v4“, Ausdruck und „▶ Probe anhören“.", link: { href: "/admin/email#monatsbericht", text: "Monatsbericht einstellen" }, fuer: ["admin"] },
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
