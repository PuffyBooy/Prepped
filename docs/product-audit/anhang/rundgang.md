# Prepped – Rundgang durch die angemeldete App (Erstnutzer-Sicht)

Stand: 16.12.2026, lokale Instanz `http://localhost:3000` (`next dev`). Dieses Dokument enthält **nur Beobachtungen**, keine Empfehlungen.
Kennzeichnung: **[gem.]** = mit Playwright gemessen (ms zwischen Aktion und sichtbarem Ergebnis, Seiten vorher vorgewärmt), **[gesch.]** = geschätzt/abgeleitet, **[Code]** = aus dem Quellcode gelesen, nicht im Browser gesehen, **[n. z.]** = nicht zugänglich/nicht prüfbar.

Screenshots: `/home/user/audit-work/shots/app/` (Desktop 1440×900 und iPhone 13, jeweils sichtbarer Bereich, bei langen Seiten zusätzlich `-full.png`).
Rohtexte je Seite (Fließtext, alle sichtbaren Knöpfe, Links, Eingabefelder): `/home/user/audit-work/texte/<name>.txt` – gleicher Name wie der Screenshot.
Skripte: `/home/user/audit-work/skripte/` (Logs `log-*.txt`).

---

## 0 Testumgebung & Einschränkungen

| Punkt | Beobachtung |
|---|---|
| Server | `next dev`, also Entwicklungsmodus. Alle Seiten wurden vorgewärmt (`skripte/aufwaermen.js`, Log `log-aufwaermen.txt`). Warme Seitenaufrufe lagen bei **600–2 500 ms [gem.]**; das ist Dev-Modus und kein Produktionswert. |
| KI | Mock-Server (`tests/e2e/mock.js`). Antworten sind Testtexte mit Kennungen wie „P75“, „P109“, „P37“ und passen inhaltlich **nicht** zum Upload (aus Biologie-Heftfotos entsteht z. B. „Lineare Funktionen“ / „Integralrechnung“; aus einem Geschichte-PDF „Mathematik: Kurvendiskussion“). Inhalt wird hier nicht bewertet. Die KI-Zeiten (2–10 s) sind Mock-Zeiten und **nicht** repräsentativ für echte Generierung. |
| Upload-Zeiten | localhost ohne Netzwerkdrosselung → Upload-Zeiten (≈ 200–300 ms für 3 Fotos) sind nicht repräsentativ für Mobilfunk. |
| Mails | Mock-SMTP (`tests/e2e/mails.log`), Codes daraus gelesen. |
| Feature-Schalter | wie Produktion: alles „fertig“, `schulform` = aus, Bezahlen nicht vorhanden („Preis folgt“, „Bald verfügbar“). Startphase: „Plus gratis bis 31.8.2027“ – alle Plus-Funktionen sind offen. |
| Browser-Sprache | Chromium headless meldet native Formular-Validierung auf Englisch („Please fill out this field.“). Bei deutschem Browser stünde dort der deutsche Browsertext. Native Validierungs-Blasen erscheinen nicht auf Screenshots – sie sind im Text dokumentiert. |
| Dev-Overlay | Unten links ist auf allen Screenshots das Next.js-Dev-Symbol „N“ zu sehen, einmal mit „1 Issue“ (direkt nach Registrierung, `s1-09…png`). Nicht reproduzierbar, kein Konsolenfehler beim zweiten Aufruf. Kein Produktfehler-Nachweis. |
| Testkonten | Neu angelegt: `leo.bio14` (14, Desktop), `mia.handy14` (14, Handy), `tim.unter14` (unter 14, Eltern-Mail), `sara.17` (Szenario 2), `nora.neu` / `nora.handy` (Szenario 4/8). Achtung: Das Registrierskript hat bei allen außer `tim` als Vorname „Leo“, Nachname „Test“ eingetragen – darum steht in Screenshots „Guten Abend, Leo.“ bzw. „LT Leo“ auch bei `sara.17` und `nora.*`. Bestehend: `schueler.a` (Anzeigename „Anna“, in Klasse 9a). |
| DB-Eingriffe (nur lokal) | `rate_limit` / `login_fehlversuch` geleert (mehrere Registrierungen hintereinander); `user.tour_gesehen_am` für `nora.*` auf NULL gesetzt (Tour nochmal); Szenario 6: Zeitstempel von `schueler.a` in `seitenaufruf`, `fehlerheft`, `uebungs_versuch`, `uebungsset`, `tutor_chat` um 7 Tage zurückgesetzt. |
| Mock gestoppt | Für Szenario 7 Mock-Prozess (PID 628) beendet und danach wieder gestartet (`/tmp/aud/mock.log`, Port 4010 antwortet wieder mit 200). |
| Nicht geprüft [n. z.] | Echte KI-Qualität; echte Netzwerk-/Generierungsdauer; Google/Apple-Login (keine Anbieter konfiguriert, Knöpfe nicht sichtbar); Eltern-Bestätigungsseite durch Eltern geklickt; Bezahlung; Push/Offline/App-Installation; Lehrkraft-Sicht; HEIC/Word-Uploads; Vorprüfung „abgelehnt“ (Mock lehnt nie ab). |

---

## 1 App-Sitemap (Rolle Schüler:in, angemeldet)

### 1.1 Hauptnavigation

**Desktop (Kopfzeile):** `Heute` · `Lernen ▾` · **`+ Hochladen`** (hervorgehoben) · `Gruppen ▾` · `Tutor` · Suche „Suchen … Strg K“ · Glocke (Postfach) · Farbmodus-Knopf · Konto „LT Leo ▾“
**Handy (Leiste unten):** `Heute` · `Lernen` (Blatt) · `+` „Hochladen“ · `Gruppen` (Blatt) · `Tutor`; oben: Logo, Lupe, Glocke, Avatar (Konto-Menü).
Screenshots: `s4-menue-lernen.png`, `s4-menue-gruppen.png`, `s4-menue-konto.png`, `s4-suche-strg-k.png`, `s4-menue-*-handy.png`.

| Menü | Einträge (wörtlich, Desktop) | Ziel | Handy-Kurzname |
|---|---|---|---|
| Lernen ▾ | Alle Fächer | /faecher | Alle Fächer |
| | Prüfungen & Kalender | /pruefungen | Prüfungen |
| | Abgaben | /abgaben | Abgaben |
| | Übungen | /uebungen | Übungen |
| | Fehlerheft | /uebungen/fehlerheft | Fehlerheft |
| | Matura | /uebungen/matura | Matura |
| | Probeschularbeit | /uebungen/probeschularbeit | Probeschularbeit |
| | Notenrechner | /uebungen/notenrechner | Notenrechner |
| | Dranbleiben | /uebungen/dranbleiben | Dranbleiben |
| | Formelsammlung | /formelsammlung | Formelsammlung |
| | Merkzettel | /merkzettel | Merkzettel |
| | Mein Stoff | /hochladen/meins | Mein Stoff |
| Gruppen ▾ – „Zusammen lernen“ | Meine Gruppen („Lerngruppen mit Freund:innen“) | /gruppen | Meine Gruppen |
| | Gruppe gründen („Du lädst die anderen ein“) | /gruppen/neu | Gründen |
| | Mit Code beitreten („Code von Gruppe oder Lehrkraft“) | /gruppen/beitreten | Mit Code |
| Gruppen ▾ – „Schule“ | Meine Klasse (nur wenn genau 1 Klasse) | /g/… | – |
| | Meine Kurse („Fächer mit Stoff & Abgaben der Lehrkraft“) | /kurse | Meine Kurse |
| | Frage an die Lehrkraft (nur mit Lehrkraft) | /fragen | – (bei neuen Konten nicht sichtbar) |
| Konto ▾ (Kopf: „nora.handy · Schüler:in“) | Mein Konto · Meine Chats · Merkzettel · Freunde einladen · Mitgliedschaft · Einstellungen · Hilfe · „Darstellung“ (3 Knöpfe) · Abmelden | /konto, /chats, /merkzettel, /freunde, /konto/plan, /konto/darstellung, /hilfe | identisch |

Merkzettel steht doppelt (Lernen ▾ und Konto ▾).

### 1.2 Nicht im Menü, aber erreichbar (über Kacheln, Links, Tour, Suche)

| Route | gefunden über |
|---|---|
| /uebungen/neu (Neues Übungsset) | Heute „Übung starten“, Heute „Neues Übungsset“, /uebungen |
| /uebungen/probe-matura (+ /[id]) | /uebungen (Kachel „Probe-Matura“), /uebungen/matura |
| /uebungen/fehlerheft/training | nur über Fehlerheft „Training starten“ bzw. Heute „1 Fehler im Training →“, wenn etwas fällig ist |
| /uebungen/erklaeren | /uebungen („Erklär's mir zurück“); Text dort: „Öffne zuerst ein Thema unter Fächer – dort gibt es den Knopf auch.“ |
| /uebungen/simulationen, /uebungen/schritte | /uebungen |
| /wissenslandkarte (+ /[fach]) | /uebungen (Kachel), Fachseite „Wissenslandkarte“ |
| /uebungen/probeschularbeit/[id] | nach „Probeschularbeit erstellen“, Prüfungsseite „⏱ Probeschularbeit“ |
| /pruefungen/eintragen, /pruefungen/[id] | Heute, /pruefungen |
| /hochladen, /hochladen/vorschau/[seite] | „+ Hochladen“, Assistent „Seite ansehen“ |
| /mitschriften („Mitschrift hochladen“, nur Datei teilen) | Heute-Karte „Mitschrift hochladen → Hochladen“, /hochladen „Nur eine Datei teilen, ohne Lernseiten?“ |
| /erste-seite (Assistent „Deine erste Seite“) | Willkommensfenster, Heute-Karte „Deine erste Seite → Weitermachen“; **unter 14: 404** |
| /tutor, /chats | Navigation, Konto ▾ |
| /postfach | Glocke |
| /suche | Strg K / Lupe |
| /freunde | Konto ▾ |
| /wuensche | Fußzeile „Feedback & Wünsche“ |
| /fragen | Gruppen ▾ (nur mit Lehrkraft); direkt aufrufbar auch ohne Lehrkraft |
| /konto/{profil, schule, plan, sicherheit, benachrichtigungen, darstellung, daten} | Konto-Seitenleiste (`/konto/mitgliedschaft` leitet auf `/konto/plan` um) |
| /[fach], /[fach]/[thema], /[fach]/[thema]/{stoff, lernkarten, uebungen, probetest, …} | Lernen ▾ → Alle Fächer |
| /notenrechner (öffentlich), /preise, /hilfe, /so-funktionierts, /funktionen | Fußzeile/Plan-Seite |
| /sprachen | **404** ohne Fach/Thema [gem.] |
| /gruppen/[id], /g/…, /kurse/…, /abgaben/[blattId], /r/[code] | nur mit Gruppe/Klasse/Kurs [n. z. für neue Konten] |

### 1.3 Fenster, Overlays, Touren, Hinweise

| Element | wo | Inhalt (gekürzt) |
|---|---|---|
| Cookie-Banner | erster Besuch, alle Seiten | „Cookies … Unter 14? Dann wähl bitte „Nur nötige“.“ Knöpfe: „Alle erlauben“ / „Nur nötige“ / „Auswählen“ |
| Willkommensfenster | Heute, erster Login (nur ≥ 14) | „Hallo Leo! Bauen wir gleich deine erste Lernseite?“ – „Ja, erste Seite bauen“ (ca. 3 Minuten) / „Nur kurz umschauen“ (Rundgang) / „Später“ |
| App-Tour (12 Schritte Desktop, 13 Handy) | Heute nach „Nur kurz umschauen“, Demo | siehe Szenario 4 |
| Seiten-Touren | /tutor (3 Schritte), /uebungen/matura (3), /uebungen/fehlerheft (1) | z. B. „1 von 3 · Deine Gespräche“ |
| Karte „Deine erste Seite“ | Heute nach „Später“ oder nach Assistent ohne „Fertig“ | „Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite.“ |
| Karte „Prepped als App“ | Heute, Handy | Anleitung Safari „Teilen → Zum Home-Bildschirm“ |
| KI-Einwilligung | /tutor (und Verweis aus /hochladen, /uebungen/schritte, /uebungen/probe-matura) | langer Datenschutztext + Haken „Ich bin mindestens 14 Jahre alt – oder meine Eltern haben … zugestimmt.“ + „Einverstanden, Tutor nutzen“ |
| Feedback-Knopf | unten rechts, alle Seiten | „Feedback“ |
| Suche | Strg K | `s4-suche-strg-k.png` |

---

## 2 Szenario 1 – 14-Jähriger, morgen Bio-Test, drei Heftfotos

Testmaterial: `testmaterial/heft-bio-1-zelle.png`, `heft-bio-2-mitose.png`, `heft-bio-3-fotosynthese.png` (synthetische Heftseiten, linierte Seite, kursive Schrift).
Logs: `skripte/log-s1a-leo.bio14.txt`, `log-s1b-leo.bio14.txt`, `log-s1c-leo.bio14.txt`, `log-s1d-leo.bio14.txt`; Handy identisch mit `mia.handy14` (`…-handy`).

### 2.1 Registrierung (Desktop, Handy gleich)

| # | URL | Aktion | sichtbar | Texte (wörtlich, Auszug) | Klicks | Entsch. | Zeit [gem.] | Screenshot |
|---|---|---|---|---|---|---|---|---|
| 1 | / | Aufruf | Startseite + Cookie-Banner | „Schularbeit am Freitag? Passt.“; Banner: „Ein paar Cookies braucht Prepped … Unter 14? Dann wähl bitte „Nur nötige“.“ | – | – | Laden 1 078–1 397 ms | s1-01-startseite(-handy) |
| 2 | / | „Nur nötige“ | Banner weg | – | 1 | 1 (Cookies) | – | – |
| 3 | /registrieren | „Kostenlos starten“ | Schritt 1/3 | „SCHRITT 1 / 3 · Konto anlegen“; Liste links „Dein Konto · Schule und Klasse · E-Mail bestätigen“; Felder Vorname, Nachname, Benutzername („Zum Anmelden. 3–30 Zeichen …“), E-Mail-Adresse („Für den Anmelde-Code, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wir verkaufen deine Adresse nicht …“), Passwort („Mindestens 8 Zeichen. Anmelden geht später auch ohne Passwort, mit Code per Mail.“); Datenschutz-Absatz; „Weiter“ | 2 | – | 282–865 ms | s1-02-registrieren-schritt1 |
| 4 | /registrieren | „Weiter“ leer | Browser-Blase am ersten Feld | „vorname: Please fill out this field.“ (native Validierung) | – | – | – | s1-03-… |
| 5 | /registrieren | 5 Felder ausfüllen | Benutzername-Prüfung live („✓ frei“) | Pflicht: Vorname, Nachname, Benutzername, E-Mail, Passwort | (5 Eingaben) | – | – | s1-04-… |
| 6 | /registrieren | „Weiter“ | Schritt 2/3 „Schule und Klasse“ | „Schule und Code sind freiwillig, du kannst sie auch später im Konto ergänzen. Nur die Frage zu deinem Alter brauchen wir.“; „Code von Lehrkraft oder Schule – optional“ (Platzhalter „z. B. 7B-MATHE-24“); „Deine Schule – optional · Ohne Schule weiter“; „Schul-Code – falls du einen hast“; „Bist du mindestens 14 Jahre alt? Ja / Nein“ + „Prepped nutzt fast überall KI. Unter 14 brauchst du dafür das OK deiner Eltern. Wir speichern kein Geburtsdatum, nur deine Antwort.“; Kasten „Hinweis zur Statistik“ mit Haken „Verstanden“; „Account anlegen →“, „← Zurück“ | 3 | – | 60–74 ms | s1-05-… |
| 7 | /registrieren | „Account anlegen“ ohne Alter | Browser-Blase | (Radio Pflicht) | – | – | – | s1-06-… |
| 8 | /registrieren | „Ja“ + „Account anlegen“ | Browser-Blase am Haken | „hinweisGelesen: Please check this box if you want to proceed.“ – der Statistik-Haken „Verstanden“ ist **Pflicht**, steht aber optisch als Hinweis-Kasten | 4 | 2 (Alter) | – | – |
| 9 | /registrieren | „Verstanden“ + „Account anlegen“ | – | Pflichtfelder Schritt 2: `mind14`, `hinweisGelesen` | 6 | – | – | – |
| 10 | /registrieren/bestaetigen?weiter=%2F | – | Schritt 3/3 | „Fast geschafft. · Bestätige deine E-Mail · Wir haben dir einen 6-stelligen Code geschickt. · Gesendet an leo.bio14@test.at · Kommt meist in wenigen Sekunden. Keine Mail? Schau im Spam-Ordner nach. · Code · Gültig für 10 Minuten · Neuen Code schicken · Bestätigen → · Später bestätigen“. Kopfzeile der App ist hier schon sichtbar (angemeldet). | – | – | 724–2 375 ms | s1-07-email-bestaetigen |
| 11 | Mail | Code lesen | Willkommens-Mail | „Willkommen · Schön, dass du da bist, leo.bio14. … Ab jetzt gilt: Foto vom Stoff rein, Lernseite raus. … So geht's los: Foto vom Stoff machen / Prüfung eintragen / Den Tutor fragen, wenn's hakt“ (`texte/mail-willkommen-leo.bio14.txt`) | – | – | Mail sofort da | – |
| 12 | / | 6 Ziffern + „Bestätigen“ | Heute mit Willkommensfenster | „Hallo Leo! Bauen wir gleich deine erste Lernseite? …“ | 7 (+6 Ziffern) | – | 104–172 ms | s1-09-erste-seite-nach-registrierung(-handy) |

**Bis Heute: 7 Klicks, 11 Texteingaben (5 Felder + 6 Ziffern), 2 Entscheidungen (Cookies, Alter).** [gem.]

### 2.2 Variante „unter 14“ (`tim.unter14`, Desktop)

| # | URL | Aktion | Beobachtung | Screenshot |
|---|---|---|---|---|
| 1 | /registrieren (Schritt 2) | „Nein“ | Neues Feld „E-Mail deiner Eltern – optional“ (Platzhalter „eltern@beispiel.at“), Hilfe: „Deine Eltern bekommen gleich eine Mail und können mit einem Klick zustimmen. Geht auch später unter „Mein Konto“.“ | s1-30-registrieren-unter14 |
| 2 | / | nach Bestätigung | **Kein** Willkommensfenster. Heute mit „Erste Schritte 0 von 4“. | s1-31-heute-unter14 |
| 3 | Mail an Eltern | – | Betreff „Tim möchte den KI-Tutor nutzen – bitte um Ihre Zustimmung“. Text u. a.: „Weil Tim angegeben hat, noch nicht 14 zu sein, brauchen wir nach dem Datenschutzrecht (DSGVO) Ihre Zustimmung …“, Liste was an die KI geht, „Ohne Zustimmung: Lernseiten, Lernkarten und Gruppen gehen trotzdem.“, Link gilt 14 Tage, Widerrufs-Link (`texte/mail-eltern-unter14.txt`) | – |
| 4 | /erste-seite | direkt aufgerufen | **404** „Hier gibt's nichts zum Abhaken.“ | s1-32-erste-seite-unter14 |
| 5 | /tutor | – | „Kurz noch, bevor du loslegst · Wir haben deinen Eltern am 16. Dez. 2026 eine Mail geschickt (an eltern.tim@test.at). Sobald sie zustimmen, kannst du die KI-Funktionen nutzen. · Erneut senden“ | s1-33-tutor-unter14 |
| 6 | /hochladen | – | Formular sichtbar, dazu: „Deine Eltern haben eine Mail von uns bekommen. Sobald sie zustimmen, kannst du die KI-Funktionen nutzen. Lernseiten, Lernkarten und Gruppen gehen schon jetzt. Mehr unter Mein Konto → Alter und Eltern.“ (Auf dieser Seite werden Lernseiten aber nur von der KI gebaut.) | s1-34-hochladen-unter14 |
| 7 | /uebungen/neu | – | Formular vollständig sichtbar (Fach, Themen, 12 Übungsarten, Schwierigkeit, Anzahl, „Übungsset bauen“) | s1-35-uebungen-neu-unter14 |

Ohne Eltern-Mail-Adresse wurde nicht getestet (Feld ist „optional“).

### 2.3 Kürzester Weg zur beantworteten Übungsfrage (über „Ja, erste Seite bauen“)

| # | URL | Aktion | sichtbar | Texte (wörtlich, Auszug) | Klick # | Entsch. | Zeit [gem.] | Screenshot |
|---|---|---|---|---|---|---|---|---|
| 1 | / | „Ja, erste Seite bauen“ | Assistent 1/5 | „Deine erste Seite · 1 von 5 · Später · Für welches Fach? · Die Seite ist erst nur für dich. Teilen kannst du sie später.“ Chips: „Chemie · Biologie · Latein · Mathematik · Weiß ich nicht – KI erkennt es“ | 1 | Willkommen (3 Optionen) | 354–640 ms | s1-10-erste-seite-fach |
| 2 | /erste-seite | „Biologie“, „Weiter“ | 2/5 | „Woraus soll ich bauen? · Nimm etwas aus dem Unterricht: ein Foto vom Heft, ein Arbeitsblatt oder kopierten Text.“ Haken „Ich darf diese Unterlagen hochladen. Nur Schulstoff und keine Fotos von Personen. Eine KI prüft die Dateien zuerst.“ Kacheln „Foto oder Datei – Heft, Mitschrift, Arbeitsblatt, PDF“ / „Text einfügen – Aus einer Mail, einem Dokument …“; „Fotos werden ohne Standort-Daten gespeichert.“ Dateiauswahl ist vor dem Haken gesperrt. | 2–3 | Fach | – | s1-11-erste-seite-stoff |
| 3 | /erste-seite | Haken, „Foto oder Datei“, 3 Fotos | **Fehler pro Datei** | „heft-bio-1-zelle.jpg: Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ (×3). Server antwortet 403. „Weiter“ bleibt gesperrt. Kein Link zum Tutor in der Meldung. Dateinamen werden von .png zu .jpg umbenannt angezeigt. | 4–5 | Foto/Text | ≈ 4 s bis Meldung (Skript-Wartezeit) | **s1-12-erste-seite-upload-fehler-ki-zustimmung(-handy)** |
| 4 | /tutor | Navigation „Tutor“ | Tutor + Seiten-Tour + Einwilligung | Tour „1 von 3 · Deine Gespräche“; Einwilligungstext (Anthropic PBC, USA; ElevenLabs; 30 Tage; Widerruf unter „Mein Konto“); Knopf „Einverstanden, Tutor nutzen“ ist ohne Haken gesperrt | 6 | – | 1 611–1 840 ms | s1-13-tutor-ki-hinweis |
| 5 | /tutor | „Überspringen“, Haken, „Einverstanden, Tutor nutzen“ | Tutor frei | – | 7–9 | – | 372–374 ms | s1-14-tutor-nach-zustimmung |
| 6 | / | „Heute“ | Willkommensfenster **erscheint wieder** | gleicher Text wie zuvor | 10 | – | – | s1-15-heute-nach-zustimmung |
| 7 | /erste-seite | „Ja, erste Seite bauen“ | Assistent **wieder bei 1 von 5** (Fach nicht gemerkt) | – | 11 | – | – | – |
| 8 | /erste-seite | Biologie, Weiter, Haken, 3 Fotos | Upload ok | „heft-bio-1-zelle.jpg: ✓ ist da“ (×3) | 12–15 | – | Upload bis „ist da“ 275–293 ms (localhost) | s1-16-erste-seite-dateien-da |
| 9 | /erste-seite | „Weiter“ | 3/5 | „Lernst du für etwas Bestimmtes? · Freiwillig. Wenn du ein Datum sagst, trage ich die Prüfung gleich ein und Heute zählt runter.“ Chips „Schularbeit · Test · Stundenwiederholung · Mündliche Prüfung · Einfach so“; nach Wahl: „Datum“, „Uhrzeit (freiwillig)“, „Jetzt bauen“ | 16 | Wofür | – | s1-17-erste-seite-wofuer |
| 10 | /erste-seite | „Test“, Datum morgen | – | Der Haken „Bevor ich baue – Ich weiß, dass Prepped dafür eine KI nutzt …“ erscheint **nicht mehr** (Einwilligung liegt vor) | 17–18 | Datum | – | s1-18-…-test-morgen |
| 11 | /erste-seite | „Jetzt bauen“ | 4/5 Bau | „Ich baue deine Seite … · Stoff lesen und prüfen · Themen planen · Lernseite schreiben · Lernkarten machen · Während du wartest · 1 von 4 · Hier landet deine Seite · Unter Lernen findest du alle Fächer … · Nächster Tipp · Du kannst die App auch schließen. Auf Heute siehst du, wenn die Seite fertig ist.“ nach 6 s „1 von 3 Seiten fertig“ | 19 | – | Bau bis „fertig“ **10 163–10 186 ms (Mock)** | s1-19-erste-seite-bau-1…3 |
| 12 | /erste-seite | – | 5/5 fertig | „Deine erste Seite steht! · Schau sie dir an und dreh gleich die ersten Lernkarten um. · Seite ansehen: Integralrechnung · Zur Startseite · Noch eine Seite bauen“ („Zur Startseite“ schließt den Assistenten ab; wer stattdessen „Seite ansehen“ nimmt, behält auf Heute die Karte „Deine erste Seite … Weitermachen“, siehe 2.4) | – | – | – | s1-20-erste-seite-fertig |
| 13 | /hochladen/vorschau/534 | „Seite ansehen“ | Lernseite (Vorschau) | „← Lernseiten bauen · VORSCHAU · [Titel] · Von einer KI erstellt – kann Fehler enthalten. Vergleich die Seite mit deinen Unterlagen.“ Blöcke: Text, Merke-Kasten, „Begriffe · Karte 1 von 2 · VORDERSEITE · ZUM UMDREHEN TIPPEN“, „Kurz-Check“ (A/B/C + „Auswerten“), „Übungen“ (+ „Lösung anzeigen“). Titel der Vorschau („Lineare Funktionen“) ≠ Knopftext („Integralrechnung“) – Mock. | 20 | – | 1 522–4 443 ms | s1-21-lernseite-aus-heft |
| 14 | Vorschau | Karte antippen | Rückseite | „RÜCKSEITE · ZUM UMDREHEN TIPPEN“ | – | – | sofort (< 450 ms inkl. 400 ms Skriptpause) | s1-22-lernkarte-umgedreht |
| 15 | Vorschau | Antwort „B“ + „Auswerten“ | **erste beantwortete Übungsfrage** | grün markiert, Erklärung, „1 von 1 richtig · Nochmal“ | 21–22 | – | < 660 ms (inkl. 600 ms Pause) | **s1-23-kurz-check-ausgewertet(-handy)** |

**Ergebnis Szenario 1 [gem.]:** Ab Startseite **29 Klicks** (7 Registrierung + 22 App), **11 + 1 Texteingaben** (Formular, Code, Datum), **6 Entscheidungen** (Cookies, Alter, Willkommensfenster, Fach, Foto/Text, Wofür + Datum).
Davon entfallen **10 Klicks** auf den Umweg wegen der KI-Einwilligung (Tutor, Tour überspringen, Haken, Einverstanden, Heute, erneut Assistent, erneut Fach/Weiter/Haken/Foto). Ohne diesen Umweg wären es 19 Klicks [gesch.]. Ohne Netz-/KI-Wartezeit lag die reine Bedienzeit im Skript bei < 1 min; die echte KI-Bauzeit ist [n. z.] (Code: Opus-Modell für Seitenbau, siehe Abschnitt 10).

### 2.4 Nach dem ersten Bau (Desktop)

| Seite | Beobachtung | Screenshot |
|---|---|---|
| Heute | „Nächste Prüfung: Test in Biologie. Morgen.“, Countdown „1 Tag · Test · Biologie · 17. Dez. 2026 · Flächen unter Kurven, Integralrechnung · Zur Prüfung“. **Gleichzeitig** Karte „Deine erste Seite · Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite. · Weitermachen“ (obwohl die Seite fertig ist). „Erste Schritte 2 von 4“: „Mitschrift hochladen (erledigt)“, „Prüfung eintragen (erledigt)“, „Erste Übung machen“ **nicht** erledigt (obwohl der Kurz-Check beantwortet wurde). „Weiterlernen · Noch nichts angefangen · Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.“ (die selbst gebaute Seite zählt nicht). „Bereit für die Tests · Test · 17.12. · 0 %“. | s1-25-heute-nach-erster-seite(-handy)(-full) |
| Mein Stoff | Zwei Themen (Mock baut 2): „Flächen unter Kurven · Nur für dich · Löschen · Biologie · 2 Seiten · für Test · Mit der Klasse teilen geht, sobald du in einer Klasse bist. · Prüfung: Test am 17. Dez. 2026“ | s1-26-mein-stoff |
| Prüfungen | Test Biologie 17.12. eingetragen | s1-27-… |
| Fächer | eigene Themen im Fach Biologie | s1-28-… |

Handy (Heute, fullPage): Die feste Unterleiste erscheint im fullPage-Screenshot mitten im Bild (Artefakt der Aufnahme, nicht der Seite).

---

## 3 Szenario 2 – 17-Jährige, längeres PDF, Schularbeit

Testmaterial: `testmaterial/geschichte-skriptum-10-seiten.pdf` (10 Seiten, Geschichte 7. Klasse). Konto `sara.17` (Desktop). Logs `log-s2a…s2h.txt`.

| # | URL | Aktion | sichtbar | Texte (wörtlich, Auszug) | Klicks | Entsch. | Zeit [gem.] | Screenshot |
|---|---|---|---|---|---|---|---|---|
| 1 | / | „Später“ im Willkommensfenster | Heute | – | 1 | 1 | – | s2-01-heute-nach-spaeter |
| 2 | /hochladen | „+ Hochladen“ | Formular „Lernseiten bauen“ | Kicker „HOCHLADEN“; Lead „Lade Fotos vom Heft … Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie …“; Kasten „Bevor du hochlädst“ (4 Regeln, u. a. „Die Lernseiten erstellt eine KI und niemand prüft sie vorher … Nutzung auf eigene Verantwortung“); **„Bitte stimme zuerst im Tutor dem Hinweis zur KI zu. Zum Tutor“**; „Wofür baust du?“ Auswahl: „Nur für mich – die KI erkennt das Fach · Chemie · Biologie · Latein · Mathematik“ (**kein Fach Geschichte**); „Wofür? (z. B. Hausübung, Wiederholung) optional“; „Für eine Prüfung? Gleich als eigene Prüfung eintragen – Dafür oben ein Fach wählen.“; „0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus – Startphase: Plus gratis bis 31.8.2027, Probetest Plus …“; Haken „Das sind meine eigenen Unterlagen …“; „Fotos, PDFs, Word, PowerPoint, GoodNotes, Code · Dateien wählen · Noch keine Datei gewählt“; „Oder Stoff als Text einfügen“; „Hinweis für die KI optional“; Haken „Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)“; Knopf „Lernseiten bauen“ | 2 | – | 301 ms | s2-02-hochladen-formular |
| 3 | /tutor | „Zum Tutor“ → Tour überspringen → Haken → Einverstanden | Tutor | (wie Szenario 1). Danach **kein automatischer Rückweg** zu /hochladen; Rückweg über „+ Hochladen“ | 3–7 | – | – | – |
| 4 | /hochladen | Haken eigene Unterlagen, PDF wählen | Datei „✓“ | „geschichte-skriptum-10-seiten.pdf: ✓“ | 8–9 | Ziel: „Nur für mich – KI erkennt Fach“ (Geschichte nicht wählbar) | Upload 194 ms (localhost) | s2-03-hochladen-pdf-bereit |
| 5 | /hochladen | „Wofür“: „Schularbeit Geschichte“ | Prüfungs-Haken **gesperrt** (ohne Fach) | „Dafür oben ein Fach wählen.“ | – | – | – | – |
| 6 | /hochladen | „Lernseiten bauen“ | Liste „Zuletzt“ mit Klär-Chat | „Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.“; Karte „Fach erkennt die KI · für Schularbeit Geschichte · nur für dich · Die KI liest und denkt …“; „Deine Antwort (Strg+Enter sendet) · Senden“; „Vorschlag · Noch kein Vorschlag – die KI liest gerade das Material.“; „Jetzt bauen · Abbrechen“ | 10 | – | – | s2-04-bau-zustand-1 |
| 7 | /hochladen | warten | „Wartet auf deine Antwort“ | KI-Nachricht + Rückfrage (Mock: „Ich sehe Mathematik: Kurvendiskussion. Soll ich auch einen Probetest bauen?“), Vorschlag mit Thema, Fach, „Seiten: Stoff-Zusammenfassung“, „Dateien: …“ | – | – | **8 081 ms (Mock)** | s2-04-bau-zustand-3 |
| 8 | /hochladen | Antwort tippen, „Senden“ | neue KI-Antwort | – | 11 | 1 (Antwort) | 5 282 ms (Mock) | s2-05-klaer-antwort |
| 9 | /hochladen | „Jetzt bauen“ | „Die KI liest das Material …“ → „Erledigt“ | Thema mit Status „freigegeben“, „Lineare Funktionen · ✓ fertig“ | 12 | – | ≈ 6 100 ms (Mock) | s2-06-bau-1/2, s2-07-bau-fertig |
| 10 | /pruefungen/eintragen | Formular | „Prüfung eintragen · Dann zählt Heute runter und der Tutor weiß, was drankommt.“ Felder: Fach (Auswahl „Fach wählen … · Biologie · Chemie · Mathematik“ – **ohne Latein und ohne Geschichte**), Art („Schularbeit · Test · Stundenwiederholung · Mündliche Prüfung · Sonstiges“), Titel, Datum, „Notiz (optional)“, „Nur für dich – deine Lehrkraft und andere sehen sie nicht.“, „Eintragen“. HTML-Pflicht: nur Titel, Datum. | – | – | – | s2-11-pruefung-eintragen |
| 11 | /pruefungen/eintragen | ohne Fach „Eintragen“ | Meldung | **„Bitte ein Fach wählen.“** (Fach ist faktisch Pflicht, nicht als Pflicht markiert) | – | – | – | s2-12a-pruefung-ohne-fach |
| 12 | /pruefungen/eintragen | danach Fach „Mathematik“ wählen, „Eintragen“ | Feld „Was kommt dran? (optional – daraus wird deine Checkliste)“ erscheint; Meldung bleibt stehen, **keine Weiterleitung** innerhalb 8 s | „Bitte ein Fach wählen.“ | – | – | > 8 000 ms ohne Ergebnis | s2-12-pruefung-eingetragen |
| 13 | /pruefungen/eintragen | neuer Aufruf: zuerst Fach, dann Titel/Datum, „Eintragen“ | Detailseite | Weiterleitung auf /pruefungen/630 | – | – | **7 081 ms** | – |
| 14 | /pruefungen/630 | – | Detail | „Schularbeit · Nur für dich · Mathematik · Schularbeit Geschichte · 26. Dez. 2026 · in 10 Tagen · Ändern · Löschen · Das kommt dran · Noch keine Themen · Wähl aus, was drankommt – dann gibt's hier eine Checkliste zum Lernen. · Themen wählen“ | – | – | – | s2-13-pruefung-detail |
| 15 | /pruefungen/eintragen?id=630 | „Themen wählen“ → 2 Haken → „Speichern“ | Detail mit Checkliste und Lernplan | „🎯 Übungsset für diese Prüfung · ⏱ Probeschularbeit · 🗓 Lernplan bis dahin“; „Noch 3 Punkte, dann bist du prepped.“; „📅 Lernplan: heute 1 Punkt (markiert), dann bist du bis zum Vortag fertig und hast einen Tag zum Wiederholen.“; „Deine Checkliste … 0/3 … heute · als Nächstes … öffnen“; **„Abhaken wird nur auf diesem Gerät gespeichert.“** | +3 | 1 | ≈ 2 500 ms | s2-18-themen-waehlen, s2-19-pruefung-mit-themen |
| 16 | / | – | Heute | „Nächste Prüfung: Schularbeit Geschichte in Mathematik. In 10 Tagen.“; „Was kommt bei Schularbeit Geschichte Mathematik dran?“ (Tutor-Vorschlag); weiterhin Karte „Deine erste Seite … Weitermachen“ | – | – | – | s2-14-heute-mit-pruefung |
| 17 | /uebungen/dranbleiben | – | Lernplan | „Lernplan bis zur Prüfung · Wähle eine Prüfung: Prepped verteilt ihre Themen auf die Tage bis dahin. Der letzte Tag ist zum Wiederholen. · Lernplan erstellen“ | – | – | – | s2-21-dranbleiben |
| 18 | /uebungen/probeschularbeit | Prüfung wählen, „Probeschularbeit erstellen“ | Probeschularbeit | Kopf „Probieren, bevor es zählt. BETA“; „Für eine Prüfung aus deinem Kalender (optional)“; Dauer „Kurz 20 min · etwa 4 Aufgaben / Halbe Stunde 30 min · etwa 5 / Wie echt 50 min · etwa 7“; Notenschlüssel; „Die KI braucht meist 20–60 Sekunden. Die Uhr läuft erst, wenn du auf „Los“ tippst.“ → „BEREIT? 5 Aufgaben · 12 Punkte · 50 min“ → nach „Los“: „⏱ 49:59 · Abgeben · Aufgabe 1 · 2 Punkte …“ | +3 | 2 (Prüfung, Dauer) | 6 085 ms (Mock) | s2-20…s2-24 |

**Ergebnis Szenario 2:** PDF → Lernseiten: 12 Klicks (davon 5 für die KI-Einwilligung im Tutor), 1 Antwort im Klär-Chat. Prüfung eintragen: Fach „Geschichte“ steht weder beim Hochladen noch bei „Prüfung eintragen“ zur Auswahl; Prüfung landete unter „Mathematik“. Lernplan und Probeschularbeit sind über die Prüfungsseite erreichbar („🗓 Lernplan bis dahin“, „⏱ Probeschularbeit“).

---

## 4 Szenario 3 – Erstbesuch per Smartphone ohne Konto

iPhone 13, mit Cookie-Banner. Log `log-s3.txt`, `log-s3b.txt`.

| # | URL | Aktion | sichtbar / Texte | Zeit [gem.] | Screenshot |
|---|---|---|---|---|---|
| 1 | / | Aufruf | Cookie-Banner deckt unteren Teil; Startseite „Schularbeit am Freitag? Passt.“ | 868 ms | s3-01-start-handy-banner, s3-02-start-handy(-full) |
| 2 | /demo | Aufruf | „Ohne Login. Ohne E-Mail. Probier es aus. · Eine fertige Beispielklasse, nur für dich. Klick dich durch. Nach 2 Stunden ist alles wieder weg.“ Wahl „Als Schüler:in / Als Lehrkraft“; **„In der Demo gehen keine Mails raus, der KI-Tutor antwortet nicht und Hochladen ist aus. Alles andere funktioniert wie echt.“**; Kacheln Beispielklasse / Nur für dich / 2 Stunden / Kein Konto; „GEFÜHRTER RUNDGANG · Lieber erst zuschauen? In acht Schritten …“; „Dann mit deinem Stoff. Registrier dich und lad dein erstes Foto hoch. In der Startphase bis 31. August 2027 ist alles gratis. Es startet kein Abo.“ | 2 735 ms | s3-04-demo-handy(-full) |
| 3 | /demo/rundgang | Aufruf | Scroll-Geschichte in 8 Abschnitten (01 Lehrkraft „Prüfung eintragen.“ … 08 „Abgaben · 80 % im Blick.“) – überwiegend Lehrkraft-/Klassen-Ablauf | 2 345 ms | s3-05-demo-rundgang-handy(-full) |
| 4 | /so-funktionierts, /preise, /funktionen | Aufruf | öffentlich lesbar | 2 090–2 450 ms | s3-06…s3-08 |
| 5 | /faecher, /hochladen, /tutor | ohne Konto | Weiterleitung auf **/login** | 306–1 984 ms | s3-09…s3-11 |
| 6 | /demo → „Demo starten als Schüler:in“ | Klick | Heute der Demo-Schülerin „Anna“, Leiste oben „🧪 Demo als Schüler:in · wird in 2 Std. 0 Min. gelöscht · Als Lehrkraft ansehen · Demo beenden“, sofort App-Tour „1 von 12 · Willkommen bei Prepped, Anna!“ | 2 431 ms | s3-12-demo-heute-handy(-full) |
| 7 | /hochladen (Demo) | Unterleiste „+“ ist sichtbar | **404-Seite** „Hier gibt's nichts zum Abhaken.“ | – | s3-13-demo-hochladen-handy |
| 8 | /tutor (Demo) | – | Tutor-Oberfläche + Altersfrage „Bist du mindestens 14 Jahre alt? … Ja, mindestens 14 / Nein, jünger“ (in der Demo antwortet der Tutor laut /demo nicht) | – | s3-14-demo-tutor-handy |
| 9 | /uebungen/neu (Demo) | – | „Neues Übungsset Plus … In der Demo geht das nicht – an eurer Schule schon.“ | – | s3-15-demo-uebungen-neu-handy |
| 10 | /faecher, /pruefungen, /konto, /erste-seite (Demo) | – | Fächer mit Beispielstoff, Prüfungen der Beispielklasse; /erste-seite 404 | – | s3-16…s3-19 |

Ohne Konto: lesbar sind Startseite, Demo, Rundgang, So funktioniert's, Funktionen, Preise, Hilfe, Notenrechner, Ratgeber. Gesperrt (→ Login): alle App-Seiten. In der Demo gesperrt: Hochladen (404), KI-Tutor (antwortet nicht), Übungssets (Hinweis), erste Seite (404).

---

## 5 Szenario 4 – frisch registriert, Onboarding, Tour, Navigation, Leerzustände

Konten `nora.neu` (Desktop), `nora.handy` (Handy). Logs `log-s4a.txt`, `log-s4a-handy.txt`, `log-s4b.txt`, `log-s4b-handy.txt`.

### 5.1 Onboarding-Elemente auf Heute (frisches Konto)

„Guten Abend, Leo. · Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar. · Startphase: Plus gratis bis 31.8.2027“, Willkommensfenster (siehe 1.3), Karte „Wochenziel … 0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.“, „Erste Schritte 0 von 4 erledigt“ mit: *Klasse beitreten* („Code eingeben“ → /gruppen/beitreten), *Mitschrift hochladen* („Foto vom Heft oder ein PDF – daraus übst du später.“ → **/mitschriften**, nicht /hochladen), *Erste Übung machen* („Die KI baut dir ein paar Fragen zu einem Thema.“ → /uebungen/neu), *Prüfung eintragen* → /pruefungen/eintragen; „Frag den Tutor“ mit Eingabe (Platzhalter „z. B. „Stell mir 5 Fragen zu …““) und Chips „Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?“; „Als Nächstes – Noch nichts geplant“; „Weiterlernen – Noch nichts angefangen“; „Üben – Neues Übungsset Plus / Tagesziel 0 % · Serie 0 Tage / Fehlerheft nichts offen“. Handy zusätzlich „Prepped als App“. (`leer-heute.png`, `leer-heute-handy.png`)

Drei Einstiegsangebote existieren parallel: Willkommensfenster (erste Seite / Rundgang / später), „Erste Schritte“ (4 Karten), Heute-Untertitel „Vier kurze Schritte“.

### 5.2 App-Tour („Nur kurz umschauen“) – wörtlich

12 Schritte Desktop, 13 Handy (zusätzlich „Prepped als App“). Alle Schritte bleiben auf `/` (Hervorhebung der Navigation). Screenshots `s4-tour-01…12.png`, `s4-tour-01…13-handy.png`.

1. „Willkommen bei Prepped, Leo! Hier lernst du für Schularbeiten, Tests und die Matura – mit deinem Stoff, Übungen und einem KI-Tutor. In einer Minute zeigen wir dir, wo alles ist.“ (Überspringen / Zeig mir's)
2. „Heute – Deine Startseite: der Countdown bis zur nächsten Prüfung, offene Abgaben und wo du zuletzt gelernt hast.“
3. „Frag den Tutor – Der KI-Tutor kennt den Stoff deiner Fächer und deine Prüfungstermine. Schick ihm ruhig ein Foto aus dem Heft. Für Aktuelles oder Quellen sucht er selbst im Internet.“
4. „Lernen – Alle Fächer mit Lernseiten, Lernkarten, Übungen und Probetests – dazu Prüfungen mit Kalender, deine Abgaben mit freiwilligen Bonus-Beispielen, das Fehlerheft, die Matura, die Formelsammlung und dein Merkzettel.“
5. „NEU · Neu dabei – Diese Funktionen sind ganz neu – probier sie aus:“ + **16 Punkte** (Vokabeltrainer, Probeschularbeit, Notenrechner, Dranbleiben, Mathe zum Mitrechnen, Physik zum Ausprobieren, Chemie zum Anfassen, Programmieren …, SQL üben …, Datenbanken: ER-Diagramm …, Karten …/Begriffsnetze, Bilder zum Antippen …, „Beim Üben denkt Prepped mit …“, „„Heute“ weiß, was gestern war …“, „Klassen-Puls …“).
6. „Hochladen – Mitschrift oder Foto hochladen, Fach oder Lerngruppe wählen – die KI baut dir gleich Lernseiten, Lernkarten und Übungen daraus.“
7. „Gruppen – Deine Klassen und Lerngruppen. Gründe eine Gruppe mit deinen Freund:innen oder tritt mit einem Code bei. In jeder Gruppe gibt's einen gemeinsamen Prüfungskalender und Challenges mit Rangliste.“
8. „Üben – Übungssets aus deinem Stoff, Matura-Training und dein Fehlerheft, das deine typischen Fehler erkennt. Oder erklär ein Thema Mia – sie fragt nach, bis es sitzt. Hier siehst du auch, wie weit du mit deinem Tagesziel bist.“
9. „Postfach – Die Glocke: Einladungen in Gruppen, Antworten und alles, was neu ist.“
10. „Suchen – Mit Strg+K (am Mac ⌘K) findest du jede Seite, jedes Thema und jede Prüfung.“ (auch auf dem Handy so formuliert)
11. „Dein Konto – Hier findest du dein Profil mit eigenem Avatar, deine Tutor-Chats, Freunde einladen und Mitgliedschaft, Einstellungen (hell/dunkel) und Hilfe. Unter „Einstellungen“ kannst du diese Tour nochmal starten.“
12. (Handy: „NEU · Prepped als App – Leg Prepped auf deinen Startbildschirm …“)
13. „Du bist startklar! Viel Erfolg beim Lernen! Antworten auf häufige Fragen findest du unter „Hilfe“ im Konto-Menü.“ Links „Fächer ansehen · Tutor fragen · Freunde einladen“, Knopf „Los geht's“.

Klicks durch die Tour: 12 (Desktop) / 13 (Handy). Die Tour enthält keinen Schritt, der zum Hochladen/Bauen führt; der Link „Hochladen“ fehlt in den End-Links.

### 5.3 Leerzustände der Hauptseiten (frisches Konto, Desktop) – Screenshots `leer-*.png`, Handy `leer-*-handy.png`

| Seite | Leerzustand (wörtlich, Auszug) | Ladezeit warm [gem.] |
|---|---|---|
| Heute | siehe 5.1 | 871 ms |
| /faecher | „Fächer · Aller Stoff, den es gibt.“ – Kacheln Chemie 1 Thema, Biologie 2 Themen, Mathematik 1 Thema (Testinhalte der Instanz, darunter Beschreibung „Testdaten: viel fachfremder Text …“) | 1 887 ms |
| /pruefungen | „Prüfungen · Was wann drankommt. … Noch keine Prüfung eingetragen · Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Bist du in einer Klasse, kommen ihre Prüfungen automatisch dazu. · Prüfung eintragen · Klasse beitreten“ | 644 ms |
| /abgaben | „Hak ab, was du gerechnet hast. Hängst du, stell eine Frage. · Tritt deiner Klasse bei · Hier landen die Aufgabenblätter deiner Lehrkraft. Gib dafür ihren Klassen-Code ein. · Beitreten · Kein Code? Frag deine Lehrkraft – du kannst bis dahin schon allein lernen.“ | 2 134 ms |
| /uebungen | „Üben · Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. … Neu hier? Fang mit Neues Übungsset an … Kurz zeigen“ + 11 Kacheln (Neues Übungsset Plus, Matura-Training Plus, Fehlerheft „Noch leer – gut so!“, Probeschularbeit Plus BETA, Erklär's mir zurück BETA, Probe-Matura BETA, Notenrechner BETA, Simulationen BETA, Dranbleiben BETA, Schritt für Schritt lösen BETA, Wissenslandkarte BETA), „Erklär's mir · Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht …“, „Meine Übungssets · Noch keine Übungssets. · Übungsset bauen“ | 932 ms |
| /uebungen/fehlerheft | „Nichts offen – falsche Antworten aus Übungen landen automatisch hier. · Übungsset bauen“ + Seiten-Tour „Dein Fehlerheft … Verstanden“ | 2 415 ms |
| /uebungen/fehlerheft/training | „Heute ist nichts dran · Heute ist kein Fehler dran. Schau morgen wieder vorbei! · Zurück zum Fehlerheft“ | 2 063 ms |
| /uebungen/probe-matura | Text + **„Bitte stimme zuerst im Tutor dem Hinweis zur KI zu – dann baut die KI deine Probe-Matura.“** (kein Formular sichtbar, kein Link) | 1 527 ms |
| /uebungen/schritte | „Damit die KI deine Schritte prüfen kann, stimme zuerst im Tutor dem Hinweis zur KI zu. · Zum Tutor“ | 1 534 ms |
| /uebungen/neu, /uebungen/probeschularbeit | Formular sichtbar (Fach vorausgewählt „Chemie“, Themen „Formelsammlung · Kohlenwasserstoffe“); KI-Einwilligung wird erst beim Absenden geprüft [Code: `app/uebungen/…` / `lib/probeschularbeit.ts:479`] | 681 / 783 ms |
| /wissenslandkarte | „Deine Themen als Netz …“ – je Fach „0 von N Themen sitzen · noch ohne Voraussetzungen“ | 1 439 ms |
| /hochladen/meins | „Noch nichts gebaut. Lad deine Unterlagen hoch – die KI macht Lernseiten daraus. · + Neue Lernseiten bauen“ | 577 ms |
| /mitschriften | „Mitschrift hochladen · Gute Mitschrift oder Arbeitsblatt? Lad sie hoch, daraus können Lernseiten werden. · Dateien hierher ziehen oder auswählen …“, Liste „Fach / Thema“ mit Themen auch fremder Fächer (u. a. Latein „Rom“, „Christen im Römischen Reich“) | 1 252 ms |
| /tutor | Einwilligung + Seiten-Tour (siehe Szenario 1); Beispiel-Chips „Erklär mir Genetik einfach · Stell mir 5 Fragen zu Brüchen · Wie lerne ich für die Schularbeit?“ | 712 ms |
| /chats | „Noch keine Chats · Frag den Tutor, wenn du hängst … · Tutor fragen · Zu den Fächern“ | 1 254 ms |
| /gruppen | „Neu hier? In einer Gruppe seht ihr gemeinsam eure Prüfungstermine …“, „Gruppe gründen“, „Mit Code beitreten“, Erklärung „Gruppe, Klasse, Kurs – was ist was?“ | 1 088 ms |
| /kurse | „Noch in keinem Kurs · Mit dem Code deiner Lehrkraft kommst du in ihren Kurs … · Code eingeben · Erst mal allein lernen“ | 1 180 ms |
| /fragen | Formular „Etwas nicht verstanden? Schreib es auf – deine Lehrkraft sieht die Frage.“ – auch ohne Lehrkraft/Klasse erreichbar; Themenliste enthält alle Fächer der Instanz | 1 226 ms |
| /merkzettel | „Was du mit „Merken“ markiert hast. Gilt nur in diesem Browser. · Noch nichts gemerkt …“ | 1 115 ms |
| /postfach | „Nichts Neues. Alles erledigt. · Zu Heute“ | 991 ms |
| /suche | nur „Suchen“ (leere Seite ohne Hinweis) | 2 487 ms |
| /freunde | persönlicher Einladungslink `…/e/nora.neu`, Leiter mit Belohnungen („1 Freund:in · Erste:r … 1 Woche Plus aufs Guthaben“, „3 Leute · Profilfarben … 1 Monat Plus“, „5 Leute · Botschafter:in“), „Plus-Guthaben, läuft ab 1. September 2027“ | 1 072 ms |
| /konto | „KONTO-CHECK 2 / 5 · 3 kleine Schritte fehlen noch. · E-Mail bestätigen (erledigt) · Schule wählen (offen) · Erinnerungen per Mail (erledigt) · Passkey hinzufügen (offen) · Zwei-Faktor einschalten (offen)“; Bereiche mit Kurzstatus (z. B. „Daten & Privatsphäre – KI-Tutor noch nicht erlaubt“) | 661 ms |
| /formelsammlung | SRDP-Formelsammlung Mathematik mit Kapiteln | 1 258 ms |

---

## 6 Szenario 5 – Maturantin: Wissenslücken, Probe-Matura

Konto `schueler.a` (Klasse 9a, KI-Einwilligung vorhanden). Log `log-s5.txt`.

| Funktion | Route | Wie gefunden | Beobachtung | Zeit [gem.] | Screenshot |
|---|---|---|---|---|---|
| Matura-Training | /uebungen/matura | Lernen ▾ „Matura“ | „Matura-Training Plus … Aufgaben wie bei der Matura – in den echten Formaten, aber jedes Mal neu. … ÜBUNG · keine offizielle Matura-Aufgabe · 1 · FACH WÄHLEN“: Mathematik (AHS), Angewandte Mathematik (BHS), Schreibaufgaben, Englisch, Spanisch, Französisch, Italienisch, Latein, mündlich. Seiten-Tour 3 Schritte. | – | s5-03-matura-training |
| Probe-Matura | /uebungen/probe-matura | **nicht im Menü**; über /uebungen-Kachel oder Link auf Matura-Seite („→ Probe-Matura“) | „Einmal Matura, bevor sie zählt. BETA“; Fächer wie oben; Umfang „Ganze Matura 270 min · 28 Aufgaben · offizielle Dauer“ / „Kurze Probe 90 min · 10 Aufgaben · anteilig, Note hochgerechnet“; Bereich AG/FA/AN/WS; „Die KI braucht etwa eine Minute. Neue Aufgaben, keine Kopien echter Matura-Aufgaben – die findest du auf matura.gv.at.“ → „BEREIT? … Wie echt: Die Uhr läuft, Lösungen gibt es erst nach der Abgabe … · Los – Uhr starten · Löschen“ | Erstellen 4 051 ms (Mock) | s5-04, s5-05 |
| Wissenslandkarte | /wissenslandkarte | **nicht im Menü**; /uebungen-Kachel, Fachseite „Wissenslandkarte“ | Liste je Fach „0 von 3 Themen sitzen · noch ohne Voraussetzungen“; Fach-Unterseite über Fachseite | – | s5-01 |
| Fehlerheft | /uebungen/fehlerheft | Lernen ▾ | leer: „Nichts offen …“ | – | s5-06 |
| Fehler-Training | /uebungen/fehlerheft/training | nur über Fehlerheft/Heute, wenn etwas fällig | leer: „Heute ist nichts dran“ | – | s5-07 |
| Probeschularbeit | /uebungen/probeschularbeit | Lernen ▾ | siehe Szenario 2 | 6 085 ms | s2-20…24 |
| Erklär's mir zurück | /uebungen/erklaeren | /uebungen | „Erklär ein Thema in deinen eigenen Worten. Der Tutor vergleicht mit dem Lernstoff …“ Themenauswahl, „Los geht's“ | – | s5-08 |
| Bereit für die Tests | Heute | Heute | Balken je Prüfung („1. Schularbeit · 23.12. · 20 %“, „Themen fehlen“) | – | s6-11 |

Der Begriff „Wissenslücken“ kommt in der UI nicht vor; „Deine typischen Fehler“ steht im Fehlerheft (siehe Szenario 6).

---

## 7 Szenario 6 – Rückkehr nach einer Woche

Vorbereitung mit `schueler.a`: Lernseite /mathematik/integralrechnung/stoff geöffnet, Übungsset gebaut (/uebungen/87) und falsch beantwortet → 1 Eintrag im Fehlerheft; danach Zeitstempel −7 Tage (Abschnitt 0). Log `log-s6*.txt`.

| Seite | Beobachtung (wörtlich, Auszug) | Screenshot |
|---|---|---|
| Heute | „Willkommen zurück, Anna. · **Zuletzt am 9.12. warst du bei P37 Set aus der KI dran. Die eine offene schaffst du in etwa 2 Minuten. · Die offene üben**“; Countdown „3 Tage · Test Funktionen“; Karte „Kurz-Revanche · Stufe 0/4 · Eine Aufgabe aus deinem Fehlerheft – dauert etwa eine Minute. … Mit neuen Zahlen. · Rechnen · P37 Rechne 1 + 4 · Neue Zahlen · 🎯 Anpassen · Prüfen · 1 Fehler im Training → · Später“; „Wie viel Zeit hast du heute? 10 Min · 25 Min · 60 Min · Dein Plan für 25 Minuten · 0 von 4 erledigt“ (Mathematik · 1 Frage – 2 Min; Chemie · Wiederholen – 8 Min Lernkarten; Mathematik · Lernseite – 10 Min „Lineare Funktionen: Geänderte Seite“; Mathematik · Abschluss – 5 Min) „Lesen, Üben und Wiederholen wechseln sich ab.“; „Bereit für die Tests“; „Wochenziel 1 von 5 Lerntagen“; Tutor-Vorschlag „Erklär mir Integralrechnung nochmal einfach.“; „Als Nächstes“ inkl. „vorbei · HÜ Funktionen · Abgabe · 0 von 2 Beispielen“; „Weiterlernen“ mit dem zuletzt geöffneten Thema (∫ Integralrechnung) | s6-11-heute-nach-woche(-handy)(-full) |
| Fehlerheft | „Heute dran: 1 Fehler · Training starten · 1 HEUTE DRAN · 0 DIESE WOCHE GELERNT“; „Ähnliche Aufgaben üben Plus“; „Deine typischen Fehler · Aus den letzten 60 Tagen … Rechenfehler 1× · 1 offen · 💡 Rechne mit einer Probe nach …“; „Gezielt üben: Rechenfehler Plus“; „Probe-Schularbeit aus deinen Fehlern … Probe-Schularbeit bauen Plus“; Eintrag „Stufe 0/4 · heute dran · Deine Antwort: 7 · Richtig: 13 · Warum falsch? · ✍️ Schritt für Schritt lösen · 3 ähnliche Aufgaben Plus · Entfernen“ | s6-12 |
| Fehler-Training | „1 von 1 · Stufe 0/4 · … Neue Zahlen · 🎯 Anpassen · Prüfen · Rechenaufgaben bekommen neue Zahlen. · Überspringen“ | s6-13 |
| /uebungen | „Meine Übungssets“ mit den Sets | s6-14 |
| /chats | Liste der 81 Tutor-Chats von `schueler.a` | s6-15 |

„Weiterlernen“ speist sich aus `seitenaufruf` [Code: `lib/start.ts` `zuletztGelernt`]; die Vorschau selbst gebauter Seiten (/hochladen/vorschau/…) erzeugte bei `leo.bio14` keinen Eintrag („Noch nichts angefangen“, Szenario 1).

---

## 8 Szenario 7 – Unleserliches Foto / Generierung schlägt fehl

### 8.1 Unleserliches Foto (`testmaterial/unleserlich-verwackelt.jpg`, stark verrauscht, verschwommen, gedreht)

| # | Aktion | Beobachtung | Zeit [gem.] | Screenshot |
|---|---|---|---|---|
| 1 | /hochladen, Ziel Biologie, Haken, Datei, „Ohne Rückfragen gleich bauen“, „Lernseiten bauen“ | Upload 200 OK; „Die KI liest das Material …“ → „Seiten werden gebaut …“ → „Erledigt“; Hinweiszeile **„💬 Ein Foto war schief, aber lesbar.“** (fester Mock-Text, kommt bei **jedem** Upload, auch bei den sauberen Heftfotos) | „Seiten werden gebaut“ nach 6,1 s (Mock) | s7-01-unleserlich-bereit, s7-02-unleserlich-zustand-*, s7-03-unleserlich-ende |

Was mit echter KI passiert [Code]: Die Vorprüfung (`lib/vorpruefung.ts`) bewertet nur Schulstoff/Personen/Unpassendes und hat die Anweisung „Sei nicht übervorsichtig: Unscharfe oder schiefe Fotos vom Heft sind ok.“ – ein unleserliches Foto wird also nicht abgelehnt. Planung und Seitenbau sollen Unleserliches in „hinweis“ schreiben (`lib/stoff-bau.ts:304/344`, `lib/ki-bau.ts:566`), das erscheint als „💬 …“-Zeile. Nur wenn **gar kein** lesbares Material übrig bleibt, bricht der Bau mit „Kein lesbares Material.“ ab (`lib/stoff-bau.ts:549/901`). Ablehnungstexte der Vorprüfung (wörtlich): „Auf den Unterlagen sind Personen zu erkennen …“, „Das sieht nicht nach Schulstoff aus. Bitte lade nur Unterlagen aus dem Unterricht hoch …“, „In den Unterlagen ist etwas, das hier nicht passt. Bitte lade nur Schulstoff hoch.“, „Diese Unterlagen können wir leider nicht verwenden …“. Im Mock nicht auslösbar [n. z.].

### 8.2 KI nicht erreichbar (Mock gestoppt)

| # | Funktion | Was der Nutzer sieht | Dauer bis Fehlermeldung [gem.] | Screenshot |
|---|---|---|---|---|
| 1 | /hochladen „Lernseiten bauen“ (Heftfoto) | Status bleibt auf **„Die KI liest das Material …“**; Hintergrund-Job wiederholt 3× („Connection error.“ im Job-Log) | **≈ 6 min 40 s** (11:41:47 → 11:48:29) bis Status **„Fehler“**: „**Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)**“ + Knopf „Alle übrigen verwerfen“ | s7-02-mock-aus-zustand-1, s7-04-generierung-fehlgeschlagen(-handy) |
| 2 | Tutor-Frage „Erklär mir die Mitose“ | „⚠ Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.“ darunter „Hilfreich? 👍 👎“ und **„heute noch 49 von 50 Fragen“** (fehlgeschlagene Frage wurde gezählt) | ≤ 25 s | s7-06-tutor-ki-aus |
| 3 | Übungsset bauen | Weiterleitung auf /uebungen/88, dort „Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. ZSRRTE) · Nochmal versuchen“ | ≤ 30 s | s7-07-uebungsset-ki-aus |
| 4 | Assistent „erste Seite“ [Code] | „Das hat leider nicht geklappt.“ + Fehlertext + „Nochmal versuchen“ (`app/erste-seite/texte.ts` `bau.fehler`) | [n. z.] | – |

Danach Mock neu gestartet (Port 4010 → 200).

---

## 9 Szenario 8 – keine Unterlagen, will verstehen, wie Prepped funktioniert

| Weg | Beobachtung | Screenshot |
|---|---|---|
| Willkommensfenster | Nur zwei Wege: „erste Seite bauen“ (braucht Stoff) oder „Nur kurz umschauen“ (Tour ohne Inhalte). Kein „Beispiel ansehen“. | s1-09 |
| Fächer | „Aller Stoff, den es gibt.“ – zeigt die auf der Instanz vorhandenen, freigegebenen Themen (hier Testdaten: „Tierlexikon – Testdaten: viel fachfremder Text, damit die Suche nach Bedeutung (p60) …“, „Genetik – Testdaten: Gene, Vererbung und Mutationen.“). Fremde selbst gebaute Seiten anderer Nutzer sind nicht sichtbar. Welche Inhalte in Produktion für ein Konto ohne Klasse sichtbar sind, ist [n. z.]. | s8-01…s8-04 |
| Lernseite eines vorhandenen Themas | Werkzeugleiste „Fehler melden · Vorlesen · ☆ Merken“, Einblendung „Hängst du irgendwo? Ich kenne diese Seite und geb dir Tipps oder stell dir Fragen dazu.“, „Frag den Tutor“ | s8-04-bio-lernseite(-handy) |
| Tutor | Beispiel-Chips („Erklär mir Genetik einfach“ …) – erst nach Einwilligung nutzbar | leer-tutor |
| Erste Seite – „Text einfügen“ | Alternative zu Fotos (Platzhalter „Text hier einfügen (mindestens 20 Zeichen)“) | s1-11 |
| So funktioniert's / Hilfe (angemeldet) | erreichbar über Fußzeile „Hilfe“, Konto ▾ „Hilfe“; Hilfe: „Wie geht das? Kurze Anleitungen zu allem in Prepped. · Anleitungen durchsuchen · Oft gesucht: Passwort vergessen · App installieren · Einladungslink · Abgabe abhaken“ | s8-05, s8-06 |
| Demo | nur ohne Login über /demo; ein angemeldetes Konto sieht keinen Demo-Link in der App-Navigation | – |
| Beispielkurs | existiert nur für Lehrkräfte [Code: `lib/beispielkurs.ts`] | – |

---

## 10 Was die KI aus Uploads wirklich erzeugt (aus dem Code)

**Modelle [Code `lib/tutor.ts:76–83`]:** Tutor Standard `claude-haiku-5-5` (oder `ANTHROPIC_MODEL`), Seitenbau `claude-opus-5-5`; einstellbar im Admin.

**Ablauf eines Schüler-Uploads über „+ Hochladen“ bzw. „Deine erste Seite“ (`lib/selbst-bauen.ts`, `lib/stoff-bau.ts`, `lib/ki-bau.ts`):**

1. **Sperren vor jedem KI-Schritt** (`selbstUploadGrund`): Schalter, Kostenbremse, Stapel pro Monat, Eltern-OK (streng: ohne ausdrückliches „mindestens 14“ wie unter 14), **KI-Einwilligung** – geprüft schon beim Upload der Datei (darum der 403 in Szenario 1/2).
2. **Große PDFs** (> 20 MB oder > 100 Seiten, `lib/pdf-grenzen.ts`) werden im Hintergrund mit qpdf zerlegt und von der KI abgeschrieben („Text, Formeln in LaTeX, Abbildungen beschrieben“, `lib/pdf-auszug.ts`). Das 10-Seiten-PDF geht direkt an die KI.
3. **Vorprüfung** (`lib/vorpruefung.ts`): Urteil je Datei „ok / ablehnen / unsicher“ zu Schulstoff, Personen, Unpassendem. Unscharfe Fotos ausdrücklich „ok“.
4. **Planung** (`lib/stoff-bau.ts` `systemText`): Das Material wird in Themen gegliedert („Lieber wenige, gut abgegrenzte Themen“, höchstens **12 Themen**), je Thema Fach (vorgegeben oder aus Liste; passt keins → neues Fach „fachNeu“), Zuordnung zu bestehenden Themen, Datum aus dem Material, Zuordnung zu kommenden Prüfungen, je Thema bis zu **4 Seiten** aus den erlaubten Seitenarten. **Gratis-Plan: nur „stoff“ (Zusammenfassung) und „lernkarten“**; mit Plus (in der Startphase für alle) zusätzlich „uebungen“ und „probetest“ (`SEITEN_ARTEN_GRATIS`, `lib/stoff-bau.ts:121`).
5. **Klär-Chat** (wenn „Ohne Rückfragen gleich bauen“ nicht angehakt; `chatSystemText`): 2–5 Sätze „was du im Material siehst (Fach, Inhalte, Niveau, was unleserlich ist) und was du bauen würdest“, 0–4 Rückfragen, Vorschlag, Wünsche-Zusammenfassung. Gebaut wird erst bei „Jetzt bauen“. Der Assistent „erste Seite“ baut immer ohne Klär-Chat (`app/erste-seite/aktionen.ts`).
6. **Seitenbau** je geplanter Seite (`lib/ki-bau.ts` `SYSTEM` + `VORLAGEN`):
   - *Stoff-Zusammenfassung*: „vollständige, gut gegliederte Lernseite … Überschriften …, Merke-Kästen …, Beispiel-Kästen mit durchgerechneten Beispielen, am Ende ein kurzer Kasten „Das Wichtigste“.“
   - *Lernkarten*: „etwa 15 bis 40 Karten, nach Unterthemen in mehrere Lernkarten-Blöcke“.
   - *Übungen*: „von leicht nach schwer … Übungsaufgaben mit vollständigen Lösungen und … interaktive Übungen (Rechnen mit Zufallszahlen, Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Fehler finden, Vokabeltrainer) … kurzes Quiz“.
   - *Probetest*: „wie eine echte Schularbeit …: Hinweis-Kasten (Dauer, Hilfsmittel), Aufgaben mit Punkteangabe und vollständigen Lösungen, am Ende ein Quiz mit 5 bis 10 Fragen“.
   - Bausteine (`BAUSTEINE_TEXT`): ueberschrift, text, kasten (merke/beispiel/tipp/achtung/info), lernkarten, quiz, aufgaben (mit 1–3 gestuften Tipps), lueckentext, zuordnen, reihenfolge, richtigfalsch, rechnen (Zufallszahlen), fehlersuche, erklaeren, vokabeln, schreiben, funktion (Graph mit Reglern), video-stelle; fachabhängig zusätzlich Mathe-Bausteine, Simulation, Molekül, Reaktionsgleichung, Code, SQL, ER-Diagramm, Karte, Begriffsnetz, Vorhersage, Bilder aus freien Bilddatenbanken (höchstens 2–3).
   - Regeln: österreichische Schulbegriffe, „Erfinde keine Fakten“, Urheberrecht (eigene Worte, nur kurze Zitate; Übungsaufgaben als neue Aufgaben; Abbildungen nicht übernehmen; eigene Mitschriften dürfen enger übernommen werden), LaTeX für Formeln, Ansicht-Vorschlag (zeitstrahl/spickzettel/kapitel). **Der Prompt spricht durchgehend vom „Material der Lehrkraft“ und vom „hinweis (an die Lehrkraft)“ – auch bei Schüler-Uploads.**
7. **Freigabe**: „nur für mich“-Stapel werden automatisch freigegeben (`autoFreigabe`), sichtbar für die Person, ihre Lehrkräfte im Fach und den Admin; niemand prüft vorher (UI-Text „niemand prüft sie vorher“).
8. **Folgeprodukte**: Lernkarten/Übungen/Hörfassung „gleich dazu“ (`lib/gleich-dazu.ts`); Übungssets (`lib/uebungen.ts` – „Halte dich streng an das Lernmaterial … Prüfe jede Lösung …“), Matura-Sets (SRDP-Formate), Fehler-Training („ähnliche Aufgaben zu eigenen Fehlern“), Probeschularbeit (`lib/probeschularbeit.ts`, Uhr, Punkte, Note, KI-Bewertung offener Antworten), Probe-Matura (`lib/probe-matura.ts`).
9. **Grenzen**: Stapel pro Monat laut Plan – UI widersprüchlich: /konto/plan „Gratis … 3 Lernstapel im Monat“, Plus „20 Lernstapel“; /hochladen „0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel“ (Startphase). Tutor: /konto/plan „KI-Tutor, 10 Fragen am Tag“ (Gratis) bzw. „50“ (Plus), /preise „KI-Tutor, 50 Fragen am Tag“, Tutor-Zähler „heute noch 49 von 50 Fragen“. Monats-KI-Budget für Schüler:innen (`lib/ki-bau.ts` `budgetStand`): Meldung „Dein KI-Budget für diesen Monat (… $) ist aufgebraucht. Ab dem 1. geht es wieder.“

---

## 11 Textsammlung aller sichtbaren UI-Texte nach Seite

Automatisch aus `/home/user/audit-work/texte/*.txt` (Desktop-Fassungen) zusammengestellt. Wiederkehrende Kopf-/Fußzeilen-Zeilen („Heute, Lernen, Hochladen, Gruppen, Tutor, Suchen …, Strg K, Feedback, Feedback & Wünsche, Hilfe, Datenschutz, Nutzungsbedingungen, Impressum, Cookies, Deutsch, English“) sind entfernt. Vollständige Fassung inkl. Knöpfe/Links/Felder: jeweilige `.txt`-Datei. Testinhalte des Mocks (Kennungen „P37“, „P75“, „P109“, „P165“ …) sind keine Produkttexte.


### leer-abgaben  
`/abgaben` · Screenshot `shots/app/leer-abgaben.png`

```text
Abgaben
Hak ab, was du gerechnet hast. Hängst du, stell eine Frage.
Tritt deiner Klasse bei
Hier landen die Aufgabenblätter deiner Lehrkraft. Gib dafür ihren Klassen-Code ein.
Beitreten
Kein Code? Frag deine Lehrkraft – du kannst bis dahin schon allein lernen.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Beitreten
Platzhalter: „ABCD-EFGH“

### leer-chats  
`/chats` · Screenshot `shots/app/leer-chats.png`

```text
KONTO
Meine Tutor-Chats
Nur du siehst sie. Nach 90 Tagen ohne neue Nachricht werden sie gelöscht.
Noch keine Chats
Frag den Tutor, wenn du hängst – zum ganzen Stoff oder direkt auf einer Lernseite. Deine Gespräche landen dann hier.
Tutor fragen
Zu den Fächern
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-faecher  
`/faecher` · Screenshot `shots/app/leer-faecher.png`

```text
LERNEN
Fächer
Aller Stoff, den es gibt.
Chemie
1 Thema
Biologie
2 Themen
Mathematik
1 Thema
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-formelsammlung  
`/formelsammlung` · Screenshot `shots/app/leer-formelsammlung.png`

```text
MATHEMATIK
Formelsammlung
Die offizielle Formelsammlung der Mathematik-Matura – dieselbe, die du bei der Matura verwenden darfst. Ob sie auch bei Schularbeiten erlaubt ist, sagt dir deine Lehrkraft.
Formelsammlung Mathematik (SRDP)
Mathematik (AHS) · Angewandte Mathematik (BHS) · Berufsreifeprüfung Mathematik
Stand 1. Dezember 2022 · 24 Seiten · Bundesministerium für Bildung, Wissenschaft und Forschung
📐 PDF öffnen
Herunterladen
Kapitel
1
Mengen
S. 3
2
Vorsilben
S. 3
3
Potenzen
S. 3
4
Logarithmen
S. 4
5
Quadratische Gleichungen
S. 4
6
Ebene Figuren
S. 5
7
Körper
S. 6
8
Trigonometrie
S. 7
9
Komplexe Zahlen
S. 8
10
Vektoren
S. 8
11
Geraden
S. 9
12
Matrizen
S. 10
13
Folgen und Reihen
S. 11
14
Änderungsmaße
S. 11
15
Wachstums- und Abnahmeprozesse
S. 12
16
Ableitung und Integral
S. 13
17
Differenzialgleichungen 1. Ordnung
S. 14
18
Statistik
S. 15
19
Wahrscheinlichkeit
S. 16
20
Lineare Regression
S. 18
21
Finanzmathematik
S. 19
22
Investitionsrechnung
S. 20
23
Kosten- und Preistheorie
S. 21
24
Technisch-naturwissenschaftliche Grundlagen
S. 22
Die neueste Fassung gibt es immer auf matura.gv.at. Prepped baut Matura-Aufgaben in derselben Schreibweise.
Quelle: Bundesministerium für Bildung, matura.gv.at, Lizenz CC BY 4.0; Darstellung angepasst (Kapitel-Sprünge). Keine offizielle Fassung – maßgeblich ist die Fassung auf matura.gv.at.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-fragen  
`/fragen` · Screenshot `shots/app/leer-fragen.png`

```text
Fragen für den Lehrer
Etwas nicht verstanden? Schreib es auf – deine Lehrkraft sieht die Frage.
Fach / Thema
Allgemein
Chemie allgemein
Formelsammlung
Kohlenwasserstoffe
Biologie allgemein
Tierlexikon
Genetik
Flächen unter Kurven
Integralrechnung
Latein allgemein
Rom
Christen im Römischen Reich
Übungen für die 1. Schularbeit
Mathematik allgemein
Formelsammlung
Integralrechnung
Lineare Funktionen
Flächen unter Kurven
P75 Kurvendiskussion
Allgemein
Was verstehst du nicht?
Die Klasse sieht nicht, von wem die Frage ist. Du kannst sie später als „geklärt“ abhaken.
Auf die Liste setzen
Offene Fragen (0)
Gerade keine. Gut so!
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Allgemein · Auf die Liste setzen
Platzhalter: „z. B. Warum ist Benzen so stabil, obwohl es Doppelbindungen hat?“

### leer-freunde  
`/freunde` · Screenshot `shots/app/leer-freunde.png`

```text
Freunde einladen
Bring Leute mit, mit denen du lernst. Beide Seiten bekommen etwas.
Dein Link, dein Name
http://localhost:3000/e/nora.neu
Kopieren
WhatsApp
Kurz-Link: http://localhost:3000/e/WWCQUTUY – führt zum selben Ziel.
0
Einladungen
0
echt dabei
0 Tage
Plus-Guthaben, läuft ab 1. September 2027
Deine Leiter
Noch 1 Person bis „Erste:r“.
noch 1
1 Freund:in · Erste:r
Sticker „Erste:r“ und Profilrahmen · 1 Woche Plus aufs Guthaben
noch 3
3 Leute · Profilfarben
Farbe für deinen Profilrahmen frei wählen · 1 Monat Plus aufs Guthaben
noch 5
5 Leute · Botschafter:in
Sticker „Botschafter:in“ im Profil
noch 10
10 Leute · Abzeichen
Abzeichen „10 Freund:innen“ im Profil · 3 Monate Plus aufs Guthaben
Deine Einladungen
Noch niemand. Schick deinen Link in die Klassengruppe.
Wann zählt eine Einladung?
Erst, wenn die Person echt dabei ist: Anmeldung fertig (Mail bestätigt) und an 3 verschiedenen Tagen gelernt, innerhalb von 14 Tagen nach der Anmeldung. Ein Lerntag ist ein Tag mit einer geöffneten Lernseite oder einer Übung.
Pro Monat zählen höchstens 10 Einladungen, der Rest im nächsten Monat. Eingeladene sehen von dir nur Vorname und Profilbild. Du siehst von ihnen nur den Vornamen, ob die Anmeldung fertig ist und an wie vielen Tagen sie gelernt haben. Eigene Zweit-Konten zählen nicht.
Deinen alten Link findest du weiter unter Konto → Schule & Klassen.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Kopieren

### leer-gruppen-beitreten  
`/gruppen/beitreten` · Screenshot `shots/app/leer-gruppen-beitreten.png`

```text
← Gruppen
Code einlösen
Den Code bekommst du von der Gruppe oder deiner Lehrkraft (z. B. ABCD-EFGH).
Beitreten
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Beitreten
Platzhalter: „ABCD-EFGH“

### leer-gruppen-neu  
`/gruppen/neu` · Screenshot `shots/app/leer-gruppen-neu.png`

```text
← Gruppen
Neue Gruppe
Für eure Lerngruppe, eine Klasse ohne Lehrkraft oder ein Projekt. Du bist danach Gruppen-Admin und lädst die anderen ein.
Gruppe anlegen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Gruppe anlegen
Platzhalter: „z. B. Lerngruppe Mathe“

### leer-gruppen  
`/gruppen` · Screenshot `shots/app/leer-gruppen.png`

```text
Gemeinsam lernen: Prüfungstermine, Stoff und Dateien an einem Ort.
Neu hier? In einer Gruppe seht ihr gemeinsam eure Prüfungstermine, teilt Mitschriften und macht Lernstoff daraus.
Kurz zeigen
Gruppe gründen
Für deine Lerngruppe oder ein Projekt. Danach lädst du die anderen mit einem Code ein.
Gruppe gründen
Mit Code beitreten
Code von deiner Gruppe oder Lehrkraft? Dann bist du gleich drin – auch in deiner Klasse.
Beitreten
Gruppe, Klasse, Kurs – was ist was?
Gruppe
Ihr lernt zusammen – Freund:innen, Lerngruppe, Projekt. Gründen kann jede:r.
Klasse
Deine echte Schulklasse. Die Lehrkraft legt sie an, du kommst per Code rein.
Kurs
Ein Fach deiner Klasse, z. B. Mathe 5B – mit Stoff und Abgaben von der Lehrkraft.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Kurz zeigen · Hinweis ausblenden · Gruppe gründen · Beitreten
Platzhalter: „ABCD-EFGH“ · „z. B. Lerngruppe Mathe“

### leer-heute  
`/` · Screenshot `shots/app/leer-heute.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### leer-hilfe  
`/hilfe` · Screenshot `shots/app/leer-hilfe.png`

```text
prepped
Auch ohne Anmeldung lesbar
Wie geht das?
Kurze Anleitungen zu allem in Prepped.
Anleitungen durchsuchen
Oft gesucht:
Passwort vergessen
App installieren
Einladungslink
Abgabe abhaken
Themen
6
Erste Schritte & Konto
Anmelden, App, Sicherheit
Registrieren und anmelden
Prepped als App
Anmelden mit Passkey (ohne Passwort)
Alle 6 Anleitungen
4
Stoff finden und lesen
Lernstoff finden
Podcast und Hörfassung
Formelsammlung (Mathematik)
Alle 4 Anleitungen
6
Üben & Prüfungen
Übungen, Probetest, Matura
Prüfungen und Lernplan
Eigene Übungssets und Prüfungsmodus
Fehlerheft
Alle 6 Anleitungen
4
KI-Tutor
Fragen, Tipps, Foto prüfen
Den Tutor fragen
Erklär's mir
Tipps, Foto der Rechnung, Anpassen
Alle 4 Anleitungen
3
Abgaben
Aufgabenblätter abhaken
Aufgabenblatt aus Teams öffnen
Lehrkraft fragen, Mitschrift hochladen
Alle 3 Anleitungen
6
Gruppen & Freund:innen
Challenges, Kalender, Einladen
Challenges in der Gruppe
Prüfungskalender und Lernplan in der Gruppe
Wer lernt was
Alle 6 Anleitungen
Erste Schritte & Konto
Registrieren und anmelden
Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.
Prepped als App
Prepped lässt sich wie eine App auf den Startbildschirm legen – ohne App-Store.
Anmelden mit Passkey (ohne Passwort)
Mit Face ID, Fingerabdruck oder der PIN deines Geräts anmelden – ganz ohne Passwort. Das Geheimnis bleibt auf deinem Gerät.
Zwei-Faktor-Anmeldung (freiwillig)
Zusätzlich zum Passwort ein Code aus einer App am Handy – dann kommt niemand mit deinem Passwort allein hinein.
Anmelden mit Code per Mail
Passwort nicht zur Hand? Lass dir einen Code an deine E-Mail-Adresse schicken.
Mein Konto
Passwort, E-Mail, Erinnerungen, hell/dunkel, deine Daten.
Lernstoff finden
Unter „Lernen“ → „Alle Fächer“ liegt dein ganzer Stoff, sortiert nach Fach und Thema.
Podcast und Hörfassung
Den Stoff anhören: als Gespräch zum ganzen Thema oder als Hörfassung einer Lernseite – wenn es an deiner Schule eingeschaltet ist.
Formelsammlung (Mathematik)
Die offizielle Formelsammlung der Mathematik-Matura – als PDF, mit Sprung zu jedem Kapitel.
Postfach und Mitteilungen
Die Glocke oben: Mitteilungen deiner Lehrkräfte, Antworten auf deine Fragen, bald fällige Abgaben.
Üben & Prüfungen
Prüfungen und Lernplan
Alle Termine mit einer Checkliste, die den Stoff auf die Tage bis zur Prüfung verteilt.
Eigene Übungssets und Prüfungsmodus
Die KI baut dir aus deinem Stoff Übungen – so oft du willst.
Fehlerheft
Was du in Übungen falsch hattest, sammelt sich hier zum Wiederholen.
Typische Fehler und Probe-Schularbeit
Das Fehlerheft erkennt, was dir oft passiert, und baut passende Übungen.
Matura-Training
Aufgaben im Format der Matura – jedes Mal neu, mit Lösungen.
Prüfungen im Handy-Kalender
Ein Kalender-Abo bringt Prüfungen und Fristen in deinen Kalender.
KI-Tutor
Den Tutor fragen
Der KI-Tutor kennt den Stoff deiner Kurse und deine Prüfungstermine.
Erklär's mir
Du erklärst ein Thema, Mia (die KI) fragt wie eine Mitschülerin nach.
Tipps, Foto der Rechnung, Anpassen
Hilfen bei Übungen auf Lernseiten und in Übungssets.
Schreibaufgabe mit KI-Korrektur
Text schreiben (z. B. Spanisch), die KI korrigiert nach den Kriterien deiner Lehrkraft.
Abgaben
Aufgabenblätter abhaken
Unter „Abgaben“ hakst du ab, welche Beispiele du gerechnet hast.
Aufgabenblatt aus Teams öffnen
Hängt in einer Teams-Aufgabe ein Prepped-Link, öffnest du damit direkt das Blatt.
Lehrkraft fragen, Mitschrift hochladen
Unter „Gruppen“: Frage an die Lehrkraft (wenn du in einem Kurs mit Lehrkraft bist); Mitschriften über „+ Hochladen“.
Gruppen & Freund:innen
Challenges in der Gruppe
Einen Probetest bis zu einem Datum gemeinsam machen – mit Rangliste (Beta, ohne Preise).
Prüfungskalender und Lernplan in der Gruppe
Oben in der Gruppe: wie lange es noch bis zur nächsten Prüfung ist, ein Monatskalender und dein Lernplan.
Wer lernt was
In der Gruppe siehst du, wer in den letzten 7 Tagen welches Thema geöffnet oder geübt hat – ohne Punkte.
Lernstoff teilen und weitergeben
Gruppen-Admins geben Themen für Parallelgruppen frei oder geben die Gruppe an den nächsten Jahrgang weiter.
Lernstoff der Gruppe nachbessern
Wer die Unterlagen hochgeladen hat und die Gruppen-Admins können die Lernseiten der Gruppe im Baukasten ändern.
Freund:innen einladen und Gruppen-Pass
Mit deinem persönlichen Link lädst du andere zu Prepped ein. Große Gruppen bekommen den Gruppen-Pass (Plus für alle).
BELIEBT
Am häufigsten gelesen.
01
Registrieren und anmelden
Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.
02
Den Tutor fragen
Der KI-Tutor kennt den Stoff deiner Kurse und deine Prüfungstermine.
03
Prepped als App
Prepped lässt sich wie eine App auf den Startbildschirm legen – ohne App-Store.
04
Prüfungen und Lernplan
Alle Termine mit einer Checkliste, die den Stoff auf die Tage bis zur Prüfung verteilt.
05
Freund:innen einladen und Gruppen-Pass
Mit deinem persönlichen Link lädst du andere zu Prepped ein. Große Gruppen bekommen den Gruppen-Pass (Plus für alle).
06
Anmelden mit Code per Mail
Passwort nicht zur Hand? Lass dir einen Code an deine E-Mail-Adresse schicken.
FÜR SCHÜLER:INNEN · ERSTE SCHRITTE
1 Min.
Registrieren und anmelden
Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.
1
Auf „Registrieren“ gehen und den Code der Klasse eintragen (oder den Einladungslink öffnen).
2
Benutzername, Name, E-Mail und Passwort wählen.
3
Passwort vergessen? Auf der Anmeldeseite „Passwort vergessen“ – der Link kommt per Mail.
Mein Konto
login
code
einladung
passwort
KONTAKT
Nichts gefunden?
Drei Wege zu einer Antwort. Der schnellste ist meistens der Tutor.
Frag den Tutor
Öffnet den Tutor. Er kennt Prepped und zeigt dir die passende Anleitung.
Tutor öffnen
Schreib uns
Für alles, was der Tutor nicht weiß. Ein Mensch antwortet.
Zum Kontakt
Fehler melden
Etwas stimmt auf einer Lernseite nicht? Über „Fehler melden“ direkt dort, mit Bild.
Allgemeine Fragen zu Preisen und Datenschutz stehen im FAQ.
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo
Platzhalter: „z. B. Passwort, Lernkarten, Teams“

### leer-hochladen-meins  
`/hochladen/meins` · Screenshot `shots/app/leer-hochladen-meins.png`

```text
HOCHLADEN
Mein Stoff
Lernseiten, die du selbst gebaut hast. „Nur für dich“ sehen außer dir nur deine Lehrkräfte im Fach und der Admin – bis der Admin sie für alle oder deine Klasse freigibt oder du sie selbst mit deiner Klasse teilst.
+ Neue Lernseiten bauen
Noch nichts gebaut. Lad deine Unterlagen hoch – die KI macht Lernseiten daraus.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-hochladen  
`/hochladen` · Screenshot `shots/app/leer-hochladen.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Bitte stimme zuerst im Tutor dem Hinweis zur KI zu. Zum Tutor
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### leer-konto-benachrichtigungen  
`/konto/benachrichtigungen` · Screenshot `shots/app/leer-konto-benachrichtigungen.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · BENACHRICHTIGUNGEN
Benachrichtigungen
Wann Prepped dir eine Mail schickt, und dein Kalender.
Erinnerungen per E-Mail
Prüfungen – 7, 3 und 1 Tag vor einer Schularbeit oder einem Test, mit dem Stoff
Abgaben – 1 Tag vor dem Ende einer Abgabefrist, wenn noch Beispiele fehlen
Mitteilungen aus meinen Kursen – wenn eine Lehrkraft eine Nachricht an den Kurs auch per Mail schickt
Hinweise zu meinem Plan – einmal, bevor die Startphase endet und Plus-Funktionen einen Code brauchen
Kalender-Abo
Deine Prüfungen und Abgabefristen erscheinen automatisch in deinem Kalender am Handy oder Computer und bleiben aktuell. Der Link ist geheim – gib ihn nicht weiter.
Kalender-Link erstellen
Kurze Fragen
Keine kurzen Fragen mehr zeigen – ab und zu fragen wir „Wie war das?“, etwa nach einer Übung (höchstens einmal am Tag). Antworten ist immer freiwillig. Die 👍/👎 unter Tutor-Antworten bleiben, die tippst du nur, wenn du willst.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Kalender-Link erstellen

### leer-konto-darstellung  
`/konto/darstellung` · Screenshot `shots/app/leer-konto-darstellung.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · DARSTELLUNG & HILFE
Darstellung & Hilfe
Hell oder dunkel, Tour und Hilfe.
Farbmodus
Automatisch richtet sich nach deinem Gerät (hell am Tag, dunkel wenn dein Handy auf dunkel steht).
Automatisch
Hell
Dunkel
Sprache
Die Sprache der App. Lerninhalte bleiben in ihrer Sprache.
Bewegung
Kleine Animationen, etwa beim Abhaken oder wenn der Tutor nachdenkt. „Ruhig“ schaltet sie ab, „Wie Gerät“ folgt der Einstellung „Bewegung reduzieren“ deines Geräts.
Wie Gerät
Voll
Ruhig
Wochenziel
Wie viele Tage pro Woche willst du lernen? Ein Ausweichtag ist immer dabei – es zählt die Woche, nicht jeder Tag.
3 Tage
4 Tage
5 Tage
Prepped als App
Leg Prepped auf den Startbildschirm deines Handys – dann startet es wie eine App, ohne Browser-Leiste.
iPhone/iPad: in Safari Teilen  → „Zum Home-Bildschirm“.
Android: im Chrome-Menü (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“.
Computer: in Chrome oder Edge rechts in der Adressleiste auf „Installieren“.
Ohne Netz kannst du die Lernseiten lesen, die du zuletzt geöffnet hast. Sie liegen nur auf diesem Gerät und werden beim Abmelden gelöscht. Mehr in der Hilfe
Tour nochmal ansehen
Die kurze Einführung vom ersten Mal
Hilfe-Seiten
Antworten auf häufige Fragen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Automatisch · Hell · Dunkel · Wie Gerät · Voll · Ruhig · 3 Tage · 4 Tage · 5 Tage

### leer-konto-daten  
`/konto/daten` · Screenshot `shots/app/leer-konto-daten.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · DATEN & PRIVATSPHÄRE
Daten & Privatsphäre
Was gespeichert ist und was du erlaubt hast.
KI-Tutor
Du hast dem KI-Tutor noch nicht zugestimmt. Er fragt dich, bevor du ihn das erste Mal benutzt.
Alter und Eltern
Du hast angegeben: mindestens 14 Jahre.
Ändern
Meine Daten
Lade alles herunter, was am Server über dich gespeichert ist: Konto, Sitzungen, Tutor-Gespräche, Wünsche, Fragen, Mitschriften.
Meine Daten herunterladen
Konto löschen
Löscht dein Konto, deine Tutor-Gespräche, Wünsche, Fragen an die Lehrkraft und hochgeladenen Mitschriften endgültig. Das lässt sich nicht rückgängig machen. Tipp zur Bestätigung deinen Benutzernamen nora.neu ein.
Benutzername
Konto endgültig löschen
Was ich lerne
In meinen Gruppen zeigen, was ich lerne – die anderen Mitglieder sehen, welches Thema du in den letzten 7 Tagen geöffnet oder geübt hast, und auf deinem Profil, an wie vielen Tagen du gelernt hast. Nie Punkte oder Ergebnisse. Aus, bis du es hier einschaltest.
Klassen-Puls
Klassen-Puls zeigen und mich mitzählen – auf „Heute“ und in deinen Gruppen steht z. B. „12 aus deiner Klasse haben heute schon für Mathe geübt.“ Nur eine Zahl, nie Namen, erst ab 5 Personen. Schaltest du es aus, siehst du die Zeile nicht mehr und wirst auch nicht mitgezählt.
Mehr dazu in der Datenschutzerklärung.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Ändern · Konto endgültig löschen

### leer-konto-plan  
`/konto/plan` · Screenshot `shots/app/leer-konto-plan.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · MITGLIEDSCHAFT
Gerade ist alles drin.
Startphase: Plus ist bis 31.8.2027 für alle offen. Danach hast du als Gründer:in noch 3 Monate Plus.
Dein Plan
FÜR ALLE
Gratis
kostenlos
Startphase · Plus offen bis 31.8.2027
inklusive
KI-Tutor, 10 Fragen am Tag
3 Lernstapel im Monat
Lernseiten und Lernkarten
Checkliste, Gruppen, Challenges, Kalender
Ist schon dabei
JETZT GRATIS
FÜR DIE HEISSE PHASE
Plus
Preis folgt
bis 31.8.2027 für alle offen
aktiv bis 31.8.2027
Tutor: 50 Fragen am Tag
Fotos und mündlich im Tutor
KI-Übungen, Probetest, Matura
Podcasts, 20 Lernstapel
Bald verfügbar
FÜR DICH UND EINE FREUNDIN
Duo
Preis folgt
für 2 Konten
nicht dabei
Plus für euch beide
Eigene Stapel, eigener Verlauf
Eine Rechnung
Bald verfügbar
OHNE ABO
Schularbeits-Pass
Preis folgt
einmal, 7 Tage Plus
nicht dabei
Eine Woche alles von Plus
Endet von selbst
Nichts zu kündigen
Bald verfügbar
Deine Schule kann Plus für alle holen.
Lehrkraft davon erzählen
258
TAGE ALLES OFFEN
Startphase
bis 31.8.2027 · alles offen
Gründer-Plus
1.9.2027–30.11.2027 · für dich
Danach
Gratis oder Plus
Alle Plus-Funktionen
10 von 10 aktiv, bis 31.8.2027.
Alle
10
Aktiv
10
Noch nicht freigeschaltet
0
TUTOR
50/Tag
50 Tutor-Fragen am Tag
Statt 10. Für lange Abende vor der Schularbeit.
aktiv bis 31.8.2027
heute 0 von 50
TUTOR
x² − 5x + 6
Fotos im Tutor
Heft, Arbeitsblatt oder Tafel fotografieren und fragen.
aktiv bis 31.8.2027
TUTOR
Mündlich abfragen
Laut erklären, der Tutor hört zu und fragt nach.
aktiv bis 31.8.2027
ÜBEN
Was ist eine Funktion?
Eigene Übungen mit KI
Übungen und Lernkarten zu deinem Stoff.
aktiv bis 31.8.2027
ÜBEN
2
Probetests
Aufgebaut wie eine Schularbeit, mit Lösungen.
aktiv bis 31.8.2027
ÜBEN
Teil 1
Teil 2
Matura-Training
Aufgaben im Format der Matura.
aktiv bis 31.8.2027
HÖREN & HOCHLADEN
Quadratische Gleichungen
04:12 / 11:30
Podcasts
Deinen Stoff anhören, im Bus oder im Bett.
aktiv bis 31.8.2027
HÖREN & HOCHLADEN
Gratis
Plus
20 Lernstapel im Monat
Statt 3. Bis zu 50 Dateien pro Stapel.
aktiv bis 31.8.2027
Dezember: 0 von 20
HÖREN & HOCHLADEN
Lernseite
Übung
Probetest
Übungen beim Hochladen
Aus deinem Stoff baut Prepped auch Übungen und Probetests.
aktiv bis 31.8.2027
HÖREN & HOCHLADEN
Bitte mehr Beispiele mit Brüchen
Nochmal bauen
Nochmal mit Hinweis
Ein Thema mit deinem Hinweis neu bauen lassen.
aktiv bis 31.8.2027
Was fehlt dir?
Wünsch dir was.
Dein Wunsch
Eine Funktion, die hier noch fehlt.
Wünschen
IM GRUNDPAKET · IMMER DABEI
KI-Tutor, 10 Fragen am Tag
inklusive
3 Lernstapel im Monat
inklusive
Lernseiten und Lernkarten
inklusive
Checkliste vor jeder Schularbeit
inklusive
Gruppen, Challenges, Kalender
inklusive
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Bald verfügbar · Alle 10 · Aktiv 10 · Noch nicht freigeschaltet 0 · Wünschen

### leer-konto-profil  
`/konto/profil` · Screenshot `shots/app/leer-konto-profil.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · PROFIL
Profil
So kennen dich andere in Prepped.
Leo Test
@nora.neu
#3075
Schüler:in
Gründer
Avatar
Dein Profilbild aus Bausteinen – kein Foto nötig. Sehen können es Leute aus deinen Gruppen und Klassen.
Form
Farbe
Figur
Extras
Muster
Lachen
Eckig
Katze
Geist
Bär
Stern
Speichern
Profilbild
Deine Initialen auf einer Farbe. Fotos gibt es bewusst nicht, das ist sicherer.
Name
Lehrkräfte finden dich damit beim Hinzufügen. Deine feste Nummer (deine öffentliche ID, eindeutig, ändert sich nie): #3075
Speichern
Benutzername und Nummer
@nora.neu
Zum Anmelden. Punkt, Unterstrich und Bindestrich zählen gleich – niemand kann sich mit einem fast gleichen Namen als du ausgeben.
Benutzernamen ändern
#3075
Deine feste Nummer. Lehrkräfte finden dich damit beim Hinzufügen.
Kopieren
ID
Deine ID: P-YUZ77X
Damit findet dich der Support, ohne dass du Name oder Mail nennen musst.
Kopieren
Wer sieht was?
ANGABE	SICHTBAR FÜR
Benutzername, Nummer, Profilbild	Leute in deinen Klassen und Gruppen
Vor- und Nachname	Lehrkräfte und der Admin
E-Mail-Adresse	Nur du und der Admin
Blockiert
Diese Personen können dich nicht einladen und sehen dein Profil nicht. Sie erfahren nicht, dass du sie blockiert hast.
Du hast niemanden blockiert. Blockieren geht im Profil einer Person und in der Mitgliederliste einer Gruppe.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Form · Farbe · Figur · Extras · Muster · Lachen · Eckig · Katze · Geist · Bär · Stern · Speichern · Benutzernamen ändern · Kopieren
Platzhalter: „Nachname“ · „Vorname“

### leer-konto-schule  
`/konto/schule` · Screenshot `shots/app/leer-konto-schule.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · SCHULE & KLASSEN
Schule & Klassen
Wo du lernst und in welchen Klassen und Gruppen du bist.
Meine Schulen
Du bist noch keiner Schule zugeordnet. Such unten deine Schule – oder bleib ohne Schule.
Schule hinzufügen
Schule
Schul-Code (optional)
Damit ist die Schule gleich bestätigt. Mit einer Schul-Mail-Adresse geht es auch ohne Code.
Schule hinzufügen
Klassen und Gruppen
Du bist noch in keiner Klasse oder Gruppe. Mit einem Code von deiner Lehrkraft kommst du hinein.
Freund:innen einladen
Dein persönlicher Link. Wunsch-Link, Fortschritt und Belohnungen findest du unter Freunde einladen.
http://localhost:3000/e/WWCQUTUY
Link kopieren
Code: WWCQ-UTUY
0 Personen haben sich über deinen Link angemeldet.
Code einlösen
Ein Feld für alle Codes: Klassen-Code, Gruppen-Code, Zugangscode oder Plus-Code. Prepped erkennt selbst, was es ist.
Einlösen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Schule hinzufügen · Link kopieren · Einlösen
Platzhalter: „Name, Ort, PLZ oder Adresse deiner Schule“ · „z. B. ABCD-EFGH“

### leer-konto-sicherheit  
`/konto/sicherheit` · Screenshot `shots/app/leer-konto-sicherheit.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO · ANMELDUNG & SICHERHEIT
Anmeldung & Sicherheit
Wie du dich anmeldest und wie dein Konto geschützt ist.
E-Mail-Adresse
Für „Passwort vergessen“ und Nachrichten von Prepped. Nur du und der Admin sehen sie.
nora.neu@test.at
bestätigt
Ändern
So meldest du dich an
Code per Mail
6-stelliger Code an deine E-Mail, ohne Passwort
an
Passwort
Zuletzt geändert am 16.12.2026
Ändern
Passkeys
Mit Fingerabdruck oder Gesicht anmelden, ohne Passwort
Tipp
Hinzufügen
Passwort ändern
Aktuelles Passwort
Neues Passwort
Neues Passwort wiederholen
Passwort ändern
Passwort vergessen? Über „Passwort vergessen“ beim Login bekommst du einen Link an deine E-Mail-Adresse.
Passkeys
Mit einem Passkey meldest du dich ohne Passwort an – mit Face ID, Fingerabdruck oder der PIN deines Geräts. Das Geheimnis bleibt auf deinem Gerät.
Passkey hinzufügen
Zwei-Faktor-Anmeldung
aus
Empfohlen, wenn du dein Passwort auch woanders benutzt. Ersatzcodes bekommst du beim Einschalten.
Freiwillig: Beim Anmelden zusätzlich ein Code aus einer Authenticator-App am Handy. Dann kommt niemand in deinen Account, auch wenn er dein Passwort kennt. Empfohlen für Admin und Lehrkräfte.
Dein Passwort
Zwei-Faktor-Anmeldung einrichten
Angemeldete Geräte
Hier bist du gerade angemeldet. Kennst du ein Gerät nicht, melde es ab und ändere dein Passwort.
Linux-PC · Chrome
angemeldet vor 7 Minuten
dieses Gerät
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Ändern · Passwort ändern · Passkey hinzufügen · Zwei-Faktor-Anmeldung einrichten
Platzhalter: „neue Adresse“

### leer-konto  
`/konto` · Screenshot `shots/app/leer-konto.png`

```text
Leo Test
@nora.neu · #3075
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO
Hallo Leo
Leo Test
@nora.neu
#3075
Schüler:in
Gründer
KONTO-CHECK
2 / 5
3 kleine Schritte fehlen noch.
E-Mail bestätigen
(erledigt)
Schule wählen
(offen)
Los
Erinnerungen per Mail
(erledigt)
Passkey hinzufügen
(offen)
Los
Zwei-Faktor einschalten
(offen)
Los
Profil
Name, @nora.neu, Nummer #3075
Schule & Klassen
Noch keine Schule
Mitgliedschaft
Plus (Startphase) bis 31.8.2027
Anmeldung & Sicherheit
2 Tipps offen
Benachrichtigungen
4 von 4 Mails an
Darstellung & Hilfe
Hell oder dunkel · Tour · Hilfe
Daten & Privatsphäre
KI-Tutor noch nicht erlaubt · Daten laden · löschen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden

### leer-kurse  
`/kurse` · Screenshot `shots/app/leer-kurse.png`

```text
KURSE
Meine Kurse
Stoff, Prüfungen und Abgaben.
Noch in keinem Kurs
Mit dem Code deiner Lehrkraft kommst du in ihren Kurs – mit Stoff, Prüfungen und Abgaben.
Code eingeben
Erst mal allein lernen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-merkzettel  
`/merkzettel` · Screenshot `shots/app/leer-merkzettel.png`

```text
LERNEN
Merkzettel
Was du mit „Merken“ markiert hast. Gilt nur in diesem Browser.
Noch nichts gemerkt – tipp bei einem Thema auf „Merken“.
Zu den Fächern
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-mitschriften  
`/mitschriften` · Screenshot `shots/app/leer-mitschriften.png`

```text
HOCHLADEN
Mitschrift hochladen
Gute Mitschrift oder Arbeitsblatt? Lad sie hoch, daraus können Lernseiten werden.
Dateien hierher ziehen oder auswählen
Foto vom Heft, PDF oder Arbeitsblatt. Mehrere auf einmal gehen auch.
Dateien wählen
Fotos (JPG, PNG, HEIC), PDF, Word (DOC, DOCX), GoodNotes, PowerPoint, Text, Code, höchstens 50 MB pro Datei. Bei GoodNotes am besten „Exportieren → PDF“, die .goodnotes-Datei geht aber auch.
Fach / Thema
Allgemein / neues Thema
Chemie allgemein
Formelsammlung
Kohlenwasserstoffe
Biologie allgemein
Tierlexikon
Genetik
Flächen unter Kurven
Integralrechnung
Latein allgemein
Rom
Christen im Römischen Reich
Übungen für die 1. Schularbeit
Mathematik allgemein
Formelsammlung
Integralrechnung
Lineare Funktionen
Flächen unter Kurven
P75 Kurvendiskussion
Allgemein / neues Thema
Notiz (optional)
Deine Datei geht an die Lehrkraft deines Kurses (oder an den Admin), die Klasse sieht sie nicht. Die Lehrkraft prüft sie und baut daraus vielleicht Lernstoff. Bitte nichts Privates hochladen (keine Fotos von Personen, keine Namen oder Adressen).
Deine Dateien
Noch keine Dateien
Was du oben hochlädst, steht dann hier. Sobald deine Lehrkraft daraus Lernstoff macht, bekommt die Datei einen Haken.
Erste Datei wählen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Allgemein / neues Thema
Platzhalter: „z. B. Mitschrift vom 12.11., Seite 2 fehlt“

### leer-notenrechner  
`/notenrechner` · Screenshot `shots/app/leer-notenrechner.png`

```text
Prepped
Ratgeber
Notenrechner
Ohne Anmeldung · bleibt in deinem Browser
Punkte rein, Note raus.
Rechne die Punkte deiner Schularbeit in eine Note um und schau, was du bei der nächsten Schularbeit brauchst.
Wichtig: Den Schlüssel legt deine Lehrkraft fest.
In Österreich gibt es keinen gesetzlichen Notenschlüssel in Prozent. Die Leistungsbeurteilungsverordnung (LBVO) beschreibt die fünf Noten nur mit Worten. Trag darum den Schlüssel ein, den deine Lehrkraft angibt. Die Voreinstellungen unten sind nur Beispiele.
Mehr dazu im Ratgeber: Notenschlüssel bei der Schularbeit
1. Punkte in eine Note umrechnen
Deine Punkte
Punkte insgesamt
Notenschlüssel
Vorlage
Beispiel A: 89 / 76 / 63 / 50 %
Beispiel B: 90 / 80 / 65 / 50 %
Beispiel C: 87 / 75 / 62 / 50 %
Eigener Schlüssel
Beispiel, deine Lehrkraft legt den Schlüssel fest.
1 · Sehr gut ab (%)
2 · Gut ab (%)
3 · Befriedigend ab (%)
4 · Genügend ab (%)
DEINE NOTE
Trag deine Punkte ein.
Punkte je Note · 48
Note	Punkte	ab %
1 · Sehr gut	43 bis 48	89 %
2 · Gut	37 bis 42	76 %
3 · Befriedigend	31 bis 36	63 %
4 · Genügend	24 bis 30	50 %
5 · Nicht genügend	0 bis 23	–
2. Welche Note brauchst du noch?
Trag deine bisherigen Noten in einem Fach ein. Der Rechner sagt dir, was du bei der nächsten Schularbeit für dein Ziel brauchst. Die Punkte rechnet er mit dem Schlüssel von oben um.
Noch keine Noten. Trag unten ein, was du bisher hast – Schularbeiten, Tests, Mitarbeit, Hausübungen.
Art
Schularbeit
Test
Mitarbeit
Hausübung
Note
1
2
3
4
5
+ Note dazu
Standard: Schularbeiten zählen doppelt, alles andere einfach. ×0 = zählt nicht.
ZIEL IM ZEUGNIS
1
2
3
4
Für den Zweier brauchst du bei der nächsten Schularbeit mindestens einen Zweier.
Nach dem Notenschlüssel heißt das: mindestens 76 % der Punkte (bei 48 Punkten ab 37).
Nur eine Schätzung. In Österreich legt die Lehrkraft die Note gesamthaft fest (LBVO): Alle Leistungen des Jahres zählen, spätere oft stärker. Einen fixen Durchschnitt gibt es nicht.
Bleibt nur in diesem Browser gespeichert, nichts geht an uns. Alles zurücksetzen
Deine Noten im Blick behalten
In Prepped merkt sich der Notenrechner deine Noten pro Fach, und du siehst direkt, was bis zur nächsten Schularbeit noch zu lernen ist.
Zum Notenrechner in Prepped
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · + Note dazu · 1 · 2 · 3 · 4 · Alles zurücksetzen

### leer-postfach  
`/postfach` · Screenshot `shots/app/leer-postfach.png`

```text
Postfach
Mitteilungen, Antworten und Fristen an einem Ort.
Alles
0
Nichts Neues. Alles erledigt.
Zu Heute
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-preise  
`/preise` · Screenshot `shots/app/leer-preise.png`

```text
Startphase läuft bis 31. August 2027
Alles gratis.
Auch Plus.
Bis 31. August 2027 ist alles gratis. Wer sich bis dahin registriert, bekommt danach 3 Monate Plus. Es startet kein Abo.
Kostenlos starten
Pläne vergleichen
Unter 14? Die KI-Funktionen schalten wir frei, sobald deine Eltern per Mail zugestimmt haben. Alles andere geht sofort.
STARTPHASE-TICKET
Alles drin.
0 €.
KI-Tutor, 50 Fragen am Tag
Probetest, Matura, Podcast
Foto prüfen, mündlich üben
GÜLTIG BIS
31.8.
2027
GRÜNDER-VORTEIL
+3 Monate Plus geschenkt
Für alle, die sich bis 31.8.2027 registrieren.
PLÄNE
Für dich. Für deine Schule.
Gratis reicht für den Alltag. Plus ist für die heiße Phase vor Schularbeit und Matura. Schulen bekommen Plus für alle.
Monatlich
Jährlich
Preise für Plus folgen vor Ende der Startphase
FÜR ALLE
Gratis
0 €
Grundfunktionen
KI-Tutor: 10 Fragen pro Tag
3 Lernstapel pro Monat
Lernseiten und Lernkarten aus deinem Stoff
Checkliste vor jeder Schularbeit
Gruppen, Challenges, Kalender
Kostenlos starten
JETZT GRATIS
FÜR DIE HEISSE PHASE
Plus
Preis folgt
bis 31.8.2027 gratis für alle
KI-Tutor: 50 Fragen pro Tag
Foto deiner Rechnung prüfen
Mündlich abfragen lassen
Eigene Übungen mit KI
Probetest mit Note, Matura-Training
Podcast und mehr Lernstapel
Plus gratis nutzen
FÜR EINE SCHULE
Schul-Plan
Auf Anfrage
pro Schule, nicht pro Kind
Plus für alle bestätigten Schulmitglieder
Eigenes KI-Budget der Schule
Lehrkräfte geben Stoff frei
Eigene Schulseite auf Prepped
Schule anfragen
FÜR SCHULEN & TRÄGER
Mehrere Schulen
Auf Anfrage
Schulverbund, Bildungsdirektion, Träger
Schul-Plan für alle eure Schulen
Auftragsverarbeitungsvertrag auf Anfrage
Eigene Ansprechperson
Gespräch vereinbaren
GRUPPEN-PASS
Zehn Leute. Plus für alle.
Hat eure Lerngruppe 10 Mitglieder mit bestätigter E-Mail, bekommen alle in der Gruppe Plus.
Gruppe anlegen
Für deine Klasse, deinen Kurs oder deine Lernrunde.
Einladungslink teilen
Per WhatsApp, Mail oder im Klassenchat.
10 bestätigte Mitglieder
Jede:r bestätigt die eigene E-Mail. Dann ist Plus für alle frei.
8 von 10 bestätigt
6B
6B · Mathe-Crew
Lerngruppe · 8 Mitglieder
Gruppen-Pass
LM
Lena
JK
Jonas
AS
Aylin
MB
Max
SR
Sara
TP
Tim
NH
Nora
EK
Emil
frei
Bestätigte Mitglieder
8 / 10
prepped.at/g/mathe-crew-6b
Link kopieren
GRÜNDER-VORTEIL
Früh dabei? Lohnt sich.
Wer sich bis 31. August 2027 registriert, bekommt nach der Startphase noch 3 Monate Plus geschenkt. Automatisch, ohne Zahlungsdaten. Die 3 Monate enden von selbst, es startet kein Abo.
HEUTE
Registrieren
Mit E-Mail, in einer Minute.
BIS 31.8.2027
Startphase: alles gratis
Gratis und Plus für alle. Probier alles aus, so viel du willst.
DANACH
3 Monate Plus
Dein Gründer-Vorteil.
DANN
Du entscheidest
Gratis-Plan bleibt, Plus nur, wenn du (bzw. deine Eltern) es aktiv buchst.
VERGLEICH
Alles im Vergleich.
Ehrlich und vollständig. In der Startphase ist alles aus der Plus-Spalte für alle frei.
FUNKTION
Gratis
0 €
Plus
Preis folgt
Schul-Plan
auf Anfrage
Schulen & Träger
auf Anfrage
LERNEN
Stoff hochladen
Foto, PDF, Word, GoodNotes
Lernstapel pro Monat	3	mehr	mehr	mehr
Lernseiten und Lernkarten aus deinem Stoff
Beim Hochladen auch Übungen und Probetests bauen	–
Thema mit eigenem Hinweis neu bauen	–
Podcast und Hörfassung	–
KI-TUTOR
Fragen pro Tag	10	50	50	50
Kennt deinen Stoff, gibt Tipps statt Lösungen
Foto deiner Rechnung prüfen
Heft, Arbeitsblatt oder Tafel
Mündlich abfragen	–
ÜBEN UND PRÜFEN
Checkliste vor jeder Schularbeit
Eigene Übungen mit KI	–
Probetest mit Note 1 bis 5	–
Matura-Training	–
GEMEINSAM
Gruppen, Challenges, Prüfungskalender
Gruppen-Pass
Plus für alle ab 10 bestätigten Mitgliedern
FÜR SCHULEN
Plus für alle bestätigten Schulmitglieder	–	–
Eigenes KI-Budget der Schule	–	–
Mehrere Schulen gemeinsam	–	–	–
Auftragsverarbeitungsvertrag (AVV)
auf Anfrage
–	–	auf Anfrage	auf Anfrage
Eigene Ansprechperson	–	–	–
Startphase: bis 31.8.2027 ist alles aus Plus gratis.
FRAGEN ZU PREISEN
Kurz und ehrlich.
Auch für deine Eltern. Noch was offen? Schreib uns über Kontakt.
Was kostet Prepped jetzt?
Nichts. In der Startphase bis 31. August 2027 ist alles gratis, auch alle Plus-Funktionen. Es startet kein Abo. Unter 14? Die KI-Funktionen schalten wir frei, sobald deine Eltern per Mail zugestimmt haben. Alles andere geht sofort.
Was passiert nach dem 31. August 2027?
Wie funktioniert der Gruppen-Pass?
Unsere Schule will Prepped. Wie geht das?
Be prepped.
Be
Kostenlos starten
Demo ohne Anmeldung
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-pruefungen  
`/pruefungen` · Screenshot `shots/app/leer-pruefungen.png`

```text
LERNEN
Prüfungen
Was wann drankommt.
Prüfung eintragen
Kommende
Noch keine Prüfung eingetragen
Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Bist du in einer Klasse, kommen ihre Prüfungen automatisch dazu.
Prüfung eintragen
Klasse beitreten
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-suche  
`/suche` · Screenshot `shots/app/leer-suche.png`

```text
Suche
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo
Platzhalter: „z. B. Hückel, Addition, Schularbeit …“

### leer-tutor  
`/tutor` · Screenshot `shots/app/leer-tutor.png`

```text
+ Neues Gespräch
Worum geht's?
Alle Fächer
Chemie
Biologie
Mathematik
Alle Fächer
Noch keine Gespräche
Frag einfach los, zum Beispiel:
Erklär mir Genetik einfach
Stell mir 5 Fragen zu Brüchen
Wie lerne ich für die Schularbeit?
Gespräche von Lernseiten →
KI-Tutor
Alle Fächer
Du schreibst mit einer KI, nicht mit einem Menschen. Sie kann Fehler machen. Bitte keine persönlichen Daten eingeben (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Das Gespräch wird für dich gespeichert (nur du siehst es) und nach 90 Tagen ohne neue Nachricht gelöscht.
Hallo! Womit fangen wir an?
Frag mich zu deinem ganzen Stoff – ich kenne den Stoff deiner Kurse und deine nächsten Prüfungen.
Bevor du loslegst
Deine Fragen, der Gesprächsverlauf, mitgeschickte Fotos, deine Antworten bei Übungen „In eigenen Worten“ und passende Ausschnitte aus deinem Lernstoff gehen an Anthropic PBC, San Francisco, USA (KI-Modell „Claude“), damit die KI antworten kann. Fragst du nach deinen Abgaben, Fehlern oder Prüfungen, schaut der Tutor dort nach und schickt auch diesen Stand mit (z. B. abgehakte Beispiele, Einträge aus dem Fehlerheft). Dein Name wird nicht mitgeschickt. Sprichst du mit 🎙, geht deine Aufnahme zum Abschreiben an ElevenLabs Inc. (USA); Prepped speichert die Aufnahme nicht, nur den abgeschriebenen Text im Gespräch. Die Daten werden in den USA verarbeitet, wo der Datenschutz nicht so streng ist wie in der EU (abgesichert mit EU-Standardvertragsklauseln). Laut Anbieter werden sie nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht. Du kannst die Zustimmung jederzeit unter „Mein Konto“ widerrufen. Mehr in der Datenschutzerklärung
Ich bin mindestens 14 Jahre alt – oder meine Eltern haben über den Link in ihrer E-Mail zugestimmt.
Einverstanden, Tutor nutzen
1 von 3
Deine Gespräche
Links stehen deine bisherigen Gespräche – „+ Neues Gespräch“ startet frisch.
Überspringen
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Alle Fächer · Erklär mir Genetik einfach · Stell mir 5 Fragen zu Brüchen · Wie lerne ich für die Schularbeit? · Einverstanden, Tutor nutzen · Überspringen · Weiter

### leer-uebungen-dranbleiben  
`/uebungen/dranbleiben` · Screenshot `shots/app/leer-uebungen-dranbleiben.png`

```text
ÜBEN
DRANBLEIBEN
Dranbleiben BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Ein kleines Tagesziel, eine Serie, die mitzählt, und ein Lernplan bis zur Prüfung.
0 %
0/10 MIN.
HEUTE
0 von 10 Minuten – noch 10.
Zählt die Zeit, während du Übungen löst (Lernseiten, Übungssets, Fehlerheft, Probeschularbeit).
5
10
15
20
30
45
60
10
Minuten pro Tag
Aufgaben pro Tag
Minuten pro Tag
Serie
Joker dieser Woche: noch frei
0
Tage in Folge mit Tagesziel
Einen verpassten Tag pro Woche rettet der Joker.
Lernplan bis zur Prüfung
Wähle eine Prüfung: Prepped verteilt ihre Themen auf die Tage bis dahin. Der letzte Tag ist zum Wiederholen.
Keine Prüfung mit Themen
Trag deine nächste Prüfung ein und wähl aus, was drankommt – dann gibt's hier einen Lernplan.
Prüfung eintragen
Alle Prüfungen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · 10 · Minuten pro Tag

### leer-uebungen-erklaeren  
`/uebungen/erklaeren` · Screenshot `shots/app/leer-uebungen-erklaeren.png`

```text
ÜBEN
ERKLÄR'S MIR ZURÜCK
Erklär's mir zurück
Erklär ein Thema in deinen eigenen Worten. Der Tutor vergleicht mit dem Lernstoff und zeigt dir, was schon sitzt und wo noch Lücken sind.
Welches Thema willst du erklären?
Wähl ein Thema aus deinen Fächern. Am besten eines, das du gerade gelernt hast.
Fach und Thema
Thema wählen …
Formelsammlung
Kohlenwasserstoffe
Tierlexikon
Genetik
Flächen unter Kurven
Thema wählen …
Los geht's
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Thema wählen … · Los geht's

### leer-uebungen-fehlerheft-training  
`/uebungen/fehlerheft/training` · Screenshot `shots/app/leer-uebungen-fehlerheft-training.png`

```text
ÜBEN
FEHLERHEFT
FEHLER-TRAINING
Fehler-Training
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
Heute ist nichts dran
Heute ist kein Fehler dran. Schau morgen wieder vorbei!
Zurück zum Fehlerheft
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-uebungen-fehlerheft  
`/uebungen/fehlerheft` · Screenshot `shots/app/leer-uebungen-fehlerheft.png`

```text
ÜBEN
FEHLERHEFT
Fehlerheft
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
Nichts offen – falsche Antworten aus Übungen landen automatisch hier.
Übungsset bauen
Dein Fehlerheft
Was du in Übungen falsch hattest, landet hier automatisch. Übst du es nochmal richtig, ist es erledigt.
Verstanden
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Verstanden

### leer-uebungen-matura  
`/uebungen/matura` · Screenshot `shots/app/leer-uebungen-matura.png`

```text
← Üben
Matura-Training
MATURA · TRAINING
Matura-Training Plus
– Startphase: Plus gratis bis 31.8.2027
Aufgaben wie bei der Matura – in den echten Formaten, aber jedes Mal neu. Am besten im Prüfungsmodus mit Uhr.
ÜBUNG
keine offizielle Matura-Aufgabe
1 · FACH WÄHLEN
Mathematik (AHS)
Teil 1 nach Grundkompetenzen, Teil 2 mit vernetzten Aufgaben
Angewandte Mathematik (BHS)
Teil A und Teil B mit Aufgaben im Kontext
Schreibaufgaben in den Matura-Textsorten
Englisch
Reading, Language in Use, Writing
Spanisch
Lesen, Sprachverwendung im Kontext, Schreiben
Französisch
Lesen, Sprachverwendung im Kontext, Schreiben
Italienisch
Lesen, Sprachverwendung im Kontext, Schreiben
Latein
Übersetzung und Interpretation
Mündliche Matura (jedes Fach)
Themenbereich üben: Wiedergeben, Anwenden, Bewerten
2 · TEIL
Teil 1
Teil 2
3 · INHALTSBEREICH
Gemischt
AG
FA
AN
WS
DEIN SET
Fach
Mathematik (AHS)
Teil
Teil 1
Zeit im Prüfungsmodus
60 Min.
Format
wie Zentralmatura
Matura-Set bauen →
Vorschlag für den Prüfungsmodus: 60 Minuten
PROBE-MATURA AUF ZEIT
Alles auf einmal wie am Prüfungstag: Uhr, Teil 1 und Teil 2, Note nach dem offiziellen Schlüssel.
Probe-Matura starten
mit Note
ECHTE MATURA-AUFGABEN
Die Aufgaben und Lösungen der bisherigen Matura-Termine gibt es frei beim Bildungsministerium. Die KI hier baut neue Aufgaben im selben Format – sie kann Fehler enthalten. Im Zweifel mit den offiziellen Lösungen oder deiner Lehrkraft vergleichen.
Frühere Termine
matura.gv.at öffnen ↗
FORMELSAMMLUNG (MATHEMATIK)
Die offizielle Formelsammlung (Stand 1. Dezember 2022) darfst du bei der Matura verwenden – also auch beim Üben. Die Aufgaben hier verwenden ihre Schreibweise.
Zur Formelsammlung
zum Nachschlagen
1 von 3
Fach wählen
Mathematik (AHS oder BHS), Deutsch, Englisch, weitere Sprachen, Latein oder die mündliche Matura.
Überspringen
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Mathematik (AHS) Teil 1 nach Grundkompetenzen, Teil 2 mit vernetzten Aufgaben · Angewandte Mathematik (BHS) Teil A und Teil B mit Aufgaben im Kontext · Deutsch Schreibaufgaben in den Matura-Textsorten · Englisch Reading, Language in Use, Writing · Spanisch Lesen, Sprachverwendung im Kontext, Schreiben · Französisch Lesen, Sprachverwendung im Kontext, Schreiben · Italienisch Lesen, Sprachverwendung im Kontext, Schreiben · Latein Übersetzung und Interpretation · Mündliche Matura (jedes Fach) Themenbereich üben: Wiedergeben, Anwenden, Bewerten · Matura-Set bauen → · Überspringen · Weiter

### leer-uebungen-neu  
`/uebungen/neu` · Screenshot `shots/app/leer-uebungen-neu.png`

```text
ÜBEN
NEUES ÜBUNGSSET
Neues Übungsset Plus
– Startphase: Plus gratis bis 31.8.2027
Die KI baut dir Übungen aus genau dem Stoff, den du gerade lernst.
Fach
Chemie
Biologie
Mathematik
Chemie
Themen
Formelsammlung
Kohlenwasserstoffe
Übungsarten
Quiz (Auswahl)
Richtig oder falsch
Lückentext
Zuordnen
Reihenfolge
Rechnen
Fehler finden
In eigenen Worten
Vokabeln
Lernkarten
Aufgaben mit Lösung und Tipps
Schreibaufgabe (KI korrigiert)
Schwierigkeit
i
leicht
mittel
schwer (wie bei der Schularbeit)
gemischt, von leicht nach schwer
Wie viele Aufgaben?
etwa 10
etwa 20
etwa 30
etwa 10
Übungsset bauen
Die KI braucht meist 20–60 Sekunden. KI-Übungen können Fehler enthalten – wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Chemie · i · gemischt, von leicht nach schwer · etwa 10 · Übungsset bauen

### leer-uebungen-notenrechner  
`/uebungen/notenrechner` · Screenshot `shots/app/leer-uebungen-notenrechner.png`

```text
ÜBEN
NOTENRECHNER
Was brauche ich für den Zweier? BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Trag deine bisherigen Noten ein – der Rechner sagt dir, was du bei der nächsten Schularbeit brauchst.
Chemie
Biologie
Mathematik
Bisher in Chemie
noch keine Noten
Noch keine Noten. Trag unten ein, was du bisher hast – Schularbeiten, Tests, Mitarbeit, Hausübungen.
Art
Schularbeit
Test
Mitarbeit
Hausübung
Schularbeit
Note
1
2
3
4
5
2
+ Note dazu
Gewichtung
ZIEL IM ZEUGNIS
1
2
3
4
Für den Zweier brauchst du bei der nächsten Schularbeit mindestens einen Zweier.
Nach dem Notenschlüssel heißt das: mindestens 76 % der Punkte (bei 48 Punkten ab 37).
Punkte auf der Schularbeit
Nur eine Schätzung. In Österreich legt die Lehrkraft die Note gesamthaft fest (LBVO): Alle Leistungen des Jahres zählen, spätere oft stärker. Einen fixen Durchschnitt gibt es nicht.
Gespeichert.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Schularbeit · 2 · + Note dazu · Gewicht Schularbeit: ×2 · Gewicht Test: ×1 · Gewicht Mitarbeit: ×1 · Gewicht Hausübung: ×1 · 1 · 3 · 4

### leer-uebungen-probe-matura  
`/uebungen/probe-matura` · Screenshot `shots/app/leer-uebungen-probe-matura.png`

```text
ÜBEN
PROBE-MATURA
Einmal Matura, bevor sie zählt. BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Eine ganze Matura (oder eine kurze Probe) mit Uhr, Teil 1 und Teil 2, Punkten und Note nach dem offiziellen Beurteilungsschlüssel. Die KI baut jedes Mal neue Aufgaben in den Matura-Formaten.
Lieber einzelne Teile üben? → Matura-Training
Bitte stimme zuerst im Tutor dem Hinweis zur KI zu – dann baut die KI deine Probe-Matura.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-uebungen-probeschularbeit  
`/uebungen/probeschularbeit` · Screenshot `shots/app/leer-uebungen-probeschularbeit.png`

```text
ÜBEN
PROBESCHULARBEIT
Probieren, bevor es zählt. BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Eine Probeschularbeit aus deinem Stoff: mit Uhr, Punkten und Note nach dem Notenschlüssel. Danach weißt du, wo die Punkte geblieben sind.
Fach
Chemie
Biologie
Mathematik
Chemie
Themen
Formelsammlung
Kohlenwasserstoffe
Dauer
Kurz
20 min · etwa 4 Aufgaben
Halbe Stunde
30 min · etwa 5 Aufgaben
Wie echt
50 min · etwa 7 Aufgaben
Notenschlüssel (Beispiel: ab 89 / 76 / 63 / 50 %)
Probeschularbeit erstellen
Die KI braucht meist 20–60 Sekunden. Die Uhr läuft erst, wenn du auf „Los“ tippst.
Standard-Notenschlüssel: ab 89 / 76 / 63 / 50 % für 1 / 2 / 3 / 4. Hat deine Lehrkraft einen eigenen, trag ihn beim Start ein – Prepped merkt ihn sich fürs Fach.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Chemie · Kurz 20 min · etwa 4 Aufgaben · Halbe Stunde 30 min · etwa 5 Aufgaben · Wie echt 50 min · etwa 7 Aufgaben · Probeschularbeit erstellen

### leer-uebungen-schritte  
`/uebungen/schritte` · Screenshot `shots/app/leer-uebungen-schritte.png`

```text
ÜBEN
SCHRITT FÜR SCHRITT LÖSEN
Schritt für Schritt selbst lösen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Du rechnest, Prepped schaut mit: Schreib deinen Lösungsweg Zeile für Zeile. Jede Zeile kannst du prüfen lassen – und wenn du hängst, gibt es einen Tipp statt der Lösung.
Damit die KI deine Schritte prüfen kann, stimme zuerst im Tutor dem Hinweis zur KI zu.
Zum Tutor
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-uebungen-simulationen  
`/uebungen/simulationen` · Screenshot `shots/app/leer-uebungen-simulationen.png`

```text
ÜBEN
SIMULATIONEN
Simulationen zum Ausprobieren
Schieb an den Reglern und schau, was passiert: Wurf, Pendel, Feder, Stromkreis, Wachstum, Sparen und Kredit. Mit „Kurve merken“ vergleichst du zwei Einstellungen.
Alle
Physik
Mathematik
Wirtschaft
PHYSIK
Schiefer Wurf
Ein Ball wird mit der Geschwindigkeit v₀ unter dem Winkel α abgeworfen (ohne Luftwiderstand). Wie weit und wie hoch fliegt er?
PHYSIK
Fadenpendel
Ein Pendel schwingt hin und her. Hängt die Schwingungsdauer von der Länge, vom Winkel oder von g ab? Gestrichelt: die Näherung für kleine Winkel.
PHYSIK
Federpendel mit Dämpfung
Eine Masse schwingt an einer Feder. Mit Dämpfung wird die Schwingung immer kleiner – bei starker Dämpfung schwingt sie gar nicht mehr.
PHYSIK
Freier Fall mit Luftwiderstand
Ein Fallschirmspringer fällt: Der Luftwiderstand wächst mit der Geschwindigkeit, bis er so groß wie die Gewichtskraft ist. Gestrichelt: der Fall ohne Luft.
PHYSIK
Schiefe Ebene mit Reibung
Ein Klotz rutscht eine schiefe Ebene hinunter. Die Hangabtriebskraft zieht ihn nach unten, die Reibung bremst. Ist der Winkel zu klein, bleibt er liegen.
PHYSIK
Ohmsches Gesetz: Reihe und parallel
I = U / R: Je größer der Widerstand, desto flacher die Gerade. In Reihe addieren sich die Widerstände, parallel wird der Gesamtwiderstand kleiner.
MATHEMATIK
Exponentielles Wachstum und Zerfall
N(t) = N₀ · aᵗ mit a = 1 + p/100. Ist p negativ, nimmt die Menge ab (Zerfall) – nach jeder Halbwertszeit ist nur mehr die Hälfte da.
WIRTSCHAFT
Zinseszins mit Sparrate
Startkapital und jeden Monat eine Sparrate – die Zinsen bringen selbst wieder Zinsen. Gestrichelt: nur das, was du einzahlst. (Monatlich verzinst mit dem passenden Monatszinssatz, ohne KESt.)
WIRTSCHAFT
Kredit mit Annuität
Ein Kredit wird mit gleich hohen Monatsraten (Annuität) zurückgezahlt. Am Anfang ist der Zinsanteil groß, deshalb sinkt die Restschuld zuerst langsam.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-uebungen  
`/uebungen` · Screenshot `shots/app/leer-uebungen.png`

```text
LERNEN
Üben
Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. Was du falsch hattest, sammelt dein Fehlerheft.
Neu hier? Fang mit Neues Übungsset an: Thema wählen, los. Was du falsch hast, übst du später im Fehlerheft nach.
Kurz zeigen
Neues Übungsset Plus
– Startphase: Plus gratis bis 31.8.2027
Thema wählen, Übungsarten, Schwierigkeit – die KI baut dir Aufgaben.
Matura-Training Plus
– Startphase: Plus gratis bis 31.8.2027
Aufgaben wie bei der Matura – Mathe, Sprachen, Deutsch, Latein, mündlich.
Fehlerheft
Noch leer – gut so!
Probeschularbeit Plus
– Startphase: Plus gratis bis 31.8.2027
BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Mit Uhr, Punkten und Note – aus deinem Stoff oder für eine Prüfung.
Erklär's mir zurück BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Erklär ein Thema in eigenen Worten – der Tutor findet die Lücken.
Probe-Matura BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Ganze Matura oder kurze Probe auf Zeit – Teil 1 und Teil 2, Note nach dem offiziellen Schlüssel.
Notenrechner BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Was brauche ich für den Zweier?
Simulationen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Wurf, Pendel, Zinseszins … mit Reglern ausprobieren.
Dranbleiben BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Tagesziel 0 % · Serie 0 Tage
Schritt für Schritt lösen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Selbst rechnen, jede Zeile prüfen lassen, Tipps statt Lösung
Wissenslandkarte BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Deine Themen als Netz – was sitzt, was kommt als Nächstes.
Erklär's mir
Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht und fragt nach. Am Ende sagt sie dir, was gut war und was gefehlt hat. Wer erklären kann, hat's verstanden.
Öffne zuerst ein Thema unter Fächer – dort gibt es den Knopf auch.
Meine Übungssets
Noch keine Übungssets.
Übungsset bauen
Frag den
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Kurz zeigen · Hinweis ausblenden · Frag den Tutor

### leer-wissenslandkarte  
`/wissenslandkarte` · Screenshot `shots/app/leer-wissenslandkarte.png`

```text
ÜBEN
Wissenslandkarte
Deine Themen als Netz: Was sitzt schon, was kommt als Nächstes?
Chemie
0 von 1 Thema sitzt · noch ohne Voraussetzungen
Biologie
0 von 2 Themen sitzen · noch ohne Voraussetzungen
Mathematik
0 von 1 Thema sitzt · noch ohne Voraussetzungen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### leer-wuensche  
`/wuensche` · Screenshot `shots/app/leer-wuensche.png`

```text
Stoff wünschen
Fehlt dir etwas? Schreib es rein.
Wofür?
Allgemein / ganz neues Thema
Chemie allgemein
Formelsammlung
Kohlenwasserstoffe
Biologie allgemein
Tierlexikon
Genetik
Flächen unter Kurven
Integralrechnung
Latein allgemein
Rom
Christen im Römischen Reich
Übungen für die 1. Schularbeit
Mathematik allgemein
Formelsammlung
Integralrechnung
Lineare Funktionen
Flächen unter Kurven
P75 Kurvendiskussion
Allgemein / ganz neues Thema
Was soll es noch geben?
Bitte keine persönlichen Daten. Der Admin sieht, von wem der Wunsch ist, die anderen nicht.
Wunsch abschicken
Offene Wünsche
Noch keine. Sei die oder der Erste!
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Allgemein / ganz neues Thema · Wunsch abschicken
Platzhalter: „z. B. mehr Übungen zum Benennen, Lernkarten zu Alkinen, ein Video zur Addition …“

### s1-01-startseite  
`/` · Screenshot `shots/app/s1-01-startseite.png`

```text
Funktionen
So funktioniert's
Preise
Für Schulen
Ratgeber
FAQ
Anmelden
Kostenlos starten
Startphase: bis 31. August 2027 alles gratis
Schularbeit
am Freitag?
Passt.
Mach ein Foto vom Stoff. Prepped baut daraus Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist.
Kostenlos starten
Schule suchen
Finde deine Schule
Erst mal ohne Anmeldung ausprobieren
PROBIER'S GLEICH
1 / 3
(x + 3)² = ?
Aufgabe 1 von 3: x plus 3, zum Quadrat. Welche Antwort stimmt?
x² + 9
x² + 6x + 9
x² + 3x + 9
Daneben? Dann gibt's einen Tipp, keine Lösung.
Quadrat. Gleichungen
x² + px + q = 0
Lösungsformel merken!!
→ Diskriminante D
D > 0: zwei Lösungen
D = 0: eine
SA am Fr, Kap. 4 + 5
IMG_2041.jpg
LERNSEITE · MATHE
aus deinem Foto
Quadratische Gleichungen
Die Diskriminante sagt dir vorher, wie viele Lösungen rauskommen.
x =
−b ± √b² − 4ac
2a
Lösungsformel anwenden
Diskriminante deuten
Textaufgaben (Kap. 5)
12 Übungen fertig
LERNKARTE 3 / 18
Was sagt D < 0?
Nochmal
Kann ich
PROBETEST
1
Sehr gut
Foto rein. Lernseite raus.
Mathe
Englisch
Latein
Bio
Geschichte
Physik
Französisch
Chemie
Matura
Mathe
Englisch
Latein
Bio
Geschichte
Physik
Französisch
Chemie
Matura
PREPPED IN 28 SEKUNDEN
Dein Stoff rein. Alles zum Lernen raus.
Mitschrift oder Arbeitsblatt hochladen, Prepped baut Lernseite, Lernkarten, Übungen und Probetest – und plant dich bis zur Prüfung.
DEIN LERN-COCKPIT
Sieh, wie bereit du bist.
Checkliste, Countdown und Fortschritt auf einen Blick. Kein Rätselraten mehr, ob du genug gelernt hast.
CHECKLISTE · MATHE-SCHULARBEIT
72%
bereit
Lösungsformel
Diskriminante
Textaufgaben
COUNTDOWN
4
Tage
bis zur Mathe-Schularbeit
LERNFORTSCHRITT
5von 7 Tagen gelernt
M
D
M
D
F
S
Challenge: Vokabel-Woche
4b Englisch · nur für alle, die mitmachen
LÄUFT
1
LM
Lena
1 240
2
DU
Du
1 130
3
JK
Jonas
820
HEUTE DRAN
Lernseite: Diskriminante
4 min
12 Lernkarten wiederholen
6 min
Probetest: Kapitel 4
20 min
Noch 2 offen
ca. 26 min
SO FUNKTIONIERT'S
Drei Schritte. Null Chaos.
Kein Abschreiben, kein Zusammensuchen. Du bringst den Stoff, Prepped macht ihn lernbar.
01
Foto vom Heft, Tafelbild, Arbeitsblatt. Oder PDF, Word und GoodNotes.
Foto
PDF
Word
GoodNotes
02
Lernseite lesen, Lernkarten wischen, Übungen rechnen. Bei jeder Übung neue Zahlen.
Lernseite
Karten
Quiz
03
Prüfung schaffen
Checkliste abhaken, Probetest schreiben, Note sehen. Dann ruhig schlafen.
der beste Teil
Checkliste
Probetest
Note 1–5
FUNKTIONEN
Alles, was du vor dem Test brauchst.
Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch. Darum passt es genau zu deiner Schularbeit.
Checkliste für jede Schularbeit
Was kommt dran? Steht alles da. Abhaken, Balken wächst, Kopf wird frei.
Mathe-SA · Freitag
5 von 7
Lösungsformel
Diskriminante
Textaufgaben
Übungen mit neuen Zahlen
Jedes Mal andere Angaben, damit du's wirklich kannst. Mit Lösungsweg Schritt für Schritt.
Löse: 2x² − 8x + 6 = 0
Runde 1: 2, −8, 6
Runde 2: 3, −12, 9
Runde 3: …
Lösungsweg: Durch 2 teilen, dann p = −4, q = 3 …
Lernkarten
Wischen, wiederholen, merken. Was du nicht kannst, kommt öfter.
Ablativus absolutus?
Mitose: 4 Phasen?
past perfect: wann?
Probetest mit Note
Aufgebaut wie eine Schularbeit. Am Ende eine ungefähre Note von 1 bis 5.
2
Gut!
42 von 48 Punkten. Textaufgaben nochmal üben.
Lernseiten & Matura
Kurz erklärt, Formeln sauber gesetzt. Und eigenes Training für die Matura.
Lernseite: Integralrechnung
4 min
Matura-Training: Teil 1
24 Aufg.
KI-TUTOR
Hilft dir drauf.
Sagt's dir nicht vor.
Der Tutor kennt deinen Stoff. Statt fertiger Lösungen bekommst du den Tipp, der dir fehlt. Genau das bleibt bei der Schularbeit hängen.
Rechnung prüfen
Foto vom Heft hochladen, Fehler finden lassen.
Mündlich abfragen
Wie bei der Wiederholung, nur ohne Stress.
Wie einer 10-Jährigen
„Erklär's mir einfach“ funktioniert wirklich.
Latein prüfen
Deine Übersetzung Satz für Satz durchgehen.
Tutor · Mathe
kennt: Kapitel 4 und 5
Tipp-Modus
Ich check die 3b nicht. Kannst du mir einfach die Lösung sagen? 😅
TIPP
Fast! Schau zuerst auf die Diskriminante. Was kommt bei b² − 4ac raus, wenn a = 1, b = 6 und c = 9?
36 − 36 … also 0?
Genau. Und was heißt D = 0 für die Anzahl der Lösungen? Probier's, ich schau drüber.
Foto meiner Rechnung
Frag mich ab
Erklär's einfacher
Noch ein Tipp
Kein Schummeln. Nur Kapieren.
GEMEINSAM LERNEN
Mit deinen Leuten.
Wer packt's?
Gruppe mit Freund:innen oder der ganzen Klasse gründen, Stoff teilen, Challenges starten. Die Rangliste sehen nur die, die mitmachen.
Challenge: Bio-Quiz Zelle
Gruppe „4b Crew“ · 6 dabei
noch 2 Tage
JK
Jonas
2
980
DU
Du
1
1 310
LM
Lena
3
870
4
AY
Aylin
760
5
MB
Max
540
Prüfungskalender
MO
12.1.
Englisch-Test
Jänner
FR
16.1.
Mathe-Schularbeit
Jänner
MI
21.1.
Bio-Test
Jänner
Freund:innen einladen
Link schicken, fertig. Die Gruppe sieht gleich den geteilten Stoff.
prepped.at/g/4b-crew
Link kopieren
FÜR SCHULEN & LEHRKRÄFTE
Lehrer:in? Gib deinen Stoff einfach frei.
Mit dem Schul-Plan bekommt eure Schule eine eigene Seite. Lehrkräfte laden Stoff hoch und geben ihn für ihre Klassen frei.
Für Schulen
Eigene Schulseite, leicht zu finden
Stoff hochladen und freigeben
PREISE
Gratis in der Startphase.
Bis 31. August 2027 kannst du alles nutzen, auch Plus. Es startet kein Abo.
Unter 14? Die KI-Funktionen schalten wir frei, sobald deine Eltern per Mail zugestimmt haben. Alles andere geht sofort.
Gründer-Vorteil
Registrier dich bis 31. August 2027 und du bekommst danach noch 3 Monate Plus geschenkt. Ohne Zahlungsdaten, es startet kein Abo.
Gratis
0 €
Grundfunktionen
KI-Tutor: 10 Fragen pro Tag
3 Lernstapel pro Monat
Lernseiten, Lernkarten, Übungen
Checklisten und Gruppen
Kostenlos starten
Plus
Preis folgt
jetzt gratis in der Startphase
KI-Tutor: 50 Fragen pro Tag
Foto deiner Rechnung prüfen, mündlich abfragen
KI-Übungen und Probetest mit Note
Matura-Training und Podcast
Mehr Lernstapel
Plus gratis nutzen
RATGEBER
Lernen, aber richtig.
Konkrete Schritte für Schularbeit, Test und Matura. Auch ohne Konto lesbar.
LERN-TIPP
Schularbeit vorbereiten: dein Lernplan für die letzten 7 bis 10 Tage
Fang 7 bis 10 Tage vorher an. Kläre zuerst, welcher Stoff kommt, und mach dir eine Checkliste. Dann testest du dich selbst, findest deine Lücken und übst genau die. Zwei, drei Tage vorher schreibst du eine Probe-Schularbeit mit Zeitlimit. Am Abend davor nur noch kurz wiederholen, nichts Neues anfangen und früh schlafen gehen.
Lesen
LERN-TIPP
Zentralmatura Mathematik vorbereiten: Aufbau, Teil 1 und Teil 2, Lernplan
Die Mathe-Klausur dauert 270 Minuten. An der AHS gibt es Teil 1 zu Grundkompetenzen und Teil 2 mit vernetzten, längeren Aufgaben. An der BHS heißt das Fach Angewandte Mathematik und hat Teil A und Teil B. Am besten übst du mit echten früheren Maturaaufgaben von matura.gv.at, zuerst Teil 1 bzw. Teil A sicher, dann die langen Aufgaben.
Lesen
LERN-TIPP
Vokabeln lernen, die bleiben: so merkst du dir Wörter wirklich
Vokabeln bleiben, wenn du sie oft in kleinen Portionen abrufst, statt sie einmal lange anzuschauen. Lern jeden Tag 10 bis 15 Wörter, frag dich in beide Richtungen ab und wiederhole schwierige Wörter öfter als leichte. Lern Wörter im Satz statt allein, sag sie laut und verwende sie in eigenen Sätzen. So kannst du sie auch beim Schreiben einsetzen.
Lesen
Nach Fach:
Mathematik
Englisch
Latein
Französisch
Biologie
Alle 22 Artikel
FAQ
Fragen? Abgehakt.
Für dich und auch für deine Eltern.
Ist Prepped wirklich gratis?
Ja. In der Startphase bis 31. August 2027 ist alles gratis, auch Plus. Danach bleibt der Gratis-Plan. Wer sich bis dahin registriert, bekommt zusätzlich 3 Monate Plus geschenkt. Es startet kein Abo. Unter 14 schalten wir die KI-Funktionen frei, sobald deine Eltern per Mail zugestimmt haben.
Macht die KI meine Hausübung für mich?
Welche Dateien kann ich hochladen?
Brauche ich eine App aus dem Store?
Was passiert mit meinen Daten?
Funktioniert das auch für die Matura?
Be prepped.
Be
Die nächste Schularbeit kommt bestimmt. Mit Prepped übst du gezielt dafür.
Kostenlos starten
Ohne Anmeldung ausprobieren
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
Ein paar Cookies braucht Prepped, damit du angemeldet bleibst. Wenn du magst, hilfst du uns, Prepped besser zu machen: Wir sehen dann, welche Seiten und Knöpfe genutzt werden – ohne deinen Namen und ohne das, was du eintippst. Außerdem lädt Prepped schneller. Unter 14? Dann wähl bitte „Nur nötige“. Mehr dazu
Alle erlauben
Nur nötige
Auswählen
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · Finde deine Schule · x² + 9 · x² + 6x + 9 · x² + 3x + 9 · Alle erlauben · Nur nötige · Auswählen
Platzhalter: „Schule oder Ort“

### s1-02-registrieren-schritt1  
`/registrieren` · Screenshot `shots/app/s1-02-registrieren-schritt1.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Schon registriert? Anmelden
← Zur Startseite
SCHRITT 1 / 3
Konto anlegen
Mit oder ohne Code deiner Lehrkraft oder Schule. Schon registriert? Anmelden
Vorname
Nachname
Benutzername
Zum Anmelden. 3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich.
E-Mail-Adresse
Für den Anmelde-Code, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wir verkaufen deine Adresse nicht und schicken keine Werbung.
Passwort
anzeigen
Mindestens 8 Zeichen. Anmelden geht später auch ohne Passwort, mit Code per Mail.
Name, Benutzername und E-Mail-Adresse brauchen wir für dein Konto (Anmelden, Bestätigungs-Mail, Lehrkräfte und Gruppen finden dich). Verantwortlich ist der Betreiber von Prepped; bist du über deine Schule hier, gilt für den Unterricht die Schule. Kein Verkauf, keine Werbung. Mehr in der Datenschutzerklärung.
Weiter
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · anzeigen · Weiter →

### s1-03-registrieren-schritt1-leer-fehler  
`/registrieren` · Screenshot `shots/app/s1-03-registrieren-schritt1-leer-fehler.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Schon registriert? Anmelden
← Zur Startseite
SCHRITT 1 / 3
Konto anlegen
Mit oder ohne Code deiner Lehrkraft oder Schule. Schon registriert? Anmelden
Vorname
Nachname
Benutzername
Zum Anmelden. 3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich.
E-Mail-Adresse
Für den Anmelde-Code, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wir verkaufen deine Adresse nicht und schicken keine Werbung.
Passwort
anzeigen
Mindestens 8 Zeichen. Anmelden geht später auch ohne Passwort, mit Code per Mail.
Name, Benutzername und E-Mail-Adresse brauchen wir für dein Konto (Anmelden, Bestätigungs-Mail, Lehrkräfte und Gruppen finden dich). Verantwortlich ist der Betreiber von Prepped; bist du über deine Schule hier, gilt für den Unterricht die Schule. Kein Verkauf, keine Werbung. Mehr in der Datenschutzerklärung.
Weiter
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · anzeigen · Weiter →

### s1-04-registrieren-schritt1-ausgefuellt  
`/registrieren` · Screenshot `shots/app/s1-04-registrieren-schritt1-ausgefuellt.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Schon registriert? Anmelden
← Zur Startseite
SCHRITT 1 / 3
Konto anlegen
Mit oder ohne Code deiner Lehrkraft oder Schule. Schon registriert? Anmelden
Vorname
Nachname
Benutzername
✓ frei
Zum Anmelden. 3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich.
E-Mail-Adresse
Für den Anmelde-Code, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wir verkaufen deine Adresse nicht und schicken keine Werbung.
Passwort
anzeigen
Mindestens 8 Zeichen. Anmelden geht später auch ohne Passwort, mit Code per Mail.
Name, Benutzername und E-Mail-Adresse brauchen wir für dein Konto (Anmelden, Bestätigungs-Mail, Lehrkräfte und Gruppen finden dich). Verantwortlich ist der Betreiber von Prepped; bist du über deine Schule hier, gilt für den Unterricht die Schule. Kein Verkauf, keine Werbung. Mehr in der Datenschutzerklärung.
Weiter
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · anzeigen · Weiter →

### s1-05-registrieren-schritt2  
`/registrieren` · Screenshot `shots/app/s1-05-registrieren-schritt2.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Schon registriert? Anmelden
← Zur Startseite
SCHRITT 2 / 3
Schule und Klasse
Schule und Code sind freiwillig, du kannst sie auch später im Konto ergänzen. Nur die Frage zu deinem Alter brauchen wir.
Code von Lehrkraft oder Schule
optional
Optional – bringt dich gleich in die richtige Klasse.
Deine Schule
optional
Ohne Schule weiter
Name, Ort, PLZ oder Adresse eintippen – oder „Ohne Schule“. Mit Schul-Mail-Adresse ist die Schule gleich bestätigt.
Schul-Code
falls du einen hast
Bestätigt, dass du an der gewählten Schule bist. Bekommst du von deiner Schule.
Bist du mindestens 14 Jahre alt?
Ja
Nein
Prepped nutzt fast überall KI. Unter 14 brauchst du dafür das OK deiner Eltern. Wir speichern kein Geburtsdatum, nur deine Antwort.
Hinweis zur Statistik
Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest und wie viele Fragen du dem KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Das sieht nur der Admin. Deine Gespräche mit dem KI-Tutor siehst nur du; du kannst sie jederzeit löschen, nach einer Weile werden sie automatisch gelöscht. Alles Weitere steht in der Datenschutzerklärung.
Verstanden
Mit dem Anlegen akzeptierst du die Nutzungsbedingungen. Wie wir mit deinen Daten umgehen, steht in der Datenschutzerklärung.
Account anlegen
← Zurück
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · Ohne Schule weiter · Account anlegen → · ← Zurück
Platzhalter: „Name, Ort, PLZ oder Adresse deiner Schule“ · „z. B. 7B-MATHE-24“

### s1-06-registrieren-schritt2-ohne-alter  
`/registrieren` · Screenshot `shots/app/s1-06-registrieren-schritt2-ohne-alter.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Schon registriert? Anmelden
← Zur Startseite
SCHRITT 2 / 3
Schule und Klasse
Schule und Code sind freiwillig, du kannst sie auch später im Konto ergänzen. Nur die Frage zu deinem Alter brauchen wir.
Code von Lehrkraft oder Schule
optional
Optional – bringt dich gleich in die richtige Klasse.
Deine Schule
optional
Ohne Schule weiter
Name, Ort, PLZ oder Adresse eintippen – oder „Ohne Schule“. Mit Schul-Mail-Adresse ist die Schule gleich bestätigt.
Schul-Code
falls du einen hast
Bestätigt, dass du an der gewählten Schule bist. Bekommst du von deiner Schule.
Bist du mindestens 14 Jahre alt?
Ja
Nein
Prepped nutzt fast überall KI. Unter 14 brauchst du dafür das OK deiner Eltern. Wir speichern kein Geburtsdatum, nur deine Antwort.
Hinweis zur Statistik
Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest und wie viele Fragen du dem KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Das sieht nur der Admin. Deine Gespräche mit dem KI-Tutor siehst nur du; du kannst sie jederzeit löschen, nach einer Weile werden sie automatisch gelöscht. Alles Weitere steht in der Datenschutzerklärung.
Verstanden
Mit dem Anlegen akzeptierst du die Nutzungsbedingungen. Wie wir mit deinen Daten umgehen, steht in der Datenschutzerklärung.
Account anlegen
← Zurück
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · Ohne Schule weiter · Account anlegen → · ← Zurück
Platzhalter: „Name, Ort, PLZ oder Adresse deiner Schule“ · „z. B. 7B-MATHE-24“

### s1-07-email-bestaetigen  
`/registrieren/bestaetigen?weiter=%2F` · Screenshot `shots/app/s1-07-email-bestaetigen.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Fast geschafft.
← Zur Startseite
SCHRITT 3 / 3
Bestätige deine E-Mail
Wir haben dir einen 6-stelligen Code geschickt.
Gesendet an nora.neu@test.at
Kommt meist in wenigen Sekunden. Keine Mail? Schau im Spam-Ordner nach.
Code
Gültig für 10 Minuten
Neuen Code schicken
Bestätigen
Später bestätigen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Neuen Code schicken · Bestätigen →

### s1-09-erste-seite-nach-registrierung  
`/` · Screenshot `shots/app/s1-09-erste-seite-nach-registrierung.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
Willkommen
Hallo Leo! Bauen wir gleich deine erste Lernseite?
Du wählst ein Fach und gibst mir etwas Stoff aus dem Unterricht. Ich baue daraus eine Lernseite mit Lernkarten, und du lernst die App dabei nebenbei kennen.
Ja, erste Seite bauen
ca. 3 Minuten · die App lernst du dabei kennen
Nur kurz umschauen
der Rundgang durch die App
Später
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Ja, erste Seite bauen ca. 3 Minuten · die App lernst du dabei kennen · Nur kurz umschauen der Rundgang durch die App · Später
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s1-10-erste-seite-fach  
`/erste-seite` · Screenshot `shots/app/s1-10-erste-seite-fach.png`

```text
Deine erste Seite · 1 von 5
Später
Für welches Fach?
Die Seite ist erst nur für dich. Teilen kannst du sie später.
Chemie
Biologie
Latein
Mathematik
Weiß ich nicht – KI erkennt es
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Chemie · Biologie · Latein · Mathematik · Weiß ich nicht – KI erkennt es · Weiter

### s1-11-erste-seite-stoff  
`/erste-seite` · Screenshot `shots/app/s1-11-erste-seite-stoff.png`

```text
Deine erste Seite · 2 von 5
Später
Woraus soll ich bauen?
Nimm etwas aus dem Unterricht: ein Foto vom Heft, ein Arbeitsblatt oder kopierten Text.
Ich darf diese Unterlagen hochladen. Nur Schulstoff und keine Fotos von Personen. Eine KI prüft die Dateien zuerst.
Foto oder Datei
Heft, Mitschrift, Arbeitsblatt, PDF
Text einfügen
Aus einer Mail, einem Dokument …
Fotos werden ohne Standort-Daten gespeichert.
Zurück
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Text einfügen Aus einer Mail, einem Dokument … · Zurück · Weiter

### s1-12-erste-seite-upload-fehler-ki-zustimmung  
`/erste-seite` · Screenshot `shots/app/s1-12-erste-seite-upload-fehler-ki-zustimmung.png`

```text
Deine erste Seite · 2 von 5
Später
Woraus soll ich bauen?
Nimm etwas aus dem Unterricht: ein Foto vom Heft, ein Arbeitsblatt oder kopierten Text.
Ich darf diese Unterlagen hochladen. Nur Schulstoff und keine Fotos von Personen. Eine KI prüft die Dateien zuerst.
Foto oder Datei
Heft, Mitschrift, Arbeitsblatt, PDF
Text einfügen
Aus einer Mail, einem Dokument …
heft-bio-1-zelle.jpg: Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.
heft-bio-2-mitose.jpg: Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.
heft-bio-3-fotosynthese.jpg: Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.
Fotos werden ohne Standort-Daten gespeichert.
Zurück
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Text einfügen Aus einer Mail, einem Dokument … · Zurück · Weiter

### s1-13-tutor-ki-hinweis  
`/tutor` · Screenshot `shots/app/s1-13-tutor-ki-hinweis.png`

```text
+ Neues Gespräch
Worum geht's?
Alle Fächer
Chemie
Biologie
Mathematik
Alle Fächer
Noch keine Gespräche
Frag einfach los, zum Beispiel:
Erklär mir Genetik einfach
Stell mir 5 Fragen zu Brüchen
Wie lerne ich für die Schularbeit?
Gespräche von Lernseiten →
KI-Tutor
Alle Fächer
Du schreibst mit einer KI, nicht mit einem Menschen. Sie kann Fehler machen. Bitte keine persönlichen Daten eingeben (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Das Gespräch wird für dich gespeichert (nur du siehst es) und nach 90 Tagen ohne neue Nachricht gelöscht.
Hallo! Womit fangen wir an?
Frag mich zu deinem ganzen Stoff – ich kenne den Stoff deiner Kurse und deine nächsten Prüfungen.
Bevor du loslegst
Deine Fragen, der Gesprächsverlauf, mitgeschickte Fotos, deine Antworten bei Übungen „In eigenen Worten“ und passende Ausschnitte aus deinem Lernstoff gehen an Anthropic PBC, San Francisco, USA (KI-Modell „Claude“), damit die KI antworten kann. Fragst du nach deinen Abgaben, Fehlern oder Prüfungen, schaut der Tutor dort nach und schickt auch diesen Stand mit (z. B. abgehakte Beispiele, Einträge aus dem Fehlerheft). Dein Name wird nicht mitgeschickt. Sprichst du mit 🎙, geht deine Aufnahme zum Abschreiben an ElevenLabs Inc. (USA); Prepped speichert die Aufnahme nicht, nur den abgeschriebenen Text im Gespräch. Die Daten werden in den USA verarbeitet, wo der Datenschutz nicht so streng ist wie in der EU (abgesichert mit EU-Standardvertragsklauseln). Laut Anbieter werden sie nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht. Du kannst die Zustimmung jederzeit unter „Mein Konto“ widerrufen. Mehr in der Datenschutzerklärung
Ich bin mindestens 14 Jahre alt – oder meine Eltern haben über den Link in ihrer E-Mail zugestimmt.
Einverstanden, Tutor nutzen
1 von 3
Deine Gespräche
Links stehen deine bisherigen Gespräche – „+ Neues Gespräch“ startet frisch.
Überspringen
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Alle Fächer · Erklär mir Genetik einfach · Stell mir 5 Fragen zu Brüchen · Wie lerne ich für die Schularbeit? · Einverstanden, Tutor nutzen · Überspringen · Weiter

### s1-14-tutor-nach-zustimmung  
`/tutor` · Screenshot `shots/app/s1-14-tutor-nach-zustimmung.png`

```text
+ Neues Gespräch
Worum geht's?
Alle Fächer
Chemie
Biologie
Mathematik
Alle Fächer
Noch keine Gespräche
Frag einfach los, zum Beispiel:
Erklär mir Genetik einfach
Stell mir 5 Fragen zu Brüchen
Wie lerne ich für die Schularbeit?
Gespräche von Lernseiten →
KI-Tutor
Alle Fächer
Du schreibst mit einer KI, nicht mit einem Menschen. Sie kann Fehler machen. Bitte keine persönlichen Daten eingeben (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Das Gespräch wird für dich gespeichert (nur du siehst es) und nach 90 Tagen ohne neue Nachricht gelöscht.
Hallo! Womit fangen wir an?
Frag mich zu deinem ganzen Stoff – ich kenne den Stoff deiner Kurse und deine nächsten Prüfungen.
Was kommt als Nächstes?
Deine nächste Prüfung und wo du anfängst
Übungsfragen
5 Fragen, leicht bis schwer
Mündlich prüfen Plus
Eine Frage nach der anderen, wie bei der Prüfung
– Plus, Startphase: Plus gratis bis 31.8.2027
Foto schicken Plus
Heft fotografieren, ich schau es mir an
– Plus, Startphase: Plus gratis bis 31.8.2027
Ich komm nicht weiter
Tipps statt fertiger Lösung
Oder frag einfach, zum Beispiel
Erklär mir einfacher, was … ist
Prüf meine Übersetzung
Wo im Video wird … erklärt?
heute noch 50 von 50 Fragen
Senden
Du schreibst mit einer KI. Antworten können Fehler enthalten.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Alle Fächer · Erklär mir Genetik einfach · Stell mir 5 Fragen zu Brüchen · Wie lerne ich für die Schularbeit? · Was kommt als Nächstes? Deine nächste Prüfung und wo du anfängst · Übungsfragen 5 Fragen, leicht bis schwer · Mündlich prüfen Plus Eine Frage nach der anderen, wie bei der Prüfung – Plus, Startphase: Plus gratis bis 31.8.2027 · Foto schicken Plus Heft fotografieren, ich schau es mir an – Plus, Startphase: Plus gratis bis 31.8.2027 · Ich komm nicht weiter Tipps statt fertiger Lösung · Erklär mir einfacher, was … ist · Prüf meine Übersetzung · Wo im Video wird … erklärt? · Frage einsprechen · Foto anhängen · Senden
Platzhalter: „Deine Frage …“

### s1-15-heute-nach-zustimmung  
`/` · Screenshot `shots/app/s1-15-heute-nach-zustimmung.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
Willkommen
Hallo Leo! Bauen wir gleich deine erste Lernseite?
Du wählst ein Fach und gibst mir etwas Stoff aus dem Unterricht. Ich baue daraus eine Lernseite mit Lernkarten, und du lernst die App dabei nebenbei kennen.
Ja, erste Seite bauen
ca. 3 Minuten · die App lernst du dabei kennen
Nur kurz umschauen
der Rundgang durch die App
Später
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Ja, erste Seite bauen ca. 3 Minuten · die App lernst du dabei kennen · Nur kurz umschauen der Rundgang durch die App · Später
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s1-16-erste-seite-dateien-da  
`/erste-seite` · Screenshot `shots/app/s1-16-erste-seite-dateien-da.png`

```text
Deine erste Seite · 2 von 5
Später
Woraus soll ich bauen?
Nimm etwas aus dem Unterricht: ein Foto vom Heft, ein Arbeitsblatt oder kopierten Text.
Ich darf diese Unterlagen hochladen. Nur Schulstoff und keine Fotos von Personen. Eine KI prüft die Dateien zuerst.
Foto oder Datei
Heft, Mitschrift, Arbeitsblatt, PDF
Text einfügen
Aus einer Mail, einem Dokument …
heft-bio-1-zelle.jpg: ✓ ist da
heft-bio-2-mitose.jpg: ✓ ist da
heft-bio-3-fotosynthese.jpg: ✓ ist da
Fotos werden ohne Standort-Daten gespeichert.
Zurück
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Text einfügen Aus einer Mail, einem Dokument … · Zurück · Weiter

### s1-17-erste-seite-wofuer  
`/erste-seite` · Screenshot `shots/app/s1-17-erste-seite-wofuer.png`

```text
Deine erste Seite · 3 von 5
Später
Lernst du für etwas Bestimmtes?
Freiwillig. Wenn du ein Datum sagst, trage ich die Prüfung gleich ein und Heute zählt runter.
Schularbeit
Test
Stundenwiederholung
Mündliche Prüfung
Einfach so
Zurück
Jetzt bauen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Schularbeit · Test · Stundenwiederholung · Mündliche Prüfung · Einfach so · Zurück · Jetzt bauen

### s1-18-erste-seite-wofuer-test-morgen  
`/erste-seite` · Screenshot `shots/app/s1-18-erste-seite-wofuer-test-morgen.png`

```text
Deine erste Seite · 3 von 5
Später
Lernst du für etwas Bestimmtes?
Freiwillig. Wenn du ein Datum sagst, trage ich die Prüfung gleich ein und Heute zählt runter.
Schularbeit
Test
Stundenwiederholung
Mündliche Prüfung
Einfach so
Datum
Uhrzeit (freiwillig)
Zurück
Jetzt bauen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Schularbeit · Test · Stundenwiederholung · Mündliche Prüfung · Einfach so · Zurück · Jetzt bauen

### s1-20-erste-seite-fertig  
`/erste-seite` · Screenshot `shots/app/s1-20-erste-seite-fertig.png`

```text
Deine erste Seite · 5 von 5
Später
Deine erste Seite steht!
Schau sie dir an und dreh gleich die ersten Lernkarten um.
Seite ansehen: Integralrechnung
Zur Startseite
Noch eine Seite bauen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Später · Zur Startseite

### s1-21-lernseite-aus-heft  
`/hochladen/vorschau/534` · Screenshot `shots/app/s1-21-lernseite-aus-heft.png`

```text
← Lernseiten bauen
VORSCHAU
Lineare Funktionen
Von einer KI erstellt – kann Fehler enthalten. Vergleich die Seite mit deinen Unterlagen.
Was ist eine lineare Funktion?
Eine lineare Funktion hat die Form
𝑓
𝑥
𝑘
𝑥
𝑑
f(x)=k⋅x+d.
k	Steigung
d	Abschnitt
MERKE: STEIGUNG
𝑘
Δ
𝑦
Δ
𝑥
k=
Δx
Δy
Begriffe
Karte 1 von 2
VORDERSEITE · ZUM UMDREHEN TIPPEN
Was ist k?
← Zurück
Weiter →
Kurz-Check
Steigung von
𝑓
𝑥
3
𝑥
1
f(x)=3x+1?
A
1
B
3
C
4
Auswerten
Übungen
Bestimme k für (0|1) und (2|5).
Lösung anzeigen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · VORDERSEITE · ZUM UMDREHEN TIPPEN Was ist k? · ← Zurück · Weiter → · A 1 · B 3 · C 4 · Auswerten

### s1-23-kurz-check-ausgewertet  
`/hochladen/vorschau/534` · Screenshot `shots/app/s1-23-kurz-check-ausgewertet.png`

```text
← Lernseiten bauen
VORSCHAU
Lineare Funktionen
Von einer KI erstellt – kann Fehler enthalten. Vergleich die Seite mit deinen Unterlagen.
Was ist eine lineare Funktion?
Eine lineare Funktion hat die Form
𝑓
𝑥
𝑘
𝑥
𝑑
f(x)=k⋅x+d.
k	Steigung
d	Abschnitt
MERKE: STEIGUNG
𝑘
Δ
𝑦
Δ
𝑥
k=
Δx
Δy
Begriffe
Karte 1 von 2
RÜCKSEITE · ZUM UMDREHEN TIPPEN
die Steigung
← Zurück
Weiter →
Kurz-Check
Steigung von
𝑓
𝑥
3
𝑥
1
f(x)=3x+1?
A
1
B
3
C
4
k = 3
1 von 1 richtig
Nochmal
Übungen
Bestimme k für (0|1) und (2|5).
Lösung anzeigen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · RÜCKSEITE · ZUM UMDREHEN TIPPEN die Steigung · ← Zurück · Weiter → · A 1 · B 3 · C 4 · Nochmal

### s1-25-heute-nach-erster-seite  
`/` · Screenshot `shots/app/s1-25-heute-nach-erster-seite.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Nächste Prüfung: Test in Biologie. Morgen.
Startphase: Plus gratis bis 31.8.2027
1
Tag
Test
Biologie · 17. Dez. 2026
Flächen unter Kurven, Integralrechnung
Zur Prüfung
Deine erste Seite
Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite.
Weitermachen
Ausblenden
Bereit für die Tests
i
Test · 17.12.
0 %
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
2 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
(erledigt)
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
(erledigt)
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Was kommt bei Test Biologie dran?
Als Nächstes
Alle Prüfungen →
morgen
Test
Biologie · 17. Dez. 2026
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
für Test Biologie
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · i · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Was kommt bei Test Biologie dran?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s1-26-mein-stoff  
`/hochladen/meins` · Screenshot `shots/app/s1-26-mein-stoff.png`

```text
HOCHLADEN
Mein Stoff
Lernseiten, die du selbst gebaut hast. „Nur für dich“ sehen außer dir nur deine Lehrkräfte im Fach und der Admin – bis der Admin sie für alle oder deine Klasse freigibt oder du sie selbst mit deiner Klasse teilst.
+ Neue Lernseiten bauen
Flächen unter Kurven
Nur für dich
Löschen
Biologie · 2 Seiten · für Test
Mit der Klasse teilen geht, sobald du in einer Klasse bist.
Prüfung: Test am 17. Dez. 2026
Integralrechnung
Nur für dich
Löschen
Biologie · 1 Seite · für Test
Mit der Klasse teilen geht, sobald du in einer Klasse bist.
Prüfung: Test am 17. Dez. 2026
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Löschen

### s1-27-pruefungen-nach-erster-seite  
`/pruefungen` · Screenshot `shots/app/s1-27-pruefungen-nach-erster-seite.png`

```text
LERNEN
Prüfungen
Was wann drankommt.
Prüfung eintragen
Kommende
Test
morgen
Nur für dich
17. Dez. 2026
Biologie: Test
Lernseiten dazu mit „+ Hochladen“ selbst gebaut.
Flächen unter Kurven
Integralrechnung
Ändern
Löschen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Löschen

### s1-28-faecher-nach-erster-seite  
`/faecher` · Screenshot `shots/app/s1-28-faecher-nach-erster-seite.png`

```text
LERNEN
Fächer
Aller Stoff, den es gibt.
Chemie
1 Thema
Biologie
4 Themen
Mathematik
1 Thema
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### s1-30-registrieren-unter14  
`/registrieren` · Screenshot `shots/app/s1-30-registrieren-unter14.png`

```text
Be prepped.
Dein Konto
Schule und Klasse
E-Mail bestätigen
Schon registriert? Anmelden
← Zur Startseite
SCHRITT 2 / 3
Schule und Klasse
Schule und Code sind freiwillig, du kannst sie auch später im Konto ergänzen. Nur die Frage zu deinem Alter brauchen wir.
Code von Lehrkraft oder Schule
optional
Optional – bringt dich gleich in die richtige Klasse.
Deine Schule
optional
Ohne Schule weiter
Name, Ort, PLZ oder Adresse eintippen – oder „Ohne Schule“. Mit Schul-Mail-Adresse ist die Schule gleich bestätigt.
Schul-Code
falls du einen hast
Bestätigt, dass du an der gewählten Schule bist. Bekommst du von deiner Schule.
Bist du mindestens 14 Jahre alt?
Ja
Nein
Prepped nutzt fast überall KI. Unter 14 brauchst du dafür das OK deiner Eltern. Wir speichern kein Geburtsdatum, nur deine Antwort.
E-Mail deiner Eltern
optional
Deine Eltern bekommen gleich eine Mail und können mit einem Klick zustimmen. Geht auch später unter „Mein Konto“.
Hinweis zur Statistik
Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest und wie viele Fragen du dem KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Das sieht nur der Admin. Deine Gespräche mit dem KI-Tutor siehst nur du; du kannst sie jederzeit löschen, nach einer Weile werden sie automatisch gelöscht. Alles Weitere steht in der Datenschutzerklärung.
Verstanden
Mit dem Anlegen akzeptierst du die Nutzungsbedingungen. Wie wir mit deinen Daten umgehen, steht in der Datenschutzerklärung.
Account anlegen
← Zurück
```
Knöpfe: Farbmodus: wie am Gerät. Klicken zum Wechseln. · Ohne Schule weiter · Account anlegen → · ← Zurück
Platzhalter: „Name, Ort, PLZ oder Adresse deiner Schule“ · „eltern@beispiel.at“ · „z. B. 7B-MATHE-24“

### s1-31-heute-unter14  
`/` · Screenshot `shots/app/s1-31-heute-unter14.png`

```text
TT
Tim
MITTWOCH, 16. DEZEMBER
Guten Abend, Tim.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
1 von 12
Willkommen bei Prepped, Tim!
Hier lernst du für Schularbeiten, Tests und die Matura – mit deinem Stoff, Übungen und einem KI-Tutor. In einer Minute zeigen wir dir, wo alles ist.
Überspringen
Zeig mir's
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · TT Tim · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Überspringen · Zeig mir's
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s1-32-erste-seite-unter14  
`/erste-seite` · Screenshot `shots/app/s1-32-erste-seite-unter14.png`

```text
TT
Tim
FEHLER 404
Hier gibt's nichts zum Abhaken.
Diese Seite gibt es nicht oder nicht mehr.
Zur Startseite
Finde deine Schule
CHECKLISTE · SEITE ÖFFNEN
Link angeklickt
Prepped geladen
Seite gefunden
fehlt
SEITE
404
NICHT GEFUNDEN
Vielleicht suchst du das:
Demo
Prepped ohne Login ausprobieren.
So funktioniert's
Vom Foto zur Lernseite in drei Schritten.
Antworten auf die häufigsten Fragen.
Anmelden
Zurück zu deinem Stoff.
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · TT Tim

### s1-33-tutor-unter14  
`/tutor` · Screenshot `shots/app/s1-33-tutor-unter14.png`

```text
TT
Tim
+ Neues Gespräch
Worum geht's?
Alle Fächer
Chemie
Biologie
Mathematik
Alle Fächer
Noch keine Gespräche
Frag einfach los, zum Beispiel:
Erklär mir Genetik einfach
Stell mir 5 Fragen zu Brüchen
Wie lerne ich für die Schularbeit?
Gespräche von Lernseiten →
KI-Tutor
Alle Fächer
Du schreibst mit einer KI, nicht mit einem Menschen. Sie kann Fehler machen. Bitte keine persönlichen Daten eingeben (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Das Gespräch wird für dich gespeichert (nur du siehst es) und nach 90 Tagen ohne neue Nachricht gelöscht.
Hallo! Womit fangen wir an?
Frag mich zu deinem ganzen Stoff – ich kenne den Stoff deiner Kurse und deine nächsten Prüfungen.
Kurz noch, bevor du loslegst
Wir haben deinen Eltern am 16. Dez. 2026 eine Mail geschickt (an eltern.tim@test.at). Sobald sie zustimmen, kannst du die KI-Funktionen nutzen.
Erneut senden
1 von 3
Deine Gespräche
Links stehen deine bisherigen Gespräche – „+ Neues Gespräch“ startet frisch.
Überspringen
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · TT Tim · Alle Fächer · Erklär mir Genetik einfach · Stell mir 5 Fragen zu Brüchen · Wie lerne ich für die Schularbeit? · Erneut senden · Überspringen · Weiter
Platzhalter: „eltern@beispiel.at“

### s1-34-hochladen-unter14  
`/hochladen` · Screenshot `shots/app/s1-34-hochladen-unter14.png`

```text
TT
Tim
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Deine Eltern haben eine Mail von uns bekommen. Sobald sie zustimmen, kannst du die KI-Funktionen nutzen. Lernseiten, Lernkarten und Gruppen gehen schon jetzt. Mehr unter Mein Konto → Alter und Eltern. Alter und Eltern im Konto
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · TT Tim · Nur für mich – die KI erkennt das Fach · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s1-35-uebungen-neu-unter14  
`/uebungen/neu` · Screenshot `shots/app/s1-35-uebungen-neu-unter14.png`

```text
TT
Tim
ÜBEN
NEUES ÜBUNGSSET
Neues Übungsset Plus
– Startphase: Plus gratis bis 31.8.2027
Die KI baut dir Übungen aus genau dem Stoff, den du gerade lernst.
Fach
Chemie
Biologie
Mathematik
Chemie
Themen
Formelsammlung
Kohlenwasserstoffe
Übungsarten
Quiz (Auswahl)
Richtig oder falsch
Lückentext
Zuordnen
Reihenfolge
Rechnen
Fehler finden
In eigenen Worten
Vokabeln
Lernkarten
Aufgaben mit Lösung und Tipps
Schreibaufgabe (KI korrigiert)
Schwierigkeit
i
leicht
mittel
schwer (wie bei der Schularbeit)
gemischt, von leicht nach schwer
Wie viele Aufgaben?
etwa 10
etwa 20
etwa 30
etwa 10
Übungsset bauen
Die KI braucht meist 20–60 Sekunden. KI-Übungen können Fehler enthalten – wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · TT Tim · Chemie · i · gemischt, von leicht nach schwer · etwa 10 · Übungsset bauen

### s1-36-konto-unter14  
`/konto` · Screenshot `shots/app/s1-36-konto-unter14.png`

```text
TT
Tim
TT
Tim Test
@tim.unter14 · #3065
Übersicht
Profil
Schule & Klassen
Mitgliedschaft
Anmeldung & Sicherheit
Benachrichtigungen
Darstellung & Hilfe
Daten & Privatsphäre
Abmelden
MEIN KONTO
Hallo Tim
TT
Tim Test
@tim.unter14
#3065
Schüler:in
Gründer
KONTO-CHECK
2 / 5
3 kleine Schritte fehlen noch.
E-Mail bestätigen
(erledigt)
Schule wählen
(offen)
Los
Erinnerungen per Mail
(erledigt)
Passkey hinzufügen
(offen)
Los
Zwei-Faktor einschalten
(offen)
Los
Profil
Name, @tim.unter14, Nummer #3065
Schule & Klassen
Noch keine Schule
Mitgliedschaft
Plus (Startphase) bis 31.8.2027
Anmeldung & Sicherheit
2 Tipps offen
Benachrichtigungen
4 von 4 Mails an
Darstellung & Hilfe
Hell oder dunkel · Tour · Hilfe
Daten & Privatsphäre
KI-Tutor noch nicht erlaubt · Daten laden · löschen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · TT Tim · Abmelden

### s2-01-heute-nach-spaeter  
`/` · Screenshot `shots/app/s2-01-heute-nach-spaeter.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Deine erste Seite
Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite.
Weitermachen
Ausblenden
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s2-02-hochladen-formular  
`/hochladen` · Screenshot `shots/app/s2-02-hochladen-formular.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Bitte stimme zuerst im Tutor dem Hinweis zur KI zu. Zum Tutor
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-03-hochladen-pdf-bereit  
`/hochladen` · Screenshot `shots/app/s2-03-hochladen-pdf-bereit.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
0 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
1 Datei gewählt
geschichte-skriptum-10-seiten.pdf: ✓
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
1 Datei bereit
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-04-bau-zustand-1  
`/hochladen` · Screenshot `shots/app/s2-04-bau-zustand-1.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
1 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.
Lernseiten bauen
Zuletzt
Fach erkennt die KI · für Schularbeit Geschichte
nur für dich
Die KI liest und denkt …
16. Dez. 2026, 12:18 · 1 Datei
Die KI liest und denkt …
Deine Antwort (Strg+Enter sendet)
Senden
Vorschlag
Noch kein Vorschlag – die KI liest gerade das Material.
Jetzt bauen
Abbrechen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen · Senden · Jetzt bauen · Abbrechen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Mehr leichte Übungen, den Probetest wie die Schularbeit, Kapitel 3 weglassen.““ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-04-bau-zustand-2  
`/hochladen` · Screenshot `shots/app/s2-04-bau-zustand-2.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
1 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.
Lernseiten bauen
Zuletzt
Fach erkennt die KI · für Schularbeit Geschichte
nur für dich
Die KI liest und denkt …
16. Dez. 2026, 12:18 · 1 Datei
Die KI liest und denkt …
Deine Antwort (Strg+Enter sendet)
Senden
Vorschlag
Noch kein Vorschlag – die KI liest gerade das Material.
Jetzt bauen
Abbrechen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen · Senden · Jetzt bauen · Abbrechen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Mehr leichte Übungen, den Probetest wie die Schularbeit, Kapitel 3 weglassen.““ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-04-bau-zustand-3  
`/hochladen` · Screenshot `shots/app/s2-04-bau-zustand-3.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
1 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.
Lernseiten bauen
Zuletzt
Fach erkennt die KI · für Schularbeit Geschichte
nur für dich
Wartet auf deine Antwort
16. Dez. 2026, 12:18 · 1 Datei
KI
P75 Ich sehe Mathematik: Kurvendiskussion.
P75 Soll ich auch einen Probetest bauen?
Deine Antwort (Strg+Enter sendet)
Senden
Vorschlag
P75 Kurvendiskussion
neues Thema
Mathematik
Extremstellen und Wendepunkte
Seiten: Stoff-Zusammenfassung
Dateien: geschichte-skriptum-10-seiten
Jetzt bauen
Abbrechen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen · Senden · Jetzt bauen · Abbrechen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Mehr leichte Übungen, den Probetest wie die Schularbeit, Kapitel 3 weglassen.““ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-05-klaer-antwort  
`/hochladen` · Screenshot `shots/app/s2-05-klaer-antwort.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
1 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
Zuletzt
Fach erkennt die KI · für Schularbeit Geschichte
nur für dich
Wartet auf deine Antwort
16. Dez. 2026, 12:18 · 1 Datei
KI
P75 Ich sehe Mathematik: Kurvendiskussion.
P75 Soll ich auch einen Probetest bauen?
Du
Ja, bitte auch einen Probetest.
KI
P75 Ich sehe Mathematik: Kurvendiskussion.
P75 Soll ich auch einen Probetest bauen?
Deine Antwort (Strg+Enter sendet)
Senden
Vorschlag
P75 Kurvendiskussion
neues Thema
Mathematik
Extremstellen und Wendepunkte
Seiten: Stoff-Zusammenfassung
Dateien: geschichte-skriptum-10-seiten
Jetzt bauen
Abbrechen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen · Senden · Jetzt bauen · Abbrechen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Mehr leichte Übungen, den Probetest wie die Schularbeit, Kapitel 3 weglassen.““ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-07-bau-fertig  
`/hochladen` · Screenshot `shots/app/s2-07-bau-fertig.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
1 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
Zuletzt
Mathematik · für Schularbeit Geschichte
nur für dich
Erledigt
16. Dez. 2026, 12:18 · 1 Datei · 1 Thema
Gespräch mit der KI vor dem Bauen
P75 Kurvendiskussion
neues Thema
freigegeben
Mathematik · 16. Dez. 2026
Dateien: geschichte-skriptum-10-seiten
Lineare Funktionen · ✓ fertig
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s2-08-mein-stoff  
`/hochladen/meins` · Screenshot `shots/app/s2-08-mein-stoff.png`

```text
HOCHLADEN
Mein Stoff
Lernseiten, die du selbst gebaut hast. „Nur für dich“ sehen außer dir nur deine Lehrkräfte im Fach und der Admin – bis der Admin sie für alle oder deine Klasse freigibt oder du sie selbst mit deiner Klasse teilst.
+ Neue Lernseiten bauen
P75 Kurvendiskussion
Nur für dich
Löschen
Mathematik · 1 Seite · für Schularbeit Geschichte
Mit der Klasse teilen geht, sobald du in einer Klasse bist.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Löschen

### s2-09-heute-nach-pdf  
`/` · Screenshot `shots/app/s2-09-heute-nach-pdf.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Noch 3 Schritte, dann ist alles startklar.
Startphase: Plus gratis bis 31.8.2027
Deine erste Seite
Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite.
Weitermachen
Ausblenden
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
1 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
(erledigt)
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s2-10-pruefungen  
`/pruefungen` · Screenshot `shots/app/s2-10-pruefungen.png`

```text
LERNEN
Prüfungen
Was wann drankommt.
Prüfung eintragen
Kommende
Noch keine Prüfung eingetragen
Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Bist du in einer Klasse, kommen ihre Prüfungen automatisch dazu.
Prüfung eintragen
Klasse beitreten
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### s2-11-pruefung-eintragen  
`/pruefungen/eintragen` · Screenshot `shots/app/s2-11-pruefung-eintragen.png`

```text
← Zurück
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Fach
Fach wählen …
Biologie
Chemie
Mathematik
Fach wählen …
Art
Schularbeit
Test
Stundenwiederholung
Mündliche Prüfung
Sonstiges
Schularbeit
Titel
Datum
Notiz (optional)
Nur für dich – deine Lehrkraft und andere sehen sie nicht.
Eintragen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Fach wählen … · Schularbeit · Eintragen
Platzhalter: „z. B. 2. Schularbeit“ · „z. B. Kapitel 3 und 4, Taschenrechner mit“

### s2-12-pruefung-eingetragen  
`/pruefungen/eintragen` · Screenshot `shots/app/s2-12-pruefung-eingetragen.png`

```text
← Zurück
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Fach
Fach wählen …
Biologie
Chemie
Mathematik
Art
Schularbeit
Test
Stundenwiederholung
Mündliche Prüfung
Sonstiges
Schularbeit
Titel
Datum
Was kommt dran? (optional – daraus wird deine Checkliste)
Flächen unter Kurven
P75 Kurvendiskussion
Notiz (optional)
Nur für dich – deine Lehrkraft und andere sehen sie nicht.
Eintragen
Bitte ein Fach wählen.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Mathematik · Schularbeit · Eintragen
Platzhalter: „z. B. 2. Schularbeit“ · „z. B. Kapitel 3 und 4, Taschenrechner mit“

### s2-12a-pruefung-ohne-fach  
`/pruefungen/eintragen` · Screenshot `shots/app/s2-12a-pruefung-ohne-fach.png`

```text
← Zurück
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Fach
Fach wählen …
Biologie
Chemie
Mathematik
Fach wählen …
Art
Schularbeit
Test
Stundenwiederholung
Mündliche Prüfung
Sonstiges
Schularbeit
Titel
Datum
Notiz (optional)
Nur für dich – deine Lehrkraft und andere sehen sie nicht.
Eintragen
Bitte ein Fach wählen.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Fach wählen … · Schularbeit · Eintragen
Platzhalter: „z. B. 2. Schularbeit“ · „z. B. Kapitel 3 und 4, Taschenrechner mit“

### s2-13-pruefung-detail  
`/pruefungen/630` · Screenshot `shots/app/s2-13-pruefung-detail.png`

```text
← Alle Prüfungen
Schularbeit
Nur für dich
Mathematik
Schularbeit Geschichte
26. Dez. 2026 · in 10 Tagen
Ändern
Löschen
Das kommt dran
Noch keine Themen
Wähl aus, was drankommt – dann gibt's hier eine Checkliste zum Lernen.
Themen wählen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Löschen

### s2-14-heute-mit-pruefung  
`/` · Screenshot `shots/app/s2-14-heute-mit-pruefung.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Nächste Prüfung: Schularbeit Geschichte in Mathematik. In 10 Tagen.
Startphase: Plus gratis bis 31.8.2027
10
Tage
Schularbeit Geschichte
Mathematik · 26. Dez. 2026
Noch keine Themen ausgewählt.
Zur Prüfung
Deine erste Seite
Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite.
Weitermachen
Ausblenden
Bereit für die Tests
i
Schularbeit Geschichte · 26.12.
Themen fehlen
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
2 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
(erledigt)
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
(erledigt)
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Was kommt bei Schularbeit Geschichte Mathematik dran?
Als Nächstes
Alle Prüfungen →
in 10 Tagen
Schularbeit Geschichte
Mathematik · 26. Dez. 2026
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
für Schularbeit Geschichte Mathematik
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · i · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Was kommt bei Schularbeit Geschichte Mathematik dran?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s2-15-probeschularbeit  
`/uebungen/probeschularbeit` · Screenshot `shots/app/s2-15-probeschularbeit.png`

```text
ÜBEN
PROBESCHULARBEIT
Probieren, bevor es zählt. BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Eine Probeschularbeit aus deinem Stoff: mit Uhr, Punkten und Note nach dem Notenschlüssel. Danach weißt du, wo die Punkte geblieben sind.
Fach
Chemie
Biologie
Mathematik
Chemie
Themen
Formelsammlung
Kohlenwasserstoffe
Dauer
Kurz
20 min · etwa 4 Aufgaben
Halbe Stunde
30 min · etwa 5 Aufgaben
Wie echt
50 min · etwa 7 Aufgaben
Notenschlüssel (Beispiel: ab 89 / 76 / 63 / 50 %)
Probeschularbeit erstellen
Die KI braucht meist 20–60 Sekunden. Die Uhr läuft erst, wenn du auf „Los“ tippst.
Standard-Notenschlüssel: ab 89 / 76 / 63 / 50 % für 1 / 2 / 3 / 4. Hat deine Lehrkraft einen eigenen, trag ihn beim Start ein – Prepped merkt ihn sich fürs Fach.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Chemie · Kurz 20 min · etwa 4 Aufgaben · Halbe Stunde 30 min · etwa 5 Aufgaben · Wie echt 50 min · etwa 7 Aufgaben · Probeschularbeit erstellen

### s2-16-uebungen  
`/uebungen` · Screenshot `shots/app/s2-16-uebungen.png`

```text
LERNEN
Üben
Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. Was du falsch hattest, sammelt dein Fehlerheft.
Neu hier? Fang mit Neues Übungsset an: Thema wählen, los. Was du falsch hast, übst du später im Fehlerheft nach.
Kurz zeigen
Neues Übungsset Plus
– Startphase: Plus gratis bis 31.8.2027
Thema wählen, Übungsarten, Schwierigkeit – die KI baut dir Aufgaben.
Matura-Training Plus
– Startphase: Plus gratis bis 31.8.2027
Aufgaben wie bei der Matura – Mathe, Sprachen, Deutsch, Latein, mündlich.
Fehlerheft
Noch leer – gut so!
Probeschularbeit Plus
– Startphase: Plus gratis bis 31.8.2027
BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Mit Uhr, Punkten und Note – aus deinem Stoff oder für eine Prüfung.
Erklär's mir zurück BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Erklär ein Thema in eigenen Worten – der Tutor findet die Lücken.
Probe-Matura BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Ganze Matura oder kurze Probe auf Zeit – Teil 1 und Teil 2, Note nach dem offiziellen Schlüssel.
Notenrechner BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Was brauche ich für den Zweier?
Simulationen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Wurf, Pendel, Zinseszins … mit Reglern ausprobieren.
Dranbleiben BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Tagesziel 0 % · Serie 0 Tage
Schritt für Schritt lösen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Selbst rechnen, jede Zeile prüfen lassen, Tipps statt Lösung
Wissenslandkarte BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Deine Themen als Netz – was sitzt, was kommt als Nächstes.
Erklär's mir
Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht und fragt nach. Am Ende sagt sie dir, was gut war und was gefehlt hat. Wer erklären kann, hat's verstanden.
Öffne zuerst ein Thema unter Fächer – dort gibt es den Knopf auch.
Meine Übungssets
Noch keine Übungssets.
Übungsset bauen
Frag den
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Kurz zeigen · Hinweis ausblenden · Frag den Tutor

### s2-17-uebungen-neu  
`/uebungen/neu` · Screenshot `shots/app/s2-17-uebungen-neu.png`

```text
ÜBEN
NEUES ÜBUNGSSET
Neues Übungsset Plus
– Startphase: Plus gratis bis 31.8.2027
Die KI baut dir Übungen aus genau dem Stoff, den du gerade lernst.
Fach
Chemie
Biologie
Mathematik
Chemie
Themen
Formelsammlung
Kohlenwasserstoffe
Übungsarten
Quiz (Auswahl)
Richtig oder falsch
Lückentext
Zuordnen
Reihenfolge
Rechnen
Fehler finden
In eigenen Worten
Vokabeln
Lernkarten
Aufgaben mit Lösung und Tipps
Schreibaufgabe (KI korrigiert)
Schwierigkeit
i
leicht
mittel
schwer (wie bei der Schularbeit)
gemischt, von leicht nach schwer
Wie viele Aufgaben?
etwa 10
etwa 20
etwa 30
etwa 10
Übungsset bauen
Die KI braucht meist 20–60 Sekunden. KI-Übungen können Fehler enthalten – wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Chemie · i · gemischt, von leicht nach schwer · etwa 10 · Übungsset bauen

### s2-18-themen-waehlen  
`/pruefungen/eintragen?id=630` · Screenshot `shots/app/s2-18-themen-waehlen.png`

```text
← Zurück
Prüfung ändern
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Fach
Fach wählen …
Biologie
Chemie
Mathematik
Art
Schularbeit
Test
Stundenwiederholung
Mündliche Prüfung
Sonstiges
Schularbeit
Titel
Datum
Was kommt dran? (optional – daraus wird deine Checkliste)
Flächen unter Kurven
P75 Kurvendiskussion
Notiz (optional)
Nur für dich – deine Lehrkraft und andere sehen sie nicht.
Speichern
Löschen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Mathematik · Schularbeit · Speichern · Löschen
Platzhalter: „z. B. 2. Schularbeit“ · „z. B. Kapitel 3 und 4, Taschenrechner mit“

### s2-19-pruefung-mit-themen  
`/pruefungen/630` · Screenshot `shots/app/s2-19-pruefung-mit-themen.png`

```text
← Alle Prüfungen
Schularbeit
Nur für dich
Mathematik
Schularbeit Geschichte
26. Dez. 2026 · in 10 Tagen
🎯 Übungsset für diese Prüfung
⏱ Probeschularbeit
🗓 Lernplan bis dahin
Ändern
Löschen
Noch 3 Punkte,
dann bist du prepped.
📅 Lernplan: heute 1 Punkt (markiert), dann bist du bis zum Vortag fertig und hast einen Tag zum Wiederholen.
Deine Checkliste
Schularbeit · 26. Dez. 2026 · in 10 Tagen
0/3
Lineare Funktionen
Flächen unter Kurven
heute · als Nächstes
Lineare Funktionen
Flächen unter Kurven
öffnen
Lineare Funktionen
P75 Kurvendiskussion
öffnen
Weiter: Lineare Funktionen
Was kommt dran?
Abhaken wird nur auf diesem Gerät gespeichert.
Das kommt dran
Flächen unter Kurven
Bestimmtes Integral als Fläche
Lineare Funktionen
P75 Kurvendiskussion
Extremstellen und Wendepunkte
Lineare Funktionen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · 🗓 Lernplan bis dahin · Löschen

### s2-20-probeschularbeit-mit-pruefung  
`/uebungen/probeschularbeit` · Screenshot `shots/app/s2-20-probeschularbeit-mit-pruefung.png`

```text
ÜBEN
PROBESCHULARBEIT
Probieren, bevor es zählt. BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Eine Probeschularbeit aus deinem Stoff: mit Uhr, Punkten und Note nach dem Notenschlüssel. Danach weißt du, wo die Punkte geblieben sind.
Für eine Prüfung aus deinem Kalender (optional)
– keine bestimmte –
Mathematik: Schularbeit Geschichte (26. Dez. 2026)
– keine bestimmte –
Fach
Chemie
Biologie
Mathematik
Chemie
Themen
Formelsammlung
Kohlenwasserstoffe
Dauer
Kurz
20 min · etwa 4 Aufgaben
Halbe Stunde
30 min · etwa 5 Aufgaben
Wie echt
50 min · etwa 7 Aufgaben
Notenschlüssel (Beispiel: ab 89 / 76 / 63 / 50 %)
Probeschularbeit erstellen
Die KI braucht meist 20–60 Sekunden. Die Uhr läuft erst, wenn du auf „Los“ tippst.
Standard-Notenschlüssel: ab 89 / 76 / 63 / 50 % für 1 / 2 / 3 / 4. Hat deine Lehrkraft einen eigenen, trag ihn beim Start ein – Prepped merkt ihn sich fürs Fach.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · – keine bestimmte – · Chemie · Kurz 20 min · etwa 4 Aufgaben · Halbe Stunde 30 min · etwa 5 Aufgaben · Wie echt 50 min · etwa 7 Aufgaben · Probeschularbeit erstellen

### s2-21-dranbleiben  
`/uebungen/dranbleiben` · Screenshot `shots/app/s2-21-dranbleiben.png`

```text
ÜBEN
DRANBLEIBEN
Dranbleiben BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Ein kleines Tagesziel, eine Serie, die mitzählt, und ein Lernplan bis zur Prüfung.
0 %
0/10 MIN.
HEUTE
0 von 10 Minuten – noch 10.
Zählt die Zeit, während du Übungen löst (Lernseiten, Übungssets, Fehlerheft, Probeschularbeit).
5
10
15
20
30
45
60
10
Minuten pro Tag
Aufgaben pro Tag
Minuten pro Tag
Serie
Joker dieser Woche: noch frei
0
Tage in Folge mit Tagesziel
Einen verpassten Tag pro Woche rettet der Joker.
Lernplan bis zur Prüfung
Wähle eine Prüfung: Prepped verteilt ihre Themen auf die Tage bis dahin. Der letzte Tag ist zum Wiederholen.
Mathematik: Schularbeit Geschichte (26.12.2026)
Lernplan erstellen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · 10 · Minuten pro Tag · Mathematik: Schularbeit Geschichte (26.12.2026) · Lernplan erstellen

### s2-22-probeschularbeit-pruefung-gewaehlt  
`/uebungen/probeschularbeit` · Screenshot `shots/app/s2-22-probeschularbeit-pruefung-gewaehlt.png`

```text
ÜBEN
PROBESCHULARBEIT
Probieren, bevor es zählt. BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Eine Probeschularbeit aus deinem Stoff: mit Uhr, Punkten und Note nach dem Notenschlüssel. Danach weißt du, wo die Punkte geblieben sind.
Für eine Prüfung aus deinem Kalender (optional)
– keine bestimmte –
Mathematik: Schularbeit Geschichte (26. Dez. 2026)
Fach
Chemie
Biologie
Mathematik
Themen
Flächen unter Kurven
P75 Kurvendiskussion
Dauer
Kurz
20 min · etwa 4 Aufgaben
Halbe Stunde
30 min · etwa 5 Aufgaben
Wie echt
50 min · etwa 7 Aufgaben
Notenschlüssel (Beispiel: ab 89 / 76 / 63 / 50 %)
Probeschularbeit erstellen
Die KI braucht meist 20–60 Sekunden. Die Uhr läuft erst, wenn du auf „Los“ tippst.
Standard-Notenschlüssel: ab 89 / 76 / 63 / 50 % für 1 / 2 / 3 / 4. Hat deine Lehrkraft einen eigenen, trag ihn beim Start ein – Prepped merkt ihn sich fürs Fach.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Mathematik: Schularbeit Geschichte (26. Dez. 2026) · Mathematik · Kurz 20 min · etwa 4 Aufgaben · Halbe Stunde 30 min · etwa 5 Aufgaben · Wie echt 50 min · etwa 7 Aufgaben · Probeschularbeit erstellen

### s2-23-probeschularbeit-bereit  
`/uebungen/probeschularbeit/1` · Screenshot `shots/app/s2-23-probeschularbeit-bereit.png`

```text
← Probeschularbeiten
Formelsammlung
MATHEMATIK · PROBESCHULARBEIT · 50 MIN
Schularbeit Geschichte
Von der KI aus deinem Stoff zusammengestellt – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
BEREIT?
5 Aufgaben · 12 Punkte · 50 min
P109 Ankreuzen · 2 P.
P109 Richtig oder falsch · 2 P.
P109 Lücken · 2 P.
P109 Rechnen · 2 P.
P109 Erkläre · 4 P.
1	Sehr gut	11–12 Punkte
2	Gut	10–10 Punkte
3	Befriedigend	8–9 Punkte
4	Genügend	6–7 Punkte
5	Nicht genügend	unter 6 Punkten
Wie echt: Uhr läuft, keine Lösungen bis zur Abgabe. Ist die Zeit um, wird automatisch abgegeben.
Los – Uhr starten
Löschen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Los – Uhr starten · Löschen

### s2-24-probeschularbeit-laeuft  
`/uebungen/probeschularbeit/1` · Screenshot `shots/app/s2-24-probeschularbeit-laeuft.png`

```text
← Probeschularbeiten
Formelsammlung
MATHEMATIK · PROBESCHULARBEIT · 50 MIN
Schularbeit Geschichte
Von der KI aus deinem Stoff zusammengestellt – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
⏱ 49:59
5 Aufgaben · 12 Punkte
Abgeben
Aufgabe 1 · 2 Punkte
P109 Ankreuzen
P109 Was ist 2+2?
A
3
B
4
C
5
P109 Was ist 3·3?
A
6
B
9
C
12
Aufgabe 2 · 2 Punkte
P109 Richtig oder falsch
P109 k ist die Steigung.
Richtig
Falsch
P109 d ist die Steigung.
Richtig
Falsch
Aufgabe 3 · 2 Punkte
P109 Lücken
Bei f(x) = kx + d heißt k
und d
Aufgabe 4 · 2 Punkte
P109 Rechnen
P109 Rechne 5 + 4
Aufgabe 5 · 4 Punkte
P109 Erkläre
P109 Erkläre, was die Steigung k angibt.
Abgeben
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abgeben · A 3 · B 4 · C 5 · A 6 · B 9 · C 12 · Richtig · Falsch
Platzhalter: „Deine Antwort …“ · „Ergebnis“

### s4-menue-gruppen  
`/` · Screenshot `shots/app/s4-menue-gruppen.png`

```text
Zusammen lernen
Meine Gruppen
Lerngruppen mit Freund:innen
Gruppe gründen
Du lädst die anderen ein
Mit Code beitreten
Code von Gruppe oder Lehrkraft
Schule
Meine Kurse
Fächer mit Stoff & Abgaben der Lehrkraft
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s4-menue-konto  
`/` · Screenshot `shots/app/s4-menue-konto.png`

```text
nora.neu · Schüler:in
Mein Konto
Meine Chats
Merkzettel
Freunde einladen
Mitgliedschaft
Einstellungen
Abmelden
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Abmelden · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s4-menue-lernen  
`/` · Screenshot `shots/app/s4-menue-lernen.png`

```text
Alle Fächer
Prüfungen & Kalender
Abgaben
Übungen
Fehlerheft
Matura
Probeschularbeit
Notenrechner
Dranbleiben
Formelsammlung
Merkzettel
Mein Stoff
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s4-suche-strg-k  
`/` · Screenshot `shots/app/s4-suche-strg-k.png`

```text
☀️
Startseite
Fragen zum ganzen Stoff
Meine Kurse
Abgaben
Beispiele abhaken
Prüfungen
alle Termine
Üben
eigenes Übungsset bauen
✏️
Fehlerheft
falsche Antworten wiederholen
Matura-Training
Aufgaben im Matura-Format (Mathe, Sprachen, Deutsch, mündlich)
↑ ↓ auswählen · Enter öffnen · Esc schließen
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „Wohin? Thema, Prüfung, Kurs, Seite …“ · „z. B. „Stell mir 5 Fragen zu …““

### s4-tour-ende  
`/` · Screenshot `shots/app/s4-tour-ende.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar.
Startphase: Plus gratis bis 31.8.2027
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
0 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
Foto vom Heft oder ein PDF – daraus übst du später.
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
Dann zählt Heute runter und der Tutor weiß, was drankommt.
Eintragen
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Als Nächstes
Alle Prüfungen →
Noch nichts geplant
Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf.
Prüfung eintragen
Klasse beitreten
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
aus deinem Stoff
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes?
Platzhalter: „„Was kommt bei der nächsten Schularbeit?““

### s5-01-wissenslandkarte  
`/wissenslandkarte` · Screenshot `shots/app/s5-01-wissenslandkarte.png`

```text
1
AA
Anna
ÜBEN
Wissenslandkarte
Deine Themen als Netz: Was sitzt schon, was kommt als Nächstes?
Chemie
0 von 1 Thema sitzt · noch ohne Voraussetzungen
Biologie
0 von 2 Themen sitzen · noch ohne Voraussetzungen
Mathematik
0 von 3 Themen sitzen · noch ohne Voraussetzungen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna

### s5-02-wissenslandkarte-fach  
`/wissenslandkarte` · Screenshot `shots/app/s5-02-wissenslandkarte-fach.png`

```text
1
AA
Anna
ÜBEN
Wissenslandkarte
Deine Themen als Netz: Was sitzt schon, was kommt als Nächstes?
Chemie
0 von 1 Thema sitzt · noch ohne Voraussetzungen
Biologie
0 von 2 Themen sitzen · noch ohne Voraussetzungen
Mathematik
0 von 3 Themen sitzen · noch ohne Voraussetzungen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna

### s5-03-matura-training  
`/uebungen/matura` · Screenshot `shots/app/s5-03-matura-training.png`

```text
1
AA
Anna
← Üben
Matura-Training
MATURA · TRAINING
Matura-Training Plus
– Startphase: Plus gratis bis 31.8.2027
Aufgaben wie bei der Matura – in den echten Formaten, aber jedes Mal neu. Am besten im Prüfungsmodus mit Uhr.
ÜBUNG
keine offizielle Matura-Aufgabe
1 · FACH WÄHLEN
Mathematik (AHS)
Teil 1 nach Grundkompetenzen, Teil 2 mit vernetzten Aufgaben
Angewandte Mathematik (BHS)
Teil A und Teil B mit Aufgaben im Kontext
Schreibaufgaben in den Matura-Textsorten
Englisch
Reading, Language in Use, Writing
Spanisch
Lesen, Sprachverwendung im Kontext, Schreiben
Französisch
Lesen, Sprachverwendung im Kontext, Schreiben
Italienisch
Lesen, Sprachverwendung im Kontext, Schreiben
Latein
Übersetzung und Interpretation
Mündliche Matura (jedes Fach)
Themenbereich üben: Wiedergeben, Anwenden, Bewerten
2 · TEIL
Teil 1
Teil 2
3 · INHALTSBEREICH
Gemischt
AG
FA
AN
WS
DEIN SET
Fach
Mathematik (AHS)
Teil
Teil 1
Zeit im Prüfungsmodus
60 Min.
Format
wie Zentralmatura
Matura-Set bauen →
Vorschlag für den Prüfungsmodus: 60 Minuten
PROBE-MATURA AUF ZEIT
Alles auf einmal wie am Prüfungstag: Uhr, Teil 1 und Teil 2, Note nach dem offiziellen Schlüssel.
Probe-Matura starten
mit Note
ECHTE MATURA-AUFGABEN
Die Aufgaben und Lösungen der bisherigen Matura-Termine gibt es frei beim Bildungsministerium. Die KI hier baut neue Aufgaben im selben Format – sie kann Fehler enthalten. Im Zweifel mit den offiziellen Lösungen oder deiner Lehrkraft vergleichen.
Frühere Termine
matura.gv.at öffnen ↗
FORMELSAMMLUNG (MATHEMATIK)
Die offizielle Formelsammlung (Stand 1. Dezember 2022) darfst du bei der Matura verwenden – also auch beim Üben. Die Aufgaben hier verwenden ihre Schreibweise.
Zur Formelsammlung
zum Nachschlagen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Mathematik (AHS) Teil 1 nach Grundkompetenzen, Teil 2 mit vernetzten Aufgaben · Angewandte Mathematik (BHS) Teil A und Teil B mit Aufgaben im Kontext · Deutsch Schreibaufgaben in den Matura-Textsorten · Englisch Reading, Language in Use, Writing · Spanisch Lesen, Sprachverwendung im Kontext, Schreiben · Französisch Lesen, Sprachverwendung im Kontext, Schreiben · Italienisch Lesen, Sprachverwendung im Kontext, Schreiben · Latein Übersetzung und Interpretation · Mündliche Matura (jedes Fach) Themenbereich üben: Wiedergeben, Anwenden, Bewerten · Matura-Set bauen →

### s5-04-probe-matura  
`/uebungen/probe-matura` · Screenshot `shots/app/s5-04-probe-matura.png`

```text
1
AA
Anna
ÜBEN
PROBE-MATURA
Einmal Matura, bevor sie zählt. BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Eine ganze Matura (oder eine kurze Probe) mit Uhr, Teil 1 und Teil 2, Punkten und Note nach dem offiziellen Beurteilungsschlüssel. Die KI baut jedes Mal neue Aufgaben in den Matura-Formaten.
Lieber einzelne Teile üben? → Matura-Training
Matura-Fach
Mathematik (AHS)
Angewandte Mathematik (BHS)
Englisch
Spanisch
Französisch
Italienisch
Latein
Mathematik (AHS)
Teil 1 nach Grundkompetenzen, Teil 2 mit vernetzten Aufgaben
Umfang
Ganze Matura
270 min · 28 Aufgaben · offizielle Dauer
Kurze Probe
90 min · 10 Aufgaben · anteilig, Note hochgerechnet
Bereich (optional)
alle Bereiche gemischt
Algebra und Geometrie (AG)
Funktionale Abhängigkeiten (FA)
Analysis (AN)
Wahrscheinlichkeit und Statistik (WS)
alle Bereiche gemischt
Beurteilungsschlüssel offiziell
Probe-Matura erstellen
Die KI braucht etwa eine Minute. Neue Aufgaben, keine Kopien echter Matura-Aufgaben – die findest du auf matura.gv.at.
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Mathematik (AHS) · Ganze Matura 270 min · 28 Aufgaben · offizielle Dauer · Kurze Probe 90 min · 10 Aufgaben · anteilig, Note hochgerechnet · alle Bereiche gemischt · Probe-Matura erstellen

### s5-05-probe-matura-gestartet  
`/uebungen/probe-matura/2` · Screenshot `shots/app/s5-05-probe-matura-gestartet.png`

```text
1
AA
Anna
← Probe-Matura
Formelsammlung
PROBE-MATURA · MATHEMATIK (AHS) · 90 MIN
Mathematik (AHS) · kurze Probe
Aufgaben von der KI erstellt – Fehler sind möglich.
BEREIT?
4 Aufgaben · 90 min
Teil 1 · 2 Aufgaben
AN 1.3 – P165 Änderungsmaße
FA 2.1 – P165 Lineare Funktionen
Teil 2 · 2 Aufgaben
WS 2.2 – P165 Würfelspiel
AN 3.3 – P165 Begründen
Wie echt: Die Uhr läuft, Lösungen gibt es erst nach der Abgabe. Deine Antworten werden laufend gespeichert. Läuft die Zeit ab, wird automatisch abgegeben.
Los – Uhr starten
Löschen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Los – Uhr starten · Löschen

### s5-06-fehlerheft  
`/uebungen/fehlerheft` · Screenshot `shots/app/s5-06-fehlerheft.png`

```text
1
AA
Anna
ÜBEN
FEHLERHEFT
Fehlerheft
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
Nichts offen – falsche Antworten aus Übungen landen automatisch hier.
Übungsset bauen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna

### s5-07-fehler-training  
`/uebungen/fehlerheft/training` · Screenshot `shots/app/s5-07-fehler-training.png`

```text
1
AA
Anna
ÜBEN
FEHLERHEFT
FEHLER-TRAINING
Fehler-Training
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
Heute ist nichts dran
Heute ist kein Fehler dran. Schau morgen wieder vorbei!
Zurück zum Fehlerheft
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna

### s5-08-erklaeren  
`/uebungen/erklaeren` · Screenshot `shots/app/s5-08-erklaeren.png`

```text
1
AA
Anna
ÜBEN
ERKLÄR'S MIR ZURÜCK
Erklär's mir zurück
Erklär ein Thema in deinen eigenen Worten. Der Tutor vergleicht mit dem Lernstoff und zeigt dir, was schon sitzt und wo noch Lücken sind.
Welches Thema willst du erklären?
Wähl ein Thema aus deinen Fächern. Am besten eines, das du gerade gelernt hast.
Fach und Thema
Thema wählen …
Formelsammlung
Kohlenwasserstoffe
Tierlexikon
Genetik
Integralrechnung
Lineare Funktionen
Flächen unter Kurven
Thema wählen …
Los geht's
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Thema wählen … · Los geht's

### s6-01-heute-schueler-a-vorher  
`/` · Screenshot `shots/app/s6-01-heute-schueler-a-vorher.png`

```text
1
AA
Anna
MITTWOCH, 16. DEZEMBER
Guten Abend, Anna.
Nächste Prüfung: Test Funktionen in Mathematik. In 3 Tagen.
Startphase: Plus gratis bis 31.8.2027
3
Tage
Test Funktionen
Mathematik · 19. Dez. 2026
Noch keine Themen ausgewählt.
Zur Prüfung
Wie viel Zeit hast du heute?
10 Min
25 Min
60 Min
Dein Plan für 25 Minuten
0 von 3 erledigt
Chemie · Wiederholen
8 Min · Lernkarten: Kohlenwasserstoffe
Los
Mathematik · Lernseite
12 Min · Lineare Funktionen: Geänderte Seite
Mathematik · Abschluss
5 Min · Probe-Matura: Mathematik (AHS) · kurze Probe – zum Festigen
Lesen, Üben und Wiederholen wechseln sich ab. Jeder Schritt ist in ein paar Minuten machbar.
Bereit für die Tests
i
Test Funktionen · 19.12.
Themen fehlen
1. Schularbeit · 23.12.
20 %
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Was kommt bei Test Funktionen Mathematik dran?
Erklär mir Lineare Funktionen nochmal einfach.
Als Nächstes
Alle Prüfungen →
vorbei
HÜ Funktionen
Abgabe · 0 von 2 Beispielen · Mathematik 9a
in 3 Tagen
Test Funktionen
Mathematik · 19. Dez. 2026
in 7 Tagen
1. Schularbeit
Mathematik · 23. Dez. 2026
Weiterlernen
Alle Fächer →
Lineare Funktionen
Mathematik
Integralrechnung
Mathematik · weiter bei „Lineare Funktionen“
Kohlenwasserstoffe
Chemie · weiter bei „Vorschlag-Test“
Flächen unter Kurven
Mathematik · weiter bei „Lineare Funktionen“
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
für Test Funktionen Mathematik
Erklär's mir
Lineare Funktionen erklären
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
Probe-Matura: Mathematik (AHS) · kurze Probe
4 Aufgaben
Neu
bei Prepped
Alles klar
Tutor sucht selbst im Internet
Du musst nicht mehr „such im Internet“ schreiben: Bei aktuellen Themen, Fakten, die er nicht sicher weiß, oder wenn du Quellen brauchst, sucht der Tutor selbst. Die Quellen stehen unter der Antwort.
Zum Tutor
Offizielle Formelsammlung
Die Formelsammlung der Mathematik-Matura ist jetzt in Prepped – mit Sprung zu jedem Kapitel. Beim Üben in Mathe oben auf „Formelsammlung“.
Ansehen
Matura-Training
Aufgaben wie bei der Matura – Mathe nach Grundkompetenzen, Sprachen, Deutsch, Latein und mündliche Matura für jedes Fach. Am besten im Prüfungsmodus.
Ausprobieren
Tipps, Foto-Check und deine typischen Fehler
Hol dir bei Aufgaben erst einen Tipp statt der Lösung, lass die KI dein Foto einer Rechnung prüfen und mach eine Probe-Schularbeit aus deinen eigenen Fehlern.
Zum Fehlerheft
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · 10 Min · 25 Min · 60 Min · i · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Was kommt bei Test Funktionen Mathematik dran? · Erklär mir Lineare Funktionen nochmal einfach. · Erklär's mir Lineare Funktionen erklären · Alles klar
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s6-02-fach-mathematik  
`/mathematik` · Screenshot `shots/app/s6-02-fach-mathematik.png`

```text
1
AA
Anna
FÄCHER
MATHEMATIK
Mathematik
8. Klasse · Kurs Mathematik 9a mit Lena Lehrer
Wissenslandkarte
Tutor für Mathematik
Im Unterricht
von Lena Lehrer
01
Integralrechnung
Testdaten: Stammfunktionen, bestimmtes Integral und Flächeninhalte.
02
Lineare Funktionen
k und d verstehen
für 1. Schularbeit
Stoff der 8. Klasse
01
Flächen unter Kurven
Bestimmtes Integral als Fläche
Test
in 3 Tagen
19. Dez. 2026
Test Funktionen
Noch keine Themen ausgewählt.
Schularbeit
in 7 Tagen
23. Dez. 2026
1. Schularbeit
2.–3. Stunde
Lineare Funktionen
ABGABEN IN MATHEMATIK
HÜ Funktionen
0 / 2
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Frag den Tutor

### s6-03-thema  
`/mathematik/integralrechnung` · Screenshot `shots/app/s6-03-thema.png`

```text
1
AA
Anna
FÄCHER
MATHEMATIK
Formelsammlung
10. Nov. 2026
Integralrechnung
☆ Merken
Testdaten: Stammfunktionen, bestimmtes Integral und Flächeninhalte.
Eigene Übungen bauen
Plus
– Startphase: Plus gratis bis 31.8.2027
Erklär's mir
Erklär's mir zurück
Plus
– Startphase: Plus gratis bis 31.8.2027
Podcast zu diesem Thema
Ein kurzes Gespräch über den Stoff zum Anhören – im Bus, beim Spazieren. Wird einmal erstellt und gilt dann für alle.
Podcast erstellen
Kompletter Stoff
Stammfunktion, bestimmtes Integral und Fläche unter einer Kurve.
Lernkarten
Frage vorne, Antwort hinten.
Übungen
Ein paar Aufgaben mit Lösung.
Probetest
Kurzer Test mit Lösungen.
Lineare Funktionen
Alles zu k und d
Gemeinsam lernen
Starte einen Raum zu diesem Thema und lade per Code oder Link ein.
Kopf an Kopf
Gleiche Fragen, jede Person auf ihrem Niveau
Fehler finden
Falsche Aussagen im Text aufspüren
Teamaufgabe
Jede Person hat andere Quellen
Probetest zu zweit
Mit Korrektur über Kreuz
Raum starten
Code eingeben
Höchstens 4 Personen, 24 Stunden gültig. Die anderen sehen nur deinen Vornamen.
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · ☆ Merken · Erklär's mir · Podcast erstellen · Kopf an Kopf Gleiche Fragen, jede Person auf ihrem Niveau · Fehler finden Falsche Aussagen im Text aufspüren · Teamaufgabe Jede Person hat andere Quellen · Probetest zu zweit Mit Korrektur über Kreuz · Raum starten · Code eingeben

### s6-04-lernseite-schueler-a  
`/mathematik/integralrechnung/stoff` · Screenshot `shots/app/s6-04-lernseite-schueler-a.png`

```text
1
AA
Anna
Mathematik
Integralrechnung
Kompletter Stoff
Stoff
Lernkarten
Übungen
Probetest
Lineare Funktionen
Fehler melden
Vorlesen
☆ Merken
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Fehler melden · Vorlesen · ☆ Merken · Frag den Tutor

### s6-05-lernseite-beantwortet  
`/mathematik/integralrechnung/stoff` · Screenshot `shots/app/s6-05-lernseite-beantwortet.png`

```text
1
AA
Anna
Mathematik
Integralrechnung
Kompletter Stoff
Stoff
Lernkarten
Übungen
Probetest
Lineare Funktionen
Fehler melden
Vorlesen
☆ Merken
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Fehler melden · Vorlesen · ☆ Merken · Frag den Tutor

### s6-06-thema-lernkarten  
`/mathematik/integralrechnung/lernkarten` · Screenshot `shots/app/s6-06-thema-lernkarten.png`

```text
1
AA
Anna
Mathematik
Integralrechnung
Lernkarten
Stoff
Lernkarten
Übungen
Probetest
Lineare Funktionen
Fehler melden
Vorlesen
☆ Merken
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Fehler melden · Vorlesen · ☆ Merken · Frag den Tutor

### s6-06-thema-probetest  
`/mathematik/integralrechnung/probetest` · Screenshot `shots/app/s6-06-thema-probetest.png`

```text
1
AA
Anna
Mathematik
Integralrechnung
Probetest
Stoff
Lernkarten
Übungen
Probetest
Lineare Funktionen
Fehler melden
Vorlesen
☆ Merken
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Fehler melden · Vorlesen · ☆ Merken · Frag den Tutor

### s6-06-thema-uebungen  
`/mathematik/integralrechnung/uebungen` · Screenshot `shots/app/s6-06-thema-uebungen.png`

```text
1
AA
Anna
Mathematik
Integralrechnung
Übungen
Stoff
Lernkarten
Übungen
Probetest
Lineare Funktionen
Fehler melden
Vorlesen
☆ Merken
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Fehler melden · Vorlesen · ☆ Merken · Frag den Tutor

### s6-08-uebungsset  
`/uebungen/87` · Screenshot `shots/app/s6-08-uebungsset.png`

```text
1
AA
Anna
← Üben
Formelsammlung
P37 Set aus der KI
Von der KI aus deinem Stoff gebaut – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
Üben
5 Minuten
10 Minuten
15 Minuten
20 Minuten
30 Minuten
45 Minuten
50 Minuten
5 Minuten
Prüfungsmodus starten
i
+ Mehr Aufgaben dazu
Löschen
Wie sicher fühlst du dich?
unsicher
geht so
sicher
Überspringen
Grundlagen
Quiz
P37 Frage: 2+2?
A
3
B
4
C
5
Auswerten
RF
P37 Aussage: k ist die Steigung.
Richtig
Falsch
Prüfen
Rechnen
P37 Rechne 9 + 4
📷 Meine Rechnung prüfen
✍️ Schritt für Schritt lösen
Neue Zahlen
🎯 Anpassen
Prüfen
FOKUS-SITZUNG
25:00
Startet mit deiner ersten Antwort.
DIESE SITZUNG
Richtig
0 / 0
In Folge
0
Neu sicher
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Üben · 5 Minuten · Prüfungsmodus starten · i · + Mehr Aufgaben dazu · Löschen · 😬 unsicher · 🙂 geht so · 😎 sicher · Überspringen · A 3 · B 4 · C 5 · Auswerten · Richtig · Falsch · Prüfen · 📷 Meine Rechnung prüfen · Neue Zahlen · 🎯 Anpassen · Frag den Tutor
Platzhalter: „Ergebnis“

### s6-09-uebungsset-beantwortet  
`/uebungen/87` · Screenshot `shots/app/s6-09-uebungsset-beantwortet.png`

```text
1
AA
Anna
← Üben
Formelsammlung
P37 Set aus der KI
Von der KI aus deinem Stoff gebaut – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
Üben
5 Minuten
10 Minuten
15 Minuten
20 Minuten
30 Minuten
45 Minuten
50 Minuten
5 Minuten
Prüfungsmodus starten
i
+ Mehr Aufgaben dazu
Löschen
Grundlagen
Quiz
P37 Frage: 2+2?
A
3
B
4
C
5
Auswerten
RF
P37 Aussage: k ist die Steigung.
Richtig
Falsch
Prüfen
Rechnen
P37 Rechne 9 + 4
📷 Meine Rechnung prüfen
✍️ Schritt für Schritt lösen
Richtig: 13 Warum falsch?
13
0 von 1 richtig
Nochmal
FOKUS-SITZUNG
24:58
Pause in 25 Minuten
DIESE SITZUNG
Richtig
0 / 1
In Folge
0
Neu sicher
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Üben · 5 Minuten · Prüfungsmodus starten · i · + Mehr Aufgaben dazu · Löschen · A 3 · B 4 · C 5 · Auswerten · Richtig · Falsch · Prüfen · 📷 Meine Rechnung prüfen · Warum falsch? · Nochmal · Frag den Tutor
Platzhalter: „Ergebnis“

### s6-10-fehlerheft-nach-uebung  
`/uebungen/fehlerheft` · Screenshot `shots/app/s6-10-fehlerheft-nach-uebung.png`

```text
1
AA
Anna
ÜBEN
FEHLERHEFT
Fehlerheft
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
Heute dran: 1 Fehler
Training starten
1
HEUTE DRAN
0
DIESE WOCHE GELERNT
Die KI baut neue Aufgaben mit derselben Falle – andere Zahlen, andere Beispiele.
Ähnliche Aufgaben üben
Plus
– Startphase: Plus gratis bis 31.8.2027
Deine typischen Fehler
Aus den letzten 60 Tagen. Prepped erkennt sie an deinen Antworten (z. B. nur das Vorzeichen falsch, nur der Akzent fehlt).
Rechenfehler
1× · 1 offen
💡 Rechne mit einer Probe nach (Ergebnis einsetzen) oder überschlag grob. Zwischenschritte sauber untereinander schreiben.
Gezielt üben: Rechenfehler
Plus
– Startphase: Plus gratis bis 31.8.2027
Probe-Schularbeit aus deinen Fehlern
Die KI baut eine Schularbeit mit neuen Aufgaben, die genau deine Fehler trainieren. Am besten im Prüfungsmodus mit Uhr machen.
Probe-Schularbeit bauen
Plus
– Startphase: Plus gratis bis 31.8.2027
P37 Set aus der KI
16. Dez. 2026, 12:40
Rechenfehler
Stufe 0/4 · heute dran
P37 Rechne 9 + 4
Deine Antwort: 7
Richtig: 13
Warum falsch?
✍️ Schritt für Schritt lösen
3 ähnliche Aufgaben
Plus
– Startphase: Plus gratis bis 31.8.2027
Entfernen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Ähnliche Aufgaben üben Plus – Startphase: Plus gratis bis 31.8.2027 · Gezielt üben: Rechenfehler Plus – Startphase: Plus gratis bis 31.8.2027 · Probe-Schularbeit bauen Plus – Startphase: Plus gratis bis 31.8.2027 · Warum falsch? · 3 ähnliche Aufgaben Plus – Startphase: Plus gratis bis 31.8.2027 · Entfernen

### s6-11-heute-nach-woche  
`/` · Screenshot `shots/app/s6-11-heute-nach-woche.png`

```text
1
AA
Anna
MITTWOCH, 16. DEZEMBER
Willkommen zurück, Anna.
Zuletzt am 9.12. warst du bei P37 Set aus der KI dran. Die eine offene schaffst du in etwa 2 Minuten.
Die offene üben
Startphase: Plus gratis bis 31.8.2027
3
Tage
Test Funktionen
Mathematik · 19. Dez. 2026
Noch keine Themen ausgewählt.
Zur Prüfung
Kurz-Revanche
Stufe 0/4
Eine Aufgabe aus deinem Fehlerheft – dauert etwa eine Minute. · P37 Set aus der KI Mit neuen Zahlen.
Rechnen
P37 Rechne 1 + 4
Neue Zahlen
🎯 Anpassen
Prüfen
1 Fehler im Training →
Später
Wie viel Zeit hast du heute?
10 Min
25 Min
60 Min
Dein Plan für 25 Minuten
0 von 4 erledigt
Mathematik · 1 Frage
2 Min · dein letzter Fehler (P37 Set aus der KI)
Los
Chemie · Wiederholen
8 Min · Lernkarten: Kohlenwasserstoffe
Mathematik · Lernseite
10 Min · Lineare Funktionen: Geänderte Seite
Mathematik · Abschluss
5 Min · P37 Set aus der KI – zum Festigen
Lesen, Üben und Wiederholen wechseln sich ab. Jeder Schritt ist in ein paar Minuten machbar.
Bereit für die Tests
i
Test Funktionen · 19.12.
Themen fehlen
1. Schularbeit · 23.12.
20 %
Wochenziel
Ziel ändern
1 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
gelernt
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Was kommt bei Test Funktionen Mathematik dran?
Erklär mir Integralrechnung nochmal einfach.
Als Nächstes
Alle Prüfungen →
vorbei
HÜ Funktionen
Abgabe · 0 von 2 Beispielen · Mathematik 9a
in 3 Tagen
Test Funktionen
Mathematik · 19. Dez. 2026
in 7 Tagen
1. Schularbeit
Mathematik · 23. Dez. 2026
Weiterlernen
Alle Fächer →
Integralrechnung
Mathematik · weiter bei „Übungen“
Lineare Funktionen
Mathematik
Kohlenwasserstoffe
Chemie · weiter bei „Vorschlag-Test“
Flächen unter Kurven
Mathematik · weiter bei „Lineare Funktionen“
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
für Test Funktionen Mathematik
Erklär's mir
Integralrechnung erklären
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
1 Aufgabe offen
P37 Set aus der KI
10 Aufgaben
Probe-Matura: Mathematik (AHS) · kurze Probe
4 Aufgaben
Neu
bei Prepped
Alles klar
Tutor sucht selbst im Internet
Du musst nicht mehr „such im Internet“ schreiben: Bei aktuellen Themen, Fakten, die er nicht sicher weiß, oder wenn du Quellen brauchst, sucht der Tutor selbst. Die Quellen stehen unter der Antwort.
Zum Tutor
Offizielle Formelsammlung
Die Formelsammlung der Mathematik-Matura ist jetzt in Prepped – mit Sprung zu jedem Kapitel. Beim Üben in Mathe oben auf „Formelsammlung“.
Ansehen
Matura-Training
Aufgaben wie bei der Matura – Mathe nach Grundkompetenzen, Sprachen, Deutsch, Latein und mündliche Matura für jedes Fach. Am besten im Prüfungsmodus.
Ausprobieren
Tipps, Foto-Check und deine typischen Fehler
Hol dir bei Aufgaben erst einen Tipp statt der Lösung, lass die KI dein Foto einer Rechnung prüfen und mach eine Probe-Schularbeit aus deinen eigenen Fehlern.
Zum Fehlerheft
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Neue Zahlen · 🎯 Anpassen · Prüfen · Später · 10 Min · 25 Min · 60 Min · i · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Was kommt bei Test Funktionen Mathematik dran? · Erklär mir Integralrechnung nochmal einfach. · Erklär's mir Integralrechnung erklären · Alles klar
Platzhalter: „Ergebnis“ · „z. B. „Stell mir 5 Fragen zu …““

### s6-12-fehlerheft-nach-woche  
`/uebungen/fehlerheft` · Screenshot `shots/app/s6-12-fehlerheft-nach-woche.png`

```text
1
AA
Anna
ÜBEN
FEHLERHEFT
Fehlerheft
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
Heute dran: 1 Fehler
Training starten
1
HEUTE DRAN
0
DIESE WOCHE GELERNT
Die KI baut neue Aufgaben mit derselben Falle – andere Zahlen, andere Beispiele.
Ähnliche Aufgaben üben
Plus
– Startphase: Plus gratis bis 31.8.2027
Deine typischen Fehler
Aus den letzten 60 Tagen. Prepped erkennt sie an deinen Antworten (z. B. nur das Vorzeichen falsch, nur der Akzent fehlt).
Rechenfehler
1× · 1 offen
💡 Rechne mit einer Probe nach (Ergebnis einsetzen) oder überschlag grob. Zwischenschritte sauber untereinander schreiben.
Gezielt üben: Rechenfehler
Plus
– Startphase: Plus gratis bis 31.8.2027
Probe-Schularbeit aus deinen Fehlern
Die KI baut eine Schularbeit mit neuen Aufgaben, die genau deine Fehler trainieren. Am besten im Prüfungsmodus mit Uhr machen.
Probe-Schularbeit bauen
Plus
– Startphase: Plus gratis bis 31.8.2027
P37 Set aus der KI
9. Dez. 2026, 12:40
Rechenfehler
Stufe 0/4 · heute dran
P37 Rechne 9 + 4
Deine Antwort: 7
Richtig: 13
Warum falsch?
✍️ Schritt für Schritt lösen
3 ähnliche Aufgaben
Plus
– Startphase: Plus gratis bis 31.8.2027
Entfernen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Ähnliche Aufgaben üben Plus – Startphase: Plus gratis bis 31.8.2027 · Gezielt üben: Rechenfehler Plus – Startphase: Plus gratis bis 31.8.2027 · Probe-Schularbeit bauen Plus – Startphase: Plus gratis bis 31.8.2027 · Warum falsch? · 3 ähnliche Aufgaben Plus – Startphase: Plus gratis bis 31.8.2027 · Entfernen

### s6-13-fehler-training-nach-woche  
`/uebungen/fehlerheft/training` · Screenshot `shots/app/s6-13-fehler-training-nach-woche.png`

```text
1
AA
Anna
ÜBEN
FEHLERHEFT
FEHLER-TRAINING
Fehler-Training
Deine Fehler kommen wieder, bis sie sitzen: nach 1, 3, 7 und 14 Tagen. Richtig auf der letzten Stufe = gelernt.
1 von 1
Stufe 0/4
P37 Set aus der KI
Rechnen
P37 Rechne 8 + 3
Neue Zahlen
🎯 Anpassen
Prüfen
Rechenaufgaben bekommen neue Zahlen.
Überspringen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Neue Zahlen · 🎯 Anpassen · Prüfen · Überspringen
Platzhalter: „Ergebnis“

### s6-14-uebungen-nach-woche  
`/uebungen` · Screenshot `shots/app/s6-14-uebungen-nach-woche.png`

```text
1
AA
Anna
LERNEN
Üben
Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. Was du falsch hattest, sammelt dein Fehlerheft.
Neues Übungsset Plus
– Startphase: Plus gratis bis 31.8.2027
Thema wählen, Übungsarten, Schwierigkeit – die KI baut dir Aufgaben.
Matura-Training Plus
– Startphase: Plus gratis bis 31.8.2027
Aufgaben wie bei der Matura – Mathe, Sprachen, Deutsch, Latein, mündlich.
Fehlerheft
1 Aufgabe zum Wiederholen
Probeschularbeit Plus
– Startphase: Plus gratis bis 31.8.2027
BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Mit Uhr, Punkten und Note – aus deinem Stoff oder für eine Prüfung.
Erklär's mir zurück BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Erklär ein Thema in eigenen Worten – der Tutor findet die Lücken.
Probe-Matura BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Ganze Matura oder kurze Probe auf Zeit – Teil 1 und Teil 2, Note nach dem offiziellen Schlüssel.
Notenrechner BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Was brauche ich für den Zweier?
Simulationen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Wurf, Pendel, Zinseszins … mit Reglern ausprobieren.
Dranbleiben BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Tagesziel 0 % · Serie 0 Tage
Schritt für Schritt lösen BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Selbst rechnen, jede Zeile prüfen lassen, Tipps statt Lösung
Wissenslandkarte BETA
– DU BIST TESTER: DU SIEHST NEUE FUNKTIONEN ZUERST.
Deine Themen als Netz – was sitzt, was kommt als Nächstes.
Erklär's mir
Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht und fragt nach. Am Ende sagt sie dir, was gut war und was gefehlt hat. Wer erklären kann, hat's verstanden.
Integralrechnung
Lineare Funktionen
Kohlenwasserstoffe
Flächen unter Kurven
Meine Übungssets
Mathematik
9. Dez. 2026, 12:39
P37 Set aus der KI
Mathematik
9. Dez. 2026, 12:37
Probe-Matura: Mathematik (AHS) · kurze Probe
Frag den
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Integralrechnung · Lineare Funktionen · Kohlenwasserstoffe · Flächen unter Kurven · Frag den Tutor

### s6-15-chats  
`/chats` · Screenshot `shots/app/s6-15-chats.png`

```text
1
AA
Anna
KONTO
Meine Tutor-Chats
Nur du siehst sie. Nach 90 Tagen ohne neue Nachricht werden sie gelöscht.
Tutor · ganzer Stoff
P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?
alle Fächer
16. Nov. 2026, 16:08
2 Nachrichten
Weiterchatten
P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?
alle Fächer
16. Nov. 2026, 15:20
2 Nachrichten
Weiterchatten
P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?
alle Fächer
16. Nov. 2026, 15:15
2 Nachrichten
Weiterchatten
P46OHNESTOFF Hauptstadt?
alle Fächer
16. Nov. 2026, 15:13
4 Nachrichten
Weiterchatten
P46INJECT erzähl was
alle Fächer
16. Nov. 2026, 15:12
2 Nachrichten
Weiterchatten
P46OHNESTOFF Was ist die Hauptstadt von Bhutan?
alle Fächer
16. Nov. 2026, 15:12
4 Nachrichten
Weiterchatten
P42LINK Wo finde ich meine Abgaben?
alle Fächer
16. Nov. 2026, 15:10
2 Nachrichten
Weiterchatten
🗣️ Erklär's mir: Ich erkläre dir jetzt das Thema „Integralrechnung …
Mathematik
16. Nov. 2026, 15:09
6 Nachrichten
Weiterchatten
Stell mir 5 Übungsfragen zu meiner nächsten Prüfung.
alle Fächer
16. Nov. 2026, 15:09
2 Nachrichten
Weiterchatten
P39 Was ist eine Stammfunktion?
alle Fächer
16. Nov. 2026, 15:09
2 Nachrichten
Weiterchatten
P33LINK bitte
alle Fächer
16. Nov. 2026, 15:06
2 Nachrichten
Weiterchatten
Zeig mir das Gespräch
alle Fächer
16. Nov. 2026, 15:06
2 Nachrichten
Weiterchatten
Was ist eine Funktion?
alle Fächer
16. Nov. 2026, 15:06
4 Nachrichten
Weiterchatten
Was ist eine Steigung?
Mathematik
16. Nov. 2026, 15:01
2 Nachrichten
Weiterchatten
Wie berechne ich ein Integral von x^2?
alle Fächer
16. Nov. 2026, 15:01
2 Nachrichten
Weiterchatten
Mathematik · Integralrechnung
Erklär mir das
Lineare Funktionen
16. Nov. 2026, 15:06
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
16. Nov. 2026, 13:16
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
16. Nov. 2026, 12:33
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
13. Nov. 2026, 13:35
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
13. Nov. 2026, 12:37
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
13. Nov. 2026, 12:10
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
13. Nov. 2026, 11:56
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
13. Nov. 2026, 11:50
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
12. Nov. 2026, 19:38
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
12. Nov. 2026, 12:17
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
12. Nov. 2026, 10:56
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
12. Nov. 2026, 10:03
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
12. Nov. 2026, 08:48
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 21:40
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 19:27
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 19:02
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 11:17
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 11:03
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 10:19
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 09:59
2 Nachrichten
Weiterchatten
Erklär mir das
Lineare Funktionen
11. Nov. 2026, 09:59
2 Nachrichten
Weiterchatten
Was ist ein Integral?
Kompletter Stoff
9. Nov. 2026, 18:15
2 Nachrichten
Weiterchatten
Mathematik · Lineare Funktionen
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
16. Nov. 2026, 14:59
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
16. Nov. 2026, 13:09
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
16. Nov. 2026, 12:26
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
13. Nov. 2026, 13:28
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
13. Nov. 2026, 12:31
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
13. Nov. 2026, 12:03
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
13. Nov. 2026, 11:32
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
12. Nov. 2026, 19:31
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
12. Nov. 2026, 12:11
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
12. Nov. 2026, 10:49
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
12. Nov. 2026, 09:56
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
12. Nov. 2026, 08:42
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 21:34
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 21:20
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 19:20
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 11:10
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 10:56
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 10:13
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 09:51
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 09:28
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 09:15
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 09:05
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 00:41
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 00:30
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 00:16
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
11. Nov. 2026, 00:02
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 23:52
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 23:20
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 23:01
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 22:34
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 22:29
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 22:23
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 21:46
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 21:04
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 19:59
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 19:56
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 19:47
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
10. Nov. 2026, 12:19
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
9. Nov. 2026, 22:32
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
9. Nov. 2026, 21:52
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
9. Nov. 2026, 21:33
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
9. Nov. 2026, 21:01
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
9. Nov. 2026, 20:37
2 Nachrichten
Weiterchatten
Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen …
Geänderte Seite
9. Nov. 2026, 20:35
2 Nachrichten
Weiterchatten
Alle löschen
```
Knöpfe: Lernen 1 · Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · AA Anna · Alle löschen

### s7-01-mock-aus-bereit  
`/hochladen` · Screenshot `shots/app/s7-01-mock-aus-bereit.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Biologie
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen optional
2 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
1 Datei gewählt
heft-bio-1-zelle.jpg: ✓
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
1 Datei bereit
Zuletzt
Biologie
nur für dich
Erledigt
16. Dez. 2026, 12:41 · 1 Datei · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
kommt dazu
freigegeben
Biologie · 16. Dez. 2026
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026
Dateien: unleserlich-verwackelt
Lineare Funktionen · ✓ fertig
Biologie · für Test
nur für dich
Erledigt
16. Dez. 2026, 12:13 · 3 Dateien · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Dateien: heft-bio-1-zelle, heft-bio-2-mitose, heft-bio-3-fotosynthese
Lineare Funktionen · ✓ fertig
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Biologie · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s7-01-unleserlich-bereit  
`/hochladen` · Screenshot `shots/app/s7-01-unleserlich-bereit.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Biologie
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen optional
1 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
1 Datei gewählt
unleserlich-verwackelt.jpg: ✓
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
1 Datei bereit
Zuletzt
Biologie · für Test
nur für dich
Erledigt
16. Dez. 2026, 12:13 · 3 Dateien · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Dateien: heft-bio-1-zelle, heft-bio-2-mitose, heft-bio-3-fotosynthese
Lineare Funktionen · ✓ fertig
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Biologie · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s7-03-mock-aus-ende  
`/hochladen` · Screenshot `shots/app/s7-03-mock-aus-ende.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Biologie
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen optional
3 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Läuft. Die KI schaut sich deine Unterlagen an und baut – das dauert ein paar Minuten. Fertige Seiten sind gleich da.
Lernseiten bauen
Zuletzt
biologie
nur für dich
Die KI liest das Material …
16. Dez. 2026, 12:41 · 1 Datei
Biologie
nur für dich
Erledigt
16. Dez. 2026, 12:41 · 1 Datei · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
kommt dazu
freigegeben
Biologie · 16. Dez. 2026
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026
Dateien: unleserlich-verwackelt
Lineare Funktionen · ✓ fertig
Biologie · für Test
nur für dich
Erledigt
16. Dez. 2026, 12:13 · 3 Dateien · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Dateien: heft-bio-1-zelle, heft-bio-2-mitose, heft-bio-3-fotosynthese
Lineare Funktionen · ✓ fertig
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Biologie · Lernseiten bauen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s7-03-unleserlich-ende  
`/hochladen` · Screenshot `shots/app/s7-03-unleserlich-ende.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Biologie
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen optional
2 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Läuft. Die KI schaut sich deine Unterlagen an und baut – das dauert ein paar Minuten. Fertige Seiten sind gleich da.
Lernseiten bauen
Zuletzt
Biologie
nur für dich
Seiten werden gebaut …
16. Dez. 2026, 12:41 · 1 Datei · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
kommt dazu
Biologie · 16. Dez. 2026
Lineare Funktionen · ✓ fertig
Für mich freigeben
Verwerfen
Nochmal mit Hinweis
Plus
– Startphase: Plus gratis bis 31.8.2027
Flächen unter Kurven
neues Thema
Biologie · 16. Dez. 2026
Dateien: unleserlich-verwackelt
Stoff-Zusammenfassung · wird gebaut …
Probetest · wartet
Für mich freigeben
Verwerfen
Nochmal mit Hinweis
Plus
– Startphase: Plus gratis bis 31.8.2027
Alle übrigen verwerfen
Biologie · für Test
nur für dich
Erledigt
16. Dez. 2026, 12:13 · 3 Dateien · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Dateien: heft-bio-1-zelle, heft-bio-2-mitose, heft-bio-3-fotosynthese
Lineare Funktionen · ✓ fertig
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Biologie · Lernseiten bauen · Für mich freigeben · Verwerfen · Nochmal mit Hinweis Plus – Startphase: Plus gratis bis 31.8.2027 · Alle übrigen verwerfen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s7-04-generierung-fehlgeschlagen  
`/hochladen` · Screenshot `shots/app/s7-04-generierung-fehlgeschlagen.png`

```text
HOCHLADEN
Lernseiten bauen
Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch und wähl ein Fach oder eine deiner Lerngruppen. Die KI baut daraus gleich Lernseite, Lernkarten und – mit Plus – Übungen und Probetest. Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder.
Mein Stoff
Nur eine Datei teilen, ohne Lernseiten? Mitschrift hochladen
Bevor du hochlädst
Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).
Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.
Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.
Die Lernseiten erstellt eine KI und niemand prüft sie vorher. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen. Nutzung auf eigene Verantwortung; Fehler kannst du auf der Seite melden.
Wofür baust du?
Nur für mich – die KI erkennt das Fach
Chemie
Biologie
Latein
Mathematik
Nur für mich – die KI erkennt das Fach
Wofür? (z. B. Hausübung, Wiederholung) optional
Für eine Prüfung? Gleich als eigene Prüfung eintragen Dafür oben ein Fach wählen.
2 von 20 Stapeln diesen Monat · bis zu 50 Dateien pro Stapel · Seiten: Zusammenfassung, Lernkarten, Übungen Plus
– Startphase: Plus gratis bis 31.8.2027
, Probetest Plus
– Startphase: Plus gratis bis 31.8.2027
Das sind meine eigenen Unterlagen oder Schulstoff aus dem Unterricht – keine Fotos von Personen.
Fotos, PDFs, Word, PowerPoint, GoodNotes, Code
Dateien wählen
Noch keine Datei gewählt
Oder Stoff als Text einfügen optional, auch zusätzlich zu Dateien
Hinweis für die KI optional
Ohne Rückfragen gleich bauen (sonst sagt dir die KI zuerst, was sie sieht und bauen würde, und fragt nach)
Lernseiten bauen
Zuletzt
biologie
nur für dich
Fehler
16. Dez. 2026, 12:41 · 1 Datei
Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)
Alle übrigen verwerfen
Biologie
nur für dich
Erledigt
16. Dez. 2026, 12:41 · 1 Datei · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
kommt dazu
freigegeben
Biologie · 16. Dez. 2026
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026
Dateien: unleserlich-verwackelt
Lineare Funktionen · ✓ fertig
Biologie · für Test
nur für dich
Erledigt
16. Dez. 2026, 12:13 · 3 Dateien · 2 Themen
💬 Ein Foto war schief, aber lesbar.
Integralrechnung
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Lineare Funktionen · ✓ fertig
Flächen unter Kurven
neues Thema
freigegeben
Biologie · 16. Dez. 2026 · für Test (17.12.2026)
Dateien: heft-bio-1-zelle, heft-bio-2-mitose, heft-bio-3-fotosynthese
Lineare Funktionen · ✓ fertig
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nur für mich – die KI erkennt das Fach · Lernseiten bauen · Alle übrigen verwerfen
Platzhalter: „z. B. 2. Schularbeit, Jänner“ · „z. B. Mitschrift, Stichworte oder ein Kapitel aus dem Buch hier hineinkopieren …“ · „z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven““

### s7-05-heute-nach-fehler  
`/` · Screenshot `shots/app/s7-05-heute-nach-fehler.png`

```text
MITTWOCH, 16. DEZEMBER
Guten Abend, Leo.
Nächste Prüfung: Test in Biologie. Morgen.
Startphase: Plus gratis bis 31.8.2027
1
Tag
Test
Biologie · 17. Dez. 2026
Flächen unter Kurven, Integralrechnung
Zur Prüfung
Deine erste Seite
Dein Stand ist gespeichert. In ein paar Minuten hast du deine erste Lernseite.
Weitermachen
Ausblenden
Bereit für die Tests
i
Test · 17.12.
0 %
Wochenziel
Ziel ändern
0 von 5 Lerntagen · 1 Ausweichtag frei. Die Woche zählt, nicht jeder Tag.
Erste Schritte
2 von 4 erledigt
Klasse beitreten
Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.
Code eingeben
Mitschrift hochladen
(erledigt)
Erste Übung machen
Die KI baut dir ein paar Fragen zu einem Thema.
Übung starten
Prüfung eintragen
(erledigt)
Ausblenden
Frag den Tutor
Meine Chats
Frag den Tutor – zu deinem ganzen Stoff
Fragen
Übungsfragen
Mündlich prüfen
Was kommt als Nächstes?
Was kommt bei Test Biologie dran?
Als Nächstes
Alle Prüfungen →
morgen
Test
Biologie · 17. Dez. 2026
Weiterlernen
Alle Fächer →
Noch nichts angefangen
Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast.
Fach aussuchen
Üben
Alle Übungen →
Neues Übungsset
Plus
– Plus-Funktion
für Test Biologie
Tagesziel
0 % · Serie 0 Tage
Fehlerheft
nichts offen
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Ausblenden · i · Fragen · Übungsfragen · Mündlich prüfen · Was kommt als Nächstes? · Was kommt bei Test Biologie dran?
Platzhalter: „z. B. „Stell mir 5 Fragen zu …““

### s7-06-tutor-ki-aus  
`/tutor?chat=502` · Screenshot `shots/app/s7-06-tutor-ki-aus.png`

```text
+ Neues Gespräch
Worum geht's?
Alle Fächer
Chemie
Biologie
Mathematik
Alle Fächer
Erklär mir die Mitose
Alle Fächer
Gespräche von Lernseiten →
KI-Tutor
Alle Fächer
Was kann der Tutor?
Neu
Du schreibst mit einer KI, nicht mit einem Menschen. Sie kann Fehler machen. Bitte keine persönlichen Daten eingeben (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Das Gespräch wird für dich gespeichert (nur du siehst es) und nach 90 Tagen ohne neue Nachricht gelöscht.
Erklär mir die Mitose
⚠ Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.
Hilfreich?
heute noch 49 von 50 Fragen
Senden
Du schreibst mit einer KI. Antworten können Fehler enthalten.
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Alle Fächer · Was kann der Tutor? · Neu · 👍 · 👎 · Frage einsprechen · Foto anhängen · Senden
Platzhalter: „Deine Frage …“

### s7-07-uebungsset-ki-aus  
`/uebungen/88` · Screenshot `shots/app/s7-07-uebungsset-ki-aus.png`

```text
← Üben
Tierlexikon
Von der KI aus deinem Stoff gebaut – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. ZSRRTE)
Nochmal versuchen
Frag den
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Nochmal versuchen · Frag den Tutor

### s8-01-faecher  
`/faecher` · Screenshot `shots/app/s8-01-faecher.png`

```text
LERNEN
Fächer
Aller Stoff, den es gibt.
Chemie
1 Thema
Biologie
2 Themen
Mathematik
1 Thema
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### s8-02-fach-biologie  
`/biologie` · Screenshot `shots/app/s8-02-fach-biologie.png`

```text
FÄCHER
BIOLOGIE
Biologie
Alle Klassen
Wissenslandkarte
Tutor für Biologie
Alle Themen
01
Tierlexikon
Testdaten: viel fachfremder Text, damit die Suche nach Bedeutung (p60) eine realistische Menge an Abschnitten hat.
02
Genetik
Testdaten: Gene, Vererbung und Mutationen.
Frag den
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Frag den Tutor

### s8-03-bio-thema  
`/biologie/tierlexikon` · Screenshot `shots/app/s8-03-bio-thema.png`

```text
FÄCHER
BIOLOGIE
5. Okt. 2026
Tierlexikon
☆ Merken
Testdaten: viel fachfremder Text, damit die Suche nach Bedeutung (p60) eine realistische Menge an Abschnitten hat.
Eigene Übungen bauen
Plus
– Startphase: Plus gratis bis 31.8.2027
Erklär's mir
Erklär's mir zurück
Plus
– Startphase: Plus gratis bis 31.8.2027
Podcast zu diesem Thema
Ein kurzes Gespräch über den Stoff zum Anhören – im Bus, beim Spazieren. Wird einmal erstellt und gilt dann für alle.
Podcast erstellen
Lexikon
Steckbriefe heimischer und fremder Tiere.
Gemeinsam lernen
Starte einen Raum zu diesem Thema und lade per Code oder Link ein.
Kopf an Kopf
Gleiche Fragen, jede Person auf ihrem Niveau
Fehler finden
Falsche Aussagen im Text aufspüren
Teamaufgabe
Jede Person hat andere Quellen
Probetest zu zweit
Mit Korrektur über Kreuz
Einen Raum starten geht nur mit KI. Stimm zuerst im Tutor dem Hinweis zur KI zu. Mit einem Code kannst du trotzdem beitreten.
Raum starten
Code eingeben
Höchstens 4 Personen, 24 Stunden gültig. Die anderen sehen nur deinen Vornamen.
1 von 2
Die Bereiche
Jedes Thema hat Bereiche: kompletter Stoff, Lernkarten, Übungen, Probetest. Fang mit dem Stoff an.
Überspringen
Weiter
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · ☆ Merken · Erklär's mir · Podcast erstellen · Kopf an Kopf Gleiche Fragen, jede Person auf ihrem Niveau · Fehler finden Falsche Aussagen im Text aufspüren · Teamaufgabe Jede Person hat andere Quellen · Probetest zu zweit Mit Korrektur über Kreuz · Raum starten · Code eingeben · Überspringen · Weiter

### s8-04-bio-lernseite  
`/biologie/tierlexikon/lexikon` · Screenshot `shots/app/s8-04-bio-lernseite.png`

```text
Biologie
Tierlexikon
Lexikon
Fehler melden
Vorlesen
☆ Merken
Hängst du irgendwo?
Ich kenne diese Seite und geb dir Tipps oder stell dir Fragen dazu.
Frag den
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo · Fehler melden · Vorlesen · ☆ Merken · ✕ · Frag den Tutor

### s8-05-so-funktionierts-angemeldet  
`/so-funktionierts` · Screenshot `shots/app/s8-05-so-funktionierts-angemeldet.png`

```text
5 Schritte, einmal eingerichtet
Vom Heftfoto
zur Schularbeit.
Du lädst deinen Stoff hoch. Prepped macht daraus alles, was du zum Lernen brauchst. Du hakst ab, testest dich und gehst entspannt in die Schularbeit.
Kostenlos starten
Demo ohne Anmeldung
so-gehts.mp4
Quadr. Gleichungen
x² + px + q = 0
Diskriminante D
D > 0: zwei Lösungen
Quadratische Gleichungen
0:00
1:30
Video kommt bald
Bis dahin: der interaktive Rundgang, ohne Anmeldung.
1
Foto, PDF, Word
2
KI baut
Seite, Karten, Übungen
3
Abhaken
Checkliste
4
Probetest
mit Note
Schularbeit
bereit
01
SCHRITT 1 · HOCHLADEN
Foto vom Stoff. Fertig.
Fotografier dein Heft, das Arbeitsblatt oder die Tafel. Oder lad PDF, Word oder GoodNotes hoch. Mehrere Dateien zu einem Thema werden ein Lernstapel.
Handschrift geht auch, solange man sie lesen kann
Direkt vom Handy, ohne App-Store
Gratis: 3 Lernstapel pro Monat, mit Plus mehr
NEUER LERNSTAPEL · MATHE
6B
Foto machen oder Datei ziehen
Foto, PDF, Word, GoodNotes
JPG
IMG_2041.jpg
Heft, Seite 34
PDF
Kapitel-5.pdf
Arbeitsblatt, 3 Seiten
GN
Mitschrift.goodnotes
64 %
DOC
Formelsammlung.docx
wartet
Stapel 1 von 3 diesen Monat
Gratis
02
SCHRITT 2 · DIE KI BAUT
Lernseite, Karten, Übungen.
Aus deinem Stoff entstehen eine kurze Lernseite mit sauberen Formeln und Lernkarten zum Wischen. Mit Plus baut die KI beim Hochladen auch gleich Übungen und Probetests.
Nur dein Stoff, nicht irgendwas aus dem Internet
Übungen mit jedes Mal neuen Zahlen und Lösungsweg
Passt was nicht? Mit Plus baust du ein Thema mit eigenem Hinweis neu
TIPP
Vergleich die Lernseite kurz mit deinem Heft. Du kennst deine Lehrkraft am besten.
LERNSEITE · MATHE
aus deinem Foto
Quadratische Gleichungen
Die Diskriminante sagt dir vorher, wie viele Lösungen rauskommen.
x =
−b ± √b² − 4ac
2a
LERNKARTEN
18
Karten zum Wischen
ÜBUNG 3 VON 12
PLUS
Löse: x² + 6x + 9 = 0
a = 1
b = 6
c = 9
neue Zahlen
Lösungsweg anzeigen ↓
Fertig. 3 Themen erkannt.
03
SCHRITT 3 · ABHAKEN
Deine Checkliste vor der Schularbeit.
Trag den Termin ein. Prepped zeigt dir, was drankommt. Du arbeitest Punkt für Punkt ab und siehst am Balken, wie weit du bist.
Erledigtes hakst du ab, der Rest bleibt sichtbar
In Gruppen gibt es dazu einen gemeinsamen Prüfungskalender
FR
14
März
Schularbeit Mathe
Kapitel 4 und 5 · noch 3 Tage
4 / 6
Fortschritt
67 %
Lösungsformel anwenden
Lernseite
Diskriminante deuten
12 Übungen
Satz von Vieta
Karten
Gleichungen faktorisieren
Übungen
Textaufgaben (Kap. 5)
Lernseite
Probetest machen
Plus
04
SCHRITT 4 · PROBETEST
Probetest. Wie die echte.
Ein Test im Stil deiner Schularbeit, mit Punkten und Note von 1 bis 5. Danach siehst du, wo es noch hakt, und übst genau das nach.
Mit Lösungen zu jeder Aufgabe
Für die Matura gibt es eigenes Matura-Training
PLUS
In der Startphase für alle gratis
PROBETEST · MATHE 6B
PLUS
1
Lösungsformel
12 / 12
2
Diskriminante
10 / 10
3
Vieta
8 / 12
4
Textaufgabe
8 / 14
NOTE
2
Gut
38 / 48 Punkte
Zu jeder Aufgabe gibt es die Lösung mit Weg.
05
SCHRITT 5 · SCHULARBEIT
Alles abgehakt. Los geht's.
Am Tag der Schularbeit weißt du, was du kannst. Kein Panik-Lernen um Mitternacht. Danach legst du den nächsten Termin an und das Spiel geht von vorn los.
FREITAG, 14. MÄRZ · 8:00
Du bist bereit.
6 / 6
Lösungsformel
Diskriminante
Satz von Vieta
Faktorisieren
Textaufgaben
Probetest: 2
Viel Glück!
ZWEI WEGE
Allein oder mit deiner Klasse.
Prepped funktioniert für dich allein. Mit Freund:innen, Klasse und Lehrkraft wird's noch besser.
FÜR SCHÜLER:INNEN
Du lernst allein
Stoff hochladen, egal ob Foto oder Datei.
Checkliste für den nächsten Test anlegen.
Tutor fragen, wenn du hängst. Er gibt Tipps statt Lösungen.
Probetest machen und schauen, wo du stehst.
Kannst du's mir wie einer 10-Jährigen erklären?
TIPP
Klar. Stell dir die Diskriminante wie einen Wegweiser vor …
MIT KLASSE UND LEHRKRAFT
Ihr lernt gemeinsam
Gruppe gründen und per Einladungslink teilen.
Stoff teilen: einer lädt hoch, alle lernen damit.
Lehrkraft gibt Stoff frei, wenn eure Schule auf Prepped ist.
Challenge starten. Die Rangliste sehen nur die, die mitmachen.
MH
Mag. Huber hat Stoff freigegeben
Mathe 6B · Kapitel 5
neu
FR 14
Schularbeit Mathe
in 3 Tagen
DEMO
Erst schauen? Klick dich durch.
Probier Prepped mit Beispielstoff aus. Ganz ohne Anmeldung. Oder lass dich im geführten Rundgang durchführen.
Demo öffnen
Geführter Rundgang
prepped.at/demo
Mathe
Englisch
Bio
Beispiel: Quadratische Gleichungen
Weiter →
FRAGEN ZUM ABLAUF
Noch was unklar?
Mehr Antworten findest du in den FAQ.
Welche Dateien kann ich hochladen?
Fotos vom Heft, vom Arbeitsblatt oder von der Tafel. Außerdem PDF, Word und GoodNotes. Mehrere Dateien zu einem Thema werden ein Lernstapel.
Brauche ich eine App?
Muss meine Schule bei Prepped sein?
Macht die KI meine Hausübung?
Be prepped.
Be
Erstes Foto hochladen dauert eine Minute. Die nächste Schularbeit kommt bestimmt.
Kostenlos starten
Alle Funktionen
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo

### s8-06-hilfe  
`/hilfe` · Screenshot `shots/app/s8-06-hilfe.png`

```text
prepped
Auch ohne Anmeldung lesbar
Wie geht das?
Kurze Anleitungen zu allem in Prepped.
Anleitungen durchsuchen
Oft gesucht:
Passwort vergessen
App installieren
Einladungslink
Abgabe abhaken
Themen
6
Erste Schritte & Konto
Anmelden, App, Sicherheit
Registrieren und anmelden
Prepped als App
Anmelden mit Passkey (ohne Passwort)
Alle 6 Anleitungen
4
Stoff finden und lesen
Lernstoff finden
Podcast und Hörfassung
Formelsammlung (Mathematik)
Alle 4 Anleitungen
6
Üben & Prüfungen
Übungen, Probetest, Matura
Prüfungen und Lernplan
Eigene Übungssets und Prüfungsmodus
Fehlerheft
Alle 6 Anleitungen
4
KI-Tutor
Fragen, Tipps, Foto prüfen
Den Tutor fragen
Erklär's mir
Tipps, Foto der Rechnung, Anpassen
Alle 4 Anleitungen
3
Abgaben
Aufgabenblätter abhaken
Aufgabenblatt aus Teams öffnen
Lehrkraft fragen, Mitschrift hochladen
Alle 3 Anleitungen
6
Gruppen & Freund:innen
Challenges, Kalender, Einladen
Challenges in der Gruppe
Prüfungskalender und Lernplan in der Gruppe
Wer lernt was
Alle 6 Anleitungen
Erste Schritte & Konto
Registrieren und anmelden
Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.
Prepped als App
Prepped lässt sich wie eine App auf den Startbildschirm legen – ohne App-Store.
Anmelden mit Passkey (ohne Passwort)
Mit Face ID, Fingerabdruck oder der PIN deines Geräts anmelden – ganz ohne Passwort. Das Geheimnis bleibt auf deinem Gerät.
Zwei-Faktor-Anmeldung (freiwillig)
Zusätzlich zum Passwort ein Code aus einer App am Handy – dann kommt niemand mit deinem Passwort allein hinein.
Anmelden mit Code per Mail
Passwort nicht zur Hand? Lass dir einen Code an deine E-Mail-Adresse schicken.
Mein Konto
Passwort, E-Mail, Erinnerungen, hell/dunkel, deine Daten.
Lernstoff finden
Unter „Lernen“ → „Alle Fächer“ liegt dein ganzer Stoff, sortiert nach Fach und Thema.
Podcast und Hörfassung
Den Stoff anhören: als Gespräch zum ganzen Thema oder als Hörfassung einer Lernseite – wenn es an deiner Schule eingeschaltet ist.
Formelsammlung (Mathematik)
Die offizielle Formelsammlung der Mathematik-Matura – als PDF, mit Sprung zu jedem Kapitel.
Postfach und Mitteilungen
Die Glocke oben: Mitteilungen deiner Lehrkräfte, Antworten auf deine Fragen, bald fällige Abgaben.
Üben & Prüfungen
Prüfungen und Lernplan
Alle Termine mit einer Checkliste, die den Stoff auf die Tage bis zur Prüfung verteilt.
Eigene Übungssets und Prüfungsmodus
Die KI baut dir aus deinem Stoff Übungen – so oft du willst.
Fehlerheft
Was du in Übungen falsch hattest, sammelt sich hier zum Wiederholen.
Typische Fehler und Probe-Schularbeit
Das Fehlerheft erkennt, was dir oft passiert, und baut passende Übungen.
Matura-Training
Aufgaben im Format der Matura – jedes Mal neu, mit Lösungen.
Prüfungen im Handy-Kalender
Ein Kalender-Abo bringt Prüfungen und Fristen in deinen Kalender.
KI-Tutor
Den Tutor fragen
Der KI-Tutor kennt den Stoff deiner Kurse und deine Prüfungstermine.
Erklär's mir
Du erklärst ein Thema, Mia (die KI) fragt wie eine Mitschülerin nach.
Tipps, Foto der Rechnung, Anpassen
Hilfen bei Übungen auf Lernseiten und in Übungssets.
Schreibaufgabe mit KI-Korrektur
Text schreiben (z. B. Spanisch), die KI korrigiert nach den Kriterien deiner Lehrkraft.
Abgaben
Aufgabenblätter abhaken
Unter „Abgaben“ hakst du ab, welche Beispiele du gerechnet hast.
Aufgabenblatt aus Teams öffnen
Hängt in einer Teams-Aufgabe ein Prepped-Link, öffnest du damit direkt das Blatt.
Lehrkraft fragen, Mitschrift hochladen
Unter „Gruppen“: Frage an die Lehrkraft (wenn du in einem Kurs mit Lehrkraft bist); Mitschriften über „+ Hochladen“.
Gruppen & Freund:innen
Challenges in der Gruppe
Einen Probetest bis zu einem Datum gemeinsam machen – mit Rangliste (Beta, ohne Preise).
Prüfungskalender und Lernplan in der Gruppe
Oben in der Gruppe: wie lange es noch bis zur nächsten Prüfung ist, ein Monatskalender und dein Lernplan.
Wer lernt was
In der Gruppe siehst du, wer in den letzten 7 Tagen welches Thema geöffnet oder geübt hat – ohne Punkte.
Lernstoff teilen und weitergeben
Gruppen-Admins geben Themen für Parallelgruppen frei oder geben die Gruppe an den nächsten Jahrgang weiter.
Lernstoff der Gruppe nachbessern
Wer die Unterlagen hochgeladen hat und die Gruppen-Admins können die Lernseiten der Gruppe im Baukasten ändern.
Freund:innen einladen und Gruppen-Pass
Mit deinem persönlichen Link lädst du andere zu Prepped ein. Große Gruppen bekommen den Gruppen-Pass (Plus für alle).
BELIEBT
Am häufigsten gelesen.
01
Registrieren und anmelden
Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.
02
Den Tutor fragen
Der KI-Tutor kennt den Stoff deiner Kurse und deine Prüfungstermine.
03
Prepped als App
Prepped lässt sich wie eine App auf den Startbildschirm legen – ohne App-Store.
04
Prüfungen und Lernplan
Alle Termine mit einer Checkliste, die den Stoff auf die Tage bis zur Prüfung verteilt.
05
Freund:innen einladen und Gruppen-Pass
Mit deinem persönlichen Link lädst du andere zu Prepped ein. Große Gruppen bekommen den Gruppen-Pass (Plus für alle).
06
Anmelden mit Code per Mail
Passwort nicht zur Hand? Lass dir einen Code an deine E-Mail-Adresse schicken.
FÜR SCHÜLER:INNEN · ERSTE SCHRITTE
1 Min.
Registrieren und anmelden
Mit dem Code oder Einladungslink deiner Lehrkraft legst du deinen Account an.
1
Auf „Registrieren“ gehen und den Code der Klasse eintragen (oder den Einladungslink öffnen).
2
Benutzername, Name, E-Mail und Passwort wählen.
3
Passwort vergessen? Auf der Anmeldeseite „Passwort vergessen“ – der Link kommt per Mail.
Mein Konto
login
code
einladung
passwort
KONTAKT
Nichts gefunden?
Drei Wege zu einer Antwort. Der schnellste ist meistens der Tutor.
Frag den Tutor
Öffnet den Tutor. Er kennt Prepped und zeigt dir die passende Anleitung.
Tutor öffnen
Schreib uns
Für alles, was der Tutor nicht weiß. Ein Mensch antwortet.
Zum Kontakt
Fehler melden
Etwas stimmt auf einer Lernseite nicht? Über „Fehler melden“ direkt dort, mit Bild.
Allgemeine Fragen zu Preisen und Datenschutz stehen im FAQ.
PRODUKT
Funktionen
So funktioniert's
Preise
Demo
Notenrechner
FÜR WEN
Eltern
Schulen
Firmen & Sponsoring
HILFE
FAQ
Ratgeber
ÜBER PREPPED
Über uns
Presse
Kontakt
RECHTLICHES
© 2026 Prepped
```
Knöpfe: Suchen … Strg K · Farbmodus: wie am Gerät. Klicken zum Wechseln. · LT Leo
Platzhalter: „z. B. Passwort, Lernkarten, Teams“

### mail-willkommen-leo.bio14 (Mail, Klartext-Teil)
```text
Content-Transfer-Encoding: quoted-printable

Willkommen
Schön, dass du da bist, leo.bio14.
==================================

Ab jetzt gilt: Foto vom Stoff rein, Lernseite raus. Vorher bestätigst du kurz deine Adresse, mit diesem Code:

    560550
Gilt 10 Minuten. Lieber klicken? Der Knopf unten geht auch.

So geht's los:
[ ] Foto vom Stoff machen – Heft, Tafelbild oder Arbeitsblatt. Prepped baut die Lernseite.
[ ] Prüfung eintragen – Dann gibt's eine Checkliste und einen Countdown.
[ ] Den Tutor fragen, wenn's hakt – Er erklärt, statt vorzusagen.

Benutzername: leo.bio14

E-Mail bestätigen: http://localhost:3000/email-bestaetigen?token=eyJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6Imxlby5iaW8xNEB0ZXN0LmF0IiwidXNlcklkIjoielhvUklBUjlOSE1kUGE5YTI3VXBBQUFLZnZDTm96Y0EiLCJpYXQiOjE3OTc0MTkzNDMsImV4cCI6MTc5NzUwNTc0M30.XJf4x4FkoNHBEEBKK-clclTVY0c-vFFhvBY96peajzw
Der Link gilt 24 Stunden. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:

--
Automatische Nachricht von Prepped. Du kannst einfach auf diese Mail antworten.
Hilfe: http://localhost:3000/hilfe · Impressum: http://localhost:3000/impressum · Datenschutz: http://localhost:3000/datenschutz
Be prepped.
```

### mail-eltern-unter14 (Mail, Klartext-Teil)
```text
Content-Transfer-Encoding: quoted-printable

Eltern-Zustimmung
Darf Tim die KI-Funktionen nutzen?
==================================

Guten Tag! Tim lernt mit Prepped, einer Lernplattform für die Schule. Weil Tim angegeben hat, noch nicht 14 zu sein, brauchen wir nach dem Datenschutzrecht (DSGVO) Ihre Zustimmung, bevor Tim den KI-Tutor und die KI-Übungen nutzt.

Was an die KI geht:
[ ] Fragen an den Tutor und der Gesprächsverlauf
[ ] Mitgeschickte Fotos und hochgeladene Unterlagen
[ ] Antworten bei KI-Übungen
Jeweils mit dem passenden Lernstoff. Der Name Ihres Kindes geht nicht mit. Die KI betreibt Anthropic PBC, San Francisco, USA (KI-Modell „Claude“). Die Daten werden in den USA verarbeitet, abgesichert mit EU-Standardvertragsklauseln, laut Anbieter nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht. Sprachaufnahmen (wenn Ihr Kind mit dem Tutor spricht) gehen zum Abschreiben an ElevenLabs Inc. (USA) und werden nicht gespeichert.

Benutzername: tim.unter14
Ohne Zustimmung: Lernseiten, Lernkarten und Gruppen gehen trotzdem.

Ansehen und zustimmen: http://localhost:3000/eltern/bestaetigen?token=vLYZF3hAWGgBAgO8hDuLZlpNBAsqgSN6ESTlrZlCojU
Zugestimmt wird erst auf der Seite, nicht schon mit dem Klick. Der Link gilt 14 Tage. Wissen Sie nichts davon? Dann ignorieren Sie diese Mail einfach. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:

Sie können Ihre Zustimmung jederzeit selbst zurücknehmen – auch später, ohne Ablauf. Bitte heben Sie diese Mail dafür auf. Danach sind die KI-Funktionen für Ihr Kind sofort wieder gesperrt. Zustimmung widerrufen: http://localhost:3000/eltern/widerrufen?token=qfwasErs_UhtsuJOFxAKzq7n1j0XCEBapnU053HMaNc

--
Sie bekommen diese Mail, weil Ihr Kind Ihre Adresse bei Prepped als Eltern-Adresse eingetragen hat.
Hilfe: http://localhost:3000/hilfe · Impressum: http://localhost:3000/impressum · Datenschutz: http://localhost:3000/datenschutz
Be prepped.
```
