# 06 · Die ersten 60 Sekunden

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

Dieses Kapitel beantwortet eine Frage: Was erlebt ein neuer Schüler in seiner ersten Minute mit Prepped, und wie lange dauert es, bis er die erste Frage aus seinem eigenen Stoff beantwortet hat?

Grundlage sind der Rundgang ([rundgang.md](anhang/rundgang.md), Szenarien 1–8), der Onboarding-Bericht ([ONB](anhang/03-onboarding.md)), die UX-Analyse ([UX](anhang/02-ux-research.md)), die Schüler-Simulation ([SCH](anhang/08-schueler-simulation.md)) und die moderierte [Expertendiskussion](anhang/expertendiskussion.md). Maßgeblich für Prioritäten ist die Diskussion.

**Lesehilfe**

| Kennzeichen | Bedeutung |
|---|---|
| [gem.] | im Rundgang oder per Messdatei gemessen (Ladezeiten, Klicks, Mock-Zeiten) |
| [gesch.] | geschätzt (Lesezeit, Tippzeit, echte KI-Bauzeit) |
| [Beobachtung] | auf Screenshot oder im Code gesehen |
| [Annahme] | Vermutung über Verhalten oder Wirkung; kein Nutzertest vorhanden |
| [Empfehlung] | Vorschlag |
| **Simulation** | stammt aus der Schüler-Simulation (Persona „Jonas, 16, HTL“). Das ist keine echte Nutzerreaktion. |

**Wichtige Grenzen:** Es gab keinen Nutzertest. Die KI lief im Rundgang als Mock, deshalb sind alle Bauzeiten der echten KI geschätzt. Das „N“-Symbol unten links in App-Screenshots ist das Next.js-Entwicklerwerkzeug und gehört nicht zum Produkt. Die Startphase endet live am 30.1.2027 (Admin-Einstellung). Das Datum 31.8.2027 in lokalen Screenshots ist ein Testartefakt, kein Widerspruch im Produkt.

---

## 6.1 Kurzfassung

- [Beobachtung] **Die Landingpage erklärt den Kern in 3–10 Sekunden.** H1 „Schularbeit am Freitag? Passt.“ und die Unterzeile „Mach ein Foto vom Stoff …“ werden verstanden. Das Verständnis ist nicht das Problem.
- [Beobachtung] **Erleben kann man den Kern in der ersten Minute nicht.** Ohne Konto geht es gar nicht: Die Demo hat Hochladen aus, „+“ führt dort auf eine 404 (`s3-13-demo-hochladen-handy.png`). „Probier's gleich“ fragt fremden Mathe-Stoff ab.
- [Beobachtung] **Auf dem Handy verdeckt das Cookie-Banner genau die Zeilen, die verkaufen** („Passt.“, Unterzeile, CTA; `start-handy-fold.png`).
- [Beobachtung] **Nach der Registrierung scheitert der Hauptweg in Sekunde 30–45.** Der Assistent lehnt jedes Foto mit „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ ab, ohne Link (`s1-12-erste-seite-upload-fehler-ki-zustimmung.png`). Ursache im Code: `app/api/material/hochladen/route.ts` verlangt die KI-Einwilligung vor dem Upload, `app/erste-seite/Assistent.tsx` fragt sie erst in Schritt 3 ab.
- [gem.] **Ist-Weg bis zur ersten beantworteten Frage: 29 Klicks**, davon 10 nur wegen des Einwilligungs-Umwegs. **Time to First Success real 7–13 Minuten [gesch.]**, weil der Seitenbau mit dem größten Modell und plattformweit nur einem Bau gleichzeitig läuft.
- [Empfehlung, laut Diskussion] **Ziel: 7 Klicks und 60–110 Sekunden [gesch.]** mit Variante D (Blitz-Check), gebaut auf einer kurzen Registrierung (Variante A) und dem Termin-Teil aus Variante C. Vorher kommen die P0-Punkte. Mit P0 und kurzer Registrierung schätzt ONB 8–10 Klicks und 5–9 Minuten.

---

## 6.2 Ablauf A – Landingpage (Erstbesuch ohne Konto)

### 6.2.1 Gemessene Grundlagen

| Messgröße | Desktop | Handy (iPhone 13) | Quelle |
|---|---|---|---|
| Ladezeit live (tLoad) | 2 995 ms [gem.] | 1 829 ms [gem.] | `research/web-messung.json` laut [ONB §2.1](anhang/03-onboarding.md) |
| Ladezeit lokal | 1 078–1 397 ms [gem.] | 868 ms [gem.] | rundgang.md §2.1, §4 |
| Seitenhöhe | 10 490 px (≈ 11,7 Bildschirme) [gem.] | 11 002 px (≈ 16,6 Bildschirme) [gem.] | ONB §2.1 |
| Cookie-Banner beim ersten Besuch | unten links, ≈ 30 % des ersten Bildschirms | deckt ≈ 60 % des ersten Bildschirms und die Haupt-CTA | `start-desk-fold.png`, `start-handy-fold.png` |
| Wörter im Cookie-Banner | 74 (ONB) bzw. 76 (UX) | gleich | ONB §2.2, UX W04 |
| Klickbare/konkurrierende Elemente im ersten Bildschirm | **22** | **9** (nach Wegklicken des Banners) | ONB §2.2, §2.3 |
| „Probier's gleich“-Aufgabe | im ersten Bildschirm | erst bei ≈ 1 350 px, zwei Bildschirme tiefer | `start-handy-full.png` |

**Die 22 Elemente am Desktop** [Beobachtung, ONB]: 6 Menülinks, Farbmodus, „Anmelden“, „Kostenlos starten“ (Kopf), Startphase-Etikett, „Kostenlos starten“ (Held), Schulsuche-Feld, „Finde deine Schule“, Demo-Link „Erst mal ohne Anmeldung ausprobieren →“, 3 Antwortknöpfe „Probier's gleich“, 2 Deko-Knöpfe „Nochmal / Kann ich“ auf der Lernkarte (sehen klickbar aus, sind es nicht), 3 Cookie-Knöpfe.

**Die 9 Elemente am Handy** [Beobachtung, ONB]: Burger, Farbmodus, Kopf-CTA, Startphase-Etikett, Held-CTA, Schulsuche-Feld, „Finde deine Schule“, Demo-Link, Feedback-Blase. (Das „N“ ist das Dev-Werkzeug und zählt nicht.)

Alle Zeitangaben innerhalb der Fenster sind **[gesch.]**, außer den Ladezeiten.

### 6.2.2 Desktop – Zeitfenster

| Frage | 0–3 s | 3–10 s | 10–20 s | 20–30 s | 30–45 s | 45–60 s |
|---|---|---|---|---|---|---|
| **Was sieht er?** | Seite lädt (2,995 s [gem.]), dann fast gleichzeitig H1, bewegte Bühne rechts, Cookie-Banner | Unterzeile „Mach ein **Foto vom Stoff**. Prepped baut daraus Lernseite, Lernkarten und Übungen.“, Bühne Heftfoto → Lernseite | Unter dem Banner: CTA, Schulsuche, Demo-Link, Kästchen „Probier's gleich 1/3“ | „Probier's gleich“: „(x + 3)² = ?“ | Beim Scrollen: Fächer-Band, „PREPPED IN 28 SEKUNDEN · Dein Stoff rein. Alles zum Lernen raus.“, Video-Kachel | „Dein Lern-Cockpit“: Checkliste 72 %, Countdown, Challenge mit Rangliste, „Heute dran“ |
| **Was versteht er?** [Annahme] | „Lernapp für Schularbeiten.“ Die H1 trifft den Moment. | **Kern verstanden:** Foto rein, Lernmaterial raus. | Es gibt drei Wege: starten, Schule suchen, ohne Anmeldung. | Ein Mini-Quiz, aber nicht sein Stoff. | Dieselbe Botschaft noch einmal. | Viele Funktionen. |
| **Was soll er tun?** | nichts, oder Cookies wählen | Cookies wählen, dann „Kostenlos starten“ | „Kostenlos starten“ | Aufgabe lösen | Video ansehen oder registrieren | weiterscrollen |
| **Was möchte er tun?** [Annahme] | prüfen, ob das für ihn ist | sehen, ob es mit seinem Heft geht | „Kann ich das erst testen?“ | ausprobieren | einen Beweis sehen | entscheiden: registrieren oder gehen |
| **Entscheidungen** | 0 | 1 (Cookies: 3 Optionen plus der Satz „Unter 14? Dann wähl bitte ‚Nur nötige‘“) | 2–3 (Starten / Schule suchen / Demo / Probier's gleich) | 1 je Aufgabe | 1 (Video?) | 0–1 |
| **Konkurrierende Elemente** | bewegte Bühne gegen H1; Banner gegen beide | Banner mit 3 Knöpfen gegen CTA | CTA gegen Schulsuche, Demo-Link, Probier's gleich, 2 Deko-Knöpfe | Quiz gegen CTA | Video gegen CTA | Cockpit, Rangliste, Gruppen, Tutor, Matura, Schulen; nächste CTA erst beim Preisblock |
| **Unsicherheit** | Die Bühne zieht den Blick von der H1 weg. | „Unter 14?“ im Banner: erste Altersfrage, bevor er weiß, was Prepped ist | „Finde deine Schule“: Muss ich meine Schule angeben? Ist das nur für Schulen? | „Ist das jetzt Prepped? Ich hab Bio morgen.“ | „28 Sekunden“ verspricht mehr, als der Bau liefert | Funktionsfülle |
| **Möglicher Abbruchgrund** | langsames Laden bei schwachem WLAN | Banner-Text mit 74 Wörtern | Schulsuche lenkt Selbstlerner auf `/schulen` (B2B) | Fach passt nicht (nur Mathe) | Versprechen bricht später | 11,7 Bildschirme Länge, keine CTA in Reichweite |
| **Erkennbarer Nutzen** | Emotion („Passt.“), noch kein konkreter Nutzen | „Lernseite, Lernkarten, Übungen“. Das sagen Knowunity, StudySmarter und ChatGPT auch ([wettbewerb.md](anhang/wettbewerb.md)). | keiner | erstes Mini-Erfolgserlebnis, aber ohne USP | Video zeigt Ergebnis | für Planer-Typen klar |
| **Verbesserung** [Empfehlung] | Bühne später laden, Banner kleiner (PA-607) | Banner auf 2 Sätze, Altershinweis in „Mehr“ (PA-607) | Schulsuche und Demo-Link aus dem Held (PA-608) | ersetzt durch Blitz-Check, sobald D läuft (PA-610) | „28 Sekunden“ streichen (PA-604) | feste CTA-Leiste nach „So funktioniert's“, Seite ≤ 5 000 px (UX W01) |

### 6.2.3 Handy – Zeitfenster

| Frage | 0–3 s | 3–10 s | 10–20 s | 20–30 s | 30–45 s | 45–60 s |
|---|---|---|---|---|---|---|
| **Was sieht sie?** | Laden 1,829 s [gem.]; „Schularbeit am Freitag?“, darunter das Banner | 74 Wörter Cookie-Text, 3 Knöpfe | nach dem Banner: H1, Unterzeile, großer „Kostenlos starten →“, Schulsuche, Demo-Link (`s3-02-start-handy.png`) | Bühne Heftfoto/Lernseite (≈ 1,5 Bildschirme) | „Probier's gleich“ „(x + 3)²“ bei ≈ 1 350 px | Fächer-Band, „PREPPED IN 28 SEKUNDEN“, Video-Kachel |
| **Was versteht sie?** [Annahme] | „Schularbeit …“, die Pointe „Passt.“ ist verdeckt | „Ich muss etwas entscheiden.“ | Kern verstanden | Bild vom Ergebnis | Quiz, nicht ihr Stoff | dieselbe Botschaft noch einmal |
| **Was soll sie tun?** | Banner schließen | „Nur nötige“ oder „Alle erlauben“ | „Kostenlos starten“ | weiterscrollen | lösen | Video |
| **Was möchte sie tun?** [Annahme] | wissen, was das ist | weiter | „Geht das mit meinem Heft, jetzt?“ | ausprobieren | – | – |
| **Entscheidungen** | 0 | 1 | 2 (Starten / Schule / Demo) | 0 | 1 | 1 |
| **Konkurrierende Elemente** | Banner gegen H1 | 3 Banner-Knöpfe | Held-CTA gegen Kopf-CTA, Schulsuche, „Finde deine Schule“, Demo-Link, Startphase-Etikett | – | Quiz gegen CTA (CTA nicht mehr sichtbar) | Video gegen Weiterscrollen |
| **Unsicherheit** | Pointe fehlt | „Unter 14?“: Kinder fühlen sich ertappt oder schummeln [Annahme] | „Was kostet mich die Anmeldung?“ | – | „Bio morgen, nicht Mathe.“ | – |
| **Möglicher Abbruchgrund** | Banner über zwei Drittel des Bildschirms, typischer Wegklick-Moment aus Social-Links [Annahme] | zu viel Text | kein Beweis im ersten Bildschirm | – | fachfremd | 16,6 Bildschirme Seite |
| **Erkennbarer Nutzen** | keiner | – | Nutzen als Text | sieht das Ergebnis | kleiner Erfolg | – |
| **Verbesserung** [Empfehlung] | Banner als schmale Leiste ≤ 25 % (PA-607) | „Nur nötige Cookies, außer du erlaubst mehr.“ + 2 Knöpfe | ein Weg im Held (PA-608) | Bühne am Handy kürzen | Blitz-Check statt Fremdquiz (PA-610) | Sticky-CTA ab dem 2. Bildschirm |

### 6.2.4 Simulation: Wie wirkt das auf einen 16-Jährigen?

**Simulation**, keine echte Reaktion ([SCH §1](anhang/08-schueler-simulation.md)):
- Abbruchrisiko 1 (mittel): Wer nur „Lernseite“, „Lernstapel“, „Checkliste“, „Cockpit“ liest, aber nirgends „lad jetzt dein Foto hoch und schau, was rauskommt“, denkt: „Muss mich eh registrieren, mach ich später.“
- Kleines Risiko beim Tutor-Abschnitt „Kein Schummeln. Nur Kapieren.“: Der Text spricht Eltern an. Die Persona will am Vorabend manchmal genau die Lösung (offener Dissens 11 der Diskussion).

### 6.2.5 Bewertung Ablauf A

| Aspekt | Urteil | Beleg |
|---|---|---|
| Verständnis | gut | H1 + Unterzeile; UX W02 Ø 6,6 |
| Erleben des USP | fehlt | Demo ohne Hochladen, Fremdquiz; UX W17 Ø 4,3 |
| Handy | schwach | Banner verdeckt die Pointe; UX W04 Mobil 3 |
| Fokus | zu breit | 22 Elemente, 3 Nebenwege im Held |

---

## 6.3 Ablauf B – Die ersten 60 Sekunden nach der Registrierung

Startpunkt: Klick auf „Bestätigen →“ nach dem 6-stelligen Code. Testkonten `leo.bio14` (Desktop) und `mia.handy14` (Handy), Szenario 1 „morgen Bio-Test, drei Heftfotos“.

**Gemessen** [gem., rundgang.md §2.1, §2.3]: Heute mit Willkommensfenster nach 104–172 ms; „Ja, erste Seite bauen“ → Assistent nach 354–640 ms; Upload bis Fehlermeldung ≈ 4 s (mit Skriptpause); Tutor-Seite 1 611–1 840 ms; Zustimmung 372–374 ms.

**Konkurrierende Elemente hinter dem Willkommensfenster** [Beobachtung, ONB §3]:
- Desktop **19**: Kopfnavigation (9: Heute, Lernen ▾, + Hochladen, Gruppen ▾, Tutor, Suche, Glocke, Farbmodus, Konto ▾), Startphase-Etikett, Wochenziel „Ziel ändern“, „Erste Schritte 0 von 4“ mit 4 Knöpfen (die einzige lime Karte ist „Klasse beitreten – Code eingeben“), „Ausblenden“, Tutor-Eingabe, Feedback (`leer-heute.png`).
- Handy **16**: Lupe, Glocke, Avatar, 5 Leistenknöpfe, Feedback-Blase, Karte „Prepped als App“, Wochenziel, 4 Erste-Schritte-Knöpfe, Tutor-Eingabe (`leer-heute-handy-full.png`).
- Im Fenster selbst nur 3: „Ja, erste Seite bauen“ / „Nur kurz umschauen“ / „Später“. Das Fenster schützt, aber nur einmal.

### 6.3.1 Desktop – Zeitfenster

| Frage | 0–3 s | 3–10 s | 10–20 s | 20–30 s | 30–45 s | 45–60 s |
|---|---|---|---|---|---|---|
| **Was sieht er?** | Lime-Fenster „Hallo Leo! Bauen wir gleich deine erste Lernseite?“ über abgedunkeltem Heute (0,1–0,2 s [gem.]) | Text (37 Wörter), 2 große Wahlen + „Später“, „ca. 3 Minuten“ | Assistent 1/5 „Für welches Fach?“: Chemie · Biologie · Latein · Mathematik · Weiß ich nicht (0,35–0,64 s [gem.]) | 2/5 „Woraus soll ich bauen?“, Haken „Ich darf diese Unterlagen hochladen“, Kacheln „Foto oder Datei“ / „Text einfügen“ | 3 Fotos gewählt → je Datei rot „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ (≈ 4 s [gem.]); „Weiter“ gesperrt; kein Link | Wer den Tutor findet: Seiten-Tour „1 von 3 · Deine Gespräche“ über dem Einwilligungstext (≈ 130–170 Wörter: Anthropic, USA, ElevenLabs, 30 Tage), Haken, „Einverstanden, Tutor nutzen“ |
| **Was versteht er?** [Annahme] | „Die App will gleich loslegen.“ | Weg ist klar | „Fach wählen.“ | klar | „Kaputt.“ / „Was ist der Tutor?“ | „Ich soll dem Tutor zustimmen, damit ich ein Heftfoto hochladen kann?“ |
| **Was soll er tun?** | „Ja, erste Seite bauen“ | Ja | Biologie, Weiter | Haken, Foto | laut Text: Tutor öffnen | Tour überspringen, Haken, Einverstanden |
| **Was möchte er tun?** [Annahme] | sein Bio-Heft hochladen | Ja | weiter | Foto vom Heft | Seite bauen | zurück zu seinem Foto |
| **Entscheidungen** | 0 | 1 (3 Optionen) | 1 | 2 (Haken, Foto/Text) | 1, unklar | 2 |
| **Konkurrierende Elemente** | Fenster dominiert, gut | Fenster gegen Hintergrund | Fortschritt „1 von 5“ + „Später“ | – | nur die Navigation „Tutor“ als Rettung | Tour + Einwilligung + Beispiel-Chips + Chat |
| **Unsicherheit** | – | „ca. 3 Minuten“ (stimmt nicht, siehe 6.4.3) | Sein Fach fehlt vielleicht (Geschichte, Deutsch, Englisch fehlen in der Instanz) | Warum ist die Dateiwahl gesperrt, bis der Haken sitzt? | höchste Stelle der ganzen Reise | Kein Rückweg. Zurück auf Heute erscheint das Fenster **erneut**, der Assistent steht wieder bei **1 von 5**. |
| **Abbruchrisiko** | gering | gering | gering | gering | **sehr hoch**: erster Fehler im ersten Erlebnis | **sehr hoch** |
| **Erkennbarer Nutzen** | „Lernseite mit Lernkarten“ angekündigt | erklärt | – | – | keiner | keiner |
| **Verbesserung** [Empfehlung] | behalten | Text auf 1 Satz; „ca. 3 Minuten“ streichen (PA-604) | Fach-Schritt mit voller Fächerliste oder „KI erkennt es“ als Standard (PA-612) | Haken in den Einwilligungsblock ziehen | **Einwilligung vor dem Upload, im Assistenten (PA-601)** | Assistent merkt sich Stand (PA-602); Tour erst nach Zustimmung |

**Ergebnis nach 60 s (Desktop)** [Beobachtung]: kein Inhalt, kein Erfolgserlebnis, ein Fehler, eine Einwilligung am falschen Ort. Bestenfalls hat er den Tutor freigeschaltet und steht wieder vor demselben Fenster wie in Sekunde 0.

### 6.3.2 Handy – Zeitfenster

| Frage | 0–3 s | 3–10 s | 10–20 s | 20–30 s | 30–45 s | 45–60 s |
|---|---|---|---|---|---|---|
| **Was sieht sie?** | Vollbild-Fenster in Lime (`s1-09-erste-seite-nach-registrierung-handy.png`); unten bleibt die Leiste sichtbar | Text + 2 große Karten + „Später“ | 1/5 Fach-Chips | 2/5: Haken + „Foto oder Datei“ + „Text einfügen“ (`s1-12-…-handy.png`) | Kamera-App (≈ 10–15 s [gesch.]), danach Fehler je Datei | Tutor: Seiten-Tour + langer Datenschutztext auf 390 px Breite (≈ 2 Bildschirme) |
| **Was versteht sie?** [Annahme] | klar | klar | klar | klar | „Geht nicht.“ | „Warum muss ich hier zustimmen?“ |
| **Was soll sie tun?** | Ja | Ja | Biologie, Weiter | Haken, Foto | Tutor | scrollen, Haken, Einverstanden |
| **Was möchte sie tun?** [Annahme] | loslegen | Ja | – | Kamera | Seite bauen | – |
| **Entscheidungen** | 0 | 1 | 1 | 2 (+ iOS fragt: Foto aufnehmen / Mediathek / Datei) | 1, unklar | 2 |
| **Konkurrierende Elemente** | – | – | „Weiter“ evtl. unter dem sichtbaren Bereich | iOS-Auswahl | Tutor in der Leiste ist nur ein Sprechblasen-Symbol | Tour, Text, Chips |
| **Unsicherheit** | – | – | – | eine Entscheidung mehr als am Desktop | Fehlertext ohne Link | Text ≈ 2 Bildschirme |
| **Abbruchrisiko** | gering | gering | gering | gering | **sehr hoch** | **sehr hoch** |
| **Erkennbarer Nutzen** | angekündigt | – | – | – | keiner | keiner |
| **Verbesserung** [Empfehlung] | behalten | – | wie Desktop | Kamera direkt anbieten | PA-601 | PA-602 |

[Beobachtung] Auf dem Handy ist der Umweg teurer: längere Texte, mehr Scrollen, und nach dem Rückweg sind die Fotos weg; die Kamera muss erneut geöffnet werden.

**Simulation** ([SCH §3.4–3.6](anhang/08-schueler-simulation.md)): Abbruchrisiko 4 (sehr hoch) beim Upload-Fehler: „Das ist der Punkt, an dem ich ‚Dann halt ChatGPT‘ denke.“ Abbruchrisiko 5 (hoch) beim erneuten Willkommensfenster.

### 6.3.3 Wer nicht „Ja“ drückt (Szenario 4)

| Wahl | Was passiert [Beobachtung] | Urteil |
|---|---|---|
| „Nur kurz umschauen“ | App-Tour mit **12 (Desktop) / 13 (Handy) Schritten** [gem.], alle auf `/`. Schritt 5 listet **16 neue Funktionen** (Vokabeltrainer, SQL üben, ER-Diagramm, Klassen-Puls …; `s4-tour-05.png`). Kein Schritt führt zum Hochladen. End-Links: „Fächer ansehen · Tutor fragen · Freunde einladen“. | In 60 s schafft man ≈ 6–8 Schritte [gesch.] und hat 16 Funktionsnamen gelesen, aber nichts gelernt. **Simulation:** Abbruchrisiko 7 (mittel), „13 Schritte fühlen sich nach Arbeit an“. |
| „Später“ | Heute mit „Erste Schritte 0 von 4“. Die einzige lime Karte ist „Klasse beitreten – Code eingeben“ (`components/ErsteSchritte.tsx:112`: der erste offene Schritt wird lime). „Mitschrift hochladen“ führt auf `/mitschriften` (`components/ErsteSchritte.tsx:26`), dort wird nur eine Datei an die Lehrkraft geschickt, es entstehen keine Lernseiten. | falscher nächster Schritt für Selbstlerner |
| alle | Untertitel „Vier kurze Schritte, dann ist Prepped startklar.“ + Willkommensfenster + „Erste Schritte“ = **drei parallele Onboarding-Systeme** (rundgang.md §5.1) | P1-20: ein Onboarding |

---

## 6.4 Prüfung der sieben Hypothesen

| # | Hypothese | Urteil | Beleg |
|---|---|---|---|
| H1 | Das Dashboard zeigt neuen Nutzern zu viele Funktionen. | **Bestätigt** | Heute (neu): Fenster + Wochenziel + „Erste Schritte“ (4) + Tutor-Box mit 3 Chips + Als Nächstes + Weiterlernen + Üben; auf dem Handy zusätzlich „Prepped als App“ = 8 Blöcke, 19 Ziele am Desktop (`leer-heute.png`, `leer-heute-handy-full.png`). „Lernen ▾“ 12 Einträge, `/uebungen` 11 Kacheln, Tour-Schritt 5 nennt 16 Neuheiten, 94 Funktionsschalter in `lib/schalter.ts`. Einschränkung: Solange das Fenster offen ist, sieht der Nutzer nur 3 Optionen. |
| H2 | Der wichtigste nächste Schritt ist nicht offensichtlich genug. | **Teilweise bestätigt** | Im Fenster ist er klar (`s1-09…png`). Danach nicht: Upload-Fehler ohne Link (`s1-12…`); auf Heute ist „Klasse beitreten“ die einzige lime Karte; „Mitschrift hochladen“ führt auf `/mitschriften`; nach dem Bau zeigt Heute keinen Link zur eigenen Seite (`s1-25-heute-nach-erster-seite.png`). |
| H3 | Die Registrierung verlangt zu früh zu viele Informationen. | **Bestätigt** | 5 Pflichtfelder in Schritt 1, Alter + Statistik-Pflichthaken in Schritt 2, 6-stelliger Code: 7 Klicks und 11 Eingaben vor dem ersten Inhalt [gem.]. Nur 2 von 10 Angaben sind für den ersten Nutzen nötig: E-Mail und Alter ([ONB §4.3](anhang/03-onboarding.md)). |
| H4 | Der Nutzer muss zuerst die Produktstruktur verstehen. | **Im Assistenten widerlegt, außerhalb bestätigt** | Der Assistent braucht kein Strukturwissen. Außerhalb schon: drei Upload-Wege mit verschiedenem Ergebnis (`+ Hochladen` = Lernseiten, `/mitschriften` = Datei an Lehrkraft, Tutor-Foto = Chat); „Gruppe, Klasse, Kurs – was ist was?“ braucht eine eigene Erklärung; Einwilligung „im Tutor“ für Funktionen, die mit dem Tutor nichts zu tun haben. |
| H5 | Zu viele Optionen verhindern den unmittelbaren Lernbeginn. | **Teilweise bestätigt, Hauptursache ist eine andere** | Im Assistenten ist pro Schritt eine Entscheidung angemessen. Den Lernbeginn verhindern vor allem der Einwilligungsfehler (+10 Klicks, Neustart bei 1/5) und die Bauzeit (Minuten). Auf `/hochladen` (Weg nach „Später“) stimmt die Hypothese voll: ≈ 10 Steuerelemente vor dem Knopf (`s2-02-hochladen-formular.png`). |
| H6 | Der USP wird erklärt, aber zu spät erlebbar. | **Bestätigt, stärkste Hypothese** | Erklärt in Sekunde 3–10. Erlebbar frühestens nach 7 Registrierungsklicks + Assistent + Bau: real ≥ 6 min [gesch.]. Ohne Konto gar nicht. ChatGPT und Gemini liefern Foto → Quiz in Sekunden ([wettbewerb.md](anhang/wettbewerb.md)). |
| H7 | Schrittweise Einführung der Funktionen würde die App deutlich einfacher machen. | **Bestätigt, mit Bedingung** | Die Mittel existieren: 94 Schalter, Zustandsabfragen auf Heute, Seiten-Touren. Bedingung: nach Ereignis freischalten, nicht nach Zeit; die Suche bleibt vollständig. „Deutlich“ ist ohne Nutzertest nicht messbar. Regeln siehe [Kapitel 11](11-informationsarchitektur.md). |

---

## 6.5 Vom Erstbesuch bis zur ersten beantworteten Frage

### 6.5.1 Ist-Weg (Szenario 1, Desktop; Handy gleich)

Zählung aus rundgang.md §2.1 und §2.3. Klicks [gem.], Ladezeiten [gem.], Lese- und Tippzeiten [gesch.].

| Klick | Stufe | Eingaben | Entscheidung | Zeit | Hürde |
|---|---|---|---|---|---|
| 0 | Landingpage laden | – | – | 1,8–3,0 s [gem.] | Banner |
| 1 | Cookies „Nur nötige“ | – | Cookies | 5–15 s Lesen [gesch.] | Altershinweis im Banner |
| 2 | „Kostenlos starten“ → Registrierung 1/3 | – | – | 0,28–0,87 s [gem.] | – |
| – | Vorname, Nachname, Benutzername, E-Mail, Passwort | 5 Felder | Benutzername erfinden | 45–90 s [gesch.] | Live-Prüfung Benutzername |
| 3 | „Weiter“ → 2/3 | – | – | 0,06–0,07 s [gem.] | 3 optionale Schulfelder sichtbar |
| 4 | Alter „Ja“ | – | Alter | 5–10 s [gesch.] | – |
| 5 | „Verstanden“ (Statistik) | – | – | 10–30 s [gesch.] | **Pflichthaken, der wie ein Hinweis aussieht** |
| 6 | „Account anlegen“ → 3/3 | – | – | 0,7–2,4 s [gem.] | – |
| – | Mail-App öffnen, Code abtippen | 6 Ziffern | – | 20–60 s [gesch.] | App-Wechsel am Handy |
| 7 | „Bestätigen“ → Heute + Fenster | – | – | 0,1–0,17 s [gem.] | – |
| 8 | „Ja, erste Seite bauen“ | – | 3 Optionen | 0,35–0,64 s [gem.] | – |
| 9–10 | Biologie, Weiter | – | Fach | 3–5 s [gesch.] | Fach fehlt evtl. |
| 11 | Haken „Ich darf … hochladen“ | – | – | – | Dateiwahl bis dahin gesperrt |
| 12 | „Foto oder Datei“, 3 Fotos | Dateiwahl | Foto/Text | 10–20 s [gesch.] | **403 je Datei** |
| 13 | Tutor (Navigation) | – | – | 1,6–1,8 s [gem.] | Umweg beginnt |
| 14 | Tour überspringen | – | – | – | Tour liegt über der Einwilligung |
| 15 | Haken Einwilligung | – | – | 30–90 s Lesen [gesch.] | ≈ 130–170 Wörter |
| 16 | „Einverstanden, Tutor nutzen“ | – | – | 0,37 s [gem.] | kein Rücksprung |
| 17 | Heute | – | – | – | Fenster erscheint erneut |
| 18 | „Ja“ | – | – | – | Assistent wieder 1/5 |
| 19–20 | Biologie, Weiter | – | – | – | doppelt |
| 21 | Haken | – | – | – | doppelt |
| 22 | Fotos | Dateiwahl erneut | – | 15–30 s [gesch.] | doppelt; Umweg endet |
| 23 | Weiter → 3/5 „Lernst du für etwas Bestimmtes?“ | – | – | – | – |
| 24–25 | „Test“ + Datum morgen | Datum | Wofür, Datum | 5–10 s [gesch.] | Datumsfeld |
| 26 | „Jetzt bauen“ → 4/5 Bau | – | – | Mock 10,2 s [gem.]; **echt 4–8 min [gesch.]** | Wartezeit, 4 Tipps |
| 27 | 5/5 „Deine erste Seite steht!“ → „Seite ansehen“ | – | 3 Knöpfe | 1,5–4,4 s [gem.] | „Zur Startseite“ ist lime und gleich laut |
| – | Lernseite (Vorschau) bis zum Kurz-Check scrollen | – | – | 20–60 s [gesch.] | Kurz-Check nur, wenn die KI einen baut |
| 28 | Antwort „B“ | – | Antwort | – | – |
| 29 | „Auswerten“ | – | – | < 0,7 s [gem.] | **erster Erfolg** |

**Summe:** 29 Klicks [gem.], davon 10 (Klick 13–22) nur für den Einwilligungs-Umweg. 12 Texteingaben (5 Felder, 6 Ziffern, 1 Datum). 6–8 Entscheidungen. Ohne Umweg 19 Klicks [gesch.].

**Zeit:** Die reine Bedienzeit im Skript lag unter 1 Minute [gem.]. Das sagt nur, dass die Oberfläche schnell ist. **Time to First Success real: 7–13 Minuten [gesch.]** (≈ 2–3 min Registrierung, 1–2 min Assistent mit Umweg, 4–8 min Bau, ≈ 1 min Seite).

### 6.5.2 Warum der Bau so lange dauert (Code-Belege)

| Element | Beleg | Wirkung |
|---|---|---|
| Plattformweit nur ein Seitenbau gleichzeitig | `lib/jobs.ts` `JOB_ARTEN.stoff_bau = { gleichzeitig: 1 }` | Zwei neue Nutzer in derselben Minute: der zweite wartet den ganzen Bau des ersten ab [Annahme: gilt global, so steht es im Kommentar] |
| Seiten nacheinander | `lib/stoff-bau.ts` `seitenBauen` | Stoff-Seite → Lernkarten → Übungen, eine nach der anderen |
| Größtes Modell | `lib/stoff-bau.ts:870`, Opus für Plan und Seiten | langsamstes, teuerstes Modell im ersten Erlebnis |
| ≈ 15 000–25 000 Ausgabe-Token je Seite | `lib/stoff-bau.ts:176–196` | [Annahme] 2,5–8 min je Seite |
| Wiederholung bei KI-Fehler | `lib/jobs.ts` Pausen 1/5/15 min | gemessen 6 min 40 s bis zur Fehlermeldung [gem., rundgang.md §8.2] |
| Stoff-Vorlage ohne Pflicht-Quiz | `lib/ki-bau.ts:108–112` | erste Frage nicht garantiert |
| Gratis-Plan nach der Startphase | `lib/stoff-bau.ts:121`: nur „stoff“ und „lernkarten“ | ohne Plus gar keine Übungsfrage aus dem eigenen Stoff |

**Schätzung erste Seite** [gesch.]: Vorprüfung 5–20 s + Plan 30–90 s + Seite 1 2,5–8 min ≈ 3,5–10 min. Das Fenster verspricht „ca. 3 Minuten“ für den ganzen Assistenten.

### 6.5.3 Soll-Weg in Stufen

| Stufe | Was sich ändert | Klicks bis 1. Frage | Zeit bis 1. Frage | Quelle |
|---|---|---|---|---|
| **Ist** | – | 29 [gem.] | 7–13 min [gesch.] | rundgang §2, ONB §4.1 |
| **Nach P0-1 und P0-2** | Einwilligung vor dem Upload, Assistent merkt sich den Stand | ≈ 19 [gesch.] | ≈ 6–12 min [gesch.]; Bauzeit bleibt | ONB §4.1 („ohne Umweg 19“) |
| **Plus P1-3 (Registrierung) und Variante A** | Registrierung auf E-Mail + Passwort bzw. Google, ein Einverständnis-Screen, Schulfelder nach hinten, Code nach dem Erfolg | 8–10 [gesch.] | 5–9 min [gesch.] | ONB §7.5, Diskussion Runde 7 |
| **Ziel: Variante D** | Blitz-Check: 3 Fragen aus einem Foto mit kleinem Modell, große Seite baut im Hintergrund | **7** [gesch.] | **60–110 s ab Landing** [gesch.] | ONB §7.4 |

**Hinweis zur Diskussion:** Die Diskussion schreibt „Zuerst P0-1 bis P0-7. Damit funktioniert Variante A auch ohne D. ONB schätzt dann 8–10 Klicks und 5–9 Minuten.“ Die 8–10 Klicks setzen aber auch die kurze Registrierung voraus. Die steht in P1-3, nicht in P0. Mit P0 allein bleibt es bei ≈ 19 Klicks.

**Ziel-Ablauf D** ([ONB §4.8, §7.4](anhang/03-onboarding.md); Diskussion Runde 7):

| # | Screen | Aktion | Klicks kum. | Zeit [gesch.] |
|---|---|---|---|---|
| 1 | Landing | Haupt-CTA | 1 | 10–20 s |
| 2 | Konto (1 Screen) | E-Mail oder Google → Weiter | 2 | 15–25 s |
| 3 | Einverständnis (1 Screen) | „Ich bin 14 oder älter“ + „Einverstanden – los“ (Alter, KI-Einwilligung, Nutzungsbedingungen, Rechte an Unterlagen; Volltext aufklappbar) | 4 | 10–20 s |
| 4 | Kamera | Foto aufnehmen → „Abfragen“ | 6 | 15–25 s |
| 5 | Blitz-Check | erste Antwort | **7** | 10–20 s KI-Wartezeit [Annahme, kleines Modell] + 5–10 s |
| 6 | Ergebnis | „2 von 3 ✓ – Wackelt noch: …“, Termin (Morgen / Diese Woche / Später) | 8 | – |

Die Diskussion ergänzt im Ablauf „Fach, Schulstufe, Termin (freiwillig)“ zwischen Einwilligung und Foto. Das ergibt mehr Klicks als ONBs 7, wenn man es nicht überspringt [Annahme]. Die Individualisierung gehört laut Diskussion in den Assistenten, nicht in die Registrierung.

**Bedingungen und Gegenstimmen** (Diskussion Runde 7, bleiben sichtbar):
- **LERN:** D darf erst starten, wenn eine Eval-Stichprobe zeigt, dass ein kleines Modell auf echten Heftfotos richtige Fragen stellt. Dazu: Wörtlich-Regel („nur Fragen, deren Antwort im Foto steht“) und „Frage falsch? melden“ (P1-8).
- **SCH:** Auch D verlangt ein Konto vor dem ersten eigenen Foto. Variante B (ohne Konto) bleibt aus Schülersicht besser. Die Diskussion entscheidet: B vorerst nicht (Recht unter 14, KI-Kosten).
- **CPO:** trägt D nur mit „Probier's gleich“ als Gegenstück mit (sofort löschen, sobald D läuft).
- **CEO:** Für Klassen braucht es zusätzlich „Stoff der Klasse übernehmen“ ohne eigenen Bau.

### 6.5.4 Kennzahlen

| Kennzahl | Ist [gesch.] | Ziel D [gesch.] |
|---|---|---|
| Time to Understanding | 5–10 s | gleich |
| Time to First Interaction | 20–40 s (Fremdquiz) | 15–25 s |
| Time to Value (eigener Stoff verarbeitet) | 6–12 min | 45–75 s |
| Time to First Success (erste Frage aus eigenem Stoff) | 7–13 min, nicht garantiert | 60–90 s nach Registrierungsstart, garantiert |
| Tag-2-Rückkehr | unbekannt, keine Daten | messen (P0-10) |

---

## 6.6 Die acht Szenarien

| # | Szenario | Ablauf kurz | Klicks | Zeit | Abbruchpunkte | Urteil |
|---|---|---|---|---|---|---|
| 1 | 14-Jähriger, morgen Bio-Test, 3 Heftfotos (Desktop + Handy) | Registrierung → Fenster → Assistent → 403 → Tutor-Umweg → Assistent von vorn → Bau → Seite → Kurz-Check | **29** [gem.] (7 Registrierung + 22 App) | Bedienung < 1 min [gem.]; Bau Mock 10,2 s [gem.], echt 7–13 min bis 1. Frage [gesch.] | Statistik-Pflichthaken; **Upload-403**; Fenster und 1/5 erneut; Heute nach dem Bau ohne Link zur Seite (`s1-25…`). **Simulation:** Risiken 2, 4 (sehr hoch), 5, 6 | Kernweg bricht an der Einwilligung. Nach dem Erfolg verpufft der Aha-Moment auf Heute. **Kritisch.** |
| 2 | 17-Jährige, 10-seitiges Geschichte-PDF, Schularbeit (Desktop) | „Später“ → `/hochladen` → Einwilligung im Tutor → zurück über „+ Hochladen“ → PDF → Klär-Chat → bauen; dann Prüfung eintragen, Themen wählen, Probeschularbeit | PDF → Lernseiten **12** [gem.] (5 davon Einwilligung); Themen +3; Probeschularbeit +3 | Klär-Chat 8 081 ms, Antwort 5 282 ms, Bau ≈ 6 100 ms (alle Mock) [gem.]; Prüfung eintragen nach Fehler 7 081 ms [gem.]; Probeschularbeit 6 085 ms (Mock) [gem.] | Geschichte fehlt in Hochladen und Prüfung → Prüfung landet unter Mathematik; „Bitte ein Fach wählen.“ bleibt nach Korrektur > 8 s stehen; „Abhaken wird nur auf diesem Gerät gespeichert.“ | Klär-Chat und Prüfungsseite sind stark. Fächerliste und Fehlermeldung kosten Vertrauen. **Mittel.** |
| 3 | Erstbesuch am Handy ohne Konto | Landing → `/demo` → Rundgang → Demo als Schüler:in → „+“ → 404 | – (Seitenaufrufe) | Landing 868 ms, `/demo` 2 735 ms, Rundgang 2 345 ms, Demo-Start 2 431 ms [gem., lokal] | Banner verdeckt Pointe; Demo startet mit 12-Schritte-Tour; **„+“ → 404 „Hier gibt's nichts zum Abhaken.“**; Tutor antwortet nicht; Übungsset „In der Demo geht das nicht – an eurer Schule schon.“ **Simulation:** Risiko 9 (sehr hoch) | Ohne Konto ist der USP nicht erlebbar. Die Demo zeigt eine Lehrkraft-Klasse. **Kritisch** (P0-7, P1-23). |
| 4 | Frisch registriert: Onboarding, Tour, Navigation, Leerzustände | „Nur kurz umschauen“ → Tour; „Später“ → Heute mit „Erste Schritte“ | Tour **12** (Desktop) / **13** (Handy) [gem.] | Heute 871 ms warm [gem.]; Tour ≈ 1 min [gesch.] | 16 Neuheiten in Tour-Schritt 5; kein Upload-Schritt; „Klasse beitreten“ als einzige lime Karte; drei Onboarding-Systeme; Probe-Matura-Sackgasse ohne Link. **Simulation:** Risiken 7, 8 | Die Tour erklärt Struktur statt Nutzen. **Schwach** (P1-20). |
| 5 | Maturantin: Wissenslücken, Probe-Matura | Matura-Training über Lernen ▾; Probe-Matura nur über Kachel oder Link; Wissenslandkarte | – | Probe-Matura erstellen 4 051 ms (Mock) [gem.] | Probe-Matura nicht im Menü; Wissenslandkarte zeigt nur „0 von 3 Themen sitzen“; der Begriff „Wissenslücken“ kommt in der UI nicht vor | Fachlich tief, schwer zu finden. Wissenslandkarte ohne Wert. **Mittel.** |
| 6 | Rückkehr nach einer Woche | Heute mit „Zuletzt am 9.12. … in etwa 2 Minuten“, Kurz-Revanche, Zeitplan 10/25/60 Min, Fehlerheft | – | – | vier konkurrierende Primäraktionen, 12 Blöcke | Hier hat Heute echten Wert. Zu viele gleich laute Angebote. **Gut mit Abzug** (P1-16). |
| 7 | Unleserliches Foto / KI fällt aus | Unleserliches Foto: wird gebaut, Hinweis „💬 Ein Foto war schief, aber lesbar.“ (fester Mock-Text bei jedem Upload). KI aus: Hochladen, Tutor, Übungsset | – | Hochladen bis Fehler **6 min 40 s** [gem.]; Tutor ≤ 25 s [gem.]; Übungsset ≤ 30 s [gem.] | „Fehler der KI (?). Bitte später nochmal versuchen.“, nur Knopf „Alle übrigen verwerfen“; Tutor zählt die gescheiterte Frage („heute noch 49 von 50 Fragen“). **Simulation:** Risiko 10 (sehr hoch) | Fehlerfall nicht gestaltet. **Kritisch** (P1-5). |
| 8 | Keine Unterlagen, will verstehen, wie Prepped funktioniert | Fenster bietet nur „erste Seite bauen“ oder Tour; Fächer mit Testinhalten; Demo nur ohne Login | – | – | kein „Beispiel ansehen“; angemeldet kein Demo-Link. **Simulation:** Risiko 11 (mittel) | Ohne Heft kein schneller Grund zu bleiben. **Schwach** (PA-611). |

---

## 6.7 Verbesserungen (Kapitel 6)

Konsolidierte IDs PA-601 ff. Quell-IDs in Klammern. Prioritäten nach der [Expertendiskussion](anhang/expertendiskussion.md).

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| PA-601 (P0-1; ONB-01/02, UX-01/02, SCH-01) | Assistent Schritt 2, alle KI-Sperren | KI-Einwilligung wird beim Upload verlangt, aber erst in Schritt 3 angeboten; Meldungen „im Tutor zustimmen“ ohne Link | `s1-12…png`; `app/api/material/hochladen/route.ts`; `app/erste-seite/Assistent.tsx`; `lib/einwilligung.ts:16` | jeder neue Nutzer ab 14 auf dem Hauptweg; +10 Klicks | ein Einverständnis-Block vor dem Dateiwähler (Kurztext + Volltext, inhaltlich gleich wie der Tutor-Text); überall Link „Jetzt zustimmen“ mit Rücksprung | Aktivierung | S–M | **P0** | `app/erste-seite/Assistent.tsx`, `lib/selbst-bauen.ts`, `lib/einwilligung.ts`, `app/hochladen/page.tsx`, `app/uebungen/probe-matura/*`, `app/uebungen/schritte/*` |
| PA-602 (P0-2; ONB-03, SCH-02) | Assistent | Nach dem Umweg startet der Assistent bei 1/5, Fach und Fotos sind weg | rundgang.md §2.3; `s1-15-…-handy.png` | Doppelarbeit, zweiter Abbruchpunkt | Stand speichern, Rücksprung auf denselben Schritt | Aktivierung | S | **P0** | `lib/erste-seite.ts`, `app/erste-seite/Assistent.tsx` |
| PA-603 (P0-4; UX-03, ONB-16, DES-01, UX-26) | Heute nach dem Bau, Erfolgsseite 5/5 | Karte „in ein paar Minuten“ bleibt, eigene Seite nicht verlinkt, Kurz-Check zählt nicht; auf 5/5 ist „Zur Startseite“ gleich laut | `s1-25…png`, `s1-20`; `lib/start.ts` `zuletztGelernt` | Aha-Moment verpufft | „Deine Seite ‚…‘ ist fertig → üben“; Vorschau zählt; Ergebnis-Screen mit einer Hauptaktion „Lernseite öffnen“ | Tag-2-Rückkehr | S–M | **P0** | `app/Heute.tsx`, `lib/start.ts`, `lib/erste-seite.ts`, `components/ErsteSchritte.tsx`, `app/erste-seite/Assistent.tsx` |
| PA-604 (P0-3; ONB-04, CEO-01, UXW-03) | Willkommensfenster, Landing | „ca. 3 Minuten“ und „28 Sekunden“ halten nicht | `app/erste-seite/texte.ts:14`; `lib/jobs.ts`; Landing | Erwartungsbruch | Zeitversprechen streichen; „Dauert ein paar Minuten – wir sagen dir Bescheid.“ | Vertrauen | S | **P0** | `app/erste-seite/texte.ts`, `app/landing-texte.ts` |
| PA-605 (P0-6; ONB-09, SCH-04, UXW-08) | Registrierung 2/3 | Statistik-Hinweis ist Pflichthaken, sieht aber aus wie Info | `app/registrieren/RegistrierenFormular.tsx:358`; rundgang.md §2.1 #8 | Validierungsfehler, „Knopf tut nichts“ (Simulation: Risiko 2) | Haken weg, Satz mit Link (oder sichtbar als Einwilligung) | Registrierungsquote | S | **P0** | `app/registrieren/RegistrierenFormular.tsx`, `aktionen.ts` |
| PA-606 (P0-7; UX-05, SCH-03, ONB-23) | Demo | „+ Hochladen“ → 404 | `s3-13-demo-hochladen-handy.png` | Demo wirkt kaputt | sofort: Knopf ausblenden oder Beispiel zeigen; P1-23: Demo mit Beispielblatt | Besucher → Konto | S (sofort) / M | **P0** | `app/demo/*`, `app/hochladen/page.tsx` |
| PA-607 (P1-4; ONB-12, UX-19) | Cookie-Banner | verdeckt am Handy H1-Pointe und CTA, 74 Wörter | `start-handy-fold.png` | Abbruch im ersten Screen [Annahme] | schmale Leiste ≤ 25 % Höhe, 2 Sätze | Conversion | S | P1 | `components/CookieBanner.tsx` |
| PA-608 (P1-21; ONB-13, DES-13) | Landing-Held | Schulsuche, Demo-Link und Fremdquiz konkurrieren mit der CTA | `start-desk-fold.png`; `app/Landing.tsx:84–103` | Streuung | ein Weg im Held; Schulsuche zu „Für Schulen“; Unterzeile mit Termin vorn (Headline bleibt) | Conversion | S | P1 | `app/Landing.tsx`, `app/landing-texte.ts` |
| PA-609 (P1-3; ONB-08/10/11, UX-14) | Registrierung | 5 Pflichtfelder + 3 Schulfelder vor dem ersten Wert | ONB §4.3 | Abbruch vor dem Wert [Annahme] | E-Mail + Passwort, Google oben für alle ab 14, Schulfelder nach hinten | Conversion | M | P1 | `app/registrieren/*` |
| PA-610 (P1-8, P1-7; ONB-06/07) | Blitz-Check (neu), erste Seite | erster Erfolg hängt am Minuten-Bau, Quiz nicht garantiert | ONB §4.4, §7.4; `lib/ki-bau.ts:108–112` | TTFS 7–13 min | Variante D mit Wörtlich-Regel, Melden-Knopf, Eval-Stichprobe; erste Seite enthält garantiert Übungen; „Probier's gleich“ fällt weg | TTFS ≈ 1–2 min [gesch.] | M | P1 | neu `app/erste-seite/blitz.ts`; `lib/tutor.ts`, `lib/uebungen.ts`, `lib/ki-bau.ts`, `Assistent.tsx` |
| PA-611 (P1-20; ONB-18/19, UX-10) | Onboarding, Tour | drei parallele Systeme; Tour 12/13 Schritte ohne Upload | rundgang.md §5.1–5.2 | Struktur statt Nutzen | ein Onboarding; Tour 4 Schritte, Ende „Erste Seite bauen“; im Fenster „Beispiel ansehen“ | Aktivierung | S | P1 | `components/Tour.tsx`, `components/tour-texte.ts`, `app/Heute.tsx`, `components/ErsteSchritte.tsx` |
| PA-612 (P1-1; UX-12, SCH-07) | Fächerliste | Geschichte, Deutsch, Englisch fehlen in Assistent, Hochladen, Prüfung | rundgang.md §3 | Fehleinträge, „die haben mein Fach nicht“ (Simulation: Risiko 3) | volle österreichische Fächerliste, Fach als Pflicht markieren | Aktivierung | S | P1 | `app/erste-seite/*`, `app/hochladen/*`, `app/pruefungen/eintragen/*` |
| PA-613 (P1-5, P1-6; UX-09, ONB-05) | Bau-Warteschlange, Fehlerfall | 1 Bau gleichzeitig; Fehler erst nach 6 min 40 s | `lib/jobs.ts`; `s7-04-…png` | Wartezeit wächst mit Neuanmeldungen | Erstbau nicht hinter allen anderen; nach 90 s „Dauert länger“, „Nochmal versuchen“ | Aktivierung bei Spitzen | S–M | P1 | `lib/jobs.ts`, `lib/job-einstellungen.ts`, `lib/stoff-bau.ts`, `app/hochladen/*` |
| PA-614 (P0-10; ONB-24, GRW-04) | Messung | keine Funnel-Daten | KONTEXT.md | Varianten nicht entscheidbar | Ereignisse: Landing-CTA, Konto, Einverständnis, erstes Foto, erste Antwort, Seite fertig, Tag 2 | Entscheidbarkeit | M | **P0** | `lib/messung.ts` |

**Für das Design-Artefakt geeignet** [Empfehlung]: der Ist-Weg mit 29 Klicks gegen den Ziel-Weg mit 7 Klicks als zwei Zeitleisten, und der Handy-Fold mit und ohne Banner.
