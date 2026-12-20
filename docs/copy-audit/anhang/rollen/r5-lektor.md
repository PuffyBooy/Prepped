# R5 Lektorat (österreichisches Deutsch): Grammatik, Rechtschreibung, Konsistenz

GEPRÜFT: KERN-fuer-rollen.md vollständig gelesen (IDs 2794–10256 öffentlich/Onboarding, 9729–9847 Hinweise, 10257–10369 Tour, 10773–11115 FAQ/Hilfe, 13865–14025 Anmelde-Meldungen). Danach maschinell (Python, Regex, Wortfrequenz- und Edit-Distanz-Suche nach Tippfehlern, pyspellchecker de) über alle deutschen Strings aller Korpusdateien 1–9 (13 289 von 15 241 Inventar-Einträgen; englische Dateien `*englisch*`/`*-en*` und englische `lib@`-Zeilen ausgeschlossen). HTML-Mailgerüste (lib/mail-vorlagen.ts, Markup-Zeilen) und Code-Platzhalter wurden nicht als Text bewertet. Die 9 Ratgeber-Artikel habe ich nur maschinell geprüft, nicht Satz für Satz gelesen.

## Gesamturteil

Sprachlich ist Prepped deutlich sauberer als der Durchschnitt: Ich habe nur eine Handvoll echter Fehler gefunden (Dativ „mit … 3 Lernstapel“, Kongruenz „du (bzw. deine Eltern) … buchst“, „Stati“, ein falsches Komma, Imperativ „Bestätig“). Die Typografie ist bei Anführungszeichen („…“ 814×, keine geraden), Auslassungspunkten (… mit Leerzeichen), Gedankenstrichen, „z. B.“ und „80 %“ durchgehend korrekt, ß/ss fehlerfrei, keine Deutschland-Wörter (kein Abitur, keine Hausaufgabe, Tüte, lecker, Sahne, Treppe, Halbjahr), „Jänner“ und „Hausübung“ sind konsequent. „Klausur“ steht nur im Matura-Kontext, dort ist es der österreichische Fachbegriff (Klausurprüfung); das ist richtig.
Das eigentliche Problem ist **Konsistenz**: Dasselbe Ding hat zwei bis fünf Namen (Konto/Account, Probeschularbeit/Probe-Schularbeit/Probe-SA/Probetest, Freunde/Freund:innen einladen, Zusammenarbeit/Firmen/Sponsoring, widerrufen/zurücknehmen, KI-Erlaubnis/-Einwilligung). Die Hilfe verweist dadurch teils auf Knöpfe, die anders heißen. Ein Fall ist mehr als Stil: **„Hauptschule“** für die Standard-Schule im Konto ist in Österreich ein Schultyp (P1).

## Die 5 häufigsten Muster

1. **Begriffsdoppelungen** (12 Funde, mehrere hundert IDs): ein Konzept, mehrere Wörter.
2. **Gendern uneinheitlich**: öffentlich „Schüler:innen“, im Lehrkraft-/Admin-Bereich 68× generisch „Schüler“, dazu „Lehrer“, „Schülerin/Schüler“, „jede:r“.
3. **Anrede/Perspektive**: Lehrkräfte im Onboarding gesiezt, sonst geduzt; die App spricht einmal als „ich“; Presse wird geduzt, Firmen geihrzt.
4. **Unnötige Bindestriche** (Bestätigungs-Mail, Zustimmungs-Link, Prüf-Versuchen …) neben gleichen Wörtern ohne Bindestrich.
5. **Format-Mischungen**: min/Min., „38 von 48 Punkten“/„38 / 48 Punkte“, Knöpfe groß/klein, „← Zurück“/„Zurück“, „Richtig!“/„Richtig“, gerade Apostrophe bei typografischen Anführungszeichen.

## Wichtigste Empfehlungen

1. „Hauptschule“ im Konto durch „Standardschule“ ersetzen (P1).
2. Ein Glossar mit genau einem Wort pro Konzept anlegen und die Tabelle unten als Schreibrichtlinie übernehmen. Zuerst: Konto, Probeschularbeit/Probetest (fachlich klären), Kooperationen, Freund:innen einladen, Fragen an die Lehrkraft.
3. Lehrkräfte durchgehend duzen; die 24 Sie-Texte in app/erste-seite entfallen.
4. „abschreiben“ nicht für Spracherkennung verwenden, weil Prepped dasselbe Wort als „Schummeln“ benutzt („Kein Abschreiben“).
5. Wiederkehrende Kleintexte (Zurück, Richtig, Fehlermeldungen) zentral ablegen statt pro Seite; die meisten Abweichungen sind Kopien, die auseinandergelaufen sind.

## Stilregeln für die Schreibrichtlinie

| Regel | Entscheidung | Begründung | Häufigkeit heute |
|---|---|---|---|
| Jänner/Januar | **Jänner**, kurz „Jän“ | Österreichische Standardform, amtlich und schulisch üblich; die Datumsfunktionen (de-AT) liefern ohnehin „Jänner“ | Jänner 13, Jän 5, Januar 0, **Jan 1** (8001) |
| Februar/Feber | **Februar**, kurz „Feb“ | „Feber“ ist regional und wirkt altmodisch oder gewollt; Schule, Ministerium und de-AT schreiben „Februar“ | Februar 6, Feb 4, Feber 0 |
| heuer | Nicht verwenden; konkretes Jahr schreiben („2027“) | „heuer“ ist korrektes Österreichisch, aber relative Zeitangaben veralten jedes Jahr; in Ratgebern mit Datum unbrauchbar | 0 |
| Schularbeit | **Schularbeit**; „SA“ nur in engen Mockups/Kalenderzellen | Österreichischer Begriff; „SA“ kennen Schüler:innen, Eltern nicht | Schularbeit 219, SA 14 |
| Probeschularbeit | **Probeschularbeit** (zusammen) | Zweigliedriges Kompositum; Mehrheit und Pfadname | Probeschularbeit 30, Probe-Schularbeit 21, Probe-SA 1 |
| Probematura | **Probematura**, Plural **Probematuren** | Analog zu Probeschularbeit; Plural von Matura = Maturen | Probe-Matura 16, Probe-Maturen 3, Probe-Maturas 1 |
| Probetest vs. Probeschularbeit | Fachlich definieren, dann beide konsequent (oder einen streichen) | Heute nicht erkennbar, ob verschiedene Funktionen | Probetest 100, Probeschularbeit 51, Prüfungsmodus 17 |
| E-Mail/Mail | Formulare und Labels: **E-Mail, E-Mail-Adresse**; Fließtext: „Mail“ erlaubt; **nie** „Email“, „eMail“ | Duden-Schreibung; „Mail“ ist im Alltag üblich | E-Mail 190, Mail 353, E-Mail-Adresse 75, Mail-Adresse 6, Email 2 (nur Matura-Textsorte, korrekt) |
| KI-Komposita | **KI-Tutor, KI-Funktionen** (Bindestrich nach Abkürzung) | Pflicht-Bindestrich bei Abkürzung + Wort | KI-Tutor 86, korrekt |
| Bindestrich sonst | Zusammen schreiben (Bestätigungsmail, Maturaaufgaben); Bindestrich nur bei Produktnamen (Gruppen-Pass, Schul-Plan, Gratis-Plan, Schularbeits-Pass), Abkürzungen, Ziffern und echten Ungetümen | Amtliche Regel § 45; Bindestrich-Dauereinsatz wirkt wie übersetztes Englisch | ca. 20 unnötige Fälle; Lernseite immer zusammen (235×, kein „Lern-Seite“) |
| Gendern | **Doppelpunkt** (Schüler:innen, Lehrer:in nur wenn nötig); bevorzugt neutrale Wörter (Lehrkraft, Klasse, alle); kein Sternchen, kein Binnen-I, kein „jede:r“ | Bestehende Mehrheit, öffentlich etabliert; Pronomen mit Zeichen sind schwer lesbar | Schüler:innen 89, Schüler:in 22, Freund:innen 16; generisch „Schüler“ 68 (v. a. Lehrkraft/Admin); Paarform 2; jede:r 4; * 0 |
| Lehrkraft/Lehrer | **Lehrkraft/Lehrkräfte** | Neutral, Mehrheit | Lehrkraft 337, Lehrer 8 |
| Anrede | **Du** für Schüler:innen und Lehrkräfte; **Sie** für Eltern, Presse, Kooperationspartner | Markenstimme Du; Erwachsene außerhalb der Zielgruppe erwarten Sie | Sie: Eltern-Seiten/Mails ~45 (korrekt), Lehrkraft-Onboarding 24 (abweichend); Presse du, Firmen ihr |
| Erzählerstimme | App spricht nie als „ich“; Handelnde: „Prepped“ oder „die KI“; Tutor ist „Mia“ nur im Chat | Eine Persona-Entscheidung, nicht zwei | „ich“-App: 5 Texte (erste-seite) |
| Konto/Account | **Konto** | Deutsch, Menüname „Mein Konto“ | Konto 201, Account 68 |
| Anführungszeichen | **„…“** (deutsch), innen **‚…‘**; keine "…", »…«, “…” | Österreichischer Standard; bereits durchgehend umgesetzt | „…“ 814, gerade 0 im sichtbaren Text, » 2 (nur Mail-Aufzählungszeichen) |
| UI-Namen im Text | In „…“, Pfade „Mein Konto“ → „Alter und Eltern“ | Bereichsnamen wie „Heute“, „Lernen“ sind sonst nicht als Name erkennbar | „Mein Konto“ 26 mit, 6 ohne; „Heute“ 1 mit, 5 ohne |
| Apostroph | **’** (U+2019): geht’s, gibt’s, Erklär’s | Passt zu typografischen Anführungszeichen; Apostroph bei -’s ist korrekt und bleibt | ' 87 Texte, ’ 0 |
| Auslassungspunkte | Ein Zeichen **…**, mit Leerzeichen davor bei Wortauslassung/Ladezustand („Wird gesendet …“) | Bereits so umgesetzt | … 261 (252 mit Leerzeichen), „...“ 0 |
| Gedankenstrich | **–** mit Leerzeichen; sparsam (lieber Punkt) | Typografisch korrekt; Häufung ist ein KI-Muster | „ – “ 741, „—“ 0, „ - “ 0 |
| Bis-Strich | **–** ohne Leerzeichen (3–30 Zeichen, 1–5); Ausnahme: Eingabesyntax „2.16a-d“ | Duden | 45 korrekt, 6 Bindestrich nur in Eingabebeispielen |
| Abkürzungen | **z. B., bzw., ca.** mit Leerzeichen; „bzw.“ in Schülertexten meiden | Duden; „bzw.“ ist Amtsdeutsch | z. B. 176, z.B. 0; bzw. 36 |
| Prozent | **80 %** (Leerzeichen), Komposita **80-%-Regel** | Duden/ÖNORM | korrekt bis auf CSS |
| Datum | **5. Jänner 2027**; kurz **5.1.** bzw. **Di 24.11.** ohne führende Null; nie „01.02.2027“, nie ISO im Text | Österreichische Schreibweise; Datumsfunktion liefert „5. Jän. 2027“ | d.m. 8, ausgeschrieben 42, mit Null 0 |
| Uhrzeit | **8:00** bzw. **8:00 Uhr**, ohne führende Null; volle Stunden „17 Uhr“ | Einheitlich, kurz | 8:00 4, 08:00 Uhr 1 (11309), „20 Uhr“ 3 |
| Dauer | **Min.** und **Std.** | „Std.“ ist gesetzt, „Min.“ passt dazu | min 15, Min. 10 |
| Ergebnisse | **38 von 48 Punkten**, **Schritt 2 von 3**; „/“ nur in engen Zählern ohne Leerzeichen | Vorlesbar, Alex’ Beispiel „8 von 10 richtig“ | „von“ 7, „/“ 8 |
| Euro (Preisideen) | **4,99 €** (Betrag, Leerzeichen, Zeichen); runde Beträge **5 €**, nicht „5,– €“ oder „5,00 €“; „pro Monat“ ausgeschrieben | Duden-Norm; ich bin unsicher, siehe unten | Noch keine Preise; Ratgeber „720 Euro“ (Fließtext, korrekt) |
| Zahlen | Bis zwölf ausschreiben im Fließtext („zehn Leute“, „Zehnjährige“); Ziffern bei Maßen, Limits, Punkten | Duden-Empfehlung | gemischt |
| Knöpfe | Satzanfang-Stil: erstes Wort groß, Rest normal („Kostenlos starten“, „Link kopieren“), kein Punkt, keine Pfeile als Textzeichen | Einheitliches Bild, passt zu einheitlichen Menüs | 14 kleingeschriebene Labels, 6× „← Zurück“ |
| Überschriften | Satzanfang-Stil, kein Titel-Stil („Häufige Fragen von Eltern“, nicht „Häufige Fragen Von Eltern“); Punkt nur bei Satz-Überschriften im Marketing | Deutsch kennt keinen Title Case | keine Title-Case-Fehler gefunden |
| Doppelpunkt | Danach groß, wenn ein ganzer Satz folgt | Amtliche Regel § 81 | 1 Fehler (10276) |
| Fehlermeldungen | Du-Imperativ („Bitte gib … an.“), kein Infinitiv | Markenton | Infinitiv 65 (v. a. Admin, auch Kontakt), Imperativ 39 |
| Imperativ | e-los erlaubt (Lad, Schreib, Tipp), **aber** -igen/-eln/-ern/-nen mit e (Bestätige, Öffne) | Duden-Grammatik | „Bestätig“ 2 |
| Feedback | „Richtig.“ / „Nicht ganz.“, ohne „Leider“, ohne Ausrufezeichen | Nüchtern, Alex: „8 von 10 richtig“ statt „Fantastisch!“ | Richtig! 10, Richtig 4, 4 Fehler-Varianten |
| Versalien | Keine Hervorhebung durch GROSSBUCHSTABEN | Wirkt wie Schreien; Konsequenz im Text benennen | 5 |
| & | Nur in kurzen Menülabels; in Überschriften und Text „und“ | Ruhiger, einheitlich | & 76 |
| nochmal | **nochmal** in der App, **noch einmal** in Eltern- und Rechtstexten | Duden empfiehlt „noch mal“, „nochmal“ ist zulässig und hier Mehrheit | nochmal 175, noch einmal 16, noch mal 0 |
| gratis/kostenlos | **gratis** (auch im Haupt-Knopf „Gratis starten“) | Planname „Gratis“; österreichisch alltagssprachlich | gratis 83, kostenlos 55 |
| Hausübung | **Hausübung**, kurz **HÜ** nur in Mockups | Österreichisch | Hausübung 33, HÜ 8, Hausaufgabe 0 |
| Deutschland-Wörter | Nicht verwenden (Abitur, Klausur außerhalb Matura, Hausaufgabe, Halbjahr, Tüte, lecker, Sahne, Treppe, Grundschule) | Zielgruppe Österreich | 0 Treffer; Matura-„Klausur“ ist korrekt |
| Hauptschule | Nicht als „Standard-Schule“ verwenden | In AT ein Schultyp | 6 (Fehlbelegung) |

## Was mich an meiner Sicht unsicher macht

- **Euro-Schreibung:** Duden und deutsche Norm setzen „4,99 €“; im österreichischen Handel ist „€ 4,99“ sehr verbreitet. Beides ist vertretbar, wichtig ist nur eine Form. Ich habe die Norm empfohlen, ein Blick auf Preisseiten österreichischer Apps könnte das kippen.
- **Februar statt Feber** ist eine Abwägung (Feber ist österreichisch korrekt). Ich halte ihn bei 13- bis 19-Jährigen für ungewohnt.
- **Sie für Presse und Firmen** widerspricht der reinen Du-Linie der Marke; wenn Alex bewusst alle duzen will, ist das eine legitime Markenentscheidung.
- **„Standardschule“** ist eine nüchterne Lösung; ein schöneres Wort habe ich nicht gefunden.
- Die Tippfehlersuche lief über Wortfrequenz, Edit-Distanz und ein deutsches Wörterbuch. Fehler in zusammengesetzten Fachwörtern oder Kommafehler in langen Ratgebersätzen kann sie übersehen.
- Probetest vs. Probeschularbeit kann ich sprachlich nicht entscheiden, weil ich die Funktionen nicht im Produkt nachvollzogen habe.

**Hinweis für die Zusammenführung:** Viele Funde sind Konsistenzgruppen mit vielen IDs (z. B. Account 56, Schüler 68, Apostroph 87). Rollen, die einzelne dieser Texte inhaltlich umschreiben oder löschen, haben Vorrang. Meine Gruppen gelten dann für die Texte, die übrig bleiben.
