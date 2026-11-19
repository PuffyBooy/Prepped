/**
 * Hilfe: kurze Anleitungen zu jeder Funktion. Eine Quelle für die Seite /hilfe, die Schnellsuche (Strg+K) und den
 * Tutor (lib/tutor.ts – damit er weiß, wo in Prepped was ist). Kurz halten, Wege so schreiben, wie sie auf der Seite heißen.
 */
export type HilfeGruppe = "schueler" | "lehrkraft" | "admin";
export type HilfeArtikel = { id: string; gruppe: HilfeGruppe; titel: string; kurz: string; schritte: string[]; link?: { href: string; text: string }; stichworte?: string };

export const HILFE_GRUPPEN: Record<HilfeGruppe, string> = { schueler: "Für Schüler:innen", lehrkraft: "Für Lehrkräfte", admin: "Für den Admin" };

export const HILFE: HilfeArtikel[] = [
  /* ------------------------------ Schüler:innen ------------------------------ */
  {
    id: "anmelden",
    gruppe: "schueler",
    titel: "Registrieren und anmelden",
    kurz: "Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.",
    schritte: ["Auf „Registrieren“ gehen und den Code der Klasse eintragen (oder den Einladungslink öffnen).", "Benutzername, Name, E-Mail und Passwort wählen.", "Passwort vergessen? Auf der Anmeldeseite „Passwort vergessen“ – der Link kommt per Mail."],
    link: { href: "/konto", text: "Mein Konto" },
    stichworte: "login code einladung passwort vergessen account",
  },
  {
    id: "stoff",
    gruppe: "schueler",
    titel: "Lernstoff finden",
    kurz: "Unter „Fächer“ liegt dein ganzer Stoff, sortiert nach Fach und Thema.",
    schritte: ["„Fächer“ in der Leiste öffnen und ein Fach wählen.", "Oben steht „Im Unterricht“ (was gerade dran ist), unten „Wiederholen“ (frühere Themen).", "Ein Thema hat mehrere Bereiche: Stoff, Lernkarten, Übungen, Probetest."],
    link: { href: "/faecher", text: "Zu den Fächern" },
    stichworte: "fach thema lernseite lernkarten probetest wiederholen",
  },
  {
    id: "tutor",
    gruppe: "schueler",
    titel: "Den Tutor fragen",
    kurz: "Der KI-Tutor kennt den Stoff deiner Kurse und deine Prüfungstermine.",
    schritte: [
      "Auf der Startseite ins Feld „Frag den Tutor“ tippen – oder „Tutor“ in der Leiste.",
      "Links ein Fach wählen, dann sucht er nur dort. Mit 📷 schickst du ein Foto aus dem Heft.",
      "Knöpfe: „Mündlich prüfen“, „Übungsfragen stellen“. Auf jeder Lernseite gibt es den Tutor auch unten rechts.",
      "Pro Tag gibt es ein Limit an Fragen. Vor der ersten Frage musst du einmal zustimmen.",
    ],
    link: { href: "/tutor", text: "Zum Tutor" },
    stichworte: "ki fragen chat foto mündlich übungsfragen limit",
  },
  {
    id: "erklaeren",
    gruppe: "schueler",
    titel: "Erklär's mir",
    kurz: "Du erklärst ein Thema, Mia (die KI) fragt wie eine Mitschülerin nach.",
    schritte: ["Auf einer Themenseite „🗣️ Erklär's mir“ – oder unter „Üben“ ein Thema wählen.", "Erklär in eigenen Worten und beantworte Mias Rückfragen.", "Mit „Fertig – wie war ich?“ bekommst du die Rückmeldung: gut erklärt, hat gefehlt, stimmt so nicht."],
    link: { href: "/uebungen", text: "Zu Üben" },
    stichworte: "erklären mia feynman rückmeldung",
  },
  {
    id: "abgaben",
    gruppe: "schueler",
    titel: "Aufgabenblätter abhaken",
    kurz: "Unter „Abgaben“ hakst du ab, welche Beispiele du gerechnet hast.",
    schritte: [
      "„Abgaben“ in der Leiste öffnen und das Blatt wählen.",
      "Jedes gerechnete Beispiel antippen – es wird sofort gespeichert. Oben siehst du, wie viele nötig sind (z. B. 80 %).",
      "Zu einem Beispiel eine Frage stellen: auf das „?“ beim Beispiel tippen. Wenn die Lehrkraft es verlangt, lädst du ein Foto oder PDF hoch.",
      "Nach der Frist ist je nach Einstellung nichts mehr möglich oder es zählt als „verspätet“.",
    ],
    link: { href: "/abgaben", text: "Zu den Abgaben" },
    stichworte: "hausübung abhaken beispiele frist foto hochladen verspätet",
  },
  {
    id: "teams-schueler",
    gruppe: "schueler",
    titel: "Aufgabenblatt aus Teams öffnen",
    kurz: "Hängt in einer Teams-Aufgabe ein Prepped-Link, öffnest du damit direkt das Blatt.",
    schritte: ["In Teams die Aufgabe öffnen und auf den Link klicken.", "Falls nötig anmelden – danach landest du direkt beim Blatt.", "Abgehakt wird in Prepped. In Teams gibst du die Aufgabe ab, wenn deine Lehrkraft das so will."],
    stichworte: "microsoft teams aufgabe link",
  },
  {
    id: "pruefungen",
    gruppe: "schueler",
    titel: "Prüfungen und Lernplan",
    kurz: "Alle Termine mit einer Checkliste, die den Stoff auf die Tage bis zur Prüfung verteilt.",
    schritte: ["„Prüfungen“ in der Leiste (am Handy unter „Mehr“).", "Eine Prüfung öffnen: Stoff, Lernplan für heute, Checkliste zum Abhaken.", "Von dort aus kannst du dir auch ein Übungsset für genau diese Prüfung bauen lassen."],
    link: { href: "/pruefungen", text: "Zu den Prüfungen" },
    stichworte: "schularbeit test termin lernplan checkliste",
  },
  {
    id: "uebungssets",
    gruppe: "schueler",
    titel: "Eigene Übungssets und Prüfungsmodus",
    kurz: "Die KI baut dir aus deinem Stoff Übungen – so oft du willst.",
    schritte: ["„Üben“ (unter „Mehr“) → „Neues Übungsset“.", "Themen, Übungsarten, Schwierigkeit und Anzahl wählen.", "Üben mit Lösungen – oder „Prüfungsmodus“ mit Uhr und Note am Ende.", "Mit „+ Mehr Aufgaben dazu“ ergänzt du ein Set."],
    link: { href: "/uebungen/neu", text: "Set bauen" },
    stichworte: "übungen üben ki prüfungsmodus note",
  },
  {
    id: "fehlerheft",
    gruppe: "schueler",
    titel: "Fehlerheft",
    kurz: "Was du in Übungen falsch hattest, sammelt sich hier zum Wiederholen.",
    schritte: ["Falsche Antworten aus Übungssets und Lernseiten landen automatisch im Fehlerheft.", "Unter „Üben“ → „Fehlerheft“ nochmal üben. Richtig gelöst = erledigt."],
    link: { href: "/uebungen/fehlerheft", text: "Zum Fehlerheft" },
    stichworte: "fehler wiederholen falsch",
  },
  {
    id: "podcast",
    gruppe: "schueler",
    titel: "Podcast und Hörfassung",
    kurz: "Den Stoff anhören: als Gespräch zum ganzen Thema oder als Hörfassung einer Lernseite – wenn es an deiner Schule eingeschaltet ist.",
    schritte: [
      "Themenseite öffnen: oben steht der Podcast. Gibt es noch keinen, auf „Podcast erstellen“ – nach 1–3 Minuten ist er da.",
      "Hat deine Lehrkraft eine Hörfassung gemacht, steht sie oben auf der Lernseite.",
      "Kapitel antippen, Tempo ändern, „Mitlesen“ zeigt den Text.",
    ],
    stichworte: "anhören audio ohren hörfassung vorlesen",
  },
  {
    id: "postfach",
    gruppe: "schueler",
    titel: "Postfach und Mitteilungen",
    kurz: "Die Glocke oben: Mitteilungen deiner Lehrkräfte, Antworten auf deine Fragen, bald fällige Abgaben.",
    schritte: ["Die Zahl an der Glocke zeigt, was neu ist.", "Mitteilungen eines Kurses stehen auch auf der Fach-Seite."],
    link: { href: "/postfach", text: "Zum Postfach" },
    stichworte: "glocke nachrichten mitteilung benachrichtigung",
  },
  {
    id: "lehrkraft-fragen",
    gruppe: "schueler",
    titel: "Lehrkraft fragen, Stoff wünschen, Mitschrift hochladen",
    kurz: "Unter „Mehr“: Frage an die Lehrkraft, Stoff wünschen, Mitschrift hochladen.",
    schritte: ["„Frage an die Lehrkraft“: kommt bei der Lehrkraft deines Kurses an.", "„Stoff wünschen“: zum Beispiel mehr Übungen zu einem Thema.", "„Mitschrift hochladen“: deine Mitschrift als Foto/PDF für die Lehrkraft."],
    link: { href: "/fragen", text: "Frage stellen" },
    stichworte: "frage wunsch mitschrift hochladen lehrer",
  },
  {
    id: "kalender",
    gruppe: "schueler",
    titel: "Prüfungen im Handy-Kalender",
    kurz: "Ein Kalender-Abo bringt Prüfungen und Fristen in deinen Kalender.",
    schritte: ["„Mein Konto“ → „Kalender-Abo“ → Link erstellen.", "Den Link im iPhone-, Google- oder Outlook-Kalender abonnieren."],
    link: { href: "/konto", text: "Mein Konto" },
    stichworte: "kalender abo ical termine handy",
  },
  {
    id: "konto",
    gruppe: "schueler",
    titel: "Mein Konto",
    kurz: "Passwort, E-Mail, Erinnerungen, hell/dunkel, deine Daten.",
    schritte: [
      "Oben rechts auf deinen Namen → „Konto & Darstellung“.",
      "Dort: Passwort ändern, E-Mail ändern, Erinnerungs-Mails, KI-Einwilligung, Daten herunterladen, Konto löschen.",
      "„Tour nochmal ansehen“ zeigt die Einführung noch einmal.",
    ],
    link: { href: "/konto", text: "Mein Konto" },
    stichworte: "passwort email erinnerungen dunkel daten löschen tour",
  },
  {
    id: "app",
    gruppe: "schueler",
    titel: "Als App aufs Handy",
    kurz: "Prepped lässt sich wie eine App auf den Startbildschirm legen.",
    schritte: ["iPhone: in Safari Teilen → „Zum Home-Bildschirm“.", "Android: im Browser-Menü „App installieren“ oder „Zum Startbildschirm hinzufügen“."],
    stichworte: "app installieren handy startbildschirm",
  },

  /* ------------------------------ Lehrkräfte ------------------------------ */
  {
    id: "kurs-anlegen",
    gruppe: "lehrkraft",
    titel: "Kurs anlegen und Schüler:innen einladen",
    kurz: "Ein Kurs verbindet Fach, Klasse(n) und dich.",
    schritte: ["„Meine Kurse“ → „Kurs anlegen“: Fach und Klasse wählen.", "Im Kurs unter „Schüler & einladen“: Code zeigen oder Einladungslink verschicken – oder Accounts selbst anlegen.", "Schüler:innen mit dem Code landen automatisch in der Klasse."],
    link: { href: "/unterricht/kurs-neu", text: "Kurs anlegen" },
    stichworte: "kurs klasse einladen code schüler aufnehmen",
  },
  {
    id: "lernseite",
    gruppe: "lehrkraft",
    titel: "Lernseite bauen – selbst oder mit KI",
    kurz: "Unter „Stoff & Material“ baust du Lernseiten aus Bausteinen.",
    schritte: [
      "„Stoff & Material“ → Thema anlegen oder öffnen.",
      "„Seite bauen lassen“: Material hochladen (PDF, Fotos, Word), Art wählen – die KI baut einen Entwurf.",
      "Oder selbst: Bausteine wie Text, Merke-Kasten, Quiz, Lückentext, Rechnen mit Zufallszahlen einfügen.",
      "Erst wenn „freigegeben“ angehakt ist, sehen die Schüler:innen die Seite.",
    ],
    link: { href: "/unterricht/stoff", text: "Zu Stoff & Material" },
    stichworte: "baukasten seite ki bauen material bausteine",
  },
  {
    id: "gleich-dazu",
    gruppe: "lehrkraft",
    titel: "Lernkarten, Übungen und Hörfassung gleich mitbauen",
    kurz: "Beim Seitenbau mit KI entsteht auf Wunsch alles Weitere automatisch aus demselben Material.",
    schritte: [
      "„Seite bauen lassen“ mit „Stoff-Zusammenfassung“ oder eigenem Auftrag: unten „Gleich dazu erstellen“ anhaken.",
      "Lernkarten und Übungen werden eigene Seiten, die Hörfassung liest die neue Seite vor, der Podcast bespricht das ganze Thema.",
      "Alles bleibt Entwurf: Die Hörfassung hörst du im Editor der Seite an, Schüler:innen erst nach der Freigabe.",
      "Hörfassung und Podcast gibt es nur, wenn der Admin die Stimme (ElevenLabs) eingerichtet hat.",
    ],
    link: { href: "/unterricht/stoff", text: "Zu Stoff & Material" },
    stichworte: "lernkarten übungen hörfassung podcast automatisch elevenlabs vorlesen",
  },
  {
    id: "zuweisen",
    gruppe: "lehrkraft",
    titel: "Stoff einem Kurs zuweisen",
    kurz: "Schüler:innen sehen „Im Unterricht“ die Themen, die du ihrem Kurs zuweist.",
    schritte: ["Kurs öffnen → Bereich „Stoff“.", "Themen anhaken, die gerade dran sind.", "Stoff aus anderen Fächern geht über „Stoff aus anderen Fächern zuweisen“."],
    stichworte: "zuweisen im unterricht themen kurs",
  },
  {
    id: "blatt",
    gruppe: "lehrkraft",
    titel: "Aufgabenblatt anlegen",
    kurz: "Beispiele eintippen, Prepped erkennt sie – die Klasse hakt ab.",
    schritte: [
      "Kurs öffnen → „Abgaben“ → „Neues Aufgabenblatt“.",
      "Beispiele so eintippen wie im Buch: „2.16a-d 2.18 3.1-3.4“.",
      "Frist, nötiger Anteil (z. B. 80 %) und was nach der Frist gilt, einstellen. Optional: Foto-/PDF-Abgabe.",
      "Auf der Seite des Blatts siehst du, wer was hat, Fragen zu Beispielen und den Export als CSV.",
    ],
    stichworte: "hausübung blatt beispiele frist schwelle abgabe csv",
  },
  {
    id: "teams",
    gruppe: "lehrkraft",
    titel: "Aufgabenblatt als Teams-Aufgabe",
    kurz: "Das Blatt mit einem Klick in Microsoft Teams als Aufgabe anlegen.",
    schritte: ["Aufgabenblatt öffnen → „Als Teams-Aufgabe anlegen“.", "In Teams das Team wählen und „Aufgabe erstellen“ – Titel, Anleitung und Link sind schon da.", "Oder den Link kopieren und in Teams unter Aufgaben → Anfügen → Link einfügen."],
    stichworte: "microsoft teams aufgabe teilen",
  },
  {
    id: "pruefung-eintragen",
    gruppe: "lehrkraft",
    titel: "Prüfungen eintragen und Termine einlesen",
    kurz: "Prüfungen erscheinen bei den Schüler:innen mit Lernplan und Erinnerung.",
    schritte: ["Kurs öffnen → „Prüfungen“ → eintragen, Stoff auswählen.", "Ganzer Schularbeitsplan als Foto/PDF: „Termine“ (unter „Mehr“) → einlesen lassen, prüfen, übernehmen."],
    link: { href: "/unterricht/termine", text: "Termine einlesen" },
    stichworte: "schularbeit test termin plan einlesen",
  },
  {
    id: "mitteilung",
    gruppe: "lehrkraft",
    titel: "Mitteilung an den Kurs",
    kurz: "Kurze Nachricht an alle im Kurs – auf Wunsch auch per Mail.",
    schritte: ["Kurs öffnen → „Mitteilungen“ → Text schreiben.", "Sie steht 3 Wochen im Postfach der Schüler:innen und auf der Fach-Seite."],
    stichworte: "nachricht ankündigung mail",
  },
  {
    id: "rueckmeldungen",
    gruppe: "lehrkraft",
    titel: "Fragen, Wünsche und Mitschriften",
    kurz: "Was deine Schüler:innen schicken, siehst du im Postfach.",
    schritte: ["„Postfach“ zeigt Neues. Unter „Mehr“: „Wünsche & Fragen“ und „Einreichungen“.", "Fragen beantworten oder als geklärt markieren, Mitschriften annehmen."],
    link: { href: "/postfach", text: "Zum Postfach" },
    stichworte: "fragen wünsche einreichungen mitschriften",
  },
  {
    id: "beispielkurs",
    gruppe: "lehrkraft",
    titel: "Beispielkurs zum Ausprobieren",
    kurz: "Ein Übungskurs mit erfundenen Schüler:innen, Abgaben und Fragen – gefahrlos ausprobieren.",
    schritte: ["„Meine Kurse“ → „Beispielkurs anlegen“.", "Alles ansehen und ausprobieren – echte Schüler:innen sehen nichts davon.", "Danach mit „Beispielkurs löschen“ wieder weg."],
    link: { href: "/unterricht", text: "Zu Meine Kurse" },
    stichworte: "ausprobieren demo test übungskurs",
  },
  {
    id: "vorschau",
    gruppe: "lehrkraft",
    titel: "Kurs aus Sicht der Schüler:innen",
    kurz: "So sieht deine Klasse den Kurs: Stoff, Abgaben, Prüfungen, Mitteilungen.",
    schritte: ["Kurs öffnen → „So sieht's die Klasse“.", "Nur zum Ansehen – Links führen zu denselben Lernseiten wie bei den Schüler:innen."],
    stichworte: "vorschau schülersicht ansicht",
  },

  /* ------------------------------ Admin ------------------------------ */
  {
    id: "admin-ki",
    gruppe: "admin",
    titel: "KI einrichten",
    kurz: "API-Key, Modelle, Budgets und Podcasts – alles im Admin.",
    schritte: [
      "Admin → Einstellungen → KI: Anthropic-API-Key eintragen.",
      "Monatsbudget pro Lehrkraft und pro Schüler:in, Fragen pro Tag.",
      "Podcasts: ElevenLabs-Key, Stimmen laden, Modell „Eleven v4“ und Ausdruck wählen, „▶ Probe anhören“, einschalten.",
    ],
    link: { href: "/admin/ki", text: "Admin → KI" },
    stichworte: "api key anthropic budget elevenlabs podcast stimme ausdruck probe",
  },
  {
    id: "admin-monatsbericht",
    gruppe: "admin",
    titel: "Monatsbericht",
    kurz: "Am Monatsersten eine Mail mit den Zahlen vom letzten Monat.",
    schritte: [
      "Aktive Personen, neue Accounts und Kurse, KI-Kosten nach Zweck, Fehler im Protokoll und ob die Backups laufen.",
      "Admin → E-Mail → Monatsbericht: ein- und ausschalten oder „Letzten Monat jetzt schicken“.",
      "Geht an die Adresse unter „Benachrichtigungen an dich“.",
    ],
    link: { href: "/admin/email#monatsbericht", text: "Admin → E-Mail" },
    stichworte: "bericht monat kosten backup statistik mail",
  },
  {
    id: "admin-impressum",
    gruppe: "admin",
    titel: "Impressum und Datenschutz",
    kurz: "Wer Prepped betreibt und die Pflichtangaben.",
    schritte: ["Admin → Einstellungen → Impressum & Datenschutz.", "Art des Betreibers wählen (Privatperson, Verein, Unternehmen, Schule) und die Felder ausfüllen."],
    link: { href: "/admin/rechtliches", text: "Admin → Impressum" },
    stichworte: "impressum datenschutz rechtliches",
  },
  {
    id: "admin-personen",
    gruppe: "admin",
    titel: "Personen, Klassen und Codes",
    kurz: "Accounts verwalten, Klassen anlegen, Zugangscodes erstellen.",
    schritte: ["Admin → Personen: suchen, Rolle ändern, mehr Tutor-Fragen freischalten.", "Admin → Personen → Einladungen & Codes: Codes für Klassen oder Lehrkräfte.", "„Als Nutzer ansehen“ zeigt Prepped so, wie die Person es sieht (nur ansehen)."],
    link: { href: "/admin/nutzer", text: "Admin → Personen" },
    stichworte: "nutzer personen rolle code einladung klassen",
  },
];

/** Welche Gruppen eine Rolle sieht (Admin alles, Lehrkräfte auch die Schüler-Anleitungen) */
export function hilfeGruppenFuer(rolle: string): HilfeGruppe[] {
  return rolle === "admin" ? ["schueler", "lehrkraft", "admin"] : rolle === "lehrkraft" ? ["lehrkraft", "schueler"] : ["schueler"];
}

/** Kurzfassung für den Tutor: Titel, Weg, Link – damit er Fragen zur Bedienung beantworten kann */
export function hilfeFuerTutor(): string {
  return HILFE.map((a) => `- [${HILFE_GRUPPEN[a.gruppe]}] ${a.titel}: ${a.kurz} ${a.schritte.join(" ")}${a.link ? ` Seite: ${a.link.href}` : ""} Hilfe: /hilfe#${a.id}`).join("\n");
}
