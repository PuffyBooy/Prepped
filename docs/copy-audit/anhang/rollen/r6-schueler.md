# R6: Schülerin, 16, AHS Wien, 6. Klasse (Mathe-Schularbeit nächste Woche, Handy)

GEPRÜFT: Screenshots Handy (öffentlich: Startseite, Preise, Funktionen Teil 1, Registrieren Schritt 1+2, Login, Login-Fehler; App: neu.s Heute mit Willkommensdialog und Checkliste, Erste Seite, Hochladen, Übungen leer, Dranbleiben, Tutor leer, Gruppen leer, Konto/Plan; schueler.a Heute, Lernseite, Übung Warten/Ergebnis, Probeschularbeit Ergebnis, Tutor-Chat), zusammen ca. 32 Bildausschnitte. Belegt über inventar.json: IDs 3141–3155, 3745–3784, 3921–3945, 4191–4293, 4473, 4692–4811, 5203–5525, 5938–6084, 6499–6552, 6989–7547, 8692–8748, 9792, 10091, 10150, 10257–10464. Nicht geprüft: Lehrkraft, Admin, Rechtstexte im Detail, Ratgeber, Mails, /faq, /hilfe, /fuer-*.

## Nach 10 Sekunden auf der Startseite
„Schularbeit am Freitag? Passt.“ und „Mach ein Foto vom Stoff“ hab ich sofort verstanden: Foto rein, Lernseite und Karten raus, gratis bis Jänner. Das reicht mir eigentlich. Danach wird's Werbung: Lern-Cockpit, Null Chaos, Endlich lernbar, Kein Schummeln, Nur Kapieren. Ab „Drei Schritte. Null Chaos.“ scroll ich nur noch, weil am Handy auch noch eine riesige leere Fläche kommt. Bei „3 Lernstapel pro Monat“ in der Preis-Karte bleib ich hängen, weil ich nicht weiß, was das ist, und es ist genau die Zahl, die entscheidet, ob mir Gratis reicht.

## Wo ich abbrechen würde
1. **Registrieren, Schritt 2**: zwei Code-Felder („Code von Lehrkraft oder Schule“ und „Schul-Code“), dazu ein HTL-Beispiel und ein 8-zeiliger Statistik-Block. Hier leg ich das Handy weg.
2. **Hochladen**: zwei Bildschirme Text (Lead, „Bevor du hochlädst“, KI-Einwilligung), bevor ich den Knopf seh. Dann zweimal „Wofür?“ hintereinander.
3. **Rundgang „1 von 12“** mit dem Versprechen „in einer Minute“. Ich drück auf Überspringen.

## Wörter, die ich nicht kenne oder nie sagen würde
Lernstapel (nur auf /funktionen erklärt), Lern-Cockpit, Prep-Liste (auf der Website heißt es Checkliste), Dranbleiben (klingt nach Motivation, ist aber Tagesziel und Lernplan), lernbar, heiße Phase, Probe-SA, „Sacré Coeur? Hier anmelden“ auf dem normalen Login. Baukasten und Bausteine hab ich als Schülerin gar nicht gesehen, die sind für Lehrkräfte bzw. das Avatar-Menü, dort hab ich nicht geschaut. Account und Konto wechseln auf derselben Seite.

## Cringe
„Kein Schummeln. Nur Kapieren.“ (das Schlimmste), „Mit deinen Leuten. Wer packt's?“, „Lernen, aber richtig.“, „Kurz und ehrlich.“, „Noch leer – gut so!“, „Wer erklären kann, hat's verstanden.“, „Bauen wir gleich deine erste Lernseite?“, das 😅 im gestellten Chat.

## 5 häufigste Muster
1. Werbespruch als Überschrift (Null Chaos, Endlich lernbar, Alles, was du brauchst).
2. Dieselbe Aussage zwei- bis dreimal untereinander (eigener Stoff, Gratis bis Jänner + „Unter 14?“, Übungsset/Fehlerheft, KI-Hinweis im Tutor).
3. Erwachsene, die jugendlich klingen wollen (Kapieren, deine Leute, packt's).
4. Erfundene Begriffe ohne Erklärung (Lernstapel, Prep-Liste, Dranbleiben).
5. Zu viel Text vor der eigentlichen Aktion (Hochladen, Registrieren Schritt 2).

## Die 10 Texte, die mir gefallen
„Passt.“ · „Mach ein Foto vom Stoff …“ · „Daneben? Dann gibt's einen Tipp, keine Lösung.“ · „Hilft dir drauf. Sagt's dir nicht vor.“ · „Die nächste Schularbeit kommt bestimmt.“ · „Die Rangliste sehen nur die, die mitmachen.“ · „Was brauche ich für den Zweier?“ · „Noch 5 Punkte bis zum Vierer.“ · „Gruppe, Klasse, Kurs – was ist was?“ · „Die KI braucht meist 20–60 Sekunden. Die Uhr läuft erst, wenn du auf „Los“ tippst.“
Die guten Texte sind die, die meine eigenen Fragen wörtlich beantworten. Die schlechten sind die, die mir etwas verkaufen wollen, das ich schon gekauft hab.

## Wichtigste Empfehlungen
- „Lernstapel“ ersetzen (z. B. „Uploads“) oder direkt bei der Zahl erklären. P1.
- Startphase-Datum prüfen: Website sagt 30. Jänner 2027, die App im Test sagt 31.8.2027 (Vorgabe in lib/plaene.ts). Wenn das live auch so ist: P0.
- Registrieren: ein Code-Feld statt zwei. Hochladen: ein Satz statt sieben Zeilen.
- „Erklär's mir“ und „Erklär's mir zurück“ zu einer Karte zusammenlegen.
- Werbe-Überschriften auf der Startseite durch schlichte Namen ersetzen oder streichen, den Hero so lassen.

## Was mich an meiner Sicht unsicher macht
Ich bin nur eine Person aus einer AHS in Wien. 13-Jährige finden „Wer packt's?“ vielleicht okay, und Eltern lesen den Statistik-Block vielleicht doch. Ob das 31.8.-Datum nur in der Testumgebung steht, kann ich vom Screenshot aus nicht sagen. Bei Datenschutz-Texten kann ich nur sagen „das liest keiner“, nicht, ob man sie kürzen darf. Leere Flächen auf der Startseite können ein Renderfehler der Screenshots sein (Abschnitte, die erst beim Scrollen erscheinen).
