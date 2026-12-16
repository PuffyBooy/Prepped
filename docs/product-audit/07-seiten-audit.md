# 07 · Seiten-Audit

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

Dieses Kapitel prüft jede Seite und jeden wichtigen Zustand von Website und App: Wie gut ist sie, was gehört weg, was fehlt, und stützt sie den Kern „Lernen mit dem eigenen Stoff“?

Grundlage: die Seitenbewertung der UX-Analyse ([UX §2–§9](anhang/02-ux-research.md)), ergänzt um Produkt ([CPO §8–9](anhang/01-cpo.md)), Design ([DES](anhang/04-design.md)), Onboarding ([ONB](anhang/03-onboarding.md)) und die [Expertendiskussion](anhang/expertendiskussion.md), die für Prioritäten maßgeblich ist.

**Grenzen:** Alle Noten sind eine Experten-Bewertung aus Screenshots, Texten und Code [Beobachtung + Bewertung], kein Nutzertest. Die KI lief als Mock. Das „N“ unten links in App-Screenshots ist das Next.js-Dev-Werkzeug und wurde nicht bewertet. Startphase: live 30.1.2027, lokal 31.8.2027 (Testartefakt).

**Einordnung der Noten:** UX vergibt 5,0/10 für den Bereich, die Diskussion setzt 4,5 an (offener Dissens 6, siehe [Expertendiskussion Runde 5–6](anhang/expertendiskussion.md)). Der Mittelwert aller 62 Seiten in diesem Kapitel liegt bei 5,5. Er ist höher als die Bereichsnote, weil jede Seite gleich zählt; die schwächsten Seiten liegen aber genau auf dem ersten Tag eines neuen Kontos, und der zählt für die Bereichsnote mehr.

---

## 7.1 Vollständige Sitemap mit Prüfstatus

Übernommen aus [UX §2](anhang/02-ux-research.md). Legende: ✅ geprüft (Screenshot angesehen) · 📄 nur Text/Code geprüft · ⛔ nicht zugänglich · ○ nicht geprüft.

### 7.1.1 Öffentliche Website (aus `research/sitemap-live.txt`, 72 URLs)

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

### 7.1.2 Angemeldete App (Rolle Schüler:in) – aus `rundgang.md` §1 und `app/`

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

## 7.2 Bewertung aller Seiten und Zustände (10 Kriterien)

Übernommen aus [UX §3](anhang/02-ux-research.md), unverändert. Skala 1–10 je Kriterium. „Inf.-Dichte“ = **Angemessenheit** der Dichte (10 = genau richtig, niedrig = zu voll oder zu leer). „–“ = Kriterium trifft nicht zu. Ø = ungewichteter Mittelwert der vergebenen Noten. Alle Noten **[Beobachtung + Bewertung]**, kein Nutzertest.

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

### Was die Zahlen sagen

| Gruppe | Ø | Beobachtung |
|---|---|---|
| Website (W01–W22) | 5,9 | solide; stark bei Text und Verständlichkeit, schwach bei USP (Demo, Preise, Notenrechner) |
| App (A01–A40) | 5,3 | verliert bei Informationsdichte, nächster Aktion und USP |
| Alle 62 | 5,5 | – |
| Schwächstes Kriterium | USP 4,2 · Aktivierung/Lernerfolg 4,3 | Der Kern wird an zu wenigen Stellen erlebbar. |

**Die zehn schwächsten Stellen** liegen fast alle am ersten Tag eines neuen Kontos: KI-Fehler A14 (3,3), Wissenslandkarte A29 (3,4), App-Tour A02 (4,0), Heute nach erster Seite A07 (4,1), Tutor-Einwilligung A25 (4,1), Unter 14 A39 (4,2), Mitgliedschaft A34 (4,3), Demo-App W17 (4,3), Heute neu A06 (4,4), Heute Handy A09 (4,4).

**Die stärksten Stellen** haben eine Gemeinsamkeit: Eine Aufgabe steht im Mittelpunkt. Assistent Schritt 3–5 A04 (7,6), Willkommensfenster A01 (7,4), E-Mail bestätigen W21 (7,2), Fehlerheft A24 (7,0), Probeschularbeit A27 (6,8).

[Annahme] Daraus folgt die Regel für alle weiteren Entscheidungen in diesem Kapitel: Wo Prepped eine Sache zeigt, ist es gut. Wo es viele Sachen gleichzeitig zeigt, wird es schwach.

---

## 7.3 Kurzbefund je Seite

Spalten: **Gut** · **Schlecht** · **Überflüssig / entfernen** · **Fehlt** · **Zusammenführen / später zeigen / umbenennen / verschieben** · **Konkreter Aufbau** (von oben nach unten). Quelle jeweils [UX §4](anhang/02-ux-research.md), ergänzt um DES, CPO, ONB. Alles [Beobachtung], außer wo [Annahme] oder [Empfehlung] steht.

### 7.3.1 Öffentliche Website

| Seite | Gut | Schlecht | Überflüssig / entfernen | Fehlt | Zusammenführen · später · umbenennen · verschieben | Konkreter Aufbau [Empfehlung] |
|---|---|---|---|---|---|---|
| **W01/W02 Startseite + Hero** (`start-desk-fold.png`, `start-handy-fold.png`) | H1 „Schularbeit am Freitag? Passt.“ ist die beste Zeile des Produkts. Unterzeile trifft den USP. Bühne zeigt die Verwandlung Heftfoto → Lernseite. | 12 Abschnitte, 10 490 px. USP dreimal wiederholt, dann von Cockpit, Rangliste, Lehrkraft, Preis, Ratgeber verdünnt. Schulsuche als zweite Aktion im Held. Handy: Banner verdeckt Pointe. Vier verschiedene Schrittzahlen (3 / 5 / 8 / 4) für denselben Ablauf. | Gruppen-Rangliste „Lena 1 240 / Du 1 130“, Lehrkraft-Abschnitt, Ratgeber-Teaser; „Was du nicht kannst, kommt öfter“ (sofort löschen, CEO-01); „28 Sekunden“ (P0-3) | Beweis mit echtem Heftfoto; Hinweis „geht auch mit Handschrift“; ehrliche Bauzeit | Schulsuche → „Für Schulen“; Demo-Link → Fußzeile; Gruppen → Funktionen | 1) Headline (bleibt) · Unterzeile mit Termin vorn (P1-21) · ein Knopf · ein Zweitlink „Erst ansehen“ 2) So geht's in 3 Schritten 3) Vorher/Nachher an echtem Heftfoto 4) Was du bekommst (4 Kacheln) 5) Tutor 6) Preis in einer Zeile + FAQ 7) Abschluss-CTA. Ziel ≤ 5 000 px. |
| **W03 Navigation öffentlich** | kurz, klar, CTA immer sichtbar | „Demo“ fehlt im Kopf; „Für Schulen“ gleichrangig zu „Preise“; Eltern nur in der Fußzeile | – | – | „Funktionen“ und „Ratgeber“ in die Fußzeile | So funktioniert's · Preise · Demo · Für Eltern & Schulen · Anmelden · [CTA] |
| **W04 Cookie-Banner** | ehrlicher Text; Unter-14-Hinweis | deckt am Handy 60–70 % des Bildschirms; 74–76 Wörter | – | – | Unter-14-Hinweis in „Mehr“ | untere Leiste, 2 Zeilen, 2 gleichwertige Knöpfe (P1-4) |
| **W05 So funktioniert's** | „Vom Heftfoto zur Schularbeit.“; Schrittleiste 1–5 ist die beste Ablauf-Grafik | Video-Platzhalter mit Play-Knopf „Video kommt bald“ | Video-Platzhalter (sofort löschen, DES-16) | Was bei schlechtem Foto passiert, wie lang der Bau dauert, was es nach dem 30.1. kostet | kann mit Startseite zusammenwachsen (Startseite = Kurzform) | Platzhalter durch 3 Standbilder aus der echten App ersetzen |
| **W06 Funktionen** | fünf Bereichs-Kacheln optisch klar; Abschnitt „Was Prepped nicht macht“ ist der ehrlichste | Funktionskatalog mit 20+ Karten statt Nutzen; Podcast, Pass, Challenges vor dem Kern | Pastell-Bento ohne Bedeutung (DES-15) | – | umbenennen: „Was Prepped aus deinem Stoff macht“ | Lernen → Üben & Prüfen → Tutor; „Gemeinsam“ und „Organisieren“ unter „Außerdem“ |
| **W07 Preise** | „Alles gratis. Auch Plus.“, Ticket-Motiv, „Es startet kein Abo“ | vier Konzepte (Startphase, Gründer-Vorteil, Gratis/Plus, Pass); „Lernstapel“ unverständlich; vier Spalten auf einer Schülerseite | Duo, Schularbeits-Pass, Gruppen-Pass bis es Preise gibt (HIDE) | Plus-Preis | – | 1) „Jetzt alles gratis bis 30.1.2027. Danach bleibt Gratis.“ 2) Gratis/Plus mit Alltagseinheiten („3 Uploads pro Monat“) 3) Plus-Preis 4) Schulen: 1 Satz + Link |
| **W08 FAQ** | Suche, Filter, kurz | nur 10 Fragen | – | „Wie lange dauert der Bau?“, „Was, wenn die KI etwas falsch macht?“, „Kann meine Lehrkraft sehen, was ich hochlade?“ (laut `s1-26-mein-stoff.png`: ja) | – | drei Fragen ergänzen, Lehrkraft-Sichtbarkeit offen beantworten |
| **W09 Für Schulen** | professionell, klare Lehrkraft-Story | gleiches Versprechen, anderer Besitzer des Stoffs (Lehrkraft statt Schüler); 826 Wörter | – | Schüler-Upload als Brücke | – | Hero: „Eure Schüler:innen lernen mit eurem Unterricht“ |
| **W10 Für Eltern** | beste Zielgruppenseite; Unter-14-Ablauf in 4 Schritten | „Ohne Zustimmung: Lernseiten, Lernkarten, Gruppen … gehen trotzdem“ stimmt für Selbstlerner nicht (Lernseiten aus eigenem Stoff baut nur die KI) | – | – | – | Satz ersetzen (siehe [Kapitel 9](09-text-audit.md), TXT-206) |
| **W11 Über uns** | enthält den klarsten USP-Satz der Website | – | – | – | Satz (gekürzt) auf die Startseite verschieben | – |
| **W12/W13 Ratgeber + Artikel** | konkrete Inhalte, SEO-tauglich | Artikel enden ohne Brücke zum Produkt | – | Abschluss-Kasten | – | am Ende jedes Artikels: „Dein Stoff für diese Schularbeit? Foto hochladen →“ |
| **W14 Notenrechner** | rechtlich sauber, nützlich ohne Konto | USP-neutral; in der App ein zweites Mal als BETA | – | – | App: aus „Lernen ▾“ in die Prüfungsseite („Was brauche ich?“); öffentliche Seite bleibt (SEO-Einstieg, Diskussion 4.5) | – |
| **W15 Demo-Einstieg** | „Ohne Login. Ohne E-Mail.“, Rollenwahl klar | „der KI-Tutor antwortet nicht und Hochladen ist aus“: genau der USP fehlt | – | Beispiel-Heftfoto | – | „Probier's mit einem Beispiel-Heftfoto“ → vorgebaute Seite → Lernkarte → 3 Fragen → „Jetzt mit deinem Heft“ (P1-23) |
| **W16 Demo-Rundgang** | schöne Scroll-Story | eigener Kopf, „Be prepared.“ statt „Be prepped.“; 4 von 8 Schritten Lehrkraft | – | – | in Schüler- und Lehrkraft-Rundgang teilen | Schüler: 5 Schritte ab Heftfoto |
| **W17 Demo-App** | – | sofort 12-Schritte-Tour; „+“ → 404; Tutor stumm; Übungsset gesperrt | 404 beim „+“ (P0-7) | Demo-Upload | – | „+“ auf Demo-Hochladen mit Beispielfoto; Tour 3 Schritte; Sperren als Hinweis mit CTA |
| **W18 Fußzeile** | vollständig | 18 Links | `/fuer-firmen` (sofort löschen, CPO-16) | – | – | – |
| **W19 Registrierung 1** | Live-Prüfung, gute Hilfetexte | 5 Pflichtfelder inkl. Nachname und Benutzername | – | Google oben für alle ab 14 (P1-3) | Nachname, Benutzername nach hinten | Pflicht: E-Mail + Passwort (oder Google); Rest später (P1-3) |
| **W20 Registrierung 2** | Alter ohne Geburtsdatum | Statistik-Pflichthaken sieht aus wie Info; 3 Schulfelder | Pflichthaken (P0-6) | – | Schule/Code nach dem ersten Erfolg | nur „Bist du mindestens 14?“ + bei Nein Eltern-Mail |
| **W21 E-Mail bestätigen** | klar, „Später bestätigen“ | Kopfzeile der App schon sichtbar | – | – | [Empfehlung ONB] Code nach dem ersten Erfolg | – |
| **W22 Login** | Passkey, Code per Mail | „Sacré Coeur? Hier anmelden“ wirkt als Fremdkörper | „Sacré Coeur?“ (sofort löschen) | – | umbenennen „Mit deiner Schule anmelden“ | – |

### 7.3.2 App – Onboarding

| Seite | Gut | Schlecht | Überflüssig / entfernen | Fehlt | Zusammenführen · später · umbenennen | Konkreter Aufbau [Empfehlung] |
|---|---|---|---|---|---|---|
| **A01 Willkommensfenster** | eine Frage, eine klare Empfehlung, Alternative, „Später“ | „ca. 3 Minuten“ hält nicht; „Nur kurz umschauen“ führt in die Tour | „ca. 3 Minuten“ (P0-3) | Weg für Leute ohne Heft | „Nur kurz umschauen“ → „Erst ein Beispiel ansehen“ | Frage · „Ja, erste Seite bauen“ · „Beispiel ansehen“ · „Später“ |
| **A02 App-Tour** | – | 12/13 Klicks, alles auf `/`; Schritt 5 mit 16 Neuheiten; „Strg+K“ auch am Handy; End-Links ohne Hochladen | Schritt 5 komplett | Schritt zum Hochladen | „Neu dabei“ in die Glocke | 4 Schritte, Ende „Jetzt Foto hochladen“ (P1-20) |
| **A03 Erste Seite 1–2** | Fortschritt 1/5, Chips, „Weiß ich nicht – KI erkennt es“ | **P0:** 403 ohne Link; Neustart bei 1/5; Rechte-Haken sperrt Dateiwahl | – | volle Fächerliste (P1-1) | Rechte-Haken + KI-Einwilligung in einen Block | Schritt 2: Foto/Datei sofort aktiv, darunter ein Hinweis mit einem Haken (P0-1) |
| **A04 Erste Seite 3–5** | vorbildlich: „Lernst du für etwas Bestimmtes? Freiwillig“, Datum → Prüfung, Bau-Checkliste, „Du kannst die App schließen“ | auf 5/5 ist „Zur Startseite“ lime und lauter als „Seite ansehen“; Bau-Tipp „Unter Lernen findest du alle Fächer“ führt am eigenen Stoff vorbei | – | Ergebnis-Screen (DES-01, P0-4) | – | 5/5: nur „Lernseite öffnen →“ primär, „Zur Startseite“ als Textlink |
| **A05 Lernseiten-Vorschau** | klare Bausteine, ehrlicher KI-Hinweis | Rücklink „← Lernseiten bauen“; Label „VORSCHAU“; Aufruf zählt nicht als Weiterlernen | – | nächste Aktion am Seitenende | „VORSCHAU“ entfernen, sobald freigegeben | unten: „10 Übungsfragen dazu“ · „Lernkarten üben“ · „Auf die Checkliste“ |

### 7.3.3 App – Heute

| Seite | Gut | Schlecht | Überflüssig / entfernen | Fehlt | Zusammenführen · später | Konkreter Aufbau [Empfehlung] |
|---|---|---|---|---|---|---|
| **A06 Heute neu** (`leer-heute.png`) | ruhig; Wochenziel mit „Ausweichtag“ ist klug | drei Onboarding-Angebote parallel; einzige lime Karte „Klasse beitreten“ (`components/ErsteSchritte.tsx:112`); „Mitschrift hochladen“ → `/mitschriften` (`:26`); leeres Wochenziel + „Tagesziel 0 % · Serie 0 Tage“ | Tagesziel und Serie (sofort löschen); Startphase-Badge | eine Hauptaufgabe | Wochenziel später zeigen | siehe 7.6, Zustand 1 |
| **A07 Heute nach 1. Seite** (`s1-25…png`) | Countdown „1 Tag · Test · Biologie“ groß und klar | Karte sagt weiter „in ein paar Minuten“; eigener Stoff unsichtbar; „Bereit 0 %“; Kurz-Check zählt nicht als Übung | – | Link zur eigenen Seite | – | „Deine Seite ‚…‘ ist fertig · üben →“ (P0-4) |
| **A08 Heute erfahren** (`s6-11…png`) | „Zuletzt am 9.12. … in etwa 2 Minuten“, Kurz-Revanche, Zeitwahl 10/25/60 | 12 Blöcke, ~45 Ziele, vier bis fünf konkurrierende Antworten auf „Was jetzt?“ | „Neu bei Prepped“-Kasten (in die Glocke) | – | Kurz-Revanche in den Zeit-Plan | siehe 7.6, Zustand 3 |
| **A09 Heute Handy** | – | erster Bildschirm: Begrüßung, Startphase-Badge, „Prepped als App“; Feedback-Blase überlagert | Feedback-Blase (ins Konto, DES-11) | Foto-Aktion außer „+“ | „Prepped als App“ später zeigen | wie Desktop, eine Karte zuerst |

### 7.3.4 App – Navigation, Hochladen, Stoff

| Seite | Gut | Schlecht | Überflüssig / entfernen | Fehlt | Zusammenführen · später · umbenennen | Konkreter Aufbau [Empfehlung] |
|---|---|---|---|---|---|---|
| **A10 Navigation Desktop** | „+ Hochladen“ hervorgehoben | „Lernen ▾“ mit 12 gleichrangigen Einträgen; Mein Stoff zuletzt; Merkzettel doppelt; Abgaben an Position 3 | Merkzettel-Dublette (sofort) | – | Gruppen ▾ ohne Gruppe später zeigen | ≤ 5 Einträge, siehe [Kapitel 11](11-informationsarchitektur.md) |
| **A11 Navigation Handy** | Leiste mit großem „+“ | Lernen-Blatt mit 12 Kacheln; „Mein Sto…“ abgeschnitten | – | – | – | Blatt mit ≤ 5 Einträgen, „Dein Stoff“ zuerst |
| **A12 Hochladen-Formular** (`s2-02…png`) | viele Formate, Text einfügen, Klär-Chat-Option | am Handy kein Upload-Element im ersten Bildschirm; 8–11 Steuerelemente; zwei Haken mit gleicher Aussage; „Wofür baust du?“ und „Wofür?“; Prüfungs-Haken gesperrt „Dafür oben ein Fach wählen.“ | doppelter Rechte-Haken; Plus-Badges im Formular | freies Fach | umbenennen „Stoff hochladen“ | 1) Titel + 1 Zeile 2) große Fläche Foto/Datei 3) danach Fach, Prüfung 4) ein Haken 5) Knopf 6) „Mehr Optionen“ (P1-19) |
| **A13 Klär-Chat + Bau** | KI sagt, was sie sieht, und fragt nach | Status ohne Zeitangabe; Chat unter dem langen Formular | – | – | – | Formular einklappen, Status oben |
| **A14 KI-Fehler** (`s7-04…png`) | – | 6 min 40 s bis zur Meldung; „Fehler der KI (?)“; nur „Alle übrigen verwerfen“ | „(?)“ | „Nochmal versuchen“ | – | nach 90 s „Dauert länger als sonst“; Fehler: „Deine Fotos sind gespeichert. [Nochmal versuchen]“ (P1-5) |
| **A15 Mitschriften** | – | gleiches Versprechen wie Hochladen, Ergebnis: Datei geht an Lehrkraft oder Admin | für Selbstlerner ausblenden | – | in Hochladen zusammenführen (P1-18); mit Kurs: „Datei an Lehrkraft schicken“ | – |
| **A16 Mein Stoff** | Liste mit Fach, Seiten, Prüfung, Status | „Nur für dich“ stimmt nicht wörtlich (Lehrkraft und Admin sehen es); „Admin“; Satz „Mit der Klasse teilen geht, sobald …“ auf jeder Karte | wiederholter Satz | Fortschritt je Thema | mit Fächer zu **„Dein Stoff“** zusammenführen; „Nur für dich“ → „Privat“ | Karte: Titel · Fach · „3 Seiten · 24 Lernkarten“ · Fortschritt · [Weiterlernen] · ⋯ |
| **A17 Fächer** | – | „Aller Stoff, den es gibt.“ mehrdeutig; eigen und fremd gemischt; kein Fortschritt | – | Fortschritt, nächste Prüfung je Fach | mit Mein Stoff zusammenführen | „Dein Stoff“: je Fach Karte mit eigenen + Klassen-Themen, Prüfung, Balken, „+ Stoff hochladen“ |

### 7.3.5 App – Lernen und Üben

| Seite | Gut | Schlecht | Überflüssig / entfernen | Fehlt | Zusammenführen · später · umbenennen | Konkreter Aufbau [Empfehlung] |
|---|---|---|---|---|---|---|
| **A18 Themenseite** | Kacheln Stoff / Lernkarten / Übungen / Probetest sind die richtigen Objekte | 15 Aktionen; nächste Aktion unklar | – | Fortschritt | Podcast, Erklär's mir zurück, Gemeinsam lernen in „Mehr“ | Titel + Fortschritt · ein Knopf „Weiterlernen: …“ · 4 Kacheln · „Mehr“ |
| **A19 Lernseite** | beste Seite der App laut DES; saubere Typografie | Tutor-Einblendung verdeckt am Handy den Titel; kein „fertig gelesen → weiter“ | – | Abschluss-Kasten | Einblendung erst nach 60 s oder am Ende | – |
| **A20 Übungen-Hub** | – | 11 Kacheln, 7–8 BETA, 4 Plus; „Erklär's mir“ doppelt | BETA-Abzeichen → „Neu“ (sofort) | – | Satelliten in „Weitere Werkzeuge“ | Übungssets · „Neues Übungsset“ · 3 Kacheln vor der Prüfung · Aufklapper |
| **A21 Neues Übungsset** | Formular verständlich | Vorauswahl „Chemie · Formelsammlung“ trotz „aus deinem Stoff“; 12 Übungsarten als Checkbox-Wand | – | Quelle zuerst | – | „Aus welchem Stoff?“ · 3 Voreinstellungen + „Anpassen“ |
| **A22 Übungsset** | Fehlerhilfe direkt am Fehler | Fokus-Sitzung als viertes Zeitkonzept | Fokus-Sitzung (HIDE) | – | – | – |
| **A23 Lernkarten** | Umdrehen per Tipp | kein „Kann ich / Nochmal“, obwohl die Startseite es zeigt | – | Bewertung + Fälligkeit (P1-9) | – | – |
| **A24 Fehlerheft** | beste App-Seite: Mechanismus „nach 1, 3, 7 und 14 Tagen“, ein Primärknopf | drei Plus-Knöpfe; „Probe-Schularbeit“ mit Bindestrich | – | – | – | behalten |
| **A25 Tutor + Einwilligung** | – | Seiten-Tour liegt über Einwilligung und Knopf; Einwilligung wirkt wie Tutor-Detail; „Stoff deiner Kurse“ | – | globale Einwilligung | – | Einwilligung einmal, wo zuerst gebraucht; Tour danach (P0-1) |
| **A26 Tutor-Fehler** | klare Meldung | gescheiterte Frage wird gezählt | – | – | – | Zähler nur bei Erfolg |
| **A27 Probeschularbeit** | Dauer-Optionen, „Die Uhr läuft erst, wenn du auf ‚Los‘ tippst“ | drei Namen für Verwandtes | – | offene Aufgaben (P1-14) | Begriffe festlegen (Glossar) | behalten |
| **A28 Matura / Probe-Matura** | fachliche Tiefe (AHS/BHS, AG/FA/AN/WS) | Probe-Matura nicht im Menü; Sperre ohne Link | – | – | nur ab Maturajahrgang zeigen | – |
| **A29 Wissenslandkarte** | – | kein Netz, keine Aktion | ausblenden (Schalter) | – | „was sitzt“ als Balken auf Fach-Karten | – |
| **A30 Prüfungen** | Detailseite mit Checkliste und Lernplan ist ein Highlight | Fach faktisch Pflicht, nicht markiert; Fehlermeldung bleibt stehen; Fächer fehlen; Abhaken nur im Browser | – | volle Fächerliste; Server-Speicherung (P1-2) | wird Zentrale (P1-15) | – |

### 7.3.6 App – Gruppen, Konto, Sonstiges

| Seite | Gut | Schlecht | Überflüssig / entfernen | Fehlt | Zusammenführen · später · umbenennen | Konkreter Aufbau [Empfehlung] |
|---|---|---|---|---|---|---|
| **A31 Gruppen** | zwei klare Karten, Erklärung „Gruppe, Klasse, Kurs“ | dass die Erklärung nötig ist, zeigt das Problem | – | – | für Konten ohne Gruppe später zeigen | – |
| **A32 Kurse/Abgaben** | freundliche Leerzustände | für Selbstlerner nutzlos | aus dem Menü ohne Klasse | – | – | – |
| **A33 Konto-Übersicht** | ordentlich | „Konto-Check 2/5“ mit Passkey und 2FA als fehlende Schritte; rote Punkte; „★Gründer“ | Passkey/2FA aus dem Zähler | – | – | – |
| **A34 Mitgliedschaft** | „Gerade ist alles drin.“ ehrlich | vier Pläne, drei ohne Preis; widersprüchliche Grenzen („3 Lernstapel“ gegen „0 von 20 Stapeln“) | Duo/Pass bis es Preise gibt | nächste Aktion | umbenennen „Plan & Plus“ | eine Karte bis zum Bezahlstart |
| **A35 Konto-Unterseiten** | sachlich | „Darstellung & Hilfe“ unlogisch | – | – | Hilfe raus aus Darstellung | – |
| **A36 Suche / Postfach** | schnell | Vorschläge beginnen mit „Meine Kurse, Abgaben“ | – | „Stoff hochladen“ als erster Vorschlag | – | – |
| **A37 BETA-Satelliten** | einzeln brauchbar | zusammen Funktionswucherung; „Erklär's mir zurück“ verweist auf eine andere Seite | eigene Hub-Kacheln | – | als Aktion im Kontext (Thema, Fehler, Prüfung) | – |
| **A38 404** | „Hier gibt's nichts zum Abhaken.“ | erscheint an falschen Stellen | – | – | – | – |
| **A39 Unter 14** | – | kein Fenster, Tour verspricht Stoff, `/erste-seite` = 404, Hochladen offen | 404 (P1-25) | ehrlicher Weg zur Elternzustimmung | – | Karte „Noch ein Schritt: Deine Eltern müssen zustimmen“ mit Teilen-Knopf |
| **A40 Kleinseiten** | Formelsammlung (SRDP) gut | Merkzettel „Gilt nur in diesem Browser“ | – | – | Merkzettel einmal im Menü | – |

---

## 7.4 USP-Wirkung je Seite

Frage: Stützt die Seite „Lernen mit dem eigenen Stoff“, oder verwässert sie es? Quelle [UX §5](anhang/02-ux-research.md). Wertung: **++** trägt · **+** stützt · **0** neutral · **–** verwässert · **––** widerspricht.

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

**Befund** [Beobachtung, UX]: Der USP wird an **14 Stellen** gestützt (9 davon tragend, „++“) und an **18 Stellen** verwässert oder widersprochen (5 davon „––“). Die Verwässerung liegt nicht im Text, sondern in der **Struktur**: Die App ist um Klasse, Lehrkraft und einen Funktionskatalog gebaut, nicht um das Objekt „mein Stoff“.

**Die fünf Widersprüche („––“)** und was laut Diskussion dagegen passiert:

| Stelle | Widerspruch | Maßnahme |
|---|---|---|
| Demo | Hochladen aus, „+“ → 404, fremder Stoff | P0-7 sofort, P1-23 Demo mit Beispielblatt |
| Erste Seite 1–2 (Fehler) | Weg bricht an der Einwilligung | P0-1, P0-2 |
| Heute neu | erste Aufgabe „Klasse beitreten“ | P0-5 |
| Heute nach erster Seite | eigener Stoff nirgends sichtbar | P0-4 |
| Mitschriften | gleiches Versprechen, anderes Ergebnis | P1-18 |

[Empfehlung, UX] Prepped braucht ein zentrales Objekt, das überall gleich heißt und überall zuerst kommt: **„Dein Stoff“**. Die Diskussion übernimmt das in P1-17 („Dein Stoff“ als ein Ort). Gleichzeitig legt sie fest: Die Positionierungsformel „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ wird **nicht** übernommen, weil „dein Stoff“ allein Knowunity und Gemini auch versprechen. Die Prüfung ist das zentrale Objekt der Strategie, „Dein Stoff“ der Ort in der Navigation (siehe [Kapitel 11](11-informationsarchitektur.md)).

---

## 7.5 KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD

Zusammengeführt aus [UX §9](anhang/02-ux-research.md), [CPO §8](anhang/01-cpo.md), [DES §8](anhang/04-design.md) und [ONB §9](anhang/03-onboarding.md). Wo die Diskussion entschieden hat, steht das in der letzten Spalte. **HIDE** heißt: Funktion bleibt im Code und per Suche oder Kontext erreichbar, aber kein Menüpunkt, keine Kachel, keine Tour-Erwähnung (Diskussion: „Verbergen statt löschen“).

| Element | Urteil | Begründung | Quelle / Entscheidung |
|---|---|---|---|
| Headline „Schularbeit am Freitag? Passt.“ | **KEEP** | stärkste Zeile | alle; Diskussion 4.5. A/B-Test „Passt.“ gegen „Fang heute an.“ erst nach Messung (Dissens 9) |
| Willkommensfenster | **KEEP** (+ „Beispiel ansehen“) | richtige erste Frage | UX, ONB |
| Assistent Schritt 3–5 mit Datum | **KEEP** | „vorbildlich“ | UX, Diskussion 4.5 |
| Fehlerheft mit Stufen und Kurz-Revanche | **KEEP** | echte Lernwirkung | UX, DES, Diskussion 4.5 |
| Probeschularbeit, Probe-Matura | **KEEP** (mit offenen Aufgaben verbessern) | österreichisches Format | Diskussion 4.5, P1-14 |
| Prüfung als Objekt mit Checkliste, Notenschlüssel, Erinnerungen | **KEEP** → Hauptnavigation | wird Zentrale | CPO, Diskussion P1-15 |
| Lernseite (Layout) | **KEEP** | bester Screen der App | DES |
| Logo Kästchen + Haken, Lime, Papier | **KEEP** | eigene Identität | DES |
| Notenrechner öffentlich | **KEEP** | SEO-Einstieg | Diskussion 4.5 |
| Erste Seite Schritt 2 (Einwilligung) | **IMPROVE** | 403 | P0-1 |
| Heute | **IMPROVE** in drei Zuständen | siehe 7.6 | P0-4, P0-5, P1-16 |
| Hochladen-Formular | **IMPROVE** | Upload zuerst | P1-19 |
| Registrierung | **IMPROVE** | 2 von 10 Angaben nötig | P0-6, P1-3 |
| App-Tour | **IMPROVE** (4 Schritte) | 16 Neuheiten, kein Upload | P1-20 |
| Lernkarten | **IMPROVE** („Nochmal / Kann ich“, Fälligkeit) | Startseite verspricht es | P1-9 |
| Cookie-Banner | **IMPROVE** | verdeckt Pointe | P1-4 |
| KI-Fehlerzustand | **IMPROVE** | 6 min 40 s, kein „Nochmal“ | P1-5 |
| Tagesziel, Serie, „In Folge“ | **REMOVE** | widerspricht Wochenziel | Diskussion 4.3 (sofort löschen) |
| `/fuer-firmen` | **REMOVE** | – | Diskussion 4.3 |
| Merkzettel-Dublette im Menü | **REMOVE** | doppelt | Diskussion 4.3 |
| „Sacré Coeur? Hier anmelden“ | **REMOVE** (allgemeine Anmeldeseite) | Fremdkörper | Diskussion 4.3 |
| Video-Platzhalter | **REMOVE** | Play-Knopf ohne Video | Diskussion 4.3 |
| BETA-Abzeichen (8×) | **REMOVE** → „Neu“ | signalisiert „unfertig“ | Diskussion 4.3 |
| Tour-Schritt „Neu dabei“ (16 Punkte) | **REMOVE** | Überforderung | UX, ONB, CPO |
| Konto-Check Passkey/2FA im Zähler | **REMOVE** aus Zähler | Fehlanreiz | UX-23, Diskussion 4.4 |
| Statistik-Pflichthaken | **REMOVE** oder sichtbar als Einwilligung | Validierungsfehler | P0-6 |
| „Probier's gleich“ | **REMOVE**, sobald Blitz-Check läuft | fremder Stoff | Diskussion 4.3; CPO trägt D nur mit diesem Gegenstück |
| Mein Stoff + Fächer | **MERGE** → „Dein Stoff“ | ein Ort | P1-17 |
| Mitschriften + Hochladen | **MERGE** | Sackgasse für Selbstlerner | P1-18 |
| Erklär's mir + Erklär's mir zurück | **MERGE** | ein Name | UX |
| Wochenziel, Lernplan, Dranbleiben, Fokus-Sitzung | **MERGE** → Wochenziel + ein Plan je Prüfung | ein Zielsystem | P1-15 |
| Probetest / Probeschularbeit / Probe-Schularbeit | **MERGE** Begriffe | Glossar | P1-22 |
| Drei Onboarding-Systeme | **MERGE** → eines | Doppelungen | P1-20 |
| Kartenstile (≥ 8) → 3, Buttons → 4 Varianten | **MERGE** | Token-Set | P1-26 (siehe [Kapitel 8](08-ui-design-analyse.md)) |
| Abgaben, Kurse, Frage an Lehrkraft (ohne Klasse) | **HIDE** | irrelevant | UX, CPO |
| Gruppen ▾ ohne Gruppe | **HIDE** bis Gruppe/Klasse | – | CPO 9.3 |
| Wissenslandkarte | **HIDE** | leer | UX, CPO, DES |
| Matura, Probe-Matura | **HIDE** unter Maturajahrgang | – | UX, CPO |
| Simulationen, Lernräume, Challenges, Podcast | **HIDE** → „Mehr Werkzeuge“ im Konto | Funktionswucherung | CPO 9.4 |
| Duo, Schularbeits-Pass, Gruppen-Pass in Mitgliedschaft | **HIDE** bis es Preise gibt | – | UX-24 (Hinweis: Gruppen-Pass steht in Diskussion 4.5 als „behalten“ – als Produkt, nicht als Anzeige ohne Preis) |
| Wochenziel am Tag 1 | **HIDE** bis 3 Lerntage | leere Balken | CPO 9.4 |
| Schulsuche im Hero | **MOVE** → „Für Schulen“ | B2B-Spur | UX, ONB, DES |
| Notenrechner (App), Schritt für Schritt, Erklär's mir zurück | **MOVE** in den Kontext (Prüfung, Fehler, Thema) | – | UX, CPO |
| Feedback-Knopf, Farbmodus | **MOVE** ins Konto | schwebt über Inhalt | DES-11 |
| „Neu bei Prepped“ | **MOVE** in die Glocke | – | UX |
| Formelsammlung | **MOVE** ins Fach Mathe | – | CPO |
| Ergebnis-Screen nach dem Bau | **ADD** | magischer Moment ohne Bühne | P0-4, DES-01 |
| Heute-Zustand „Noch kein Stoff“ | **ADD** | – | UX §7 |
| Demo mit Beispielblatt | **ADD** | USP ohne Konto | P1-23 |
| Blitz-Check | **ADD** | erste Frage in ≈ 1 min | P1-8 |
| Freies Fach / volle Fächerliste | **ADD** | Geschichte fehlt | P1-1 |
| Abschluss-CTA am Lernseiten-Ende | **ADD** | Lernpfad | UX-27 |
| FAQ: Bauzeit, KI-Fehler, Lehrkraft-Sichtbarkeit | **ADD** | Erwartungen | UX |
| Rückblick nach der Prüfung | **ADD** | – | P1-24 |

---

## 7.6 Dashboard-Frage: Brauchen neue und erfahrene Nutzer verschiedene Startseiten?

**Antwort: Ja. Und neue Nutzer brauchen kein Dashboard, sondern eine Aufgabe.**

[Beobachtung, UX §7] Heute für ein neues Konto (`leer-heute.png`) besteht zu etwa 80 % aus Modulen, deren Inhalt erst durch Nutzung entsteht: Wochenziel, Als Nächstes, Weiterlernen, Tagesziel, Fehlerheft. Ein leeres Cockpit zeigt Nullen und verweist auf andere Seiten. Heute für ein erfahrenes Konto (`s6-11-heute-nach-woche-full.png`) zeigt dagegen, dass dieselben Module mit Daten wertvoll werden. Das Dashboard ist also nicht falsch, sondern **zu früh**.

| Zustand | Auslöser | Was Heute zeigt | Was es nicht zeigt | Quelle |
|---|---|---|---|---|
| **1 · Noch kein Stoff** | 0 gebaute Themen | Begrüßung in einer Zeile · **eine große Karte** „Lernseite aus deinem Heft“ mit Foto / Datei · Link „Kein Heft da? Beispiel ansehen“ · kleine Zeile „Prüfung schon bekannt? Eintragen“ · ganz unten klein „Code von der Lehrkraft?“ | Wochenziel, Erste Schritte, Tutor-Feld, Startphase-Badge, „Klasse beitreten“ als Hauptkarte | UX §7, P0-5 |
| **2 · Erster Stoff da** | 1–3 Themen, < 7 Lerntage | Countdown (wenn Prüfung) · „Dein Stoff“ mit Fortschritt und **einem** Knopf „Weiter: Lernkarten“ (feste Reihenfolge Lesen → Karten → Üben → Probetest) · „+ Foto für diese Prüfung“ · Wochenziel erst ab dem 2. Lerntag (UX) bzw. nach 3 Lerntagen (CPO) | Übungs-Kacheln, „Neu bei Prepped“ | UX §7, P0-4 |
| **3 · Erfahren** | ≥ 7 Lerntage oder ≥ 4 Themen (UX); CPO: ab 1 Prüfung oder 2 Lernseiten | **5 Module** (P1-16): (1) nächste Prüfung mit Bereit-Wert und „Weiter im Plan“, (2) Zeit-Plan 10/25/60 inkl. fälliger Fehler, (3) Weiterlernen, (4) Wochenziel, (5) Tutor. Eine Hauptkarte „Jetzt dran“. | „Neu bei Prepped“ (→ Glocke), Tageszielring, Üben-Spalte | CPO 9.3, UX §7, DES-05 |

**Progressive Disclosure für Heute:** Jedes Modul erscheint durch ein Ereignis, nicht nach Zeit. Die vollständige Regeltabelle steht in [Kapitel 11](11-informationsarchitektur.md).

**Offene Frage (Dissens):** Womit fängt Zustand 1 an?
- **CPO** will zuerst nach dem Termin fragen („Wann ist deine nächste Schularbeit?“), weil die Prüfung das zentrale Objekt ist.
- **UX und DES** wollen zuerst das Foto („Lernseite aus deinem Heft“), weil der USP erlebt werden muss.
- **Entscheidung der Diskussion (P0-5):** „eine Aufgabe (‚Lernseite aus deinem Heft‘)“. Der Termin kommt danach im Assistenten (Variante D mit Termin-Teil aus C). Die Prüfung bleibt trotzdem das zentrale Objekt der Strategie.

**Zur Grenze zwischen Zustand 2 und 3** gibt es zwei Vorschläge (UX: 7 Lerntage oder 4 Themen; CPO: 1 Prüfung oder 2 Lernseiten). [Empfehlung] Mit den Funnel-Ereignissen aus P0-10 messen und dann festlegen.

[Empfehlung, UX] Erfolgskennzahl: Anteil neuer Konten, die innerhalb von 24 h eine eigene Seite bauen **und** ≥ 5 Lernkarten bewerten. Ohne diese Kennzahl bleibt die Dashboard-Frage Geschmack.

---

## 7.7 Verbesserungen (Kapitel 7)

Konsolidierte IDs PA-701 ff. Quell-IDs in Klammern. Maßnahmen, die schon in [Kapitel 6](06-erste-60-sekunden.md) stehen (Einwilligung, Registrierung, Demo-404, Cookie-Banner, Tour), sind hier nicht wiederholt.

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| PA-701 (P0-5; UX-04, ONB-17, DES-06) | Heute neu | Hauptkarte „Klasse beitreten“; „Mitschrift hochladen“ → `/mitschriften`; drei Null-Zähler | `leer-heute.png`; `components/ErsteSchritte.tsx:24–28, 112` | USP-Bruch am Tag 1 | Zustand 1 (7.6); mindestens: Reihenfolge Hochladen → Prüfung → Übung → Klasse, `foto` → `/erste-seite` bzw. `/hochladen` | Aktivierung | S | **P0** | `components/ErsteSchritte.tsx`, `app/Heute.tsx`, `app/page.tsx`, `lib/start.ts` |
| PA-702 (P1-16; UX-11, CPO-05, DES-05) | Heute erfahren | 12 Blöcke, ~45 Ziele, 4–5 konkurrierende Primäraktionen | `s6-11…png` | Entscheidungslähmung | Zustand 3: 5 Module, eine „Jetzt dran“-Karte | Lernerfolg, Retention | M | P1 | `app/Heute.tsx`, `lib/start.ts`, `components/MeinLernplan.tsx`, `components/TageszielRing.tsx` |
| PA-703 (P1-17; UX-07) | Fächer + Mein Stoff | zwei Orte für Stoff; „Aller Stoff, den es gibt.“; „Nur für dich“ stimmt nicht | `s8-01-faecher.png`, `s1-26-mein-stoff.png` | mentale Last, Vertrauen | zusammenführen zu „Dein Stoff“ mit eigen/Klasse getrennt und Fortschritt; Label „Privat“ mit ehrlicher Erklärung | Retention | M | P1 | `app/faecher/*`, `app/hochladen/meins/*`, `lib/navigation.ts` |
| PA-704 (P1-18; UX-15, CPO-11) | Mitschriften | gleiches Versprechen wie Hochladen, Datei geht an Lehrkraft/Admin | `leer-mitschriften.png` | Sackgasse | in Hochladen als Option „nur Datei teilen“; ohne Kurs ausblenden | Klarheit | S | P1 | `app/mitschriften/*`, `app/hochladen/*` |
| PA-705 (P1-19; UX-08, DES-02, SCH-17) | Hochladen-Formular | am Handy kein Upload-Element im ersten Bildschirm, 8–11 Steuerelemente, doppelter Haken | `s2-02…png`, `leer-hochladen-handy.png` | Reibung im Kernweg | Upload-Fläche zuerst, Rest progressiv, „Mehr Optionen“ | Aktivierung | M | P1 | `components/StoffHochladen.tsx`, `app/hochladen/*` |
| PA-706 (P0-4; DES-01) | Ergebnis nach dem Bau | fertige Lernseite ist ein Listenlink unter dem Formular | `s2-07-bau-fertig-full.png` | magischer Moment ohne Bühne | eigener Ergebnis-Screen, 1 Primärknopf | Aktivierung | M | **P0** | `components/StoffHochladen.tsx`, `components/ErsteSeiteStart.tsx`, `components/StoffBauKarten.tsx` |
| PA-707 (DES-09, UX-16) | Übungen-Hub | 11 Kacheln, 7–8 BETA, Duplikat „Erklär's mir“ | `leer-uebungen-full.png` | Überforderung | Übungssets · Neues Übungsset · 3 Kacheln vor der Prüfung · „Weitere Werkzeuge“ | Fokus | S | P1 | `app/uebungen/page.tsx`, `lib/schalter.ts` |
| PA-708 (UX-17, DES-22) | Wissenslandkarte | kein Netz, keine Aktion | `s5-01-wissenslandkarte.png` | Enttäuschung | Schalter aus; „was sitzt“ auf Fach-Karten | Glaubwürdigkeit | S | P2 | `lib/schalter.ts` |
| PA-709 (P1-2, P1-15; UX-12/13, CPO-08) | Prüfungen | Fach unmarkiert Pflicht, Meldung bleibt stehen, Abhaken nur im Browser, drei Planer | `s2-12…png`, `s2-19…png` | Fehleinträge, Fortschrittsverlust | Inline-Validierung, Server-Speicherung, Prüfungsseite als Zentrale mit einem Plan | Retention | M | P1 | `app/pruefungen/*`, `app/merkzettel/*` |
| PA-710 (UX-27) | Lernseiten-Ende | keine nächste Aktion | `s1-21…png` | Lernpfad bricht | Abschlusskasten „Weiter: Übungen / Karten / Checkliste“ | Lernerfolg | S | P2 | `components/lernseite/*` |
| PA-711 (UX-24, Diskussion 4.4) | Mitgliedschaft | 4 Pläne, 3 ohne Preis, widersprüchliche Grenzen | `leer-konto-plan.png` | Misstrauen | eine Karte bis zum Bezahlstart; Entscheidung Startphase bis 15.1. (P0-9) | Vertrauen, Monetarisierung | S | P2 | `app/konto/plan/*`, `lib/plaene-katalog.ts` |
| PA-712 (UX-23) | Konto-Check | Passkey/2FA als „fehlende Schritte“, rote Punkte | `leer-konto.png` | Fehlanreiz | nur E-Mail + Schule; Sicherheit als Tipp | gering | S | P3 | `app/konto/*` |
| PA-713 (Diskussion 4.3; CPO-16, DES-16, UX-28) | Website | `/fuer-firmen`, Video-Platzhalter, „Sacré Coeur?“, „Was du nicht kannst, kommt öfter“ | Fußzeile, `so-funktionierts-desk-fold.png`, `login.txt`, `app/landing-texte.ts:132` | Vertrauen | sofort löschen | Vertrauen | S | P1 | `app/fuer-firmen/*`, So-funktioniert's-Seite, `app/login/*`, `app/landing-texte.ts` |
| PA-714 (UX-18, DES-13; P1-21) | Startseite | 10 490 px, vier Schrittzahlen, B2B-Spur im Hero | `start-desk-full.png` | USP verdünnt | Aufbau aus 7.3.1 (≤ 5 000 px); Headline bleibt, Unterzeile Termin vorn | Conversion | M | P2 | `app/Landing.tsx`, `app/landing-texte.ts`, `app/landing.css` |

**Für das Design-Artefakt geeignet** [Empfehlung]: Heute in den drei Zuständen nebeneinander (Ist neu / Soll Zustand 1 / Soll Zustand 3) und die USP-Tabelle als farbige Seitenkarte.
