# Öffentliche Website prepped.at: Render-Befund (Stand 20.12.2026)

Quelle: Playwright/Chromium live, Desktop 1440 px und Handy 390 px (Full-Page, Faktor 1, Bilder über 6000 px in -teilN geschnitten). Sichtbarer Text je Seite in <slug>.txt. Skripte: /home/user/copy-audit-work/skripte/. Rohwerte: messwerte.json, extra.json.

**Messgrenzen:** Badges/Karten/Knöpfe sind CSS-Heuristiken (abgerundet + Rahmen/Hintergrund), daher Näherungswerte; "Knöpfe" zählt teils ganze Karten-Links und Filter-Chips mit, die Kartenzahl auch Beispiel-Mockups. Wortzahl = Leerzeichen-getrennte Tokens in body.innerText inklusive Menü und Footer. Witwen-Erkennung ist grob und liefert viele Fehltreffer, nur die unter Auffälligkeiten genannten wurden bewusst benannt. Nicht fotografiert/nicht erreichbar: Seiten hinter Login, /en, einzelne Schulseiten (siehe 5b-Hinweis), Ratgeber außer den drei genannten plus Biologie, Englisch, Deutsch.

## Seiten

| Seite | Dateien | Wörter | h1/h2/h3 | CTAs (Reg./Start) | Badges | Karten m. Beschreibung | Handy-Überlauf | select / eigene Menüs |
|---|---|---|---|---|---|---|---|---|
| /gibt-es-nicht | 404-desktop.png / -handy.png / 404.txt | 89 | 1/1/0 | 3 | 0 | 0 | nein | 0 / 0 |
| / | startseite-desktop-teil1..N.png / -handy-teil1..N.png / startseite.txt | 1334 | 1/11/15 | 9 | 17 | 11 | nein | 0 / 0 |
| /preise | preise-desktop-teil1..N.png / -handy-teil1..N.png / preise.txt | 722 | 1/6/4 | 6 | 2 | 5 | nein | 0 / 0 |
| /funktionen | funktionen-desktop-teil1..N.png / -handy-teil1..N.png / funktionen.txt | 802 | 1/7/23 | 3 | 16 | 21 | nein | 0 / 0 |
| /so-funktionierts | so-funktionierts-desktop-teil1..N.png / -handy-teil1..N.png / so-funktionierts.txt | 846 | 1/9/5 | 4 | 13 | 3 | nein | 0 / 0 |
| /fuer-schulen | fuer-schulen-desktop-teil1..N.png / -handy-teil1..N.png / fuer-schulen.txt | 779 | 1/7/13 | 3 | 19 | 12 | nein | 1 / 1 |
| /fuer-eltern | fuer-eltern-desktop.png / -handy.png / fuer-eltern.txt | 490 | 1/6/6 | 2 | 0 | 6 | nein | 0 / 0 |
| /fuer-firmen | fuer-firmen-desktop.png / -handy.png / fuer-firmen.txt | 258 | 1/4/4 | 2 | 0 | 4 | nein | 0 / 0 |
| /demo | demo-desktop.png / -handy.png / demo.txt | 301 | 1/4/1 | 5 | 1 | 0 | nein | 0 / 0 |
| /demo/rundgang | demo-rundgang-desktop-teil1..N.png / -handy-teil1..N.png / demo-rundgang.txt | 190 | 1/9/0 | 2 | 1 | 0 | nein | 0 / 0 |
| /faq | faq-desktop.png / -handy.png / faq.txt | 233 | 1/4/0 | 2 | 1 | 1 | nein | 0 / 0 |
| /hilfe | hilfe-desktop-teil1..N.png / -handy-teil1..N.png / hilfe.txt | 939 | 1/9/39 | 6 | 7 | 10 | nein | 0 / 0 |
| /notenrechner | notenrechner-desktop.png / -handy.png / notenrechner.txt | 438 | 1/3/0 | 3 | 0 | 0 | nein | 3 / 0 |
| /schulen | schulen-desktop.png / -handy.png / schulen.txt | 239 | 1/3/4 | 3 | 0 | 5 | nein | 0 / 0 |
| /schulen?q=HTL | schulen-htl-desktop.png / -handy-teil1..N.png / schulen-htl.txt | 679 | 1/3/34 | 3 | 0 | 5 | nein | 0 / 0 |
| /ueber-uns | ueber-uns-desktop.png / -handy.png / ueber-uns.txt | 313 | 1/4/9 | 3 | 0 | 8 | nein | 0 / 0 |
| /kontakt | kontakt-desktop.png / -handy.png / kontakt.txt | 126 | 1/0/0 | 2 | 0 | 1 | nein | 1 / 0 |
| /presse | presse-desktop.png / -handy.png / presse.txt | 226 | 1/3/0 | 2 | 0 | 2 | nein | 0 / 0 |
| /datenschutz | datenschutz-desktop-teil1..N.png / -handy-teil1..N.png / datenschutz.txt | 9110 | 1/16/9 | 3 | 0 | 0 | nein | 0 / 0 |
| /impressum | impressum-desktop.png / -handy.png / impressum.txt | 548 | 1/8/0 | 2 | 0 | 0 | nein | 0 / 0 |
| /nutzungsbedingungen | nutzungsbedingungen-desktop-teil1..N.png / -handy-teil1..N.png / nutzungsbedingungen.txt | 2020 | 1/14/0 | 2 | 0 | 0 | nein | 0 / 0 |
| /login | login-desktop.png / -handy.png / login.txt | 77 | 1/1/0 | 5 | 0 | 0 | nein | 0 / 0 |
| /registrieren | registrieren-desktop.png / -handy.png / registrieren.txt | 134 | 1/1/0 | 2 | 0 | 1 | nein | 1 / 1 |
| /passwort-vergessen | passwort-vergessen-desktop.png / -handy.png / passwort-vergessen.txt | 77 | 1/1/0 | 1 | 0 | 0 | nein | 0 / 0 |
| /ratgeber | ratgeber-desktop.png / -handy-teil1..N.png / ratgeber.txt | 1674 | 1/6/0 | 5 | 1 | 0 | nein | 0 / 0 |
| /ratgeber/schularbeit-vorbereiten | ratgeber-schularbeit-vorbereiten-desktop-teil1..N.png / -handy-teil1..N.png / ratgeber-schularbeit-vorbereiten.txt | 1012 | 1/10/2 | 5 | 1 | 0 | nein | 0 / 0 |
| /ratgeber/mathematik | ratgeber-mathematik-desktop.png / -handy-teil1..N.png / ratgeber-mathematik.txt | 756 | 1/10/1 | 4 | 1 | 0 | nein | 0 / 0 |
| /ratgeber/biologie | ratgeber-biologie-desktop.png / -handy-teil1..N.png / ratgeber-biologie.txt | 770 | 1/11/1 | 4 | 1 | 0 | nein | 0 / 0 |
| /ratgeber/englisch | ratgeber-englisch-desktop.png / -handy-teil1..N.png / ratgeber-englisch.txt | 798 | 1/10/1 | 4 | 1 | 0 | nein | 0 / 0 |
| /ratgeber/deutsch | ratgeber-deutsch-desktop.png / -handy-teil1..N.png / ratgeber-deutsch.txt | 819 | 1/10/1 | 4 | 1 | 0 | nein | 0 / 0 |

Zusatzdateien: startseite-cookie-{desktop,handy}-teilN.png (mit Cookie-Hinweis), cookie-hinweis.txt, startseite-dunkel-desktop.png (dunkler Modus), 404-echt-{desktop,handy}.png, preise-kurz-und-ehrlich-aufgeklappt.png, faq-aufgeklappt.txt.

## Antworten auf die Sonderfragen

### 5a "Kurz und ehrlich" auf /preise
- Steht ganz unten auf /preise, direkt vor dem Schluss-CTA ("Be prepped." / Kostenlos starten / Demo ohne Anmeldung) und dem Footer. Kicker "FRAGEN ZU PREISEN", h2 "Kurz und ehrlich." (Wort "ehrlich." mit Neon-Marker), Unterzeile "Auch für deine Eltern. Noch was offen? Schreib uns über Kontakt.", rechts 4 Akkordeon-Fragen (Was kostet Prepped jetzt? / Was passiert nach dem 30. Jänner 2027? / Wie funktioniert der Gruppen-Pass? / Unsere Schule will Prepped. Wie geht das?).
- Beleg: preise-kurz-und-ehrlich-aufgeklappt.png, preise-kurz-und-ehrlich.txt, preise.txt Zeile 250 ff. Es sind native details/summary-Elemente.
- Inhaltlich doppelt: Antwort 1 wiederholt wörtlich den Hero ("Bis 30. Jänner 2027 ist alles gratis ... kein Abo ... Unter 14?"), Antwort 3 den Gruppen-Pass-Block direkt darüber, Antwort 2 den Gründer-Vorteil-Ablauf; zusätzlich steht die "unter 14"-Zeile auf /preise noch ein drittes Mal im Hero. Löschen ist begründbar. Auch "Ehrlich und vollständig." im Vergleichs-Intro (Zeile 147) ist Füllwort.

### 5b "Eure Schule, eure Farbe" und "Für Schulen und Träger"
- "Eure Schule. Eure Farbe." (Kicker SCHULSEITE): nur auf /fuer-schulen, Zeile 173 in fuer-schulen.txt, etwa in der Seitenmitte zwischen Funktionsblock und "Pläne für Schulen". Text: "Mit dem Schul-Plan bekommt eure Schule eine eigene Seite. Logo hochladen, Akzentfarbe wählen. Prepped passt den Kontrast für Hell und Dunkel selbst an. Schüler:innen finden euch über „Finde deine Schule“." mit Mockup (Akzentfarbe, prepped.at/schule/bg-musterstadt, BG/BRG Musterstadt, Beitreten). Auch "Schulseite mit Logo und Farbe" in der Plan-Karte darunter und "Eigene Schulseite auf Prepped" auf /preise.
- "Für Schulen & Träger": 
  - /preise: vierte Plan-Karte ("FÜR SCHULEN & TRÄGER", "Mehrere Schulen", Auf Anfrage, Schulverbund, Bildungsdirektion, Träger; Button "Gespräch vereinbaren"), Spalte "Schulen & Träger" in der Vergleichstabelle (preise.txt Z. 77-81, 159) sowie im FAQ-Text auf /faq.
  - /fuer-schulen: zweite Plan-Karte ab Zeile 214 ("Für Schulen & Träger", "mehrere Schulen"), zusätzlich Zeilen 12, 75, 218, 252 (Hero-Unterzeile "Direktion, IT und Träger", Rolle "Bildungsdirektion & Träger", Formular-Auswahl "Bildungsdirektion / Träger").
  - /faq: Antwort "Was bekommt eine Schule?" verweist auf "Für Schulen & Träger"; Link "Anfrage für Schulen: Für Lehrkräfte, Direktion und Träger".
  - Hinweis: Alex nennt auf /preise vier Pläne Plus, Duo, Schularbeits-Pass, Team. Live stehen dort Gratis, Plus, Schul-Plan, Schulen & Träger (und Gruppen-Pass als Block); "Schule" steht also noch auf /preise, Duo/Schularbeits-Pass/Team gibt es nicht.
- Einzelne Schulseiten (z. B. /schule/...) sind in keinem Menü oder Footer verlinkt; /schulen (Suche mit Filter-Chips BRG, HAK, HTL, Wien) war die einzige Schul-Übersicht. Unbekannte Einzelwort-Pfade (z. B. /gibt-es-nicht) leiten per 307 auf eine Schul-Anmeldeseite ("Sacré Coeur") weiter, siehe Auffälligkeiten.

### 5c /faq vs. /hilfe
- Überschneidung im Thema, nicht in den Einzelantworten. /faq: 10 Fragen in 3 Themen (Allgemein 5, Preise 3, Datenschutz & Schulen 2); Volltext in faq-aufgeklappt.txt. /hilfe: 25+ Anleitungen in 6 Themen (Erste Schritte & Konto, Lernen, Üben & Prüfungen, KI-Tutor, Abgaben, Gruppen & Freund:innen), getrennt nach Schüler:innen/Lehrkräfte.
- FAQ: Was ist Prepped? / Welche Dateien kann ich hochladen? / Macht die KI meine Hausübung für mich? / Brauche ich eine App aus dem Store? / Funktioniert das auch für die Matura? / Ist Prepped wirklich gratis? / Unterschied Gratis und Plus? / Was ist der Gruppen-Pass? / Was passiert mit meinen Daten? / Was bekommt eine Schule?
- Hilfe-Themen: Registrieren und anmelden, Prepped als App, Passkey, Zwei-Faktor, Code per Mail, Mein Konto, Lernstoff finden, Podcast, Formelsammlung, Postfach, Prüfungen und Lernplan, Übungssets, Fehlerheft, Matura-Training, Kalender-Abo, Tutor fragen, Erklär's mir, Tipps/Foto der Rechnung, Schreibaufgabe, Abgaben (3), Gruppen (6).
- Überschneidungen: "Brauche ich eine App aus dem Store?" (FAQ) = "Prepped als App" (Hilfe, "ohne App-Store"); "Welche Dateien kann ich hochladen?" / "Funktioniert das auch für die Matura?" = Lernstoff/Matura-Training; "Macht die KI meine Hausübung" = Tutor-Anleitungen; "Gruppen-Pass" steht in FAQ, in /hilfe ("Freund:innen einladen und Gruppen-Pass"), auf /preise (Block + Kurz-und-ehrlich + Tabelle) viermal. Preise-FAQ ist dreimal dupliziert (/faq, /preise-Akkordeon, /preise-Hero).
- Zusätzlich ist /hilfe-Text teils für Schulkonten formuliert ("Mit dem Code oder Einladungslink deiner Lehrkraft"), /faq für alle. Gegenseitige Verweise existieren (FAQ: "Wie geht das genau? ... Zur Hilfe"; Hilfe: "Allgemeine Fragen zu Preisen und Datenschutz stehen im FAQ"), und /kontakt verweist auf beide. Beide Seiten haben eigene Suche. Zusammenlegung ist naheliegend (ein Hilfe-Center mit Reitern "Fragen" / "Anleitungen").

### 5d "Sponsoring"
- Menü (Kopfzeile): nicht vorhanden. Kopfmenü: Funktionen, So funktioniert's, Preise, Für Schulen, Ratgeber, FAQ.
- Footer (auf allen Seiten, Spalte FÜR WEN): "Firmen & Sponsoring" (Link auf /fuer-firmen). Footer-Treffer in startseite, preise, funktionen, so-funktionierts, fuer-schulen, fuer-eltern, demo, faq, hilfe, notenrechner, schulen, ueber-uns, kontakt, presse, impressum, ratgeber-*.
- Seiten: /fuer-firmen (Titel-h1 "Zusammenarbeit & Sponsoring.", Unterzeile "Ihr wollt Schüler:innen beim Lernen unterstützen? Sprecht uns an.", Abschnitte WEGE/KLARE GRENZEN/ABLAUF; Kontaktformular-Thema "Firmen & Sponsoring"); /kontakt (Auswahl "Worum geht's?" Eintrag "Firmen & Sponsoring" und Zeile "Zusammenarbeit & Sponsoring"); /ueber-uns ("Firmen und Sponsoring", "Eine Schule unterstützen oder zusammenarbeiten: Zusammenarbeit"). Auf der Seite selbst heißt es schon "Zusammenarbeit"; Breadcrumb "prepped / Zusammenarbeit". Footer/Kontakt-Auswahl und Seitenname sind also uneinheitlich (Sponsoring vs. Zusammenarbeit). Das Wort "Kooperationen" kommt nirgends vor.

### 5e "nie Werbung" und Ähnliches
- /ueber-uns: Regel-Karte "Keine Werbung" ("Kein Verkauf von Daten. Server und Datenbank liegen in der EU.") (Zeile 35).
- /fuer-eltern Z. 31: "Es gibt keine Werbung."
- /fuer-firmen Z. 40: Abschnitt "KLARE GRENZEN / Was es bei uns nicht gibt." "Keine Werbung in der App und keine Weitergabe von Daten ... auch nicht an Sponsoren."
- /impressum Z. 42: "Keine Werbung, kein Verkauf von Daten."
- /registrieren Z. 19: "Wir verkaufen deine Adresse nicht und schicken keine Werbung."
- /datenschutz Z. 36 und /faq ("Was passiert mit meinen Daten?"): "Keine Werbung, kein Verkauf von Daten."
- Auf /preise, Startseite, /funktionen kommt es nicht vor; "nie" selbst steht nur in Formen wie "Ein Abo startet nie von selbst" (/ueber-uns) und "Dein Name wird dabei nie mitgeschickt" (/faq).

### 5f Social-Links
- Sichtbar: keine, weder Instagram noch TikTok noch LinkedIn, weder im Footer (Spalten PRODUKT, FÜR WEN, HILFE, ÜBER PREPPED, RECHTLICHES + Cookies/Sprache) noch auf /presse (nur E-Mail hallo@prepped.at, "Mail schreiben", Logo-Downloads) noch auf /kontakt (Formular + hallo@prepped.at).
- Unsichtbar: nur im Quelltext der Startseite (JSON-LD Organization sameAs) steht https://www.linkedin.com/company/prepped-at/. Instagram/TikTok nirgends, auch nicht im Quelltext von /presse.

### 5g Menüs/Auswahllisten
Native `<select>` (Betriebssystem-Auswahl):
- /fuer-schulen, Formular: "Du bist" (Lehrkraft, Schulleitung, Administration/IT, Bildungsdirektion / Träger, Schülerin/Schüler, Eltern, Sonstiges). Zusätzlich liegt dort ein eigener Button mit role=listbox ("Lehrkraft"), das Menü wird also doppelt geführt (eigene Optik über nativem Feld).
- /kontakt: "Worum geht's?" (6 Themen).
- /registrieren: "Welche Schulform? optional" (7 Einträge).
- /notenrechner: "Vorlage" (Beispiel A/B/C, Eigener Schlüssel), "Art" (Schularbeit, Test, Mitarbeit, Hausübung), "Note" (1-5).
Eigene Prepped-Menüs:
- Kopfzeile: Farbmodus-Knopf (rund, Tooltip "Farbmodus: wie am Gerät. Klicken zum Wechseln."), Mobil: aufklappbares details/summary "Menü".
- Footer: Sprache als Knopfpaar "Deutsch / English" (kein Dropdown), "Cookies"-Knopf.
- /registrieren: Eingabefeld mit role=combobox (Schul-Suche), eigene Optik.
- Akkordeons (details/summary) in FAQ, /preise, /fuer-schulen. Filter-Chips auf /schulen und /ratgeber.
Code-Fundstellen: nicht Gegenstand dieses Render-Laufs (nur Live-Ansicht), daher nicht ermittelt.

## Text-im-Layout-Auffälligkeiten

| Seite | Was | Beleg |
|---|---|---|
| /preise | Hero enthält Startphase-Hinweis dreimal untereinander: Badge "Startphase läuft bis 30. Jänner 2027", Absatz "Bis 30. Jänner 2027 ist alles gratis", Ticket "STARTPHASE-TICKET ... GÜLTIG BIS 30.1. 2027", dann Gründer-Vorteil nochmal; später wieder in Gründer-Block, Zeitleiste, Tabellenfuß ("Startphase: bis 30.1.2027 ist alles aus Plus gratis") | preise.txt Z. 12-35, 100-126, 249 |
| /preise | Kurz-und-ehrlich-Block wiederholt Hero und Gruppen-Pass-Abschnitt | preise-kurz-und-ehrlich-aufgeklappt.png |
| /preise | Intro-Floskeln: "Alles gratis. Auch Plus." / "Ehrlich und vollständig." / "Gratis reicht für den Alltag." | preise.txt |
| /preise | Plan "Plus": "Preis folgt" und "Plus gratis nutzen" im Button (Button verspricht, Preiskarte zeigt keinen Preis) | preise.txt |
| /preise | Vergleichstabelle hat 4 Spalten, darunter "Schul-Plan" und "Schulen & Träger" (Alex: Schule soll hier nicht stehen) | preise.txt Z. 140-160 |
| Alle Seiten | Soft-404: /gibt-es-nicht und andere unbekannte Einzelpfade antworten 307 und zeigen die Anmeldeseite "Sacré Coeur / Lernen mit prepped / Für Schülerinnen, Schüler und Lehrkräfte: Sacré Coeur." statt einer Fehlerseite; eine echte 404-Seite gibt es nur in Unterpfaden (z. B. /ratgeber/gibtsnicht: "Hier gibt's nichts zum Abhaken.") | 404-desktop.png, 404-echt-desktop.png |
| Startseite | Cookie-Banner verdeckt auf dem Handy etwa ein Drittel des ersten Bildschirms samt Hero-Text; langer Text ("Ein paar Cookies braucht Prepped ... Unter 14? Dann wähl bitte „Nur nötige“") | startseite-cookie-handy-teil1.png, cookie-hinweis.txt |
| Startseite | Hero-Kachel "Daneben? Dann gibt's einen Tipp, keine Lösung." plus drei weitere Mockup-Kacheln mit Mikrotexten (IMG_2041.jpg, "Lösungsformel merken!!") dienen nur als Deko, zählen aber in Wort- und Kartenzahl (1445 Wörter) | startseite.txt Z. 25-60 |
| Startseite | Zwei Einstiegsknöpfe "Finde deine Schule" und "Schule suchen" direkt untereinander; zusätzlich "Erst mal ohne Anmeldung ausprobieren" und am Ende wieder "Ohne Anmeldung ausprobieren" | startseite.txt Z. 9-19, ctaTexts |
| Startseite | Der Anreißer "LERN-TIPP ..." (Ratgeber-Teaser) ist als ganzer Absatz in einem Knopf-/Kartenlink gesetzt (fast 70 Wörter) | messwerte.json startseite.buttonTexts |
| Startseite/Funktionen | 17 bzw. 16 Mini-Badges (Foto, PDF, Word, GoodNotes, Lernseite, Karten, Quiz, Checkliste, Probetest, Note 1-5; Tipp-Modus, Frag mich ab ...) als Chips; teils Dekoration, teils Aufzählung | messwerte.json |
| /funktionen | Intro-Leiste "5 Bereiche, ein Ziel" mit fünf Knöpfen wiederholt die fünf h2-Abschnitte; 23 h3 | funktionen.txt |
| /funktionen | Abschnitt "EHRLICH GESAGT / Was Prepped nicht macht." mit "✕ Keine fertigen Hausübungen" usw. (Negativliste) | funktionen.txt Z. 240 |
| /fuer-schulen | Seite ist mit 7 h2, 13 h3 und 19 Badges (KI-Entwurf, Baukasten mit KI, Abgaben mit 80-%-Regel, Schulseite ...) dicht; Schul-Plan und Schulen & Träger doppelt auf einer Seite UND auf /preise | fuer-schulen.txt Z. 165-260 |
| /fuer-schulen | Kleiner FAQ-Block "Kurz beantwortet. Mehr im FAQ für Schulen." (4 Fragen), obwohl /faq nur 2 Schul-Fragen enthält; "FAQ für Schulen" ist Link auf /faq#schulen, dort gibt es keinen eigenen Abschnitt (Themenfilter "Datenschutz & Schulen") | fuer-schulen.txt, faq.txt |
| /fuer-schulen | Formular doppelt: natives select + eigener Listbox-Button "Lehrkraft" | extra.json |
| /faq | Zähler und Themenliste doppelt: "10 Antworten", Reiter "Alle 10 / Allgemein 5 / Preise 3 ..." und danach nochmal "THEMEN" mit denselben Zahlen; ein Satz "Nichts dabei? Schreib uns." (NOCH OFFEN) plus Hilfe-Center plus Anfrage für Schulen | faq.txt Z. 10-30 |
| /faq | Überschrift "Fragen? Abgehakt." mit Unterzeile "Für dich, für deine Eltern und für deine Schule. Tipp ein Stichwort oder wähl ein Thema." (Tippfehler-Imperativ "Tipp", mundartnah) | faq.txt |
| /hilfe | h1 "Wie geht das?" mit Untertitel; 39 h3 (Anleitungstitel) erscheinen zweimal (Themenkarten und Listen), dazu Block "BELIEBT / Am häufigsten gelesen." (6 Einträge) und "Nichts gefunden? Drei Wege zu einer Antwort." | hilfe.txt Z. 10-200 |
| /hilfe | "Oft gesucht:" mit vier Stichworten (Passwort vergessen, App installieren, Einladungslink, Abgabe abhaken) direkt unter der Suche; Handy-Seite 12.101 px hoch (Desktop 6.315) | messwerte.json |
| /presse | Dünn: 283 Wörter; Boilerplate, Logos (4 Zeilen), Mockup-Screenshots als HTML-Mockups, Pressekontakt. Keine Fakten (Gründung, Zahlen, Gründerperson, Social, Pressemitteilungen, Presse-Zitate) | presse.txt |
| /presse | Logo-Abschnitt "Der Haken im d." (Erklärung des Logos) als Überschrift | presse.txt |
| /kontakt | Kein h2, 195 Wörter; unter dem Formular drei Verweiszeilen (Schulen / FAQ · Hilfe / Mehr über Prepped: Für Eltern · Zusammenarbeit & Sponsoring · Über uns) | kontakt.txt |
| /ueber-uns | "Unsere Regeln." mit vier Karten (Tipps statt Lösungen, Keine Werbung, Kinder geschützt, Ehrlich bei den Kosten): Karten-Raster Überschrift + Satz; "Ehrlich bei den Kosten: Gratis heißt gratis." ist Selbstlob | ueber-uns.txt Z. 30-50 |
| /fuer-firmen | Seitenname uneinheitlich: URL /fuer-firmen, Breadcrumb "Zusammenarbeit", h1 "Zusammenarbeit & Sponsoring.", Footer "Firmen & Sponsoring"; 4 Karten "So kann es aussehen" inkl. "Presse und Medien" (gehört nicht zu Zusammenarbeit) | fuer-firmen.txt |
| /fuer-eltern, /fuer-firmen | wenig Text (559/327 Wörter), aber mehrere Karten mit Überschrift + Satz (7 bzw. 5) | messwerte.json |
| /login | Seite zeigt links ein leeres Glas-Panel (Deko-Karte ohne Text) und "Be prepped." in Transparenz; Passkey-Knopf bricht "Mit Passkey anmelden" zweizeilig, daneben "Face ID, Fingerabdruck" | 404-desktop.png (gleiche Gestaltung) |
| Footer | Der Kopfmenü-Eintrag "Für Schulen" und Footer "Schulen" heißen gleich, führen aber auf /fuer-schulen bzw. in der Footer-Spalte auf dieselbe Seite; Footer enthält zusätzlich "Hilfe/FAQ/Ratgeber" als Spalte HILFE, in Kopfzeile nur FAQ und Ratgeber (Hilfe fehlt oben) | alle .txt |
| Handy | Kein horizontaler Überlauf auf einer der 30 Seiten gemessen (document.scrollWidth <= 390) | messwerte.json (overflow: false überall) |
| Datenschutz | 9.179 Wörter, Handy-Bild 49.869 px (9 Teile); Nutzungsbedingungen 2.089 Wörter | datenschutz-handy-teilN.png |
| Dunkler Modus | Vorhanden (Farbmodus-Knopf, folgt Gerät); Startseite dunkel: Hintergrund rgb(14,15,12) | startseite-dunkel-desktop.png |
