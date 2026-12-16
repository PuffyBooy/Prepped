# 17 · KPIs, Tracking und A/B-Tests

Teil des Product Audits Prepped, Stand 16.12.2026
Zurück zur [Übersicht](README.md)

## Kurzfassung

- Heute misst Prepped den wichtigsten Weg nicht: Im Assistenten `/erste-seite` gibt es kein einziges Ereignis, Bau-Ergebnisse werden nie gemeldet, und wer eine Schule wählt, fällt aus der Messung ([GRW-04, GRW-10](anhang/05-growth.md)). Deshalb ist die Messung **P0** (PA-010).
- **Aktivierung = „Woche-1-Lerner“**: eigene Seite gebaut und an mindestens zwei Tagen in den ersten sieben Tagen gelernt. Frühindikator ist der **erste Abrufversuch aus eigenem Stoff** (nicht „korrekt“). Tempomaß ist die **Zeit bis zur ersten Frage** (Entscheidung der Diskussion, Runde 2b).
- **Keine Zielwerte.** Es gibt keine Basisdaten. Zielwerte erst nach 4 Wochen Messung.
- Für die KPIs fehlen vor allem Ereignisse im Assistenten, beim Bau und bei der ersten Frage. Die meisten Ereignisse in 17.4 sind neu, einige existieren schon und werden nur erweitert.
- **5 A/B-Tests** sind priorisiert. Alle brauchen zuerst PA-010. Bei kleinem Traffic sind nur große Effekte nachweisbar. Fehler werden behoben, nicht getestet.
- **Unter 14 wird nichts gemessen.** Das gilt auch für jedes neue Ereignis.

---

## 17.1 Was heute gemessen wird

[Beobachtung, Code] aus [05-growth.md](anhang/05-growth.md) §10.1.

| Ereignis | Auslöser | Datei |
|---|---|---|
| `$pageview`, Autocapture, Replays (maskiert) | jede Seite | `components/NutzungMessen.tsx:106–124` |
| `registrierung_schritt_2` | „Weiter“ in Schritt 1 | `app/registrieren/RegistrierenFormular.tsx:124` |
| `registrierung_abgeschickt` | Absenden (nur ≥ 14) | `RegistrierenFormular.tsx:58` |
| `registrierung_fertig` | Konto angelegt (**nicht** bestätigt) | `BestaetigenFormular.tsx:34`, `app/fast-fertig/FastFertig.tsx:38` |
| `funktion_genutzt` {funktion} | Tutor, Hochladen (nur `/hochladen`), Übung, Karten u. a. | diverse |
| `lern_erfolg` {art, fach} | Lernseite abgehakt, Set fertig, Lernkarten-Runde | `SeitenKopf.tsx:147`, `SetAnsicht.tsx:109`, `BloeckeAnzeige.tsx:300`, `ThemenRahmen.tsx:52` |
| `uebung_abgebrochen`, `tutor_abgebrochen`, `suche_ohne_treffer` | Abbruch / 0 Treffer | `SetAnsicht.tsx:143`, `components/Tutor.tsx:365`, `lib/browser/nutzung.ts` |
| `einladung_geteilt` {weg, ort} | Teilen | `app/konto/Kopieren.tsx:19`, `app/gruppen/Teile.tsx:178` u. a. |
| `ki_kosten` {art, dollar} | KI-Aufrufe in Anfragen, **nicht** im Worker | `lib/nutzung-server.ts:96` |
| eigene DB | `besuch`, `seitenaufruf`, `uebungs_versuch`, `umfrage_antwort`, `einladung_wertung` | `lib/db/schema.ts:278, 1447, 2204` |

**Lücken:** nichts im Assistenten; kein `email_bestaetigt`; keine Upload-Fehler; kein `bau_fertig`/`bau_fehler` (Worker senden nie, `docs/posthog.md`); keine Einzelfrage; kein Merkmal „eigenes Material“; kein CTA-Ort; kein Plus-Kontakt.

---

## 17.2 Datenschutzregeln für jede Messung

| Regel | Umsetzung | Beleg |
|---|---|---|
| **Unter 14: keine Messung.** | Jedes Ereignis über `nutzungEreignis()` (Browser) bzw. `serverEreignis()` (Server) senden, nie direkt an PostHog. Die Prüfung `nutzungErlaubt` greift dann automatisch. | `lib/nutzung.ts:110–120` |
| Nur mit Statistik-Einwilligung | wie heute über das Cookie-/Statistik-Setting | `components/NutzungMessen.tsx` |
| Keine Inhalte | Nur feste Wörter, Wahrheitswerte, kleine Zahlen in Stufen, Fach-Slugs. Nie Dateinamen, Titel, Eingaben, Freitext. | [05](anhang/05-growth.md) §11.2 |
| Schulkonten | Heute beendet `hatSchulbezug` die Messung (`lib/nutzung.ts:95–106`). PA-010 hebt das für ≥ 14 auf, **nur nach Rechtsprüfung**. Bis dahin steht in jeder Auswertung: „Stichprobe ohne Schulkonten“. | GRW-10 |
| Aggregierte DB-Tabelle | [Empfehlung GRW, Rechtsprüfung nötig] Tageszählwerte ohne Person und Kennung, nur aus Konten mit `mind14 = true`. Unter-14-Konten höchstens als Gesamtzahl „Registrierungen“ und „Eltern-OK“, nur wenn als Betriebsstatistik freigegeben. | [05](anhang/05-growth.md) §10.3 |
| Käufe | Über den Stripe-Webhook in die eigene DB, nicht in PostHog (Webhook hat keinen Consent-Kontext). | [05](anhang/05-growth.md) §11.1 |
| Demo | Demo-Konten werden nicht gemessen. | [05](anhang/05-growth.md) §11.2 |

**Folge für alle Zahlen:** Sie beschreiben nur die messbare Gruppe (≥ 14, Statistik erlaubt, bis zur Rechtsklärung ohne Schulbezug). Das ist eine Verzerrung und muss bei jeder Zahl stehen.

---

## 17.3 KPIs

Alle ohne Zielwert. Quelle: [05-growth.md](anhang/05-growth.md) §11.1, ergänzt um die Entscheidungen der Diskussion.

| KPI | Definition | Ebene | Quelle |
|---|---|---|---|
| Landing-Conversion (CTR) | Sitzungen mit `cta_geklickt{ziel=registrieren}` / Sitzungen mit Pageview `/` | Akquise | PostHog |
| Registrier-Start | Pageview `/registrieren` / Pageview `/` | Akquise | PostHog |
| Formular-Abschluss | `registrierung_abgeschickt` / Pageview `/registrieren` | Registrierung | PostHog |
| Registrierungsabschluss | `registrierung_fertig` (angelegt) und `email_bestaetigt` innerhalb 24 h / `registrierung_fertig` | Registrierung | PostHog + DB (`user.emailVerified`) |
| Onboarding-Abbruch | Anteil Konten, deren höchster `erste_seite_schritt` = n ist, ohne `bau_gestartet`; je Schritt | Onboarding | PostHog |
| Erster Upload | erfolgreiches `stoff_hochgeladen` innerhalb 24 h nach Konto | Onboarding | PostHog |
| Upload-Fehlerquote | `upload_fehler` / Upload-Versuche, nach `grund` | Qualität | PostHog |
| Erste erfolgreiche Generierung | `bau_fertig` innerhalb 24 h | Onboarding | PostHog / DB (Stapel-Status) |
| Bau-Fehlerquote, Bau-Dauer | `bau_fehler` / `bau_gestartet`; Median `bau_fertig{sekunden}` | Qualität | PostHog |
| **Erster Abrufversuch (Frühindikator)** | erstes `frage_beantwortet{eigenes_material=true}` **oder** erste bewertete Lernkarte aus eigenem Stoff, innerhalb 24 h | Aktivierung (früh) | PostHog |
| Erste abgeschlossene Lerneinheit | `lern_erfolg{eigenes_material=true}` | Aktivierung | PostHog |
| **TTFV / Zeit bis zur ersten Frage (Tempo)** | Median Zeit `registrierung_fertig` → erstes `frage_beantwortet{eigenes_material=true}`; zusätzlich → `bau_fertig` | Tempo | PostHog (gleiche Kennung nach `identify`) |
| **Woche-1-Lerner (Hauptkennzahl Aktivierung)** | eigene Seite gebaut **und** Lerntage an ≥ 2 verschiedenen Tagen in den ersten 7 Tagen | Aktivierung | DB-Kohorte + PostHog |
| D1 / D7 Wiederkehr | Anteil Konten mit Lerntag (Seitenaufruf oder Übung) an Tag 1 bzw. Tag 7 (± 1) | Retention | DB (`lib/profil.ts:47ff.`) + PostHog |
| Prüfung eingetragen | Anteil aktivierter Konten mit `pruefung_eingetragen` | Kernobjekt | PostHog |
| Rückkehr per Erinnerung | Sitzungen mit `utm_medium=erinnerung` / versendete Erinnerungen | Retention | PostHog + `erinnerung_versand` |
| Plus-Wertwahrnehmung | Anteil aktiver Konten mit ≥ 1 `plus_genutzt` | Monetarisierung | PostHog |
| Plus-Conversion | Käufe (selbst + Eltern) / Konten mit `plus_grenze_erreicht`; zusätzlich / Gründer-Konten bei Ablauf | Monetarisierung | DB (Stripe-Webhook) |
| Kosten pro aktivierter Person | Σ `ki_kosten` + Worker-Kosten / Woche-1-Lerner | Wirtschaftlichkeit | DB, Admin → Nutzung |
| K-Faktor (grob) | Registrierungen mit `einladung = true` / aktive Konten | Wachstum | PostHog + DB |
| Prüfungen mit Prepped vorbereitet (wöchentlich) | Prüfungen, vor denen an ≥ 1 Tag gelernt wurde [Definition offen, CEO-04] | Nordstern-Vorschlag CEO | DB |
| Klassen-Schwelle (nur Pilot) | Anteil einer Klasse mit ≥ 3 Lerntagen vor einer Schularbeit | Pilot-Erfolg, keine Aktivierungsmetrik | DB (erst nach PA-010 und F8) |

---

## 17.4 Tracking-Events

Spezifikation aus [05-growth.md](anhang/05-growth.md) §11.2, ergänzt um Landing-Ereignisse aus [10-landingpage-konzepte.md](anhang/10-landingpage-konzepte.md) (LP-10) und Lernkarten aus PA-019. Alle typisiert in `NutzungEreignisse` (`lib/browser/nutzung.ts`).

### Landing und Registrierung

| Eventname | Auslöser | Eigenschaften | existiert? | Datei |
|---|---|---|---|---|
| `$pageview` | Seitenwechsel | Pfad, `utm_*` | ja | `components/NutzungMessen.tsx` |
| `cta_geklickt` | Klick auf einen Registrier-, Demo- oder Schul-CTA | `ort` (kopf/held/preise_gratis/preise_plus/schluss/startleiste/fuss), `ziel` (registrieren/demo/schule) | **neu** | `app/Landing.tsx`, `components/oeffentlich/StartLeiste.tsx` |
| `beispiel_heft_gewaehlt` | Tipp auf ein Beispielheft (Konzept B, PA-041) | `fach` | **neu** | neu `components/oeffentlich/BeispielHeft.tsx` |
| `beispiel_schritt` | Schritt im Beispiel weiter | `schritt` 1–4 | **neu** | ebenda |
| `beispiel_frage_beantwortet` | Antwort im Beispiel | `richtig` | **neu** | ebenda |
| `probier_beantwortet` | Antwort in „Probier's gleich“ (nur solange es existiert) | `aufgabe` 1–3, `richtig` | **neu** | `components/oeffentlich/ProbierGleich.tsx` |
| `video_gestartet` / `video_fertig` | Play / Ende | `sekunden` (Stufe) | **neu** | `components/oeffentlich/StartVideo.tsx` |
| `demo_gestartet` | Klick „Demo starten als …“ | `rolle` | **neu** | `app/demo/…` |
| `registrierung_schritt_2` | Weiter in Schritt 1 | `einladung` | ja | `RegistrierenFormular.tsx:124` |
| `registrierung_fehler` | Server- oder Feldfehler | `feld` (benutzername/email/passwort/bot/alter/hinweis) | **neu** | `RegistrierenFormular.tsx` |
| `registrierung_abgeschickt` | Absenden (≥ 14) | `einladung`, **neu:** `weg` (email/google) | ja (erweitern) | `RegistrierenFormular.tsx:58` |
| `registrierung_fertig` | Konto angelegt | `einladung`, `rolle`, `weg` | ja (= angelegt) | `BestaetigenFormular.tsx:34` |
| `email_bestaetigt` | Code korrekt | `minuten_bis` (<2/<10/<60/später), `spaeter_geklickt` | **neu** | `BestaetigenFormular.tsx` |

### Onboarding und erster Bau

| Eventname | Auslöser | Eigenschaften | existiert? | Datei |
|---|---|---|---|---|
| `willkommen_wahl` | Klick im Willkommensfenster | `wahl` (bauen/umschauen/spaeter) | **neu** | Willkommensfenster (Heute) |
| `erste_seite_schritt` | Schrittwechsel im Assistenten | `schritt`, `fach_gewaehlt`, `quelle` (foto/text) | **neu** | `app/erste-seite/Assistent.tsx` |
| `erste_seite_abbruch` | „Später“ oder Verlassen vor dem Bau | `schritt` | **neu** | `Assistent.tsx` |
| `ki_einwilligung_erteilt` | Einwilligung gespeichert | `ort` (tutor/erste_seite/hochladen/konto) | **neu** | `components/Tutor.tsx`, `app/erste-seite/aktionen.ts:60`, `components/StoffHochladen.tsx` |
| `upload_fehler` | Upload-Antwort nicht ok | `grund` (ki_einwilligung/format/groesse/limit/vorpruefung/netz), `ort` | **neu** | `Assistent.tsx:151`, `components/StoffHochladen.tsx` |
| `stoff_hochgeladen` | erfolgreicher Upload | `ort`, `art` (foto/pdf/office/text), `dateien` (1/2–5/6+) | teilweise (`funktion_genutzt: hochladen` nur auf `/hochladen`) | `Assistent.tsx`, `StoffHochladen.tsx:222` |
| `bau_gestartet` | „Jetzt bauen“ / „Lernseiten bauen“ | `ort`, `mit_pruefung`, `klaer_chat` | **neu** | `Assistent.tsx:158`, `StoffHochladen.tsx` |
| `bau_fertig` | Statusanzeige springt auf fertig (**im Browser**, weil der Worker nie sendet) | `ort`, `sekunden` (Stufe), `themen`, `seiten` | **neu** | Status-Komponente Assistent/Hochladen |
| `bau_fehler` | Status „Fehler“ | `ort`, `grund` (ki/kein_material/budget/abgelehnt/zeit) | **neu** | ebenda |
| `blitz_check_fertig` | Blitz-Check beendet (nur wenn PA-018 gebaut) | `fragen` (0–3), `gemeldet` | **neu** [Ergänzung zu PA-018] | neu `app/erste-seite/blitz.ts` |
| `tour_beendet` | Tour zu Ende oder übersprungen | `schritte`, `uebersprungen` | **neu** | `components/Tour.tsx` |

### Lernen und Rückkehr

| Eventname | Auslöser | Eigenschaften | existiert? | Datei |
|---|---|---|---|---|
| `lernseite_eigen_geoeffnet` | erste Ansicht einer selbst gebauten Seite | `quelle` (vorschau/fach/heute) | **neu** | `/hochladen/vorschau/[seite]`, `SeitenKopf.tsx` |
| `frage_beantwortet` | Auswerten einer Quiz- oder Übungsfrage (selbst beantwortet, nicht „Lösung anzeigen“) | `block` (quiz/rechnen/lueckentext/…), `richtig`, `eigenes_material`, `erste` | **neu** | `components/bloecke/BloeckeAnzeige.tsx`, `components/bloecke/Uebungen.tsx` |
| `karte_bewertet` | „Nochmal“ oder „Kann ich“ (nach PA-019) | `bewertung`, `eigenes_material`, `erste` | **neu** [Ergänzung, damit Lernkarten als Abruf zählen] | `components/bloecke/BloeckeAnzeige.tsx` |
| `lern_erfolg` | Einheit fertig | `art`, `fach`, **neu:** `eigenes_material` | ja (erweitern) | s. 17.1 |
| `pruefung_eingetragen` | Prüfung gespeichert | `quelle` (assistent/formular), `tage_bis` (Stufe) | teilweise (`funktion_genutzt: pruefungen`) | `app/pruefungen/EigenePruefung.tsx:32`, `lib/selbst-bauen.ts` |
| `rueckblick_beantwortet` | „Wie ist's gelaufen?“ beantwortet (nach PA-034) | `note_angegeben` (ja/nein) – keine Note selbst | **neu** [Ergänzung] | `app/pruefungen/[id]` |

### Monetarisierung und Wachstum

| Eventname | Auslöser | Eigenschaften | existiert? | Datei |
|---|---|---|---|---|
| `plus_genutzt` | Nutzung einer Plus-Funktion | `funktion` | **neu** | `lib/plus-funktionen.ts` (Client-Teil) |
| `plus_grenze_erreicht` | Limit oder Sperre gezeigt | `grenze` (tutor/stapel/funktion) | **neu** | Tutor, Hochladen |
| `plan_angesehen` | `/konto/plan`, `/preise` | `quelle` | ja als Pageview | – |
| `kauf_gestartet` | Klick Kasse oder Eltern-Anfrage | `angebot` (plus_monat/pass_schularbeit/pass_matura), `weg` (selbst/eltern) | **neu** (Bezahlen aus) | Plan-Seite |
| Kauf abgeschlossen | Stripe-Webhook | Angebot, Weg | DB, nicht PostHog | Zahlungs-Route |
| `einladung_geteilt` | Teilen | `weg`, `ort` | ja | s. 17.1 |
| `einladung_geoeffnet` | Aufruf `/e/<code>` bzw. `/eingeladen` | – | **neu** | `app/eingeladen/page.tsx` |
| `gruppe_gegruendet` / `gruppe_beigetreten` | Aktion | `weg` (code/link), `nach_erstem_bau` | **neu** | `app/gruppen/…` |
| `ki_kosten` | KI-Aufruf | `art`, `dollar` | ja (ohne Worker; Worker-Kosten ergänzen, PA-016) | `lib/nutzung-server.ts` |

### Trichter

Ersetzt den Trichter in `docs/posthog.md`:

Pageview `/` → `cta_geklickt{ziel=registrieren}` → `registrierung_schritt_2` → `registrierung_abgeschickt` → `registrierung_fertig` → `email_bestaetigt` → `willkommen_wahl{bauen}` → `ki_einwilligung_erteilt` → `stoff_hochgeladen` → `bau_fertig` → `frage_beantwortet{eigenes_material}` oder `karte_bewertet{eigenes_material}` → Lerntag an Tag 2–7 (Woche-1-Lerner).

Hinweis: Wird die Mailbestätigung nach dem ersten Erfolg verlegt (PA-013), rückt `email_bestaetigt` im Trichter nach hinten.

---

## 17.5 Welche Aktivierungsmetrik?

Die Frage war, ob „erste korrekt bzw. selbst beantwortete Übungsfrage aus eigenem Material“ die richtige Aktivierungsmetrik ist.

**Antwort: Als Frühsignal ja, als Aktivierung nein.** Das ist GRWs Empfehlung und die Entscheidung der Diskussion (Runde 2b).

| Argument | von | Folge |
|---|---|---|
| „Korrekt“ belohnt leichte Fragen und bestraft Fehler, die zum Lernen gehören. Ein falscher Versuch ist auch Abruf. | GRW, LERN | Gemessen wird ein **echter Abrufversuch**, weder „korrekt“ noch „irgendeine Eingabe“ |
| Eine Frage ist zu billig, sie passiert aus Neugier in 10 Sekunden. | GRW [Annahme] | Nur Frühindikator |
| Nach der Startphase baut Gratis keine Übungsseiten. Die Metrik würde dann Pläne messen statt Aktivierung. | GRW | Lernkarten müssen als Abruf zählen (`karte_bewertet`), Kurz-Check garantieren (PA-017) |
| Lernkarten sind für Gratis der Hauptabruf und zählen heute nicht. | GRW | wie oben |
| Der Job ist „für die Schularbeit bereit werden“, nicht „eine Frage beantworten“. | GRW, CEO | Prüfung eingetragen als Zusatz-KPI |
| ONB misst die erste Minute, GRW die erste Woche. Kein Widerspruch. | ONB | drei Ebenen |

**Drei Ebenen und eine Hauptkennzahl:**

| Ebene | Kennzahl | Wann messbar |
|---|---|---|
| Tempo | Zeit bis zur ersten Frage (ONB, TTFV) | sofort |
| Frühindikator | erster Abrufversuch aus eigenem Stoff innerhalb 24 h (GRW Kandidat A) | nach 24 h |
| **Hauptkennzahl** | **Woche-1-Lerner** (GRW Kandidat C) | nach 7 Tagen |
| nur Pilot | Klassen-Schwelle (CEO) | vor jeder Schularbeit |

Nach etwa 8 Wochen Daten prüfen, welcher Kandidat die Rückkehr nach 30 Tagen am besten vorhersagt. Bei kleinen Zahlen ist das eine Tendenz, kein Beweis ([05](anhang/05-growth.md) §11.3).

---

## 17.6 Fünf priorisierte A/B-Tests

Aus [05-growth.md](anhang/05-growth.md) §12. Reihenfolge nach Abhängigkeiten.

### Ehrlicher Rahmen

- **Kein Test vor der Messung** (Diskussion 4.7). Voraussetzung ist PA-010 und **mindestens 4 Wochen Basisdaten**.
- **Fehler werden behoben, nicht getestet:** KI-Einwilligung (PA-001), Erinnerungen (PA-008), Cookie-Banner (PA-014).
- Gemessen wird nur die Einwilligungs-Stichprobe (≥ 14, Statistik erlaubt).
- **Stichprobe je Variante, Faustformel:** n ≈ 16 · p(1−p) / Δ². **Rechenbeispiel mit Platzhaltern, keine Prepped-Daten:** Basis 20 %, Ziel +5 Prozentpunkte → etwa 1 000 je Variante. Basis 30 %, +10 Punkte → etwa 340 je Variante.
- Reicht der Traffic nicht: nur **große Änderungen** testen (30–50 % relativ), mindestens **2 volle Schulwochen**, **nicht** in Weihnachts- (24.12.–6.1.) oder Semesterferien, Abbruchkriterium vorher festlegen, Bayes-Auswertung (PostHog Experiments, „Wahrscheinlichkeit besser als Kontrolle“) statt starrer Signifikanz.
- Wie viele Registrierungen Prepped pro Woche hat, ist **nicht bekannt**. Ob einer der Tests die nötige Größe erreicht, lässt sich erst nach PA-010 sagen. Sonst als Vorher/Nachher-Vergleich mit Vorsicht lesen.

### Übersicht

| # | Test | Hypothese | Varianten | Primäre Metrik | Guardrail | Voraussetzung | Stichprobe / Dauer |
|---|---|---|---|---|---|---|---|
| **A1** | Onboarding-Direktweg | Wenn der erste Schritt nach der Registrierung direkt „Foto vom Stoff“ ist (Fach erkennt die KI, Termin erst **nach** dem Bau), bauen mehr Neue ihre erste Seite, weil zwei Entscheidungen vor dem ersten Erfolg wegfallen. | K: Assistent mit 5 Schritten nach PA-001/002. V: 2 Schritte „Foto/Text → Bauen“, danach „Für eine Prüfung? Datum eintragen“. | Anteil Konten mit `bau_fertig` ≤ 24 h | `bau_fehler`-Rate, KI-Kosten je aktivierter Person, Anteil mit eingetragener Prüfung (darf nicht stark fallen) | PA-001, PA-002, PA-010 | ≥ 2 Schulwochen; sinnvoll ab etwa 300 Registrierungen je Arm [GRW-Schätzung] |
| **A2** | Kurze Registrierung | Weniger Pflichtfelder (Vorname, E-Mail, Alter; Benutzername automatisch; kein Statistik-Haken) erhöhen den Abschluss, ohne mehr Fake-Konten. | K: 5 Felder + Haken. V: 3 Felder. | `registrierung_abgeschickt` / Pageview `/registrieren` | `email_bestaetigt`-Rate, Wegwerf-Mail-Quote, Login-Probleme | PA-010; PA-006 behoben | 2 Wochen; nur großer Effekt nachweisbar |
| **A3** | Hero mit einem Weg | Ein Hero mit **einem** Haupt-CTA, Demo als Textlink und Schulsuche unter „Für Schulen“ erhöht die Registrier-Klicks. Headline „Passt.“ bleibt (Diskussion), optional eigener Arm „Fang heute an.“ (Dissens 9). | K: heutiger Hero (4 Wege). V: 1 CTA + Mikrozeile + echtes Vorher/Nachher. | `cta_geklickt{ziel=registrieren}` je Landing-Sitzung → `registrierung_fertig` | Demo-Starts, Schul-Anfragen, Absprungrate | **PA-014** (Banner) live, sonst verfälscht; PA-010 | 2–3 Wochen; vorher 5-Sekunden-Test ([Kapitel 16](16-offene-fragen-nutzertests.md)) |
| **A4** | Erinnerungs-Holdout | Mails 3 Tage und 1 Tag vor einer **eigenen** Prüfung mit konkretem 10-Minuten-Auftrag erhöhen die Rückkehr. | 80 % bekommen Mails, 20 % Holdout. Nur ≥ 14. | Lerntag in den 3 Tagen vor der Prüfung; D7 | Abmelderate, Spam-Beschwerden, Zustellbarkeit | PA-008 live, PA-010 | bis ≥ 200 Prüfungen je Arm [Rechenbeispiel]; danach Holdout auflösen |
| **A5** | Schularbeits-Pass vs. Abo | Bei Prüfungs-Nutzer:innen verkauft ein Pass (7 Tage, einmalig) besser als ein Monatsabo, weil er zum Anlass passt und Eltern leichter zustimmen [Annahme]. | K: Plus monatlich. V: Pass als Hauptangebot, Abo als zweite Option. | `kauf_gestartet` → Kauf je `plus_grenze_erreicht` | Erstattungen, Beschwerden, Gratis-Retention, Umsatz je Person über 60 Tage | Bezahlen live (PA-009) | realistisch **erst ab Mai 2027** (Ende Gründer-Plus); vorher nur qualitativ |

**Ersatz, falls A5 zu früh kommt:** Gruppen-Einladung direkt nach dem ersten Bau (PA-052). Hypothese: Teilen des eigenen Stoffs für denselben Test löst mehr Einladungen aus als die Belohnungsleiter. Metrik: `gruppe_gegruendet` und eingeladene Registrierungen je aktivierter Person.

**Nicht als A/B-Test, sondern als Experiment mit Abbruchkriterium:** der Blitz-Check (PA-018). Die Diskussion behandelt ihn als Experiment mit LERN-Bedingungen. Vorschlag [Empfehlung]: Anteil gemeldeter Fragen (`blitz_check_fertig{gemeldet}`) als Abbruchkriterium, Grenze vor dem Start festlegen.

### Zeitplan

| Zeitraum | Was |
|---|---|
| bis 6.1.2027 | PA-010 live, PA-014 live, keine Tests (Ferien) |
| 7.1.–3.2.2027 | 4 Wochen Basisdaten, 5-Sekunden-Test, moderierte Tests Runde 1 |
| Februar 2027 (ohne Semesterferien) | A4 (läuft mit jeder Prüfung), A3 |
| März–April 2027 | A1, A2 (je nach Traffic nacheinander, nicht gleichzeitig auf denselben Personen) |
| ab Mai 2027 | A5, sofern Bezahlen live |

Die Semesterferien liegen in Österreich je nach Bundesland im Februar. Die genauen Wochen sind in den Quellen nicht genannt und müssen vor dem Test festgelegt werden.
