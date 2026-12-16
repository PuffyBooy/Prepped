# Agent 2 – Senior UX Research: Prepped aus Sicht einer Person, die Prepped nie gesehen hat

Stand 16.12.2026 · Rolle: Senior UX Researcher + Verantwortung für den vollständigen Seiten-Audit
Kennzeichnung: **[Beobachtung]** = auf Screenshot/Text/Code gesehen · **[Annahme]** = plausibel, nicht geprüft · **[Empfehlung]** = mein Vorschlag. Zeiten: **[gem.]** = im Rundgang gemessen (Dev-Modus, Mock-KI), **[gesch.]** = geschätzt.
Alle Screenshot-Pfade relativ zu `/home/user/audit-work/shots/`. Code relativ zu `/home/user/Prepped/`.

---

## 0 Kurzfazit (für Alex)

1. **Der USP ist auf der Website laut und in der App leise.** Die Startseite sagt „Mach ein Foto vom Stoff“ (`web/start-desk-fold.png`). Die App begrüßt danach mit einem Dashboard, dessen **erste, grün hervorgehobene Aufgabe „Klasse beitreten“** ist (`app/leer-heute-full.png`, Code `components/ErsteSchritte.tsx:25`), nicht „Stoff hochladen“. Unter „Lernen ▾“ steht „Mein Stoff“ an **12. und letzter Stelle** (`app/s4-menue-lernen.png`). [Beobachtung]
2. **Der wichtigste Erstweg bricht im zweiten Schritt.** Im Assistenten „Deine erste Seite“ werden die Fotos mit „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ abgewiesen – ohne Link, „Weiter“ bleibt gesperrt (`app/s1-12-erste-seite-upload-fehler-ki-zustimmung.png`). Der Assistent **hätte die Zustimmung selbst in Schritt 3 eingeholt** (`app/erste-seite/Assistent.tsx:162–165`, `texte.ts:75` „Bevor ich baue“), aber der Upload prüft sie schon vorher (`lib/selbst-bauen.ts:59–60`). Folge: 10 Zusatzklicks, Assistent startet von vorn [gem.]. Das ist ein **P0-Reihenfolgefehler** im Kernversprechen.
3. **Nach dem ersten Erfolg „vergisst“ Heute den eigenen Stoff.** Nach gebauter Seite + Test morgen zeigt Heute: „Deine erste Seite … In ein paar Minuten hast du deine erste Lernseite“ (falsch, sie ist fertig), „Weiterlernen: Noch nichts angefangen“, „Bereit für die Tests 0 %“, „Erste Übung machen“ offen, obwohl der Kurz-Check beantwortet ist (`app/s1-25-heute-nach-erster-seite-full.png`). Der Nutzer sieht **nirgends auf Heute seinen eigenen Stoff**. Das zerstört den Aha-Moment am Tag 1.
4. **Zu viel gleichzeitig.** Heute (neu) hat 9 Blöcke und ~20 Klickziele ohne Navigation; Heute (erfahren) 12 Blöcke mit **vier konkurrierenden „Jetzt das“-Aufrufen** („Die offene üben“, Kurz-Revanche, „Dein Plan für 25 Minuten → Los“, „Zur Prüfung“) (`app/s6-11-heute-nach-woche-full.png`). Übungen-Hub: 11 Kacheln, davon 8 „BETA“ (`app/leer-uebungen-full.png`). Tour-Schritt 5 listet 16 „Neu dabei“-Funktionen (`app/s4-tour-05.png`).
5. **Begriffschaos rund um das Kernobjekt.** Dasselbe Ding heißt Stoff, Lernstoff, Lernseite, Seite, Thema, Lernstapel, Stapel, Mitschrift, Unterlagen, Material. „Mitschrift hochladen“ auf Heute führt **nicht** zum Lernseiten-Bau, sondern zu `/mitschriften`, wo die Datei „an die Lehrkraft deines Kurses (oder an den Admin)“ geht (`app/leer-mitschriften.png`) – für Selbstlernende eine Sackgasse.
6. **Demo widerspricht dem USP.** In der Demo führt das hervorgehobene „+ Hochladen“ auf eine **404-Seite** (`app/s3-13-demo-hochladen-handy.png`); der Demo-Rundgang erzählt in 4 von 8 Schritten den Lehrkraft-/Klassen-Ablauf (`texte-web/demo_rundgang.txt`).

**UX-Gesamturteil: 5,0/10** (4.12.: 5,0). Verbessert: Willkommensfenster mit klarer Erstaufgabe, Assistent ab Schritt 3, Probeschularbeit, Fehlerheft, Klär-Chat. Verschlechtert/neu: Einwilligungs-Reihenfolgefehler im Assistenten, mehr Funktionen auf denselben Flächen (BETA-Kacheln, Neu-Kasten, Fokus-Sitzung, Podcast, Gemeinsam-lernen-Räume), Heute ignoriert selbst gebauten Stoff. Kürzester Weg bis zur ersten beantworteten Frage: **29 Klicks** (19 ohne Einwilligungsumweg) [gem.] – das alte Audit nannte ≈ 25 Interaktionen; netto kein Fortschritt.
Mittelwert der 62 bewerteten Seiten/Zustände: Website 5,9 · App 5,3 · gesamt 5,5. Schwächste Kriterien über alle Seiten: **USP-Vermittlung 4,2** und **Beitrag zu Aktivierung/Lernerfolg 4,3**.

---

## 1 Methode und Grenzen

- Grundlage: `rundgang.md` (8 Szenarien, gemessene Klicks/Zeiten), ~70 Screenshots tatsächlich angesehen (Desktop + iPhone 13), Texte `texte-web/*.txt`, `texte/*.txt`, Code-Stellen zur Verifikation.
- Perspektive: 14–18-jährige Schülerin ohne Vorwissen, kommt über Startseite oder Link, hat „morgen/Freitag“ eine Prüfung.
- **Nicht beobachtet:** echte KI-Qualität und -Dauer (Mock: Inhalte passen nicht zum Upload, z. B. Bio-Heft → „Integralrechnung“; das bewerte ich **nicht**), echte Nutzer, Conversion, Google-Login, Eltern-Klick, Bezahlung, Lehrkraft-Sicht, HEIC/Word. Kein Usability-Test → alle Aussagen über Nutzerreaktionen sind **[Annahme]**, abgeleitet aus Heuristiken und gemessenem Klickaufwand.
- Lokale Instanz zeigt „Startphase: Plus gratis bis **31.8.2027**“ (Code-Vorgabe `lib/plaene.ts:42`), die Live-Website „**30. Jänner 2027**“. Ich nehme an, Produktion ist per Admin auf 30.1. gestellt und konsistent [Annahme]. Relevant bleibt: Die Startphase endet in **6 Wochen**, Preise stehen auf „Preis folgt“.
- Fächerauswahl (Chemie, Biologie, Latein, Mathematik) ist Testdaten-Bestand der Instanz; was Produktion anbietet, ist [n. z.]. Dass „Geschichte“ fehlt und die Prüfung darum unter „Mathematik“ landet (Szenario 2), ist aber ein Strukturproblem: **Fach-Auswahl hängt am vorhandenen Bestand, nicht am Schulfach des Nutzers.**

---

## 2 Vollständige Sitemap mit Prüfstatus

Legende: ✅ geprüft (Screenshot angesehen) · 📄 nur Text/Code geprüft · ⛔ nicht zugänglich · ○ nicht geprüft

### 2.1 Öffentliche Website (aus `research/sitemap-live.txt`, 72 URLs)

| Bereich | URLs | Status | Anmerkung |
|---|---|---|---|
| Startseite | `/` | ✅ Desktop fold+full, Handy fold | 10 490 px hoch, 12 Abschnitte |
| Produkt | `/funktionen`, `/so-funktionierts`, `/preise` | ✅ | |
| Zielgruppen | `/fuer-schulen`, `/fuer-eltern`, `/schulen` (Schulsuche), `/fuer-firmen` | ✅ / ✅ / 📄 / 📄 | |
| Demo | `/demo`, `/demo/rundgang`, Demo-App (Schüler:in) | ✅ | Demo als Lehrkraft ○ |
| Hilfe | `/faq`, `/hilfe` | ✅ / 📄 | |
| Ratgeber | `/ratgeber` + 22 Artikel | ✅ Übersicht, ✅ 2 Artikel (`schularbeit-vorbereiten`, `matura-countdown`), ○ 20 Artikel | |
| Tool | `/notenrechner` | ✅ | |
| Über | `/ueber-uns`, `/presse`, `/kontakt` | ✅ / 📄 / 📄 | |
| Recht | `/datenschutz`, `/impressum`, `/nutzungsbedingungen` | ○ | außerhalb UX-Fokus |
| Konto | `/registrieren` (3 Schritte), `/login` | ✅ | Google/Apple-Login ⛔ lokal |
| Englisch | `/en/*` (15 Seiten + 7 Guides) | ○ | nur Existenz geprüft |
| Overlays | Cookie-Banner (alle Seiten), Burger-Menü Handy, Theme-Schalter, FAQ-Akkordeon, Video-Platzhalter „Video kommt bald“ | ✅ Banner, ✅ Platzhalter, ○ Burger geöffnet | |

### 2.2 Angemeldete App (Rolle Schüler:in) – aus `rundgang.md` §1 und `app/`

| Bereich | Route / Zustand | Status |
|---|---|---|
| **Onboarding** | Willkommensfenster (≥14) | ✅ |
| | App-Tour 12 Schritte Desktop / 13 Handy | ✅ alle |
| | Seiten-Touren `/tutor` (3), `/uebungen/matura` (3), `/uebungen/fehlerheft` (1) | ✅ |
| | `/erste-seite` 1/5 Fach · 2/5 Stoff · **2/5 Fehler 403** · 3/5 Wofür · 4/5 Bau · 5/5 fertig · Fehler „Das hat leider nicht geklappt“ | ✅ / ✅ / ✅ / ✅ / ✅ / ✅ / 📄 |
| | `/erste-seite` unter 14 → 404 | ✅ |
| | Karten „Deine erste Seite“, „Erste Schritte 0–4/4“, „Prepped als App“ (Handy) | ✅ |
| **Heute** `/` | neu · nach erster Seite · mit Prüfung · nach Woche (Kurz-Revanche, Zeitplan) · nach KI-Fehler · Handy · unter 14 | ✅ alle |
| **Navigation** | Kopfzeile, Lernen ▾ (12), Gruppen ▾ (5), Konto ▾ (9), Handy-Leiste + Blätter, Suche Strg K, Glocke/Postfach, Feedback-Knopf, Farbmodus | ✅ |
| **Hochladen** | `/hochladen` Formular · KI-Einwilligung fehlt · PDF bereit · Klär-Chat „Wartet auf deine Antwort“ · Bau läuft · Erledigt · **KI-Fehler nach 6 min 40 s** · unleserliches Foto · unter 14 | ✅ alle |
| | `/hochladen/vorschau/[seite]` | ✅ |
| | `/hochladen/meins` (Mein Stoff) leer + gefüllt | ✅ |
| | `/mitschriften` | ✅ |
| | Vorprüfung „abgelehnt“ | ⛔ (Mock lehnt nie ab) |
| **Lernen** | `/faecher` · `/[fach]` · `/[fach]/[thema]` · `/[fach]/[thema]/stoff` · `…/lernkarten` · `…/uebungen` · `…/probetest` | ✅ (Thema-Unterseiten s6-06) |
| | Lernseite: Lernkarte umgedreht, Kurz-Check ausgewertet, Übung Lösung | ✅ |
| | Podcast, „Gemeinsam lernen“-Raum (Kopf an Kopf …) | ✅ sichtbar, ○ benutzt |
| **Üben** | `/uebungen` · `/uebungen/neu` · `/uebungen/[id]` (Bau, fertig, beantwortet, KI-Fehler) · Fehlerheft · Fehler-Training · Matura · Probe-Matura (+ ohne Einwilligung) · Probeschularbeit (Formular, bereit, läuft) · Erklär's mir zurück · Simulationen · Schritte · Dranbleiben · Notenrechner · Wissenslandkarte (+ Fach) | ✅ alle als Leer- oder Beispielzustand; Abgabe/Bewertung Probeschularbeit ○ |
| **Prüfungen** | `/pruefungen` leer · eintragen · **Fehler „Bitte ein Fach wählen.“** · Detail ohne/mit Themen · Lernplan | ✅ |
| **Tutor** | `/tutor` Einwilligung · nach Zustimmung · KI aus · unter 14 · Demo (Altersfrage) · `/chats` leer/81 Chats | ✅ |
| **Gruppen/Schule** | `/gruppen` · `/gruppen/neu` · `/gruppen/beitreten` · `/kurse` · `/abgaben` · `/fragen` | ✅ leer |
| | `/gruppen/[id]`, `/g/…`, `/kurse/…`, `/abgaben/[blatt]`, Challenges, Rangliste | ⛔ (kein Gruppen-/Klassenbestand für neue Konten) |
| **Konto** | `/konto` + profil, schule, plan, sicherheit, benachrichtigungen, darstellung, daten · unter 14 | ✅ |
| **Sonstiges** | `/postfach`, `/suche`, `/freunde`, `/wuensche`, `/merkzettel`, `/formelsammlung`, `/hilfe`, `/so-funktionierts` (angemeldet), 404 | ✅ |
| | `/sprachen` (404 ohne Fach) | ✅ |
| | Offline, Push, App-Installation, Bezahlung | ⛔ |

---

## 3 Seitenbewertung – die große Tabelle

Skala 1–10 je Kriterium. „Inf.-Dichte“ = **Angemessenheit** der Dichte (10 = genau richtig, niedrig = zu voll oder zu leer). „–“ = Kriterium trifft nicht zu. Ø = ungewichteter Mittelwert der vergebenen Noten. Alle Noten **[Beobachtung + Bewertung]**, kein Nutzertest.

| ID | Seite / Zustand | Beleg | Verst. | Visuell | Bedienb. | Inf.-Dichte | Nächste Aktion | Text | USP | Mobil | Konsist. | Aktiv./Lernerf. | **Ø** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| W01 | Startseite gesamt (/) | web/start-desk-full.png | 7 | 8 | 6 | 4 | 6 | 7 | 7 | 5 | 6 | 5 | **6,1** |
| W02 | Hero / erster Bildschirm | web/start-desk-fold.png, start-handy-fold.png | 8 | 8 | 6 | 6 | 6 | 8 | 7 | 4 | 7 | 6 | **6,6** |
| W03 | Navigation öffentlich (Desktop + Burger) | web/*-desk-fold.png | 7 | 7 | 7 | 7 | 7 | 7 | 4 | 6 | 6 | 5 | **6,3** |
| W04 | Cookie-Banner | web/*-fold.png, app/s3-01 | 7 | 6 | 5 | 5 | 7 | 7 | – | 3 | 7 | 4 | **5,7** |
| W05 | So funktioniert's | web/so-funktionierts-*.png | 7 | 7 | 6 | 5 | 6 | 7 | 7 | 6 | 4 | 5 | **6,0** |
| W06 | Funktionen | web/funktionen-*.png | 5 | 7 | 5 | 3 | 5 | 6 | 4 | 5 | 6 | 4 | **5,0** |
| W07 | Preise | web/preise-*.png | 6 | 8 | 6 | 4 | 7 | 7 | 3 | 6 | 4 | 5 | **5,6** |
| W08 | FAQ | web/faq-*.png | 8 | 7 | 8 | 7 | 6 | 8 | 5 | 7 | 7 | 5 | **6,8** |
| W09 | Für Schulen | web/fuer-schulen-*.png | 6 | 7 | 6 | 4 | 6 | 6 | 4 | 6 | 5 | 4 | **5,4** |
| W10 | Für Eltern | web/fuer-eltern-*.png | 8 | 7 | 7 | 7 | 5 | 8 | 6 | 6 | 7 | 5 | **6,6** |
| W11 | Über uns | web/ueber-uns-*.png | 8 | 6 | 7 | 7 | 6 | 8 | 8 | 7 | 7 | 4 | **6,8** |
| W12 | Ratgeber-Übersicht | web/ratgeber-*.png | 7 | 7 | 7 | 6 | 5 | 7 | 3 | 7 | 7 | 3 | **5,9** |
| W13 | Ratgeber-Artikel (2 geprüft) | web/ratgeber_*-full.png | 8 | 7 | 7 | 6 | 4 | 8 | 4 | 7 | 7 | 3 | **6,1** |
| W14 | Notenrechner (öffentlich) | web/notenrechner-*.png | 7 | 6 | 7 | 6 | 5 | 8 | 1 | 6 | 6 | 2 | **5,4** |
| W15 | Demo-Einstieg /demo | web/demo-*.png | 7 | 8 | 6 | 6 | 7 | 7 | 3 | 6 | 6 | 5 | **6,1** |
| W16 | Demo-Rundgang /demo/rundgang | web/demo_rundgang-*.png | 6 | 7 | 6 | 6 | 5 | 7 | 3 | 6 | 3 | 3 | **5,2** |
| W17 | Demo-App (Heute, Tour, Hochladen=404) | app/s3-12…s3-19 | 5 | 7 | 4 | 4 | 4 | 6 | 2 | 5 | 3 | 3 | **4,3** |
| W18 | Footer öffentlich | web/start-desk-full.png | 7 | 6 | 7 | 5 | 6 | 7 | – | 6 | 6 | 4 | **6,0** |
| W19 | Registrierung Schritt 1 | app/s1-02, web/registrieren-* | 8 | 7 | 6 | 6 | 8 | 8 | 2 | 7 | 7 | 6 | **6,5** |
| W20 | Registrierung Schritt 2 | app/s1-05-…-full.png | 5 | 6 | 4 | 3 | 6 | 6 | 1 | 5 | 5 | 4 | **4,5** |
| W21 | E-Mail bestätigen (Schritt 3) | app/s1-07 | 8 | 7 | 7 | 7 | 8 | 8 | – | 7 | 7 | 6 | **7,2** |
| W22 | Login | web/login-*.png | 6 | 7 | 6 | 5 | 6 | 7 | – | 6 | 5 | 5 | **5,9** |
| A01 | Willkommensfenster | app/s1-09 | 8 | 8 | 7 | 7 | 8 | 8 | 7 | 7 | 6 | 8 | **7,4** |
| A02 | App-Tour (12/13 Schritte) | app/s4-tour-01…13 | 5 | 7 | 4 | 2 | 3 | 5 | 3 | 4 | 5 | 2 | **4,0** |
| A03 | Erste Seite 1–2 inkl. 403-Fehler | app/s1-10, s1-11, s1-12 | 6 | 7 | 2 | 7 | 3 | 5 | 8 | 6 | 4 | 1 | **4,9** |
| A04 | Erste Seite 3–5 (Wofür, Bau, Fertig) | app/s1-17…s1-20 | 8 | 8 | 8 | 7 | 8 | 8 | 7 | 7 | 7 | 8 | **7,6** |
| A05 | Lernseiten-Vorschau nach Bau | app/s1-21…s1-24 | 7 | 7 | 6 | 7 | 4 | 7 | 6 | 6 | 5 | 6 | **6,1** |
| A06 | Heute – neues Konto | app/leer-heute-full.png | 5 | 7 | 5 | 3 | 3 | 6 | 3 | 5 | 4 | 3 | **4,4** |
| A07 | Heute – nach erster Seite | app/s1-25-…-full.png | 4 | 7 | 4 | 4 | 4 | 5 | 2 | 5 | 3 | 3 | **4,1** |
| A08 | Heute – Rückkehr nach 1 Woche | app/s6-11-…-full.png | 6 | 7 | 6 | 3 | 5 | 6 | 5 | 4 | 6 | 6 | **5,4** |
| A09 | Heute – Handy | app/leer-heute-handy*.png, s6-11-…-handy | 5 | 6 | 5 | 3 | 4 | 6 | 3 | 4 | 5 | 3 | **4,4** |
| A10 | Hauptnavigation Desktop (Lernen ▾ 12 Punkte) | app/s4-menue-*.png | 5 | 7 | 5 | 3 | 6 | 6 | 3 | – | 5 | 5 | **5,0** |
| A11 | Hauptnavigation Handy (Leiste + Blätter) | app/s4-menue-*-handy.png | 6 | 7 | 6 | 4 | 7 | 6 | 4 | 7 | 6 | 5 | **5,8** |
| A12 | Hochladen – Formular | app/s2-02-…-full.png, leer-hochladen-handy | 5 | 6 | 4 | 3 | 5 | 5 | 8 | 3 | 5 | 5 | **4,9** |
| A13 | Hochladen – Klär-Chat & Baustatus | app/s2-04…s2-07 | 6 | 6 | 6 | 5 | 6 | 6 | 8 | 5 | 5 | 6 | **5,9** |
| A14 | Hochladen – KI-Fehler | app/s7-04 | 3 | 5 | 2 | 6 | 2 | 2 | – | 5 | 4 | 1 | **3,3** |
| A15 | Mitschriften (/mitschriften) | app/leer-mitschriften.png | 4 | 7 | 5 | 6 | 5 | 5 | 2 | 6 | 2 | 2 | **4,4** |
| A16 | Mein Stoff | app/s1-26, leer-hochladen-meins | 6 | 7 | 6 | 6 | 5 | 4 | 7 | 6 | 5 | 5 | **5,7** |
| A17 | Fächer | app/s8-01, s1-28 | 5 | 6 | 6 | 5 | 5 | 4 | 3 | 6 | 5 | 4 | **4,9** |
| A18 | Themenseite (/fach/thema) | app/s6-03, s8-03 | 6 | 7 | 5 | 3 | 4 | 6 | 5 | 5 | 5 | 6 | **5,2** |
| A19 | Lernseite (Stoff) | app/s6-04, s8-04 | 7 | 7 | 6 | 6 | 6 | 7 | 6 | 5 | 6 | 7 | **6,3** |
| A20 | Übungen-Hub (11 Kacheln) | app/leer-uebungen-full.png | 4 | 7 | 4 | 2 | 5 | 6 | 4 | 4 | 4 | 4 | **4,4** |
| A21 | Neues Übungsset | app/leer-uebungen-neu-full.png | 6 | 7 | 5 | 4 | 6 | 6 | 3 | 5 | 5 | 5 | **5,2** |
| A22 | Übungsset bearbeiten | app/s6-08, s6-09 | 7 | 7 | 7 | 5 | 6 | 7 | 6 | 5 | 6 | 7 | **6,3** |
| A23 | Lernkarten (Block auf Lernseite) | app/s1-21, s1-22 | 7 | 6 | 6 | 7 | 6 | 6 | 6 | 6 | 6 | 6 | **6,2** |
| A24 | Fehlerheft + Fehler-Training | app/s6-12, s6-13, leer-uebungen-fehlerheft | 8 | 8 | 7 | 6 | 8 | 8 | 5 | 6 | 6 | 8 | **7,0** |
| A25 | Tutor – leer + KI-Einwilligung | app/s1-13, leer-tutor | 5 | 6 | 3 | 3 | 4 | 5 | 4 | 4 | 4 | 3 | **4,1** |
| A26 | Tutor – KI nicht erreichbar | app/s7-06 | 7 | 6 | 5 | 7 | 6 | 7 | – | 6 | 6 | 3 | **5,9** |
| A27 | Probeschularbeit | app/s2-20…s2-24 | 7 | 8 | 7 | 6 | 7 | 7 | 7 | 6 | 6 | 7 | **6,8** |
| A28 | Matura-Training / Probe-Matura | app/s5-03…s5-05, leer-uebungen-probe-matura | 6 | 7 | 5 | 5 | 5 | 7 | 3 | 5 | 4 | 5 | **5,2** |
| A29 | Wissenslandkarte | app/s5-01, s5-02 | 3 | 5 | 3 | 4 | 2 | 4 | 2 | 5 | 4 | 2 | **3,4** |
| A30 | Prüfungen (Liste, Eintragen, Detail) | app/s2-10…s2-19, leer-pruefungen | 7 | 7 | 4 | 5 | 7 | 7 | 6 | 6 | 5 | 7 | **6,1** |
| A31 | Gruppen (leer, gründen, beitreten) | app/leer-gruppen*.png | 7 | 7 | 7 | 6 | 7 | 7 | 3 | 6 | 6 | 4 | **6,0** |
| A32 | Kurse / Abgaben (leer) | app/leer-kurse, leer-abgaben | 6 | 6 | 5 | 6 | 5 | 6 | 1 | 6 | 5 | 2 | **4,8** |
| A33 | Konto – Übersicht | app/leer-konto.png | 7 | 7 | 6 | 5 | 5 | 7 | 1 | 6 | 6 | 2 | **5,2** |
| A34 | Konto – Mitgliedschaft / Plus | app/leer-konto-plan.png, leer-preise | 5 | 8 | 5 | 3 | 3 | 6 | 2 | 5 | 3 | 3 | **4,3** |
| A35 | Konto – Unterseiten (Profil … Daten) | app/leer-konto-*.png | 7 | 6 | 6 | 5 | 5 | 6 | – | 6 | 6 | 2 | **5,4** |
| A36 | Suche (Strg K) / Postfach | app/s4-suche-strg-k, leer-postfach | 7 | 7 | 7 | 6 | 6 | 7 | 3 | 5 | 6 | 4 | **5,8** |
| A37 | BETA-Satelliten (Erklär's, Simulationen, Schritte, Dranbleiben, Notenrechner-App) | app/s5-08, leer-uebungen-*.png | 5 | 6 | 5 | 5 | 5 | 6 | 3 | 5 | 4 | 4 | **4,8** |
| A38 | 404-Seite | app/s3-13, s1-32 | 8 | 8 | 6 | 7 | 6 | 8 | – | 7 | 7 | 2 | **6,6** |
| A39 | Unter-14-Zustände | app/s1-30…s1-36 | 6 | 6 | 3 | 6 | 4 | 6 | 2 | – | 3 | 2 | **4,2** |
| A40 | Kleinseiten (Formelsammlung, Merkzettel, Chats, Freunde, Wünsche, Hilfe) | app/leer-*.png, s8-06 | 7 | 6 | 6 | 6 | 5 | 7 | 3 | 6 | 5 | 3 | **5,4** |

**Mittelwerte:** Website 5,9 · App 5,3 · alle 62 Seiten/Zustände 5,5. Nach Kriterium: Verständlichkeit 6,3 · Visuell 6,8 · Bedienbarkeit 5,6 · Informationsdichte 5,1 · Nächste Aktion 5,4 · Text 6,5 · **USP 4,2** · Mobil 5,6 · Konsistenz 5,3 · **Aktivierung/Lernerfolg 4,3**.

**Lesart:** Die Website ist im Mittel besser als die App (5,9 vs. 5,3). Die App verliert vor allem bei *Informationsdichte*, *Nächste Aktion* und *USP*. Die zehn schwächsten Stellen liegen fast alle **im ersten Tag** eines neuen Kontos: KI-Fehler (3,3), Wissenslandkarte (3,4), App-Tour (4,0), Heute nach erster Seite (4,1), Tutor-Einwilligung (4,1), Unter-14 (4,2), Mitgliedschaft (4,3), Demo-App (4,3), Heute neu (4,4), Heute Handy (4,4). Stark sind die Stellen, an denen *eine* Aufgabe im Mittelpunkt steht: Assistent Schritt 3–5 (7,6), Willkommensfenster (7,4), Fehlerheft (7,0), Probeschularbeit (6,8).

---

## 4 Seite für Seite: gut / schlecht / überflüssig / fehlt / Maßnahme / Aufbau

Format je Seite: **+** gut · **–** schlecht · **∅** überflüssig/entfernen · **?** fehlt · **⇄** zusammenführen/verschieben/später zeigen/umbenennen · **▤** konkreter Aufbau von oben nach unten.

### 4.1 Öffentliche Website

**W01/W02 Startseite + Hero** (`web/start-desk-fold.png`, `start-desk-full.png`, `start-handy-fold.png`)
+ Headline „Schularbeit am Freitag? Passt.“ ist die beste Zeile des Produkts: konkret, schülernah, österreichisch. Subline „Mach ein **Foto vom Stoff**. Prepped baut daraus Lernseite, Lernkarten und Übungen.“ trifft den USP in einem Satz. Visual rechts zeigt genau die Transformation (Heftfoto → Lernseite → Lernkarte → Probetest).
– 12 Abschnitte, 10 490 px Höhe [gem., `research/web-messung.json`]. Der USP wird nach dem Hero dreimal wiederholt („Dein Stoff rein. Alles zum Lernen raus.“, „Drei Schritte. Null Chaos.“, „Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch.“) und dann von Cockpit, Tutor, Gruppen-Rangliste, Lehrkraft, Preis, Ratgeber, FAQ verdünnt.
– Hero-Formular „Schule suchen · Finde deine Schule“ steht als zweite Aktion direkt unter der Subline: Für eine Selbstlernerin ist das eine irrelevante Entscheidung (B2B-Spur im B2C-Hero).
– Handy: Cookie-Banner verdeckt ab „am Freitag?“ alles inkl. „Passt.“ und CTA (`web/start-handy-fold.png`). Erster Eindruck auf dem Gerät der Zielgruppe = Rechtstext.
– „Prepped in 28 Sekunden“-Video und auf `/so-funktionierts` „Video kommt bald“ → zwei Aussagen über dasselbe Video [Beobachtung `texte-web/start.txt`, `web/so-funktionierts-desk-fold.png`]. [Annahme: das Startseiten-Video ist eine Animation, kein echtes Video – prüfen.]
– „Drei Schritte“ (Startseite) vs. „5 Schritte, einmal eingerichtet“ (So funktioniert's) vs. „In acht Schritten“ (Demo-Rundgang) vs. „Vier kurze Schritte“ (Heute) – vier verschiedene Schrittzahlen für denselben Ablauf.
∅ Gruppen-Rangliste mit „Lena 1 240 / Du 1 130“ und Prüfungskalender auf der Startseite; Lehrkraft-Abschnitt; Ratgeber-Teaser.
? Ein Beweis mit echtem Material (Vorher/Nachher an einem echten Heftfoto, z. B. Bio-Mitose), Hinweis „funktioniert mit Handschrift“, ehrliche Bauzeit („ca. 1–2 Minuten“ – [Annahme], muss gemessen werden).
⇄ „Schule suchen“ → Footer/„Für Schulen“. Gruppen → Funktionen. Preise-Block auf 1 Zeile kürzen.
▤ 1) Hero: Headline · Subline · **ein** Knopf „Foto hochladen – gratis“ · Zweitlink „Erst ansehen (ohne Konto)“ → interaktive Demo mit Beispiel-Heftfoto · rechts Transformation. 2) „So geht's in 3 Schritten“ (Foto → Lernseite & Karten → Probetest vor der Schularbeit). 3) Vorher/Nachher an einem echten Heftfoto (scrollbar). 4) „Was du bekommst“: 4 Kacheln (Lernseite, Lernkarten, Übungen mit neuen Zahlen, Probeschularbeit mit Note). 5) Tutor „Tipps statt Lösungen“ (für Eltern wichtig). 6) Preis in einer Zeile + FAQ (5). 7) Abschluss-CTA. Ziel: ≤ 5 000 px.

**W03 Navigation öffentlich**
+ Kurz, klar, aktiver Zustand unterstrichen, „Kostenlos starten“ immer sichtbar.
– „Demo“ fehlt in der Kopfzeile (nur Footer und Hero-Link „Erst mal ohne Anmeldung ausprobieren“). „Für Schulen“ steht gleichrangig zu „Preise“, während Eltern nur im Footer vorkommen.
⇄ Kopfzeile: So funktioniert's · Preise · Demo · Für Eltern & Schulen (Unterseite mit zwei Spalten) · Anmelden · [Kostenlos starten]. „Funktionen“ und „Ratgeber“ in den Footer.

**W04 Cookie-Banner**
+ Ehrlicher Text, „Unter 14? Dann wähl bitte ‚Nur nötige‘“ ist vorbildlich.
– Deckt auf jeder `*-handy-fold.png` 60–70 % des Bildschirms; auf Desktop das CTA-Feld des Heros. 76 Wörter.
▤ Untere Leiste, max. 2 Zeilen: „Nur nötige Cookies – oder hilf uns mit anonymer Nutzungsstatistik.“ [Nur nötige] [Statistik erlauben] · „Mehr“. Unter-14-Hinweis bleibt im „Mehr“-Text und als Vorauswahl.

**W05 So funktioniert's** (`web/so-funktionierts-desk-fold.png`)
+ „Vom Heftfoto zur Schularbeit.“ ist präzise; Schrittleiste 1–5 mit Ziel „Schularbeit bereit“ ist die beste visuelle Erklärung des Ablaufs.
– Großer Video-Player mit Play-Knopf und Badge „Video kommt bald“: Ein Platzhalter, der wie ein Knopf aussieht, ist ein Frustklick [Annahme].
? Was passiert, wenn das Foto schlecht ist? Wie lang dauert der Bau? Was kostet es nach dem 30.1.?
⇄ Video-Platzhalter ersetzen durch 3 Standbilder aus der echten App. Kann mit der Startseite zusammenwachsen (Startseite Abschnitt 2 = Kurzfassung, diese Seite = Detail).

**W06 Funktionen** (`web/funktionen-desk-fold.png`)
+ Fünf farbige Bereichs-Kacheln sind optisch klar.
– „Alles für die Schularbeit.“ + „5 Bereiche, ein Ziel“ + „Hier ist alles, was Prepped kann“ → Funktionskatalog statt Nutzen. Podcast, Pass, Challenges, Schule tauchen auf, bevor der Kern verstanden ist. USP verwässert.
⇄ Umbenennen in „Was Prepped aus deinem Stoff macht“; Reihenfolge Lernen → Üben & Prüfen → Tutor; „Gemeinsam“ und „Organisieren“ als Unterpunkt „Außerdem“.

**W07 Preise** (`web/preise-desk-fold.png`)
+ „Alles gratis. Auch Plus.“ und das Ticket-Motiv sind sympathisch und ehrlich („Es startet kein Abo“).
– Ein Neuling muss vier Konzepte parsen: Startphase, Gründer-Vorteil (+3 Monate), Gratis vs. Plus, und laut FAQ einen „Gruppen-Pass“; in der App zusätzlich „Duo“ und „Schularbeits-Pass“ (`app/leer-konto-plan.png`). Plus-Preis „folgt“ sechs Wochen vor Ende der Startphase.
– Gratis-Grenzen sind die eigentliche Entscheidungsinformation („3 Lernstapel pro Monat“, „KI-Tutor 10 Fragen“) – aber „Lernstapel“ ist ein Wort, das ein Neuling nicht kennt.
▤ 1) „Jetzt: alles gratis bis 30.1.2027. Danach bleibt Gratis.“ 2) Zwei Spalten Gratis / Plus mit **Alltagseinheiten**: „3 Uploads pro Monat (je bis 50 Fotos)“ statt „3 Lernstapel“. 3) Preis Plus (Zahl oder Spanne – bis dahin „ab Februar, vorher per Mail angekündigt“). 4) Schulen: ein Satz + Link. Duo/Pass erst zeigen, wenn es sie gibt.

**W08 FAQ** – + Suche, Themenfilter, persönliche Antwort-Zusage; kurz und gut. – Nur 10 Fragen; die drängendsten Erstnutzer-Fragen fehlen: „Wie lange dauert es, bis meine Lernseite fertig ist?“, „Was, wenn die KI etwas falsch macht?“, „Kann meine Lehrkraft sehen, was ich hochlade?“ (laut `app/s1-26-mein-stoff.png` **ja**: „außer dir nur deine Lehrkräfte im Fach und der Admin“). ▤ Diese drei ergänzen, Antwort zur Lehrkraft-Sichtbarkeit offen formulieren.

**W09 Für Schulen** (`web/fuer-schulen-desk-fold.png`) – + professionell, klare Lehrkraft-Story („Stoff rein. Lernseite raus. … Du prüfst und gibst frei“). – Gleiches Versprechen wie für Schüler, aber anderer Besitzer des Stoffs: Hier ist es **der Stoff der Lehrkraft**. Wer beide Seiten liest, fragt sich, wessen Stoff es eigentlich ist. 826 Wörter. ⇄ Hero für Schulen auf „Eure Schüler:innen lernen mit eurem Unterricht – nicht mit irgendeinem Lehrbuch“ ausrichten; Schüler-Upload als Brücke zeigen („Schüler:innen laden Heftfotos hoch, du siehst sie im Fach“).

**W10 Für Eltern** – + Beste Zielgruppenseite: „Was Ihr Kind mit Prepped macht, was die KI darf und was es kostet“; Unter-14-Ablauf in 4 Schritten verständlich. – „Ohne Zustimmung: Lernseiten, Lernkarten, Gruppen … gehen trotzdem“: Für Selbstlernende stimmt das praktisch nicht, denn Lernseiten aus eigenem Stoff baut **nur** die KI (`rundgang.md` 2.2 Schritt 6). Erwartungsbruch für Kind und Eltern. ▤ Satz ersetzen: „Ohne Zustimmung kann Ihr Kind fertige Lernseiten seiner Klasse nutzen. Lernseiten aus dem eigenen Heft baut die KI – dafür braucht es Ihr OK.“ Handy: Banner verdeckt Einstieg (`web/fuer-eltern-handy-fold.png`).

**W11 Über uns** – + „Prepped ist entstanden, weil es keine gute Möglichkeit gab, wirklich mit dem eigenen Stoff aus dem Unterricht zu lernen.“ – **der klarste USP-Satz der gesamten Website**, versteckt auf einer Seite, die kaum jemand liest. Ehrliche Regeln. ⇄ Diesen Satz (gekürzt) auf Startseite Abschnitt 2 übernehmen.

**W12/W13 Ratgeber + Artikel** – + Gute, konkrete Inhalte (Matura-Termine, 7–10-Tage-Plan), SEO-tauglich. – Die Artikel enden ohne Brücke zur Funktion „Lad den Stoff hoch, Prepped macht die Checkliste“; nächste Aktion schwach (NA 4–5). ▤ Am Ende jedes Artikels ein Kasten: „Dein Stoff für diese Schularbeit? Foto hochladen → Checkliste + Probetest in Minuten.“

**W14 Notenrechner** – + Rechtlich sauber („In Österreich gibt es keinen gesetzlichen Notenschlüssel in Prozent“), nützlich, ohne Konto. – USP-neutral; im App-Menü ein zweites Mal als BETA (`/uebungen/notenrechner`). ⇄ In der App: aus „Lernen ▾“ entfernen, nur auf Prüfungsdetail „Was brauche ich für den Zweier?“ verlinken.

**W15 Demo-Einstieg** (`web/demo-desk-fold.png`) – + „Ohne Login. Ohne E-Mail. Probier es aus.“, Rollenwahl klar. – Der Satz „der KI-Tutor antwortet nicht und Hochladen ist aus“ heißt: **genau der USP ist in der Demo nicht erlebbar**. Die Schüler-Demo ist eine fertige „Beispielklasse“ – also Lehrer-Stoff, nicht eigener Stoff. ▤ Demo neu: „Probier's mit einem Beispiel-Heftfoto“ → vorgefertigtes Foto (Bio „Mitose“) → zuvor gebaute Lernseite wird mit kurzer Bau-Animation „aufgebaut“ → Lernkarte umdrehen → 3 Quizfragen → „Jetzt mit deinem Heft: Konto anlegen“.

**W16 Demo-Rundgang** (`web/demo_rundgang-desk-fold.png`) – + Scroll-Story ist schön. – Eigener Header (anderes Logo-Layout, nur „So funktioniert Prepped“ + „Ausprobieren“), Slogan „Be prepared.“ statt „Be prepped.“ – Konsistenzbruch (KON 3). Schritte 01, 02, 07, 08 sind Lehrkraft/Klasse; für Schüler:innen erzählt der Rundgang nicht „mein Stoff“, sondern „Stoff der Lehrkraft“. ⇄ In zwei Rundgänge teilen (Schüler: 5 Schritte ab Heftfoto; Lehrkraft: bestehender) oder Lehrkraft-Schritte entfernen.

**W17 Demo-App** (`app/s3-12-demo-heute-handy.png`, `s3-13-…`) – – Sofort 12-Schritte-Tour als Overlay; „+ Hochladen“ in der Leiste ist hervorgehoben und führt auf **404 „Hier gibt's nichts zum Abhaken.“**; Tutor fragt nach Alter, antwortet aber nicht; Übungsset „In der Demo geht das nicht – an eurer Schule schon“. Eine Demo, in der die drei Kernversprechen gesperrt sind, demonstriert das Gegenteil. ▤ In der Demo „+“ auf eine Demo-Hochladen-Seite mit Beispielfoto führen (siehe W15); Tour auf 3 Schritte; Sperren als freundlicher Hinweis mit Registrierungs-CTA statt 404.

**W18 Footer** – + vollständig. – 18 Links in 5 Spalten; „Firmen & Sponsoring“ für Schüler irrelevant. Ok als Sammelstelle.

**W19 Registrierung 1** (`web/registrieren-desk-fold.png`) – + Live-Prüfung Benutzername, sinnvolle Hilfetexte, „Anmelden geht später auch ohne Passwort“. – 5 Pflichtfelder inkl. **Nachname** und **Benutzername** zusätzlich zur E-Mail; native englische Validierung im Test („Please fill out this field.“ – im deutschen Browser deutsch, [Beobachtung `rundgang.md` §0]). ▤ Pflicht: Vorname, E-Mail, Passwort. Benutzername automatisch vorschlagen (änderbar im Konto), Nachname optional/später.

**W20 Registrierung 2** (`app/s1-05-registrieren-schritt2-full.png`) – + Ehrlich, Alter ohne Geburtsdatum. – Fünf Blöcke: Code von Lehrkraft, Schule, „Ohne Schule weiter“, Schul-Code, Alter, **Statistik-Hinweis mit Pflichthaken „Verstanden“**, der wie ein Info-Kasten aussieht – ein Klick auf „Account anlegen“ scheitert am versteckten Pflichtfeld (`rundgang.md` 2.1 #8). Drei Felder sind Schul-/B2B-Spur, die eine Selbstlernerin gar nicht betreffen. ▤ Schritt 2 = nur „Bist du mindestens 14?“ (Ja/Nein) + bei Nein Eltern-Mail. Statistik-Hinweis als Satz unter dem Knopf („Mit dem Anlegen … Statistik … Datenschutz“), kein Haken – rechtlich mit Datenschutz-Agent klären. Schule/Code: nach dem ersten Erfolg in der App fragen („Bist du in einer Klasse? Code eingeben“).

**W21 E-Mail bestätigen** – + klar, Code 6-stellig, „Später bestätigen“. – Kopfzeile der App ist schon sichtbar (angemeldet) – der Nutzer könnte wegnavigieren; ok, da „später“ erlaubt.

**W22 Login** (`texte-web/login.txt`) – + Passkey, Code per Mail, „Auf diesem Gerät merken“. – „Sacré Coeur? Hier anmelden“ ist für 99 % der Besucher ein Rätsel und wirkt wie ein Fremdkörper. Links-Panel „Vokabeln · Übersetzen · Probetest“ sagt nichts über eigenen Stoff. ⇄ Schul-Login als „Mit deiner Schule anmelden“ (generisch, Schulsuche).

### 4.2 Angemeldete App – Onboarding

**A01 Willkommensfenster** (`app/s1-09-…png`) – + Das stärkste Stück Onboarding: eine Frage, eine klare Empfehlung („Ja, erste Seite bauen · ca. 3 Minuten · die App lernst du dabei kennen“), Alternative, „Später“. – Text sagt „gibst mir etwas Stoff aus dem Unterricht“ – gut; aber „Nur kurz umschauen“ führt in die schlechteste Fläche (A02). ? Dritter Weg „Mit Beispiel-Heftfoto ausprobieren“ für Leute ohne Heft in Reichweite (Szenario 8: kein Material → nur Tour). ⇄ „Nur kurz umschauen“ → „Erst ein Beispiel ansehen“.

**A02 App-Tour** (`app/s4-tour-01…13`, `s4-tour-05.png`) – – 12/13 Klicks, alle auf `/`, nur Navigation wird angeleuchtet. Schritt 4 zählt 9 Bereiche auf, Schritt 5 **16 neue Funktionen** (Vokabeltrainer, SQL, ER-Diagramme, Physik-Simulationen …) – für eine 14-Jährige mit Bio-Test morgen pure Überforderung. Schritt 10 „Strg+K (am Mac ⌘K)“ auch auf dem Handy. End-Links „Fächer ansehen · Tutor fragen · Freunde einladen“ – **kein Link zum Hochladen** (`rundgang.md` 5.2). ∅ Schritt 5 komplett entfernen; „Neu dabei“ gehört in einen Changelog für Wiederkehrer. ▤ Tour auf 4 Schritte: (1) „Hier lädst du deinen Stoff hoch“ → (+) (2) „Hier findest du alles, was daraus wird“ → Lernen (3) „Heute sagt dir, was als Nächstes dran ist“ (4) „Hängst du? Frag den Tutor“ – Ende mit Knopf „Jetzt Foto hochladen“.

**A03 Erste Seite 1–2 + Fehler** (`app/s1-10`, `s1-11`, `s1-12`) – + Fortschrittsleiste „1 von 5“, Chips statt Dropdown, „Weiß ich nicht – KI erkennt es“, „Fotos werden ohne Standort-Daten gespeichert“. – **P0**: Upload scheitert an fehlender KI-Einwilligung, Fehler 3× rot wiederholt, ohne Link, ohne Erklärung, „Weiter“ gesperrt. Nutzer muss selbst Tutor finden, Tour überspringen, Haken, Einverstanden, zurück – dann **startet der Assistent bei 1/5** (Fach nicht gemerkt). Dateiname wird von .png zu .jpg (`heft-bio-1-zelle.jpg`) – kleine Irritation. Pflichthaken „Ich darf diese Unterlagen hochladen“ **vor** der Dateiwahl: Dateiwahl ist gesperrt, bis man den Haken findet. ▤ Schritt 2: großer Bereich „Foto machen / Dateien wählen“ sofort aktiv; darunter **ein** kombinierter Hinweis mit **einem** Haken: „Das ist Schulstoff, den ich hochladen darf, und ich bin einverstanden, dass eine KI (Anthropic, USA) daraus Lernseiten baut. [Details]“ – das ersetzt die separate Tutor-Einwilligung für diesen Weg (rechtliche Gleichwertigkeit mit Datenschutz klären). Upload erst serverseitig verarbeiten, wenn der Haken gesetzt ist.

**A04 Erste Seite 3–5** (`s1-17…s1-20`) – + Vorbildlich: „Lernst du für etwas Bestimmtes? Freiwillig“, Datum → Prüfung wird angelegt, Bau-Checkliste mit Häkchen, „Während du wartest“-Tipps, „Du kannst die App auch schließen“, Erfolgsseite mit **einer** Hauptaktion „Seite ansehen“. – Erfolgsseite: „Zur Startseite“ ist lime (primär) gestylt, „Seite ansehen“ schwarz – zwei gleich laute Knöpfe; wer „Zur Startseite“ wählt, verpasst den Aha-Moment. Bau-Tipp „Unter Lernen findest du alle Fächer“ – aber der Stoff liegt unter „Mein Stoff“ (12. Punkt). ▤ 5/5: nur „Lernseite öffnen →“ als Primärknopf; darunter klein „Noch ein Foto hochladen“; „Zur Startseite“ als Textlink.

**A05 Lernseiten-Vorschau** (`s1-21…s1-24`) – + Klare Bausteine: Text, Merke, Lernkarten, Kurz-Check, Übung mit „Lösung anzeigen“; ehrlicher KI-Hinweis. – Rücklink „← Lernseiten bauen“ statt „← Mein Stoff/Fach“; Label „VORSCHAU“ suggeriert „noch nicht echt“; Aufruf zählt nicht als „Weiterlernen“ und der beantwortete Kurz-Check nicht als „Erste Übung“ (`rundgang.md` 2.4). Am Seitenende keine nächste Aktion. ▤ Unten: „Fertig mit dem Lesen? → 10 Übungsfragen dazu“ · „Lernkarten üben (12)“ · „Für Test am 17.12. auf die Checkliste“. „VORSCHAU“ → entfernen, wenn die Seite freigegeben (nur für mich) ist.

### 4.3 Heute / Dashboard

**A06 Heute – neu** (`app/leer-heute-full.png`) – + Ruhige Gestaltung, Wochenziel mit „Ausweichtag“ ist psychologisch klug. – Drei parallele Onboarding-Angebote (Willkommensfenster, Untertitel „Vier kurze Schritte“, Karte „Erste Schritte 0/4“). Erste Karte und einziger Lime-Knopf: **„Klasse beitreten – Code eingeben“** (`components/ErsteSchritte.tsx:25,112`: der erste offene Schritt wird lime). „Mitschrift hochladen“ → `/mitschriften` (`ErsteSchritte.tsx:26`), also **nicht** zum Lernseiten-Bau. „Neues Übungsset **aus deinem Stoff**“ für jemanden, der keinen Stoff hat. Leeres Wochenziel (5 graue Balken) und „Tageziel 0 % · Serie 0 Tage“ = drei Null-Zähler, die am Tag 1 entmutigen [Annahme]. „Klasse beitreten“ und „Prüfung eintragen“ je doppelt. Startphase-Badge = Werbung in der Arbeitsfläche.
**A07 Heute – nach erster Seite** (`s1-25-…-full.png`) – – siehe Kurzfazit Punkt 3: falsche Statusmeldung, eigener Stoff unsichtbar, Fortschritt 0 %, „Erste Übung“ nicht erkannt. Positiv: Countdown „1 Tag · Test · Biologie“ ist groß und klar.
**A08 Heute – erfahren** (`s6-11-…-full.png`) – + Hier entfaltet Heute echten Wert: „Zuletzt am 9.12. … Die eine offene schaffst du in etwa 2 Minuten“, Kurz-Revanche, „Wie viel Zeit hast du heute? 10/25/60 Min“ mit Plan aus 4 Schritten. – 12 Blöcke, ~45 Klickziele; vier konkurrierende Primäraktionen; „Neu bei Prepped“-Kasten mit 4 Spalten am Ende; Tutor-Eingabe in der Mitte bricht den Lernfluss.
**A09 Heute – Handy** (`leer-heute-handy.png`) – – Erster Bildschirm: Begrüßung, Weiterlesen, Startphase-Badge, „Prepped als App“-Anleitung; Wochenziel angeschnitten. Unten Leiste + Feedback-Bubble + Next-Dev-Badge überlagern Inhalte. Die wichtigste Aktion (Foto hochladen) ist nur das „+“.
→ Konkreter Aufbau siehe **Abschnitt 7 (Dashboard-Frage)**.

### 4.4 Navigation

**A10 Desktop** (`s4-menue-lernen.png`) – + Hervorgehobenes „+ Hochladen“ ist richtig. – „Lernen ▾“ hat 12 gleichrangige Einträge ohne Gruppierung; Fehlerheft, Matura, Probeschularbeit, Notenrechner, Dranbleiben sind Unterfunktionen von „Übungen“, stehen aber daneben. „Mein Stoff“ ganz unten. „Merkzettel“ doppelt (Lernen ▾ und Konto ▾). „Abgaben“ für Selbstlernende ohne Klasse nutzlos, aber an Position 3. „Gruppen ▾“ mit 5 Einträgen und Erklärzeilen für Funktionen, die neue Konten nicht nutzen können (Kurse, Klasse). ▤ **Lernen ▾** neu: *Mein Stoff* (Fächer + eigene Themen in einer Liste) · *Prüfungen* · *Üben* (Hub) · *Fehlerheft* · Trennlinie · *Formelsammlung*. Rest in den Üben-Hub. „Gruppen ▾“ für Konten ohne Gruppe → ein einfacher Link „Gruppen“.
**A11 Handy** (`s4-menue-lernen-handy.png`) – + Untere Leiste mit großem „+“ ist genau richtig. – Lernen-Blatt: 12 gleich große Kacheln im 3er-Raster, „Mein Stoff“ letzte Kachel, Label abgeschnitten („Mein Sto…“ durch Feedback-Bubble verdeckt). ▤ Blatt mit 5 Einträgen wie oben, „Mein Stoff“ zuerst.

### 4.5 Hochladen & Material

**A12 Hochladen – Formular** (`s2-02-hochladen-formular-full.png`, `leer-hochladen-handy.png`) – + Viele Formate, Text-Einfügen, Klär-Chat-Option, ehrliche Regeln. – Titel „Lernseiten bauen“ unter Kicker „HOCHLADEN“; 4-zeiliger Lead mit Freigabe-Logik („Ohne Freigabe: im Fach siehst nur du sie (und deine Lehrkräfte im Fach), in einer Lerngruppe alle Mitglieder“); Regel-Kasten; Einwilligungs-Fehler; Formular mit 8 Elementen; **zwei** Haken „eigene Unterlagen“ (Regelkasten + Formular sagen dasselbe); Plus-Badges mitten im Formular; „0 von 20 Stapeln“. Auf dem Handy ist **im ersten Bildschirm kein einziges Upload-Element** (`leer-hochladen-handy.png`). Das Hauptelement („Dateien wählen“) ist ein kleiner grauer Knopf in der Formularmitte. „Wofür baust du?“ (Ziel) und „Wofür?“ (Anlass) heißen fast gleich. Prüfungs-Haken gesperrt, solange „Nur für mich – KI erkennt das Fach“ gewählt ist („Dafür oben ein Fach wählen“).
▤ Handy wie Desktop, von oben: 1) Titel „Stoff hochladen“ + 1 Zeile „Fotos, PDF oder Text – daraus werden Lernseite, Lernkarten und Übungen.“ 2) **Große Fläche** [📷 Foto machen] [📄 Datei wählen] · Link „Text einfügen“. 3) Nach Dateiwahl erscheinen: Vorschau-Thumbnails · „Für welches Fach?“ (Chips inkl. „Weiß ich nicht“ **und** freiem Fach „+ anderes Fach“) · „Für eine Prüfung?“ (Schularbeit/Test/… + Datum, funktioniert auch ohne Fach – Fach wird nach KI-Erkennung nachgetragen). 4) Ein Haken „Schulstoff, darf ich hochladen, KI-Hinweis gelesen“. 5) [Lernseiten bauen]. 6) Aufklapper „Mehr Optionen“: Hinweis für die KI, Ohne Rückfragen, Lerngruppe, Freigabe-Erklärung. Regel-Kasten → Link „Was darf ich hochladen?“.

**A13 Klär-Chat & Baustatus** (`s2-04-bau-zustand-3.png`) – + Die KI sagt, was sie sieht, und fragt nach – echte Fehlervermeidung und Vertrauensaufbau. – Status „Die KI liest und denkt …“ ohne Zeitangabe; der Chat erscheint **unter** dem langen Formular („Zuletzt“), man muss scrollen; Grünmeldung „meldet sich unten“. ▤ Nach „Bauen“ das Formular einklappen und den Bau-/Chat-Status oben zeigen (wie im Assistenten A04, inkl. Schrittliste und „Du kannst die App schließen“).

**A14 KI-Fehler** (`s7-04-generierung-fehlgeschlagen.png`) – – 6 min 40 s „Die KI liest das Material …“ bis zur Meldung [gem.]; Text **„Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)“** – „(?)“ wirkt wie ein Platzhalter; einziger Knopf „Alle übrigen verwerfen“ (destruktiv, unklar was „übrigen“ meint); kein „Nochmal versuchen“; Kartentitel klein geschrieben „biologie“. Gleichzeitig im selben Stapel-Verlauf „💬 Ein Foto war schief, aber lesbar.“ (Mock-Fixtext, [Beobachtung §8.1]). ▤ Nach 90 s ohne Fortschritt: „Dauert länger als sonst – wir versuchen es weiter. Du bekommst Bescheid auf Heute.“ Bei Fehler: „Das hat nicht geklappt. Deine Fotos sind gespeichert.“ [Nochmal versuchen] [Fotos ansehen] · klein „Fehler-Nr. QN5MLB“.

**A15 Mitschriften** (`leer-mitschriften.png`) – – Titel „Mitschrift hochladen“, Kicker „HOCHLADEN“, Lead „daraus können Lernseiten werden“ – das klingt identisch mit `/hochladen`. Erst unten steht: „Deine Datei geht an die Lehrkraft deines Kurses (oder an den Admin) … Die Lehrkraft prüft sie und baut daraus vielleicht Lernstoff.“ Für Selbstlernende: Datei landet beim „Admin“ – Sackgasse. Fach/Thema-Liste enthält fremde Themen (Latein „Rom“). ∅ Für Schüler:innen ohne Kurs **ausblenden**. ⇄ Mit Kurs: umbenennen in „Datei an Lehrkraft schicken“, in den Kurs verschieben.

**A16 Mein Stoff** (`s1-26-mein-stoff.png`) – + Liste mit Fach, Seitenzahl, Prüfung, Status „Nur für dich“, Löschen. – Lead: „,Nur für dich‘ sehen außer dir nur deine Lehrkräfte im Fach und **der Admin** – bis der Admin sie für alle oder deine Klasse freigibt“ – „Admin“ ist Systemsprache; „Nur für dich“ stimmt nicht wörtlich. Satz „Mit der Klasse teilen geht, sobald du in einer Klasse bist.“ je Karte wiederholt. Löschen rot neben jedem Titel. ⇄ Mein Stoff ist das Herz des Produkts → **erste Position** in Lernen, und mit „Fächer“ zusammenführen (A17). Umbenennen „Nur für dich“ → „Privat“ mit Info-i: „Sichtbar für dich und – falls du in einem Kurs bist – deine Lehrkraft im Fach.“ ▤ Karte: Titel · Fach · „3 Seiten · 24 Lernkarten · 10 Übungen“ · Fortschritt „4 von 24 Karten sitzen“ · [Weiterlernen] · ⋯ (Teilen, Löschen).

**A17 Fächer** (`s8-01-faecher.png`) – – „Aller Stoff, den es gibt.“ – mehrdeutig (alles auf Prepped? alles von mir?). Keine Trennung eigener vs. freigegebener Stoff, keine Fortschrittsanzeige, keine Prüfung je Fach. Für ein Konto ohne Klasse zeigt die Instanz Testthemen anderer [Beobachtung §9; Produktion n. z.]. ▤ Titel „Dein Stoff“ · je Fach eine Karte: Fachname · „2 Themen von dir · 1 von deiner Klasse“ · nächste Prüfung · Fortschrittsbalken · [Öffnen]. Oben Knopf „+ Stoff hochladen“.

### 4.6 Lernen & Üben

**A18 Themenseite** (`s6-03-thema-full.png`) – + Kacheln Kompletter Stoff / Lernkarten / Übungen / Probetest sind die richtigen Objekte. – Daneben: 3 Chips (Eigene Übungen bauen, Erklär's mir, Erklär's mir zurück), Podcast-Banner mit Plus, „Gemeinsam lernen“ mit 4 Raum-Modi, „Raum starten / Code eingeben“ – 15 Aktionen auf einer Themenseite. Nächste Aktion unklar (NA 4). Eine Kachel „Lineare Funktionen – Alles zu k und d“ steht gleichrangig neben den Seitentypen (Unterthema oder Seite?). ▤ Oben Titel + Fortschritt („12 von 24 Karten sitzen · Probetest noch offen“) · **ein** Primärknopf „Weiterlernen: Lernkarten (12 fällig)“ · darunter 4 Kacheln (Lesen · Karten · Üben · Probetest) · „Mehr“-Aufklapper: Podcast, Erklär's mir zurück, Gemeinsam lernen.

**A19 Lernseite** (`s8-04-bio-lernseite-handy.png`) – + Saubere Typografie, Werkzeugleiste „Fehler melden · Vorlesen · Merken · Tutor“. – Handy: Tutor-Einblendung „Hängst du irgendwo?“ überdeckt den Seitentitel beim Öffnen. Kein Lesefortschritt, kein „Fertig gelesen → weiter zu Übungen“. ⇄ Einblendung erst nach 60 s Inaktivität oder am Seitenende.

**A20 Übungen-Hub** (`leer-uebungen-full.png`) – – 11 Kacheln + ein separater „Erklär's mir“-Kasten (Duplikat zu Kachel „Erklär's mir zurück“) + „Meine Übungssets“; 8 × BETA, 4 × Plus, „Neu hier?“-Hinweis. Kachel „Erklär's mir zurück“ und Kasten „Erklär's mir“ beschreiben dieselbe Funktion unterschiedlich („der Tutor findet die Lücken“ vs. „Mia aus deiner Klasse (die KI)“). BETA-Labels signalisieren „unfertig“ in großer Zahl. ▤ Oben „Deine Übungssets“ (oder leer: „Noch keine – bau dein erstes aus deinem Stoff“) · Primärknopf „Neues Übungsset“ · 3 Kacheln „Vor der Prüfung“: Probeschularbeit, Fehlerheft, Matura (nur ab 7. Klasse/Matura-Jahrgang) · Aufklapper „Weitere Werkzeuge“ (Simulationen, Schritt für Schritt, Erklär's mir zurück, Wissenslandkarte, Notenrechner). BETA als ein Hinweis im Aufklapper, nicht auf jeder Kachel.

**A21 Neues Übungsset** (`leer-uebungen-neu-full.png`) – + Formular verständlich. – Bei neuem Konto ist „Chemie“ mit Themen „Formelsammlung · Kohlenwasserstoffe“ vorausgewählt – **nicht** eigener Stoff, obwohl der Lead sagt „aus genau dem Stoff, den du gerade lernst“. 12 Übungsarten als Checkbox-Wand. ▤ Quelle zuerst: „Aus welchem Stoff?“ (eigene Themen oben, Klasse darunter, leer → „Erst Stoff hochladen“) · Übungsarten als 3 Voreinstellungen („Gemischt“, „Rechnen“, „Wissen abfragen“) + „Anpassen“.

**A22 Übungsset** (`s6-09-uebungsset-beantwortet.png`) – + Gute Fehlerhilfe direkt am Fehler: „Meine Rechnung prüfen“, „Schritt für Schritt lösen“, „Warum falsch?“. – Zusätzliche „Fokus-Sitzung 24:58 · Pause in 25 Minuten“ rechts ist ein viertes Zeit-/Ziel-Konzept (neben Wochenziel, Tagesziel, Lernplan). Viele Knöpfe im Kopf (Üben, Prüfungsmodus, Mehr Aufgaben, Löschen).

**A23 Lernkarten** (`s1-21`, `s1-22`) – + Umdrehen per Tipp, „Karte 1 von 2“. – Keine „Kann ich / Nochmal“-Bewertung im Lernseiten-Block (die Startseite verspricht genau diese Knöpfe, `web/start-desk-fold.png` „Nochmal · Kann ich“) [Beobachtung: im Block nur Zurück/Weiter sichtbar]. Erwartungsbruch.

**A24 Fehlerheft** (`s6-12-…png`) – + Beste Seite der App: klarer Mechanismus („nach 1, 3, 7 und 14 Tagen“), ein Primärknopf „Training starten“, typische Fehler mit konkretem Tipp. Leerzustand „Noch leer – gut so!“ ist charmant. – Drei Plus-Knöpfe auf einer Seite; „Probe-Schularbeit“ hier mit Bindestrich, sonst „Probeschularbeit“.

**A25 Tutor + Einwilligung** (`leer-tutor.png`, `s1-13`) – – Beim ersten Besuch legt sich die Seiten-Tour „1 von 3 · Deine Gespräche“ **über** den Einwilligungstext und den Knopf; die Einwilligung ist ein 130-Wörter-Block (Anthropic PBC, ElevenLabs, USA, 30 Tage …) in hellgrün. Das ist für alle KI-Funktionen das zentrale Tor, sieht aber aus wie ein Tutor-Detail. Tutor-Begrüßung „ich kenne den Stoff deiner Kurse“ – Selbstlernende haben keine Kurse. ▤ Einwilligung einmalig und global beim ersten KI-Bedarf (Assistent, Hochladen, Tutor – wo immer zuerst), kurz: 3 Bullet-Zeilen + „Alles lesen“; Tour erst nach Zustimmung.

**A26 Tutor-Fehler** (`s7-06`) – + Klare Meldung. – Zähler „heute noch 49 von 50 Fragen“ zählt die gescheiterte Frage mit (`rundgang.md` 8.2) – unfair und vertrauensschädlich.

**A27 Probeschularbeit** (`s2-20…s2-24`) – + Sehr gut: Dauer-Optionen mit Aufgabenzahl, „Die Uhr läuft erst, wenn du auf ‚Los‘ tippst“, klarer Prüfungsmodus mit Timer + Abgeben. – Name „Probeschularbeit“ vs. Startseite „Probetest“ vs. Themenseite „Probetest“ vs. Fehlerheft „Probe-Schularbeit“: drei Namen für verwandte Dinge. ⇄ Begriffe festlegen: **Probetest** = kurzer Test zu einem Thema; **Probeschularbeit** = ganze Prüfung mit Uhr.

**A28 Matura / Probe-Matura** (`s5-03…s5-05`) – + Fachliche Tiefe (AHS/BHS, AG/FA/AN/WS). – Probe-Matura nicht im Menü; ohne Einwilligung nur Text „Bitte stimme zuerst im Tutor … zu“ **ohne Link** (`leer-uebungen-probe-matura.png`). Für 14-Jährige der Unterstufe irrelevant, aber prominent im Menü. ⇄ „Matura“ nur zeigen, wenn Schulstufe ≥ 7 oder Prüfungsart Matura eingetragen.

**A29 Wissenslandkarte** (`s5-01-wissenslandkarte.png`) – – Verspricht „Deine Themen als Netz“, zeigt drei Fachkarten mit leerem Balken und „0 von 3 Themen sitzen · noch ohne Voraussetzungen“. Kein Netz, keine Aktion, kein Erklärtext, was „sitzen“ heißt. ∅ Bis es ein echtes Netz mit Mehrwert gibt: **ausblenden** (Schalter). Die Information „was sitzt“ gehört als Balken auf die Fach-/Themenkarten (A17/A18).

**A30 Prüfungen** (`s2-11`, `s2-12a`, `s2-13`, `s2-19`) – + Detailseite mit „Noch 3 Punkte, dann bist du prepped.“, Lernplan-Satz, Checkliste und drei Folgeaktionen ist ein echtes Highlight und **der** Ort, an dem der USP sichtbar wird (eigene Themen als Checkliste). – Formular: Fach ist faktisch Pflicht, aber nicht markiert; Fehlermeldung „Bitte ein Fach wählen.“ bleibt nach Korrektur stehen, keine Weiterleitung in 8 s [gem.]; Fächerliste ohne Latein/Geschichte → „Schularbeit Geschichte“ landet unter Mathematik. **„Abhaken wird nur auf diesem Gerät gespeichert.“** – die Checkliste, das Kernversprechen der Startseite („Abhaken, Balken wächst“), geht beim Gerätewechsel verloren. Checkliste zeigt dreimal „Lineare Funktionen“ (Mock-Daten, nicht bewertet). ▤ Formular: Art (Chips) → Fach (Chips + „anderes Fach“ frei) → Datum → [Eintragen]; Titel automatisch („Schularbeit Geschichte“). Abhaken serverseitig speichern.

### 4.7 Gruppen, Schule, Konto

**A31 Gruppen** (`leer-gruppen.png`) – + Sehr klar: zwei Karten (gründen/beitreten), Erklärung „Gruppe, Klasse, Kurs – was ist was?“. – Dass diese Erklärung nötig ist, zeigt das Problem: drei Gruppenarten + Kurse + Abgaben + Frage an die Lehrkraft = sechs Sozial-/Schulkonzepte für eine Schülerin, die allein lernt. ⇄ Für Konten ohne Gruppe in der Hauptnavigation **später zeigen** (nach erster gebauter Seite: „Teile diese Seite mit deiner Lerngruppe“).

**A32 Kurse/Abgaben** – Leerzustände freundlich („Kein Code? Frag deine Lehrkraft – du kannst bis dahin schon allein lernen.“). ∅ Für Konten ohne Klasse aus dem Menü entfernen (Abgaben steht an Position 3 in Lernen ▾).

**A33 Konto-Übersicht** (`leer-konto.png`) – + Ordentlich. – „Konto-Check 2/5“ mit **Passkey** und **Zwei-Faktor** als „3 kleine Schritte fehlen noch“ – erzeugt bei 14-Jährigen Pflichtgefühl für Sicherheitsfunktionen, die nichts mit Lernen zu tun haben; rote Punkte an „Schule & Klassen“, „Anmeldung & Sicherheit“ in der Seitenleiste = Dauer-Alarm. Badge „★Gründer“. ⇄ Konto-Check auf „E-Mail bestätigt · Schule (optional)“ reduzieren; Passkey/2FA als Tipp, ohne Zähler.

**A34 Mitgliedschaft/Plus** (`leer-konto-plan.png`) – + „Gerade ist alles drin.“ ist ehrlich. – Vier Pläne, drei mit „Preis folgt / Bald verfügbar“, ein „Jetzt gratis“-Sticker; Grenzen widersprechen sich (Gratis „3 Lernstapel im Monat“ vs. Hochladen „0 von 20 Stapeln“, `rundgang.md` §10.9). Für das Upgrade fehlt jede nächste Aktion (NA 3). ▤ Bis zum Bezahlstart: eine Karte „Du hast Plus bis 30.1.2027 · danach 3 Monate Gründer-Plus“ + „Was danach gratis bleibt“ (3 Zeilen). Duo/Pass ausblenden.

**A35 Konto-Unterseiten** – solide, sachlich; 7 Unterseiten für ein Schülerkonto sind viel, aber getrennt und auffindbar. „Darstellung & Hilfe“ als Kombination ist unlogisch (Hilfe gehört nicht zur Darstellung).

**A36 Suche/Postfach** (`s4-suche-strg-k.png`) – + Schnell, gute Beschreibungen. – Vorschläge beginnen mit „Heute, Tutor, Meine Kurse, Abgaben“ – für neue Konten wären „Stoff hochladen, Mein Stoff“ die besten Treffer. Tour erwähnt Strg+K auch am Handy.

**A37 BETA-Satelliten** (Erklär's mir zurück, Simulationen, Schritt für Schritt, Dranbleiben, Notenrechner-App) – Einzeln brauchbar, zusammen Funktionswucherung. „Schritt für Schritt lösen“ ohne Einwilligung: nur Hinweis „Zum Tutor“. „Erklär's mir zurück“: „Öffne zuerst ein Thema unter Fächer – dort gibt es den Knopf auch“ = Seite existiert, um auf eine andere Seite zu verweisen. ⇄ Alle als Aktionen **im Kontext** (am Thema, am Fehler, an der Prüfung) belassen, eigene Hub-Kacheln entfernen.

**A38 404** – „Hier gibt's nichts zum Abhaken.“ – charmant, gut. Problem ist nur, *wo* sie erscheint (Demo-Hochladen, `/erste-seite` unter 14).

**A39 Unter 14** (`s1-31`, `s1-33`, `s1-34`) – – Kein Willkommensfenster, stattdessen 12-Schritte-Tour, die „mit deinem Stoff“ verspricht; `/erste-seite` = 404; Hochladen-Formular voll sichtbar, obwohl nur die KI baut; Hinweis verweist auf „Mein Konto → Alter und Eltern“. Ein Kind ohne Eltern-OK hat am Tag 1 **keinen** Weg zum Kernnutzen – und erfährt das erst über Umwege. ▤ Heute unter 14: eine Karte „Noch ein Schritt: Deine Eltern müssen zustimmen. Mail an eltern@… ist raus. [Nochmal schicken] [Adresse ändern]. Bis dahin: Lernseiten deiner Klasse ansehen.“ Hochladen-Seite: Formular gesperrt mit gleicher Karte.

**A40 Kleinseiten** – Formelsammlung (gut, SRDP), Merkzettel („Gilt nur in diesem Browser“ – wie Checkliste: geräteabhängig), Chats, Freunde, Wünsche, Hilfe: alle ordentlich, alle sekundär. Merkzettel einmal im Menü genügt.


---

## 5 USP „Lernen mit dem eigenen Stoff“ – stützt oder verwässert jede Seite?

Wertung: **++** trägt den USP · **+** stützt · **0** neutral · **–** verwässert · **––** widerspricht.

| Seite | Wertung | Begründung (Beleg) |
|---|---|---|
| Startseite Hero | ++ | „Mach ein Foto vom Stoff“ + Transformation im Visual |
| Startseite ab Abschnitt 5 | – | Cockpit, Rangliste, Lehrkraft-Freigabe, Ratgeber verschieben Fokus |
| So funktioniert's | ++ | „Vom Heftfoto zur Schularbeit“ |
| Funktionen | – | „Hier ist alles, was Prepped kann“ – 5 Bereiche gleichrangig |
| Preise | – | Einheit „Lernstapel“ verschleiert, was man hochladen kann |
| Für Schulen | – | Stoff gehört hier der Lehrkraft; Schüler-Upload kommt nicht vor |
| Für Eltern | + | „Lernen mit dem Stoff aus dem Unterricht“; aber falsche Unter-14-Aussage |
| Über uns | ++ | Klarster USP-Satz der Website |
| Ratgeber/Notenrechner | 0 | SEO-Zubringer ohne Brücke |
| Demo | –– | Hochladen aus, Beispielklasse = fremder Stoff, Hochladen → 404 |
| Demo-Rundgang | – | 4/8 Schritte Lehrkraft |
| Registrierung | – | 3 Schul-/Code-Felder vor dem ersten Nutzen |
| Willkommensfenster | ++ | „Bauen wir gleich deine erste Lernseite?“ |
| App-Tour | – | 16 neue Funktionen, kein Schritt zum Hochladen |
| Erste Seite 1–2 | ++ (Absicht) / –– (Fehler) | Richtiger Weg, bricht an Einwilligung |
| Erste Seite 3–5 | ++ | Prüfung + Bau + Erfolg |
| Heute neu | –– | Erste Aufgabe „Klasse beitreten“; „Mitschrift hochladen“ → Lehrkraft-Upload |
| Heute nach erster Seite | –– | eigener Stoff nirgends sichtbar |
| Heute erfahren | + | Plan nennt eigene Themen |
| Navigation | – | „Mein Stoff“ an 12. Stelle |
| Hochladen | + | richtiger Ort, aber Formular-Last |
| Mitschriften | –– | gleiches Versprechen, anderes Ergebnis (geht an Lehrkraft/Admin) |
| Mein Stoff | ++ | eigener Ort für eigenen Stoff – falsch platziert, falsch benannt |
| Fächer | – | „Aller Stoff, den es gibt“ mischt eigen/fremd |
| Themenseite | + | Lernobjekte aus dem Stoff; zu viele Nebenaktionen |
| Übungen-Hub / Neues Übungsset | – | Vorauswahl fremder Themen trotz „aus deinem Stoff“ |
| Fehlerheft | + | eigene Fehler aus eigenem Stoff |
| Probeschularbeit | ++ | „aus deinem Stoff oder für eine Prüfung“ |
| Prüfungen-Detail | ++ | eigene Themen als Checkliste + Lernplan |
| Tutor | 0 | „kenne den Stoff deiner Kurse“ – Kurse hat man nicht |
| Gruppen/Kurse/Abgaben | – | Schulspur im Selbstlern-Konto |
| Matura/Probe-Matura/Simulationen/Wissenslandkarte | – | generische Funktionen, nicht aus eigenem Stoff |
| Konto/Mitgliedschaft | 0/– | Plan-Vielfalt |

**Befund:** Der USP wird an **14 Stellen** gestützt (9 davon tragend, „++“) und an **18 Stellen** verwässert oder widersprochen (5 davon „––“). Die Verwässerung ist nicht Text, sondern **Struktur**: Die App ist um Klasse/Lehrkraft und Funktionskatalog organisiert, nicht um das Objekt „mein Stoff“. [Empfehlung] Prepped braucht ein zentrales Objekt, das überall gleich heißt und überall zuerst kommt. Vorschlag: **„Dein Stoff“** = alles, was der Nutzer hochgeladen hat (ein Upload = ein Thema), mit seinen Lernseiten, Karten, Übungen und Prüfungen. „Lernstapel“, „Mitschrift“, „Material“, „Unterlagen“ verschwinden aus der Schüler-UI.

---

## 6 Wo der Nutzer nachdenken muss, obwohl die Oberfläche führen könnte

| # | Situation | Was der Nutzer denkt [Annahme] | Beleg | Wie die Oberfläche führen könnte |
|---|---|---|---|---|
| D1 | Fotos werden im Assistenten abgewiesen | „Welcher Tutor? Was muss ich wo zustimmen? Ist mein Foto kaputt?“ | s1-12 | Zustimmung inline im Assistenten (Code dafür existiert, `Assistent.tsx:351`) |
| D2 | Heute nach Bau sagt „in ein paar Minuten“ | „Ist sie jetzt fertig oder nicht?“ | s1-25 | Karte ersetzen durch „Deine Seite ‚Mitose‘ ist fertig → Lernkarten üben“ |
| D3 | „Mitschrift hochladen“ vs. „+ Hochladen“ | „Was ist der Unterschied?“ | leer-heute, leer-mitschriften | Nur ein Hochladen-Weg für Schüler:innen |
| D4 | Fach „Geschichte“ fehlt | „Muss ich Mathematik wählen?“ | s2-11 | Freies Fach + KI-Vorschlag |
| D5 | Prüfung ohne Fach: Fehler bleibt nach Korrektur stehen | „Hat es jetzt geklappt?“ | s2-12 | Inline-Validierung, Fehler verschwindet bei Auswahl |
| D6 | „Wofür baust du?“ und „Wofür?“ | „Ist das doppelt?“ | s2-02 | „Fach“ und „Anlass (optional)“ |
| D7 | Statistik-Kasten mit Pflichthaken | „Warum geht ‚Account anlegen‘ nicht?“ | s1-05 | kein Haken oder sichtbar als Pflicht |
| D8 | 12 Punkte unter Lernen | „Wo ist meine Seite?“ | s4-menue-lernen | Mein Stoff zuerst, 5 Punkte |
| D9 | „Nur für dich“ – aber Lehrkraft & Admin sehen es | „Ist es privat oder nicht?“ | s1-26 | Ehrliches Label „Privat (Lehrkraft im Fach kann es sehen)“ |
| D10 | BETA auf 8 Kacheln | „Funktioniert das überhaupt?“ | leer-uebungen | BETA nur im Aufklapper |
| D11 | Vier Primäraktionen auf Heute (erfahren) | „Womit fang ich an?“ | s6-11 | eine Hauptkarte „Jetzt: …“ |
| D12 | Kurz-Check beantwortet, „Erste Übung“ offen | „Zählt das nicht?“ | s1-25 | Alle Antworten zählen |
| D13 | Checkliste „nur auf diesem Gerät“ | „Ist mein Fortschritt am Handy weg?“ | s2-19 | serverseitig speichern |
| D14 | „Lernstapel“, „Stapel“ | „Was ist ein Stapel?“ | preise, s2-02 | „Uploads“ |
| D15 | Erklär's mir / Erklär's mir zurück | „Zwei Funktionen oder eine?“ | s6-03, leer-uebungen | eine Funktion, ein Name |
| D16 | Probetest / Probeschularbeit / Probe-Schularbeit / Probe-Matura | „Was ist was?“ | diverse | Begriffsglossar, s. A27 |
| D17 | Wochenziel, Tagesziel, Serie, Lernplan, Fokus-Sitzung, Zeitwahl 10/25/60 | „Welches Ziel zählt?“ | s6-11, s6-09 | ein Ziel: Wochenziel; Rest entfernen oder darin aufgehen lassen |
| D18 | Tutor-Zähler zählt Fehlversuch | „Ich hab nichts bekommen und verliere eine Frage?“ | s7-06 | Fehlversuche nicht zählen |
| D19 | KI-Fehler nach fast 7 Minuten, nur „Alle übrigen verwerfen“ | „Sind meine Fotos weg?“ | s7-04 | Timeout-Hinweis + Nochmal |
| D20 | Demo „+“ → 404 | „Ist die Seite kaputt?“ | s3-13 | Demo-Upload mit Beispielfoto |

**Frustrationsmomente am Tag 1 (Szenario 1, chronologisch):** Cookie-Banner (Handy) → 5 Pflichtfelder → versteckter Statistik-Haken → 6-stelliger Code → Willkommensfenster ✓ → **Upload-Fehler** → Tutor-Tour über Einwilligung → Assistent von vorn → Bau ✓ → Erfolg ✓ → Lernseite ✓ → **Heute ignoriert den Erfolg**. Zwei Höhepunkte, drei Abbruchkanten vor dem ersten Höhepunkt [Annahme zur Abbruchwirkung; Klicks gem.].

---

## 7 Brauchen neue und erfahrene Nutzer unterschiedliche Dashboards? Brauchen Neue überhaupt eines?

**Antwort: Ja, unterschiedliche – und neue Nutzer brauchen kein Dashboard, sondern eine Aufgabe.**

Begründung aus den Zuständen [Beobachtung]:
- Heute (neu, `leer-heute-full.png`) besteht zu ~80 % aus Modulen, deren Inhalt erst durch Nutzung entsteht (Wochenziel, Als Nächstes, Weiterlernen, Tagesziel, Fehlerheft). Ein leeres Cockpit zeigt Nullen und verweist auf andere Seiten. Für jemanden ohne Stoff ist die einzig sinnvolle Aktion „Stoff hochladen“ – sie ist dort aber nicht der Primärknopf.
- Heute (erfahren, `s6-11-…-full.png`) zeigt, dass die Module mit Daten **wertvoll** werden („Zuletzt am 9.12.“, Kurz-Revanche, Zeit-Plan). Das Dashboard ist also nicht falsch, sondern **zu früh**.

**Vorschlag: drei Zustände von Heute** (Umschaltung automatisch, Code-Basis vorhanden: `lib/start.ts`, `components/ErsteSchritte.tsx`):

**Zustand 1 – „Noch kein Stoff“ (0 gebaute Themen)** — kein Dashboard
1. Begrüßung, 1 Zeile: „Hi Leo. Was kommt als Nächstes dran?“
2. **Eine große Karte**: „Mach ein Foto von deinem Heft – in ein paar Minuten hast du Lernseite, Lernkarten und Übungen.“ [📷 Foto machen] [📄 Datei wählen] · Link „Kein Heft da? Beispiel ansehen“.
3. Kleine Zeile: „Prüfung schon bekannt? [Eintragen]“ (damit der Countdown später da ist).
4. Nichts sonst. Kein Wochenziel, keine Erste-Schritte-Liste, kein Tutor-Feld, kein Startphase-Badge. „Klasse beitreten“ nur, wenn bei der Registrierung ein Code/Schule angegeben wurde **oder** als kleine Zeile „Code von der Lehrkraft? Eingeben“ ganz unten.

**Zustand 2 – „Erster Stoff da“ (1–3 Themen, < 7 Lerntage)** — geführter Lernpfad statt Cockpit
1. Wenn Prüfung eingetragen: Countdown-Karte (bestehend, gut).
2. **„Dein Stoff“**: Karte(n) der eigenen Themen mit Fortschritt und **einem** Knopf „Weiter: Lernkarten (12)“ → Reihenfolge fest: Lesen → Karten → Übungen → Probetest.
3. „Noch etwas für diese Prüfung? + Foto hochladen“.
4. Wochenziel erst ab dem 2. Lerntag einblenden (dann mit 1 statt 0).

**Zustand 3 – „Erfahren“ (≥ 7 Lerntage oder ≥ 4 Themen)** — heutiges Dashboard, aber entschlackt
1. Eine Hauptkarte „Jetzt dran“ (Algorithmus wählt *eine* von: Kurz-Revanche, Plan-Schritt, offene Übung).
2. Prüfungen-Countdown + Bereit-Balken.
3. „Dein Plan für [10/25/60] Min“ (zugeklappt, wenn Hauptkarte erledigt).
4. Weiterlernen (eigene Themen zuerst).
5. Wochenziel (klein, rechts).
6. Tutor als schwebender Knopf, nicht als Eingabeblock. „Neu bei Prepped“ in die Glocke.

Messbar machen [Empfehlung an Wachstum/CPO]: Anteil neuer Konten, die innerhalb von 24 h eine eigene Seite bauen *und* ≥ 5 Lernkarten bewerten. Ohne diese Kennzahl bleibt die Dashboard-Frage Geschmack.

---

## 8 Maßnahmen (UX-Präfix)

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Prio | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| UX-01 | Erste Seite Schritt 2 | Upload scheitert an KI-Einwilligung, die der Assistent erst in Schritt 3 einholt; Neustart bei 1/5 | s1-12; `lib/selbst-bauen.ts:59`; `Assistent.tsx:162,351` | +10 Klicks, Abbruch im Kernweg [gem./Annahme] | Einwilligung in Schritt 2 inline (ein Haken zusammen mit „darf hochladen“) oder Upload-Prüfung für Assistenten auf Bau-Zeitpunkt verschieben; Stand (Fach) behalten | Direkt Aktivierung | S | **P0** | app/erste-seite/Assistent.tsx, lib/selbst-bauen.ts, lib/einwilligung.ts |
| UX-02 | Alle KI-Sperren | „Bitte stimme zuerst im Tutor … zu“ ohne Link (Assistent, Probe-Matura) | s1-12, leer-uebungen-probe-matura | Sackgasse | Eine globale Einwilligungs-Karte/Modal, an jeder Sperre direkt aufrufbar, danach Rücksprung | Aktivierung | S | **P0** | lib/einwilligung.ts, lib/probe-matura.ts:295, lib/probeschularbeit.ts:479 |
| UX-03 | Heute nach erster Seite | Falscher Status „in ein paar Minuten“, eigener Stoff unsichtbar, Vorschau zählt nicht als Weiterlernen, Kurz-Check nicht als Übung | s1-25 | Aha-Moment verpufft | Karte „Deine Seite ist fertig → Lernkarten üben“; `zuletztGelernt` auch aus /hochladen/vorschau; jede beantwortete Aufgabe zählt | Retention Tag 1–2 | S | **P0** | lib/start.ts, components/ErsteSchritte.tsx, lib/erste-seite.ts |
| UX-04 | Heute neu | Erste/primäre Aufgabe „Klasse beitreten“; „Mitschrift hochladen“ → /mitschriften | leer-heute; `ErsteSchritte.tsx:25–26` | USP-Bruch, Sackgasse | Zustand 1 aus §7; mindestens: Reihenfolge Hochladen → Prüfung → Übung → Klasse; href → /hochladen bzw. /erste-seite | Aktivierung | S | **P0** | components/ErsteSchritte.tsx, app/page.tsx |
| UX-05 | Demo | „+ Hochladen“ → 404; Tutor stumm; USP nicht erlebbar | s3-13, demo.txt | Demo widerlegt Versprechen | Demo-Upload mit Beispielfoto + vorgebauter Seite; Sperren als CTA-Karte | Conversion Besucher→Konto | M | P1 | app/demo/*, app/hochladen/page.tsx |
| UX-06 | Lernen ▾ / Handy-Blatt | 12 gleichrangige Punkte, Mein Stoff zuletzt, Merkzettel doppelt, Abgaben für Selbstlernende | s4-menue-lernen(-handy) | Orientierung, USP | 5 Punkte: Mein Stoff · Prüfungen · Üben · Fehlerheft · Formelsammlung; Rest kontextuell | Aktivierung/Retention | S | P1 | lib/navigation.ts |
| UX-07 | Fächer + Mein Stoff | Zwei Orte für Stoff, „Aller Stoff, den es gibt“, „Admin“-Sprache | s8-01, s1-26 | Mentale Last | Zusammenführen zu „Dein Stoff“ (eigen + Klasse getrennt, mit Fortschritt) | Retention | M | P1 | app/faecher/*, app/hochladen/meins/* |
| UX-08 | Hochladen-Formular | Upload-Kontrolle mittig/klein, Handy-Fold ohne Upload, doppelter Haken, Plus-Badges | s2-02, leer-hochladen-handy | Reibung im Kernweg | Layout A12 (Upload zuerst, Rest progressiv) | Aktivierung | M | P1 | app/hochladen/* |
| UX-09 | Hochladen-Fehler | 6:40 min bis Fehler, „Fehler der KI (?)“, nur „Alle übrigen verwerfen“ | s7-04 | Vertrauensverlust | Timeout-Hinweis nach 90 s, Nochmal-Knopf, klare Sprache | Retention | S | P1 | app/hochladen/*, lib/stoff-bau.ts |
| UX-10 | App-Tour | 12/13 Schritte, 16 Neuheiten, kein Hochladen | s4-tour-05 | Überforderung | 4 Schritte (A02); „Neu dabei“ in die Glocke | Aktivierung | S | P1 | components/Tour*, app/*/texte.ts |
| UX-11 | Heute erfahren | 4 Primäraktionen, 12 Blöcke | s6-11 | Entscheidungslähmung | Zustand 3 aus §7 („Jetzt dran“-Karte) | Lernerfolg | M | P1 | app/page.tsx, lib/start.ts |
| UX-12 | Prüfung eintragen | Fach faktisch Pflicht, Fehlermeldung bleibt, Geschichte fehlt | s2-11, s2-12a | Fehleintrag (Geschichte unter Mathe) | Chips + freies Fach; Inline-Validierung | Datenqualität, Lernplan | S | P1 | app/pruefungen/eintragen/* |
| UX-13 | Checkliste/Merkzettel | Fortschritt nur im Browser | s2-19, leer-merkzettel | Verlust beim Gerätewechsel | serverseitig speichern | Retention | M | P1 | app/pruefungen/[id]/*, app/merkzettel/* |
| UX-14 | Registrierung | 5 Pflichtfelder + Schulblock + versteckter Pflichthaken | s1-02, s1-05 | Abbruch vor Wert | Pflicht: Vorname, E-Mail, Passwort, Alter; Rest später | Conversion | S | P1 | app/registrieren/* |
| UX-15 | Mitschriften | Für Selbstlernende Sackgasse, gleiches Versprechen wie Hochladen | leer-mitschriften | Verwirrung | Ohne Kurs ausblenden; mit Kurs „Datei an Lehrkraft schicken“ | Klarheit | S | P1 | app/mitschriften/*, app/hochladen/texte.ts |
| UX-16 | Übungen-Hub | 11 Kacheln, 8 BETA, Duplikat Erklär's mir | leer-uebungen | Überforderung | A20-Layout, Satelliten in Aufklapper | Fokus | S | P2 | app/uebungen/page.tsx, texte.tsx |
| UX-17 | Wissenslandkarte | Kein Netz, keine Aktion | s5-01 | Enttäuschung | Schalter aus, Fortschritt in Fach-Karten | Fokus | S | P2 | lib/schalter.ts |
| UX-18 | Startseite | 10 490 px, 4 Schrittzahlen, Schule-suchen im Hero | start-desk-full | USP verdünnt | Struktur W01 | Conversion | M | P2 | app/landing-texte.ts, app/page (öffentl.) |
| UX-19 | Cookie-Banner Handy | Verdeckt Hero/CTA | *-handy-fold | Erstkontakt | Untere Leiste 2 Zeilen | Conversion | S | P2 | components/Cookie* |
| UX-20 | Unter 14 | Tour verspricht Stoff, Hochladen offen, /erste-seite 404 | s1-31…s1-34 | Frust, Elternvertrauen | Eltern-Status-Karte auf Heute/Hochladen; Eltern-Seite-Text korrigieren | Vertrauen | S | P2 | app/page.tsx, app/hochladen/*, Eltern-Seite |
| UX-21 | Begriffe | Stoff/Lernstapel/Mitschrift/Material; Probetest/Probeschularbeit/Probe-Schularbeit; Erklär's mir (zurück) | diverse | Lernaufwand | Glossar fixieren (§9), Textdateien durchziehen | Klarheit | M | P2 | app/**/texte.ts |
| UX-22 | Tutor | Tour überdeckt Einwilligung; „Stoff deiner Kurse“; Fehlversuch zählt | leer-tutor, s7-06 | Reibung, Unfairness | Tour nach Zustimmung; Text „deinen Stoff“; Zähler nur bei Erfolg | Vertrauen | S | P2 | app/tutor/*, lib/tutor.ts |
| UX-23 | Konto-Check | Passkey/2FA als „fehlende Schritte“, rote Punkte | leer-konto | Fehlanreiz | Nur E-Mail + Schule; Sicherheit als Tipp | gering | S | P3 | app/konto/* |
| UX-24 | Mitgliedschaft | 4 Pläne, 3 ohne Preis, widersprüchliche Grenzen | leer-konto-plan | Misstrauen | Eine Karte bis Bezahlstart | Vertrauen | S | P2 | app/konto/plan/*, lib/plaene-katalog.ts |
| UX-25 | Demo-Rundgang | eigener Header, „Be prepared.“, Lehrkraft-lastig | demo_rundgang-desk-fold | Inkonsistenz | Schüler-Rundgang 5 Schritte, Standard-Header | Conversion | S | P3 | app/demo/rundgang/* |
| UX-26 | Erste Seite 5/5 | „Zur Startseite“ lime = gleich laut wie „Seite ansehen“ | s1-20 | Aha verpasst | Nur „Lernseite öffnen“ primär | Aktivierung | S | P2 | app/erste-seite/Assistent.tsx |
| UX-27 | Lernseiten-Ende | Keine nächste Aktion | s1-21 | Lernpfad bricht | Abschlusskasten „Weiter: Übungen / Karten / Checkliste“ | Lernerfolg | S | P2 | components/lernseite/* |
| UX-28 | Login | „Sacré Coeur? Hier anmelden“ öffentlich | login.txt | Fremdkörper | „Mit deiner Schule anmelden“ | gering | S | P3 | app/login/* |

---

## 9 Reduktion: KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD

| Element | Entscheidung | Kurzbegründung |
|---|---|---|
| Hero-Headline „Schularbeit am Freitag? Passt.“ | **KEEP** | stärkste Zeile |
| Willkommensfenster | **KEEP** (+ „Beispiel ansehen“) | richtige Erstfrage |
| Assistent „Deine erste Seite“ Schritt 3–5 | **KEEP** | Best Practice |
| Fehlerheft, Probeschularbeit, Prüfungsdetail mit Checkliste | **KEEP** | echte Lernwirkung, klar |
| Klär-Chat beim Hochladen | **KEEP / IMPROVE** (oben statt unten) | Fehlervermeidung |
| Erste Seite Schritt 2 (Einwilligung) | **IMPROVE** P0 | s. UX-01 |
| Heute | **IMPROVE** in 3 Zuständen | §7 |
| Hochladen-Formular | **IMPROVE** | Upload zuerst |
| Registrierung Schritt 2 | **IMPROVE** (nur Alter) | |
| App-Tour | **IMPROVE** (4 Schritte) / Schritt 5 **REMOVE** | |
| „Neu dabei“-Kasten auf Heute, Tour-Schritt 5 | **MOVE** in die Glocke | |
| Mein Stoff + Fächer | **MERGE** → „Dein Stoff“ | ein Ort |
| Erklär's mir + Erklär's mir zurück | **MERGE** | ein Name |
| Wochenziel, Tagesziel, Serie, Dranbleiben, Fokus-Sitzung | **MERGE** → Wochenziel + Lernplan je Prüfung | ein Zielsystem |
| Probetest / Probeschularbeit / Probe-Schularbeit | **MERGE** Begriffe | |
| Mitschriften (Selbstlernende) | **HIDE** | Sackgasse |
| Abgaben, Kurse, Frage an Lehrkraft (ohne Klasse) | **HIDE** | irrelevant |
| Gruppen ▾ (ohne Gruppe) | **HIDE** bis erste Seite gebaut, dann kontextuell „Teilen“ | |
| Wissenslandkarte | **HIDE** (Schalter) | leer |
| Matura, Probe-Matura | **HIDE** unter Schulstufe 7 / ohne Matura-Prüfung | |
| Simulationen, Schritt für Schritt, Notenrechner (App) | **MOVE** in Kontext (Thema/Fehler/Prüfung) | |
| Podcast, „Gemeinsam lernen“-Räume auf Themenseite | **MOVE** in „Mehr“ | |
| Duo, Schularbeits-Pass, Gruppen-Pass | **HIDE** bis es Preise gibt | |
| Konto-Check Passkey/2FA | **REMOVE** aus Zähler | |
| Startphase-Badge auf Heute | **REMOVE** (in Konto) | |
| Hero „Schule suchen“ | **MOVE** → Für Schulen | |
| Startseite Gruppen-Rangliste, Lehrkraft-Abschnitt | **MOVE** → Funktionen / Für Schulen | |
| Demo mit Beispiel-Heftfoto | **ADD** | USP erlebbar ohne Konto |
| Heute-Zustand „Noch kein Stoff“ | **ADD** | §7 |
| Freies Fach „+ anderes Fach“ | **ADD** | Geschichte etc. |
| Abschluss-CTA am Lernseiten-Ende | **ADD** | Lernpfad |
| FAQ: Bauzeit, KI-Fehler, Lehrkraft-Sichtbarkeit | **ADD** | Erwartungsmanagement |
| Glossar für Texte (Stoff, Thema, Lernseite, Probetest, Probeschularbeit, Upload) | **ADD** (intern) | Konsistenz |

**Ersatztexte (konkret):**
- Heute neu, Hauptkarte: „**Was kommt als Nächstes dran?** Mach ein Foto von deinem Heft – Prepped macht daraus Lernseite, Lernkarten und Übungen.“ Knöpfe: „Foto machen“ · „Datei wählen“ · Link „Kein Heft da? Beispiel ansehen“.
- Assistent Schritt 2, Haken: „Das ist Schulstoff, den ich hochladen darf. Eine KI (Claude von Anthropic, USA) liest ihn und baut daraus Lernseiten. [Mehr dazu]“
- Heute nach Bau: „**Deine Seite „{Titel}“ ist fertig.** 24 Lernkarten warten. [Jetzt üben]“
- KI-Fehler: „Das hat leider nicht geklappt. Deine Dateien sind gespeichert. [Nochmal versuchen] · Fehler-Nr. QN5MLB“
- Hochladen-Titel: „**Stoff hochladen**“ statt „Lernseiten bauen“ unter Kicker „HOCHLADEN“.
- Mein Stoff/Privat-Label: „**Privat** – nur du (und deine Lehrkraft im Fach, falls du in einem Kurs bist)“.
- Preise Gratis: „3 Uploads im Monat (je bis 50 Fotos)“ statt „3 Lernstapel pro Monat“.
- Für Eltern: „Ohne Zustimmung kann Ihr Kind fertige Lernseiten seiner Klasse nutzen. Lernseiten aus dem eigenen Heft baut eine KI – dafür braucht es Ihr OK.“

---

## 10 Veränderung seit dem Audit vom 4.12.2026

| Thema | 4.12. | Heute | Richtung |
|---|---|---|---|
| Interaktionen bis erster Nutzen | ≈ 25 | 29 Klicks (19 ohne Einwilligungsumweg) [gem.] | → / ↓ |
| Selbstlerner-Kernweg | „endet in Sackgasse, Fotos an Admin“ (CPO) | Hochladen baut Lernseiten für alle; aber „Mitschrift hochladen“ auf Heute führt weiterhin in den Admin-Weg | ↑ mit Rest-Sackgasse |
| Onboarding | Tour | Willkommensfenster + Assistent (stark) + Tour (schwächer: 16 Neuheiten) | ↑ |
| Funktionsfülle | hoch | höher (BETA-Kacheln, Podcast, Räume, Fokus-Sitzung, SQL/ER, Wissenslandkarte) | ↓ |
| Fortschritt lokal | „teils nur im Browser“ | Checkliste und Merkzettel weiterhin nur auf dem Gerät | → |
| Unter 14 | Gate nur für Tester | Gate aktiv mit Eltern-Mail – aber UX ohne Führung | ↑ Schutz / ↓ UX |
| Fehlerzustände | – | KI-Fehler nach 6:40 min, „(?)“ im Text | neu sichtbar |

---

## 11 Meine 5 wichtigsten Punkte

1. **P0 Einwilligungs-Reihenfolge im Assistenten reparieren** (UX-01/02). Ein-Tages-Fix, der den wichtigsten Weg der App entsperrt.
2. **Heute neu denken: kein Dashboard ohne Stoff.** Zustand 1 = eine Aufgabe „Foto hochladen“; Zustand 2 = eigener Stoff mit Lernpfad; Zustand 3 = entschlacktes Cockpit (UX-03/04/11).
3. **Ein Objekt, ein Name, ein Ort: „Dein Stoff“.** Mein Stoff + Fächer zusammenführen, an Position 1 der Navigation, „Mitschriften“/„Lernstapel“/„Admin“ raus aus der Schüler-UI (UX-06/07/15/21).
4. **Radikal reduzieren, was ein Neuling sieht:** Tour 4 Schritte, Lernen ▾ 5 Punkte, Übungen-Hub 1 Primäraktion + 3 Kacheln, Wissenslandkarte/Matura/Gruppen/Abgaben kontextuell ausblenden (UX-10/16/17).
5. **Den USP ohne Konto erlebbar machen:** Demo mit Beispiel-Heftfoto statt Beispielklasse; Hochladen in der Demo nie 404 (UX-05). Erst dann rechtfertigt die Startseite ihr Versprechen.

## 12 Wo ich anderen Experten widersprechen würde (erwartet)

- **Gegen „Lehrkraft und Klasse als einziger Vertriebskanal“ (Strategie-Empfehlung vom 4.12.)** – aus UX-Sicht: Genau diese Ausrichtung hat die Schüler-App mit Klasse/Kurs/Abgaben/Mitschriften-an-Lehrkraft überfrachtet und „Klasse beitreten“ zum ersten Schritt gemacht. Wer B2B priorisiert, braucht trotzdem eine Schüler-Oberfläche, die **ohne** Klasse vollständig funktioniert; sonst scheitert auch der Pilot an der Erstnutzung der Schüler:innen. Klassen-Funktionen sollen *erscheinen*, wenn ein Code da ist – nicht vorher.
- **Gegen Design (erwartet „Marke stark, Optik 7–8“):** Die visuelle Qualität ist hoch (Ø 6,8), aber sie kaschiert Dichteprobleme. Ein gut gestalteter Block, der nicht da sein müsste, ist immer noch eine Ablenkung. Ich würde visuelle Noten nicht über 6,5 heben, solange Heute 12 Blöcke hat.
- **Gegen Lernwissenschaft, falls sie mehr Mechaniken fordert** (Streaks, Spaced Repetition überall, Wissenslandkarte): Die Mechaniken sind schon da – sechs Zielsysteme parallel. Lernwirkung entsteht hier durch *weniger, verbundene* Mechanik (ein Lernpfad je Thema bis zur Prüfung), nicht durch weitere.
- **Gegen CPO/Growth, falls „Registrierung vor Wert“ verteidigt wird:** Die Demo ist der einzige Ort ohne Konto – und dort ist der USP gesperrt. Ich halte eine Beispiel-Foto-Demo für wichtiger als jede Registrierungsoptimierung.
- **Gegen Datenschutz/Sicherheit, falls die getrennte Tutor-Einwilligung als zwingend gilt:** Der Inhalt der Einwilligung kann gleich bleiben; der *Ort* muss dort sein, wo die KI zuerst gebraucht wird. Eine Zustimmung, die man über eine fremde Seite mit überlagernder Tour suchen muss, ist auch datenschutzrechtlich schwächer (weniger informiert) als ein kurzer Haken im Kontext. Bitte rechtlich prüfen, nicht reflexartig ablehnen.
