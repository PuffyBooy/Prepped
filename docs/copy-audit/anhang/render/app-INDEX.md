# App-Screenshots (eingeloggt), Stand 20.12.2026

Aufbau: lokale Kopie `/home/user/Prepped-lokal` (Repo unverändert), Postgres 16 + `next dev` (Dev-Modus), KI und Mail über die Test-Server `tests/e2e/mock.js`/`smtp.js`, alle Feature-Schalter auf „fertig“ außer `bezahlen`. Desktop = 1440 px, Handy = 390 px (Dateiendung `-desktop.png` / `-handy.png`). Skripte: `/home/user/copy-audit-work/skripte/` (app-lib.js, a-neus, b1-b3, c1-c2, d1-d2). Rohdaten der Auswahllisten pro Seite: `_auswahl-*.json`, Protokoll `_log.txt`.

**Grenzen, die man kennen muss**
- KI-Antworten sind Mock-Texte („Antwort Nr. 15: Das ist wichtig und x² ist eine Formel.“, „P37 Set aus der KI“, „P109 Rechnen“): nur Layout beurteilen, nicht diese Texte. Die Grunddaten enthalten Testmüll (Seite „Geänderte Seite“, Chats „P50VIDEO …“): ebenfalls nicht auswerten.
- Dev-Modus: der Next-Indikator ist per CSS ausgeblendet, kleine „Compiling/Rendering“-Pillen können in manchen Bildern stehen.
- Konten: `neu.s` (neue Schülerin, leer, ohne Klasse), `neu.l` (neue Lehrkraft, leer), `schueler.a` (Anna, befüllt), `lehrerin` (befüllt, Kurs „Mathematik 9a“), `admin`. `neu.s`/`neu.l` per SQL angelegt; Registrierung nur als Formular fotografiert (nicht abgeschickt).
- Native Browser-Dialoge (`window.confirm`) lassen sich nicht fotografieren. Ihr Wortlaut steht in `_dialoge-nativ.txt` (Beleg: „Dieses Übungsset löschen?“). Es gibt **keinen** eigenen Bestätigungsdialog im Prepped-Design für Löschen; das ist selbst ein Befund (Konsistenz).
- Nicht erreicht: ein eigener „Freigeben“-Dialog der Lehrkraft (`lehrerin-freigeben-dialog-*`, `lehrerin-freigeben-kurs-*` zeigen nur die Seite, kein Dialog; Freigabe läuft über Kurs → Stoff und Seiten-Schalter im Editor, Teilen von Hochgeladenem über `window.confirm` in `app/hochladen/meins/TeilenKnopf.tsx`); Menü „Unterricht“ der Lehrkraft (`lehrerin-menue-unterricht-*` ohne offenes Menü); „Klasse anlegen“-Dialog; Registrierung bis zum Mail-Code; Admin nur Übersicht (1 Bild, wie verlangt). Ein „Hilfe-Drawer“ existiert nicht: Hilfe ist die Seite `/hilfe` (Fuß- und Nutzer-Menü), daneben der schwebende „Feedback“-Knopf (`…-feedback-knopf-*`). Mobil: untere Leiste (Heute, Lernen, Hochladen, Gruppen, Tutor), das Lernen-/Gruppen-Blatt der Leiste wurde nicht einzeln fotografiert.
- Handy-Bilder von Seiten mit innerem Scroll (Lernseite, Übung) sind auf Viewport-Höhe verlängert aufgenommen; Interaktionsbilder mit `voll=false` zeigen nur den sichtbaren Ausschnitt.

## Bildliste (D = Desktop vorhanden, H = Handy vorhanden)
Dateiname = `<konto>-<seite>-<desktop|handy>.png`. Konto `ausgeloggt` = ohne Login.

| Bild | D / H |
|---|---|
| `admin-uebersicht-…` | D / H |
| `ausgeloggt-login-…` | D / H |
| `ausgeloggt-login-falsches-passwort-…` | D / H |
| `ausgeloggt-login-leer-fehler-…` | D / H |
| `ausgeloggt-passwort-vergessen-…` | D / H |
| `ausgeloggt-registrieren-bestaetigen-…` | D / H |
| `ausgeloggt-registrieren-leer-fehler-…` | D / H |
| `ausgeloggt-registrieren-passwort-kurz-…` | D / H |
| `ausgeloggt-registrieren-schritt1-…` | D / H |
| `ausgeloggt-registrieren-schritt2-…` | D / H |
| `lehrerin-abgaben-…` | D / H |
| `lehrerin-blatt-…` | D / H |
| `lehrerin-einladungen-…` | D / H |
| `lehrerin-einreichungen-…` | D / H |
| `lehrerin-freigeben-dialog-…` | D / H |
| `lehrerin-freigeben-kurs-…` | D / H |
| `lehrerin-heute-…` | D / H |
| `lehrerin-klasse-anlegen-…` | D / H |
| `lehrerin-klassen-verwalten-…` | D / H |
| `lehrerin-kurs-detail-…` | D / H |
| `lehrerin-kurs-neu-…` | D / H |
| `lehrerin-kurs-vorschau-…` | D / H |
| `lehrerin-kurse-…` | D / H |
| `lehrerin-material-…` | D / H |
| `lehrerin-menue-nutzer-…` | D / H |
| `lehrerin-menue-unterricht-…` | D / H |
| `lehrerin-mitteilung-…` | D / H |
| `lehrerin-rueckmeldungen-…` | D / H |
| `lehrerin-stoff-baukasten-…` | D / H |
| `lehrerin-termine-…` | D / H |
| `lehrerin-texte-…` | D / H |
| `lehrerin-texte-hochladen-…` | D / H |
| `lehrerin-texte-meins-…` | D / H |
| `lehrerin-thema-bearbeiten-…` | D / H |
| `lehrerin-unterricht-…` | D / H |
| `neu.l-einreichungen-leer-…` | D / H |
| `neu.l-heute-leer-…` | D / H |
| `neu.l-konto-…` | D / H |
| `neu.l-konto-plan-…` | D / H |
| `neu.l-konto-profil-…` | D / H |
| `neu.l-kurs-neu-…` | D / H |
| `neu.l-kurse-leer-…` | D / H |
| `neu.l-material-leer-…` | D / H |
| `neu.l-termine-leer-…` | D / H |
| `neu.l-texte-hochladen-…` | D / H |
| `neu.l-unterricht-leer-…` | D / H |
| `neu.s-404-…` | D / H |
| `neu.s-dranbleiben-…` | D / H |
| `neu.s-erste-seite-…` | D / H |
| `neu.s-faq-…` | D / H |
| `neu.s-feedback-knopf-…` | D / H |
| `neu.s-fehlerheft-leer-…` | D / H |
| `neu.s-formelsammlung-…` | D / H |
| `neu.s-freunde-…` | D / H |
| `neu.s-gruppen-beitreten-…` | D / H |
| `neu.s-gruppen-leer-…` | D / H |
| `neu.s-gruppen-neu-…` | D / H |
| `neu.s-heute-checkliste-…` | D / H |
| `neu.s-heute-willkommensdialog-…` | D / H |
| `neu.s-hilfe-…` | D / H |
| `neu.s-hilfe-drawer-…` | D / H |
| `neu.s-hochladen-…` | D / H |
| `neu.s-konto-…` | D / H |
| `neu.s-konto-benachrichtigungen-…` | D / H |
| `neu.s-konto-darstellung-…` | D / H |
| `neu.s-konto-daten-…` | D / H |
| `neu.s-konto-mitgliedschaft-…` | D / H |
| `neu.s-konto-plan-…` | D / H |
| `neu.s-konto-profil-…` | D / H |
| `neu.s-konto-schule-…` | D / H |
| `neu.s-konto-sicherheit-…` | D / H |
| `neu.s-kurse-leer-…` | D / H |
| `neu.s-matura-…` | D / H |
| `neu.s-menue-benachrichtigung-…` | D / H |
| `neu.s-menue-design-…` | D / H |
| `neu.s-menue-gruppen-…` | D / H |
| `neu.s-menue-lernen-…` | D / H |
| `neu.s-menue-nutzer-…` | D / H |
| `neu.s-menue-suche-…` | D / H |
| `neu.s-merkzettel-leer-…` | D / H |
| `neu.s-mitschriften-leer-…` | D / H |
| `neu.s-notenrechner-…` | D / H |
| `neu.s-podcast-leer-…` | D / H |
| `neu.s-postfach-leer-…` | D / H |
| `neu.s-probe-matura-…` | D / H |
| `neu.s-probeschularbeit-start-…` | D / H |
| `neu.s-profil-oeffentlich-…` | D / H |
| `neu.s-pruefungen-leer-…` | D / H |
| `neu.s-sprachen-…` | D / H |
| `neu.s-suche-…` | D / H |
| `neu.s-tour-schritt01-…` | D / H |
| `neu.s-tour-schritt02-…` | D / H |
| `neu.s-tour-schritt03-…` | D / H |
| `neu.s-tour-schritt04-…` | D / H |
| `neu.s-tour-schritt05-…` | D / H |
| `neu.s-tour-schritt06-…` | D / H |
| `neu.s-tour-schritt07-…` | D / H |
| `neu.s-tour-schritt08-…` | D / H |
| `neu.s-tour-schritt09-…` | D / H |
| `neu.s-tour-schritt10-…` | D / H |
| `neu.s-tour-schritt11-…` | D / H |
| `neu.s-tour-schritt12-…` | D / H |
| `neu.s-tutor-leer-…` | D / H |
| `neu.s-uebungen-leer-…` | D / H |
| `neu.s-uebungen-neu-…` | D / H |
| `neu.s-wissenslandkarte-leer-…` | D / H |
| `neu.s-wuensche-…` | D / H |
| `schueler.a-abgabe-…` | D / H |
| `schueler.a-abgaben-…` | D / H |
| `schueler.a-chats-…` | D / H |
| `schueler.a-dranbleiben-…` | D / H |
| `schueler.a-erklaeren-…` | D / H |
| `schueler.a-fach-mathematik-…` | D / H |
| `schueler.a-faecher-…` | D / H |
| `schueler.a-fehlerheft-…` | D / H |
| `schueler.a-fehlerheft-befuellt-…` | D / H |
| `schueler.a-formelsammlung-…` | D / H |
| `schueler.a-gruppen-…` | D / H |
| `schueler.a-heute-…` | D / H |
| `schueler.a-heute-nach-uebung-…` | D / H |
| `schueler.a-hochladen-meins-…` | D / H |
| `schueler.a-konto-…` | D / H |
| `schueler.a-konto-benachrichtigungen-…` | D / H |
| `schueler.a-konto-plan-…` | D / H |
| `schueler.a-kurse-…` | D / H |
| `schueler.a-lernkarten-…` | D / H |
| `schueler.a-lernkarten-bewertet-…` | D / H |
| `schueler.a-lernkarten-umgedreht-…` | D / H |
| `schueler.a-lernseite-fehler-melden-…` | D / H |
| `schueler.a-lernseite-frag-den-tutor-…` | D / H |
| `schueler.a-lernseite-ganzes-beispiel-…` | D / H |
| `schueler.a-lernseite-integralrechnung-…` | D / H |
| `schueler.a-lernseite-kurzcheck-falsch-…` | D / H |
| `schueler.a-lernseite-kurzcheck-richtig-…` | D / H |
| `schueler.a-lernseite-lineare-funktionen-…` | D / H |
| `schueler.a-lernseite-lineare-funktionen-2-…` | D / H |
| `schueler.a-lernseite-loesung-…` | D / H |
| `schueler.a-lernseite-rechnung-pruefen-…` | D / H |
| `schueler.a-lernseite-tafel-…` | D / H |
| `schueler.a-lernseite-unklar-…` | D / H |
| `schueler.a-matura-…` | D / H |
| `schueler.a-mitschriften-…` | D / H |
| `schueler.a-notenrechner-…` | D / H |
| `schueler.a-postfach-…` | D / H |
| `schueler.a-postfach-befuellt-…` | D / H |
| `schueler.a-probe-bereit-…` | D / H |
| `schueler.a-probe-ergebnis-…` | D / H |
| `schueler.a-probe-laeuft-…` | D / H |
| `schueler.a-probe-start-gewaehlt-…` | D / H |
| `schueler.a-probe-wartezustand-…` | D / H |
| `schueler.a-probeschularbeit-start-…` | D / H |
| `schueler.a-pruefung-detail-…` | D / H |
| `schueler.a-pruefungen-…` | D / H |
| `schueler.a-tutor-…` | D / H |
| `schueler.a-tutor-chat-…` | D / H |
| `schueler.a-tutor-wartezustand-…` | D / H |
| `schueler.a-uebung-antwort-erste-…` | D / H |
| `schueler.a-uebung-ergebnis-…` | D / H |
| `schueler.a-uebung-ergebnis-voll-…` | D / H |
| `schueler.a-uebung-gebaut-…` | D / H |
| `schueler.a-uebung-wartezustand-…` | D / H |
| `schueler.a-uebungen-…` | D / H |
| `schueler.a-uebungen-befuellt-…` | D / H |
| `schueler.a-uebungen-neu-…` | D / H |
| `schueler.a-wissenslandkarte-…` | D / H |

Zustände im Einzelnen:
- `neu.s-heute-willkommensdialog`: erster Besuch, Dialog „Hallo Neu! Bauen wir gleich deine erste Lernseite?“ über der Heute-Seite. `neu.s-heute-checkliste`: nach „Später“, Checkliste „Erste Schritte 0 von 4“. `neu.s-tour-schritt01…12` + `tour-ende`: Rundgang „Willkommen bei Prepped“ (1 von 12). `neu.s-erste-seite`: Assistent Schritt 1 von 5.
- `neu.s-*-leer`: Mitschriften, Übungen, Prüfungen, Kurse, Tutor, Gruppen, Fehlerheft, Wissenslandkarte, Postfach, Merkzettel, Podcast leer. `neu.s-konto*`: Übersicht, Mitgliedschaft/Plan (`konto-plan`; `konto-mitgliedschaft` landet auf derselben URL /konto/plan), Profil, Benachrichtigungen, Darstellung, Sicherheit, Daten, Schule. `neu.s-menue-*`: Lernen, Gruppen, Nutzer, Suche (offen); `menue-benachrichtigung` und `menue-design` öffnen nichts (die Glocke ist ein Link zu /postfach, das Design-Symbol wechselt direkt den Modus).
- `schueler.a-heute`, `-heute-nach-uebung`, Lernseite `lernseite-lineare-funktionen` (Spickzettel, Lernkarten-Block, Kurz-Check, Übungen, „Unklar?“, Video, Material, Tipps), `lernseite-tafel`, `lernseite-unklar` (Zustand „Markiert“), `lernseite-ganzes-beispiel`, `lernseite-kurzcheck-richtig/-falsch`, `lernseite-loesung`, `lernseite-rechnung-pruefen`, `lernseite-fehler-melden`, `lernseite-frag-den-tutor`, `lernkarten` / `-umgedreht` / `-bewertet` (Testinhalt-Iframe, Handy-Klickkoordinaten nur für Desktop genau), `uebung-wartezustand`, `uebung-gebaut`, `uebung-antwort-erste`, `uebung-ergebnis(-voll)`, `probe-start-gewaehlt`, `probe-wartezustand`, `probe-bereit`, `probe-laeuft`, `probe-ergebnis`, `fehlerheft-befuellt`, `wissenslandkarte`, `tutor-chat` + `tutor-wartezustand`, `postfach-befuellt`.
- Fehlermeldungen: `ausgeloggt-login-leer-fehler`, `ausgeloggt-login-falsches-passwort`, `ausgeloggt-registrieren-leer-fehler`, `ausgeloggt-registrieren-passwort-kurz`, `ausgeloggt-registrieren-schritt2`.
- Lehrkraft: `neu.l-heute-leer`, `-unterricht-leer`, `-kurse-leer`, …; `lehrerin-unterricht`, `-kurs-detail`, `-einreichungen`, `-texte`, `-einladungen`, `-material`, `-termine`. Admin: `admin-uebersicht`.

## Auswahlmenüs: eigene Prepped-Komponente oder Betriebssystem
Die eigene Komponente ist `components/Auswahl.tsx` („Auswahlliste im Prepped-Design statt der Liste des Betriebssystems“, mit verstecktem echten `<select>` dahinter, deshalb zählen `<select>`-Zähler in den Rohdaten beide). Sie wird in ca. 60 Dateien benutzt. Das Betriebssystem-`<select>` steckt noch an den Stellen unten (Fundstelle per `grep "<select"` außerhalb von Auswahl.tsx; Zeile in der Spalte Datei). Die Kopfleisten-Menüs (Lernen, Gruppen, Nutzer-Menü: Klasse `nav-menue-knopf`) und die Fachwahl im Tutor sind eigene Menüs.

| Seite | Beschriftung | Art | Datei:Zeile |
|---|---|---|---|
| /notenrechner (öffentlich) | Vorlage, Art, Note | **OS** | app/notenrechner/Rechner.tsx:130, 250, 260 |
| /uebungen/notenrechner (eingeloggt, gleiche Aufgabe) | Vorlage, Art, Note, Gewicht (×0 … ×2) | eigenes Menü | app/uebungen/notenrechner/Rechner.tsx (Beleg: `schueler.a-notenrechner-*` zeigt 6 Auswahlen mit Prepped-Knopf) |
| /registrieren (Schritt 2, Schulform-Frage, nur mit Schalter) | Schulform | **OS** | app/registrieren/RegistrierenFormular.tsx:316 |
| /kontakt | Thema | **OS** | app/kontakt/KontaktFormular.tsx:46 |
| /hochladen/meins (Teilen) | Klasse | **OS** | app/hochladen/meins/TeilenKnopf.tsx:43 |
| Lernseite / Kurs (Freigeben) | Kurs | **OS** | components/FreigebenKnopf.tsx:40 |
| Wissenslandkarte | Voraussetzung | **OS** | app/wissenslandkarte/[fach]/Karte.tsx:399 |
| Lernseiten-Übungen (Zuordnen, Richtung) | „passt zu …“, Richtung | **OS** | components/bloecke/Uebungen.tsx:192, 680 |
| Begriffsnetz-Block | Verbindung | **OS** | components/bloecke/Begriffsnetz.tsx:163 |
| Fächer-Bausteine-Block | Begriff | **OS** | components/bloecke/FaecherBausteine.tsx:538 |
| Sprachen-Trainer | Abfragerichtung | **OS** | components/sprachen/SprachTrainer.tsx:116 |
| Lernraum /r/[code] | mehrere | **OS** | app/r/[code]/Raum.tsx:306, Probetest.tsx:181, FehlerFinden.tsx:187 |
| Schule verwalten | Botschafter-Person u. a. | **OS** | app/schule/[slug]/verwalten/BotschafterKnoepfe.tsx:42, Formulare.tsx:176 |
| Admin Einstellungen | Mail-Vorschau | **OS** | app/admin/einstellungen/MailVorschau.tsx:42 |
| /hochladen | Wofür baust du? | eigenes Menü | components/StoffHochladen.tsx |
| /mitschriften | Fach / Thema, An wen? | eigenes Menü | app/mitschriften/Hochladen.tsx |
| /tutor | Worum geht's? | eigenes Menü | app/tutor/FachWahl.tsx |
| /uebungen/neu | Fach, Prüfung, Schwierigkeit, Anzahl | eigenes Menü | app/uebungen/neu/NeuFormular.tsx |
| /uebungen/probeschularbeit, /probe-matura | Fach, Prüfung | eigenes Menü | app/uebungen/probeschularbeit/StartFormular.tsx |
| /uebungen/dranbleiben | Tagesziel in, Wie viele, Prüfung für den Lernplan | eigenes Menü | app/uebungen/dranbleiben/DranbleibenTeile.tsx |
| /wuensche | Wofür? | eigenes Menü | components/WunschFormular.tsx |
| /unterricht/kurs-neu, /unterricht/stoff, /unterricht/einladungen, /unterricht/material, Kurs-Seite | Fach, Gültig für, Wie oft, Art, Sortieren u. v. m. | eigenes Menü | app/unterricht/* (Beleg: `_auswahl-d1.json`, `_auswahl-d2.json`) |
| Kopfleiste | Lernen, Gruppen, Konto | eigenes Menü (Knopf mit Pop-over, `neu.s-menue-*`) | components/nav/ |
| Löschen / Teilen bestätigen | Bestätigung | **OS-Dialog** `window.confirm` | app/uebungen/[id]/SetAnsicht.tsx:323, app/mitschriften/MitschriftKnoepfe.tsx:29, app/hochladen/meins/LoeschenKnopf.tsx:19, TeilenKnopf.tsx:101, app/gruppen/Teile.tsx:32, TeilenKnoepfe.tsx:24 |
| Datum/Uhrzeit | Datumsfelder | nicht untersucht | – |

Wichtigste Uneinheitlichkeit mit Beleg: derselbe Notenrechner hat zwei Fassungen, öffentlich mit OS-Auswahl, im Konto mit Prepped-Menü (beide Dateien `Rechner.tsx`). Nicht per Browser bestätigt, nur im Code: einige OS-Stellen erscheinen nur unter Bedingungen (Schalter, Rolle, Block-Typ).

## Beobachtungen zu Text im Layout (je mit Beleg)
1. **Mehrere Aussagen gleicher Art in einer Ansicht (Heute, neues Konto):** `neu.s-heute-checkliste-desktop.png` zeigt untereinander: Begrüßungssatz „Fang mit einer Seite aus deinem Heft an – daraus baut Prepped deine erste Lernseite.“, Badge „Startphase: Plus gratis bis 31.8.2027“, Karte „Deine erste Seite / Dein Stand ist gespeichert. Mach weiter, wann es dir passt.“ und darunter „Erste Schritte“ mit dem ersten Schritt „Foto vom Heft, PDF oder Text – daraus baut Prepped dir eine Lernseite mit Lernkarten.“ Dreimal dieselbe Aufforderung. Dazu zweimal „Ausblenden“. `neu.s-heute-willkommensdialog-desktop.png` wiederholt es ein viertes Mal („Du wählst ein Fach und gibst mir etwas Stoff … ich baue daraus eine Lernseite“) und danach öffnet der Rundgang erneut „Willkommen bei Prepped, Neu!“ (`neu.s-tour-schritt01-desktop.png`, 12 Schritte).
2. **Leere Karten mit 2 bis 3 Zeilen Erklärung:** In `neu.s-heute-checkliste-desktop.png` haben „Als Nächstes“ (Noch nichts geplant, drei Zeilen Text, zwei Knöpfe) und „Weiterlernen“ (Noch nichts angefangen, zwei Zeilen) Icon + Titel + Beschreibung + Knopf; Wochenziel trägt „Jeder Lerntag zählt trotzdem. Am Montag beginnt eine neue Woche.“ als Dauertext.
3. **Doppelte KI-Hinweise:** `schueler.a-tutor-chat-desktop.png`: oben im Chat „Du schreibst mit einer KI, nicht mit einem Menschen. …“ und unten unter dem Eingabefeld erneut „Du schreibst mit einer KI. Antworten können Fehler enthalten.“, dazu „heute noch 35 von 50 Fragen“. `schueler.a-uebung-ergebnis-voll-desktop.png` und `schueler.a-probe-ergebnis-desktop.png`: jeweils Untertitel „Von der KI … – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.“ direkt unter der Überschrift, zusätzlich auf Lernseiten „Frag den Tutor“-Knopf schwebend.
4. **Plan-Seite = Textwand mit Wiederholungen:** `neu.s-konto-plan-desktop.png` (2796 px hoch): Überschrift „Gerade ist alles drin.“ + Zeitleiste „254 Tage alles offen“ + vier Plan-Karten (Gratis, Plus, Duo, Schularbeits-Pass) + Zeile „Deine Schule kann Plus für alle holen. / Lehrkraft davon erzählen“ + „Alle Plus-Funktionen“ (10 Karten mit je Illustration, Titel, Satz, Badge „aktiv bis 31.8.2027“) + „Im Grundpaket · immer dabei“. Der Satz „KI-Tutor, 10 Fragen am Tag“ steht in der Gratis-Karte und im Grundpaket, dazu „inklusive“ fünfmal als Badge. Dreimal „Preis folgt“ und dreimal „Bald verfügbar“ nebeneinander. Es gibt keine Upgrade-Aufforderung mit Preis, nur diese Platzhalter (Schalter `bezahlen` aus). Mit „Gründer“-Badge auch im Profil (`neu.s-konto-profil-desktop.png`).
5. **Profil: viel Erklärtext, Identität dreifach:** `neu.s-konto-profil-desktop.png`: Karten „Avatar“, „Profilbild“, „Name“, „Benutzername und Nummer“, „Wer sieht was?“, „Blockiert“, fast alle mit Beschreibungssatz. Die Nummer #3063 steht im Kopf, im Namens-Absatz („Deine feste Nummer (deine öffentliche ID, eindeutig, ändert sich nie)“), in der Zeile „#3063“ und zusätzlich „Deine ID: P-Q8RVR6“. „Wer sieht was?“ ist die Tabelle, die laut Sonderthema 9 weg soll.
6. **Badges:** Kopfleiste „BETA“ am Namen und im Nutzer-Menü (`neu.s-menue-nutzer-desktop.png`) doppelt; Lernen-Menü mit Zähler „1“; Übungs-Kachel „+ Plus“ (`neu.s-heute-checkliste-desktop.png`, „Neues Übungsset … Plus“; in `schueler.a-heute-desktop.png` steht dazu die Zeile „Plus – Plus-Funktion für Test Funktionen“, doppelt „Plus“). Profil: „Schüler:in“ + „Gründer“ + „#3063“ nebeneinander.
7. **Ergebnisse mit Wiederholung:** `schueler.a-lernseite-kurzcheck-falsch-desktop.png`: „0 von 1 richtig“ + Knopf „Nochmal“, darunter „Nächster Schritt: Ganz knapp! Gleich nochmal – diesmal ohne Fehler.“ mit zweitem „Nochmal“. `schueler.a-probe-ergebnis-desktop.png`: Ergebnisblock mit Note + Balken je Aufgabe, darunter „Hier hast du Punkte verloren“ mit allen Aufgaben nochmals, dann „Aufgabe 5 … Keine Antwort.“ noch einmal, dann „Aufgaben mit Lösungen ansehen“, plus Zeile „Üben: deine Fehler aus dieser Probeschularbeit stehen im Fehlerheft“ und „Nächster Schritt: 5 Fehler sind im Fehlerheft“. Die Note „5 / Nicht genügend“ ist im Kreis abgeschnitten („Nicht genügend“ ragt aus dem Kreis, `schueler.a-probe-ergebnis-desktop.png`).
8. **Textwand:** `neu.s-hilfe-desktop.png` (6298 px, `/hilfe`) und `neu.s-faq-desktop.png` (3036 px, `/faq`) sind zwei getrennte Seiten im eingeloggten Bereich; Footer verlinkt nur „Hilfe“. `schueler.a-chats-desktop.png` (8141 px) ist eine Liste von Chat-Titeln, Gliederung nur über Datum.
9. **Lernseite:** `schueler.a-lernseite-lineare-funktionen-desktop.png`: Kopf mit Breadcrumb, Titel, Untertitel, Badge „ca. 1 Min.“, Badge „Schularbeit in 7 Tagen“, Karte „Deine Prep-Liste 0/1“, dann Reiter Spickzettel/Kapitel/Zeitstrahl, Block „Übungen“ mit „Lösung anzeigen“, „Meine Rechnung prüfen“, „Schritt für Schritt lösen“ und kleinem „Unklar?“; unten drei Ratgeber-Karten „Tipps zum Lernen“ mit je 4-zeiligem Anreißer und „Ausblenden“. Viele kleine Knöpfe, aber wenig Fließtext.
10. **Leere Zustände sind meist ein Satz:** `neu.s-pruefungen-leer`, `neu.s-kurse-leer`, `neu.s-fehlerheft-leer`, `neu.s-postfach-leer`, `neu.s-wissenslandkarte-leer` (alle 900 px, also kurz). Bilder prüfen, bevor man sie als Beleg für „Textwand“ nimmt.
11. **Registrierung/Login:** `ausgeloggt-registrieren-schritt1`, `-schritt2`, `-leer-fehler`, `ausgeloggt-login-leer-fehler`, `-falsches-passwort`: Fehlertexte stehen im jeweiligen Bild (nicht gesondert ausgewertet).
12. **Test-/Mock-Artefakte nicht verwechseln:** Seitentitel „Geänderte Seite“, Chats „P50VIDEO …“, Set „P37 Set aus der KI“ kommen aus den Grunddaten bzw. dem Mock, nicht aus dem Produkt.
