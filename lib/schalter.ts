import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { funktionSchalter, schulMitglied, user } from "@/lib/db/schema";

/**
 * Feature-Schalter (Etappe 3c): Wer sieht eine neue Funktion?
 *   aus    – niemand (auch der Admin nicht, außer zum Ausprobieren über „nur Tester“)
 *   tester – nur die Tester-Gruppe (und der Admin)
 *   schule – eine Schule (ihre Mitglieder), dazu Tester und Admin
 *   alle   – alle (Funktion noch mit „Beta“-Abzeichen)
 *   fertig – dauerhaft für alle: wie „alle“, aber ohne „Beta“-Abzeichen. So stehen auch die alten, längst
 *            fertigen Funktionen in der Liste (Vorgabe „fertig“), damit man sie im Notfall abschalten kann.
 *
 * Nie hinter einen Schalter: Login, Registrieren, Konto, Admin, Passwort, Rechtliches – sonst sperrt man sich aus.
 *
 * Welche Schalter es gibt, steht hier in SCHALTER (Code). Die Stufe steht in der Tabelle funktion_schalter
 * (Admin → Personen → Tester & Schalter). Fehlt eine Zeile, gilt die Vorgabe aus SCHALTER.
 *
 * Neue Funktion hinter einen Schalter stellen:
 *   1. Eintrag in SCHALTER (Schlüssel, Name, Beschreibung, Vorgabe)
 *   2. im Code: `if (await schalterAn("mein_schluessel", ich)) …` bzw. für Server-Komponenten genauso
 *   3. Funktion mit <BetaAbzeichen /> markieren, solange sie nicht für alle ist
 *
 * Ganze Bereiche sperren (vor allem die alten Funktionen mit Vorgabe „fertig“):
 *   Seiten:            layout.tsx im Ordner mit <NurWennAn schalter="…"> (components/Abgeschaltet.tsx)
 *   API-Routen:        funktionApiSperre("…") · Server-Funktionen: funktionPflicht("…") (lib/funktion-pflicht.ts)
 *   Links in Menüs und Schnellsuche: Pfad in lib/funktion-pfade.ts eintragen (die Kopfzeile bekommt aktiveFunktionen)
 */

export const STUFEN = ["aus", "tester", "schule", "alle", "fertig"] as const;
export type SchalterStufe = (typeof STUFEN)[number];

export const STUFE_TEXT: Record<SchalterStufe, string> = {
  aus: "Aus",
  tester: "Nur Tester",
  schule: "Eine Schule",
  alle: "Alle",
  fertig: "Dauerhaft für alle",
};

/** Bereiche, nach denen die Admin-Seite die Schalter gruppiert */
export const GRUPPEN = {
  neu: "Neue Funktionen",
  lernen: "Lernen",
  ki: "KI",
  gruppen: "Gruppen und Teilen",
  unterricht: "Unterricht (Lehrkräfte)",
  schule: "Schulen",
  sonstiges: "Sonstiges",
} as const;
export type SchalterGruppe = keyof typeof GRUPPEN;

export type SchalterInfo = { name: string; beschreibung: string; vorgabe: SchalterStufe; gruppe?: SchalterGruppe };

// Welle 1 (Feature-Inventur 20.12.2026): challenges, mini_profil und avatar sind gestrichen (Code bleibt vorerst, Schalter aus);
// gemeinsam_lernen, wer_lernt_was, einladen_programm, ratgeber_karten und umfragen sind versteckt (Vorgabe „aus“).
// Steht in der Tabelle funktion_schalter eine Zeile, gilt sie – dann im Admin auf „Aus“ stellen.
export const SCHALTER = {
  feedback_knopf: {
    name: "Feedback-Knopf",
    beschreibung: "Knopf „Feedback“ unten rechts: Text, Seite und Gerät gehen ins Feedback-Postfach im Admin.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  schueler_upload: {
    name: "Schüler-Upload in Gruppen",
    beschreibung: "In einer Gruppe Unterlagen hochladen (Fotos, PDF, Word, GoodNotes): Vorprüfung, dann baut die KI Lernseite, Lernkarten, Übungen und Probetest für die Gruppe.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  selbst_bauen: {
    name: "Selbst bauen (+ Hochladen)",
    beschreibung: "Der Knopf „+ Hochladen“ führt Schüler:innen zu „Lernseiten bauen“: Fach oder eigene Lerngruppe wählen, die KI baut gleich Lernseiten – ohne Freigabe (nur für die Person, ihre Lehrkräfte im Fach und den Admin bzw. für die Gruppe). Optional mit eigener Prüfung.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  klasse_teilen: {
    name: "Selbst gebaute Seiten mit der Klasse teilen",
    beschreibung: "Auf „Mein Stoff“ können Schüler:innen (ab 14) eigene Lernseiten mit einem Knopf selbst mit ihrer Klasse teilen – ohne Freigabe, auf eigene Verantwortung. Zurückziehen jederzeit; eine Meldung „unpassend“ oder „Urheberrecht“ zieht automatisch zurück; Admin sieht alles unter Inhalte → Von Schüler:innen.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  fehler_melden: {
    name: "Fehler melden",
    beschreibung: "Knopf „Fehler melden“ und Hinweis „Von KI erstellt“ auf Lernseiten; Meldungen landen im Admin unter Postfach → Meldungen.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  melden: {
    name: "Melden und Blockieren",
    beschreibung: "Personen, Gruppen, Dateien, Fragen und Einladungen melden (landet unter Postfach → Meldungen) und Personen blockieren (keine Einladungen, kein Profil). Für alle, auch unter 14 – nur im Notfall abschalten.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  eltern_zustimmung: {
    name: "Eltern-Zustimmung unter 14",
    beschreibung: "Frage „Bist du mindestens 14?“; unter 14 gehen KI-Funktionen (Tutor, Upload) erst nach der Zustimmung der Eltern per Mail-Link.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  teilen: {
    name: "Teilen mit Parallelgruppen und nächstem Jahrgang",
    beschreibung: "Gruppen-Admins geben Themen ihrer Gruppe für die Parallelgruppen derselben Schule und Stufe frei (nur lesen) und geben die Gruppe per Link an den nächsten Jahrgang weiter (Kopie der Themen).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  pruefungskalender: {
    name: "Prüfungskalender in Gruppen",
    beschreibung: "Kalender mit Countdown in jeder Gruppe und ein Lernplan pro Person für die Prüfungen der Gruppe.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  wer_lernt_was: {
    name: "Wer lernt was",
    beschreibung: "In der Gruppe sieht man, wer in den letzten 7 Tagen welches Thema geübt hat (nur Thema, keine Punkte; nur wer es im Konto einschaltet – Vorgabe aus).",
    vorgabe: "aus",
    gruppe: "neu",
  },
  challenges: {
    name: "Challenges",
    beschreibung: "Ein Probetest, den die Gruppe bis zu einem Datum gemeinsam macht, mit Rangliste (nur wer mitmacht, keine Preise).",
    vorgabe: "aus",
    gruppe: "neu",
  },
  einladungslinks: {
    name: "Einladungslinks und Gruppen-Pass",
    beschreibung: "Persönlicher Einladungslink für jede Person (Zahlen im Admin), Botschafter-Liste pro Schule und Gruppen-Pass (Plus für alle) ab einer Mindestzahl Mitglieder.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  baukasten_schueler: {
    name: "Baukasten für Schüler",
    beschreibung: "Wer in einer Gruppe hochgeladen hat und die Gruppen-Admins können die Lernseiten der Gruppe im Baukasten nachbessern.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  avatar: {
    name: "Avatar-Baukasten",
    beschreibung: "Profilbild aus Bausteinen (Form, Farbe, Figur, Extra, Muster) statt Initialen – im Konto unter Profil, angezeigt in Kopfzeile, Gruppen und Ranglisten.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  mini_profil: {
    name: "Mini-Profil",
    beschreibung: "Kleines Profil unter /@benutzername (Avatar, Klasse, Schule, Lerntage, gemeinsame Gruppen) – nur für Leute aus gemeinsamen Gruppen; Namen in Mitgliederlisten verlinken darauf.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  gruppe_einladen_name: {
    name: "In Gruppe einladen per Benutzername",
    beschreibung: "Wer in einer Gruppe einladen darf, tippt den genauen Benutzernamen ein und schickt eine Anfrage; die Person nimmt im Postfach oder unter Gruppen an oder lehnt ab.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  lernseiten_ansichten: {
    name: "Lernseiten-Ansichten",
    beschreibung: "Umschalter auf Lernseiten: Spickzettel, Kapitel (mit Inhaltsverzeichnis) oder Zeitstrahl; die Wahl wird pro Seite gemerkt. Dazu die ruhige Farbregel (eine Akzentfarbe je Fach-Typ) und der Fach-Typ im Admin bzw. beim Thema.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  google_login: {
    name: "Mit Google anmelden",
    beschreibung: "Knopf „Mit Google weiter“ bei Anmelden und Registrieren (nur wenn GOOGLE_CLIENT_ID/-SECRET gesetzt sind), „Fast fertig“ für neue Konten und Google im Konto unter Sicherheit verbinden. Ohne Anmeldung zählt bei „Nur Tester“ die auf dem Gerät gemerkte Person.",
    vorgabe: "tester",
    gruppe: "neu",
  },
  apple_login: {
    name: "Mit Apple anmelden",
    beschreibung: "Wie Google, aber mit Apple (APPLE_CLIENT_ID/-SECRET). Erst einschalten, wenn das Apple-Developer-Konto da ist.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  einladen_programm: {
    name: "Freunde einladen (Programm)",
    beschreibung: "Seite „Freunde einladen“ mit Wunsch-Link /e/<benutzername>, Startseite „… lädt dich ein“, Stufen 1/3/5/10 (Sticker, Rahmen, Farben, Abzeichen) und Plus-Guthaben ab dem Ende der Startphase. Zählt erst, wenn die eingeladene Person echt dabei ist.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  sprachen_trainer: {
    name: "Sprachen: Vokabeln & Verben",
    beschreibung: "Bei Sprach-Fächern (Fach-Typ „Sprache“) pro Thema ein Vokabeltrainer zum Tippen (beide Richtungen, tolerante Prüfung, Leitner-Wiederholung mit 5 Fächern, Vorlesen mit der Stimme des Geräts) und Konjugationstabellen zum Ausfüllen; Listen und Verben tippt man ein, fügt sie ein oder lässt sie von der KI erzeugen.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  mathe_interaktiv: {
    name: "Mathe interaktiv",
    beschreibung: "Neue Lernseiten-Bausteine für Mathe und Naturwissenschaften: Rechenweg Schritt für Schritt (auch selbst probieren), Varianten mit neuen Zahlen, Funktionsgraph mit Reglern, Gleichungs-Waage, Geometrie-Skizze (auch Schritt für Schritt, mit Frage). Ohne Schalter stehen sie als Text (Aufgabe + Lösung) da und fehlen in der Baukasten-Palette.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  erste_seite: {
    name: "Mitmach-Tutorial „Deine erste Seite“",
    beschreibung: "Beim ersten Login fragt Prepped statt der Rundgang-Tour, ob es gleich die erste Lernseite mit der Person baut: Schüler:innen aus eigenem Material (Fach, Datei/Foto/Text, optional Prüfung), Lehrkräfte aus Material für einen Kurs inklusive Freigeben. Während die KI baut, zeigt es die wichtigsten Stellen der App. „Kurz umschauen“ startet die bisherige Tour, „Später“ legt eine Karte „Weitermachen“ auf Heute. Wer die KI nicht nutzen darf (unter 14), bekommt die Tour. Aus = die Tour wie bisher.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  freie_bilder: {
    name: "Freie Bilder aus dem Internet",
    beschreibung: "Baukasten und KI-Seitenbau holen passende Bilder aus freien Quellen (Wikimedia Commons, NASA, Openverse): nur PD/CC0/CC BY/CC BY-SA, Lizenz aus den Metadaten, Prüfung durch die KI, Kopie auf dem eigenen Server. Unter dem Bild steht die Lizenzzeile, dazu „Bild melden“.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  faecher_bausteine: {
    name: "Fach-Bausteine (Geschichte, Bio …)",
    beschreibung: "Neue Lernseiten-Bausteine: Ursache → Folge, Personen-Karte, Pro/Contra, Zeitstrahl-Quiz, Begriffe-Memo, Quellen-Arbeit, Beschriftung, Ablauf/Kreislauf und Diagramm (Balken, Kreis, Zeitstrahl, Zahlenstrahl, mit Ablese-Frage). Ohne Schalter erscheinen sie als einfacher Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  lernen_interaktiv: {
    name: "Interaktiver lernen: Erst raten, „Erklär's mir anders“",
    beschreibung: "Neuer Lernseiten-Baustein „Erst raten, dann aufdecken“: Schüler:innen tippen erst ihre Vermutung („Was passiert, wenn …?“), dann gehen Versuch, Grafik oder Video und die Erklärung auf – mit kurzer „Warum?“-Frage. Die KI setzt ihn sparsam ein (v. a. Naturwissenschaften). Dazu ein kleiner Knopf „Erklär's mir anders“ an Texten, Kästen, Funktionen, Rechenwegen und Übungen: Vergleich, Alltagsbeispiel, einfacher oder als Zeichnung – öffnet den Tutor (nur für Personen, die die KI nutzen dürfen). Aus = der Baustein steht offen als normaler Abschnitt da, kein Knopf.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  unklar_markieren: {
    name: "„Unklar?“ markieren",
    beschreibung: "Ersetzt den Knopf „Erklär's mir anders“ unter Bausteinen der Lernseite durch einen kleinen Knopf „Unklar?“ – für alle (auch ohne KI): Ein Klick markiert die Stelle (einmal pro Person, rückgängig machbar), mit KI gibt es danach die Arten von „Anders erklären“. Bearbeiter:innen der Seite sehen im Baukasten „3× unklar“ (ohne Namen), können es auf „Erledigt“ setzen und den Baustein besser erklären lassen. Markierungen werden nach 12 Monaten gelöscht.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  baukasten_modi: {
    name: "Baukasten Einfach/Profi und Plus-Abzeichen",
    beschreibung: "Umschalter im Baukasten: Einfach (wenige Bausteine, große Knöpfe, KI-Knopf „Mach daraus eine Lernseite“) oder Profi (alles); Schüler:innen starten in Einfach, Lehrkräfte in Profi, die Wahl wird gemerkt. Dazu Abzeichen „Plus · gerade gratis“ an späteren Plus-Funktionen und der KI-Zähler „heute noch X von Y“.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  app_installieren: {
    name: "Prepped als App",
    beschreibung: "Hinweis „Zum Startbildschirm hinzufügen“ auf der Startseite (Android: Knopf, iPhone: kurze Anleitung) und Abschnitt „Prepped als App“ im Konto; dazu der Offline-Speicher: Seite „Du bist offline“ und die zuletzt geöffneten Lernseiten zum Lesen ohne Netz (wird beim Abmelden gelöscht).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  probeschularbeit: {
    name: "Probeschularbeit",
    beschreibung: "Fach und Themen (oder eine Prüfung aus dem Kalender) und Dauer wählen, die KI stellt eine Schularbeit mit Punkten zusammen: Uhr, Abgabe, Punkte je Aufgabe, Note nach Notenschlüssel (änderbar, auch von der Lehrkraft bei der Prüfung), offene Antworten bewertet die KI; Falsches ins Fehlerheft.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  notenrechner: {
    name: "Notenrechner „Was brauche ich für den Zweier?“",
    beschreibung: "Pro Fach bisherige Noten eintragen (Schularbeiten, Tests, Mitarbeit mit Gewichtung): zeigt den Schnitt und welche Note bei der nächsten Schularbeit für die Zielnote nötig ist – als Satz, mit LBVO-Hinweis.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  tagesziel: {
    name: "Dranbleiben: Tagesziel, Serie, Lernplan",
    beschreibung: "Tagesziel (Minuten oder Aufgaben pro Tag) mit Fortschrittsring, Serie mit einem Joker-Tag pro Woche und Lernplan rückwärts ab einem Prüfungstermin (Lerntage mit Themen, abhakbar).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  wow_momente: {
    name: "Wow-Momente: Abhaken, Kästchen, Textmarker",
    beschreibung: "Abhak-Moment (Haken federt, Zeile wird angestrichen, Feier beim letzten Haken), das Logo-Kästchen als Figur (Tutor, Laden, richtig/falsch), Warten mit Zwischenschritten statt Ladebalken, Textmarker und „Probier's gleich“-Aufgabe auf der Startseite. Aus = ruhige Darstellung wie vorher. Jede Person kann Bewegung im Konto reduzieren.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  mitdenken: {
    name: "Prepped denkt mit: Tipps, „Warum falsch?“, Formel-Vorschau, Gespeichert, Sofort-Suche",
    beschreibung: "Die App reagiert sofort: Wer bei einer Übung festhängt, bekommt einen Tipp angeboten; neben falschen Antworten erklärt „Warum falsch?“ typische Fehler; Formeln werden beim Tippen schön angezeigt; Speichern bestätigt sich mit „Gespeichert ✓“; die Suche zeigt Treffer schon beim Tippen. Aus = wie vorher.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  umfragen: {
    name: "Aktives Feedback (kurze Fragen)",
    beschreibung: "Kleine Karte „Wie war das?“ nach Übung, Abgabe, Lernkarten, Probeschularbeit, KI-Freigabe und Tour, 👍/👎 unter Tutor-Antworten, einmal die Frage nach dem Weiterempfehlen. Höchstens 1 Frage am Tag, 3 in der Woche. Auswertung: Admin → Postfach → Umfragen (dort jede Stelle einzeln an/aus).",
    vorgabe: "aus",
    gruppe: "neu",
  },
  bezahlen: {
    name: "Bezahlen für Plus (Stripe)",
    beschreibung: "Plus kaufen statt nur mit Code: Monatsabo über die Stripe-Kasse (Lehrkräfte und volljährige Schüler:innen selbst, sonst zahlen die Eltern über einen Mail-Link), Kündigen und Karte ändern im Stripe-Kundenportal. Braucht STRIPE_SECRET_KEY und STRIPE_PREIS_PLUS in der .env (docs/bezahlen.md); echte Schlüssel nur mit BEZAHLEN_LIVE=ja.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  simulationen: {
    name: "Simulationen zum Ausprobieren",
    beschreibung: "Neuer Lernseiten-Baustein „Simulation“: Regler für Masse, Winkel, Zinssatz … und der Graph (dazu eine kleine Animation) ändert sich sofort – Wurf, Pendel, Feder, freier Fall, schiefe Ebene, Ohmsches Gesetz, Wachstum/Zerfall, Zinseszins, Kredit. Fertige Modelle im Code (keine freie Formel), die KI wählt beim Seitenbau passende aus. Dazu die Seite „Simulationen“ unter Üben. Ohne KI, auch unter 14. Aus = Baustein steht als kurzer Text da.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  genetik: {
    name: "Genetik zum Üben",
    beschreibung: "Neue Seite „Genetik zum Ausprobieren“ unter Üben (Biologie): Kreuzungsquadrat mit Eltern zum Auswählen (ein oder zwei Merkmale, dominant-rezessiv oder unvollständig dominant) mit kleinen Aufgaben, und Mutationen: eine Base der DNA ändern, einfügen oder löschen und sofort sehen, was mit mRNA und Eiweiß passiert (stumm, Missense, Nonsense, Leserasterverschiebung). Reine Rechnung im Code, ohne KI, auch unter 14.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  schritt_loesen: {
    name: "Schritt für Schritt selbst lösen",
    beschreibung: "Schüler:innen rechnen eine Aufgabe selbst, Zeile für Zeile. Die KI prüft jeden Schritt (stimmt / stimmt nicht) und gibt nur einen Tipp für den nächsten Schritt – nie gleich die Lösung. Start unter Üben oder mit „Schritt für Schritt lösen“ an Aufgaben, Rechnen-Übungen und im Fehlerheft. Zählt als Tutor-Fragen. KI-Funktion: unter 14 (oder Alter nicht angegeben) erst mit Zustimmung der Eltern.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  erklaer_zurueck: {
    name: "Erklär's mir zurück",
    beschreibung: "Man erklärt ein Thema in eigenen Worten (tippen oder diktieren), die KI vergleicht mit dem Lernstoff des Themas: was schon sitzt, welche Lücken und Fehler es gibt, und eine Nachfrage. Ergebnis in Prozent, fließt in die Wissenslandkarte ein. KI-Funktion: unter 14 (oder Alter nicht angegeben) erst mit Zustimmung der Eltern.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  funktions_tipps: {
    name: "Funktions-Tipps",
    beschreibung: "Prepped schlägt im richtigen Moment eine Funktion vor, die die Person noch nie benutzt hat: eine ruhige Zeile mit einem Knopf auf Lernseiten und unter Üben (Tutor, „Unklar?“, Erklär's zurück, Fehler-Training, Prüfung eintragen). Nur Schüler:innen, nie auf „Heute“, höchstens ein Tipp pro Tag, jeder nur einmal, erst ab dem dritten Tag nach der Anmeldung. Aus = keine Tipps.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  fehler_training: {
    name: "Fehler-Training",
    beschreibung: "Das Fehlerheft wird zum Training: Fehler kommen nach 1, 3, 7 und 14 Tagen wieder (jedes Mal richtig = eine Stufe weiter, nach der letzten Stufe gelernt; falsch = von vorn), Rechenaufgaben mit neuen Zahlen. Mit KI entstehen aus den eigenen Fehlern neue, ähnliche Übungen genau zu diesem Fehler. Ohne KI (z. B. unter 14 ohne Eltern-OK) gibt es das Wiederholen trotzdem.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  wissenslandkarte: {
    name: "Wissenslandkarte",
    beschreibung: "Die Themen eines Fachs als Netz: Pfeile zeigen, was vorher sitzen muss; jedes Thema färbt sich nach dem eigenen Stand (gelesen, geübt, Fehler offen, erklärt). Voraussetzungen setzen Admin und Lehrkräfte (KI-Vorschlag auf Knopfdruck). Für Schüler:innen ohne KI.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  probe_matura: {
    name: "Probe-Matura",
    beschreibung: "Eine ganze Probe-Matura auf Zeit im Format der SRDP (z. B. Mathematik AHS: Teil 1 und Teil 2, 270 Minuten): Uhr mit Pause, Abgabe, Punkte je Teil, Note nach dem Matura-Beurteilungsschlüssel, offene Antworten bewertet die KI, Falsches ins Fehlerheft. KI-Funktion: unter 14 (oder Alter nicht angegeben) erst mit Zustimmung der Eltern.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  // ---- Ausbau interaktives Lernen (14.12.2026): Baukasten Paket C/D, Bilder-Quiz/Antippstellen, „App arbeitet mit dir“ 3, 5–9, 12–14 ----
  bewegung: {
    name: "Bewegung: s-t- und v-t-Diagramm",
    beschreibung: "Neuer Lernseiten-Baustein: oben fährt ein Auto (oder eine Kugel), darunter wachsen s-t- und v-t-Diagramm (optional a-t) mit. Abspielen, Schritt, Zeitzeiger zum Ziehen, Regler für Startgeschwindigkeit und Beschleunigung, Abschnitte nacheinander (gleichförmig, beschleunigt, bremsen, Stillstand), Ablese-Frage; auch als „Diagramm deuten“ (nur Graph + Frage). Ohne KI. Aus = Baustein steht als kurzer Text da.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  kraefte: {
    name: "Kräfte und Pfeile",
    beschreibung: "Neuer Lernseiten-Baustein: Kraftpfeile an einem Körper ziehen (Maus, Finger oder Pfeiltasten), die Summe (resultierende Kraft) erscheint sofort, Kräftegleichgewicht wird erkannt, Zerlegung in x/y zuschaltbar; Vorlagen freier Körper, schiefe Ebene (Hangabtrieb, Normalkraft, Reibung), zwei Seile, Tisch; dazu eine Frage. Ohne KI. Aus = Baustein steht als kurzer Text da.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  welle: {
    name: "Schwingung und Welle",
    beschreibung: "Neuer Lernseiten-Baustein: Amplitude, Wellenlänge/Frequenz und Phase mit Reglern, die Welle läuft (bei reduzierter Bewegung nur auf Knopfdruck), zwei Wellen überlagern sich sichtbar (konstruktiv/destruktiv, auch stehende Welle), ein Teilchen geht auf und ab; dazu eine Frage. Ohne KI. Aus = Baustein steht als kurzer Text da.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  karte: {
    name: "Karte mit Markern",
    beschreibung: "Neuer Lernseiten-Baustein: Karte mit Orten zum Aufdecken oder „Setz den Pin“, optional mit Zeitregler. Die Karte kommt vom eigenen Server (PMTiles-Datei, ohne Anfragen an fremde Kartendienste); ohne Kartendatei zeichnet Prepped eine einfache Umrisskarte. Ohne KI. Aus = Liste der Orte als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  molekuel: {
    name: "Molekül",
    beschreibung: "Neuer Lernseiten-Baustein: Strukturformel und ein drehbares 3D-Modell (selbst gezeichnet, ohne fremde Programme), funktionelle Gruppen zum Antippen mit Erklärung. Ohne KI. Aus = Name und Summenformel als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  code_feld: {
    name: "Code ausführen (Informatik)",
    beschreibung: "Neuer Lernseiten-Baustein für Programmieren: Python oder JavaScript schreiben, ausführen und mit Tests prüfen, gestufte Tipps, Musterlösung nach 3 Versuchen. Der Code läuft nur im Browser in einem abgeschotteten Rahmen ohne Zugriff aufs Konto, nichts geht an den Server. Aus = Aufgabe, Startcode und Lösung als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  sql_uebung: {
    name: "SQL-Übung (Datenbanken)",
    beschreibung: "Neuer Lernseiten-Baustein für Datenbanken: SQL-Abfragen gegen eine Beispiel-Datenbank schreiben und ausführen, Prepped vergleicht das Ergebnis mit der Musterlösung und sagt, was fehlt. Die Datenbank (PGlite, echtes Postgres) läuft nur im Browser in einem abgeschotteten Rahmen, nichts geht an den Server. Aus = Aufgabe, Tabellen und Lösung als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  er_diagramm: {
    name: "ER-Diagramm (Datenbanken)",
    beschreibung: "Neuer Lernseiten-Baustein: Entity-Relationship-Diagramm mit Kardinalitäten, daraus das Relationenmodell und CREATE TABLE. Zum Üben schreiben Schüler:innen die Tabellen selbst, Prepped prüft sie in einer Datenbank im Browser (Tabellen, Spalten, Schlüssel). Aus = Entitäten und Beziehungen als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  reaktionsgleichung: {
    name: "Reaktionsgleichung ausgleichen",
    beschreibung: "Neuer Lernseiten-Baustein: Zahlen vor den Stoffen ändern, die Atome links und rechts zählen sich sofort mit, grün wenn ausgeglichen. Prepped prüft selbst (ohne KI). Aus = Gleichung mit Lösung als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  begriffsnetz: {
    name: "Begriffsnetz",
    beschreibung: "Neuer Lernseiten-Baustein: Begriffe mit beschrifteten Verbindungen (Concept-Map); zum Üben fehlende Begriffe oder Verbindungen hineinziehen bzw. antippen. Ohne KI. Aus = Liste „A – Verbindung → B“.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  bild_antippen: {
    name: "Bild mit Antippstellen",
    beschreibung: "Neuer Lernseiten-Baustein: auf einem echten Bild (Upload oder freies Bild) sitzen Punkte zum Antippen – erst erkunden (Erklärung je Stelle), dann üben („Tipp auf den Zellkern“). Ohne KI. Aus = Bild mit nummerierter Liste.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  bilder_quiz: {
    name: "Bilder-Quiz",
    beschreibung: "Neuer Lernseiten-Baustein: Quizfragen mit Bildern als Antworten („Welche Zelle ist pflanzlich?“) oder einem Bild zur Frage. Ohne KI. Aus = Fragen mit Bildern und Lösung als Text.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  feld_sofort: {
    name: "Feld meldet sich sofort",
    beschreibung: "Im Übungsmodus färbt sich ein Lücken- oder Zahlenfeld (Lückentext, Rechnen, Mathe-Variante, Rechenweg selbst probieren) beim Verlassen leise grün oder bekommt einen orangen Rand („nochmal schauen“), ohne die Lösung zu verraten. Nie im Prüfungsmodus (Übungsset-Prüfung, Probeschularbeit, Probe-Matura).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  heute_gestern: {
    name: "Heute weiß, was gestern war",
    beschreibung: "Auf „Heute“ eine persönliche Zeile mit Bezug auf das letzte Lernen („Gestern Brüche 6 von 8 – die 2 offenen dauern 3 Minuten“) und einem Knopf genau dorthin. Ohne KI.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  fehler_revanche: {
    name: "Fehler kommen zurück (Kurz-Revanche)",
    beschreibung: "Fällige Fehler aus dem Fehlerheft tauchen auf „Heute“ als Kurz-Revanche auf (eine Aufgabe). Richtig = eine Stufe weiter (wie im Fehler-Training nach 1, 3, 7, 14 Tagen), gelernt mit Abhak-Moment. Ohne KI.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  plan_anpassen: {
    name: "Lernplan passt sich sichtbar an",
    beschreibung: "Ein Lerntag ausgelassen? Statt rotem Rückstand verteilt Prepped die offenen Themen auf die nächsten Tage vor der Prüfung und sagt es freundlich („Kein Stress, ich hab's auf Mi und Do verteilt“), mit kurzer Animation und Rückgängig.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  naechster_schritt: {
    name: "Ergebnis mit nächstem Schritt",
    beschreibung: "Die Ergebniskarte am Ende eines Übungssets, Quiz auf der Lernseite, Fehler-Trainings oder einer Probeschularbeit zeigt genau einen Vorschlag mit Knopf: Fehler wiederholen, nächstes Thema oder nochmal mit neuen Zahlen. Ohne KI.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  selbst_einschaetzen: {
    name: "Vorher schätzen, nachher staunen",
    beschreibung: "Vor einem Übungsset optional 😬 / 🙂 / 😎 tippen; am Ende vergleicht Prepped Einschätzung und Ergebnis („Du warst unsicher und hast 7 von 8“). Trainiert die Selbsteinschätzung. Nicht im Prüfungsmodus; gemerkt nur im Browser.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  klassen_puls: {
    name: "Klassen-Puls (anonym)",
    beschreibung: "Auf „Heute“ und in Gruppen: „12 aus deiner Klasse haben heute schon für Mathe geübt.“ Nur Zahlen, nie Namen, keine Rangliste, erst ab 5 Personen. Jede Person kann es im Konto ausschalten.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  lehrer_live: {
    name: "Lehrer-Ansicht lebt",
    beschreibung: "Unterricht und Einreichungen aktualisieren sich von selbst: neue Einreichungen erscheinen ohne Neuladen, „3 arbeiten gerade an …“ zählt sichtbar mit.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  stolperstellen: {
    name: "Hinweis auf Stolperstellen",
    beschreibung: "Für Lehrkräfte im Unterricht und in der Kurs-Übersicht: „Aufgabe 4 haben 70 % falsch, meistens Vorzeichen.“ (erst ab 5 Antworten, ohne Namen), mit Knopf „Kurz erklären lassen“ für die nächste Stunde (KI, nur für die Lehrkraft).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  gemeinsam_lernen: {
    name: "Gemeinsam lernen (Lernräume)",
    beschreibung: "Auf der Themenseite einen Lernraum starten (2–4 Personen, 24 Stunden): Kopf an Kopf (gleiche Fragen, jede Person auf ihrem Niveau), Fehler finden (falsche Aussagen im Text, dann selbst einen Fehlertext bauen), Teamaufgabe (jede Person sieht eine andere Quelle) und Probetest zu zweit (Korrektur über Kreuz). Einladen nur per Code, Link oder QR; der Ersteller lässt jede Person herein; andere sehen nur den Vornamen; kein freier Chat. Fragen erzeugt die KI des Erstellers (unter 14 erst mit Eltern-OK); Antworten von Personen ohne KI-Erlaubnis werden ohne KI bewertet.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  // ---- Dranbleiben (Heute und Üben): lib/zeit-plan.ts, lib/bereit-tests.ts, lib/wochenziel.ts, components/ueben/FokusSitzung.tsx ----
  zeit_plan: {
    name: "Heute: Zeit wählen, fertiger Plan",
    beschreibung: "Auf „Heute“: „Wie viel Zeit hast du heute? 10 / 25 / 60 Min“ und darunter ein Plan mit 3–5 kurzen Schritten quer über die Fächer (fällige Fehler, Vokabeln/Wiederholung, neue Lernseite zum nächsten Test, Abschluss-Übung), je mit Minuten und Link, abhakbar. Ohne KI, aus Prüfungen, Fehlerheft und letzter Aktivität.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  bereit_tests: {
    name: "Bereit für die Tests",
    beschreibung: "Karte auf „Heute“: für die nächsten 3 Prüfungen ein Prozentwert mit Balken – Mittel der Themen-Stände (angeschaut, geübt, erklärt; offene Fehler ziehen ab, wie in der Wissenslandkarte). Ohne KI.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  wochenziel: {
    name: "Wochenziel statt Tages-Serie",
    beschreibung: "Karte auf „Heute“: X von 5 Lerntagen diese Woche (Mo–So) mit einem Ausweichtag – kein Druck, jeden Tag zu lernen. Ziel 3, 4 oder 5 Tage unter Mein Konto → Darstellung. Ein Lerntag = Übung, Aufgabe, Fehlerheft, Vokabeln oder eine Lernseite mindestens 2 Minuten.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  fokus_sitzung: {
    name: "Fokus-Sitzung beim Üben",
    beschreibung: "Beim Üben (Übungsset, Quiz auf der Lernseite – nie im Prüfungsmodus) eine Leiste: 25-Minuten-Fokus mit Pausenvorschlag (nur im Browser), „Diese Sitzung“ (richtig, in Folge, neu sicher), „Fast geschafft“ – und nach drei Fehlern in Folge ein ruhiger Hinweis mit „Kurz erklärt“, „Leichtere Aufgabe“, „Weiter so“ (teilt sich den Platz mit dem Tipp-Angebot).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  schulform: {
    name: "Nach Schulform vorsortieren",
    beschreibung: "Prepped sortiert je nach Schulform vor, nimmt aber nichts weg: an HTL/HAK Informatik-Fächer und Programmieraufgaben zuerst (die KI baut in Informatik eher Code-Aufgaben ein), an der AHS die Matura zuerst, an der Mittelschule die Matura nach hinten; ohne Schulform alles wie bisher. Die Schulform kommt aus der Hauptschule; ohne Schule fragt die Registrierung einmal danach („weiß nicht“ geht auch), ändern unter Mein Konto → Schule.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  // ---- Bessere Erklärungen: components/seite/Tafel.tsx, lib/tafel.ts ----
  tafel_modus: {
    name: "Tafel-Modus auf Lernseiten",
    beschreibung: "Kleiner Knopf „Tafel“ oben auf Lernseiten aus dem Baukasten: Vollbild mit dunkler Tafel, die Erklärung baut sich Schritt für Schritt auf (Weiter, Leertaste/Pfeiltasten, Zähler, optional automatisch). Texte erscheinen absatzweise, Zeichnungen und Graphen werden wie gezeichnet. Übungen bleiben auf der Seite. Ohne KI. Nicht in einer Challenge.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  ganzes_beispiel: {
    name: "Ganzes Beispiel durchrechnen",
    beschreibung: "Ein unauffälliger Knopf am Ende der Lernseite: Die KI erstellt ein typisches Schularbeits-/Matura-Beispiel zum Thema der Seite und rechnet bzw. löst es Schritt für Schritt vor – Angabe, Schritte zum Aufdecken mit „Warum?“, Ergebnis, „Darauf achten“ und eine ähnliche Aufgabe „Jetzt du“ (mit „Schritt für Schritt lösen“, wenn an). Für alle Fächer. Zählt als Tutor-Frage, nichts wird gespeichert. KI-Funktion: unter 14 (oder Alter nicht angegeben) erst mit Zustimmung der Eltern.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  ratgeber_karten: {
    name: "Lern-Tipps aus dem Ratgeber auf der Lernseite",
    beschreibung: "Unten auf Lernseiten aus dem Baukasten ein ruhiger Bereich „Tipps zum Lernen“ mit 2–3 kleinen Karten aus dem Ratgeber (Titel, ein Satz, Lesezeit, Link zum Artikel). Auswahl ohne KI nach nächster Prüfung zum Thema, Fach und Art der Seite (lib/ratgeber/passend.ts), in der Sprache der Person. Ausblenden merkt sich der Browser 30 Tage.",
    vorgabe: "aus",
    gruppe: "neu",
  },
  seite_ruhiger: {
    name: "Ruhigere Lernseite",
    beschreibung: "Weniger Doppeltes auf Lernseiten aus dem Baukasten: am breiten Schirm keine Karte „Gleich üben“ rechts (dieselben Links stehen als Reiter oben; unter dem Inhalt am Handy und Tablet bleibt sie), keine Tutor-Karte (der Tutor-Knopf bleibt), ohne rechte Spalte eine ruhige Lesespalte; kein Chip „N Abschnitte“ neben der Prep-Liste; am Handy „Seite nachbessern“ in der Leiste nur als Stift (überdeckte sonst den Weg).",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  heute_ruhiger: {
    name: "Ruhigere Heute-Seite",
    beschreibung: "Heute (Schüler:innen) zeigt oben eine Karte „Dein nächster Schritt“ mit genau einem Knopf (fällige Abgabe, Prüfung in den nächsten 7 Tagen, fällige Fehler oder Weiterlernen – nicht bei ganz neuen Konten, dort gibt es „Erste Schritte“). Plan, „Bereit für die Tests“, Wochenziel und Klassen-Puls rutschen unter die drei Karten; in der Kachel „Üben“ fallen „Erklär’s mir“ und die Liste der letzten Sets weg (der Tutor steht direkt darüber). Nichts wird gelöscht.",
    vorgabe: "fertig",
    gruppe: "neu",
  },
  // ---- Ältere, fertige Funktionen (Vorgabe „fertig“): stehen hier, damit man sie im Notfall abschalten kann. ----
  // Was zu welchem Schalter gehört (Seiten, Server-Funktionen, Links): lib/funktion-pfade.ts und lib/funktion-pflicht.ts.
  pruefungen: {
    name: "Prüfungen & Kalender",
    beschreibung: "Seiten „Prüfungen“ mit Lernplan, die nächsten Prüfungen im Menü „Lernen“ und das Kalender-Abo.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  uebungen: {
    name: "Übungen",
    beschreibung: "Eigene Übungssets bauen und üben (/uebungen) – aus ist damit auch Fehlerheft und Matura.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  fehlerheft: {
    name: "Fehlerheft",
    beschreibung: "Falsche Antworten werden gesammelt und können wiederholt werden.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  matura: {
    name: "Matura-Training",
    beschreibung: "Aufgaben im Matura-Format bauen lassen.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  formelsammlung: {
    name: "Formelsammlung",
    beschreibung: "Die offizielle Formelsammlung (PDF) und der Knopf dazu bei Mathe-Themen.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  merkzettel: {
    name: "Merkzettel",
    beschreibung: "Die Seite „Merkzettel“ und die Links dorthin.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  podcast: {
    name: "Podcast",
    beschreibung: "Podcast zu Themen und Lernseiten: anhören und erstellen.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  mitschriften: {
    name: "Mitschriften hochladen",
    beschreibung: "Schüler laden Mitschriften und Fotos hoch (Knopf „Hochladen“).",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  abgaben: {
    name: "Abgaben (Schüler)",
    beschreibung: "Aufgabenblätter abhaken, Fragen stellen und Dateien abgeben.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  suche: {
    name: "Suche im Stoff",
    beschreibung: "Volltextsuche im ganzen Stoff (/suche); die Schnellsuche Strg+K bleibt.",
    vorgabe: "fertig",
    gruppe: "lernen",
  },
  ki_tutor: {
    name: "KI-Tutor",
    beschreibung: "Tutor, Tutor-Chats, Spracheingabe und die KI-Hilfen bei Übungen (Antwort bewerten, Rechnung prüfen).",
    vorgabe: "fertig",
    gruppe: "ki",
  },
  gruppen: {
    name: "Gruppen",
    beschreibung: "Gruppen anlegen, beitreten und alles auf den Gruppenseiten.",
    vorgabe: "fertig",
    gruppe: "gruppen",
  },
  kurse: {
    name: "Meine Kurse (Schüler)",
    beschreibung: "Die Seite „Meine Kurse“ für Schüler.",
    vorgabe: "fertig",
    gruppe: "gruppen",
  },
  wuensche_fragen: {
    name: "Wünsche & Fragen",
    beschreibung: "Stoff wünschen, Fragen an die Lehrkraft und die Liste dazu bei den Lehrkräften.",
    vorgabe: "fertig",
    gruppe: "gruppen",
  },
  unterricht: {
    name: "Unterricht (Lehrkräfte)",
    beschreibung: "Der ganze Bereich „Unterricht“: Klassen, Kurse, Aufgabenblätter, Einladungen, Abgaben der Schüler.",
    vorgabe: "fertig",
    gruppe: "unterricht",
  },
  stoff: {
    name: "Stoff & Baukasten",
    beschreibung: "Stoff der Lehrkräfte: Themen und Seiten bearbeiten, Baukasten, Material hochladen, Einreichungen freigeben.",
    vorgabe: "fertig",
    gruppe: "unterricht",
  },
  termine: {
    name: "Termine einlesen",
    beschreibung: "Lehrkräfte lesen einen Schularbeitsplan ein und übernehmen die Termine.",
    vorgabe: "fertig",
    gruppe: "unterricht",
  },
  schulseiten: {
    name: "Schulseiten",
    beschreibung: "Die öffentliche Seite einer Schule (/schule/…); „Schule verwalten“ bleibt.",
    vorgabe: "fertig",
    gruppe: "schule",
  },
  postfach: {
    name: "Postfach",
    beschreibung: "Postfach und Glocke mit neuen Nachrichten.",
    vorgabe: "fertig",
    gruppe: "sonstiges",
  },
  inaktive_konten: {
    name: "Inaktive Konten löschen",
    beschreibung:
      "Konten ohne Anmeldung seit 24 Monaten bekommen eine Vorwarnung per Mail; ohne Anmeldung werden sie frühestens 30 Tage nach der verschickten Mail gelöscht (lib/inaktive-konten.ts). „Nur Tester“/„Eine Schule“ = nur diese Konten; „Aus“ = weder Mails noch Löschen. Notbremse am Server: INAKTIV_LOESCHEN=aus bzw. =warnen (nur Vorwarnungen).",
    vorgabe: "fertig",
    gruppe: "sonstiges",
  },
  demo: {
    name: "Demo",
    beschreibung: "Neue Demo starten und der Rundgang (/demo); eine laufende Demo kann man trotzdem beenden.",
    vorgabe: "fertig",
    gruppe: "sonstiges",
  },
} satisfies Record<string, SchalterInfo>;

export type SchalterSchluessel = keyof typeof SCHALTER;
export const SCHALTER_LISTE = Object.keys(SCHALTER) as SchalterSchluessel[];

export function istSchalter(s: string): s is SchalterSchluessel {
  return Object.hasOwn(SCHALTER, s);
}

export function istStufe(s: string): s is SchalterStufe {
  return (STUFEN as readonly string[]).includes(s);
}

type Stand = { stufe: SchalterStufe; schuleId: number | null; geaendertAm: Date | null; geaendertVon: string | null };

// kleine Tabelle, wird bei jeder Seite gebraucht → 30 Sekunden merken (Speichern leert den Speicher)
// Auf globalThis, nicht im Modul: Next.js lädt dieses Modul für Seiten, API-Routen und Server-Funktionen getrennt.
// So sehen alle denselben Stand, und Speichern im Admin leert den Speicher überall.
// Gemerkt wird das Versprechen (nicht erst das Ergebnis): Ist der Speicher abgelaufen, fragen sonst alle gleichzeitigen
// Aufrufe einzeln nach – aktiveFunktionen allein ~45-mal pro Seitenaufruf.
const speicher = globalThis as unknown as { __schalterZwischen?: { bis: number; werte: Promise<Map<string, Stand>> } | null };

export function schalterCacheLeeren() {
  speicher.__schalterZwischen = null;
}

async function zeilenLaden(): Promise<Map<string, Stand>> {
  const zeilen = await db.select().from(funktionSchalter);
  const werte = new Map<string, Stand>();
  for (const z of zeilen) {
    werte.set(z.schluessel, { stufe: istStufe(z.stufe) ? z.stufe : "aus", schuleId: z.schuleId, geaendertAm: z.geaendertAm, geaendertVon: z.geaendertVon });
  }
  return werte;
}

function alleZeilen(): Promise<Map<string, Stand>> {
  const zwischen = speicher.__schalterZwischen;
  if (zwischen && zwischen.bis > Date.now()) return zwischen.werte;
  const eintrag = { bis: Date.now() + 30_000, werte: zeilenLaden() };
  speicher.__schalterZwischen = eintrag;
  // Fehler nicht merken: beim nächsten Aufruf neu versuchen
  eintrag.werte.catch(() => {
    if (speicher.__schalterZwischen === eintrag) speicher.__schalterZwischen = null;
  });
  return eintrag.werte;
}

/** Stand aller Schalter (für die Admin-Seite): mit Vorgabe, wenn noch nie gespeichert */
export async function schalterStand(): Promise<(SchalterInfo & Stand & { schluessel: SchalterSchluessel; gespeichert: boolean })[]> {
  const werte = await alleZeilen();
  return SCHALTER_LISTE.map((k) => {
    const info: SchalterInfo = SCHALTER[k];
    const w = werte.get(k);
    return { schluessel: k, ...info, stufe: w?.stufe ?? info.vorgabe, schuleId: w?.schuleId ?? null, geaendertAm: w?.geaendertAm ?? null, geaendertVon: w?.geaendertVon ?? null, gespeichert: Boolean(w) };
  });
}

export async function schalterSpeichern(schluessel: SchalterSchluessel, stufe: SchalterStufe, schuleId: number | null, von: string) {
  const s = stufe === "schule" ? schuleId : null;
  await db
    .insert(funktionSchalter)
    .values({ schluessel, stufe, schuleId: s, geaendertVon: von })
    .onConflictDoUpdate({ target: funktionSchalter.schluessel, set: { stufe, schuleId: s, geaendertVon: von, geaendertAm: sql`now()` } });
  schalterCacheLeeren();
}

/** Ist die Person in der Tester-Gruppe? (pro Anfrage einmal nachschauen) */
export const istTester = cache(async (userId: string): Promise<boolean> => {
  const [z] = await db.select({ t: user.tester }).from(user).where(eq(user.id, userId));
  return Boolean(z?.t);
});

const schulenVon = cache(async (userId: string): Promise<Set<number>> => {
  const [[u], mitglied] = await Promise.all([
    db.select({ h: user.hauptSchuleId }).from(user).where(eq(user.id, userId)),
    db.select({ s: schulMitglied.schuleId }).from(schulMitglied).where(eq(schulMitglied.userId, userId)),
  ]);
  return new Set([...(u?.h ? [u.h] : []), ...mitglied.map((m) => m.s)]);
});

/**
 * Kinderschutz (13.12.2026): Diese Funktionen bleiben für Schüler:innen aus, solange sie nicht ausdrücklich
 * „mindestens 14“ angegeben haben („noch nicht beantwortet“ zählt wie unter 14) – egal, wie der Schalter steht.
 * einladen_programm: kein Werben um Freunde gegen Belohnung durch Kinder (und kein Wunsch-Link /e/<benutzername>).
 */
const UNTER14_AUS: ReadonlySet<SchalterSchluessel> = new Set<SchalterSchluessel>(["einladen_programm", "klasse_teilen"]);

/** Hat die Person ausdrücklich „mindestens 14“ angegeben? (pro Anfrage einmal nachschauen) */
export const istMind14 = cache(async (userId: string): Promise<boolean> => {
  const [z] = await db.select({ m: user.mind14 }).from(user).where(eq(user.id, userId));
  return z?.m === true;
});

/** Darf diese Person die Funktion sehen? (ohne Person: nur bei „alle“) */
export async function schalterAn(schluessel: SchalterSchluessel, ich: { id: string; rolle: string } | null): Promise<boolean> {
  if (!(await schalterStufeAn(schluessel, ich))) return false;
  if (ich && ich.rolle === "mitglied" && UNTER14_AUS.has(schluessel)) return istMind14(ich.id);
  return true;
}

/** Wie schalterAn, aber ohne die Kinderschutz-Regel (UNTER14_AUS) – nur zum Anzeigen fremder Dinge, z. B. Sticker im Mini-Profil */
export async function schalterStufeAn(schluessel: SchalterSchluessel, ich: { id: string; rolle: string } | null): Promise<boolean> {
  const w = (await alleZeilen()).get(schluessel);
  const stufe = w?.stufe ?? SCHALTER[schluessel].vorgabe;
  if (stufe === "alle" || stufe === "fertig") return true;
  if (stufe === "aus" || !ich) return false;
  if (ich.rolle === "admin" || (await istTester(ich.id))) return true;
  if (stufe === "schule" && w?.schuleId) return (await schulenVon(ich.id)).has(w.schuleId);
  return false;
}

/** Eingestellte Stufe eines Schalters (ohne Person) – z. B. ob eine Einschränkung überhaupt irgendwo gilt */
export async function schalterStufe(schluessel: SchalterSchluessel): Promise<SchalterStufe> {
  return (await alleZeilen()).get(schluessel)?.stufe ?? SCHALTER[schluessel].vorgabe;
}

/** Gehört an diese Funktion noch ein „Beta“-Abzeichen? (alles außer „fertig“) */
export async function istBeta(schluessel: SchalterSchluessel): Promise<boolean> {
  const w = (await alleZeilen()).get(schluessel);
  return (w?.stufe ?? SCHALTER[schluessel].vorgabe) !== "fertig";
}

/** Tester ein/aus (Admin) */
export async function testerSetzen(userId: string, tester: boolean) {
  await db.update(user).set({ tester }).where(eq(user.id, userId));
}

export async function testerListe() {
  return db
    .select({ id: user.id, name: user.name, username: user.displayUsername, vorname: user.vorname, nachname: user.nachname, nummer: user.nummer, rolle: user.role })
    .from(user)
    .where(eq(user.tester, true))
    .orderBy(user.nachname, user.vorname);
}

/** Welche Schalter sind für diese Person an? (einmal für die Kopfzeile, Menüs und Schnellsuche) */
export async function aktiveFunktionen(ich: { id: string; rolle: string } | null): Promise<Set<SchalterSchluessel>> {
  const an = await Promise.all(SCHALTER_LISTE.map(async (k) => [k, await schalterAn(k, ich)] as const));
  return new Set(an.filter(([, ja]) => ja).map(([k]) => k));
}
