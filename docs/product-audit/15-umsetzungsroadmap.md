# 15 · Umsetzungsroadmap

Teil des Product Audits Prepped, Stand 16.12.2026
Zurück zur [Übersicht](README.md)

## Kurzfassung

- Die zehn Fachberichte enthalten zusammen **206 Verbesserungen** (CPO 18, UX 28, ONB 24, DES 26, GRW 20, UXW 22, LERN 21, SCH 20, CEO 17, LP 10). Viele beschreiben dasselbe Problem aus einem anderen Blickwinkel. Zusammengeführt bleiben **84 Maßnahmen** (PA-001 bis PA-084).
- **10 × P0, 32 × P1, 30 × P2, 12 × P3.** Die P0-Liste ist identisch mit den Entscheidungen P0-1 bis P0-10 der [Expertendiskussion](anhang/expertendiskussion.md) (Runde 4.1).
- Fast alle P0 sind klein (S). Sie lassen sich in den Wochen 1 bis 4 erledigen, also vor dem Ende der Startphase am 30.1.2027.
- Der wichtigste Einzelpunkt bleibt **PA-001** (KI-Einwilligung vor dem Upload). Der wichtigste Punkt für alle späteren Entscheidungen ist **PA-010** (Messung). Ohne PA-010 lässt sich im Februar keine Entscheidung dieses Audits überprüfen (Diskussion, Schlusswort).
- Bei einer Person mit Schule ist die P1-Liste nicht in drei Monaten zu schaffen. Die Reihenfolge in Abschnitt 15.3 folgt deshalb der Vorgabe der Diskussion: zuerst Aktivierung, dann Lernkern, dann der Rest.

---

## 15.1 Wie die Master-Tabelle entstanden ist

**Zusammenführen.** Eine PA-Nummer fasst alle Einträge zusammen, die dasselbe Problem an derselben Stelle lösen. Teilweise Überschneidungen sind mit „(Teil)“ markiert. Jede Quell-ID kommt in der Tabelle mindestens einmal vor.

**Priorität.** Es gilt diese Reihenfolge:
1. Hat die Expertendiskussion entschieden (P0-1 bis P0-10, P1-1 bis P1-29, Listen 4.3 bis 4.7), gilt diese Entscheidung.
2. Sonst gilt die Priorität der Quelle. Bei mehreren Quellen gilt die Mehrheit.
3. Weicht die Entscheidung von einer Quelle ab, steht das in der Spalte „Priorität“ (z. B. „LERN: P0“). Der offene Dissens steht zusätzlich in [Kapitel 16](16-offene-fragen-nutzertests.md).

**Aufwand.** XS bis L wie in den Quellen. Bei Abweichungen gilt die größere Angabe.

**Kennzeichnung.** Gemessene Werte stammen aus dem Rundgang (lokale Instanz, KI als Mock, siehe [rundgang.md](anhang/rundgang.md) §0). Alles über Nutzerverhalten ist **[Annahme]**. Es gibt keine Nutzungsdaten und keinen Nutzertest.

**Quell-IDs und Berichte**

| Präfix | Bericht |
|---|---|
| CPO | [01-cpo.md](anhang/01-cpo.md) |
| UX | [02-ux-research.md](anhang/02-ux-research.md) |
| ONB | [03-onboarding.md](anhang/03-onboarding.md) |
| DES | [04-design.md](anhang/04-design.md) |
| GRW | [05-growth.md](anhang/05-growth.md) |
| UXW | [06-ux-writing.md](anhang/06-ux-writing.md) |
| LERN | [07-lernpsychologie.md](anhang/07-lernpsychologie.md) |
| SCH | [08-schueler-simulation.md](anhang/08-schueler-simulation.md) (Simulation, kein Nutzertest) |
| CEO | [09-ceo-wettbewerb.md](anhang/09-ceo-wettbewerb.md) |
| LP | [10-landingpage-konzepte.md](anhang/10-landingpage-konzepte.md) |
| P0-x / P1-x | [expertendiskussion.md](anhang/expertendiskussion.md), Runde 4 |

Screenshots liegen im Audit-Ordner unter `shots/`. Code-Belege beziehen sich auf den Stand vom 16.12.2026.

---

## 15.2 Master-Verbesserungstabelle

### P0 – vor allem anderen (Ziel: Weihnachtsferien, spätestens 15.1.2027)

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien | Quell-IDs |
|---|---|---|---|---|---|---|---|---|---|---|
| PA-001 | Assistent „Deine erste Seite“ Schritt 2, `/hochladen`, alle KI-Sperren | Upload scheitert mit „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“ (403). Der Assistent fragt die Einwilligung erst später ab. Die Meldung hat keinen Link. Dieselbe Sperre gibt es beim Hochladen und bei der Probe-Matura. | `s1-12-erste-seite-upload-fehler-ki-zustimmung.png`; `app/api/material/hochladen/route.ts:29–30`; `lib/selbst-bauen.ts:59–60`; `app/erste-seite/Assistent.tsx:162–165, 351–360`; `lib/einwilligung.ts:16`; rundgang §2.3: +10 Klicks [gemessen] | Abbruch auf dem Hauptweg. Betrifft jedes neue Konto ab 14. Abbruchquote nicht gemessen. | Einwilligung (2 Sätze, „Mehr lesen“, Haken) im Assistenten **vor** dem Dateiwähler und als Haken im Hochladen-Formular. Jede Sperrmeldung bekommt „Jetzt zustimmen“ mit Rücksprung. | Aktivierung des Hauptwegs wird überhaupt erst möglich | S–M | **P0** (P0-1) | `app/erste-seite/Assistent.tsx`, `app/erste-seite/aktionen.ts`, `app/erste-seite/texte.ts`, `components/StoffHochladen.tsx`, `lib/einwilligung.ts`, `lib/probe-matura.ts:295`, `lib/probeschularbeit.ts:479` | CPO-01, UX-01, UX-02, ONB-01, ONB-02, GRW-01, GRW-02, UXW-01, SCH-01, CEO-11 (Teil) |
| PA-002 | Assistent nach dem Tutor-Umweg | Das Willkommensfenster kommt wieder. Fach und Fotos sind vergessen, der Assistent startet bei „1 von 5“. | `s1-15-heute-nach-zustimmung.png`; rundgang §2.3 Schritte 6–7 | Doppelarbeit, zweiter Abbruchpunkt | Stand (Fach, Upload-IDs) im Erste-Seite-Stand speichern, Rücksprung auf denselben Schritt | weniger Abbruch | S | **P0** (P0-2; ONB: P1, hochgestuft als Folge von PA-001) | `lib/erste-seite.ts`, `app/erste-seite/Assistent.tsx` | ONB-03, SCH-02 |
| PA-003 | Startseite, Funktionen, Preise, Tour, Übungen, Willkommensfenster | Falsche oder unbelegte Versprechen: Lernkarten „Nochmal / Kann ich“ und „Was du nicht kannst, kommt öfter“ (nicht gebaut); Gratis-„Übungen“ (nach der Startphase nicht enthalten); „ca. 3 Minuten“; Video „28 Sekunden“; Tutor „nicht aus dem Internet“ vs. „sucht im Internet“; KI als „Mia aus deiner Klasse“ | `app/landing-texte.ts:132, 214` (`held.nochmal`, `preise.gratisListe`); `components/bloecke/BloeckeAnzeige.tsx:286–341`; `lib/stoff-bau.ts:121`; `app/erste-seite/texte.ts:14`; `components/tour-texte.ts`; `app/uebungen/texte.tsx:142`; `StartVideo.tsx` | Enttäuschung nach der Registrierung, Vertrauensverlust bei Eltern und Schulen [Annahme] | Texte ersetzen: „Karten umdrehen und abfragen“; „Lernseite und Lernkarten (mit Plus auch Übungen)“; „Dauert ein paar Minuten – wir sagen dir Bescheid.“; Video ohne Zeitangabe oder entfernen; eine wahre Tutor-Formulierung; KI nicht als Mitschülerin | Glaubwürdigkeit, weniger Churn nach 30.1.2027 | S | **P0** (P0-3; mehrere Quellen: P1, hochgestuft, weil reine Textarbeit) | `app/landing-texte.ts`, `app/Landing.tsx`, `lib/faq.ts`, `app/funktionen/texte.tsx`, `app/so-funktionierts/texte.tsx`, `components/tour-texte.ts`, `app/erste-seite/texte.ts`, `app/uebungen/texte.tsx`, `lib/hilfe.ts`, `lib/ratgeber/artikel/*` | CEO-01, CPO-03, GRW-06, UXW-03, UXW-04, UXW-12, ONB-04, LP-03, LP-07 |
| PA-004 | Heute nach dem ersten Bau, Erfolgsseite, Ergebnis | Heute zeigt nach dem Bau „Deine erste Seite – in ein paar Minuten“ und „Noch nichts angefangen“. Die eigene Seite ist nicht verlinkt, der Kurz-Check zählt nicht. Es gibt keinen Ergebnis-Screen, die fertige Seite ist ein Listenlink. „Zur Startseite“ ist gleich laut wie „Seite ansehen“. | `s1-25-heute-nach-erster-seite.png`; `s1-20-erste-seite-fertig.png`; `s2-07-bau-fertig-full.png`; rundgang §2.4 | Das erste Erfolgserlebnis verpufft, kein Rückweg zum eigenen Stoff | Karte „Deine Seite ‚…' ist fertig · Fragen üben →“; Vorschau und Kurz-Check zählen als Weiterlernen; Ergebnis-Screen mit einem Primärknopf „Lernseite öffnen“ | Rückkehr an Tag 1 und 2 [Annahme] | S (Heute), M (Ergebnis-Screen) | **P0** (P0-4) | `app/Heute.tsx`, `lib/start.ts`, `lib/erste-seite.ts`, `components/ErsteSchritte.tsx`, `components/StoffHochladen.tsx`, `components/ErsteSeiteStart.tsx`, `components/StoffBauKarten.tsx`, `app/erste-seite/Assistent.tsx` | UX-03, UX-26, ONB-16, GRW-11, SCH-06, DES-01, UXW-09 (Teil) |
| PA-005 | Heute für neue Konten, „Erste Schritte“ | Die einzige hervorgehobene Karte ist „Klasse beitreten“. „Mitschrift hochladen“ führt zu `/mitschriften` (Datei an Lehrkraft) statt zum Lernseiten-Bau. Leere Statistik als erster Block. | `leer-heute.png`; `components/ErsteSchritte.tsx:25–26`; `texte/leer-heute.txt` | Neue landen im falschen Weg, USP-Bruch | Eine Aufgabe „Lernseite aus deinem Heft“ (→ `/erste-seite`), danach „Prüfung eintragen“, „Erste Fragen“; Klasse zuletzt oder nur mit Code | Aktivierung | S | **P0** (P0-5; UXW-02 als P0 übernommen) | `components/ErsteSchritte.tsx`, `app/page.tsx`, `app/heute-texte.ts` | UX-04, ONB-17, UXW-02, DES-06 (Teil), CPO-11 (Teil) |
| PA-006 | Registrierung Schritt 2 | Der Statistik-Hinweis ist ein Pflicht-Haken, sieht aber aus wie eine Info. Der Knopf „tut nichts“, solange er fehlt. | `s1-05-registrieren-schritt2.png`; `app/registrieren/RegistrierenFormular.tsx:358`; rundgang §2.1 Schritt 8 | Abbruch in der Registrierung (Simulation, nicht beobachtet) | Haken entfernen und als Satz mit Link zeigen, oder als echte, sichtbare Einwilligung mit Fehlermeldung am Knopf | mehr fertige Registrierungen [Annahme] | S | **P0** (P0-6; ONB: P1, hochgestuft wegen SCH-Moment 4) | `app/registrieren/RegistrierenFormular.tsx`, `app/registrieren/aktionen.ts`, `app/registrieren/texte.ts` | SCH-04, ONB-09, UXW-08 (Teil) |
| PA-007 | Demo, „+ Hochladen“ | Der Hauptknopf der Demo führt auf eine 404-Seite. | `s3-13-demo-hochladen-handy.png`; rundgang §4 | „Die App ist kaputt“ (Simulation) | Sofortlösung: Knopf ausblenden oder auf eine Erklärseite mit Beispiel führen. Die volle Demo ist PA-033. | Demo schreckt nicht mehr ab | S | **P0** (P0-7) | `app/demo/*`, `app/hochladen/page.tsx` | SCH-03, ONB-23, UX-05 (Teil), GRW-16 (Teil) |
| PA-008 | Erinnerungen | Eigene Prüfungen bekommen keine Erinnerungs-Mail. Nur Kurs-Prüfungen werden erinnert. | `lib/erinnerungen.ts:189–193` | Kein Rückholimpuls vor der Prüfung; der Konto-Check suggeriert das Gegenteil | Eigene Prüfungen (`nurFuer`) einschließen, 7/3/1 Tage vorher, mit Deep-Link und UTM | D1/D7-Wiederkehr, Rückkehranker der Prüfungsstrategie | S | **P0** (P0-8; seit Audit 4.12. offen) | `lib/erinnerungen.ts`, `lib/mail-vorlagen.ts` | GRW-03 |
| PA-009 | Pläne, Startphase, Bezahlen | Die Startphase endet live am 30.1.2027. Danach fallen Übungen, Probetest und Probeschularbeit für Gratis weg. Plus ist nicht kaufbar, es gibt keinen Preis. Die Startphase-Mail ginge um den 31.12. hinaus, also in den Ferien [Annahme]. | `drizzle/0047_plaene.sql:76–79`; `lib/stoff-bau.ts:121`; `lib/schalter.ts:268–271` (`bezahlen` aus); `lib/plaene.ts:42`; `texte-web/preise.txt` | Das Kernversprechen bricht mitten in der Schularbeitssaison; kein Beleg für das Geschäftsmodell | Entscheidung bis 15.1.2027: kein hartes Ende (verlängern **oder** Übungsseite und Probeschularbeit bleiben gratis), kleiner Bezahltest mit Pässen für eine kleine Gruppe, Mitteilung 12.–14.1. statt in den Ferien | Retention, erster Zahlungsbeleg | Entscheidung; Umsetzung M | **P0** (P0-9; Quellen: P1/P3) | `lib/plaene.ts`, Admin → Pläne, `lib/zahlung-*.ts`, `app/preise/texte.tsx`, `app/landing-texte.ts` | CPO-02, GRW-08, GRW-20, CEO-07 |
| PA-010 | Messung (PostHog EU, eigene DB) | Nichts im Assistenten `/erste-seite` wird gemessen. Es fehlen Upload-Fehler, Bau fertig/Fehler, Einzelfrage, Mailbestätigung, CTA-Ort. Wer eine Schule wählt, fällt aus der Messung. `registrierung_fertig` heißt „angelegt“, nicht „bestätigt“. | `grep` in `app/erste-seite/` ohne Treffer; `lib/nutzung.ts:95–106`; `BestaetigenFormular.tsx:34`; `docs/posthog.md` | Jede Entscheidung bleibt geraten. Pilot und Startphase-Entscheidung sind nicht überprüfbar. | Ereignisse nach [Kapitel 17](17-kpis-tracking-ab-tests.md), Trichter neu, Schulbezug beendet die Messung nicht mehr (Rechtsprüfung), Admin-Kachel | Entscheidungsgrundlage für alles Weitere | M | **P0** (P0-10; Quellen: P1, hochgestuft) | `lib/browser/nutzung.ts`, `lib/nutzung.ts`, `lib/nutzung-ereignis.ts`, `app/erste-seite/Assistent.tsx`, `components/StoffHochladen.tsx`, `components/bloecke/BloeckeAnzeige.tsx`, `app/Landing.tsx`, `app/admin`, `docs/posthog.md` | GRW-04, GRW-10, CPO-09, ONB-24, CEO-04 (Teil), LP-10, GRW-17 (Teil) |

**Nicht als P0 übernommen, mit Gegenstimme** (Diskussion 4.1): LERN-01 (LERN: P0, hier PA-019 P1), LERN-02 (LERN: P0, hier PA-046 nach dem Pilot), LERN-20 (LERN: P0, hier PA-023 P1, aber Voraussetzung für den Blitz-Check), DES-02 (DES: P0, hier PA-029 P1). Dazu LP-01 Cookie (LP: P0, Diskussion: P1-4, hier PA-014).

### P1 – Jänner bis März 2027

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien | Quell-IDs |
|---|---|---|---|---|---|---|---|---|---|---|
| PA-011 | Fachauswahl in Assistent, Hochladen, Prüfung | Die Auswahl zeigt nur Fächer, zu denen es schon Stoff gibt (lokal: Chemie, Biologie, Latein, Mathematik). „Geschichte“ fehlt, die Prüfung landet unter Mathematik. Fach ist faktisch Pflicht, aber nicht markiert. | `s1-10-…-handy.png` (laut SCH); `s2-11-pruefung-eintragen.png`; `s2-12a-pruefung-ohne-fach.png`; rundgang Szenario 2 | „Mein Fach gibt's nicht“, Prüfung im falschen Fach | Volle österreichische Fächerliste + „Anderes Fach“, Fach als Pflichtfeld zuerst, Inline-Prüfung | Datenqualität, Lernplan stimmt | S | **P1** (P1-1) | `app/pruefungen/eintragen/*`, `app/erste-seite/*`, `app/hochladen/*`, `lib/pruefungen.ts` | UX-12, SCH-07, CPO-06 (Teil), CEO-11 (Teil) |
| PA-012 | Prüfungs-Checkliste, Merkzettel | Fortschritt wird nur im Browser gespeichert. | `components/PrepListe.tsx:22`; `leer-merkzettel` (laut UX) | Verlust beim Gerätewechsel | Serverseitig speichern | Kernobjekt Prüfung wird verlässlich | M | **P1** (P1-2) | `components/PrepListe.tsx`, `app/pruefungen/[id]/*`, `app/merkzettel/*` | CPO-06 (Teil), UX-13 |
| PA-013 | Registrierung, Login | 5 Pflichtfelder plus Schulblock und Code-Felder. „Mit Google weiter“ steht unter dem Formular. Google ist nur für Tester an, Apple aus. Mailbestätigung vor dem ersten Wert. | `s1-05-registrieren-schritt2.png`; `s1-07-email-bestaetigen.png`; `RegistrierenFormular.tsx:13`; `lib/schalter.ts:160–169` | Abbruch vor dem ersten Wert [Annahme] | E-Mail + Passwort (+ Alter), Benutzername ableiten; Google oben für alle ab 14; Schul-/Code-Felder hinter „Ich habe einen Code“; Mailbestätigung nach dem ersten Erfolg mit engen Grenzen. Apple vorerst nicht. | Registrierungsquote | S–M | **P1** (P1-3; ONB-10/11, GRW-09, CEO-12: P2) | `app/registrieren/RegistrierenFormular.tsx`, `app/registrieren/aktionen.ts`, `app/registrieren/texte.ts`, `app/registrieren/bestaetigen/*`, `lib/schalter.ts`, Auth-Konfiguration | ONB-08, ONB-10, ONB-11, UX-14, GRW-09, SCH-08, CEO-12, UXW-08 |
| PA-014 | Cookie-Banner | Am Handy deckt der Banner rund die Hälfte des ersten Screens samt Headline-Pointe und CTA ab. Der Kurztext verschweigt die Sitzungsaufzeichnung. | `start-handy-fold.png`; `start-desk-fold.png`; `registrieren-handy-fold.png`; `app/globals.css:1410–1417`; `lib/texte/rahmen.ts:46` | Der erste Eindruck ist ein Datenschutztext | Leiste unten (≤ 72 px Desktop, ≤ 120 px Handy), 2 gleichwertige Knöpfe, ehrlicher Kurztext (TXT-027) | Hero wird überhaupt gesehen | S | **P1** (P1-4; LP-01: P0, UX-19/SCH-14: P2) | `components/CookieBanner.tsx`, `app/globals.css`, `lib/texte/rahmen.ts` | UX-19, ONB-12, DES-03, GRW-05, UXW-11, LP-01, SCH-14 (Teil) |
| PA-015 | KI-Fehler beim Bau, Limits | Nach 6 min 40 s erscheint „Fehler der KI (?)“ mit Fehlernummer, ohne „Nochmal“. Limits widersprechen sich („mehr“ vs. „20“), ein Dollar-Budget wird sichtbar. | `s7-04-generierung-fehlgeschlagen.png`; rundgang §8.2; TXT-094…103 | Vertrauensverlust, unklar, ob der Upload zählt | Hinweis nach spätestens 90 s mit „Nochmal versuchen“ / „Benachrichtige mich“; Fehlertext in drei Teilen (was, Foto gespeichert, was jetzt); Kontingent bei Fehler nicht abziehen; kein Dollar-Budget zeigen | Vertrauen, Wiederkehr | S–M | **P1** (P1-5) | `app/hochladen/*`, `lib/stoff-bau.ts`, `lib/ki-bau.ts`, `components/StoffTexte.ts`, `lib/plaene-katalog.ts` | UX-09, SCH-09, UXW-06, DES-21, GRW-07 |
| PA-016 | Job-Warteschlange, Erstbau | `stoff_bau` läuft plattformweit mit 1 gleichzeitigen Job. Der Erstbau wartet hinter allen anderen. Seitenbau mit Opus auch im Gratis-Plan, Kosten je Stapel unbekannt. | `lib/jobs.ts` (`stoff_bau.gleichzeitig: 1`); `lib/tutor.ts:76–83`; rundgang §10 | Wartezeit wächst mit gleichzeitigen Anmeldungen (Klasseneffekt) [Annahme] | Eigene Priorität für den ersten Bau oder `gleichzeitig` ≥ 3; Kosten je Stapel messen (`ki_kosten` inkl. Worker); Modellwahl erst nach Messung | Aktivierung bei Spitzen, Tragfähigkeit des Preismodells | S–M | **P1** (P1-6; CEO-16: P2) | `lib/jobs.ts`, `lib/job-einstellungen.ts`, `lib/stoff-bau.ts`, `lib/ki-bau.ts` | ONB-05, CEO-16 |
| PA-017 | Erste Lernseite | Die Stoff-Vorlage verlangt keinen Quiz-Teil, eine erste Frage ist nicht garantiert. Die erste Seite hat nur „Lösung anzeigen“, keine Eingabe. | `lib/ki-bau.ts:108–112`; `s1-24-uebung-loesung.png`; rundgang §2.3 | Kein Erfolgserlebnis „Üben“ am Tag 1 | Stoff-Vorlage: am Ende Kurz-Check mit 3–5 Fragen (auch Gratis); darunter Knopf „Übungen mit neuen Zahlen“ | Kernversprechen „Üben“ am Tag 1 | S–M | **P1** (P1-7) | `lib/ki-bau.ts`, `components/bloecke/*` | ONB-06, SCH-12 |
| PA-018 | Blitz-Check (neu, Variante D) | Der erste Erfolg hängt am minutenlangen Seitenbau. „Probier's gleich“ auf der Startseite zeigt fremden Mathe-Stoff. | `03-onboarding.md` §4.4, §7.4; `components/oeffentlich/ProbierGleich.tsx`; `start-handy-full.png` | Zeit bis zur ersten Frage heute 7–13 min [gemessen im Rundgang mit Mock] | 3 Fragen aus 1 Foto, kleines Modell, nur Fragen mit Antwort wörtlich im Foto, „Frage falsch? melden“, Eval-Stichprobe vor Start; dafür fällt „Probier's gleich“ weg | Zeit bis zur ersten Frage ≈ 1–2 min [Schätzung ONB] | M | **P1** (P1-8; Experiment mit Abbruchmöglichkeit; ONB-15: P2) | neu `app/erste-seite/blitz.ts`, `lib/tutor.ts`, `lib/uebungen.ts`, `app/erste-seite/Assistent.tsx`, `components/oeffentlich/ProbierGleich.tsx` | ONB-07, ONB-15, LERN-07 (Bedingung), LERN-20 (Bedingung) |
| PA-019 | Lernkarten-Block, Gamification | Lernkarten haben nur Zurück/Weiter, keinen Lernstand, keine Wiederholung. Tagesziel und Serie zählen sogar leere Antworten und stehen neben dem Wochenziel. | `components/bloecke/BloeckeAnzeige.tsx:285–340`; `s1-22-lernkarte-umgedreht.png`; `s6-11-heute-nach-woche-full.png`; `app/uebungen/aktionen.ts:256`; Vorlage `lib/sprachen-speicher.ts:81–151` | Eigener Stoff wird nie verteilt wiederholt; Aktivität statt Können | „Nochmal / Kann ich“ nach dem Umdrehen, Stand am Server, Fälligkeit (Leitner nach Vokabel-Muster); Tagesziel, Serie und „In Folge“ entfernen | Rückkehrgrund, Werbeaussage wird wahr | M | **P1** (P1-9; LERN: P0, Dissens; LERN-14: P2) | `components/bloecke/BloeckeAnzeige.tsx`, `lib/db/schema.ts` (neue Tabelle `karten_stand`), `lib/zeit-plan.ts`, `lib/dranbleiben.ts`, `app/uebungen/aktionen.ts` | LERN-01, CEO-02, CPO-07, LERN-14 |
| PA-020 | Fehlerheft | „Richtig“ direkt nach der Lösungsanzeige setzt den Fehler auf erledigt. | `lib/uebungen.ts:356–360` | Leitner wird umgangen, falsches Gefühl von „gelernt“ | Im Set nur Stufe +1, `erledigt` nur über das Training | Glaubwürdigkeit des Fehlerhefts | S | **P1** (P1-10) | `lib/uebungen.ts` | LERN-04 |
| PA-021 | Bereit-Wert, Wissenslandkarte | Anschauen zählt bis 20 %, es zählt der Bestwert statt der aktuellen Leistung, kein Vergessen. | `lib/wissenslandkarte.ts:47–58`; `lib/bereit-tests.ts:8–19`; `s6-11-heute-nach-woche-full.png` | Falsche Sicherheit oder falsche Angst | Nur Abruf zählt, zeitgewichtet; Stufen in Worten plus nächster Schritt | Vertrauen, klarer Rückkehrgrund | M | **P1** (P1-11) | `lib/wissenslandkarte.ts`, `lib/bereit-tests.ts`, Heute-Karte | LERN-05 |
| PA-022 | Bau-Prompt | Schüler-Uploads laufen mit dem Lehrkraft-Prompt („hinweis an die Lehrkraft“). Quelle für Übungen ist die KI-Zusammenfassung, nicht das Original. Heft-Fehler werden übernommen. Schulstufe fehlt (`stufe: null`). | `lib/ki-bau.ts:566, 584`; `lib/uebungen.ts:44, 214–218`; `lib/probeschularbeit.ts:237–241`; `app/hochladen/aktionen.ts:111`; `lib/stoff-bau.ts:818` | Fehler pflanzen sich fort, Niveau geraten | Schüler-Prompt mit Hinweis an die Schüler:in; Original-Auszug als Quelle, Platz je Thema; Achtung-Kasten „Im Heft steht … richtig ist …“; Schulstufe aus dem Profil | Inhalt passt wirklich zum Stoff | S–M | **P1** (P1-12; CPO-12: P2) | `lib/ki-bau.ts`, `lib/stoff-bau.ts`, `lib/uebungen.ts`, `lib/probeschularbeit.ts`, `lib/tutor.ts`, `app/hochladen/aktionen.ts`, `app/erste-seite/aktionen.ts` | CPO-12, LERN-06, LERN-08, LERN-09 |
| PA-023 | Inhaltsqualität | Keine Evals der generierten Inhalte, keine unabhängige Prüfung der KI-Lösungen. Der Rundgang lief mit Mock. | `rundgang.md` §0; `lib/uebungen.ts:117` | Kernversprechen unbelegt; Falsches wird als richtig eingeübt | 20 echte Uploads (Fächer × Fotoqualität) mit Rubrik (Korrektheit, Abdeckung, Anforderungsbereich, Halluzination), vor jedem Modellwechsel; zweiter Lauf mit kleinem Modell löst jede geschlossene Aufgabe nach | Grundlage jeder Qualitätsaussage | M | **P1** (P1-13; LERN: P0, Dissens; Voraussetzung für PA-018) | neues Skript, `lib/ki-pruefung.ts`, `lib/uebungen.ts`, `lib/probeschularbeit.ts`, `lib/ki-bau.ts` | LERN-20, LERN-07 |
| PA-024 | Probeschularbeit, Probe-Matura | Offene Aufgaben (`aufgaben`) sind verboten, Mathe ist Ankreuzen, die Note wird aus KI-Items errechnet. | `lib/probeschularbeit.ts:47, 211–213`; `lib/probe-matura.ts:329`; `s2-24-probeschularbeit-laeuft.png` | Misst Wiedererkennen, überschätzt Bereitschaft | Offene Aufgaben ≥ 40 % in Mathe mit Rubrik; Note als „ungefähr X (Schätzung)“ | Realistische Vorbereitung = Kernversprechen | M | **P1** (P1-14) | `lib/probeschularbeit.ts`, `lib/probe-matura.ts` | LERN-10 |
| PA-025 | Prüfungsseite, Lernplan | Lernplan, Probeschularbeit, Übungsset, Notenrechner sind über vier Menüpunkte verteilt. Es gibt drei Planer, der Lernplan staut die Wiederholung am letzten Tag. | `lib/navigation.ts` (`lernen()`); `lib/lernplan.ts:27–57`; `lib/dranbleiben.ts`; `lib/zeit-plan.ts`; `s2-13-pruefung-detail.png` | Kernablauf unsichtbar, gestautes statt verteiltes Lernen | Prüfungsseite als Zentrale mit **einem** Plan (täglich neu + fällig gemischt, Vortag Probeschularbeit) | Differenzierung sichtbar, klarer Tagesauftrag | M | **P1** (P1-15) | `app/pruefungen/[id]`, `app/uebungen/dranbleiben`, `app/uebungen/probeschularbeit`, `app/notenrechner`, `lib/lernplan.ts`, `lib/zeit-plan.ts`, `lib/dranbleiben.ts` | CPO-08, LERN-13 |
| PA-026 | Heute für erfahrene Nutzer | 11–12 Blöcke, rund 30 Ziele, fünfmal „jetzt üben“. | `s6-11-heute-nach-woche-full.png`; `texte/s6-11-heute-nach-woche.txt` | Entscheidungslähmung [Annahme] | Drei Zonen bzw. 5 Module: „Jetzt dran“-Karte mit einem Knopf, Plan-Liste, Weiterlernen | höhere Startquote [Annahme] | M | **P1** (P1-16) | `app/Heute.tsx`, `app/page.tsx`, `app/heute-texte.ts`, `app/heute-dran.css`, `components/MeinLernplan.tsx`, `components/TageszielRing.tsx`, `lib/start.ts` | CPO-05, UX-11, DES-05, LERN-17 |
| PA-027 | Navigation, Lernen-Menü, Übungen-Hub | 30 Menüziele, 12 gleichrangige Punkte unter „Lernen“, Merkzettel doppelt, Klassenwelt für Selbstlerner sichtbar. Übungen-Hub mit 11 Kacheln, 7–8 × BETA, Duplikat „Erklär's mir“. Fächer und Mein Stoff sind zwei Orte. | `s4-menue-lernen.png`; `s4-menue-lernen-handy.png`; `leer-uebungen.png`; `s2-16-uebungen-full.png`; `lib/navigation.ts:63–76, 193–200`; rundgang §1.1 | Orientierungsverlust, „zu viel“ | Lernen mit höchstens 5 Punkten; „Dein Stoff“ als ein Ort; Übungen in 3 Gruppen; Spezialwerkzeuge verborgen (Code bleibt) | Aktivierung, Retention, weniger Wartung | S–M | **P1** (P1-17; CEO-10, DES-10, UXW-17, SCH-13, UX-16: P2) | `lib/navigation.ts`, `components/Kopfzeile.tsx`, `components/nav/*`, `lib/funktion-pfade.ts`, `lib/schalter.ts`, `app/faecher/*`, `app/hochladen/meins/*`, `app/uebungen/page.tsx` | UX-06, UX-07, UX-16, CPO-04, CEO-10, UXW-17, SCH-13, DES-09, DES-10 |
| PA-028 | Mitschriften vs. Hochladen | „Mitschrift hochladen“ (Datei teilen) und „Hochladen“ (Lernseiten bauen) versprechen dasselbe. Für Selbstlernende ist `/mitschriften` eine Sackgasse. | `leer-mitschriften` (laut UX); rundgang §1.2, §5.1 | Falsche Erwartung, kein Ergebnis | Eine Seite mit Option „nur Datei an Lehrkraft schicken“, ohne Kurs ausblenden | Aktivierung, Klarheit | S | **P1** (P1-18) | `app/mitschriften/*`, `app/hochladen/*`, `components/ErsteSchritte.tsx` | CPO-11, UX-15 |
| PA-029 | Hochladen-Formular | Am Handy ist im ersten Screen kein Upload-Element sichtbar. 11 Steuerelemente, doppelter Rechte-Haken, Plus-Abzeichen, Wörter wie „Freigabe“, „Stapel“, „eigene Verantwortung“. | `leer-hochladen-handy.png`; `s2-02-hochladen-formular-full.png` | Reibung im Kernweg, Angst vor Sichtbarkeit [Simulation] | Kamera-/Drop-Bereich zuerst, ein Satz „Nur du siehst das.“, Optionen unter „Mehr Optionen“, ein Rechte-Haken | Aktivierung | M | **P1** (P1-19; DES-02: P0, Dissens; SCH-17: P2) | `components/StoffHochladen.tsx`, `app/hochladen/*`, `app/mobil-*.css` | UX-08, DES-02, SCH-17 |
| PA-030 | Onboarding-Systeme, App-Tour | Drei Einstiege (Willkommensfenster, Erste Schritte, „Vier kurze Schritte“). Tour mit 12/13 Schritten und 16 Neuheiten, ohne Hochladen. | `s4-tour-01.png` … `s4-tour-ende.png`; rundgang §5.1/5.2 | Überforderung, Überspringen | Ein System: Fenster → eine Karte „Nächster Schritt“; Tour mit 4 Schritten (Heute, Hochladen, Üben/Lernen, Tutor), Ende „Erstes Foto“; Neuheiten in die Glocke | Aktivierung | S | **P1** (P1-20; ONB-18/19, GRW-12: P2) | `components/Tour.tsx`, `components/SeitenTour.tsx`, `components/tour-texte.ts`, `app/Heute.tsx`, `components/ErsteSeiteStart.tsx`, `components/ErsteSchritte.tsx` | ONB-18, ONB-19, UX-10, SCH-10, GRW-12, UXW-09 (Teil), DES-06 (Teil) |
| PA-031 | Startseite: Positionierung und Hero | Die Unterzeile „Foto rein. Lernseite raus.“ beschreibt eine Kategorie. Der Hero hat 4 Wege (CTA, Schulsuche, Demo, Mini-Quiz). „Kostenlos starten“ sagt nichts über die Handlung. Schulsignale schrecken Einzelne ab [Simulation]. Table Stakes werden als Besonderheit beworben. | `start-desk-fold.png`; `start-handy-fold.png`; `app/Landing.tsx:84–107`; `app/landing-texte.ts`; `texte-web/start.txt` | Austauschbar mit anderen Anbietern, Streuung | Headline „Schularbeit am Freitag? Passt.“ bleibt; Unterzeile mit Termin vor Stoff; 1 Primär-CTA, Demo als Textlink, Schulsuche zu „Für Schulen“; drei Unterschiede statt Funktionsliste. Siehe [Kapitel 13](13-landingpage-konzepte.md). | Differenzierung in 5 Sekunden [Annahme] | S–M | **P1** (P1-21; CPO-14, ONB-13/14, CEO-15: P2) | `app/landing-texte.ts`, `app/Landing.tsx`, `app/landing.css`, `components/oeffentlich/*`, `app/login/texte.ts` | CPO-14, CEO-03, CEO-15, UXW-07, DES-13, LP-02, ONB-13, ONB-14, SCH-11, GRW-17 (Teil) |
| PA-032 | Begriffe in der App | Kein Glossar: Lernseite/Zusammenfassung, Stapel/Lernstapel, Stoff/Material/Unterlagen, vier Probe-Namen, Konto/Account. | TXT-Zählung (06 Teil 1); `texte/s2-02-hochladen-formular.txt`; rundgang §6, §7 | Lernaufwand auf jeder Seite | Glossar G1–G33 aus [06](anhang/06-ux-writing.md) verbindlich, per Suchen/Ersetzen in den Textdateien | Verständlichkeit, weniger Support | M | **P1** (P1-22; CPO-18: P3, UX-21: P2) | alle `*texte*.ts`, `lib/navigation.ts`, `lib/plaene-katalog.ts`, `lib/plus-funktionen.ts` | UXW-05, CPO-18, UX-21 |
| PA-033 | Demo mit Beispielblatt | Upload und Tutor sind in der Demo aus, also genau der Kern. Der Demo-Rundgang ist lehrkraftlastig, mit eigenem Header. | `s3-13-demo-hochladen-handy.png`; `demo_rundgang-desk-fold.png`; rundgang §4 | Der Unterschied ist ohne Konto nicht erlebbar | Vorgefertigter „Upload“ eines Beispielblatts mit gespeichertem Ergebnis (keine Live-KI); Schüler-Rundgang mit Standard-Header | Conversion Demo → Konto [Annahme] | M | **P1** (P1-23; CEO-13, GRW-16: P2, UX-25: P3) | `app/demo/*`, `lib/demo.ts` | UX-05, UX-25, CEO-13, GRW-16 |
| PA-034 | Nach der Prüfung, Rückblick | Kein Rückblick, kein Notenfeld, kein Anstoß zum nächsten Termin. Fortschritt über die Woche unsichtbar. | `lib/db/schema.ts:374–397`; grep „Wie ist's gelaufen“ ohne Treffer | Kein Lernsignal, kein Rückholreiz | Am Tag nach dem Termin „Wie ist's gelaufen? (1–5, freiwillig)“, Vergleich mit Probetest, „Nächsten Termin eintragen“; nur für die Person sichtbar | Datenvorteil, Brücke zur nächsten Prüfung | S–M | **P1** (P1-24; CPO-17, LERN-21: P2) | `lib/db/schema.ts`, `app/pruefungen/[id]`, `lib/pruefungen.ts`, `lib/bereit-tests.ts`, `lib/mail-vorlagen.ts`, `lib/dranbleiben-heute.ts` | CEO-06, CPO-17, LERN-21 |
| PA-035 | Unter 14 | `/erste-seite` liefert 404, die Tour verspricht Stoff, Hochladen ist offen. Die Eltern-Mail ist optional, der Weg zur Zustimmung unklar. Nicht messbar. | `s1-31-heute-unter14.png`; `s1-32-erste-seite-unter14.png`; `s1-34-hochladen-unter14.png`; rundgang §2.2 | Sackgasse, Frust, Elternvertrauen | Kein 404; Screen „Eltern fragen“ mit Teilen-Knopf; ehrlicher Satz, dass Eltern zustimmen müssen; Eltern-Status auf Heute. **Kein B2C-Ausbau.** | Vertrauen | S–M | **P1** (P1-25; UX-20, GRW-18: P2) | `app/registrieren/*`, `lib/eltern.ts`, `app/Heute.tsx`, `app/erste-seite`, `app/hochladen/*`, Eltern-Seite | ONB-20, GRW-18, UX-20 |
| PA-036 | Fokusring, Tokens, Kontrast | Fokusring `--lime-tief` 1,48:1 auf Papier, seit 4.12. offen. Zwei Token-Dateien mit Drift, zwei Primärknopf-Farben. Hilfetext `--leise` 3,09:1. | `app/globals.css` (`.logo:focus-visible`); `components/oeffentlich/css/basis.css`; `lib/stile/checkliste.css`; `start-desk-fold.png` vs. `leer-heute-full.png` | Barrierefreiheit, Risiko bei Schulvergaben, Marke wirkt wie zwei Produkte | 2-px-Tinte + Lime-Halo als Fokus; ein Token-Set, `.oe`-Variablen darauf; Primärknopf überall gleich; `--leise` auf `#6b6b64` | Schultauglichkeit, Wartbarkeit | S–M | **P1** (P1-26; DES-20: P2, hier mitgenommen) | `lib/stile/checkliste.css`, `app/globals.css`, `components/oeffentlich/css/basis.css`, `public/prepped-inhalt.css` | DES-04, DES-07, DES-20 |
| PA-037 | Schalter-Disziplin | 49 neue Schalter in 12 Tagen, kein Abbau. | `lib/schalter.ts` (94 Schalter) vs. Commit `87644d8` | Komplexität, Testlast, Bus-Faktor | Feature-Freeze bis P0 erledigt; Regel „1 neu = 1 raus/versteckt“; Schalterliste mit Besitzer und Messgröße | Fokus | XS | **P1** (P1-27) | `lib/schalter.ts`, `AGENTS.md` / `CONTRIBUTING.md` | CPO-10 |
| PA-038 | Marktplatz Lernapps 2027/28 | Fristen 2026/27 verpasst. Rechtsform „Privatperson“, Qualitätsprüfung offen. | OeAD „Regelbetrieb für Anbietende“ (CEO Recherche); `texte-web/ueber-uns.txt` | Wichtigster bezahlter Kanal fehlt bis mindestens Herbst 2027 | Bis März 2027: Rechtsform und Geschäftsfähigkeit mit rechtlicher Beratung klären, OeAD-Kriterien durcharbeiten, Einreichung vorbereiten, Schullizenz-Preis festlegen | Zugang zu Schulbudgets | M (Papier) | **P1** (P1-28) | organisatorisch; `app/fuer-schulen/*` | CEO-09 |
| PA-039 | Klasse ohne Lehrkraft, Klassenpilot | Eine Klasse entsteht nur über Schule oder Lehrkraft. Erfolg des Pilots ist nicht definiert. | rundgang §2.4; `lib/schalter.ts:268–271` | Netzwerkeffekt startet ohne Lehrkraft nicht | Gruppe vom Typ „Klasse“ mit Stoff und Terminen für alle; Pilot mit vorher festgelegten Schwellen und Wochenkennzahl „Prüfungen mit Prepped vorbereitet“; Start erst, wenn PA-010 Klassen erfasst | Kern des Burggrabens laut CEO, KI-Kosten pro Kopf sinken [Annahme] | M | **P1, strittig** (P1-29; CPO/GRW: erst nach PA-010) | `app/gruppen/*`, Admin/Statistik | CEO-05, CEO-04 (Teil) |
| PA-040 | Schwebende Elemente | Feedback-Pille, Tutor-Pille und mobile Feedback-Blase überlagern Inhalt. Ein Tooltip verdeckt den Titel. | `s6-04`, `s6-08`, `s6-11-heute-nach-woche-handy.png`, `s8-04-bio-lernseite-handy` (laut DES) | Lesbarkeit, Unruhe | Nur der Tutor schwebt; Feedback ins Konto-Menü/Fußzeile; Tooltips nie über H1 | Lesequalität | S | **P1** (Quelle; nicht in Diskussion) | `components/FeedbackKnopf.tsx`, `components/TutorSeitenchat.tsx`, `app/mobil-schwebend.css`, `components/SeitenHinweis.tsx` | DES-11 |
| PA-041 | Startseite: echtes Beispiel (Konzept B) | Der Hero zeigt nur ein Mockup, kein echtes Ergebnis. Das Mini-Quiz ist generisch. | `texte-web/start.txt:47–70`; `ProbierGleich.tsx` | USP behauptet, nicht bewiesen | „Tipp auf ein Heft“ mit echten, unbearbeiteten Ausgaben; Ergebnisse vorher auf Richtigkeit prüfen (nach PA-023) | Differenzierung ohne Social Proof [Annahme] | M | **P1** (LP; nicht in Diskussion; GRW-15, LP-05: P2) | neu `components/oeffentlich/BeispielHeft.tsx`, `/beispiel/[fach]`, `ProbierGleich.tsx` | LP-04, LP-05, GRW-15 (Teil) |
| PA-042 | Für Eltern, Eltern-Mail | Sie/du-Mischung. „Alles ohne KI geht trotzdem“ ist irreführend. Der Betreff nennt nur den Tutor. | TXT-168/169/170 | Eltern stimmen einem anderen Umfang zu als gemeint | Sie-Form durchziehen, Umfang der Zustimmung klar benennen | Vertrauen, Rechtssicherheit | S | **P1** (UXW; nicht in Diskussion) | `app/fuer-eltern/texte.ts`, Eltern-Mail-Vorlage | UXW-10 |

### P2 – nach dem Kern, meist Februar bis April 2027 oder später

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien | Quell-IDs |
|---|---|---|---|---|---|---|---|---|---|---|
| PA-043 | Startseite gesamt | 11 Abschnitte, rund 10 490 px (Desktop), 17 Handy-Bildschirme. USP-Satz erst im 5. Block. Termin-Vorteil nur als Dashboard mit Rangliste. Eltern-Argumente nur im Fuß. | `web-messung.json`; `start-desk-full` / `start-handy-full.png`; `texte-web/start.txt` („Lern-Cockpit“) | Pointe weg, Ermüdung [Annahme] | 6 Abschnitte (Kapitel 13); Termin-Abschnitt nach Konzept D mit `?termin=`; 3 Sätze für Eltern im Preis-Abschnitt; Vorher/Nachher | Scrolltiefe, Landing-Conversion [Annahme] | M | **P2** (Mehrheit; LP-06: P1) | `app/Landing.tsx`, `app/landing.css`, `app/landing-texte.ts`, `app/registrieren`, `app/erste-seite/Assistent.tsx` | LP-06, LP-08, LP-09, UX-18, SCH-14 (Teil), GRW-15 |
| PA-044 | Startphase-Datum, Limits | Website „bis 30. Jänner 2027“, lokale App „31.8.2027“. Preisblock „3 Lernstapel“ vs. App „0 von 20 Stapeln“. | `start-desk-fold.png`; `leer-heute.png`; `lib/plaene.ts:42`; `components/StartphaseHinweis.tsx` | Das Datum ist laut Audit-Regel ein **Testartefakt** der lokalen Instanz, kein belegter Produktwiderspruch. Offen ist nur, ob alle Texte aus einer Quelle kommen. | In Produktion prüfen; ein Wert aus einer Quelle (`startphaseStand`, `lib/plaene-katalog.ts`) auf allen Seiten; „Lernstapel“ einheitlich benennen | Vertrauen | S | **P2** (ONB-22, SCH-15: P2; DES-23, CEO-08: P1) | `lib/plaene.ts`, `components/StartphaseHinweis.tsx`, `app/landing-texte.ts`, `app/preise/texte.tsx`, `lib/oeffentlich.ts` | DES-23, ONB-22, SCH-15, CEO-08 |
| PA-045 | Pläne und Produktnamen | 4 Pläne, 3 ohne Preis, widersprüchliche Grenzen. Namen: Gratis, Plus, Duo, Schularbeits-Pass, Gruppen-Pass, Startphase-Ticket, Gründer-Plus, Schul-Plan. „Gründer-Vorteil“ für Schüler:innen. | `texte/leer-konto-plan.txt`; `texte-web/preise.txt`; TXT-023, 141, 142 | Preislogik schwer erfassbar, Misstrauen | Bis zum Bezahlstart eine Karte; Gratis / Plus / Schul-Plan + „Früh-dabei-Bonus“; „Bald verfügbar“ ausblenden | Conversion zu Plus | S–M | **P2** (Diskussion 4.4 „sofort vereinfachen“; UXW-20: P3) | `app/konto/plan/*`, `app/preise/texte.tsx`, `lib/plaene-katalog.ts`, `app/landing-texte.ts` | UXW-16, UXW-20, UX-24 |
| PA-046 | Karteikasten für alle Items, Intervalle | Nur Fehler und Vokabeln werden wiederholt. Intervalle fest 1/3/7/14 Tage, ohne Bezug zum Prüfungsdatum. | `lib/fehler-training.ts:25–43`; `lib/sprachen.ts:245` | Vergessen vor der Prüfung bei „gekonntem“ Stoff | Stoff-Karteikasten über Quiz, Lücke, Rechnen, Karten; Intervall ≤ ⅓ der Tage bis zur Prüfung, letzte Wiederholung 1–2 Tage vorher | Größter Lerneffekt-Hebel laut LERN | L | **P2, nach dem Pilot** (Diskussion 4.7; LERN-02: P0, LERN-03: P1, Dissens) | `lib/uebungen.ts`, `lib/zeit-plan.ts`, `lib/dranbleiben-heute.ts`, `lib/fehler-training.ts`, `lib/sprachen.ts` | LERN-02, LERN-03 |
| PA-047 | Feedback-Reihenfolge in Übungen | Die Lösung ist sofort sichtbar, „Warum falsch?“ danach nutzlos. | `s6-09-uebungsset-beantwortet.png` | Verschenkter zweiter Abrufversuch | Erst Hinweis + „Nochmal probieren“, Lösung nach dem 2. Fehler oder auf Wunsch | Mehr Lernen je Aufgabe | S | **P2** (Diskussion Dissens 13: LERN „wichtig“) | `components/bloecke/Uebungen.tsx` | LERN-11 |
| PA-048 | Aufgaben-Prompts | Keine Anforderungsbereiche (Wiedergabe, Anwendung, Transfer). | `lib/ki-bau.ts:124`; `lib/uebungen.ts:109–125` | Vermutlich wiedergabelastig [Annahme] | Verteilung I/II/III, Feld `bereich`, Auswertung je Bereich | „Schularbeitsniveau“ | S | **P2** | `lib/ki-bau.ts`, `lib/uebungen.ts`, `lib/bloecke.ts` | LERN-12 |
| PA-049 | SRDP-Formate | „2 aus 5“ und Lückentext werden einzeln gewertet. | `lib/matura.ts:104`; `lib/probeschularbeit.ts:53` | Punkte und Note zu hoch | Eigene Bausteine mit Alles-oder-nichts-Wertung | Glaubwürdigkeit Matura-Teil | M | **P2** | `lib/bloecke.ts`, `lib/matura.ts`, `components/bloecke` | LERN-15 |
| PA-050 | Unleserliches Foto | Kein „Foto nochmal machen“, Hinweis nur in der Bau-Übersicht. | `lib/stoff-bau.ts:304`; rundgang §8.1 | Lücken im Stoff bleiben unbemerkt | Bau anhalten mit Karte „Foto 2 neu aufnehmen“, Hinweis dauerhaft auf der Seite | Weniger stille Fehler | M | **P2** | `lib/stoff-bau.ts`, `components/StoffBauKarten.tsx` | LERN-16 |
| PA-051 | Fertig-Benachrichtigung | Kein Signal außerhalb von Heute, wenn die Seite fertig ist. | `app/erste-seite/texte.ts` (`bau.weg`) | Nutzer kommt nicht zurück [Annahme] | Mail (später Push) „Deine Seite ist fertig“ | Wiederkehr | S–M | **P2** | `lib/stoff-bau.ts`, Mail-Vorlagen | ONB-21 |
| PA-052 | Teilen nach dem ersten Bau | Kein Teilen und keine Gruppe nach dem ersten Bau. | `s1-20-erste-seite-fertig.png` | Verpasster Teilen-Moment [Annahme] | „Schreibt ihr den Test zusammen? Gruppe gründen“ mit Link | Viralität | M | **P2** | `app/erste-seite/Assistent.tsx` | GRW-13 |
| PA-053 | Freunde-Programm | Die Belohnung in Plus-Tagen ist bis zum Ende von Gründer-Plus wertlos. | `lib/einladen-programm.ts:19–21` | Programm wirkungslos | Nur reparieren: Belohnung bis Mai anders kommunizieren. Kein Ausbau (Diskussion 4.7). | Viralität | S | **P2** | `app/freunde` | GRW-14 |
| PA-054 | Neue ohne Unterlagen | Kein Beispielthema, kein „Thema eintippen“ im Willkommensfenster. | `s1-09-erste-seite-nach-registrierung.png`; rundgang §9 | Neugierige ohne Heft gehen [Annahme] | Vorgebautes, löschbares Beispiel im Konto oder Knopf „Kein Heft dabei? Thema eintippen“ | Aktivierung unterwegs | S–M | **P2** | `lib/beispielkurs.ts`, `app/erste-seite` | CPO-15, SCH-16 |
| PA-055 | Upload-Formate | GoodNotes-Handschrift unlesbar, PowerPoint nur Text, beworben als gleichwertig. | `lib/material.ts:459–490`; `app/landing-texte.ts` (`hochladenTags`) | Enttäuschung bei typischen Dateien | Beim Upload ehrlich melden („exportier die Seiten als PDF“); pptx-Bilder an das Vision-Modell | Vertrauen | S | **P2** | `lib/material.ts`, `app/hochladen/texte.ts`, `app/landing-texte.ts` | CPO-13 |
| PA-056 | Zielgruppen-Seiten | 5 Zielgruppen inkl. Firmen und Träger. | `texte-web/fuer-firmen.txt`; `texte-web/fuer-schulen.txt` | Verwässerung | `/fuer-firmen` und Träger-Block entfernen (Diskussion 4.3 „sofort löschen“) | Glaubwürdigkeit | XS | **P2** (Umsetzung sofort, weil XS) | `app/fuer-firmen`, `app/fuer-schulen` | CPO-16 |
| PA-057 | Lernseiten-Ende | Keine nächste Aktion am Ende der Lernseite. | `s1-21-lernseite-aus-heft-full.png` | Lernpfad bricht ab | Abschlusskasten „Weiter: Übungen / Karten / Checkliste“ | Lernerfolg | S | **P2** | `components/lernseite/*` | UX-27 |
| PA-058 | Antwort-Feedback | Eine richtige Antwort zeigt nur einen blassgrünen Rahmen. | `s1-23-kurz-check-ausgewertet.png`; `s1-24-uebung-loesung.png` | Kein Belohnungsgefühl im Kernloop [Annahme] | Haken-Animation am Item, Zähler, `wow/haken.css` wiederverwenden | Motivation | S | **P2** | `components/wow/haken.css`, `components/bloecke/*` | DES-12 |
| PA-059 | Buttons | 7 Kombinationen plus 43 Sonderklassen, zwei Primärfarben, deaktiviert mit Schatten. | Zählung grep (DES 2.2); `s1-20-erste-seite-fertig.png`; `s2-02-hochladen-formular.png` | Hierarchie unklar, Disabled wirkt kaputt | 4 Varianten × 2 Größen, Disabled ohne Schatten mit Hinweis | Klarheit | M | **P2** | `app/globals.css` (`.knopf*`) | DES-08 |
| PA-060 | Hero-Formel Unterseiten | 16 von 21 Seiten haben dieselbe Hero-Komposition. | alle `*-desk-fold.png` | Abnutzung der Signatur | Haken-Headline nur auf Start, Preise, Erfolgs-Screens | Markenwert | S | **P2** | `components/oeffentlich/css/basis.css` | DES-14 |
| PA-061 | Bento, Pastellfarben | Pastellfarben ohne Bedeutung, wechselnde Zuordnung. | `funktionen-desk-fold.png`; Crops `start-desk-full` | Generischer Look | Sky/Peach/Lila streichen, Funktionen als 3 Szenen | Eigenständigkeit | M | **P2** | `components/oeffentlich/css/seiten.css`, `wow-start.css` | DES-15 |
| PA-062 | Video-Platzhalter | Play-Knopf ohne Video, „Video kommt bald“. | `so-funktionierts-desk-fold.png` | Enttäuschtes Versprechen | Entfernen (Diskussion 4.3) oder echten Loop zeigen | Vertrauen | S | **P2** (Entfernen sofort) | So-funktioniert's-Seite | DES-16 |
| PA-063 | Abzeichen, BETA | 46 Badge-Klassen, Rot für eine neutrale Kategorie. „BETA – Du bist Tester“ achtfach. | `s2-13-pruefung-detail.png`; `components/BetaAbzeichen.tsx:9` | Rauschen, wirkt unfertig | 3 Badge-Typen, Rot nur für Fehler; BETA-Text sofort durch „Neu“ ersetzen (Diskussion 4.3) | Wahrgenommene Qualität | S | **P2** (BETA-Text sofort) | `components/BetaAbzeichen.tsx`, `components/PlusAbzeichen.tsx`, `components/kleine-texte.ts` | DES-17, UXW-13 |
| PA-064 | Tokens und Skalen | 45 Schriftgrößen, 29 Radien, 33 gap-Werte, 155 Schatten, 140 Hex-Werte. | grep-Zählung (DES 2.2–2.4) | Inkonsistenz, Drift | Skalen + Stylelint-Regel „nur Tokens“ | Wartbarkeit | L | **P2** | alle CSS-Dateien | DES-19 |
| PA-065 | Wissenslandkarte | Versprochen „Themen als Netz“, gezeigt werden 3 Karten ohne Aktion. | `s5-01` vs. `s8-01` (laut DES/UX) | Enttäuschung | Schalter aus, Fortschritt in Fach-Karten | Glaubwürdigkeit | S | **P2** (DES-22: P3) | `lib/schalter.ts`, Wissenslandkarte-Route | DES-22, UX-17 |
| PA-066 | Datumseingabe | `mm/dd/yyyy` in deutscher Oberfläche. | `s2-11-pruefung-eintragen.png` | Verwirrung | Datumswähler TT.MM.JJJJ mit Schnellwahl | UX-Qualität | S | **P2** | Prüfung-Eintragen-Formular | DES-25 |
| PA-067 | „Admin“ als Ansprechpartner | Schüler:innen ohne Schule lesen „Admin“. | TXT-036, 061, 083, 084 | Unklar, wer Daten sieht | „das Prepped-Team“, Sichtbarkeit klar benennen | Vertrauen | S | **P2** | `app/heute-texte.ts`, `app/hochladen/texte.ts`, `app/registrieren/texte.ts` | UXW-14 |
| PA-068 | Für Schulen | Lehrkräfte geduzt (Website) vs. gesiezt (App), Wörter wie „Instanz“, „Schalter“. | TXT-020, 171–175 | Wirkt unprofessionell [Annahme] | Sie-Form, interne Wörter raus | B2B-Conversion | S | **P2** | `app/fuer-schulen/texte.ts`, `app/landing-texte.ts` | UXW-15 |
| PA-069 | Suchtitel Startseite | „Lernplattform für Schulen in Österreich“ als Meta-Titel. | `app/landing-texte.ts:9` | Falsche Zielgruppe in Suchtreffern [Annahme] | Titel nach TXT-026 | Akquise | S | **P2** | `app/landing-texte.ts` | UXW-21 |
| PA-070 | Login | „Sacré Coeur? Hier anmelden“ auf der allgemeinen Anmeldeseite. | `app/login/texte.ts:73`; `login-handy-full.png` | Wirkt wie Schulprojekt | Sofort entfernen (Diskussion 4.3), „Mit Schul-Konto anmelden“ | Wahrgenommene Reife | S | **P2** (Entfernen sofort; UX-28: P3) | `app/login/texte.ts` | UXW-22, UX-28 |
| PA-071 | Ratgeber, SEO | Lokale Suchanfragen sind der einzige Gratis-Kanal. | `texte-web/ratgeber_*.txt`; `lib/ratgeber/artikel/*` | Ohne Reichweite kein Zulauf | 10 Artikel auf AT-Suchbegriffe mit Saisonplan, jeweils mit Werkzeug | Organischer Zulauf | M | **P2** | `lib/ratgeber/*` | CEO-14 |
| PA-072 | Tutor | Die Tour überdeckt die Einwilligung. „Stoff deiner Kurse“. Eine fehlgeschlagene Frage zählt als verbraucht, „Hilfreich?“ unter der Fehlermeldung. | `s7-06-tutor-ki-aus.png`; `leer-tutor` (laut UX) | Gefühl von Unfairness | Tour nach der Zustimmung; „deinen Stoff“; Fehler nicht zählen; Daumen bei Fehlern ausblenden | Vertrauen | S | **P2** (GRW-19, SCH-18: P3) | `app/tutor/*`, `lib/tutor.ts`, `app/api/tutor/route.ts` | UX-22, GRW-19, SCH-18 |

### P3 – Feinschliff oder bewusst zurückgestellt

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien | Quell-IDs |
|---|---|---|---|---|---|---|---|---|---|---|
| PA-073 | Konto-Check | Passkey und 2FA erscheinen als „fehlende Schritte“ mit roten Punkten. | `leer-konto` (laut UX) | Fehlanreiz | Nur E-Mail und Schule; Sicherheit als Tipp (Diskussion 4.4) | gering | S | **P3** | `app/konto/*` | UX-23 |
| PA-074 | Formular-Meldungen | Bitte-Infinitiv und Imperativ gemischt, Feld nicht genannt. | grep: 12 × „Bitte ein Fach wählen.“, 5 × „Bitte prüfe deine Eingaben.“ | Amtston | Leitfaden §6 aus [06](anhang/06-ux-writing.md) | Qualität | M | **P3** | `lib/texte/meldungen/*` | UXW-18 |
| PA-075 | Website-Text | „ehrlich“ 4 × als Selbstlob, Slogan „rein/raus“ 5 ×, Schrittzahl 3/4/5/8. | TXT-005, 010, 137, 180 | Beliebigkeit | Je Seite ein Slogan, eine Schrittzahl | Markenwirkung | S | **P3** | `app/landing-texte.ts`, `app/preise/texte.tsx`, `app/funktionen/texte.tsx` | UXW-19 |
| PA-076 | Icons | 542 Emoji neben einem eigenen Icon-Set. | `s4-suche-strg-k.png`; `s6-08`, `s6-09-uebungsset-beantwortet.png` | Uneinheitlich, geräteabhängig | Emoji in der UI durch `Ikon` ersetzen | Qualitätseindruck | M | **P3** | `components/Ikon.tsx`, Suche, Übungs-Komponenten | DES-18 |
| PA-077 | Container-Breiten | App-Seiten 790–1240 px, linke Kante springt. | `leer-heute-full.png`; `s2-02-hochladen-formular-full.png`; `s2-24-probeschularbeit-laeuft-full.png` | Unruhe | 1040-px-Raster, Lesespalte 680 px | Ruhe | S | **P3** | `app/globals.css` (`.seite`) | DES-24 |
| PA-078 | Schriften | 5 Familien inkl. Literata und Caveat. | `app/layout.tsx:7`; `basis.css` (`--serif`) | Ladezeit, Stilmix | Literata entfernen, Caveat erst mit Füllerblau (später) | Performance | S | **P3** | `app/layout.tsx`, CSS | DES-26 |
| PA-079 | Lösungsbeispiele | Kein schrittweises Ausblenden für Fortgeschrittene. | `lib/ki-bau.ts:517` | Expertise-Umkehr-Effekt | `rechenweg` mit schrittweisem Ausblenden | Besseres Üben in Mathe | M | **P3** | `lib/ki-bau.ts`, `components/bloecke/Mathe.tsx` | LERN-18 |
| PA-080 | Sicherheitsurteil | Kein „Sicher?“ je Aufgabe. | `lib/schalter.ts:413–416` | Verschenktes Lernpotenzial | Optional je Aufgabe, sichere Fehler zuerst | – | S | **P3** | `components/bloecke/Uebungen.tsx`, `lib/uebungen.ts` | LERN-19 |
| PA-081 | E-Mail bestätigen (Handy) | Zwei Kopfzeilen übereinander. | `s1-07-email-bestaetigen-handy.png` | Wirkt kaputt | Eine Kopfzeile in der Registrierung | Feinschliff | S | **P3** | `app/registrieren/*` | SCH-19 |
| PA-082 | Startseite, Tutor-Block | „Kein Schummeln. Nur Kapieren.“ spricht Eltern an [Simulation]. | `start-handy-full.png` | „Dann nehm ich ChatGPT“ (Simulation) | Text nur ändern, wenn die App „erst Tipp, dann ganzer Lösungsweg“ wirklich kann; Dissens offen | Abwanderung [Annahme] | S | **P3** (Diskussion Dissens 11) | `app/landing-texte.ts` | SCH-20 |
| PA-083 | Marke „Prepped“ | Englischer Name für eine österreichische Positionierung. | `texte-web/start.txt` | Gering [Annahme] | **Behalten.** Lokalität über Inhalte zeigen. Keine Arbeit. | – | – | **P3, KEEP** | – | CEO-17 |
| PA-084 | Eigenes Foto ohne Konto (Variante B) | Kein Weg, das eigene Foto ohne Konto zu testen. | `start-handy-full.png`; rundgang §4 | Registrierung vor dem Wert | **Vorerst nicht.** Annäherung über PA-033 (Demo) und PA-013 (kurze Registrierung). Wieder prüfen, wenn PA-018 Zahlen liefert. | Aktivierung [Annahme] | L | **zurückgestellt** (SCH: P1, Dissens) | – | SCH-05 |

---

## 15.3 Roadmap in Phasen

**Rahmen.** Heute ist der 16.12.2026. Weihnachtsferien sind vom 24.12. bis 6.1. In dieser Zeit gehen keine Mitteilungen an Nutzer:innen hinaus. Der Gründer ist Schüler. Release-Stopps gehören in seine eigenen Prüfungswochen, und der Betrieb muss ohne Eingriff laufen (Diskussion 7.2). Die Phasen sind eine Reihenfolge, kein Versprechen. Aufwände sind Schätzungen der Quellen.

### Phase 1 – Woche 1 (16.–22.12.2026): Hauptweg reparieren, Falsches entfernen

| Was | PA | Warum jetzt |
|---|---|---|
| KI-Einwilligung vor dem Upload, Links an allen Sperren | PA-001 | Größter Einzelhebel, S–M |
| Assistent merkt sich den Stand | PA-002 | Folge von PA-001 |
| Falsche Versprechen aus allen Texten | PA-003 | Reine Textarbeit |
| Heute für Neue: eine Aufgabe, richtiger Link | PA-005 | S |
| Statistik-Haken | PA-006 | S |
| Demo-404 abfangen | PA-007 | S, Sofortlösung |
| Erinnerungen für eigene Prüfungen | PA-008 | S, wirkt ab der ersten Schulwoche im Jänner |
| Cookie-Leiste | PA-014 | S, Voraussetzung für jeden Hero-Test |
| Liste „Sofort löschen“ (15.4) | PA-056, PA-062, PA-063 (Text), PA-070, Teile von PA-003 und PA-019 | Kleine Eingriffe ohne Risiko |
| Freeze-Regel festhalten | PA-037 | XS, schützt die folgenden Wochen |

### Phase 2 – Woche 2 bis 4 (23.12.2026–13.1.2027): Messen, erstes Ergebnis, Registrierung

| Was | PA | Abhängigkeit |
|---|---|---|
| Funnel-Ereignisse, neuer Trichter, Schulbezug beendet die Messung nicht mehr | PA-010 | Rechtsprüfung für den Schulbezug; muss vor Schulbeginn am 7.1. live sein, damit die ersten Schulwochen gemessen werden |
| Heute nach dem ersten Bau + Ergebnis-Screen | PA-004 | nach PA-001 |
| KI-Fehler nach 90 s, klare Texte | PA-015 | – |
| Fächerliste | PA-011 | – |
| Erstbau-Warteschlange, Kosten je Stapel messen | PA-016 | Kostendaten fließen in PA-009 |
| Erste Seite mit garantierten Übungen | PA-017 | – |
| Registrierung kurz, Google oben | PA-013 | Google-Anbieter konfigurieren |
| Fokusring (S-Teil von PA-036) | PA-036 | DES: „in einer Stunde behoben“ |
| Startphase-Entscheidung vorbereiten | PA-009 | Kostendaten aus PA-016; Mitteilung erst nach den Ferien |

### Phase 3 – bis Ende Startphase (14.–30.1.2027): Entscheidung und Aufräumen

| Was | PA | Abhängigkeit |
|---|---|---|
| **Startphase-Entscheidung bis 15.1.**, Mitteilung 12.–14.1., kleiner Bezahltest mit Pässen | PA-009 | Bezahlen-Schalter für eine Gruppe; Preise sind Hypothesen (3,99 € / 29 €, CEO-07) |
| Ein Onboarding, Tour mit 4 Schritten | PA-030 | nach PA-005 |
| Hochladen-Formular | PA-029 | – |
| Mitschrift zusammenführen | PA-028 | – |
| Hero mit einem Weg, Unterzeile mit Termin | PA-031 | nach PA-014 (Banner), sonst ist ein Vergleich verfälscht |
| Checkliste und Merkzettel am Server | PA-012 | – |
| Unter 14 ohne 404 | PA-035 | Rechtsfrage offen, siehe Kapitel 16 |
| Eval-Set aufbauen (20 echte Uploads) | PA-023 | echte Heftfotos mit Erlaubnis |
| Eltern-Texte | PA-042 | – |

### Phase 4 – Februar bis April 2027: Lernkern, Prüfung im Zentrum, Pilot

Reihenfolge laut Diskussion: zuerst Lernkern (PA-018, PA-019, PA-023), dann der Rest.

| Was | PA | Abhängigkeit |
|---|---|---|
| Blitz-Check als Experiment | PA-018 | **PA-023** (Eval-Stichprobe), **PA-001**, **PA-010**; Wörtlich-Regel und Melden-Knopf; „Probier's gleich“ fällt weg |
| Lernkarten „Nochmal / Kann ich“, Tagesziel/Serie weg | PA-019 | – |
| Fehlerheft, Bereit-Wert | PA-020, PA-021 | Aussagen wie „62 % bereit“ erst nach PA-021 |
| Bau-Prompt, Probeschularbeit mit offenen Aufgaben | PA-022, PA-024 | PA-023 als Messlatte |
| Prüfungsseite als Zentrale, Heute für Erfahrene | PA-025, PA-026 | PA-012 |
| Navigation, Glossar | PA-027, PA-032 | – |
| Demo mit Beispielblatt, echtes Beispiel auf der Startseite | PA-033, PA-041 | PA-041 erst nach Qualitätsprüfung der gezeigten Ergebnisse (PA-023) |
| Rückblick nach der Prüfung | PA-034 | – |
| Klassenpilot bis **Ende April** | PA-039 | **PA-010** muss Klassen erfassen (GRW-Bedingung); Schwellen vorher festlegen |
| Marktplatz-Papierarbeit bis März | PA-038 | rechtliche Beratung |
| Bezahlen live vor Ende Gründer-Plus (~30.4.2027) | PA-009 (Fortsetzung) | A/B-Test A5 frühestens ab Mai |
| Token-Set, schwebende Elemente | PA-036, PA-040 | – |
| A/B-Tests A1–A4 | Kapitel 17 | **PA-010** und mindestens 4 Wochen Basisdaten |

### Phase 5 – später (ab Mai 2027)

- Karteikasten für alle Items und prüfungsgebundene Intervalle (PA-046), erst nach dem Pilot.
- Neue Markenlinie und Füllerblau, Variante B ohne Konto (PA-084), Apple-Login: erst, wenn Daten es rechtfertigen.
- Übrige P2 und P3 (PA-043 bis PA-082), nach Messung gewichtet.

### Wichtigste Abhängigkeiten auf einen Blick

| Maßnahme | braucht vorher | Grund |
|---|---|---|
| PA-018 Blitz-Check | PA-023, PA-001, PA-010 | LERN-Bedingung; ohne Messung kein Experiment |
| PA-039 Klassenpilot | PA-010 | Sonst fallen Klassen aus der Messung (GRW-10) |
| Alle A/B-Tests | PA-010, PA-014 | Keine Tests vor der Messung (Diskussion 4.7); Banner verfälscht Hero-Tests |
| Satz „Bis zur Schularbeit sitzt's“, Bereit-Prozent | PA-019, PA-021 | LERN-Bedingung (Diskussion 7.2) |
| PA-041 echtes Beispiel | PA-023 | Gezeigte Ergebnisse müssen stimmen |
| PA-009 Entscheidung | PA-016 | Kosten je Stapel fehlen |
| Test A5 Pass vs. Abo | Bezahlen live | frühestens Mai 2027 |
| PA-030 Tour | PA-005 | Tour endet auf dem neuen Einstieg |

---

## 15.4 Listen

### Sofort löschen

Aus Diskussion 4.3. Code bleibt erhalten, wo nur versteckt wird.

| Was | PA | Quelle |
|---|---|---|
| `/fuer-firmen` | PA-056 | CPO-16 |
| Tagesziel, Serie, „In Folge“ | PA-019 | CPO (REMOVE), LERN-14 |
| Merkzettel-Dublette im Menü | PA-027 | CEO Abschnitt 17, UX-06 |
| „Sacré Coeur? Hier anmelden“ auf der allgemeinen Anmeldeseite | PA-070 | UX-28, UXW-22 |
| Video-Platzhalter „Video kommt bald“ | PA-062 | DES-16 |
| „BETA – Du bist Tester“ (8 ×), stattdessen „Neu“ | PA-063 | UXW-13 |
| Werbetext „Was du nicht kannst, kommt öfter“ | PA-003 | CEO-01 |
| „ca. 3 Minuten“, solange der Blitz-Check nicht steht | PA-003 | ONB-04 |
| Mini-Quiz „Probier's gleich“ mit fremdem Mathe-Stoff, sobald D läuft | PA-018 | ONB-15 |

### Sofort vereinfachen

Aus Diskussion 4.4.

| Was | PA |
|---|---|
| Registrierung | PA-006, PA-013 |
| Heute für Neue | PA-005 |
| Tour | PA-030 |
| „Lernen“-Menü | PA-027 |
| Übungen-Hub | PA-027 |
| Hero auf einen Weg | PA-031 |
| Registrier-CTAs der Startseite | PA-031, PA-010 (`cta_geklickt{ort}`) |
| Pläne und Produktnamen | PA-045 |
| Konto-Check ohne rote Punkte für Passkey/2FA | PA-073 |
| Erfolgsseite mit nur „Lernseite öffnen“ | PA-004 |

### Unbedingt beibehalten

Aus Diskussion 4.5.

| Was | Wer dafür ist |
|---|---|
| Hero-Frage „Schularbeit am Freitag? Passt.“ | CPO, CEO, TXT, SCH |
| Fehlerheft mit Leitner-Stufen und Kurz-Revanche | LERN, CEO, GRW |
| Prüfung als Objekt mit Notenschlüssel, Checkliste, Erinnerungen 7/3/1 | CEO, CPO |
| Probeschularbeit und Probe-Matura im österreichischen Format (mit PA-024 verbessern) | CEO |
| Gruppen-Pass und Klassen-Puls | GRW, CEO |
| Elternzustimmung unter 14 für alle | CEO |
| Assistent-Schritt „Lernst du für etwas Bestimmtes?“ mit Datum | UX („vorbildlich“) |
| Notenrechner als SEO-Einstieg | CEO |
| Website-Ton | TXT |
| PostHog-EU-Basis | GRW |
| Name „Prepped“ (PA-083) | CEO |

### Neu entwickeln (nur diese)

Aus Diskussion 4.6.

| # | Was | PA |
|---|---|---|
| 1 | Blitz-Check, mit den Bedingungen von LERN | PA-018 |
| 2 | Lernkarten-Wiederholung | PA-019 |
| 3 | Evals | PA-023 |
| 4 | Rückblick nach der Prüfung | PA-034 |
| 5 | Funnel-Ereignisse | PA-010 |
| 6 | Demo mit Beispielblatt | PA-033 |
| 7 | Ergebnis-Screen nach dem Bau | PA-004 |
| 8 | Bedingt: Klasse ohne Lehrkraft | PA-039 |

Für jede neue Funktion gilt „1 neu = 1 raus“ (PA-037). Für den Blitz-Check fällt „Probier's gleich“ weg.

### Vorerst NICHT entwickeln

Aus Diskussion 4.7.

| Was | Grund | Wieder prüfen, wenn |
|---|---|---|
| Variante B ohne Konto (PA-084) | Recht (anonyme Uploads Minderjähriger an US-Anbieter), Kosten, Aufwand L | PA-018 Zahlen liefert |
| Native Apps, LMS-Integrationen, Deutschland, menschlicher Tutor-Chat | Fokus | nach dem Pilot |
| Neue Simulationen, Challenges, Avatar, Podcast-Varianten | Freeze | – |
| Ausbau Freunde-Programm (nur Reparatur PA-053) | wirkungslos bis Mai | Bezahlen live |
| Karteikasten für alle Items, prüfungsgebundene Intervalle (PA-046) | Eingriffstiefe | nach dem Pilot |
| Neue Markenlinie, Füllerblau | Moderator: nach dem Pilot; CEO: kein Rebrand | nach dem Pilot |
| Apple-Login | Nutzen nicht belegt | iOS-Anteil bekannt |
| B2C-Ausbau unter 14 | Recht, Messung nicht möglich | – |
| A/B-Tests vor der Messung | Ergebnis wäre wertlos | PA-010 live, 4 Wochen Daten |
