# Agent 5 – Conversion & Growth Expert

**Product-Audit Prepped, 16.12.2026.** Kennzeichnung: **[Beobachtung]** = gesehen (Screenshot, Live-Text, Rundgang), **[Code]** = im Quellcode gelesen, **[Annahme]** = Hypothese ohne Daten, **[Empfehlung]**. Zeiten: **[gem.]** gemessen im Rundgang, **[gesch.]** geschätzt. Es gibt **keine Nutzungs- und keine Conversion-Daten**. Alle Zahlen zu Raten in diesem Bericht sind entweder Klick-/Feldzählungen oder ausdrücklich als Rechenbeispiel markierte Platzhalter.

---

## 0 Kurzfazit

Prepped hat seit dem 4.12. viel Wachstumsmechanik **eingeschaltet** (Schüler-Upload, Einladungsprogramm, Tagesziel/Serie, Gruppen-Pass stehen jetzt auf „fertig“) und eine **ordentliche, datenschutzsaubere Messbasis** gebaut (PostHog über eigenen Proxy, Registrier-Trichter, UTM-Kennzeichen, 9 eigene Ereignisse). Das ist echter Fortschritt.

Der Funnel hat aber weiterhin **ein hartes Leck genau an der wichtigsten Stelle**, und die Messung ist an dieser Stelle **blind**:

1. **P0-Aktivierungsblocker:** Der Assistent „Deine erste Seite“ (der Hauptweg nach der Registrierung) fragt die KI-Einwilligung erst in Schritt 3/4 ab, der Datei-Upload in Schritt 2 verlangt sie aber schon. Ergebnis: jede neue Person ≥ 14, die Fotos wählt, bekommt „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ ohne Link, und braucht **10 Umweg-Klicks** (Rundgang 2.3, Schritt 3; Screenshot `s1-12-erste-seite-upload-fehler-ki-zustimmung(-handy).png`; Code `app/erste-seite/Assistent.tsx:150–165` vs. `lib/einwilligung.ts:17`).
2. **Genau dieser Weg wird nicht gemessen:** `app/erste-seite/` enthält kein einziges Nutzungsereignis. Es gibt kein Ereignis für „Upload fehlgeschlagen“, „Bau fertig“, „erste Frage beantwortet“ oder „E-Mail bestätigt“. Das Team würde den Blocker aus PostHog nie erkennen.
3. **Wiederkehr hat für Selbstanmelder:innen keinen Auslöser:** Die Prüfungs-Erinnerungsmail (7/3/1 Tage) gilt nur für Kurs-Prüfungen (`lib/erinnerungen.ts:189–193`, `isNotNull(pruefung.kursId)`). Wer im Assistenten „Test morgen“ einträgt, bekommt keine Mail. Push gibt es nicht. Dieser Befund steht so schon im Audit vom 4.12. (GRO-05) und ist **unverändert**.
4. **Preis-Kommunikation läuft in 45 Tagen gegen eine Wand:** Live steht überall „Startphase: bis 30. Jänner 2027 alles gratis“ (`texte-web/start.txt:9`, `preise.txt:9`). Bezahlen ist aus (`lib/schalter.ts:268`, Vorgabe „aus“), Preise gibt es nicht („Preise für Plus folgen vor Ende der Startphase“). Dazu widersprechen sich die Limits zwischen Startseite, /preise, /konto/plan, /hochladen und Code.
5. **Erster Bildschirm am Handy:** Das Cookie-Banner überdeckt Headline-Ende, Unterzeile und Haupt-CTA; am Desktop liegt es genau über „Kostenlos starten“ im Hero (`shots/web/start-handy-fold.png`, `start-desk-fold.png`). Unverändert seit 4.12.

**Wachstumsurteil:** Das Produkt ist aus Growth-Sicht **nicht mehr „abgeschaltet“, aber noch nicht „dicht“**. Die größten Hebel sind keine neuen Funktionen, sondern 4 kleine Code-Korrekturen (Einwilligung, Erinnerungen, Banner, Tracking) und 1 Kommunikations-Entscheidung (was passiert am 31.1.2027).

---

## 1 Methode und Grenzen

- Öffentliche Seiten: Live-Screenshots `shots/web/*` und Texte `texte-web/*` vom 16.12.2026; Ladezeiten `research/web-messung.json`.
- Angemeldeter Bereich: Rundgang `rundgang.md` (lokale Instanz, gleiche Schalter wie Produktion, KI = Mock). **Achtung:** Lokal stand die Startphase auf der Code-Vorgabe 31.8.2027 (`lib/plaene.ts:42`), live auf 30.1.2027 (Admin-Einstellung). Ich gehe davon aus, dass die App in Produktion überall 30.1.2027 zeigt **[Annahme]**, weil alle Texte aus `startphaseStand()` kommen.
- Code: `/home/user/Prepped` (nur gelesen).
- Messung: `lib/nutzung.ts`, `lib/nutzung-server.ts`, `lib/browser/nutzung.ts`, `components/NutzungMessen.tsx`, `docs/posthog.md`.
- Vergleich: `/mnt/project-files/audit/agents/10-growth-marketing.md` (4.12.).
- Nicht prüfbar: echte KI-Bauzeit, echte Mail-Zustellung, Produktions-Traffic, Anteil unter 14, Consent-Rate.

---

## 2 Was sich seit dem 4.12. verändert hat

| Thema | 4.12. (GRO-…) | heute | Urteil |
|---|---|---|---|
| Schüler-Upload mit KI-Bau | nur Tester (GRO-01) | „fertig“, Assistent „Deine erste Seite“ | **besser** – aber P0-Blocker im Assistenten (s. 5.2) |
| Einladungsprogramm | aus | „fertig“, `/freunde` mit Leiter 1/3/5/10, `/e/<name>` | **besser**, Belohnung aber weiter wertlos bis Ende Gründer-Plus (s. 8) |
| Messung | keine Funnel-/Kanal-Messung (GRO-08) | PostHog EU, Trichter, UTM (`lib/kennzeichen.ts`), 9 Ereignisse | **deutlich besser** – Lücke im Aktivierungsteil (s. 10) |
| Cookie-Auswahl vorangekreuzt | ja (GRO-09) | nein, `{ statistik: false, cache: false }` (`components/CookieBanner.tsx:32`) | **behoben** |
| Demo im Hero | fehlte | „Erst mal ohne Anmeldung ausprobieren“ | **besser** – Demo kann aber Hochladen/Tutor nicht (s. 3.3) |
| Erinnerungen eigene Prüfungen | fehlten (GRO-05) | fehlen weiter | **unverändert** |
| Banner über Hero-CTA | ja (GRO-06) | ja | **unverändert** |
| Social Proof | keiner | keiner | **unverändert** |
| Registrierung | 5 Pflichtfelder + Pflicht-Haken | identisch; Google-Login live sichtbar („oder schneller · Mit Google weiter“, `texte-web/registrieren.txt`) | leicht besser |
| Preis-Kommunikation | „bis 31.8.2027“ | live „bis 30.1.2027“ – Ende rückt **7 Monate näher**, Bezahlen weiter aus | **riskanter** |

---

## 3 Landingpage

### 3.1 CTA-Inventur der Startseite (live, Desktop)

Quelle: `texte-web/start.meta.json` („ctas“) und `app/Landing.tsx` (Ziele). **[Beobachtung/Code]**

| Bereich | Element | Ziel | Zweck |
|---|---|---|---|
| Kopf | Funktionen · So funktioniert's · Preise · Für Schulen · Ratgeber · FAQ | Unterseiten | Info (6) |
| Kopf | Anmelden | /login | Bestand |
| Kopf | **Kostenlos starten** | /registrieren | Conversion 1 |
| Hero | Etikett „Startphase: bis 30. Jänner 2027 alles gratis“ | #preise | Info |
| Hero | **Kostenlos starten** | /registrieren | Conversion 2 |
| Hero | Schulsuche „Schule oder Ort“ + „Finde deine Schule“ | /schulen?q= | B2B/Schule |
| Hero | „Erst mal ohne Anmeldung ausprobieren“ | /demo | Demo 1 |
| Hero | „Probier's gleich“: 3 Antwortknöpfe zu (x+3)² | auf der Seite | Mikro-Interaktion |
| Video | „▶ Video abspielen“ (`/bilder/video/prepped-in-28-sekunden.mp4`) | auf der Seite | Erklären |
| Schulen | „Für Schulen“ | /fuer-schulen | B2B |
| Preise | **Kostenlos starten** (Gratis) | /registrieren | Conversion 3 |
| Preise | **Plus gratis nutzen** (Plus) | /registrieren | Conversion 4 (gleiches Ziel!) |
| Ratgeber | 3 Artikelkarten, 6 Fach-Links, „Alle 22 Artikel“ | /ratgeber/… | SEO/Inhalt (10) |
| FAQ | 6 aufklappbare Fragen | auf der Seite | Einwände |
| Schluss | **Kostenlos starten** · „Ohne Anmeldung ausprobieren“ | /registrieren, /demo | Conversion 5, Demo 2 |
| Startleiste (klebt unten, sobald Hero-CTA weg ist) | **Kostenlos starten** | /registrieren | Conversion 6 (ersetzt dann den Kopf-CTA, `components/oeffentlich/StartLeiste.tsx:44`) |
| Fuß | 20 Links (Produkt 5, Für wen 3, Hilfe 3, Über 3, Rechtliches 4, Sprache 2) | diverse | Navigation |
| Cookie-Banner | Alle erlauben · Nur nötige · Auswählen · Mehr dazu | – | Pflicht |

**Summe:** rund **55 klickbare Elemente**, davon **6 Registrier-CTAs** (alle → `/registrieren`, alle ohne Herkunftsmerkmal), **3 Demo-Wege**, **4 Schul-Wege** (Kopf, Hero-Suche, Schulen-Abschnitt, Fuß „Schulen“).

Befunde:
- **[Beobachtung]** Im Hero konkurrieren **vier** Wege: Registrieren, Schulsuche, Demo, Probier-Aufgabe. Die Schulsuche ist für die Kernzielgruppe (Schüler:in ohne Schul-Einbindung) ein Nebenweg, bekommt aber das prominenteste Eingabefeld der Seite.
- **[Code]** „Plus gratis nutzen“ und „Kostenlos starten“ führen auf dieselbe URL ohne Parameter. Der Preisbereich unterscheidet also nichts, und die Messung kann nicht sehen, welcher Knopf gewirkt hat.
- **[Code]** Autocapture läuft mit `mask_all_text: true` und `mask_all_element_attributes: true` (`components/NutzungMessen.tsx:112–115`). Datenschutzrichtig – aber die 6 Registrier-CTAs sind in PostHog dadurch praktisch **nicht unterscheidbar** **[Annahme: ohne Text und Attribute bleibt nur die Element-Position]**. Ein eigenes Ereignis `cta_geklickt {ort}` fehlt.
- **[Beobachtung]** Die „Probier's gleich“-Aufgabe ist eine generische Mathe-Aufgabe. Sie zeigt nicht den USP („aus **deinem** Foto“), sondern das, was jede Quiz-App kann.

### 3.2 Erster Bildschirm und Cookie-Banner (Handy!)

**[Beobachtung]** `shots/web/start-handy-fold.png` (iPhone 13, 390×664 sichtbarer Bereich): Sichtbar bleiben Logo, Menü, Farbmodus, Kopf-CTA „Kostenlos starten“, Etikett „Startphase …“, „Schularbeit am Freitag?“. Das Banner (≈ 340 px hoch) überdeckt „Passt.“, die Unterzeile mit dem Nutzenversprechen „Mach ein Foto vom Stoff …“, den Hero-CTA, die Schulsuche und den Demo-Link. Gleiches Bild auf `/registrieren` (`registrieren-handy-fold.png`: Banner liegt über den Formularfeldern) und `/preise` (`preise-handy-fold.png`: Banner über der Unterzeile und beiden CTAs).

**[Beobachtung]** Desktop 1440×900 (`start-desk-fold.png`): Banner links unten liegt **exakt über dem Hero-CTA** „Kostenlos starten“ und über der Schulsuche.

**[Code]** Mobil sitzt das Banner bei `bottom: calc(76px + …)` (`app/globals.css:1417`) – also nicht am Rand, sondern als Karte in der Bildmitte.

**Wirkung [Annahme]:** Wer zuerst „Nur nötige“ tippt, verliert nichts; aber der erste Eindruck ist ein Datenschutztext (75 Wörter) statt des Nutzenversprechens. Der Text „Unter 14? Dann wähl bitte „Nur nötige““ ist fair, macht aber die jüngste Zielgruppe bewusst unsichtbar für jede Messung (s. 10.3). Das ist rechtlich richtig – heißt aber: **Die Consent-Rate ist selbst eine Wachstumsgröße, die Prepped nicht kennt.**

**[Empfehlung] Layout:** Banner als **untere Leiste, max. 120 px**, über der Startleiste, Text auf zwei Sätze gekürzt:
> „Nötige Cookies halten dich angemeldet. Darf Prepped anonym zählen, welche Knöpfe genutzt werden? Unter 14: bitte ‚Nur nötige‘.“ – [Nur nötige] [Erlauben] [Details]

Beide Knöpfe gleich groß (bleibt fair). Hero-CTA und Unterzeile müssen am iPhone 13 **über** der Leiste stehen.

### 3.3 Vertrauensaufbau

| Signal | Stand | Beleg |
|---|---|---|
| Nutzerzahlen, Zitate, Schul-Logos, Bewertungen | **keine** | `texte-web/start.txt` – keine Treffer; Ranglisten-Namen „Lena, Jonas, Aylin“ sind Illustrationen |
| Wer steckt dahinter | nur auf /ueber-uns: „Gegründet und gebaut hat es Alexander Hoebe, als Privatperson in Österreich, derzeit allein.“ | `texte-web/ueber-uns.txt` |
| Datenschutz / unter 14 | auf Startseite im Preisblock und FAQ: „Unter 14? Die KI-Funktionen schalten wir frei, sobald deine Eltern per Mail zugestimmt haben.“; eigene Seite /fuer-eltern (nur im Fuß verlinkt) | `start.txt:303`, Fuß „Eltern“ |
| Beispiele echter Ergebnisse | nur gestaltete Mockups („IMG_2041.jpg → Quadratische Gleichungen“); kein echtes Vorher/Nachher | `start.txt:47–70` |
| Ohne Konto ausprobieren | Demo vorhanden, aber „der KI-Tutor antwortet nicht und Hochladen ist aus“ | Rundgang Szenario 3, Schritt 2 und 7 (Demo-/hochladen = 404) |

**Bewertung:**
- **[Beobachtung]** Die Demo zeigt **alles außer dem USP**. Ein Besucher kann nicht sehen, was aus **seinem** Foto wird – der einzige Grund, Prepped statt Knowunity/ChatGPT zu nehmen. Der Demo-Rundgang (`/demo/rundgang`, 8 Schritte) erzählt überwiegend den Lehrkraft-/Klassen-Ablauf (Rundgang 4, Schritt 3).
- **[Annahme]** „Von einem Schüler gebaut“ (laut KONTEXT ist Alex Schüler) ist für Gleichaltrige ein starkes Vertrauens- und Gesprächssignal („einer von uns“), für Eltern eventuell ein Risiko. Die Website verschweigt es derzeit. Das sollte bewusst entschieden und getestet werden, nicht zufällig.
- **[Annahme]** Fehlender Social Proof ist bei einem neuen Produkt normal. Falsch wäre, ihn zu erfinden. Richtig ist ein **echtes Ergebnis-Beispiel** (ein reales, freigegebenes Heftfoto → die echte, unbearbeitete Lernseite) – das ist Beweis ohne Nutzerzahl.

### 3.4 Versprechen vs. Wirklichkeit (Erwartungsmanagement)

- Video-Titel „PREPPED IN 28 SEKUNDEN“ (`start.txt:95`), Willkommensfenster „ca. 3 Minuten“ (`s1-09…png`), Assistent „Du kannst die App auch schließen“. Der Seitenbau nutzt `claude-opus-5-5` (Rundgang 10). Echte Bauzeit **[n. z.]**. Wenn sie deutlich über 1 Minute liegt, ist „28 Sekunden“ ein Erwartungsbruch genau im Aha-Moment **[Annahme]**.
- Startseite Gratis-Plan: „Lernseiten, Lernkarten, **Übungen**“ (`app/landing-texte.ts:214`). Code: Gratis baut nur `stoff` und `lernkarten` (`lib/stoff-bau.ts:121`, `SEITEN_ARTEN_GRATIS`). /preise sagt korrekt „Lernseiten und Lernkarten“. **Die Startseite verspricht Gratis-Übungen, die es nach der Startphase nicht gibt.**

---

## 4 Registrierung

**[gem.] Rundgang 2.1:** Startseite → Heute: **7 Klicks, 11 Texteingaben (5 Felder + 6 Ziffern), 2 Entscheidungen**.

| Schritt | Pflicht | Optional | Reibung |
|---|---|---|---|
| 1/3 Konto anlegen | Vorname, **Nachname**, **Benutzername** (Live-Prüfung „✓ frei“), E-Mail, **Passwort** (≥ 8) | – | Passwort-Hilfetext sagt selbst „Anmelden geht später auch ohne Passwort, mit Code per Mail“ – warum dann Pflicht? |
| 2/3 Schule und Klasse | Alter ≥ 14 (Ja/Nein), **Haken „Verstanden“ unter „Hinweis zur Statistik“** | Klassen-Code, Schule, Schul-Code | Pflicht-Haken sieht aus wie ein Info-Kasten; Fehler nur als native Browser-Blase (Rundgang 2.1, Schritt 8) |
| 3/3 E-Mail bestätigen | 6-stelliger Code (10 min gültig) | „Später bestätigen“ | App-Kopf ist schon sichtbar (angemeldet) |

Befunde:
- **[Beobachtung]** Der Nachname ist fürs Lernen unnötig und bei Minderjährigen datensparsamkeitsrelevant; der Benutzername ist mit E-Mail-Code-Login doppelt. Ein automatisch vorgeschlagener Benutzername existiert schon im Code (Vorschläge bei „vergeben“, `RegistrierenFormular.tsx:84–90`).
- **[Code]** Wählt jemand in Schritt 2 eine Schule, setzt das `haupt_schule_id` → `hatSchulbezug` = wahr → **ab dann keine Messung mehr** (`lib/nutzung.ts:95–106`). Die Seite `/registrieren/bestaetigen` (Trichterschritt 5 in `docs/posthog.md`) und `registrierung_fertig` gehen für diese Personen verloren. **Der dokumentierte Trichter unterzählt Registrierungen systematisch beim Schulweg.**
- **[Code]** `registrierung_fertig` feuert beim **Laden** der Bestätigungsseite (`BestaetigenFormular.tsx:26–35`), also bei „Konto angelegt“, nicht bei „E-Mail bestätigt“. Ein Ereignis für die Bestätigung fehlt, obwohl Einladungen und Gruppen-Pass nur mit bestätigter Mail zählen.
- **[Beobachtung]** Unter-14-Weg: Eltern-Mail „optional“, danach **kein** Willkommensfenster, `/erste-seite` = **404** (Rundgang 2.2). Für die Unterstufe gibt es also keinen geführten Aktivierungsweg.

**[Empfehlung] Ersatz für Schritt 1:**
> **Konto anlegen** – dauert 30 Sekunden.
> Vorname · E-Mail · [Ja, ich bin 14 oder älter] [Nein, jünger]
> [Weiter →]  — „Passwort brauchst du nicht: Du meldest dich mit einem Code per Mail an. Passwort kannst du später setzen.“

Benutzername automatisch (`vorname.xyz`), änderbar im Konto. Nachname weg oder optional im Konto. Der Statistik-Hinweis wird ein Satz ohne Haken (die Rechtsgrundlage klärt Agent Datenschutz; ein „Verstanden“-Haken ist keine Einwilligung und auch keine Pflicht für eine Information). Schule/Code in einen zweiten, **überspringbaren** Bildschirm **nach** der ersten Lernseite.

---

## 5 Aktivierung

### 5.1 Der gemessene Weg zum ersten Wert

**[gem.] Rundgang 2.3:** Startseite → erste beantwortete Übungsfrage aus eigenem Material: **29 Klicks, 12 Texteingaben, 6 Entscheidungen**; davon **10 Klicks Umweg** wegen der KI-Einwilligung. Reine Bedienzeit im Skript < 1 min; KI-Bauzeit im Mock 10 s **[nicht repräsentativ]**.

### 5.2 P0: Einwilligungs-Falle im Assistenten

**[Code]** Der Assistent hat einen eigenen Einwilligungs-Haken im Bau-Schritt (`Assistent.tsx:351–357`, Text „Ich weiß, dass Prepped dafür eine KI nutzt …“) und erteilt die Einwilligung über `ersteSeiteKiZustimmen()` erst in `bauenStarten()` (`Assistent.tsx:162–165`). Der Upload in Schritt 2 ruft aber `/api/material/hochladen?…selbst=1` auf (`Assistent.tsx:150–151`), und der Server prüft die Einwilligung schon dort (Rundgang 10, Punkt 1: „geprüft schon beim Upload der Datei (darum der 403)“).

**[Beobachtung]** Folge: „heft-bio-1-zelle.jpg: Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ ×3, „Weiter“ gesperrt, **kein Link** (`s1-12…png`). Nach der Zustimmung im Tutor: kein Rückweg, Willkommensfenster erscheint erneut, Assistent startet bei 1/5, Fach vergessen (Rundgang 2.3, Schritte 6–7).

Das ist der klarste Abbruchpunkt im ganzen Produkt: Er trifft **jede** Person ≥ 14 auf dem empfohlenen Weg („Ja, erste Seite bauen“), die ein Foto nimmt – also genau das, was Startseite, Mail („Foto vom Stoff rein, Lernseite raus“) und Willkommensfenster versprechen.

**[Empfehlung]** Einwilligungs-Haken in **Schritt 2** direkt unter „Ich darf diese Unterlagen hochladen“ setzen und beim Haken sofort `ersteSeiteKiZustimmen()` aufrufen, **oder** Upload ohne Einwilligung annehmen und erst vor dem KI-Schritt prüfen. Ersatztext (ein Haken statt zwei):
> ☐ **Mein Schulstoff, keine Fotos von Personen.** Eine KI (Anthropic, USA) liest ihn und baut daraus deine Seite. Sie kann Fehler machen – du schaust kurz drüber. [Mehr]

Gleiches gilt für `/hochladen` (Kasten „Bitte stimme zuerst im Tutor …“ mit Link „Zum Tutor“, danach kein Rückweg – Rundgang 3, Schritt 3).

### 5.3 Onboarding-Doppelungen und falsche Zustände

**[Beobachtung]** Drei parallele Einstiege (Willkommensfenster, „Erste Schritte 0 von 4“, Untertitel „Vier kurze Schritte“) plus 12/13-Schritte-Tour, die **keinen** Schritt zum Hochladen enthält (Rundgang 5.1/5.2). Nach dem ersten Bau zeigt Heute gleichzeitig den Countdown **und** „Deine erste Seite … In ein paar Minuten hast du deine erste Lernseite · Weitermachen“; „Erste Übung machen“ bleibt offen, obwohl der Kurz-Check beantwortet ist; „Weiterlernen: Noch nichts angefangen“ (Rundgang 2.4). Die Checklisten-Karte „Mitschrift hochladen“ führt auf **/mitschriften** (nur Datei teilen), nicht auf den KI-Bau.

**[Annahme]** Wer direkt nach dem ersten Erfolg „Noch nichts angefangen“ liest, zweifelt, ob es geklappt hat. Das schwächt den Aha-Moment und die Rückkehr am Tag 1.

**[Empfehlung]** Ein einziger Einstieg: Willkommensfenster → Assistent. „Erste Schritte“ erst **nach** der ersten Seite einblenden, mit 3 Punkten: ① Prüfung eintragen (falls nicht schon im Assistenten), ② 10 Lernkarten wiederholen, ③ Freund:in/Gruppe einladen. Tour auf 4 Schritte kürzen (Heute, Hochladen, Lernen, Tutor), Rest kontextuell.

### 5.4 Zeit bis zum ersten Wert (TTFV)

[gem.] Startseite-Ladezeit live 2 995 ms (Desktop, `research/web-messung.json`); Registrierung 7 Klicks/11 Eingaben; Assistent bis „Jetzt bauen“ 19 Klicks mit, 9 ohne Umweg. KI-Bau in Produktion [n. z.]. **[gesch.]** Realistisch am Handy 3–6 min ohne Umweg, 1–2 min mehr mit Umweg – deutlich mehr als „28 Sekunden“ aus dem Video-Titel.

---

## 6 Wiederkehrende Nutzung

| Mechanik | Stand | Beleg |
|---|---|---|
| Willkommens-Mail | ja, mit UTM `medium=willkommen` | Rundgang 2.1, Schritt 11; `docs/posthog.md` |
| Prüfungs-Erinnerung 7/3/1 Tage | **nur Kurs-Prüfungen** | `lib/erinnerungen.ts:189–193`; eigene: `kursId: null, nurFuer` (`app/pruefungen/aktionen.ts:88`, `lib/selbst-bauen.ts:121`) |
| Abgabe-Erinnerung | nur Kurs-Abgaben | `lib/erinnerungen.ts:30` |
| Startphase-Mail | einmal, `vorlaufTage` 30 vor Ende (live also ab ~31.12.2026, mitten in den Weihnachtsferien **[Annahme: Vorlauf live = Vorgabe]**) | `lib/plaene-mail.ts`, `lib/plaene.ts:42` |
| Web-Push | **nicht vorhanden** | kein `PushManager`/`showNotification` im Code |
| Serie/Tagesziel/Wochenziel | vorhanden auf Heute („Wochenziel 0 von 5 Lerntagen · 1 Ausweichtag frei“, „Serie 0 Tage“) | Rundgang 5.1 |
| Rückkehr-Begrüßung | gut: „Zuletzt am 9.12. … Die offene schaffst du in etwa 2 Minuten“, Fehler-Revanche, Zeitplan 10/25/60 min | Rundgang 7 (`s6-11-heute-nach-woche.png`) |
| Fehlerheft mit Wiederholung | vorhanden (Stufen 0/4) | Rundgang 7 |
| Kalender-Abo (webcal) | vorhanden | `app/konto/KalenderAbo.tsx` |

**Bewertung:** Das **In-App-Erlebnis bei Rückkehr ist gut** (konkrete 2-Minuten-Aufgabe, Revanche, Zeitbudget). Es gibt aber **keinen externen Auslöser**, der die Person zurückholt. Für eine Prüfungs-App ist der natürliche Auslöser das Prüfungsdatum – und genau das eigene Datum wird gesammelt („Wenn du ein Datum sagst, trage ich die Prüfung gleich ein und Heute zählt runter“, Rundgang 2.3, Schritt 9) und dann nicht genutzt. Konto-Check zeigt sogar „Erinnerungen per Mail (erledigt)“ (Rundgang 5.3, /konto) – die Person glaubt, sie würde erinnert. **Das ist ein gebrochenes implizites Versprechen.**

**[Empfehlung] Mail „Prüfung in 3 Tagen“ für eigene Prüfungen** (Vorlage `mailPruefungBald` existiert):
> Betreff: **Bio-Test am Donnerstag – 3 Tage, 12 Minuten pro Tag reichen**
> Du hast 2 Themen aus deinem Heft. Heute: 12 Lernkarten „Mitose“ (6 min) + Kurz-Check (4 min).
> [Jetzt 10 Minuten lernen →] (Deep-Link auf die Lernkarten, UTM `kampagne=eigene_pruefung`)
> Abbestellen: Konto → Benachrichtigungen

Unter 14: nur, wenn der Rechtsrahmen Service-Mails an das Kind erlaubt **[Annahme – Agent Datenschutz klären]**; sonst Opt-in durch Eltern.

---

## 7 Upgrade und Pricing-Kommunikation

### 7.1 Zeitachse (live) **[Beobachtung/Annahme]**

- heute 16.12.2026: alles gratis, auch Plus.
- **30.1.2027:** Ende Startphase (45 Tage).
- danach 3 Monate „Gründer-Plus“ für alle bis dahin Registrierten → **bis ca. 30.4.2027** [Annahme: 3 Monate ab 31.1.].
- Bezahlen: Schalter `bezahlen` = „aus“ (`lib/schalter.ts:268`). Stripe-Kasse inkl. „Eltern zahlen per Mail-Link“ ist gebaut (`mailElternPlusAnfrage`, `mailPlusBestaetigung` in `lib/mail-vorlagen.ts`).

**Folgerung:** Der erste echte Monetarisierungsmoment für Gründer:innen fällt auf **Anfang Mai 2027 – exakt in die Matura- und Schularbeitszeit**. Das ist kommerziell der beste Moment (höchste Zahlungsbereitschaft) und gleichzeitig der gefährlichste (Plus-Funktionen verschwinden mitten in der Prüfungsvorbereitung). Wer **nach** dem 30.1. kommt, landet ab dem ersten Tag im Gratis-Plan ohne Kaufmöglichkeit, falls Bezahlen bis dahin nicht live ist.

### 7.2 Widersprüche (alle belegt)

| Aussage | Ort | Widerspruch |
|---|---|---|
| Gratis: „Lernseiten, Lernkarten, Übungen“ | Startseite, `landing-texte.ts:214` | /preise: „Lernseiten und Lernkarten“; Vergleich „Beim Hochladen auch Übungen … – (Gratis)“; Code `SEITEN_ARTEN_GRATIS` ohne Übungen |
| Plus: „mehr“ Lernstapel | /preise Vergleich | /konto/plan „20 Lernstapel“, /hochladen „0 von 20 Stapeln“ (Rundgang 10, Punkt 9) |
| Startphase-Ticket „KI-Tutor, 50 Fragen am Tag“ vs. Gratis „10 Fragen“ | /preise | konsistent, aber erklärt nicht, dass ein **Monats-KI-Budget in Dollar** zusätzlich gilt: „Dein KI-Budget für diesen Monat (… $) ist aufgebraucht“ (`lib/ki-bau.ts`, Rundgang 10, Punkt 9) – **versteckte Grenze** |
| Tutor-Zähler „heute noch 49 von 50“ nach **fehlgeschlagener** Frage | `s7-06-tutor-ki-aus.png` | Fehler kosten Kontingent |
| Plan-Angebote Duo, Schularbeits-Pass („einmal, 7 Tage Plus, nichts zu kündigen“) | nur /konto/plan, „Bald verfügbar“ | auf /preise nicht erwähnt |
| Plus-Guthaben aus Einladungen „läuft ab 1. September 2027“ | /freunde (lokal) | hängt am Startphasen-Datum – live vermutlich 31.1.2027 [n. z.] |

### 7.3 Bewertung

- **[Beobachtung]** „Plus gratis nutzen“ auf der Startseite verkauft Plus nicht, es verschenkt es. Das ist in der Startphase richtig, erzeugt aber **keine Wertwahrnehmung**: Niemand weiß, welche Funktion Plus ist, weil alles offen ist. Die Badges „Plus“ in Übungen/Hochladen (z. B. „Neues Übungsset Plus“, Rundgang 5.3) sind der einzige Lernmoment.
- **[Empfehlung]** Ab sofort „Plus-Momente“ sichtbar machen, ohne zu sperren: nach jeder Plus-Nutzung eine leise Zeile „✨ Das war Plus – in der Startphase gratis“. Damit lernt die Person, was sie ab Mai verliert.
- **[Empfehlung]** Bis spätestens 15.1.2027 **Preis veröffentlichen** (Versprechen „folgen vor Ende der Startphase“ einlösen). Der **Schularbeits-Pass (7 Tage, einmalig, kein Abo)** passt zum Nutzungsmuster einer Prüfungs-App und zur Zahlungsbereitschaft von Eltern besser als ein Abo **[Annahme – Test A5]**. Referenzpunkte aus `research/wettbewerb.md`: KI-Lerntools 5–15 €/Monat; Studyly 14,90 €/Schuljahr.
- **[Empfehlung] Ersatztext /preise, Hero:**
  > **Bis 30. Jänner alles gratis. Danach 3 Monate Plus geschenkt.**
  > Wer sich bis 30.1. registriert, hat Plus bis Ende April – also für die Schularbeiten im Frühling. Danach bleibt Gratis, Plus buchst nur du (oder deine Eltern). Kein Abo startet von selbst.

---

## 8 Empfehlungen an Mitschüler (Viralität)

| Mechanik | Stand | Bewertung |
|---|---|---|
| Persönlicher Link `/e/<benutzername>` + Kurz-Link, Kopieren/WhatsApp | aktiv ab 14 (`UNTER14_AUS`, `lib/schalter.ts:713`) | gut gebaut, Ereignis `einladung_geteilt` existiert |
| Leiter 1/3/5/10 → Sticker, Rahmen, Plus-Tage | aktiv | Plus-Tage sind **erst nach Startphase einlösbar** – und bis ~30.4. hat jede:r Gründer-Plus. Der Hauptanreiz ist damit **für 4,5 Monate wertlos** (wie GRO-02) |
| „Echt dabei“ = Mail bestätigt + 3 Lerntage in 14 Tagen | `lib/einladen-programm.ts:14–16, 35–36` | sinnvoll gegen Missbrauch; Lerntage zählen nur `seitenaufruf` auf `/[fach]/[thema]/[bereich]` und Übungen – die Vorschau `/hochladen/vorschau/…` zählt **nicht** (Rundgang 7, letzter Absatz) **[Code]** |
| Gruppen-Pass: 10 bestätigte Mitglieder → Plus für alle | aktiv | stärkste Mechanik (Gruppennutzen + Eigeninteresse), aber ebenfalls erst nach der Gründer-Phase spürbar |
| Klassen-Teilen eigener Seiten | „Mit der Klasse teilen geht, sobald du in einer Klasse bist“ (Rundgang 2.4) | für Selbstanmelder:innen ohne Klasse eine Sackgasse |
| Gruppen/Challenges mit Rangliste | vorhanden | |

**Kernproblem [Annahme]:** Der natürlichste Weitergabe-Moment ist „Ich habe aus meinem Heft eine Lernseite für den Bio-Test morgen gebaut – willst du sie auch?“. Genau dieser Moment ist nicht angebunden: Nach dem Bau („Deine erste Seite steht!“, `s1-20…png`) gibt es die Knöpfe „Seite ansehen · Zur Startseite · Noch eine Seite bauen“, **kein „Mit Freund:innen teilen“**.

**[Empfehlung]** Nach dem ersten Bau: „**Schreibt ihr den Test zusammen?** Gründe eine Lerngruppe – alle sehen deine Seite und den Countdown.“ [Gruppe gründen & Link schicken] – das nutzt vorhandene Gruppen-Logik, ist kein „Werben gegen Belohnung“ und funktioniert auch während der Startphase (Nutzen = gemeinsamer Stoff, nicht Plus-Tage). Für unter 14 ausgeblendet lassen (Projektregel).

---

## 9 Abbruchstellen-Karte

| # | Stelle | Beleg | Schwere |
|---|---|---|---|
| A1 | Banner über Hero/Formular (Handy, Desktop) | `start-handy-fold.png`, `start-desk-fold.png`, `registrieren-handy-fold.png` | hoch [Annahme zur Wirkung] |
| A2 | 5 Pflichtfelder + Pflicht-Haken mit Browser-Blase | Rundgang 2.1, Schritt 8 | mittel |
| A3 | Code-Mail am Handy (App-Wechsel, Spam, 10 min Gültigkeit) | Rundgang 2.1, Schritt 10 | mittel [Annahme] |
| A4 | Upload-403 KI-Einwilligung im Assistenten | `s1-12…png` | **sehr hoch (P0)** |
| A5 | Wartezeit Bau ohne Push/Mail, „App kann geschlossen werden“ – aber kein Signal, wenn fertig | Assistent-Text, Rundgang 2.3, Schritt 11 | hoch [Annahme] |
| A6 | Fach „Geschichte“ nicht wählbar beim Hochladen/Prüfung eintragen; Prüfung landet unter „Mathematik“ | Rundgang 3, Schritte 4, 10 | mittel |
| A7 | „Prüfung eintragen“: „Bitte ein Fach wählen.“ bleibt stehen, keine Weiterleitung, Retry 7 s | Rundgang 3, Schritte 11–13 | mittel |
| A8 | Falsche Zustände nach erstem Bau („Noch nichts angefangen“) | Rundgang 2.4 | mittel |
| A9 | Unter 14: kein Assistent (404), KI gesperrt bis Eltern-OK | Rundgang 2.2 | hoch für Unterstufe |
| A10 | KI-Fehler: 6 min 40 s bis Fehlermeldung | Rundgang 8.2 | hoch, wenn es passiert |
| A11 | Kein Rückholimpuls nach Tag 1 | s. 6 | **sehr hoch für D7** |
| A12 | 31.1. / ~30.4.: Plus weg ohne Kaufweg | s. 7 | hoch, terminiert |

---

## 10 Messinfrastruktur

### 10.1 Was existiert **[Code]**

| Ereignis | Auslöser | Datei |
|---|---|---|
| `$pageview`, Autocapture (Text/Attribute maskiert), Replays (maskiert) | jede Seite | `components/NutzungMessen.tsx:106–124` |
| `registrierung_schritt_2` {einladung} | „Weiter“ in Schritt 1 | `app/registrieren/RegistrierenFormular.tsx:124` |
| `registrierung_abgeschickt` {einladung} | Absenden, nur wenn nicht „unter 14“ | `RegistrierenFormular.tsx:58` |
| `registrierung_fertig` {einladung, rolle, weg} | Laden von /registrieren/bestaetigen bzw. /fast-fertig | `BestaetigenFormular.tsx:34`, `app/fast-fertig/FastFertig.tsx:38` |
| `funktion_genutzt` {funktion} | Tutor, Hochladen (nur /hochladen), Übung, Karteikarten, Mitschriften, Prüfungen, Suche, Baukasten, Kalender | diverse |
| `lern_erfolg` {art, fach} | Lernseite ganz abgehakt, Übungsset fertig, Lernkarten-Runde | `SeitenKopf.tsx:147`, `SetAnsicht.tsx:109`, `BloeckeAnzeige.tsx:300`, `ThemenRahmen.tsx:52` |
| `uebung_abgebrochen` {erledigt, gesamt, modus} | Set verlassen | `SetAnsicht.tsx:143` |
| `tutor_abgebrochen` | Antwort lief noch | `components/Tutor.tsx:365` |
| `suche_ohne_treffer` | 0 Treffer | `lib/browser/nutzung.ts` |
| `einladung_geteilt` {weg, ort} | Link kopiert/WhatsApp/Benutzername | `app/konto/Kopieren.tsx:19`, `app/gruppen/Teile.tsx:178`, `NameEinladen.tsx:48`, `NutzungPunkt.tsx:23` |
| `ki_kosten` {art, dollar} (Server) | KI-Aufrufe in Anfragen (nicht Worker) | `lib/nutzung-server.ts:96` |
| UTM aus Mails | Willkommen, Erinnerungen, Startphase | `lib/kennzeichen.ts`, `docs/posthog.md` |
| eigene DB: `besuch` (mit Consent), `seitenaufruf`, `uebungs_versuch`, `umfrage_antwort` (inkl. Weiterempfehlungs-Frage), `einladung_wertung` | | `lib/db/schema.ts:278, 1447, 2204` |

### 10.2 Was fehlt – die Lücken liegen alle im Aktivierungsteil

- Nichts im Assistenten `/erste-seite` (Hauptweg!).
- Kein `email_bestaetigt`, kein Fehler-Ereignis bei der Registrierung.
- Kein Upload-Fehler (insb. `ki_einwilligung`), kein `ki_einwilligung_erteilt`.
- Kein `bau_fertig`/`bau_fehler`: Seitenbau läuft im Worker, und Worker senden laut Design nie (`docs/posthog.md`, „Hintergrund-Jobs … schicken nichts“). Lösung: **im Browser** melden, wenn die Statusanzeige auf „Erledigt“/„Fehler“ springt, oder beim nächsten Request der Person.
- Keine beantwortete Einzelfrage (Kurz-Check/Quiz in Lernseiten); `lern_erfolg` kommt erst bei „Set fertig“ oder „alles abgehakt“.
- Kein Merkmal „eigenes Material vs. fremder Stoff“ an Lern-Ereignissen – die zentrale USP-Frage ist damit nicht beantwortbar.
- Kein CTA-Ort, keine Probier-Aufgabe, kein Video-Start.
- Kein Plus-Kontakt (Badge gesehen, Grenze erreicht).

### 10.3 Datenschutz-Rahmen der Messung (Projektregel beachtet)

- **Unter 14: keine Messung.** Gilt in PostHog (`nutzungErlaubt`, `lib/nutzung.ts:110–120`) und muss für alle neuen Ereignisse gelten – also immer über `nutzungEreignis()`/`serverEreignis()` schicken, nie direkt.
- **Schulkonten: keine Messung.** Folge für Growth: Der gesamte B2B2C-Weg (Klassen-Code, Schule gewählt) ist in PostHog unsichtbar. Das ist richtig, muss aber in jeder Auswertung als **Stichproben-Verzerrung** stehen.
- **Vorschlag [Empfehlung, Rechtsprüfung nötig]:** Für Kern-KPIs zusätzlich eine **aggregierte Tagestabelle in der eigenen DB** (nur Zählwerte, keine Person, keine Kennung), berechnet aus Betriebsdaten, die ohnehin existieren (Konten, bestätigte Mails, gebaute Stapel, Übungsversuche). Nur Konten mit `mind14 = true` und ohne Schulbezug einrechnen, damit die Projektregel nicht umgangen wird. Unter-14-Konten erscheinen höchstens als Gesamtzahl „Registrierungen“ und „Eltern-OK erteilt“ – und auch das nur, wenn Agent Datenschutz es als Betriebsstatistik freigibt.

---

## 11 Messbare Erfolgskriterien

### 11.1 KPIs

Alle Raten **nur über die messbare Gruppe** (Statistik erlaubt, ≥ 14, ohne Schulbezug) bzw. über die aggregierte DB-Tabelle. **Keine Zielwerte**, weil keine Basisdaten existieren; Zielwerte erst nach 4 Wochen Messung festlegen.

| KPI | Definition | Quelle |
|---|---|---|
| Landing-CTR | Sitzungen mit `cta_geklickt` (ziel = registrieren) / Sitzungen mit Pageview `/` | PostHog |
| Registrier-Start-Rate | Pageview `/registrieren` / Pageview `/` | PostHog |
| Formular-Abschluss | `registrierung_abgeschickt` / Pageview `/registrieren` | PostHog |
| Konto angelegt | `registrierung_fertig` | PostHog + DB |
| Bestätigungsquote | `email_bestaetigt` innerhalb 24 h / `registrierung_fertig` | PostHog + DB (`user.emailVerified`) |
| Onboarding-Abbruch | Anteil `erste_seite_schritt` max = n ohne `bau_gestartet`, je Schritt | PostHog |
| Erster Upload | `stoff_hochgeladen` (erfolgreich) innerhalb 24 h nach Konto | PostHog |
| Erste erfolgreiche Generierung | `bau_fertig` innerhalb 24 h | PostHog / DB (Stapel-Status) |
| Erste beantwortete Frage (eigen) | `frage_beantwortet` mit `eigenes_material = true` | PostHog |
| Erste abgeschlossene Lerneinheit | `lern_erfolg` mit `eigenes_material = true` | PostHog |
| **TTFV** | Median Zeit `registrierung_fertig` → erstes `frage_beantwortet{eigen}` (zusätzlich → `bau_fertig`) | PostHog (gleiche Kennung nach `identify`) |
| D1 / D7 Wiederkehr | Anteil Konten mit Lerntag (Seitenaufruf oder Übung) an Tag 1 bzw. Tag 7 (±1) nach Registrierung | DB-Kohorte (Basis `lib/profil.ts:47ff.`) + PostHog Retention |
| W1-Lerntage | Anteil mit ≥ 2 Lerntagen in den ersten 7 Tagen | DB |
| Rückkehr per Mail | Sitzungen mit `utm_medium=erinnerung` / versendete Erinnerungen | PostHog + `erinnerung_versand` |
| Plus-Wertwahrnehmung | Anteil aktiver Konten mit ≥ 1 `plus_genutzt` | PostHog |
| Conversion zu Plus | Käufe (selbst + Eltern) / Konten mit `plus_grenze_erreicht` bzw. / Gründer-Konten bei Ablauf | DB (Stripe-Webhook) – nicht PostHog, weil Webhooks keinen Consent-Kontext haben |
| K-Faktor (grob) | Registrierungen mit `einladung = true` / aktive Konten | PostHog + DB (`einladung_wertung`) |
| Kosten pro aktivierter Person | Σ `ki_kosten` + Worker-Kosten (Admin → Nutzung) / aktivierte Konten | DB |

### 11.2 Tracking-Ereignisse (Spezifikation)

Regeln für alle neuen Ereignisse: in `NutzungEreignisse` (`lib/browser/nutzung.ts`) typisiert, nur feste Wörter, Wahrheitswerte, kleine Zahlen/Buckets, Fach-Slugs; **nie** Dateinamen, Titel, Eingaben. Laufen automatisch nicht für unter 14 / Schulkonten / Demo.

| Eventname | Auslöser | Eigenschaften | existiert? | Datei |
|---|---|---|---|---|
| `$pageview` | Seitenwechsel | Pfad, utm_* | ja | `components/NutzungMessen.tsx` |
| `cta_geklickt` | Klick auf einen der 6 Registrier-, 3 Demo-, 4 Schul-CTAs | `ort` (kopf/held/preise_gratis/preise_plus/schluss/startleiste/fuss), `ziel` (registrieren/demo/schule) | **nein** | `app/Landing.tsx`, `components/oeffentlich/StartLeiste.tsx` |
| `probier_beantwortet` | Antwort in „Probier's gleich“ | `aufgabe` 1–3, `richtig` | **nein** | `components/oeffentlich/ProbierGleich.tsx` |
| `video_gestartet` / `video_fertig` | Play / Ende | `sekunden` (Bucket 0/10/20/28) | **nein** | `components/oeffentlich/StartVideo.tsx` |
| `demo_gestartet` | Klick „Demo starten als …“ (öffentliche Seite, vor dem Demo-Konto) | `rolle` | **nein** | `app/demo/…` |
| `registrierung_schritt_2` | Weiter in Schritt 1 | `einladung` | ja | `RegistrierenFormular.tsx:124` |
| `registrierung_fehler` | Server-/Feldfehler | `feld` (benutzername/email/passwort/bot/alter/hinweis) | **nein** | `RegistrierenFormular.tsx` |
| `registrierung_abgeschickt` | Absenden (≥ 14) | `einladung` | ja | `RegistrierenFormular.tsx:58` |
| `registrierung_fertig` | Konto angelegt | `einladung`, `rolle`, `weg` | ja (Achtung: = angelegt, nicht bestätigt) | `BestaetigenFormular.tsx:34` |
| `email_bestaetigt` | Code korrekt | `minuten_bis` (Bucket <2/<10/<60/später), `spaeter_geklickt` | **nein** | `BestaetigenFormular.tsx` |
| `willkommen_wahl` | Klick im Willkommensfenster | `wahl` (bauen/umschauen/spaeter) | **nein** | Willkommensfenster (Heute) |
| `erste_seite_schritt` | Schrittwechsel im Assistenten | `schritt` 1–5, `fach_gewaehlt`, `quelle` (foto/text) | **nein** | `app/erste-seite/Assistent.tsx` |
| `erste_seite_abbruch` | „Später“ / Verlassen vor Bau | `schritt` | **nein** | `Assistent.tsx` |
| `upload_fehler` | Upload-Antwort ≠ ok | `grund` (ki_einwilligung/format/groesse/limit/vorpruefung/netz), `ort` (erste_seite/hochladen) | **nein** | `Assistent.tsx:151`, `components/StoffHochladen.tsx` |
| `ki_einwilligung_erteilt` | Einwilligung gespeichert | `ort` (tutor/erste_seite/konto) | **nein** | `components/Tutor.tsx`, `app/erste-seite/aktionen.ts:60` |
| `stoff_hochgeladen` | erfolgreicher Upload | `ort`, `art` (foto/pdf/office/text), `dateien` (1/2–5/6+) | teilweise (`funktion_genutzt: hochladen` nur auf /hochladen) | `Assistent.tsx`, `StoffHochladen.tsx:222` |
| `bau_gestartet` | „Jetzt bauen“ / „Lernseiten bauen“ | `ort`, `mit_pruefung`, `klaer_chat` | **nein** | `Assistent.tsx:158`, `StoffHochladen.tsx` |
| `bau_fertig` | Statusanzeige springt auf fertig (Browser) | `ort`, `sekunden` (Bucket), `themen`, `seiten` | **nein** (Worker sendet nie) | Status-Komponente Assistent/Hochladen |
| `bau_fehler` | Status „Fehler“ | `ort`, `grund` (ki/kein_material/budget/abgelehnt) | **nein** | ebenda |
| `lernseite_eigen_geoeffnet` | erste Ansicht einer selbst gebauten Seite | `quelle` (vorschau/fach) | **nein** | `/hochladen/vorschau/[seite]`, `SeitenKopf.tsx` |
| `frage_beantwortet` | Auswerten einer Quiz-/Übungs-Frage | `block` (quiz/rechnen/lueckentext/…), `richtig`, `eigenes_material`, `erste` | **nein** | `components/bloecke/BloeckeAnzeige.tsx`, `Uebungen.tsx` |
| `lern_erfolg` | Einheit fertig | `art`, `fach`, **neu:** `eigenes_material` | ja (ohne `eigenes_material`) | s. 10.1 |
| `pruefung_eingetragen` | Prüfung gespeichert | `quelle` (assistent/formular), `tage_bis` (Bucket) | teilweise (`funktion_genutzt: pruefungen`) | `app/pruefungen/EigenePruefung.tsx:32`, `lib/selbst-bauen.ts` |
| `tour_beendet` | Tour zu Ende/übersprungen | `schritte`, `uebersprungen` | **nein** | Tour-Komponente |
| `plus_genutzt` | Nutzung einer Plus-Funktion | `funktion` | **nein** | `lib/plus-funktionen.ts` (Client-Teil) |
| `plus_grenze_erreicht` | Limit/Budget/Sperre gezeigt | `grenze` (tutor/stapel/budget/funktion) | **nein** | Tutor, Hochladen |
| `plan_angesehen` | /konto/plan, /preise | `quelle` | ja als Pageview | – |
| `kauf_gestartet` | Klick Kasse / Eltern-Anfrage | `angebot` (plus_monat/pass_7tage), `weg` (selbst/eltern) | **nein** (Bezahlen aus) | Plan-Seite |
| Kauf abgeschlossen | Stripe-Webhook | Angebot, Weg | DB, nicht PostHog | Zahlungs-Route |
| `einladung_geteilt` | Teilen | `weg`, `ort` | ja | s. 10.1 |
| `einladung_geoeffnet` | Aufruf `/e/<code>` bzw. `/eingeladen` | – | **nein** | `app/eingeladen/page.tsx` |
| `gruppe_gegruendet` / `gruppe_beigetreten` | Aktion | `weg` (code/link), `nach_erstem_bau` | **nein** | `app/gruppen/…` |
| `ki_kosten` | KI-Aufruf | `art`, `dollar` | ja (ohne Worker) | `lib/nutzung-server.ts` |

**Trichter (ersetzt den in `docs/posthog.md`):** Pageview `/` → `cta_geklickt{ziel=registrieren}` → `registrierung_schritt_2` → `registrierung_abgeschickt` → `registrierung_fertig` → `email_bestaetigt` → `willkommen_wahl{bauen}` → `stoff_hochgeladen` → `bau_fertig` → `frage_beantwortet{eigen}` → Lerntag an D1–D7.

### 11.3 Ist „erste korrekt/selbst beantwortete Übungsfrage aus eigenem Material“ die richtige Aktivierungsmetrik?

**Teilweise. Als Aha-Signal ja, als Aktivierungsmetrik nein.**

Gründe dafür:
- Sie bindet den USP („eigenes Material“) an echte Lernaktivität (Abruf), nicht an bloßes Ansehen.
- Sie ist früh erreichbar (im Rundgang direkt in der Vorschau, Kurz-Check, Rundgang 2.3, Schritt 15).

Gründe dagegen:
1. **„korrekt“ ist die falsche Bedingung.** Sie belohnt leichte Fragen und bestraft genau das, was Lernen ausmacht (Fehler → Fehlerheft). Wenn überhaupt: „**selbst beantwortet**“ (nicht „Lösung anzeigen“ geklickt).
2. **Eine Frage ist zu billig.** Sie kann innerhalb von 10 Sekunden aus Neugier passieren und sagt wenig über Wiederkehr voraus **[Annahme]**.
3. **Plan-Abhängigkeit:** Nach der Startphase baut Gratis keine „Übungen“-Seiten (`SEITEN_ARTEN_GRATIS`). Ob Gratis-Lernseiten noch Quiz-Blöcke enthalten, ist aus dem Prompt nicht sicher ableitbar **[Annahme]**. Die Metrik könnte für Gratis-Konten ab Februar strukturell schwerer erreichbar werden – dann misst sie Pläne, nicht Aktivierung.
4. **Lernkarten sind für Gratis der Hauptabruf** und zählen nicht.
5. **Prüfungsbezug fehlt.** Der eigentliche Job ist „für die Schularbeit am Freitag bereit werden“.

**Alternativen:**

| Kandidat | Definition | Stärke | Schwäche |
|---|---|---|---|
| A „Erster Abruf aus eigenem Stoff“ | eigene Seite gebaut **und** ≥ 1 Abruf (Frage selbst beantwortet **oder** 5 Lernkarten bewertet) innerhalb 24 h | planunabhängig, USP-nah | weiterhin Einmal-Signal |
| B „Prüfungsbereit-Setup“ | eigene Prüfung mit Datum **+** eigenes Material zugeordnet **+** 1 Abruf | bindet an den Job, liefert den Rückholanlass | schließt „Einfach so“-Lerner aus |
| C „Woche-1-Lerner“ | eigene Seite gebaut **und** Lerntage an ≥ 2 verschiedenen Tagen in den ersten 7 Tagen | sagt Wiederkehr am direktesten voraus [Annahme]; deckt sich mit der Logik „echt dabei“ (3 Tage/14) | erst nach 7 Tagen messbar |

**[Empfehlung]** **Aktivierung = C** (Woche-1-Lerner), mit **A als Frühindikator** (Aha, nach 24 h messbar) und **TTFV bis A** als Geschwindigkeitsmetrik. Nach ~8 Wochen Daten prüfen, welcher Kandidat D30 am besten vorhersagt – bei kleinen Zahlen ehrlich als Tendenz, nicht als Beweis.

---

## 12 Fünf priorisierte A/B-Tests

**Ehrlicher Rahmen für ein kleines Produkt:** Gemessen wird nur die Consent-Stichprobe (≥ 14, Statistik erlaubt, ohne Schulbezug). Faustformel je Variante: **n ≈ 16 · p(1−p) / Δ²**. **Rechenbeispiel mit Platzhaltern, keine Prepped-Daten:** Basis p = 20 %, Ziel +5 Prozentpunkte → n ≈ 16·0,16/0,0025 ≈ **1 000 pro Variante**; Basis 30 %, +10 Punkte → ≈ **340 pro Variante**. Wenn der Traffic das nicht hergibt: nur **große Änderungen** testen (≥ 30–50 % relativ), mind. **2 volle Schulwochen**, **nicht** in Weihnachtsferien (24.12.–6.1.) oder Semesterferien, vorher Abbruchkriterium festlegen, und lieber Bayes-Auswertung (PostHog Experiments) mit „Wahrscheinlichkeit besser als Kontrolle“ statt starrer Signifikanz. Bugs (Einwilligung, Erinnerungen, Banner-Überdeckung) **nicht testen, sondern beheben**.

| # | Hypothese | Varianten | Primäre Metrik | Guardrail | Dauer / Stichprobe |
|---|---|---|---|---|---|
| **A1 Onboarding-Direktweg** | Wenn der erste Schritt nach der Registrierung direkt „Foto vom Stoff machen“ ist (Fach erkennt die KI, „Wofür/Datum“ erst **nach** dem Bau), bauen mehr Neue ihre erste Seite, weil 2 Entscheidungen vor dem Aha wegfallen. | K: heutiger 5-Schritt-Assistent (nach Einwilligungs-Fix). V: 2 Schritte „Foto/Text → Bauen“, danach „Für eine Prüfung? Datum eintragen“. | Anteil Konten mit `bau_fertig` ≤ 24 h | `bau_fehler`-Rate, KI-Kosten/aktivierte Person, Anteil mit eingetragener Prüfung (darf nicht stark fallen, s. A4) | ≥ 2 Schulwochen; sinnvoll erst ab ~300 Registrierungen je Arm, sonst als Vorher/Nachher mit Vorsicht |
| **A2 Kurze Registrierung** | Weniger Pflichtfelder (Vorname, E-Mail, Alter; Benutzername automatisch; Passwort optional; kein Statistik-Haken) erhöhen den Abschluss, ohne mehr Fake-Konten. | K: 5 Felder + Haken. V: 3 Felder. | `registrierung_abgeschickt` / Pageview `/registrieren` | `email_bestaetigt`-Rate, Bot-/Wegwerf-Mail-Quote, Login-Probleme („Code nicht bekommen“) | 2 Wochen; Effekt muss groß sein, sonst nicht nachweisbar |
| **A3 Hero mit einem Weg** | Ein Hero mit **einem** Primär-CTA „Foto hochladen – gratis“ und Demo als Textlink (Schulsuche aus dem Hero in den Abschnitt „Für Schulen“) erhöht die Registrier-Klicks. | K: heutiger Hero (4 Wege). V: 1 CTA + Mikrozeile „Ohne Abo · in 2 Minuten zur ersten Lernseite“ + echtes Vorher/Nachher-Bild. | `cta_geklickt{ziel=registrieren}` je Landing-Sitzung → `registrierung_fertig` | Demo-Starts, Schul-Anfragen (Lehrkräfte), Absprungrate | 2–3 Wochen; Banner-Fix vorher live, sonst verfälscht |
| **A4 Erinnerungs-Holdout** | Mails 3 Tage und 1 Tag vor einer **eigenen** Prüfung mit konkretem 10-Minuten-Auftrag erhöhen die Rückkehr. | 80 % bekommen Mails, 20 % Holdout (nur ≥ 14; unter 14 außerhalb des Tests nach Rechtslage) | Lerntag in den 3 Tagen vor der Prüfung; D7 | Abmelderate, Spam-Beschwerden, Mail-Zustellbarkeit | bis ≥ 200 Prüfungen je Arm [Rechenbeispiel]; danach Holdout auflösen |
| **A5 Plus-Angebot** (ab Bezahlen live) | Bei Prüfungs-Nutzer:innen verkauft ein **Schularbeits-Pass (7 Tage, einmalig)** besser als ein Monatsabo, weil er zum Anlass passt und Eltern leichter zustimmen. | K: Plus monatlich. V: Pass 7 Tage als Hauptangebot, Abo als zweite Option. | `kauf_gestartet` → Kauf je `plus_grenze_erreicht` | Erstattungen, Beschwerden, Gratis-Retention, Umsatz/Person über 60 Tage | erst ab Mai 2027 (Ende Gründer-Plus) realistisch; vorher nur qualitativ (Umfrage an ≥ 14: „Was wäre dir ein Woche Plus vor der Schularbeit wert?“) |

Ersatz, falls A5 zu früh: **Gruppen-Einladung direkt nach dem ersten Bau** (Hypothese: Teilen des eigenen Stoffs für denselben Test löst mehr Einladungen aus als die Belohnungsleiter; Metrik: `gruppe_gegruendet` + eingeladene Registrierungen je aktivierter Person).

---

## 13 Größte Hebel – Top 10 nach Effekt/Aufwand

| Rang | Maßnahme | erwarteter Effekt | Aufwand |
|---|---|---|---|
| 1 | Einwilligungs-Falle im Assistenten beheben (Haken in Schritt 2, Upload nicht blockieren); gleicher Fix auf /hochladen mit Rückweg | sehr hoch (P0 auf Hauptweg) | S |
| 2 | Erinnerungsmails für eigene Prüfungen (7/3/1, Deep-Link, UTM) | hoch für D1–D7 | S |
| 3 | Aktivierungs-Tracking: Ereignisse aus 11.2 für Assistent, Upload-Fehler, Bau, Frage, E-Mail bestätigt + DB-Kohortentabelle | hoch (macht alles andere steuerbar) | M |
| 4 | Cookie-Banner als schmale Leiste unten, Hero/Formular frei | mittel–hoch [Annahme] | S |
| 5 | Preis-/Limit-Kommunikation vereinheitlichen; Startseite „Übungen“ im Gratis-Plan korrigieren; Preis bis 15.1. nennen; „Das war Plus“-Hinweise | hoch für Vertrauen und Mai-Conversion | S |
| 6 | Onboarding entdoppeln (ein Einstieg, Tour 4 Schritte, falsche Zustände nach erstem Bau beheben, „Mitschrift hochladen“ → Assistent) | mittel–hoch | S–M |
| 7 | Registrierung auf 3 Felder (Test A2) | mittel | S–M |
| 8 | Bezahlen inkl. Schularbeits-Pass und Eltern-Zahlung live **vor** Ende Gründer-Plus (~30.4.2027) | hoch für Umsatz, terminkritisch | M–L |
| 9 | Teilen nach dem ersten Bau: „Schreibt ihr den Test zusammen? Gruppe gründen“ | mittel–hoch für Viralität [Annahme] | M |
| 10 | Vertrauen: echtes Vorher/Nachher (reales Heftfoto → echte Seite), „Wer steckt dahinter“-Satz auf der Startseite, Eltern-Kasten mit Link /fuer-eltern; Demo um ein **fertiges Beispiel-Upload-Ergebnis** ergänzen | mittel | S–M |

---

## 14 Verbesserungen (Tabelle)

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Prio | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| GRW-01 | /erste-seite Schritt 2 | Upload 403 wegen fehlender KI-Einwilligung, die erst in Schritt 4 abgefragt wird; kein Link, kein Rückweg | `s1-12…png`; `Assistent.tsx:150–165` | Abbruch auf Hauptaktivierungsweg | Einwilligung in Schritt 2 erteilen oder Upload ohne Einwilligung erlauben | Aktivierung | S | **P0** | `app/erste-seite/Assistent.tsx`, `aktionen.ts`, Upload-Route `/api/material/hochladen` |
| GRW-02 | /hochladen | gleiche Sperre, „Zum Tutor“ ohne Rückweg | Rundgang 3, Schritt 3 | Abbruch | Einwilligung inline im Formular | Aktivierung | S | P1 | `components/StoffHochladen.tsx` |
| GRW-03 | Erinnerungen | eigene Prüfungen bekommen keine Mail | `lib/erinnerungen.ts:189–193` | kein Rückholimpuls; Konto-Check suggeriert das Gegenteil | eigene Prüfungen (`nurFuer`) einschließen | D1/D7-Retention | S | **P0** | `lib/erinnerungen.ts`, `lib/mail-vorlagen.ts` |
| GRW-04 | Messung Aktivierung | Assistent, Upload-Fehler, Bau, Einzelfrage, Mail-Bestätigung ungemessen | `grep` in `app/erste-seite/` ohne Treffer | Blindflug an der wichtigsten Stelle | Ereignisse aus 11.2 | Steuerbarkeit | M | P1 | `lib/browser/nutzung.ts`, Assistent, Bloecke |
| GRW-05 | Cookie-Banner | überdeckt Hero-CTA und Formular | `start-handy-fold.png`, `start-desk-fold.png`, `registrieren-handy-fold.png` | weniger Klicks auf CTA [Annahme] | schmale Leiste unten, Text kürzen | Landing-Conversion | S | P1 | `components/CookieBanner.tsx`, `app/globals.css:1410–1417` |
| GRW-06 | Startseite Preise | Gratis verspricht „Übungen“ | `landing-texte.ts:214` vs. `lib/stoff-bau.ts:121` | Vertrauensbruch nach 30.1. | Text: „Lernseiten und Lernkarten aus deinem Stoff“ | Vertrauen | S | P1 | `app/landing-texte.ts` |
| GRW-07 | Preise/Plan/Hochladen | Lernstapel „mehr“ vs. „20“; verstecktes Dollar-Budget | Rundgang 10, Punkt 9 | Misstrauen bei Limits | eine Quelle (`lib/plaene-katalog.ts`) für alle Texte; Budget als „faire Nutzung“ erklären | Vertrauen, Support | S | P1 | `app/preise`, `app/konto/plan`, `components/StoffHochladen.tsx` |
| GRW-08 | Startphase-Ende | 30.1. in 45 Tagen, kein Preis, Bezahlen aus | `preise.txt:9, 40`; `lib/schalter.ts:268` | Unsicherheit; Mai-Klippe | Preis bis 15.1., Gründer-Zeitachse klar, Bezahlen bis April | Umsatz | M | P1 | `lib/plaene.ts`, Preisseiten |
| GRW-09 | Registrierung | 5 Pflichtfelder + Pflicht-Haken | Rundgang 2.1 | Abbruch [Annahme] | 3 Felder (Test A2) | Registrierungen | S–M | P2 | `app/registrieren/RegistrierenFormular.tsx` |
| GRW-10 | Trichter-Doku | Schulwahl beendet Messung; `registrierung_fertig` ≠ bestätigt | `lib/nutzung.ts:95–106`; `BestaetigenFormular.tsx:34` | falsche Funnel-Zahlen | Trichter neu (11.2), Verzerrung dokumentieren, `email_bestaetigt` | Entscheidungsqualität | S | P1 | `docs/posthog.md` |
| GRW-11 | Heute nach erstem Bau | „Erste Seite … Weitermachen“ + „Noch nichts angefangen“ + „Erste Übung“ offen | Rundgang 2.4 | Zweifel am Erfolg | Zustände an Stapel/Vorschau koppeln | Aktivierung D1 | S | P2 | `app/Heute.tsx`, `lib/start.ts` |
| GRW-12 | Onboarding | 3 Einstiege + 12er-Tour ohne Hochladen; Checkliste → /mitschriften | Rundgang 5.1/5.2 | Verwirrung | ein Einstieg, Tour 4 Schritte | Aktivierung | S–M | P2 | Tour, Heute |
| GRW-13 | Nach erstem Bau | kein Teilen/Gruppe | `s1-20…png` | verpasster Viral-Moment | Gruppe gründen & Link | Viralität | M | P2 | `app/erste-seite/Assistent.tsx` |
| GRW-14 | /freunde | Plus-Tage-Belohnung bis Ende Gründer-Plus wertlos | `lib/einladen-programm.ts:19–21` | Programm wirkungslos | bis Mai Belohnung = Gruppen-Nutzen/Abzeichen kommunizieren oder Gründer-Plus verlängern | Viralität | S | P2 | `app/freunde` |
| GRW-15 | Landing Vertrauen | kein echtes Beispiel, Gründer nur auf /ueber-uns, Eltern nur im Fuß | `start.txt`, `ueber-uns.txt` | Eltern-/Schüler-Skepsis [Annahme] | Vorher/Nachher, 1 Satz „Wer steckt dahinter“, Eltern-Kasten | Landing-Conversion | S–M | P2 | `app/Landing.tsx` |
| GRW-16 | Demo | USP (Upload, Tutor) nicht erlebbar | Rundgang 4, Schritte 2/7 | Demo überzeugt nicht vom Kern | Beispiel-Foto mit vorbereitetem, echtem Ergebnis abspielen | Landing-Conversion | M | P2 | `app/demo`, `lib/demo.ts` |
| GRW-17 | Landing CTAs | 6 Registrier-CTAs ohne Ort, „Plus gratis nutzen“ = gleicher Link | `Landing.tsx:88, 840, 861, 948`, StartLeiste | keine Lernfähigkeit | `cta_geklickt{ort}` bzw. `?von=` | Messung | S | P2 | `app/Landing.tsx` |
| GRW-18 | Unter 14 | kein Assistent (404), KI gesperrt bis Eltern-OK; nicht messbar | Rundgang 2.2 | Unterstufe kaum aktivierbar | Nicht-KI-Startweg (Lernkarten aus getipptem Text), Eltern-Mail-Erinnerung an das Kind | Reichweite | M | P2 | `app/erste-seite`, Eltern-Flow |
| GRW-19 | Tutor-Kontingent | fehlgeschlagene Frage zählt | `s7-06-tutor-ki-aus.png` | Ärger bei Limit | Fehler nicht zählen | Vertrauen | S | P3 | `app/api/tutor/route.ts` |
| GRW-20 | Startphase-Mail | Vorlauf 30 Tage → Versand ~31.12. (Ferien) [Annahme] | `lib/plaene.ts:42` | geringe Öffnung | Versand 12.–14.1. (nach Ferien) | Conversion-Vorbereitung | S | P3 | Admin → Pläne |

---

## 15 Reduktion (KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD)

| Element | Entscheidung | Begründung |
|---|---|---|
| Hero-Headline „Schularbeit am Freitag? Passt.“ | KEEP | klar, zielgruppennah |
| Hero-Schulsuche | MOVE → Abschnitt „Für Schulen“ | Nebenweg im wichtigsten Bildbereich |
| „Probier's gleich“ (generische Mathe-Aufgabe) | IMPROVE → „aus diesem Heftfoto“ (Aufgabe aus dem gezeigten Foto) | zeigt sonst nicht den USP |
| Preis-Block Startseite | IMPROVE | Gratis-Liste korrigieren, Zeitachse 30.1./April |
| Cookie-Banner | IMPROVE | Leiste statt Karte |
| Registrierung Nachname, Benutzername, Passwort-Pflicht, Statistik-Haken | REMOVE/HIDE (ins Konto) | Reibung ohne Nutzen am Tag 1 |
| Willkommensfenster + „Erste Schritte“ + Untertitel | MERGE | ein Einstieg |
| 12/13-Schritte-Tour, Schritt „Neu dabei“ mit 16 Punkten | REMOVE/HIDE | Funktionsliste statt Handlung |
| Einwilligung im Tutor als Vorbedingung für Upload | MOVE → in den Upload | P0 |
| Erinnerung für eigene Prüfungen | ADD | Rückholimpuls |
| Teilen/Gruppe nach erstem Bau | ADD | Viral-Moment |
| „Das war Plus“-Hinweis | ADD | Wertwahrnehmung vor Mai |
| Einladungs-Leiter mit Plus-Tagen | IMPROVE (Kommunikation) | Belohnung derzeit wertlos |
| Duo-Plan | HIDE | drei Preisideen ohne Preis verwirren |
| Schularbeits-Pass | MOVE → /preise (als Hauptangebot testen) | passt zum Anlass |
| Rückkehr-Heute (2-Minuten-Aufgabe, Revanche, Zeitbudget) | KEEP | stärkster Retention-Baustein |
| Gruppen-Pass | KEEP | beste Viral-Mechanik, ab Mai wirksam |

---

## 16 Meine 5 wichtigsten Punkte

1. **Der Hauptweg zur Aktivierung ist kaputt** (Einwilligung vs. Upload im Assistenten, GRW-01). Das ist ein Code-Fix von Stunden, nicht von Wochen, und wirkt auf jede neue Person ≥ 14.
2. **Der Aktivierungsteil ist ungemessen.** Prepped misst die Registrierung sauber und hört genau dort auf, wo der Wert entsteht. Ohne `upload_fehler`, `bau_fertig`, `frage_beantwortet{eigen}` und `email_bestaetigt` sind alle Growth-Entscheidungen Bauchgefühl.
3. **Eigene Prüfungen holen niemanden zurück.** Prepped sammelt das wertvollste Retention-Signal (Prüfungsdatum) und nutzt es nicht für eine Mail. Unverändert seit 4.12.
4. **Die Preis-Kommunikation braucht in den nächsten 4 Wochen eine Entscheidung:** Preis nennen, Widersprüche auflösen, Bezahlen bis Ende April live – sonst verschwindet Plus mitten in der Matura-Saison ohne Kaufweg.
5. **Aktivierung = „Woche-1-Lerner mit eigenem Stoff“** (≥ 2 Lerntage in 7 Tagen + eigene Seite), nicht „erste korrekte Frage“. „Korrekt“ ist pädagogisch falsch und plan-abhängig.

## 17 Wo ich anderen Experten widersprechen würde (erwartet)

- **Datenschutz/Recht:** Ich erwarte den Reflex „weniger messen“. Ich halte 15–20 zusätzliche, typisierte Ereignisse ohne Inhalte für **verhältnismäßig** und für notwendig, um Kinder-relevante Fehler (wie GRW-01) überhaupt zu sehen. Unter 14 bleibt unberührt. Den Pflicht-Haken „Verstanden“ halte ich dagegen für Juristerei im Funnel ohne Schutzwirkung.
- **Lernwissenschaft:** Wer „korrekt beantwortet“ als Aktivierung vorschlägt, misst Leichtigkeit, nicht Lernen. Abruf zählt, auch falsch.
- **CPO/Funktionsreduktion:** Einverstanden mit radikalem Kürzen – **aber nicht** bei Gruppen-Pass, Rückkehr-Heute und Fehlerheft. Das sind die einzigen Retention- und Viral-Bausteine.
- **CEO/B2B-Fokus:** Wer „Schulen zuerst“ empfiehlt, muss wissen: Jede:r Schüler:in mit Schulbezug ist für die Messung unsichtbar (`hatSchulbezug`). Ein B2B-Wachstum wäre ein Blindflug, solange es keine aggregierte, rechtlich saubere Schul-Kennzahl gibt. B2C-Aktivierung zuerst reparieren, dann B2B.
- **CFO:** Ich würde **nicht** empfehlen, die Startphase am 30.1. ohne Gründer-Plus hart zu beenden, um früher Umsatz zu sehen. Ohne Bezahlweg und mit widersprüchlichen Limits kostet das Vertrauen, das in der Matura-Saison (Mai) mehr wert ist.
- **Design:** Die Landing-Mockups sind hervorragend gestaltet; trotzdem schlägt ein unpoliertes **echtes** Vorher/Nachher die schönste Illustration, solange es keinen Social Proof gibt.
