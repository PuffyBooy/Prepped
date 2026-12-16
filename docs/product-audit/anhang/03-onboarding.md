# Agent 3 – Onboarding & Activation: die ersten 60 Sekunden

Prepped-Audit, 16.12.2026. Rolle: Onboarding- und Aktivierungsexperte. Kennzeichnung: **[Beobachtung]** = gesehen, gemessen oder im Code gelesen (mit Beleg), **[Annahme]** = abgeleitet und nicht beobachtet, **[Empfehlung]**.
Zeiten: **[gem.]** = gemessen (rundgang.md, research/web-messung.json), **[gesch.]** = geschätzt. Lesezeiten, Denkzeiten und echte KI-Dauer sind immer geschätzt. Die KI lief als Mock, darum sind alle KI-Zeiten aus dem Rundgang (2–10 s) **keine** Produktionswerte.

---

## 0 Kurzfassung (das Wichtigste zuerst)

1. **Der Hauptweg zur ersten Lernseite ist für jede neue Schülerin und jeden neuen Schüler ab 14 kaputt.** [Beobachtung] Der Assistent „Deine erste Seite“ will die KI-Zustimmung erst in Schritt 3/5 einholen („Bevor ich baue“, `app/erste-seite/Assistent.tsx:351–360`). Der Datei-Upload in Schritt 2/5 geht aber an `/api/material/hochladen?selbst=1`, und dort prüft `selbstUploadGrund(ich, { ki: true })` die Einwilligung schon vorher (`app/api/material/hochladen/route.ts:29–30`, `lib/selbst-bauen.ts:59–60`). Folge: Jedes Foto bekommt „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“, ohne Link, „Weiter“ bleibt gesperrt (`s1-12-erste-seite-upload-fehler-ki-zustimmung(-handy).png`). Der Umweg über den Tutor kostet **10 von 29 Klicks** [gem., rundgang.md §2.3] und schickt den Nutzer danach zurück auf **Schritt 1 von 5**. Ein reiner Reihenfolgefehler, mit S-Aufwand zu beheben, und der größte Hebel des ganzen Onboardings.
2. **Time to First Success ist in Wirklichkeit nicht „ca. 3 Minuten“.** [Beobachtung + Annahme] Gebaut wird in einer Warteschlange mit **höchstens einem `stoff_bau`-Job gleichzeitig für die ganze Plattform** (`lib/jobs.ts`, `JOB_ARTEN.stoff_bau.gleichzeitig: 1`), Seite für Seite (`lib/stoff-bau.ts` `seitenBauen`), mit dem größten Modell (`claude-opus-5-5`, ≈ 15 000 Ausgabe-Token je Seite laut `kostenSchaetzung`, `lib/stoff-bau.ts:176`). Meine Schätzung für die erste fertige Seite: **4–8 Minuten** bei leerer Warteschlange [gesch.]. Bauen mehrere Leute gleichzeitig (Klasse nach einer Vorstellung), warten sie hintereinander. Das Willkommensfenster verspricht „ca. 3 Minuten“ (`app/erste-seite/texte.ts:14`).
3. **Die erste beantwortete Frage ist nicht garantiert.** [Beobachtung] Die Vorlage „Stoff-Zusammenfassung“ verlangt kein Quiz (`lib/ki-bau.ts:108–112`). Der „Kurz-Check“ im Rundgang kam vom Mock. Nach der Startphase gibt es im Gratis-Plan nur „stoff“ und „lernkarten“ (`lib/stoff-bau.ts:121`), also gar keine Übungsseite aus dem eigenen Stoff.
4. **Der USP wird auf der Landingpage nur erzählt.** [Beobachtung] „Probier's gleich“ fragt binomische Formeln ab, nicht den eigenen Stoff (`components/oeffentlich/probier-texte.ts`). In der Demo ist Hochladen aus (404, `s3-13-demo-hochladen-handy.png`). Den eigenen Stoff erlebt man frühestens nach Registrierung, Code-Eingabe, Assistent und KI-Bau: **≥ 19 Klicks, ≥ 5 Minuten** [gesch.].
5. **Nach dem ersten Erfolg sagt Heute das Falsche.** [Beobachtung] Die Karte „Deine erste Seite … In ein paar Minuten hast du deine erste Lernseite · Weitermachen“ bleibt stehen, obwohl die Seite fertig ist. „Erste Übung machen“ bleibt offen, obwohl der Kurz-Check beantwortet ist. „Weiterlernen“ zeigt „Noch nichts angefangen“. Die eigene Seite ist von Heute aus nicht verlinkt (`s1-25-heute-nach-erster-seite.png`). Der stärkste Grund zur Wiederkehr („Morgen Bio-Test – deine Seite ist fertig, 12 Fragen offen“) fehlt.

**Empfehlung:** Variante **D „Erst abfragen, dann bauen“ (Blitz-Check)** mit dem Registrierungsteil von Variante A. Erste selbst beantwortete Frage aus dem eigenen Heftfoto in **≈ 60–90 s nach der Registrierung** [gesch.] statt ≥ 5 min. Der große Seitenbau läuft im Hintergrund weiter. Details in §7–8.

---

## 1 Material und Methode

- Live-Website (heute): `shots/web/start-desk-fold.png`, `start-handy-fold.png`, `start-*-full.png`, `texte-web/start.txt`, `start.meta.json`, `research/web-messung.json`.
- Angemeldete App (lokale Instanz, gleicher Code, gleiche Schalter): `rundgang.md` §2 (Szenario 1), §2.2 (unter 14), §4 (Szenario 3), §5 (Szenario 4), §8, §10. Screenshots `shots/app/s1-*`, `s3-*`, `s4-*`, `leer-*`.
- Code: `app/page.tsx`, `app/Landing.tsx`, `app/landing-texte.ts`, `components/oeffentlich/ProbierGleich.tsx`, `app/registrieren/RegistrierenFormular.tsx`, `app/registrieren/aktionen.ts`, `app/erste-seite/*`, `components/ErsteSchritte.tsx`, `lib/selbst-bauen.ts`, `lib/einwilligung.ts`, `lib/stoff-bau.ts`, `lib/ki-bau.ts`, `lib/jobs.ts`, `lib/job-einstellungen.ts`, `lib/ki-stapel.ts`.
- Vergleich: früheres Audit 4.12.2026 (`/mnt/project-files/audit/00_executive_summary.md`): „für Selbstlernende endet der Kernablauf in einer Sackgasse“.
- Grenzen: kein echter Nutzertest, keine Funnel-Daten, KI-Mock. Aussagen darüber, was Nutzer „verstehen“ oder „wollen“, sind Annahmen aus Heuristik und Belegen, keine Beobachtung von Menschen.

**Gegenüber dem 4.12. verbessert:** Es gibt jetzt einen geführten Assistenten „Deine erste Seite“ (Schalter `erste_seite`), ein Willkommensfenster mit genau einer Hauptaktion, „Weiß ich nicht – KI erkennt es“, „Probier's gleich“ auf der Startseite und „Später bestätigen“ bei der E-Mail. Die Sackgasse für Selbstlernende ist **im Konzept** gelöst. **In der Ausführung** blockiert der Einwilligungsfehler genau diesen Weg (Punkt 1 oben). Netto: Das Konzept ist deutlich besser, der gemessene Ablauf nur wenig.

---

## 2 Teil A – Die ersten 60 Sekunden auf der Landingpage

### 2.1 Gemessene Fakten

| Messgröße | Desktop | Handy (iPhone 13) | Quelle |
|---|---|---|---|
| Ladezeit live (tLoad) | **2 995 ms** [gem.] | **1 829 ms** [gem.] | research/web-messung.json, `/` |
| Seitenhöhe | 10 490 px (≈ 11,7 Bildschirme) | 11 002 px (≈ 16,6 Bildschirme à 664 px) | ebd. |
| Ladezeit lokal | 1 078–1 397 ms | 868 ms | rundgang.md §2.1 #1, §4 #1 |
| Cookie-Banner beim ersten Besuch | ja, unten links, ≈ 30 % des Folds | ja, **deckt ≈ 60 % des Folds** und die Haupt-CTA | start-desk-fold.png, start-handy-fold.png |

Alle weiteren Zeiten in den Fenstern sind **[gesch.]**.

### 2.2 Desktop – Zeitfenster

**Sichtbar im Fold (start-desk-fold.png) [Beobachtung]:** Logo · 6 Menülinks (Funktionen, So funktioniert's, Preise, Für Schulen, Ratgeber, FAQ) · Farbmodus · „Anmelden“ · „Kostenlos starten“ · Etikett „Startphase: bis 30. Jänner 2027 alles gratis“ · H1 „Schularbeit am Freitag? Passt.“ · Unterzeile „Mach ein **Foto vom Stoff**. Prepped baut daraus Lernseite, Lernkarten und Übungen.“ · (unter dem Banner) „Kostenlos starten“, Schulsuche „Schule oder Ort / Finde deine Schule“, „Erst mal ohne Anmeldung ausprobieren →“, Kästchen „Probier's gleich 1/3“ · rechts eine Bühne aus Heftfoto, Lernseite „Quadratische Gleichungen“, „12 Übungen fertig“, Lernkarte mit „Nochmal / Kann ich“, Probetest „1 Sehr gut“, „Foto rein. Lernseite raus.“ · Cookie-Banner mit 3 Knöpfen.

**Konkurrierende Elemente im ersten Bildschirm (Desktop): 22** – 6 Menülinks, Farbmodus, Anmelden, Kostenlos starten (Kopf), Startphase-Etikett (Link), Kostenlos starten (Held), Schulsuche-Feld, „Finde deine Schule“, Demo-Link, 3 Antwortknöpfe „Probier's gleich“, 2 Pseudo-Knöpfe auf der Lernkarte („Nochmal“, „Kann ich“ – nur Deko, sehen aber klickbar aus), 3 Cookie-Knöpfe.

| Fenster | Was sieht er? | Was versteht er? [Annahme] | Was soll er tun? | Was will er wahrscheinlich? [Annahme] | Entscheidungen | Unsicherheit | Abbruchgrund | Erkennbarer Nutzen | Verbesserung [Empfehlung] |
|---|---|---|---|---|---|---|---|---|---|
| **0–3 s** | Seite lädt (2,995 s [gem.]); dann H1, Bühne, Cookie-Banner fast gleichzeitig | „Lernapp für Schularbeiten“ – die H1 trifft den Moment sehr gut | nichts, oder Cookies | Prüfen, ob das für ihn ist | 0 | Bewegte Bühne zieht den Blick weg von der H1 | zu langsames Laden auf schwachem WLAN | Emotion „Passt.“ – noch kein konkreter Nutzen | Ladezeit < 1,5 s (Bühne später laden); Banner erst nach 3 s oder kleiner |
| **3–10 s** | Unterzeile „Foto vom Stoff“, Bühne Foto → Lernseite | **Kern verstanden:** Foto rein, Lernmaterial raus | Cookies wählen, dann „Kostenlos starten“ | Sehen, ob es wirklich mit seinem Heft geht | **1** (Cookies: 3 Optionen + „Unter 14? Dann wähl bitte ‚Nur nötige'“ = Alters-Denkaufgabe) | „Unter 14?“ im Banner – erste Altersfrage, bevor er weiß, was Prepped ist | Banner-Text 74 Wörter | „Lernseite, Lernkarten, Übungen“ – generisch, das sagen StudySmarter, Knowunity, ChatGPT auch (research/wettbewerb.md Z. 175, 200) | Banner auf 2 Sätze kürzen; Altershinweis aus dem Banner nehmen |
| **10–20 s** | Unter dem Banner: CTA, Schulsuche, Demo-Link, „Probier's gleich“ | Drei Wege: starten, Schule suchen, ohne Anmeldung | „Kostenlos starten“ | „Kann ich das erst testen?“ | **2–3** (Starten / Schule suchen / Demo / Probier's gleich) | „Finde deine Schule“: Muss ich meine Schule finden? Ist das nur für Schulen? | Schulsuche lenkt Selbstlerner auf `/schulen` (B2B) | – | Schulsuche aus dem Held entfernen (für Schüler kein Wert vor dem Start) – nach „Für Schulen“ verschieben |
| **20–30 s** | „Probier's gleich“: (x + 3)² = ? | Ein Mini-Quiz – macht Spaß, ist aber **nicht sein Stoff** | Aufgabe lösen | Ausprobieren | 1 je Aufgabe | „Ist das jetzt Prepped? Ich hab Bio morgen.“ | Fach passt nicht (nur Mathe) | **Erstes Mini-Erfolgserlebnis** – aber ohne USP | Aufgabe nach Fach-Chip wählen lassen oder durch Variante D ersetzen (Foto-Upload ohne Konto, §7.2) |
| **30–45 s** | Scroll: Fächer-Band, „PREPPED IN 28 SEKUNDEN · Dein Stoff rein. Alles zum Lernen raus.“, Video | Wiederholung der Kernbotschaft | Video abspielen oder registrieren | Beweis sehen | 1 (Video?) | „28 Sekunden“ verspricht mehr, als der Bau liefert (§4.4) | Versprechen-Bruch später | Video zeigt Ergebnis | „28 Sekunden“ nur behalten, wenn der Blitz-Check (D) das hält |
| **45–60 s** | „Dein Lern-Cockpit“: Checkliste 72 %, Countdown, Challenge mit Rangliste, „Heute dran“ | Viele Funktionen | weiter scrollen | Entscheiden: registrieren oder gehen | 0–1 | Funktionsfülle: Challenge, Rangliste, Gruppen, Tutor, Matura, Schulen | Seite ist 11,7 Bildschirme lang; die nächste CTA kommt erst beim Preisblock | Klar für Planer-Typen | Nach „So funktioniert's“ eine feste CTA-Leiste „Foto hochladen“ |

### 2.3 Handy – Zeitfenster

**Sichtbar im Fold mit Banner (start-handy-fold.png) [Beobachtung]:** Logo, Burger, Farbmodus, „Kostenlos starten“ (klein, Kopf), Startphase-Etikett, „Schularbeit am Freitag?“ – „Passt.“ und die Unterzeile sind **vom Cookie-Banner verdeckt**, ebenso Held-CTA, Schulsuche und Demo-Link.
**Ohne Banner (s3-02-start-handy.png, lokale Instanz):** H1, Unterzeile, großer Knopf „Kostenlos starten →“, Schulsuche, „Erst mal ohne Anmeldung ausprobieren →“, oben angeschnitten das Heftfoto. **„Probier's gleich“ liegt erst bei ≈ 1 350 px** (2 Bildschirme tiefer, aus start-handy-full.png abgeleitet).

**Konkurrierende Elemente (Handy, nach Banner): 9** – Burger, Farbmodus, Kopf-CTA, Startphase-Etikett, Held-CTA, Schulsuche-Feld, „Finde deine Schule“, Demo-Link, Feedback/„N“ (Dev-Symbol, nur lokal).

| Fenster | Was sieht er? | Was versteht er? [Annahme] | Was soll er tun? | Was will er? [Annahme] | Entsch. | Unsicherheit | Abbruchgrund | Nutzen erkennbar | Verbesserung [Empfehlung] |
|---|---|---|---|---|---|---|---|---|---|
| **0–3 s** | Laden 1,829 s [gem.]; „Schularbeit am Freitag?“ + Banner, das den Rest verdeckt | „Schularbeit …“ – aber „Passt.“ ist verdeckt | Banner wegmachen | Wissen, was das ist | 0 | Die Pointe der H1 fehlt | Banner über ⅔ des Bildschirms – typischer Wegklick-Moment aus Social-Links | keiner | Banner auf Handy als schmale Leiste unten (≤ 25 % Höhe) |
| **3–10 s** | 74 Wörter Cookie-Text, 3 Knöpfe | „Ich muss was entscheiden“ | „Nur nötige“ / „Alle erlauben“ | weiter | **1** | „Unter 14?“ – Kinder fühlen sich ertappt oder lügen | zu viel Text | – | Kurztext: „Nur nötige Cookies, außer du erlaubst mehr.“ + 2 Knöpfe |
| **10–20 s** | Held: H1, Unterzeile, großer „Kostenlos starten“ | Kern verstanden | „Kostenlos starten“ | „Geht das mit meinem Heft? Jetzt?“ | **2** (Starten / Schule / Demo) | Was kostet mich die Anmeldung? | Kein Beweis über dem Fold | Text-Nutzen | CTA „Foto vom Heft machen →“ statt „Kostenlos starten“ (auf Handy direkt Kamera-Erwartung) |
| **20–30 s** | Scroll: Heftfoto/Lernseite-Bühne (≈ 1,5 Bildschirme) | Bild des Ergebnisses | weiter | Ausprobieren | 0 | – | – | sieht das Ergebnis | Bühne auf Handy um 50 % kürzen |
| **30–45 s** | „Probier's gleich“ (x + 3)² | Quiz, nicht sein Stoff | lösen | – | 1 | „Bio morgen, nicht Mathe“ | Fachfremd | kleiner Erfolg | wie Desktop |
| **45–60 s** | Fächer-Band, „PREPPED IN 28 SEKUNDEN“, Video-Kachel | gleiche Botschaft nochmal | Video | – | 1 | – | 16,6 Bildschirme Seite | – | Sticky-CTA unten „Foto hochladen“ ab dem 2. Bildschirm |

### 2.4 Bewertung Landingpage

- [Beobachtung] Die H1 ist stark und trifft das Problem („Schularbeit am Freitag?“), die Unterzeile nennt den USP in 15 Wörtern. **Das Verständnis ist nicht das Problem, das Erleben ist es.**
- [Beobachtung] Auf dem Handy verdeckt das Cookie-Banner genau die zwei Zeilen, die verkaufen („Passt.“ und „Foto vom Stoff“).
- [Beobachtung] Drei Einstiege konkurrieren mit dem einen, der zählt: Schulsuche (B2B-Weg), Demo (Hochladen aus, KI-Tutor stumm, Beispielklasse mit Lehrkraft-Fokus, `s3-04-demo-handy.png`, `s3-05-demo-rundgang-handy.png`), „Probier's gleich“ (fremder Mathe-Stoff).
- [Beobachtung] Widerspruch: live „Startphase: bis 30. Jänner 2027 alles gratis“ (start-desk-fold.png) – in der App „Startphase: Plus gratis bis 31.8.2027“ (`leer-heute.png`). Kann lokale Admin-Einstellung sein; Alex muss das in Produktion prüfen. Zwei Daten im ersten Kontakt kosten Vertrauen.
- [Annahme] Die Demo schadet dem Selbstlerner eher: Wer „ohne Anmeldung ausprobieren“ klickt, will sein Heft testen und landet in einer Klasse von „Anna“ mit 12-Schritte-Tour (`s3-12-demo-heute-handy.png`) und einem 404 beim „+“.

---

## 3 Teil B – Die ersten 60 Sekunden nach erfolgreicher Registrierung

Startpunkt: Klick auf „Bestätigen →“ nach dem 6-stelligen Code. Gemessen [gem.]: Heute mit Willkommensfenster nach **104–172 ms**; Klick „Ja, erste Seite bauen“ → Assistent nach **354–640 ms**; Upload bis Fehlermeldung **≈ 4 s** (inkl. Skriptpause); Tutor-Seite **1 611–1 840 ms**; Zustimmung **372–374 ms** (rundgang.md §2.1 #12, §2.3).

### 3.1 Desktop (Szenario 1, `leo.bio14`, „morgen Bio-Test, drei Heftfotos“)

**Konkurrierende Elemente auf Heute hinter dem Fenster (leer-heute.png, s1-09…png): 19** – Kopfnavigation (Heute, Lernen ▾, + Hochladen, Gruppen ▾, Tutor, Suche, Glocke, Farbmodus, Konto ▾ = 9), Startphase-Etikett, Wochenziel („Ziel ändern“), „Erste Schritte 0 von 4“ mit 4 Knöpfen (Code eingeben – **lime hervorgehoben** –, Hochladen, Übung starten, Eintragen), „Ausblenden“, Tutor-Eingabe, Feedback. Im Fenster selbst: 3 (Ja / Nur kurz umschauen / Später).

| Fenster | Was sieht er? | Was versteht er? [Annahme] | Was soll er tun? | Was will er? [Annahme] | Entsch. | Konkurrenz | Unsicherheit | Abbruchrisiko | Nutzen erkennbar | Verbesserung [Empfehlung] |
|---|---|---|---|---|---|---|---|---|---|---|
| **0–3 s** | Lime-Fenster „Hallo Leo! Bauen wir gleich deine erste Lernseite?“ über abgedunkeltem Heute (0,1–0,2 s [gem.]) | „Die App will gleich loslegen“ – gut | „Ja, erste Seite bauen“ | Sein Bio-Heft rein | 0 | Fenster dominiert, gut | – | gering | „Lernseite mit Lernkarten“ | Behalten |
| **3–10 s** | Text (37 Wörter), 2 große Wahlen + „Später“, „ca. 3 Minuten“ | Weg ist klar | Ja | Ja | **1** (3 Optionen) | Fenster vs. Hintergrund | „ca. 3 Minuten“ – ok | gering | erklärt | Text auf 1 Satz; „ca. 3 Minuten“ nur, wenn wahr |
| **10–20 s** | Assistent 1/5 „Für welches Fach?“ Chips Chemie · Biologie · Latein · Mathematik · Weiß ich nicht (0,35–0,64 s [gem.]) | „Fach wählen“ | Biologie, Weiter | weiter | **1** | Fortschritt „1 von 5“ + „Später“ | Wenn sein Fach fehlt (Geschichte, Deutsch, Englisch fehlen in der Instanz, vgl. Szenario 2) | gering | – | Schritt streichen: Fach erkennt die KI (die Option gibt es schon) |
| **20–30 s** | 2/5 „Woraus soll ich bauen?“, Haken „Ich darf diese Unterlagen hochladen“, Kacheln „Foto oder Datei“ / „Text einfügen“ | klar | Haken, Foto | Foto vom Heft | **2** (Haken, Foto/Text) | – | Haken vor dem Dateiwähler – warum gesperrt? | gering | – | Haken in den Dateiwähler-Text integrieren |
| **30–45 s** | Dateiauswahl, 3 Fotos → je Datei rot „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ (≈ 4 s [gem.]); Weiter gesperrt; kein Link | **„Kaputt.“ / „Was ist der Tutor?“** | ??? – laut Text: Tutor öffnen | Seite bauen | **1 unklare** | Navigationsleiste „Tutor“ einzige Rettung | höchste Stelle der ganzen Reise | **sehr hoch** – erster Fehler im ersten Erlebnis | keiner | **P0-Fix**: Einwilligung vor dem Upload im Assistenten (§5) |
| **45–60 s** | Wer den Tutor findet: Seiten-Tour „1 von 3 · Deine Gespräche“ über dem Einwilligungstext (≈ 170 Wörter, Anthropic/USA/ElevenLabs/30 Tage), Haken, „Einverstanden, Tutor nutzen“ | „Ich soll dem Tutor zustimmen, um ein Heftfoto hochzuladen?“ | Tour überspringen, Haken, Einverstanden | zurück zu seinem Foto | **2** | Tour + Einwilligung + Beispiel-Chips + Chat | Kein Rückweg; zurück auf Heute erscheint das Willkommensfenster **erneut**, Assistent wieder bei **1 von 5** | **sehr hoch** | keiner | – |

**Ergebnis nach 60 s (Desktop):** Kein Inhalt, kein Erfolgserlebnis, ein Fehler, eine Einwilligung an falscher Stelle. Bestenfalls hat er nach 60 s den Tutor freigeschaltet und steht wieder auf Heute vor demselben Fenster wie bei Sekunde 0.

### 3.2 Handy (`mia.handy14`, gleiche Schritte, rundgang.md: „Handy identisch“)

**Sichtbar:** Das Willkommensfenster füllt fast den ganzen Bildschirm (`s1-09-erste-seite-nach-registrierung-handy.png`), unten bleibt die Leiste Heute · Lernen · + Hochladen · Gruppen · Tutor sichtbar. Hinter dem Fenster liegt zuerst die Karte **„Prepped als App“** (Safari-Anleitung) vor Wochenziel und Erste Schritte (`leer-heute-handy-full.png`).
**Konkurrierende Elemente hinter dem Fenster (Handy): 16** – Lupe, Glocke, Avatar, 5 Leistenknöpfe, Feedback-Blase, „Prepped als App“ (×), Wochenziel, 4 Erste-Schritte-Knöpfe, Tutor-Eingabe.

| Fenster | Was sieht sie? | Was versteht sie? [Annahme] | Soll | Will [Annahme] | Entsch. | Unsicherheit | Abbruch | Nutzen | Verbesserung [Empfehlung] |
|---|---|---|---|---|---|---|---|---|---|
| **0–3 s** | Vollbild-Fenster lime | klar | Ja | loslegen | 0 | – | gering | angekündigt | behalten |
| **3–10 s** | Text + 2 große Karten + „Später“ | klar | Ja | Ja | 1 | – | gering | – | – |
| **10–20 s** | 1/5 Fach-Chips | klar | Biologie, Weiter | – | 1 | „Weiter“ ggf. unter dem Fold | gering | – | Schritt streichen |
| **20–30 s** | 2/5: Haken + „Foto oder Datei“ + „Text einfügen“ (`s1-12-…-handy.png`) | klar | Haken, Foto | **Kamera** | 2 | iOS fragt „Foto aufnehmen / Mediathek / Datei“ – noch eine Entscheidung | gering | – | `capture`-Hinweis: Kamera direkt anbieten |
| **30–45 s** | Foto aufnehmen (Kamera-App, ≈ 10–15 s [gesch.]), dann Fehler je Datei | „Geht nicht“ | Tutor | Seite bauen | 1 unklar | Fehlertext ohne Link; „Tutor“ in der Leiste ist ein Sprechblasen-Symbol | **sehr hoch** | keiner | P0-Fix |
| **45–60 s** | Tutor: Seiten-Tour + langer Datenschutztext auf 390 px (mehrere Bildschirme) | „Warum muss ich hier zustimmen?“ | scrollen, Haken, Einverstanden | – | 2 | Text auf Handy ≈ 2 Bildschirme | **sehr hoch** | keiner | – |

Auf dem Handy ist der Umweg teurer als auf dem Desktop: längere Texte, mehr Scrollen, Kamera erneut öffnen (nach dem Rückweg ist der Assistent wieder bei 1/5 und die Fotos sind weg).

### 3.3 Szenario 4 – Wer nicht „Ja“ drückt

- **„Nur kurz umschauen“** → App-Tour mit **12 Schritten (Desktop) / 13 (Handy)** auf `/`, alle Schritte bleiben auf derselben Seite, Schritt 5 listet **16 neue Funktionen** (Vokabeltrainer, Probeschularbeit, SQL üben, ER-Diagramm, Klassen-Puls …) (rundgang.md §5.2, `s4-tour-05.png`). Die Tour enthält **keinen Schritt, der zum Hochladen führt**; die End-Links sind „Fächer ansehen · Tutor fragen · Freunde einladen“. [Beobachtung] 60 s reichen für ≈ 6–8 Tour-Schritte [gesch.]; danach hat der Nutzer 16 Funktionsnamen gelesen und nichts gelernt.
- **„Später“** → Heute mit „Erste Schritte 0 von 4“. Die erste und einzige lime hervorgehobene Karte ist **„Klasse beitreten – Code eingeben“** (`leer-heute.png`). „Mitschrift hochladen“ führt auf **`/mitschriften`** (nur Datei teilen, keine Lernseiten; `components/ErsteSchritte.tsx:26`), nicht auf den Bau. „Erste Übung machen“ → `/uebungen/neu`, dort ist ein Formular mit Fach, Themen und 12 Übungsarten, die Einwilligung wird erst beim Absenden geprüft (rundgang.md §5.3).
- **Untertitel** „Vier kurze Schritte, dann ist Prepped startklar.“ + Willkommensfenster + Erste Schritte = **drei parallele Onboarding-Systeme** (rundgang.md §5.1).

---

## 4 Vom Erstbesuch bis zur ersten selbst beantworteten Übungsfrage – Schritt für Schritt

### 4.1 Ist-Weg (Szenario 1, gemessen)

| # | Schritt | Klicks (kum.) | Eingaben | Entscheidungen | Zeit [gem.] / [gesch.] | Hürde / Leerzustand / Wartezeit |
|---|---|---|---|---|---|---|
| 1 | Landingpage laden | 0 | – | – | 1,8–3,0 s [gem. live] | Banner |
| 2 | Cookies „Nur nötige“ | 1 | – | 1 (Cookies) | 5–15 s Lesen [gesch.] | Alters-Hinweis im Banner |
| 3 | „Kostenlos starten“ → Schritt 1/3 | 2 | – | – | 0,28–0,87 s [gem.] | – |
| 4 | Vorname, Nachname, Benutzername, E-Mail, Passwort | 2 | **5 Felder** | 1 (Benutzername erfinden) | 45–90 s [gesch.] | Live-Prüfung Benutzername |
| 5 | „Weiter“ → Schritt 2/3 | 3 | – | – | 0,06–0,07 s [gem.] | 3 optionale Felder sichtbar |
| 6 | Alter „Ja“ | 4 | – | 1 (Alter) | 5–10 s | – |
| 7 | „Verstanden“ (Statistik-Pflichthaken) | 5 | – | – | 10–30 s (wenn gelesen) | **als Hinweis getarnte Pflicht** – erster Validierungsfehler wahrscheinlich (§4.3) |
| 8 | „Account anlegen“ → Schritt 3/3 | 6 | – | – | 0,7–2,4 s [gem.] | – |
| 9 | Mail-App öffnen, Code lesen, zurück | 6 | 6 Ziffern | – | 20–60 s [gesch.] (Handy: App-Wechsel) | **Wartezeit Mail** – „Später bestätigen“ ist möglich, aber kleiner Link |
| 10 | „Bestätigen“ → Heute + Willkommensfenster | 7 | – | – | 0,1–0,17 s [gem.] | – |
| 11 | „Ja, erste Seite bauen“ | 8 | – | 1 (3 Optionen) | 0,35–0,64 s [gem.] | – |
| 12 | Biologie, Weiter | 10 | – | 1 (Fach) | 3–5 s | – |
| 13 | Haken, „Foto oder Datei“, 3 Fotos | 12 | Dateiwahl | 1 (Foto/Text) | 10–20 s [gesch.] | **403 je Datei** |
| 14–18 | Tutor, Tour überspringen, Haken, Einverstanden, Heute | 17 | – | – | 1,6–1,8 s Laden [gem.] + 30–90 s Lesen [gesch.] | Umweg 1 |
| 19–23 | „Ja“, Biologie, Weiter, Haken, Fotos | 22 | Dateiwahl erneut | – | 15–30 s [gesch.] | Umweg 2 (Neustart bei 1/5) |
| 24 | Weiter → 3/5 „Lernst du für etwas Bestimmtes?“ | 23 | – | – | – | – |
| 25 | „Test“ + Datum morgen | 25 | Datum | 2 (Wofür, Datum) | 5–10 s | Datumsfeld |
| 26 | „Jetzt bauen“ → 4/5 Bau | 26 | – | – | Mock 10,2 s; **real 4–8 min [gesch., §4.4]** | **Wartezeit**, 4 Tipps |
| 27 | 5/5 „Deine erste Seite steht!“ → „Seite ansehen“ | 27 | – | 1 (Ansehen / Startseite / Noch eine) | 1,5–4,4 s [gem.] | – |
| 28 | Lernseite (Vorschau) scrollen bis Kurz-Check | 27 | – | – | 20–60 s [gesch.] | Kurz-Check nur, wenn die KI einen baut (§4.5) |
| 29 | Antwort „B“ + „Auswerten“ | **29** | – | 1 | < 0,7 s [gem.] | **Erfolg** |

**Summe [gem.]:** 29 Klicks, 12 Texteingaben (5 Felder + 6 Ziffern + Datum), 6–8 Entscheidungen. Ohne Einwilligungs-Umweg 19 Klicks [gesch.]. **Time to First Success real [gesch.]: 7–13 Minuten** (≈ 2–3 min Registrierung + 1–2 min Assistent/Umweg + 4–8 min Bau + ≈ 1 min Seite). Rundgang-Bedienzeit ohne KI < 1 min [gem., Skript] – das sagt nur, dass die Oberfläche selbst schnell ist.

### 4.2 Time to Value / Time to First Success – Definitionen

| Kennzahl | Definition hier | Ist [gesch.] | Soll (Variante D) [gesch.] |
|---|---|---|---|
| Time to Understanding | Nutzer weiß, was Prepped tut | 5–10 s (H1 + Unterzeile) | gleich |
| Time to First Interaction | erste Aktion mit Inhalt | 20–40 s („Probier's gleich“, fremder Stoff) | 15–25 s (Foto-Knopf im Held) |
| **Time to Value (eigener Stoff sichtbar verarbeitet)** | erstes Ergebnis aus dem eigenen Foto | **6–12 min** | **45–75 s** |
| **Time to First Success** | erste selbst beantwortete Frage aus eigenem Stoff | **7–13 min**, nicht garantiert | **60–90 s** nach Registrierung, garantiert (Blitz-Check immer 3 Fragen) |
| Time to Habit | zweiter Lerntag | unbekannt (keine Daten) | messen: Tag-2-Rückkehr |

### 4.3 Registrierung – jedes Feld einzeln

Quelle: `app/registrieren/RegistrierenFormular.tsx:13, 199–358`, `texte/s1-02…`, `s1-05…`.

| Feld | Pflicht? | Wofür laut UI | Für den ersten Nutzen nötig? | Urteil | Ersatz [Empfehlung] |
|---|---|---|---|---|---|
| Vorname | ja | Begrüßung, Lehrkräfte finden dich | nein (Begrüßung geht ohne) | MOVE | nach dem ersten Erfolg: „Wie sollen wir dich nennen?“ |
| Nachname | ja (`aktionen.ts:92`) | Lehrkräfte und Gruppen finden dich | **nein** – nur für Klasse/Gruppe; für Minderjährige Datenminimierung (Art. 5 DSGVO) | REMOVE aus Registrierung | erst beim Klassenbeitritt abfragen |
| Benutzername | ja, mit Live-Prüfung | „Zum Anmelden“ | nein – Anmeldung geht mit E-Mail-Code | REMOVE / automatisch | aus E-Mail ableiten, später änderbar |
| E-Mail | ja | Code, Passwort vergessen, Lehrkraft | **ja** (Konto, Eltern-Mail-Fall, Wiederkehr) | KEEP | einziges Pflicht-Textfeld |
| Passwort | ja, ≥ 8 | Anmelden | nein – UI sagt selbst „Anmelden geht später auch ohne Passwort, mit Code per Mail“ | REMOVE / optional | „Passwort später festlegen“ |
| Code von Lehrkraft/Schule | optional, sichtbar | Klasse | nein | HIDE | Link „Ich habe einen Klassen-Code“ |
| Deine Schule | optional, sichtbar, + „Ohne Schule weiter“ | Schulseite | nein | MOVE | ins Konto / nach erstem Erfolg |
| Schul-Code | optional, sichtbar | Schulbestätigung | nein | HIDE | nur mit Schule |
| Mindestens 14? | ja | KI-Recht | **ja** (vor jeder KI-Verarbeitung) | KEEP, aber mit der KI-Einwilligung zusammenlegen | „Ich bin 14 oder älter“ als Teil des einen Einwilligungsschritts (§5) |
| „Hinweis zur Statistik – Verstanden“ | **ja** (`required`, Z. 358), optisch Hinweis-Kasten | Information | **nein** – eine Information braucht keinen Pflicht-Haken; der Haken erzeugt nur einen Validierungsfehler (rundgang.md §2.1 #8) | REMOVE | 1 Satz unter dem Knopf mit Link |
| E-Mail-Code (6 Ziffern) | „Später bestätigen“ möglich | Bestätigung | nein für den ersten Wert | MOVE | Code nach dem ersten Erfolg; Banner „Bestätige deine E-Mail, damit deine Seite nicht verloren geht“ |
| Google/Apple | im Code vorgesehen, nicht konfiguriert (rundgang.md §0) | – | würde 5 Felder ersetzen | ADD (prüfen: Altersgrenzen der Anbieter) | – |

**Urteil:** Von 10 sichtbaren Eingaben/Haken sind **2 für den ersten Nutzen nötig** (E-Mail, Alter) – plus die KI-Einwilligung, die heute fehlt und später als Umweg kommt.

### 4.4 Wartezeiten im Code (Generierung)

| Element | Beleg | Auswirkung auf die ersten Minuten |
|---|---|---|
| Warteschlange `job`, Worker | `lib/jobs.ts:9–21`; Seite (`PREPPED_ROLLE=web`) reiht nur ein und weckt den Worker per `pg_notify`, sonst Takt **alle 15 s** | Start meist sofort, im Fehlerfall bis 15 s Verzögerung |
| `after()` | `lib/jobs.ts:100` – nur im Ein-Prozess-Betrieb (lokal/Test) | Produktion nutzt den Worker |
| **`stoff_bau` gleichzeitig: 1** | `lib/jobs.ts` `JOB_ARTEN.stoff_bau = { gleichzeitig: 1, prioritaet: 2 }` | **plattformweit nur ein Bau gleichzeitig.** Zwei neue Nutzer in derselben Minute → der zweite wartet den ganzen Bau des ersten ab [Annahme: gilt global, so steht es im Kommentar „je Art höchstens n gleichzeitig“] |
| Worker gesamt | `lib/job-einstellungen.ts` `standardGesamt()` = 2 mit eigenem Worker | Ein großer PDF-Auszug + ein Bau = voll |
| Seiten nacheinander | `lib/stoff-bau.ts` `seitenBauen`: „Seiten bauen, eine nach der anderen“ | Seite 1 fertig → erst dann Seite 2 (Lernkarten) → Übungen zuletzt |
| Modell | `claude-opus-5-5` für Plan und Seiten (`rundgang.md` §10, `lib/stoff-bau.ts:870`) | langsamstes, teuerstes Modell im ersten Erlebnis |
| Umfang je Seite | ≈ 15 000–25 000 Ausgabe-Token (`kostenSchaetzung`, `lib/stoff-bau.ts:176–196`) | [Annahme] bei 50–100 Token/s ≈ **2,5–8 min je Seite** |
| Vorprüfung | `lib/vorpruefung.ts`, vor dem Plan | + ≈ 5–20 s [gesch.] |
| Batch/Stapel-API (`KI_STAPEL_PAUSE_MS`, erster Blick 2 min, bis 15 min Abstand, bis 26 h) | `lib/ki-stapel.ts:20–21`, nur in `lib/mitschrift-text.ts` verwendet | **betrifft den Erst-Bau nicht** – aber „Mitschrift hochladen“ aus „Erste Schritte“ (→ `/mitschriften`) läuft über halben Preis und kann **Minuten bis Stunden** dauern. Für einen neuen Nutzer ist das der falsche erste Weg |
| Wiederholung bei KI-Fehler | 3 Versuche, Pausen 1/5/15 min (`lib/jobs.ts` `PAUSEN_MS`); gemessen **6 min 40 s** bis „Fehler der KI (?)“ (rundgang.md §8.2) | im schlechtesten Fall sieht ein neuer Nutzer fast 7 Minuten „Die KI liest das Material …“ |

**Schätzung erste Seite [gesch.]:** Vorprüfung 5–20 s + Plan 30–90 s + Seite 1 (Stoff) 2,5–8 min ≈ **3,5–10 min**, Mittelwert ≈ 5–6 min. Das Fenster verspricht „ca. 3 Minuten“ für **den ganzen Assistenten**. Lernkarten (Seite 2) kommen einige Minuten später, Übungen (Seite 3/4, nur mit Plus) noch später.

### 4.5 Erstes Erfolgserlebnis – was wirklich garantiert ist

- [Beobachtung] Assistent „fertig“ zeigt den Titel der ersten fertigen Seite und „Schau sie dir an und dreh gleich die ersten Lernkarten um.“ (`texte.ts`, `fertig.text`). Die erste fertige Seite ist in der Regel die Stoff-Zusammenfassung; Lernkarten sind eine **eigene** Seite, die später fertig wird.
- [Beobachtung] Die Stoff-Vorlage enthält **kein Quiz** (`lib/ki-bau.ts:108–112`: Überschriften, Merke-, Beispiel-Kästen, „Das Wichtigste“). Ein „Kurz-Check“ ist Zufall der KI. Ob die echte KI einen einbaut: [n. z.].
- [Beobachtung] Nach der Startphase (live: 30.1.2027) gibt es im Gratis-Plan nur „stoff“ und „lernkarten“ (`lib/stoff-bau.ts:121`). Dann gibt es aus dem eigenen Stoff **gar keine Übungsfrage** mehr ohne Plus.
- **Folge:** Das zentrale Versprechen („Übungen aus deinem Stoff“) ist im ersten Erlebnis nicht abgesichert. Das erste sichere Erfolgserlebnis ist „eine Seite lesen“ – das ist kein Erfolg, sondern Konsum.

### 4.6 Leerzustände direkt nach der Registrierung

| Seite | Leerzustand | Urteil |
|---|---|---|
| Heute | 3 Onboarding-Systeme parallel, Wochenziel 0/5 mit 5 grauen Balken, „Als Nächstes – Noch nichts geplant“, „Weiterlernen – Noch nichts angefangen“, „Üben – Neues Übungsset Plus“ | zu viel leeres Gerüst |
| Mein Stoff | „Noch nichts gebaut … + Neue Lernseiten bauen“ | gut (1 Aktion) |
| Übungen | 11 Kacheln, davon 7 BETA, + „Neu hier? Fang mit Neues Übungsset an“ | Überangebot |
| Probe-Matura | „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“ ohne Link | Sackgasse |
| Schritt für Schritt | dieselbe Meldung + „Zum Tutor“ | Umweg |
| Abgaben, Kurse, Fragen | Klassen-Code-Aufforderungen | für Selbstlerner irrelevant |
| Fehlerheft | „Nichts offen“ + Seiten-Tour | ok, aber jetzt nutzlos |

### 4.7 Motivation zur Wiederkehr (Tag 2)

- [Beobachtung] Nach dem ersten Bau mit „Test morgen“ zeigt Heute oben richtig: „Nächste Prüfung: Test in Biologie. Morgen.“ + Countdown-Karte „1 Tag“ (`s1-25-heute-nach-erster-seite.png`). Das ist der stärkste Wiederkehr-Anker des Produkts.
- [Beobachtung] Aber: kein Link von Heute zur eigenen Seite („Weiterlernen – Noch nichts angefangen“, weil `zuletztGelernt` nur `seitenaufruf` liest und Vorschau-Seiten keinen Eintrag erzeugen, rundgang.md §7), „Bereit für die Tests 0 %“, die Karte „Deine erste Seite – in ein paar Minuten …“ steht weiter da, „Erste Übung machen“ bleibt offen.
- [Beobachtung] Willkommens-Mail: „Foto vom Stoff machen / Prüfung eintragen / Den Tutor fragen“ (`texte/mail-willkommen-leo.bio14.txt`) – drei Aufrufe, kein Link zur fertigen Seite.
- [Annahme] Ein 14-Jähriger, der morgen Bio hat, kommt heute Abend noch einmal, wenn ihn eine Push/Mail „Deine Bio-Seite ist fertig – 10 Fragen, 5 Minuten“ holt. Diese Nachricht gibt es nicht (Assistent sagt nur „Auf Heute siehst du, wenn die Seite fertig ist“).

### 4.8 Soll-Weg (kürzester sinnvoller Weg, rechtlich sauber)

| # | Screen | Aktion | Klicks (kum.) | Eingaben | Zeit [gesch.] |
|---|---|---|---|---|---|
| 1 | Landing | „Foto vom Heft machen →“ | 1 | – | 10–20 s |
| 2 | Konto (1 Screen) | E-Mail eintippen (oder Google/Apple) → „Weiter“ | 2 | 1 Feld | 15–25 s |
| 3 | Einverständnis (1 Screen) | „Ich bin 14 oder älter“ + „Einverstanden – los“ (Altersfrage + KI-Einwilligung + Nutzungsbedingungen in einem Schritt, Langtext aufklappbar) | 4 | – | 10–20 s |
| 4 | Kamera | Foto aufnehmen (1–3 Fotos) → „Fertig“ | 6 | Foto | 15–25 s |
| 5 | Blitz-Check (Haiku, 3 Fragen aus dem Foto) | erste Antwort tippen | **7** | – | Warten 10–20 s [Annahme, kleines Modell], Antwort 5–10 s |
| 6 | Ergebnis | „Weiter: Deine ganze Seite baut sich gerade“ | 8 | – | – |

**8 Klicks statt 29, 1 Textfeld statt 12, 2 Entscheidungen statt 6–8, erste beantwortete Frage nach ≈ 70–110 s ab Landing [gesch.].** E-Mail-Code kommt nach dem Erfolg; bis zur Bestätigung gelten enge Grenzen (1 Blitz-Check, 1 Bau), damit Wegwerf-Adressen keine KI-Kosten verursachen.

---

## 5 Rechtliche Hürden – richtig platzieren

Keine Rechtsberatung. Was der Code heute verlangt und wo es besser sitzt:

| Hürde | Heute | Problem | Besser [Empfehlung] |
|---|---|---|---|
| Altersfrage ≥ 14 | Registrierung Schritt 2 | ok, aber zusätzlich im Cookie-Banner („Unter 14? … Nur nötige“) | einmal, im Einverständnis-Screen direkt vor dem ersten Foto |
| KI-Einwilligung (Übermittlung an Anthropic/USA) | nur im Tutor einholbar (`lib/einwilligung.ts:16`: „zugestimmt wird im Tutor“); der Assistent hat eine Kurzfassung („Ich weiß, dass Prepped dafür eine KI nutzt …“, `texte.ts` `ki.zustimmen`), aber erst **nach** dem Upload | Upload-Route verlangt sie **vor** dem Upload → 403. Außerdem: die Kurzfassung im Assistenten nennt weder Anthropic noch USA; `ersteSeiteKiZustimmen` speichert trotzdem dieselbe Einwilligungsfassung wie der lange Tutor-Text [Annahme: informierte Einwilligung angreifbar, Jurist:in fragen] | **Ein** Einverständnis-Screen vor dem ersten Upload, mit Kurztext + aufklappbarem Volltext (identisch mit Tutor-Text), gespeichert über `kiEinwilligungErteilen`. Der Assistent bekommt diesen Screen als Schritt 1 |
| Rechte an Unterlagen („Ich darf diese Unterlagen hochladen“) | eigener Haken vor dem Dateiwähler | ein Haken mehr | in den Einverständnis-Screen ziehen |
| Statistik-Hinweis | Pflicht-Haken bei Registrierung | Information ≠ Einwilligung | Satz + Link, kein Haken |
| Unter 14 | „E-Mail deiner Eltern – optional“; danach **kein** Willkommensfenster, `/erste-seite` = 404, `/hochladen` sichtbar, aber baut nicht (rundgang.md §2.2) | Kind landet in einer App, deren Kern gesperrt ist, ohne klaren nächsten Schritt; Eltern-Mail optional → häufig gar keine Anfrage [Annahme] | Eigener Screen „Fast geschafft – deine Eltern müssen kurz Ja sagen“ mit **Teilen-Knopf** (WhatsApp/Nachricht an Eltern) statt optionalem Feld; bis dahin ein klar benannter Ohne-KI-Weg (Lernkarten selbst schreiben, vorhandene Fächer, Probier's-gleich-Aufgaben). Status „Warte auf Eltern“ auf Heute ganz oben |
| Cookie-Banner | 74 Wörter, verdeckt Held auf Handy | Abbruch im 1. Screen | kurze Leiste |

---

## 6 Hypothesen – bestätigt oder widerlegt

| # | Hypothese | Urteil | Beleg |
|---|---|---|---|
| 1 | Das Dashboard zeigt neuen Nutzern zu viele Funktionen. | **Bestätigt.** | Heute (frisch): Willkommensfenster + Wochenziel + „Erste Schritte“ (4) + Tutor-Box mit 3 Chips + Als Nächstes + Weiterlernen + Üben (3) + auf Handy „Prepped als App“ = 8 Blöcke, 19 klickbare Ziele (Desktop) (`leer-heute.png`, `leer-heute-handy-full.png`). Menü „Lernen ▾“ 12 Einträge, „Gruppen ▾“ 5, `/uebungen` 11 Kacheln (7 BETA), Tour-Schritt 5 nennt 16 neue Funktionen (rundgang.md §1.1, §5.2, §5.3). 94 Schalter in `lib/schalter.ts`. Einschränkung: Solange das Willkommensfenster offen ist, sieht der Nutzer nur 3 Optionen – das Fenster schützt, aber nur einmal. |
| 2 | Der wichtigste nächste Schritt ist nicht offensichtlich genug. | **Teilweise bestätigt.** | Im Fenster ist er offensichtlich („Ja, erste Seite bauen“, dunkel hervorgehoben, `s1-09…png`). Danach nicht: (a) Fehler ohne Link im Upload (`s1-12…`), (b) auf Heute ist **„Klasse beitreten – Code eingeben“** die einzige lime Karte (`leer-heute.png`), obwohl Selbstlerner keinen Code haben, (c) „Mitschrift hochladen“ führt auf `/mitschriften` statt auf den Bau (`components/ErsteSchritte.tsx:26`), (d) nach dem Bau zeigt Heute „Weitermachen“ für eine fertige Seite und keinen Link zur Seite (`s1-25…`). |
| 3 | Die Registrierung verlangt zu früh zu viele Informationen. | **Bestätigt.** | 5 Pflichtfelder + 2 Pflichtangaben Schritt 2 (davon 1 überflüssiger Pflicht-Haken) + 6-stelliger Code = 7 Klicks, 11 Eingaben vor dem ersten Inhalt [gem., rundgang.md §2.1]. 2 von 10 Angaben sind für den ersten Nutzen nötig (§4.3). Nachname und Benutzername dienen Lehrkraft-/Gruppen-Funktionen, die ein Selbstlerner am Tag 1 nicht nutzt. |
| 4 | Der Nutzer muss zuerst die Produktstruktur verstehen. | **Im Assistenten widerlegt, außerhalb bestätigt.** | Der Assistent braucht kein Strukturwissen (Fach → Stoff → Wofür → Bau). Außerhalb schon: drei Upload-Wege mit verschiedenen Ergebnissen (`+ Hochladen` = Lernseiten, `/mitschriften` = nur Datei teilen, Tutor-Foto = Chat), „Gruppe, Klasse, Kurs – was ist was?“ braucht eine eigene Erklärung (`leer-gruppen`), Einwilligung „im Tutor“ für Funktionen, die nichts mit dem Tutor zu tun haben (Upload, Probe-Matura, Schritt für Schritt). Die Tour erklärt Struktur (12 Schritte), statt Nutzen zu liefern. |
| 5 | Zu viele Optionen verhindern den unmittelbaren Lernbeginn. | **Teilweise bestätigt – die Hauptursache ist eine andere.** | Im Assistenten sind die Optionen angemessen (je Schritt 1 Entscheidung). Den Lernbeginn verhindern vor allem (a) der Einwilligungsfehler (10 Zusatzklicks, Neustart bei 1/5), (b) die Bauzeit (Minuten, §4.4). Auf `/hochladen` (dem Weg nach „Später“) gibt es dagegen ≈ 10 Steuerelemente vor dem Knopf (Ziel, Wofür, Prüfungs-Haken, Rechte-Haken, Dateien, Text, Hinweis, „Ohne Rückfragen“-Haken; `s2-02-hochladen-formular.png`) – dort stimmt die Hypothese voll. |
| 6 | Der zentrale USP wird erklärt, aber zu spät erlebbar. | **Bestätigt – stärkste Hypothese.** | Landing erklärt ihn in Sekunde 3–10 (Unterzeile). Erlebbar frühestens nach Registrierung (7 Klicks) + Assistent + Bau: real ≥ 6 min [gesch.]. „Probier's gleich“ nutzt fremden Mathe-Stoff (`probier-texte.ts`), die Demo hat Hochladen aus (`s3-13-demo-hochladen-handy.png`). Ohne Konto kann man den USP **gar nicht** erleben. ChatGPT, Gemini u. a. liefern Foto → Quiz in einem Chatfenster (research/wettbewerb.md Z. 175, 204) – dort ist Time to Value Sekunden. |
| 7 | Schrittweise Einführung der Funktionen würde die App deutlich einfacher machen. | **Bestätigt, mit Bedingung.** | Die Mittel sind schon da: Schalter (`lib/schalter.ts`, 94), Rollen- und Zustandsabfragen auf Heute, Seiten-Touren. Die Tour zeigt am Tag 1 16 Neuheiten; das ist das Gegenteil. Bedingung: nicht nach Zeit freischalten, sondern nach Ereignis (erste Seite fertig → Lernkarten; erster Fehler → Fehlerheft; Prüfung eingetragen → Probeschularbeit/Lernplan; Klasse beigetreten → Abgaben/Kurse). Und: Freischalten darf keine Funktion verstecken, die jemand gezielt sucht (Suche bleibt vollständig). „Deutlich“ ist ohne Nutzertest nicht messbar. |

---

## 7 Vier Onboarding-Varianten

Gemeinsame Annahmen: Zielnutzer 14–18, Handy zuerst, „Test/Schularbeit bald“. Alle Varianten beheben den Einwilligungsfehler. Dateinamen „existiert“ = im Repo vorhanden.

### 7.1 Variante A – Radikale Einfachheit

Idee: Ein Weg, ein Knopf je Screen. Alles, was nicht zur ersten Seite führt, ist bis dahin unsichtbar.

**A1 Landing-Held**
```
┌──────────────────────────────────┐
│ prepped                 Anmelden │
│                                  │
│ Schularbeit am Freitag?          │
│ Passt.                           │
│                                  │
│ Foto vom Heft rein.              │
│ Fragen zum Üben raus.            │
│                                  │
│ [ 📷 Foto vom Heft machen  → ]   │
│                                  │
│ Gratis. Kein Abo.                │
│ ─────────────────────────────    │
│ (Bühne: Foto → Frage → ✓)        │
└──────────────────────────────────┘
```
- Headline: „Schularbeit am Freitag? Passt.“ · Unterzeile: „Foto vom Heft rein. Fragen zum Üben raus.“
- Button: „📷 Foto vom Heft machen →“ · Link: „Anmelden“
- Versteckt: Schulsuche (→ „Für Schulen“), Demo-Link, Startphase-Etikett (→ Preisblock), Menü auf Handy auf Burger.
- Aktion: 1 Klick. Übergang: → A2. Dauer: 10–20 s.

**A2 Konto**
```
┌──────────────────────────────────┐
│ ← Zurück                 1 von 3 │
│                                  │
│ Wohin sollen wir deine           │
│ Seiten schicken?                 │
│                                  │
│ [ E-Mail-Adresse            ]    │
│                                  │
│ [        Weiter        → ]       │
│                                  │
│ ── oder ──                       │
│ [ Mit Google weiter ]            │
│ [ Mit Apple weiter  ]            │
│                                  │
│ Schon ein Konto? Anmelden        │
└──────────────────────────────────┘
```
- Headline: „Wohin sollen wir deine Seiten schicken?“ · Button: „Weiter →“
- Versteckt: Vorname, Nachname, Benutzername, Passwort, Schule, Codes.
- 1 Feld, 1 Klick. Dauer 15–25 s.

**A3 Einverständnis**
```
┌──────────────────────────────────┐
│                          2 von 3 │
│ Kurz das Wichtige                │
│                                  │
│ ( ) Ich bin 14 oder älter        │
│ ( ) Ich bin jünger als 14        │
│                                  │
│ Deine Fotos gehen an eine KI     │
│ (Claude von Anthropic, USA).     │
│ Nur Schulstoff, keine Gesichter. │
│ Die KI kann Fehler machen.       │
│ ▸ Alles genau lesen              │
│                                  │
│ [ Einverstanden – los → ]        │
│ Mit „Einverstanden“ akzeptierst  │
│ du Nutzungsbedingungen.          │
└──────────────────────────────────┘
```
- Headline: „Kurz das Wichtige“ · Button: „Einverstanden – los →“
- Enthält: Altersfrage, KI-Einwilligung (Kurz + Volltext aufklappbar), Rechte an Unterlagen, Hinweis Statistik als Link.
- Unter 14 → eigener Screen A3u: „Fast geschafft. Deine Eltern müssen kurz Ja sagen.“ Button „An Mama/Papa schicken“ (Teilen-Menü), Link „Mail-Adresse eintippen“.
- 2 Klicks, Dauer 10–20 s.

**A4 Kamera / Upload**
```
┌──────────────────────────────────┐
│                          3 von 3 │
│ Foto vom Heft                    │
│ 1–3 Seiten, gerade und hell.     │
│                                  │
│ ┌──────────────────────────────┐ │
│ │         [ Kamera ]           │ │
│ └──────────────────────────────┘ │
│ ✓ IMG_1.jpg   ✓ IMG_2.jpg        │
│                                  │
│ [ Fertig – Seite bauen → ]       │
│ Aus Datei · Text einfügen        │
└──────────────────────────────────┘
```
- Headline: „Foto vom Heft“ · Button: „Fertig – Seite bauen →“
- Versteckt: Fach (KI erkennt), Wofür, Hinweis an die KI, „Ohne Rückfragen“.
- 2–4 Klicks. Dauer 15–30 s.

**A5 Bau + erste Seite**
```
┌──────────────────────────────────┐
│ Deine Seite entsteht …           │
│ ✓ Stoff gelesen: Biologie, Zelle │
│ ◌ Seite schreiben (≈ 4 min)      │
│                                  │
│ Wann ist die Prüfung? (freiwillig)│
│ [Test][Schularbeit][Keine]  [Datum]│
│                                  │
│ Wir schicken dir eine Mail,      │
│ wenn sie fertig ist.             │
│ [ Zu meiner Startseite ]         │
└──────────────────────────────────┘
```
- Headline: „Deine Seite entsteht …“ · Button: „Zu meiner Startseite“
- Erstes Erfolgserlebnis: **erst wenn die Seite fertig ist** (4–8 min) – Schwäche von A.
- Klicks gesamt bis Bau: **6–8**. Bis zur ersten Frage: + Seite öffnen + Antwort = **8–10**. Dauer bis erste Frage: **5–9 min** [gesch.].

**Vorteile:** wenig Bauaufwand, ehrlich, sofort messbar; halbiert die Klicks.
**Nachteile:** Wartezeit bleibt; „Erfolg“ erst nach Minuten; ohne Quiz-Pflicht in der Stoff-Vorlage evtl. keine Frage.
**Technik:** `app/Landing.tsx` + `app/landing-texte.ts` (CTA, Schulsuche raus), `app/registrieren/RegistrierenFormular.tsx` + `aktionen.ts` (Felder optional/abgeleitet: Benutzername aus E-Mail, Name optional, Passwort optional – Passwortlos-Login gibt es schon), `app/registrieren/bestaetigen` (nach hinten), neue Einverständnis-Komponente nutzt `kiEinwilligungErteilen` (`lib/einwilligung.ts`) bzw. `ersteSeiteKiZustimmen` (`app/erste-seite/aktionen.ts`), Assistent `app/erste-seite/Assistent.tsx` (Fach-Schritt default „KI erkennt“, Einwilligung vor Upload). Aufwand **M**.

### 7.2 Variante B – Product-Led vor der Registrierung

Idee: Foto hochladen **ohne Konto**, Ergebnis sehen, dann speichern = registrieren.

**B1 Landing**
```
┌──────────────────────────────────┐
│ Schularbeit am Freitag? Passt.   │
│                                  │
│ Probier's mit deinem Heft –      │
│ ohne Anmeldung.                  │
│                                  │
│ ( ) Ich bin 14 oder älter        │
│ [ 📷 Foto hochladen → ]          │
│ Deine Fotos gehen an eine KI     │
│ (Anthropic, USA). ▸ Mehr         │
└──────────────────────────────────┘
```
- Headline wie heute · Unterzeile: „Probier's mit deinem Heft – ohne Anmeldung.“ · Button: „📷 Foto hochladen →“
- Altersfrage + KI-Hinweis **vor** dem Upload (Pflicht, weil die Datei sofort an die KI geht). Unter 14 → „Frag deine Eltern“ + Beispiel ohne Upload.
- 2 Klicks.

**B2 Vorschau-Ergebnis (anonym)**
```
┌──────────────────────────────────┐
│ Aus deinem Foto: Biologie · Zelle│
│                                  │
│ Frage 1 von 3                    │
│ Was ist die Aufgabe der          │
│ Mitochondrien?                   │
│ [A] Fotosynthese                 │
│ [B] Zellatmung / Energie         │
│ [C] Zellteilung                  │
└──────────────────────────────────┘
```
- Headline: „Aus deinem Foto: [Fach] · [Thema]“ · Buttons: Antworten
- Erstes Erfolgserlebnis **vor** der Registrierung, ≈ 40–70 s ab Landing [gesch.].

**B3 Speichern-Wand**
```
┌──────────────────────────────────┐
│ 2 von 3 richtig. 💪              │
│                                  │
│ Soll ich dir daraus eine ganze   │
│ Lernseite + 20 Lernkarten bauen? │
│                                  │
│ [ E-Mail-Adresse            ]    │
│ [ Ja, speichern & bauen → ]      │
│ Ohne Konto ist alles in 1 Std weg│
└──────────────────────────────────┘
```
- Headline: „Soll ich dir daraus eine ganze Lernseite bauen?“ · Button: „Ja, speichern & bauen →“
- Klicks bis erste Frage: **3**; bis Konto: **5**.

**Vorteile:** kürzeste Time to Value; Registrierung kommt nach dem Beweis; stärkster Hebel für Social-Traffic.
**Nachteile:** Anonyme KI-Kosten und Missbrauch (Fotos von Personen, Nicht-Schulstoff, Massen-Uploads) – braucht Bot-Schutz, IP-/Geräte-Limits, die die Vorprüfung schon teilweise abdeckt; anonyme Uploads Minderjähriger ohne Konto → Einwilligung muss trotzdem dokumentiert werden (Session-Protokoll); Daten müssen nach Ablauf sicher gelöscht werden. Unter 14 kann ohne Eltern gar nichts hochladen – der Weg ist für die Hälfte der Unterstufe zu.
**Technik:** Neu: anonyme Sitzung (die Demo hat schon eine 2-Stunden-Wegwerf-Sitzung: `/demo`, Schalter `demo`, Löschung nach 2 h – als Muster), neue Upload-Route ohne Login (heute verlangt `app/api/material/hochladen/route.ts` Login), Kontingent je IP/Gerät (Rate-Limits existieren), Übernahme ins Konto bei Registrierung. Aufwand **L**. Rechtsprüfung nötig.

### 7.3 Variante C – Personalisierter Einstieg über das Lernziel

Idee: Zuerst „Was steht an?“, dann gezielt Stoff anfordern, dann Plan bis zum Termin.

**C1 Ziel**
```
┌──────────────────────────────────┐
│ Was steht als Nächstes an?       │
│                                  │
│ [ 📝 Schularbeit ]  [ ✏️ Test ]  │
│ [ 🎓 Matura ]   [ 🔁 Wiederholen]│
│                                  │
│ Wann?  [ Morgen ][ diese Woche ] │
│        [ Datum wählen ]          │
└──────────────────────────────────┘
```
- Headline: „Was steht als Nächstes an?“ · Buttons: „Schularbeit“, „Test“, „Matura“, „Wiederholen“, „Morgen“, „Diese Woche“, „Datum wählen“.
- 2 Klicks. Dauer 5–10 s.

**C2 Fach + Stoff**
```
┌──────────────────────────────────┐
│ Bio-Test morgen. Was kommt dran? │
│                                  │
│ [ 📷 Heftseiten fotografieren ]  │
│ [ Arbeitsblatt / PDF ]           │
│ [ Ich weiß nur das Thema … ]     │
└──────────────────────────────────┘
```
- Headline: „[Art] [wann]. Was kommt dran?“ · Fach erkennt die KI aus dem Foto oder aus dem Thema.
- „Ich weiß nur das Thema …“ → Textfeld → Übungsset aus Thema (`lib/uebungen.ts`, `/uebungen/neu`) ohne Upload – der vom alten Audit empfohlene Selbstlerner-Pfad.

**C3 Plan**
```
┌──────────────────────────────────┐
│ Dein Plan bis morgen             │
│ Heute Abend (25 min)             │
│  ☐ 5 Fragen zu „Zelle“   5 min   │
│  ☐ Lernseite lesen      10 min   │
│  ☐ 20 Lernkarten        10 min   │
│ Morgen früh: Kurz-Wiederholung   │
│ [ Mit Frage 1 anfangen → ]       │
└──────────────────────────────────┘
```
- Headline: „Dein Plan bis [Termin]“ · Button: „Mit Frage 1 anfangen →“
- Klicks bis erste Frage: **6–8** (+ Registrierung wie A: +4). Dauer: abhängig von Bauzeit, mit Blitz-Check (D) 1–2 min, sonst 5–9 min.

**Vorteile:** Trifft das reale Motiv („Test morgen“); füllt Countdown, Checkliste, Lernplan, Erinnerungen 7/3/1 sofort – beste Wiederkehr-Mechanik; nutzt den eigentlichen Differenzierer (Schularbeits-Kontext).
**Nachteile:** Fragen vor dem Nutzen (2 Screens ohne Ergebnis); Matura und „Wiederholen“ brauchen andere Wege; Lernplan heute nur bei eingetragener Prüfung mit Themen (`/uebungen/dranbleiben`).
**Technik:** Bausteine existieren: Wofür-Schritt + Datum im Assistenten (`app/erste-seite/Assistent.tsx`, `pruefungNeu`), `/pruefungen/eintragen`, Lernplan (`/uebungen/dranbleiben`), „Dein Plan für 25 Minuten“ auf Heute (rundgang.md §7, `lib/start.ts`). Neu: Ziel-Screen vor dem Assistenten, Plan-Screen nach dem Bau. Aufwand **M**. Bug vorher fixen: Prüfung ohne Fach bricht ab, Fächerliste ohne Geschichte (rundgang.md §3 #10–13).

### 7.4 Variante D (eigene) – „Erst abfragen, dann bauen“ (Blitz-Check)

Idee: Die Reihenfolge umdrehen. Statt „Seite bauen → lesen → irgendwann üben“ kommt **zuerst ein schneller Selbsttest aus dem eigenen Foto** (3 Fragen, kleines schnelles Modell, Ziel < 20 s). Was falsch ist, bestimmt, worauf die große Seite den Schwerpunkt legt. Das ist lernwissenschaftlich der Testeffekt (Abrufen vor dem Lesen), liefert den USP in unter einer Minute und überbrückt die Bauzeit mit Lernen statt mit Tipps. Kein Wettbewerber in research/wettbewerb.md positioniert „zuerst abgefragt werden“ als Einstieg [Beobachtung: dort nicht genannt].

**D1 Landing (wie A1, Text angepasst)**
```
┌──────────────────────────────────┐
│ Schularbeit am Freitag? Passt.   │
│                                  │
│ Foto vom Heft. 3 Fragen in       │
│ 20 Sekunden. Dann weißt du,      │
│ was noch fehlt.                  │
│                                  │
│ [ 📷 Mich abfragen → ]           │
│ Gratis · ab 14 · Kein Abo        │
└──────────────────────────────────┘
```
- Headline: „Schularbeit am Freitag? Passt.“ · Unterzeile: „Foto vom Heft. 3 Fragen in 20 Sekunden. Dann weißt du, was noch fehlt.“ · Button: „📷 Mich abfragen →“
- „Probier's gleich“ bleibt darunter als Beispiel („So sieht's aus“), mit Fach-Chips.

**D2 Konto** = A2 (1 Feld). **D3 Einverständnis** = A3.

**D4 Foto**
```
┌──────────────────────────────────┐
│ Foto von dem, was drankommt      │
│ [        Kamera        ]         │
│ ✓ 1 Foto                         │
│ [ Abfragen → ]  + noch ein Foto  │
└──────────────────────────────────┘
```
- Headline: „Foto von dem, was drankommt“ · Button: „Abfragen →“ · Link „+ noch ein Foto“

**D5 Blitz-Check**
```
┌──────────────────────────────────┐
│ Bio · Zelle (aus deinem Foto)  1/3│
│                                  │
│ Wo läuft die Zellatmung ab?      │
│ [ Zellkern     ]                 │
│ [ Mitochondrien]                 │
│ [ Ribosomen    ]                 │
│                                  │
│ ◌ Im Hintergrund: deine ganze    │
│   Lernseite (≈ 5 min)            │
└──────────────────────────────────┘
```
- Headline: „[Fach] · [Thema] (aus deinem Foto)“ · Antwortknöpfe; nach Antwort: „Richtig – steht so in deinem Heft: ‚…'“ (Zitat aus dem Foto = Beweis, dass es **sein** Stoff ist) · Button „Nächste“.
- Erstes Erfolgserlebnis: **Frage 1 beantwortet, ≈ 60–90 s nach Registrierungsstart** [gesch.].

**D6 Auswertung + Übergang**
```
┌──────────────────────────────────┐
│ 2 von 3 ✓                        │
│ Wackelt noch: Fotosynthese       │
│                                  │
│ Deine Seite legt den Schwerpunkt │
│ darauf. Fertig in ≈ 4 min –      │
│ wir sagen dir Bescheid.          │
│                                  │
│ Wann ist der Test?               │
│ [Morgen][Diese Woche][Später]    │
│ [ OK, bis gleich ]               │
└──────────────────────────────────┘
```
- Headline: „2 von 3 ✓ – Wackelt noch: [Thema]“ · Buttons: „Morgen“, „Diese Woche“, „Später“, „OK, bis gleich“
- Nebenbei füllt das Datum Countdown + Prüfung (wie C). Danach E-Mail-Bestätigung per Code nachholen („Damit wir dir Bescheid sagen können: Code aus der Mail“).

**Klicks bis erste Frage:** 1 (Landing) + 1 (E-Mail-Weiter) + 2 (Einverständnis) + 2 (Kamera, Abfragen) + 1 (Antwort) = **7**. **Dauer:** 60–110 s ab Landing [gesch.], davon 10–20 s KI-Wartezeit [Annahme, kleines Modell].

**Vorteile:** Erlebter USP in < 2 min; garantierte erste Frage (nicht vom Seitenbau abhängig); Wartezeit wird Lernzeit; Fehler aus dem Blitz-Check füllen sofort das Fehlerheft (Wiederkehr-Anker „1 Fehler im Training“, rundgang.md §7); gibt der großen Seite einen besseren Auftrag; billig (kleines Modell, 1 Foto).
**Nachteile:** Neue KI-Strecke mit eigener Qualitätsfrage (Fragen aus unleserlichem Foto, falsche Lösung als „richtig“ → genau im ersten Moment) – braucht „Frage falsch? melden“ und konservative Prompt-Regel „nur Fragen, deren Antwort wörtlich im Foto steht“; zusätzliche Kosten je neuem Nutzer; zwei KI-Aufrufe auf dasselbe Foto.
**Technik:** Existiert: Tutor mit Foto und Haiku-Modell (`lib/tutor.ts:76–83`), Quiz-Baustein und Auswertung („Kurz-Check“, `lib/baukasten/vorlagen.ts:49`, Rendering auf `/hochladen/vorschau`), Fehlerheft-Eintrag aus Übungen (`lib/uebungen.ts` → Fehlerheft), Vorprüfung (`lib/vorpruefung.ts`), Assistent-Rahmen (`app/erste-seite/*`), Prüfung aus dem Assistenten (`pruefungNeu`). Neu: eine Server-Aktion „Blitz-Check“ (1 Foto → 3 Quiz-Fragen, Structured Output, direkter Aufruf **nicht über die Warteschlange**), Übergabe der falschen Themen als `hinweis` an `selbstStartenAktion` (das Feld `hinweis` gibt es, `app/erste-seite/aktionen.ts`), Benachrichtigung „Seite fertig“ (Mail existiert als Infrastruktur). Aufwand **M** (≈ 1 Woche [gesch.]).

### 7.5 Vergleich

| | A Einfachheit | B vor Registrierung | C Lernziel | **D Blitz-Check** |
|---|---|---|---|---|
| Klicks bis erste eigene Frage | 8–10 | **3** (vor Konto) | 10–12 | **7** |
| Zeit bis erste eigene Frage [gesch.] | 5–9 min | 40–70 s | 1–2 min (mit D) / 5–9 min | **60–110 s** |
| Erste Frage garantiert | nein (Vorlage) | ja | nein | **ja** |
| Rechtlich | einfach | **schwierig** (anonym, Minderjährige) | einfach | einfach |
| Missbrauch/Kosten | gering | **hoch** | gering | mittel |
| Wiederkehr-Mechanik | schwach | schwach | **stark** (Termin) | stark (Fehler + Termin) |
| Aufwand | M | L | M | M |
| Nutzt vorhandenen Code | viel | wenig | viel | viel |

### 7.6 Empfehlung

**D, gebaut auf A (Registrierung + Einverständnis) und mit dem Termin-Teil aus C (D6).** Begründung:
1. Der Kern-USP („dein Stoff“) ist nur glaubwürdig, wenn man ihn erlebt; D macht das in ≈ 1 Minute und mit Zitat aus dem eigenen Heft – das kann „Probier's gleich“ nicht und die Demo auch nicht.
2. D entkoppelt den ersten Erfolg von der langen Opus-Warteschlange (`stoff_bau` gleichzeitig 1). Die Warteschlange bleibt, aber niemand wartet mehr untätig darauf.
3. B bringt die kürzeste Zeit, aber das Risiko (anonyme Uploads Minderjähriger an einen US-Anbieter, Kosten ohne Konto) ist für ein Solo-Projekt nicht tragbar. B erst, wenn D Zahlen liefert.
4. C allein stellt Fragen vor den Nutzen. Als zweiter Schritt (D6) holt C dagegen den Termin, wenn der Nutzer schon motiviert ist.
5. Erfolgskriterium vor dem Bau festlegen: Anteil neuer Konten mit ≥ 1 beantworteter Frage in den ersten 10 Minuten; Tag-2-Rückkehr. Ohne diese Messung bleibt jede Variante eine Meinung.

---

## 8 Maßnahmen (Tabelle)

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Prio | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| ONB-01 | Assistent „Deine erste Seite“, Upload | KI-Einwilligung wird im Upload (Schritt 2) verlangt, im Assistenten aber erst in Schritt 3 angeboten → 403 je Datei, kein Link | `s1-12…png`; `route.ts:29–30`; `selbst-bauen.ts:59–60`; `Assistent.tsx:162–165, 351–360` | 100 % der neuen Nutzer ≥ 14 auf dem Hauptweg; +10 Klicks, Neustart bei 1/5 | Einwilligungs-Block (Kurztext + Volltext, `ersteSeiteKiZustimmen`) in Schritt 2 **vor** den Dateiwähler; Dateiwähler erst danach aktiv | Aktivierung des Hauptwegs überhaupt erst möglich | S | **P0** | `app/erste-seite/Assistent.tsx`, `texte.ts`, `aktionen.ts` |
| ONB-02 | Alle Meldungen „Bitte stimme zuerst im Tutor …“ | Einwilligung nur „im Tutor“, Meldung ohne Link, auch bei Probe-Matura | `lib/einwilligung.ts:16`; rundgang.md §5.3 | Sackgassen | Eigene Seite `/ki-einverstaendnis?weiter=…` mit Rücksprung; Meldung immer mit Link „Jetzt zustimmen“ | weniger Abbrüche | S | **P0** | `lib/einwilligung.ts`, `app/hochladen/page.tsx`, `app/uebungen/probe-matura/*`, `app/uebungen/schritte/*` |
| ONB-03 | Assistent nach Tutor-Umweg | Willkommensfenster kommt wieder, Fach und Fotos vergessen | rundgang.md §2.3 #6–7 | Doppelarbeit | Stand (Fach, hochgeladene IDs) im `erste-seite`-Stand speichern; Rücksprung auf denselben Schritt | – | S | P1 | `lib/erste-seite.ts`, `Assistent.tsx` |
| ONB-04 | Willkommensfenster | „ca. 3 Minuten“ unrealistisch bei Opus, sequentiellem Bau, globaler Warteschlange | `texte.ts:14`; `lib/jobs.ts` `stoff_bau.gleichzeitig: 1`; §4.4 | Erwartungsbruch | Text: „Dauert ein paar Minuten – wir sagen dir Bescheid.“ + echte Zeiten messen | Vertrauen | S | P1 | `app/erste-seite/texte.ts` |
| ONB-05 | Job-Warteschlange | `stoff_bau` plattformweit 1 gleichzeitig; Erst-Bau konkurriert mit allen anderen | `lib/jobs.ts` JOB_ARTEN | Wartezeit wächst linear mit gleichzeitigen Neuanmeldungen (Klassen-Effekt) | Eigene Priorität/Art „erste_seite“ (prio 0) oder `gleichzeitig` ≥ 3; erste Seite mit kleinerem Modell | Aktivierung bei Spitzen | S–M | **P1** | `lib/jobs.ts`, `lib/job-einstellungen.ts`, `lib/stoff-bau.ts` |
| ONB-06 | Erste Seite | Stoff-Vorlage ohne Pflicht-Quiz → erste Frage nicht garantiert | `lib/ki-bau.ts:108–112` | Kein Erfolgserlebnis | Stoff-Vorlage: „am Ende ein Kurz-Check mit 3–5 quiz-Fragen“ (auch im Gratis-Plan) | Kern-Versprechen „Üben“ | S | **P1** | `lib/ki-bau.ts` |
| ONB-07 | Blitz-Check (neu) | Erster Erfolg hängt an Minuten-Bau | §4.4, §7.4 | TTFS 7–13 min | Variante D: 3 Fragen aus 1 Foto, kleines Modell, direkt; Fehler → Fehlerheft; Schwerpunkt an Seitenbau | TTFS ≈ 1–2 min | M | **P1** | neu `app/erste-seite/blitz.ts`; `lib/tutor.ts`, `lib/uebungen.ts`, `Assistent.tsx` |
| ONB-08 | Registrierung Schritt 1 | 5 Pflichtfelder, davon 3 für den ersten Nutzen unnötig | §4.3; `RegistrierenFormular.tsx:13` | Abbruch vor dem Wert | Nur E-Mail Pflicht; Benutzername ableiten; Name/Passwort später | höhere Registrierungsquote [Annahme] | M | **P1** | `app/registrieren/RegistrierenFormular.tsx`, `aktionen.ts`, `texte.ts` |
| ONB-09 | Registrierung Schritt 2 | Statistik-Hinweis als Pflicht-Haken | `RegistrierenFormular.tsx:358`; rundgang.md §2.1 #8 | Validierungsfehler, Verwirrung | Haken entfernen, Satz + Link | – | S | P1 | `RegistrierenFormular.tsx`, `aktionen.ts` |
| ONB-10 | Registrierung Schritt 2 | 3 optionale Schul-/Code-Felder sichtbar | `s1-05…png` | Lesezeit, „Muss ich?“ | Hinter „Ich habe einen Code“ | – | S | P2 | `RegistrierenFormular.tsx` |
| ONB-11 | E-Mail-Bestätigung | Code vor dem ersten Wert (App-Wechsel am Handy) | `s1-07…png` | Abbruch beim App-Wechsel [Annahme] | Bestätigung nach dem ersten Erfolg, mit Grenzen für Unbestätigte | – | M | P2 | `app/registrieren/bestaetigen/*`, `lib/selbst-bauen.ts` |
| ONB-12 | Landing, Handy | Cookie-Banner verdeckt H1-Pointe und CTA | `start-handy-fold.png` | Abbruch im 1. Screen | Leiste ≤ 25 % Höhe, 2 Sätze | – | S | **P1** | `components/CookieBanner.tsx` |
| ONB-13 | Landing Held | Schulsuche + Demo konkurrieren mit dem Haupt-CTA | `start-desk-fold.png`; `Landing.tsx:84–103` | Streuung | Schulsuche → „Für Schulen“; Demo-Link → Fußzeile | Fokus | S | P2 | `app/Landing.tsx`, `app/landing-texte.ts` |
| ONB-14 | Landing CTA | „Kostenlos starten“ sagt nichts über die Handlung | `landing-texte.ts` `kostenlosStarten` | – | „📷 Mich abfragen →“ / „Foto vom Heft machen →“ | – | S | P2 | `app/landing-texte.ts` |
| ONB-15 | Probier's gleich | fremder Mathe-Stoff, auf Handy erst bei ≈ 1 350 px | `probier-texte.ts`; `start-handy-full.png` | USP nicht erlebt | Fach-Chips (Mathe/Bio/Englisch) + Satz „Gleich mit deinem Heft →“; auf Handy direkt unter den Held | – | S | P2 | `components/oeffentlich/ProbierGleich.tsx`, `probier-texte.ts`, `Landing.tsx` |
| ONB-16 | Heute nach Bau | Karte „Deine erste Seite – in ein paar Minuten“ bleibt; Seite nicht verlinkt; „Erste Übung“ nicht abgehakt | `s1-25…png`; rundgang.md §2.4 | kein Rückweg zum eigenen Stoff | Karte → „Deine Seite ‚Zelle' ist fertig · 5 Fragen üben →“; Vorschau-Aufrufe zählen für Weiterlernen und Erste Schritte | **Tag-2-Rückkehr** | S | **P1** | `app/Heute.tsx`, `lib/start.ts`, `lib/erste-seite.ts`, `components/ErsteSchritte.tsx` |
| ONB-17 | Erste Schritte | „Klasse beitreten“ ist die einzige lime Karte; „Mitschrift hochladen“ → `/mitschriften` | `leer-heute.png`; `ErsteSchritte.tsx:26` | falscher nächster Schritt | Reihenfolge: 1 „Erste Seite bauen“ (→ `/erste-seite`), 2 „Prüfung eintragen“, 3 „Erste Fragen“, Klasse zuletzt/nur mit Code | – | S | P1 | `components/ErsteSchritte.tsx` |
| ONB-18 | Heute | 3 Onboarding-Systeme (Fenster, Erste Schritte, „Vier kurze Schritte“) | rundgang.md §5.1 | Doppelungen | Ein System: Fenster → danach eine Karte „Nächster Schritt“ | – | S | P2 | `app/Heute.tsx`, `components/ErsteSeiteStart.tsx`, `ErsteSchritte.tsx` |
| ONB-19 | App-Tour | 12/13 Schritte, 16 Neuheiten, kein Upload-Schritt | rundgang.md §5.2 | Struktur statt Nutzen | Auf 4 Schritte kürzen (Heute, Hochladen, Lernen, Tutor), Neuheiten raus, Ende „Erste Seite bauen“ | – | S | P2 | `components/Tour.tsx` + Tour-Texte |
| ONB-20 | Unter 14 | Eltern-Mail optional; kein Startfenster; Kern gesperrt ohne klaren Weg | rundgang.md §2.2 | Sackgasse für Unterstufe | Screen „Eltern fragen“ mit Teilen-Knopf + benannter Ohne-KI-Weg | Aktivierung U14 | M | P1 | `app/registrieren/*`, `lib/eltern.ts`, `app/Heute.tsx` |
| ONB-21 | Fertig-Benachrichtigung | Kein Signal, wenn die Seite fertig ist (außer Heute) | `texte.ts` `bau.weg` | Nutzer kommt nicht zurück | Mail/Push „Deine Seite ist fertig“ | Wiederkehr | S–M | P2 | `lib/stoff-bau.ts` (nach `seitenBauen`), Mail-Vorlagen |
| ONB-22 | Startphase-Datum | Live 30.1.2027 vs. App 31.8.2027 | `start-desk-fold.png`, `leer-heute.png` | Vertrauen | In Produktion abgleichen | – | S | P2 | Admin-Einstellung, `lib/oeffentlich.ts` |
| ONB-23 | Demo | Hochladen 404, Tutor stumm, Lehrkraft-Rundgang – für Selbstlerner kein Beweis | `s3-13…`, `s3-05…` | Enttäuschung | Demo-Link aus dem Held; Demo als Lehrkraft-Werkzeug positionieren | – | S | P3 | `app/Landing.tsx`, `app/demo/*` |
| ONB-24 | Messung | keine Funnel-Daten | KONTEXT.md | Varianten nicht entscheidbar | Ereignisse: Landing-CTA, Konto, Einverständnis, erstes Foto, erste Antwort, Seite fertig, Tag-2 | Entscheidbarkeit | S | **P1** | `lib/messung.ts` |

---

## 9 Reduktion – KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD

| Element | Urteil | Begründung |
|---|---|---|
| H1 „Schularbeit am Freitag? Passt.“ | KEEP | trifft das Motiv, in 3 s verstanden |
| Unterzeile Landing | IMPROVE | konkreter: „3 Fragen in 20 Sekunden“ |
| „Kostenlos starten“ (Held) | IMPROVE | Handlungs-CTA „📷 Mich abfragen →“ |
| Schulsuche im Held | MOVE | nach „Für Schulen“ |
| Demo-Link im Held | MOVE | Fußzeile; Demo zeigt den USP nicht |
| „Probier's gleich“ | IMPROVE | Fach-Chips, auf Handy höher, Übergang zum eigenen Foto |
| Cookie-Banner | IMPROVE | kurz, schmal |
| Startphase-Etikett im Held | MOVE | zum Preisblock; Datum vereinheitlichen |
| Vorname / Nachname / Benutzername / Passwort bei Registrierung | REMOVE (aus Schritt 1) / MOVE | nach dem ersten Erfolg bzw. Klassenbeitritt |
| Statistik-Pflichthaken | REMOVE | Information als Satz |
| Schule, Schul-Code, Klassen-Code | HIDE | hinter „Ich habe einen Code“ |
| Altersfrage + KI-Einwilligung + Rechte-Haken | MERGE | ein Einverständnis-Screen vor dem ersten Foto |
| E-Mail-Code | MOVE | nach dem ersten Erfolg |
| Willkommensfenster | KEEP | einzige Hauptaktion, gut gemacht |
| Assistent Fach-Schritt | REMOVE (Standard „KI erkennt“) | Fach steht im Foto |
| Assistent Wofür-Schritt | MOVE | nach dem Blitz-Check (D6) |
| „Während du wartest“-Tipps | REMOVE | durch Blitz-Check ersetzen |
| App-Tour 12/13 Schritte | IMPROVE | 4 Schritte, Ende „Erste Seite bauen“ |
| Tour-Schritt „Neu dabei“ (16 Punkte) | REMOVE | gehört in Changelog/Postfach |
| „Erste Schritte“ (4 Karten) | MERGE | mit Willkommensfenster zu einer „Nächster Schritt“-Karte |
| „Klasse beitreten“ als Hauptkarte | MOVE | nur hervorheben, wenn Code-Link genutzt |
| „Mitschrift hochladen“ → `/mitschriften` | IMPROVE | auf den Bau zeigen; `/mitschriften` ist halber-Preis-Stapel (Minuten bis Stunden) |
| Wochenziel am Tag 1 | HIDE | bis zum ersten Lerntag |
| Übungen-Kacheln (11, 7 BETA) | HIDE | freischalten nach Ereignis |
| Blitz-Check | ADD | Variante D |
| Mail „Deine Seite ist fertig“ | ADD | Wiederkehr |
| Google/Apple-Anmeldung | ADD (prüfen) | 1 Klick statt 5 Felder |

---

## 10 Meine 5 wichtigsten Punkte

1. **P0 – Einwilligungs-Reihenfolge im Assistenten fixen (ONB-01/02).** Der Hauptweg zur ersten Seite scheitert heute für jeden neuen Nutzer ab 14 mit einem Fehler ohne Link. Ein Tag Arbeit, größter Effekt im ganzen Onboarding.
2. **Der erste Erfolg darf nicht am Opus-Bau hängen (ONB-05/06/07).** Plattformweit ein Bau gleichzeitig, Seiten nacheinander, keine Quiz-Pflicht: Time to First Success real 7–13 min [gesch.], nicht garantiert. Blitz-Check (Variante D) bringt die erste eigene Frage auf ≈ 1 Minute.
3. **Registrierung auf E-Mail + ein Einverständnis-Screen reduzieren (ONB-08/09/11).** 2 von 10 Angaben sind für den ersten Nutzen nötig. Name, Benutzername, Passwort und Schule nach dem ersten Erfolg.
4. **Heute nach dem ersten Bau muss auf die eigene Seite zeigen (ONB-16/17/21).** „Morgen Bio-Test – deine Seite ist fertig – 5 Fragen →“ ist der Grund, heute Abend wiederzukommen. Heute zeigt stattdessen „In ein paar Minuten …“ und „Klasse beitreten“.
5. **Die Landingpage muss den USP erlebbar machen, nicht erklären (ONB-12–15).** Handy: Banner verdeckt die Pointe; Held mit drei konkurrierenden Wegen; „Probier's gleich“ mit fremdem Stoff. Ein CTA, eine Handlung: „📷 Mich abfragen →“.

## 11 Wo ich anderen Experten widersprechen würde (erwartet)

- **Gegen „Lehrkraft und Klasse als einziger Vertriebskanal“ (Audit 4.12., Mod. 3.1) als Begründung, das Selbstlerner-Onboarding zu vernachlässigen.** Auch Schüler aus einer Pilotklasse registrieren sich einzeln, auf dem Handy, abends. Wenn deren erste Minute an einem 403 scheitert, hilft die Lehrkraft nicht. Das Onboarding ist Voraussetzung für jeden Kanal.
- **Gegen Growth-Vorschläge „Ohne Konto hochladen“ (Variante B) als ersten Schritt.** Kürzeste Time to Value, aber anonyme Uploads Minderjähriger an einen US-Anbieter plus KI-Kosten ohne Konto sind für ein Solo-Projekt das falsche Risiko. Erst D messen.
- **Gegen Design-Stimmen, die die bewegte Hero-Bühne und die lange Landingpage verteidigen.** Marke ja, aber 3 s Ladezeit am Desktop, 11–17 Bildschirme Länge und ein Banner über der Pointe kosten den Moment, der zählt.
- **Gegen Datenschutz-Stimmen, die mehr Haken fordern.** Mehr Haken an mehr Stellen ist nicht mehr Schutz; der Statistik-Pflichthaken ist eine Information, und die Kurz-Einwilligung im Assistenten ist inhaltlich dünner als die im Tutor. Besser: **ein** vollständiger, verständlicher Einverständnis-Screen am richtigen Ort.
- **Gegen KI-/Kosten-Stimmen, die für den Erst-Bau das größte Modell verteidigen.** Für den ersten Eindruck zählt Geschwindigkeit mehr als die letzte Qualitätsstufe der Zusammenfassung. Erster Kontakt mit kleinem Modell (Blitz-Check), die große Seite danach.
- **Gegen die Annahme, die App-Tour ersetze Onboarding.** 12–13 Schritte Navigationserklärung ohne einen Schritt zum eigenen Stoff sind Dokumentation, kein Onboarding.
