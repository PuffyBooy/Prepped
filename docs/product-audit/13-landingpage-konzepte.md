# 13 · Landingpage: fünf Konzepte, Bewertung und Markenbasis

Teil des Product Audits Prepped, Stand 16.12.2026
Zurück zur [Übersicht](README.md)

Grundlage: [LP-Bericht (Agent 10)](anhang/10-landingpage-konzepte.md), [Expertendiskussion Runde 2a, 2h, 3.8, 7.2](anhang/expertendiskussion.md), [TXT §3–4](anhang/06-ux-writing.md), [DES §5–6](anhang/04-design.md), [GRW §3, §12](anhang/05-growth.md), [CEO §5, §7](anhang/09-ceo-wettbewerb.md), [CPO §3](anhang/01-cpo.md). Live-Screenshots: `start-desk-fold.png`, `start-handy-fold.png`, `start-desk-full.png`, `start-handy-full.png`. Texte: `texte-web/start.txt`. Code: `app/Landing.tsx`, `app/landing-texte.ts`.

**Lesehilfe.** [Beobachtung] / [Annahme] / [Empfehlung] wie im ganzen Audit. Es gibt keine Conversion-Zahlen. Die Bewertungsmatrix ist eine Experten-Einschätzung, keine Messung. Die KI lief im Rundgang als Mock: Wie gut echte Ergebnisse aussehen, die man auf der Startseite zeigen könnte, ist **nicht beobachtet**.

---

## Das Wichtigste in fünf Punkten

1. **Die Frage „Schularbeit am Freitag?“ ist das stärkste Asset.** Sechs von neun Fachleuten wollen die Headline behalten. Die Diskussion hat entschieden: Headline bleibt, **jetzt** wird nur die Unterzeile ersetzt, mit dem Termin vorn.
2. **Der billigste und wirksamste Fix ist der Cookie-Hinweis.** Er verdeckt auf dem Handy rund die Hälfte des ersten Bildschirms inklusive „Passt.“, Unterzeile und CTA (`start-handy-fold.png`), auf dem Desktop liegt er über dem Hero-CTA (`start-desk-fold.png`).
3. **Drei Werbeaussagen stimmen heute nicht** oder nur in der Startphase: Lernkarten „Was du nicht kannst, kommt öfter“ / „Nochmal – Kann ich“, Gratis-„Übungen“, „Probetest 1 Sehr gut“ ohne Hinweis auf Schätzung und Plus. Dazu „ca. 3 Minuten“, „28 Sekunden“, Tutor „nicht aus dem Internet“ und „Mia aus deiner Klasse“.
4. **Empfohlen ist Konzept B „Tipp auf ein Heft“** (gewichtet 4,05 von 5): ein echtes, unbearbeitetes Beispiel aus drei Heften statt einer Collage aus Mockups. Es ersetzt fehlende Nutzerzahlen durch einen prüfbaren Beweis.
5. **Zwei Abweichungen zur Diskussion** muss Alex kennen: Agent 10 will die Antwort „Passt.“ durch „Fang mit einem Foto an.“ ersetzen und Füllerblau einsetzen. Die Diskussion hat beides vorerst **nicht** übernommen. Die Empfehlung unten folgt der Diskussion.

---

## 13.1 Ausgangslage: die heutige Startseite

| Befund | Beleg | Quelle |
|---|---|---|
| Hero mit vier Wegen: Registrieren, Schulsuche, Demo-Link, Mathe-Quiz „Probier's gleich“ | `start-desk-fold.png`, `app/Landing.tsx:84–107` | GRW §3.1, DES-13, LP-02 |
| Bühne aus fünf schiefen Objekten (Heftfoto, Lernseite, „12 Übungen fertig“, Lernkarte, Probetest-Siegel). Ergebnisse ohne Weg, alles Mockups | `start-desk-fold.png`, `app/Landing.tsx:110–180` | LP §0, DES §6.1 |
| 22 konkurrierende Elemente im ersten Bildschirm (Desktop), 9 auf dem Handy | `start-desk-fold.png`, `start-handy-fold.png` | ONB §2.2–2.3 |
| 55 Klickziele und 6 Registrier-CTAs auf der Startseite | Zählung | GRW-17 |
| Seitenhöhe 10.490 px Desktop, 11.002 px Handy (≈ 16,6 Bildschirme), 11 `<section>`-Blöcke | `research/web-messung.json`, `app/Landing.tsx:55–937` | LP §0, UX-18 |
| Ladezeit live 2.995 ms Desktop, 1.829 ms Handy [gem.] | `research/web-messung.json` | ONB §2.1 |
| Bester USP-Satz („Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch“) erst im 5. Block | `texte-web/start.txt` | LP §0, TXT §3.4 |
| „Probier's gleich“ fragt `(x + 3)²` ab, nicht den eigenen Stoff; auf dem Handy erst bei ≈ 1.350 px | `components/oeffentlich/probier-texte.ts`, `start-handy-full.png` | ONB-15, LP-05 |
| Cookie-Text 58 Wörter, verschweigt im Kurztext die Sitzungsaufzeichnung | `lib/texte/rahmen.ts:46` | TXT-027, UXW-11 |

Positiv laut Simulation (nicht beobachtet): Hero und Heft→Lernseite-Bild holen Jonas in fünf Sekunden ab ([SCH §9, Moment 1](anhang/08-schueler-simulation.md)).

---

## 13.2 Wahrheits-Check der heutigen Versprechen

### Was die Startseite und die Funktionsseiten heute behaupten

| Aussage heute | Wo | Stimmt? | Beleg | Ersatz [Empfehlung] | PA-ID |
|---|---|---|---|---|---|
| Lernkarten: „Was du nicht kannst, kommt öfter“, Knöpfe „Nochmal / Kann ich“ | `app/landing-texte.ts:132` (`held.nochmal`, `held.kannIch`, `funktionen.lernkartenText`), `app/Landing.tsx:170` | **nein**. KI-Lernkarten haben nur Umdrehen/Weiter, keinen Lernstand | `components/bloecke/BloeckeAnzeige.tsx:286–340`; auch `docs/funktionen.md:59` verspricht es | „Wischen, umdrehen, merken.“ (CEO-01). Den wahren „kommt wieder“-Satz gibt es beim Fehlerheft: „Was du falsch hattest, kommt nach ein paar Tagen wieder.“ | PA-003 |
| Gratis: Lernseite, Lernkarten **und Übungen** aus dem Foto | `app/landing-texte.ts:20, 89, 214` (`preise.gratisListe`) | nur bis zum Ende der Startphase. Danach baut Gratis nur „stoff“ und „lernkarten“ | `lib/stoff-bau.ts:121`, `texte-web/preise.txt` | „Lernseiten und Lernkarten aus deinem Stoff. Mit Plus auch Übungen.“ | PA-003 |
| „Probetest · 1 · Sehr gut“ | Hero-Bühne | Note ist geschätzt und Plus | `lib/probeschularbeit.ts` | „Am Ende eine ungefähre Note von 1 bis 5. Mit Plus.“ | PA-003 |
| „ca. 3 Minuten“ (Willkommensfenster) | `app/erste-seite/texte.ts:14` | geschätzt 3,5–10 min für die erste Seite | `lib/jobs.ts`, `lib/stoff-bau.ts`, ONB §4.4 | „Dauert ein paar Minuten – wir sagen dir Bescheid.“ (ONB-04) | PA-003 |
| „Prepped in 28 Sekunden“ (Video) | `components/oeffentlich/StartVideo.tsx`, `texte-web/start.txt` | nicht gemessen | Mock | Titel ohne Zeitangabe oder Video von der Startseite nehmen (LP-07) | PA-003 |
| Tutor „nicht aus dem Internet“ vs. „sucht selbst im Internet“ | `texte-web/funktionen.txt`, `components/tour-texte.ts` | widersprüchlich | UXW-04 | eine wahre Formulierung (TXT-157/176/182) | PA-003 |
| „Mia aus deiner Klasse“ als KI | `app/uebungen/texte.tsx:142`, `texte-web/hilfe.txt` | KI wird als Mitschülerin dargestellt, seit 4.12. offen | UXW-12 | KI ohne Namen und ohne Rolle als Mitschülerin (TXT §4) | PA-003 |
| Tutor „kennt dein Heft“ | Website | nein, er kennt die gebaute Lernseite | `lib/tutor.ts:119–131` | „kennt deine Lernseite“ | PA-003 |
| GoodNotes und PowerPoint gleichrangig beworben | `app/landing-texte.ts` `hochladenTags` | GoodNotes-Handschrift unlesbar, PowerPoint nur Text | `lib/material.ts:459–490` | ehrlich beim Upload melden; nicht gleichrangig bewerben (CPO-13) | PA-055 |
| Startphase: „bis 30. Jänner 2027 alles gratis“ | `start-desk-fold.png` | ja, in Produktion. „31.8.2027“ ist nur die Code-Vorgabe in `lib/plaene.ts` (Korrektur KONTEXT.md) | – | bleibt; Datum aus einer Quelle (PA-044) | PA-044 |
| Checkliste „auf allen Geräten“ (falls behauptet) | – | nein, Checkliste speichert nur im Browser | `components/PrepListe.tsx:22` | nicht behaupten, bis serverseitig (PA-012) | PA-012 |

### Was ein neues Konzept versprechen darf

Aus [LP §1](anhang/10-landingpage-konzepte.md). Regel: **Die Hero-Aussage muss nach dem 30. Jänner 2027 im Gratis-Plan noch stimmen.**

| Aussage | Heute wahr? | Für wen | Verwendung |
|---|---|---|---|
| Heftfoto, Arbeitsblatt, PDF, Word hochladen → Lernseite | ja | Gratis (3 Uploads/Monat), ab 14 bzw. mit Eltern-OK | frei |
| Lernseite enthält Kurz-Check-Fragen | im Rundgang ja (Mock), in der Stoff-Vorlage nicht verlangt (`lib/ki-bau.ts:108–112`) | Gratis | erst nach PA-017 (Quiz-Pflicht) als Versprechen |
| Lernkarten aus dem Stoff | ja, nur Umdrehen/Weiter | Gratis | ohne „kommt öfter“, ohne „Kann ich / Nochmal“ |
| Übungsseite aus dem Upload | ja | Plus (bis 30.1.2027 für alle) | immer „mit Plus“ |
| Probetest / Probeschularbeit mit ungefährer Note 1–5 | ja | Plus | „ungefähre Note“, „mit Plus“ |
| Prüfung eintragen → Checkliste + Lernplan | ja | Gratis | kein „auf allen Geräten“ |
| „Bereit“-Wert | ja, Schätzung; misst heute Anschauen und Bestwert (LERN-05) | Gratis | „ungefähr“, nie „du weißt genau“ |
| Fehlerheft: Falsches kommt nach 1/3/7/14 Tagen wieder | ja (`lib/fehler-training.ts`) | Gratis | **der** wahre „kommt wieder“-Satz |
| Tutor gibt Tipps statt Lösungen | ja (`lib/tutor.ts:133ff.`) | Gratis 10/Tag | Nebenaussage, kein USP (Table Stake, CEO-15) |
| Stoff mit der Klasse teilen | gebaut | Gratis | Klassen-Versprechen erst, wenn Teilen ohne Schulvertrag geprüft ist (CEO-05) |
| Unter 14: Bauen aus Fotos | nur mit Eltern-OK per Mail | – | im Kleingedruckten offen sagen |
| Kein Abo, keine Werbung, kein Datenverkauf | ja (`texte-web/fuer-eltern.txt`, Preise) | alle | Vertrauenszeile |
| Bauzeit in Sekunden oder Minuten | nicht gemessen | – | keine Zeitangabe, bis gemessen |
| „Bis zur Schularbeit sitzt's“ / „zeigt dir jeden Tag, wie weit du bist“ | nein | – | erst nach Lernkarten-Wiederholung (PA-019) und ehrlichem Bereit-Wert (PA-021), Einwand LERN (Diskussion 2a, 7.2) |

---

## 13.3 Fünf Konzepte

Gemeinsame Regeln für alle fünf (LP §2): ein Primär-CTA, höchstens ein Textlink daneben; Schulsuche raus aus dem Hero (Fußbereich „Ist deine Schule schon dabei?“); Cookie-Hinweis als Leiste am unteren Rand, nie über CTA oder Unterzeile; Startphase wandert vom Pill-Abzeichen in die Vertrauenszeile; höchstens 7 Abschnitte.

Hinweis zu Texten: Die Headlines und Unterzeilen sind die Vorschläge von Agent 10. Wo sie der Diskussionsentscheidung widersprechen, steht das in 13.5.

---

### Konzept A – „Der Weg deines Hefts“ (Prozess als Bühne)

**Idee.** Der Hero zeigt nicht fünf Ergebnisse durcheinander, sondern **eine Linie mit vier Stationen**: Heftfoto → Lernseite → Übung → Probetest, darunter ein Termin. Die Linie ist das Produktversprechen. Gerade statt schief.

| Feld | Inhalt |
|---|---|
| Headline | Schularbeit am Freitag? Fang mit einem Foto an. |
| Unterzeile | Fotografier dein Heft oder Arbeitsblatt. Prepped macht daraus eine Lernseite mit Fragen und plant mit dir bis zum Termin. Mit Plus kommen Übungen und eine Probeschularbeit dazu. |
| Primär-CTA | Erstes Foto hochladen |
| Sekundär | Textlink „Erst ein Beispiel ansehen“ (springt zu Abschnitt 2, **nicht** zur Demo, weil die Demo nicht hochladen kann) |
| Bild | vier gleich große, gerade Karten auf einer gezeichneten Linie: echtes Heftfoto → Lernseiten-Ausschnitt → Rechenübung mit neuen Zahlen → Probetest-Kopf „ungefähre Note“. Ein Haken wandert beim Laden einmal von links nach rechts (nur bei `prefers-reduced-motion: no-preference`) |
| Produktbeweis | statisch, aber zusammenhängend: derselbe Begriff („Diskriminante“) ist in allen vier Stationen sichtbar |
| Vertrauenszeile | Gratis bis 30. Jänner 2027, danach Gratis-Plan · Kein Abo, keine Werbung · Läuft im Browser, keine App nötig |

**Desktop (1440 × 900)**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Funktionen  Preise  Für Schulen  Ratgeber            Anmelden [Kostenlos starten] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                          │
│   Schularbeit am Freitag?                                                                │
│   ▓Fang mit einem Foto an.▓ ✓                                                            │
│                                                                                          │
│   Fotografier dein Heft oder Arbeitsblatt. Prepped macht daraus eine Lernseite           │
│   mit Fragen und plant mit dir bis zum Termin. Mit Plus: Übungen und Probeschularbeit.   │
│                                                                                          │
│   [ Erstes Foto hochladen  → ]     Erst ein Beispiel ansehen ↓                           │
│   ✓ Gratis bis 30. Jänner 2027  ✓ Kein Abo, keine Werbung  ✓ Keine App nötig            │
│                                                                                          │
│   ┌──────────┐      ┌──────────┐      ┌──────────┐      ┌──────────┐                     │
│   │1 DEIN HEFT│─────▶│2 LERNSEITE│─────▶│3 ÜBUNG   │─────▶│4 PROBETEST│   Fr 16.1.         │
│   │░Karo░░░░░│      │Diskrimi- │      │2x²−8x+6=0│      │Aufgabe 3 │   Mathe-SA          │
│   │D>0 zwei  │      │nante ... │      │neue Zahlen│     │ungefähre │   ●───────●          │
│   │(Füller)  │      │☑ Kurz-Check│    │ mit Plus │      │Note·Plus │   noch 4 Tage       │
│   └──────────┘      └──────────┘      └──────────┘      └──────────┘                     │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ Cookies: Nötige halten dich angemeldet. Mehr erlauben?  [Nur nötige] [Erlauben] Details   │  ≤ 72 px
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Handy (390 × 664 sichtbar)**
```
┌──────────────────────────────────┐
│ [☑] prepped           [≡]        │
├──────────────────────────────────┤
│ Schularbeit am Freitag?          │
│ ▓Fang mit einem Foto an.▓ ✓      │
│ Fotografier dein Heft. Prepped   │
│ macht daraus eine Lernseite mit  │
│ Fragen und plant bis zum Termin. │
│ [   Erstes Foto hochladen   → ]  │  52 px, volle Breite
│  Erst ein Beispiel ansehen ↓     │
│ ┌────┐→┌────┐→┌────┐→┌────┐      │  4 Mini-Stationen,
│ │Heft│ │Seite│ │Übg+│ │Test+│     │  horizontal wischbar
│ └────┘ └────┘ └────┘ └────┘      │  (Scroll-Snap)
│ ✓ Gratis bis 30.1. ✓ Kein Abo    │
├──────────────────────────────────┤
│ Cookies: nötige halten dich ange-│  Leiste ≤ 120 px,
│ meldet. [Nur nötige] [Erlauben]  │  am Rand, nicht Mitte
└──────────────────────────────────┘
```

**Rest der Seite (6 Abschnitte nach dem Hero):** (1) So sieht das mit echtem Stoff aus – reales Beispiel, ersetzt Video und Funktionen-Bento. (2) Bis zum Termin – Prüfung → Checkliste → Plan → ungefähr bereit, ersetzt „Lern-Cockpit“ mit Rangliste. (3) Was falsch war, kommt wieder – Fehlerheft + Tutor „Tipps statt Lösung“. (4) Mit deiner Klasse – fasst „Gemeinsam lernen“ und „Für Schulen“ zusammen. (5) Gratis und Plus – zwei Spalten mit Datum. (6) Fragen – 5 FAQ inkl. „Unter 14?“ und „Was passiert mit meinem Heftfoto?“, Schluss-CTA.

**Fällt weg:** Fächer-Laufband, Video „Prepped in 28 Sekunden“, „Drei Schritte. Null Chaos.“, Funktionen-Bento, Ratgeber-Reihe (→ `/ratgeber`), eigener Schluss-Nachtblock. Erwartete Höhe 5.500–6.500 px statt 10.490 [Annahme].

| Stärken | Risiken | Aufwand |
|---|---|---|
| Klarster Prozess; Headline-Frage bleibt; funktioniert ohne JavaScript; wenig neues Material | bleibt ein *Bild* vom Produkt; als Mockup ist der Beweiswert so gering wie heute; „Fang mit einem Foto an“ hilft niemandem ohne Unterlagen (Szenario 8) | **S–M**: `o-buehne` in `app/Landing.tsx:110–180` umbauen (fünf `o-sticker` → vier `o-station`), `app/landing-texte.ts` `held.*`, `app/landing.css` (Drehungen raus); Cookie: `components/CookieBanner.tsx`, `app/globals.css:1417` |

---

### Konzept B – „Tipp auf ein Heft“ (interaktives, echtes Beispiel)

**Idee.** Im Hero liegen drei echte Heftseiten: Mathe (Quadratische Gleichungen, 5. Klasse), Bio (Zellteilung), Englisch (past perfect). Wer eine antippt, sieht in vier Schritten, was Prepped **wirklich** daraus gebaut hat, und beantwortet die erste Kurz-Check-Frage selbst. Das ersetzt das generische Mathe-Quiz durch eine Frage, die sichtbar aus dem Heftfoto stammt.

| Feld | Inhalt |
|---|---|
| Headline | Schularbeit am Freitag? Fang mit einem Foto an. (Testvariante: „Lern aus deinem Heft, nicht aus irgendeinem Buch.“) |
| Unterzeile | Tipp auf ein Heft und schau, was Prepped daraus macht. Mit deinem eigenen Stoff geht's genauso. |
| Primär-CTA | Mein Heft hochladen |
| Sekundär | keiner im Hero; das Beispiel ist die zweite Option; „Demo“ nur im Fuß |
| Bild | links Headline, rechts drei leicht überlappende Heftseiten (echte Fotos). Die gewählte rutscht nach vorne, daneben ein Ergebnis-Blatt mit Schrittleiste `1 Heft · 2 Lernseite · 3 Übung · 4 Probetest` |
| Produktbeweis | jede Ausgabe ist ein **echtes, einmal mit der Produktions-KI gebautes, unbearbeitetes Ergebnis**, Etikett „Echtes Ergebnis · unbearbeitet · gebaut am …“. KI-Fehler bleiben drin oder werden offen markiert |
| Vertrauen | Etikett „echtes Ergebnis“; Zeile „Gratis bis 30. Jänner 2027 · Kein Abo · Keine Werbung, kein Datenverkauf“; „Schritt 3 und 4 mit Plus“; Link „Was passiert mit meinem Heftfoto?“ |

**Interaktion**

| Moment | Was passiert | Dauer |
|---|---|---|
| Laden | drei Heftseiten, Mathe vorausgewählt, Schritt 1 „Dein Heft“ offen: großes Foto + „Mitschrift 5b, Kap. 4“. Kein Autoplay, kein Ton | sofort (nur das erste Bild `loading="eager"`, AVIF/WebP ≤ 120 KB) |
| Tipp auf ein anderes Heft | Heft rutscht nach vorne, Ergebnis-Blatt wechselt, Schrittleiste auf 1 | 200 ms; bei reduzierter Bewegung sofort |
| Schritt 2 | Lernseiten-Ausschnitt (≈ 120 Wörter, Merke-Kasten, Formel); zwei Sätze markiert „steht so in deinem Heft“ | 150 ms Überblendung |
| Schritt 3 | Kurz-Check-Frage aus genau diesem Heft. Falsch: Tipp, keine Lösung. Richtig: Haken + „Das kommt so auch in der Übung.“ | ≈ 10–20 s [Annahme] |
| Schritt 4 | Kopf eines Probetests mit „ungefähre Note“, Etikett „mit Plus“; darunter Termin-Streifen „Mathe-SA Fr 16.1. · Plan: 4 Tage · je ca. 20 min“ (Lernplan ist gratis) | – |
| Ende | „Das war ein echtes Heft. Jetzt deins.“ + CTA „Mein Heft hochladen“ | gesamt ≈ 30–60 s [Annahme] |

Technik und Barrierefreiheit: Heft-Auswahl und Schritte als Tab-Listen (`role="tablist"`, Pfeiltasten, `aria-selected`, `aria-controls`); Wischen nur zusätzlich. Ohne JavaScript rendert der Server alle vier Schritte des ersten Hefts untereinander, die anderen Hefte als statische Seiten `/beispiel/bio`, `/beispiel/englisch`; die Quizfrage als `<details>` „Antwort zeigen“. Jedes Heftfoto bekommt eine Textfassung. Rückmeldungen über `aria-live="polite"` (Muster in `ProbierGleich.tsx`). Touch-Ziele ≥ 44 × 44 px. Farbe nie einziges Signal. Messung: `beispiel_heft_gewaehlt`, `beispiel_schritt`, `beispiel_frage_beantwortet` (Kapitel 17).

**Desktop (1440 × 900)**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Funktionen  Preise  Für Schulen  Ratgeber            Anmelden [Kostenlos starten] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                          Tipp auf ein Heft:                              │
│  Schularbeit                             ┌─────┐┌─────┐┌─────┐                           │
│  am Freitag?                             │MATHE││ BIO ││ ENGL│  ← echte Heftfotos (Tabs) │
│  ▓Fang mit einem▓                        │░░░░░││░░░░░││░░░░░│                           │
│  ▓Foto an.▓ ✓                            └──▲──┘└─────┘└─────┘                           │
│                                          ┌─────────────────────────────────────────────┐ │
│  Tipp auf ein Heft und schau, was        │ ① Heft  ② Lernseite  ③ Übung+  ④ Probetest+ │ │
│  Prepped daraus macht. Mit deinem        │─────────────────────────────────────────────│ │
│  eigenen Stoff geht's genauso.           │ LERNSEITE · aus deinem Foto  [echtes Ergebnis]│ │
│                                          │ Quadratische Gleichungen                    │ │
│  [ Mein Heft hochladen  → ]              │ Die Diskriminante D = b² − 4ac sagt dir ... │ │
│                                          │ ~~„D>0 zwei Lösungen“~~ ← steht so im Heft  │ │
│  ✓ Gratis bis 30. Jänner 2027            │ ┌ Kurz-Check: Was sagt D < 0? ┐             │ │
│  ✓ Kein Abo · keine Werbung              │ │ (A) (B) (C)                 │  [Weiter →] │ │
│  ✓ Läuft im Browser                      │ └─────────────────────────────┘             │ │
│                                          └─────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ Cookies: Nötige halten dich angemeldet. Mehr erlauben?  [Nur nötige] [Erlauben] Details   │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Handy (390)**
```
┌──────────────────────────────────┐
│ [☑] prepped           [≡]        │
├──────────────────────────────────┤
│ Schularbeit am Freitag?          │
│ ▓Fang mit einem Foto an.▓ ✓      │
│ Tipp auf ein Heft und schau, was │
│ Prepped daraus macht.            │
│ [MATHE] [ BIO ] [ENGL]   ← Tabs  │
│ ┌──────────────────────────────┐ │
│ │①Heft ②Seite ③Übg+ ④Test+     │ │
│ │ LERNSEITE · echtes Ergebnis  │ │
│ │ Quadratische Gleichungen     │ │
│ │ D = b²−4ac sagt dir ...      │ │
│ │          [Zurück] [Weiter →] │ │
│ └──────────────────────────────┘ │
│ [    Mein Heft hochladen   → ]   │ ← klebt unten, sobald
├──────────────────────────────────┤   Hero weg (StartLeiste)
│ Cookies … [Nur nötige][Erlauben] │ ≤ 120 px, Rand
└──────────────────────────────────┘
```

Auf dem Handy steht der CTA unter dem Beispiel, aber noch im ersten Bildschirm, wenn das Beispiel auf ≈ 260 px begrenzt bleibt. Ob das mit der Cookie-Leiste auf dem iPhone 13 passt, ist zu prüfen [Annahme].

**Rest der Seite (6):** (1) Bis zum Termin. (2) Was falsch war, kommt wieder – Fehlerheft 1/3/7/14 + Tutor „Bringt dich drauf. Sagt's dir nicht vor.“ (TXT-017). (3) Mit deiner Klasse, darunter ein Satz in Sie-Form für Lehrkräfte. (4) Für Eltern in drei Sätzen. (5) Gratis und Plus. (6) Fragen + Schluss-CTA „Die nächste Schularbeit kommt bestimmt. Fang mit einem Foto an.“ (TXT-025).

**Fällt weg:** wie A, zusätzlich `ProbierGleich` im Hero und die Rangliste „Lena / Jonas / Du“.

| Stärken | Risiken | Aufwand |
|---|---|---|
| zeigt den USP als Erlebnis, nicht als Behauptung; einziger ehrlicher Ersatz für fehlende Nutzerzahlen; schließt die Lücke, dass die Demo nicht hochladen kann; drei Fächer zeigen, dass es nicht nur Mathe ist; hilft auch bei „keine Unterlagen“ | steht und fällt mit der **echten KI-Qualität**, die im Audit nie beobachtet wurde. Ist das Ergebnis schwach, zeigt B das schonungslos (auch ein Vorteil: besser jetzt als nach der Registrierung). Rechte am Heftfoto (eigene Mitschrift oder schriftliche Erlaubnis, keine Namen, keine Lehrbuch-Scans). Mehr JavaScript im Hero bei schon 2.995 ms Ladezeit → Beispiel als Server-HTML, nur Tab-Logik als Client-Insel | **M**: neue Komponente `components/oeffentlich/BeispielHeft.tsx` nach dem Muster von `ProbierGleich.tsx`; Inhalte als statische JSON-Datei; Darstellung über `components/bloecke/BloeckeAnzeige.tsx`, falls öffentlich lauffähig [Annahme, prüfen], sonst schlanke Nur-Lesen-Variante; drei statische Seiten `/beispiel/[fach]`; plus ½–1 Tag Inhaltsarbeit |

---

### Konzept C – „Schieberegler: links dein Heft, rechts dein Lernzettel“

**Idee.** Ein großes Vorher-Nachher-Bild. Ein Regler in der Mitte zieht die Lernseite über das Heft.

| Feld | Inhalt |
|---|---|
| Headline | Links dein Heft. Rechts dein Lernzettel für Freitag. |
| Unterzeile | Prepped macht aus deinen Mitschriften eine Lernseite mit Fragen. Aus deinem Stoff, nicht aus irgendeinem Lehrbuch. |
| Primär-CTA | Heft fotografieren |
| Sekundär | keiner |
| Bild | Querformat 4:3, Heftseite und Lernseite übereinander; der Reglergriff ist das Haken-Kästchen aus dem Logo; drei Etiketten leuchten je nach Stellung: „deine Schrift“ · „sortiert“ · „mit Fragen“ |
| Interaktion | Ziehen oder Pfeil links/rechts; Start 50 %; Doppeltipp springt auf 0/100. Ohne JS: zwei Bilder „Vorher“/„Nachher“. `<input type="range">` mit `aria-label` und `aria-valuetext`, dazu Knöpfe „Nur Heft“ / „Nur Lernseite“ |
| Vertrauen | „echtes Ergebnis · unbearbeitet“, Gratis-Zeile, „Kein Abo“ |

**Desktop (1440)**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Funktionen  Preise  Für Schulen  Ratgeber            Anmelden [Kostenlos starten] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│   Links dein Heft. Rechts dein ▓Lernzettel für Freitag.▓ ✓                               │
│   Prepped macht aus deinen Mitschriften eine Lernseite mit Fragen.   [ Heft fotografieren → ]│
│  ┌────────────────────────────────────┬───────────────────────────────────────────┐      │
│  │ ░░░ Karopapier, Füllerschrift ░░░░ ◀☑▶ LERNSEITE · Quadratische Gleichungen     │      │
│  │ Quadrat. Gleichungen               │  Merke: D = b² − 4ac                        │      │
│  │ Lösungsformel merken!!             │  D > 0 → zwei Lösungen ...                   │      │
│  │ D > 0: zwei Lösungen               │  Kurz-Check (3 Fragen)                       │      │
│  └────────────────────────────────────┴───────────────────────────────────────────┘      │
│        deine Schrift ·  sortiert  ·  mit Fragen        ✓ Gratis bis 30.1.2027 ✓ Kein Abo  │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ Cookies … [Nur nötige] [Erlauben] Details                                                │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Handy (390)**
```
┌──────────────────────────────────┐
│ [☑] prepped           [≡]        │
│ Links dein Heft. Rechts dein     │  → auf dem Handy:
│ ▓Lernzettel für Freitag.▓        │  „Oben dein Heft.
│ ┌──────────────────────────────┐ │   Unten dein Lernzettel.“
│ │ ░ Heft ░░░░░░░░░░░░░░░░░░░░ │ │
│ │──────────── ☑ ───────────────│ │  vertikaler Regler
│ │ Lernseite ...                │ │  (kein Konflikt mit
│ └──────────────────────────────┘ │   horizontalem Wischen)
│ [   Heft fotografieren   → ]     │
│ Cookies … [Nur nötige][Erlauben] │
└──────────────────────────────────┘
```

**Rest der Seite:** wie Konzept A, Abschnitte 2–6.

| Stärken | Risiken | Aufwand |
|---|---|---|
| in 3 Sekunden verständlich, stärkstes Einzelbild; wenig Text; gut teilbar | zeigt nur zwei Zustände, Übungen, Plan und Termin fehlen → sieht aus wie jeder Zusammenfassungs-Dienst (Knowunity, Gemini); Heft und Lernseite sind nicht deckungsgleich, das Überblenden wirkt schief; horizontales Ziehen kollidiert auf dem Handy mit Scroll und Zurück-Geste; „Lernzettel“ ist ein drittes Wort neben Lernseite/Zusammenfassung (Glossar-Bruch) | **S**: eine Client-Komponente (≈ 120 Zeilen), zwei Bilder; `o-foto` und `o-lernseite` (`app/Landing.tsx:111–155`) sind fast die zwei Hälften |

Urteil von Agent 10: Der Regler kommuniziert „Unordnung → Ordnung“ besser als jeder Text, aber nicht „passt zu deiner Prüfung“. Nur als Umschalter „Heft / Lernseite“ in Schritt 2 von Konzept B.

---

### Konzept D – „Wann ist deine nächste Schularbeit?“ (Termin zuerst)

**Idee.** Der Hero fragt nach dem Datum. Wer wählt, sieht sofort einen Beispielplan bis dahin.

| Feld | Inhalt |
|---|---|
| Headline | Wann ist deine nächste Schularbeit? |
| Unterzeile | Sag uns den Tag und fotografier deinen Stoff. Prepped verteilt ihn auf die Tage davor und zeigt dir, was noch fehlt. |
| Primär-CTA | (nach Wahl) „Plan mit meinem Stoff bauen“ → `/registrieren?termin=2027-01-16` (Termin wird nach der Registrierung vorausgefüllt) |
| Sekundär | „Ich hab keinen Termin, nur Stoff“ (Textlink) |
| Bild | Wandkalender-Streifen Mo–Fr, Schularbeitstag mit Lime-Haken-Kästchen, Tage füllen sich mit Mini-Karten; am Vortag „nur wiederholen, früh schlafen“ (aus dem eigenen Ratgeber) |
| Interaktion | natives `<input type="date">` + drei Knöpfe; Plan-Vorschau rechnet clientseitig 2–14 Tage rückwärts, ohne Konto. Ohne JS: Vorschau „Freitag in 7 Tagen“ fest gerendert; Formular per GET an `/registrieren` |
| Vertrauen | „Den Plan gibt's auch im Gratis-Plan“ (wahr), Gratis-Zeile, „Kein Abo“ |

**Desktop (1440)**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Funktionen  Preise  Für Schulen  Ratgeber            Anmelden [Kostenlos starten] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  Wann ist deine nächste                    MO 12  DI 13  MI 14  DO 15  FR 16             │
│  ▓Schularbeit?▓ ✓                          ┌────┐┌────┐┌────┐┌────┐┌────────┐           │
│                                            │Lern-││Kurz-││Übung││Wie- ││ ☑ MATHE │           │
│  Sag uns den Tag und fotografier deinen    │seite││Check││ +   ││der- ││  SA     │           │
│  Stoff. Prepped verteilt ihn auf die Tage  │10min││ 8min││15min││holen││         │           │
│  davor und zeigt dir, was noch fehlt.      └────┘└────┘└────┘└────┘└────────┘           │
│                                            Beispielplan · dein Plan kommt aus deinem Heft│
│  [ Fr 16.1.2027 ▾ ]  (diese Woche)(nächste)(Jänner)                                      │
│  [ Plan mit meinem Stoff bauen → ]   Ich hab keinen Termin, nur Stoff                    │
│  ✓ Plan auch gratis  ✓ Kein Abo                                                          │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ Cookies … [Nur nötige] [Erlauben] Details                                                │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Handy (390)**
```
┌──────────────────────────────────┐
│ Wann ist deine nächste           │
│ ▓Schularbeit?▓ ✓                 │
│ Sag uns den Tag, fotografier den │
│ Stoff. Prepped verteilt ihn.     │
│ (diese Woche)(nächste)(Jänner)   │
│ MO DI MI DO [FR☑]  ← Streifen     │
│ • Mo Lernseite 10 min            │
│ • Di Kurz-Check 8 min            │
│ [ Plan mit meinem Stoff bauen → ]│
│ Cookies … [Nur nötige][Erlauben] │
└──────────────────────────────────┘
```

**Rest der Seite (6):** (1) Aus deinem Heft (Vorher-Nachher als Abschnitt). (2) Wie bereit bist du? (3) Was falsch war, kommt wieder. (4) Mit deiner Klasse: ein Termin für alle (Lehrkraft liest den Schularbeitsplan per Foto ein). (5) Gratis und Plus. (6) Fragen + Schluss.

| Stärken | Risiken | Aufwand |
|---|---|---|
| Dringlichkeit; nutzt, was Jugendliche im Kopf haben; Lernplan ist gratis, also ehrlich; Datum geht in die Registrierung mit | der **eigene Stoff** rutscht in die Unterzeile; Knowunity wirbt inzwischen mit „Lernplan Tag für Tag rund um dein Prüfungsdatum“ (CEO §0.1), Termin allein ist nicht mehr exklusiv; Minuten im Beispielplan sind Beispiel, nicht gemessen → Beschriftung „Beispielplan“ Pflicht | **M**: Client-Insel (Datum → Tage), `?termin=` an `/registrieren`, Vorbelegung in `app/erste-seite/Assistent.tsx` |

---

### Konzept E – „Einer fotografiert. Die Klasse lernt.“ (Klasse als Hauptfigur)

**Idee.** Konsequente Umsetzung der CEO-Richtung „Schularbeits-App deiner Klasse“. Der Hero zeigt einen Gruppenstrom: „Mia hat Kap. 4 hochgeladen“ → „Lernseite für die 6b fertig“ → „Mathe-SA Fr 16.1.“.

| Feld | Inhalt |
|---|---|
| Headline | Einer fotografiert. Die ganze Klasse lernt. |
| Unterzeile | Lad deinen Stoff für die nächste Schularbeit hoch und teil ihn mit deiner Gruppe. Alle üben mit genau dem, was bei euch drankommt. |
| Primär-CTA | Gruppe für die Schularbeit gründen |
| Sekundär | „Allein starten“ (Textlink) |
| Bild | Handy-Rahmen mit Gruppenansicht, gezeichnete Avatare (keine echten Gesichter), eine Heftseite „fliegt“ in die Gruppe; Lime nur beim gemeinsamen Termin |
| Interaktion | statische Animation in drei Zuständen, je 2 s, einmal; bei reduzierter Bewegung sofort Endzustand |
| Vertrauen | „Die Gruppe sehen nur die, die du einlädst“, „Keine Rangliste, wenn ihr keine wollt“ [Annahme: prüfen, ob abschaltbar], Gratis-Zeile |
| Versprechens-Status | **gilt erst nach Prüfung/Umbau.** Ob eine selbst gebaute Lernseite ohne Schulvertrag reibungslos mit der Gruppe geteilt werden kann, ist offen (CEO-05). „6 von 9 haben angefangen“ setzt eine Gruppen-Fortschrittsanzeige voraus, die nicht belegt ist |

**Desktop (1440)**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Funktionen  Preise  Für Schulen  Ratgeber            Anmelden [Kostenlos starten] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  Einer fotografiert.                        ┌────────────────────┐                       │
│  ▓Die ganze Klasse lernt.▓ ✓      ┌─────┐   │ Gruppe „6b Mathe“  │                       │
│                                   │Heft │──▶│ Mia: Kap. 4 ↑      │                       │
│  Lad deinen Stoff für die nächste │░░░░░│   │ Lernseite fertig ✓ │                       │
│  Schularbeit hoch und teil ihn    └─────┘   │ ☑ Mathe-SA Fr 16.1.│                       │
│  mit deiner Gruppe.                         └────────────────────┘                       │
│  [ Gruppe für die Schularbeit gründen → ]   Allein starten                               │
│  ✓ Nur für Eingeladene  ✓ Gratis bis 30.1.2027  ✓ Kein Abo                               │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ Cookies … [Nur nötige] [Erlauben] Details                                                │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Handy (390)**
```
┌──────────────────────────────────┐
│ Einer fotografiert.              │
│ ▓Die ganze Klasse lernt.▓ ✓      │
│ Lad den Stoff hoch, teil ihn mit │
│ deiner Gruppe.                   │
│ ┌──────────────────────────────┐ │
│ │ 6b Mathe · Mia: Kap.4 ↑      │ │
│ │ ☑ Mathe-SA Fr 16.1.          │ │
│ └──────────────────────────────┘ │
│ [ Gruppe gründen → ]             │
│ Allein starten                   │
│ Cookies … [Nur nötige][Erlauben] │
└──────────────────────────────────┘
```

**Rest der Seite (6):** (1) Was aus dem Heft wird (Konzept B in klein). (2) Ein Termin für alle. (3) Was falsch war, kommt wieder. (4) Für Lehrkräfte (Sie-Form). (5) Gratis und Plus. (6) Fragen + Schluss.

| Stärken | Risiken | Aufwand |
|---|---|---|
| höchste Differenzierung gegenüber Gemini, Knowunity, StudySmarter (Klasse + gemeinsamer Termin); eingebauter Wachstumsweg | wer allein kommt, muss erst Leute organisieren → höhere Hürde vor dem ersten Wert; kein Beleg, dass Klassen gemeinsam lernen; Eltern fragen „wer sieht was?“; Schulsignale haben in der Simulation Distanz erzeugt (SCH-11); als Hero zu früh, als Abschnitt richtig | **M–L** (Text S, aber Produktprüfung Teilen + Gruppenfortschritt nötig) |

---

## 13.4 Prozessdemonstration: was zeigt den USP am besten?

| Mittel | „eigener Stoff“? | „für die eigene Prüfung“? | ehrlich prüfbar? | Handy | Urteil (LP) |
|---|---|---|---|---|---|
| Collage (heute) | schwach | schwach (Siegel „1 Sehr gut“) | nein, Mockup | 1,5 Bildschirme bis zum Beweis | ersetzen |
| Video 28 s (heute) | mittel | mittel | Zeitangabe unbelegt | lädt erst bei Sichtbarkeit | aus dem Hero-Umfeld nehmen |
| Erklärtexte „Drei Schritte“ | mittel | mittel | ja | lang | kürzen |
| Schieberegler (C) | **stark** | fehlt | ja | nur vertikal | als Detail in B |
| Tipp auf ein Beispielheft (B) | **stark** | stark (Schritt 4 + Termin) | ja, wenn echt | gut mit Tabs | **empfohlen** |
| Datum wählen (D) | schwach | **stark** | ja (Plan gratis) | gut | als Abschnitt 2 |

Grenze: Ein Beispiel bleibt **fremder** Stoff. Darum endet die Interaktion mit „Jetzt deins“ und direktem Upload-CTA. Das Beispiel ersetzt keine Demo, in der man selbst hochladen kann. Die Demo bekommt laut Diskussion ein vorgefertigtes Beispielblatt (P1-23, PA-033).

---

## 13.5 Bewertungsmatrix

Skala 1 (schwach) bis 5 (stark). Experten-Einschätzung von Agent 10, keine Messwerte.

| Kriterium | Gewicht | A Weg des Hefts | B Tipp auf ein Heft | C Schieberegler | D Termin zuerst | E Klasse |
|---|---|---|---|---|---|---|
| Klarheit in 3 s („mein Stoff → meine Prüfung“) | 30 % | 4 | 4 | 4 (Stoff 5, Prüfung 2) | 3 | 3 |
| Differenzierung (vs. Knowunity, Gemini, StudySmarter) | 20 % | 3 | 4 | 2 | 3 | 5 |
| Glaubwürdigkeit (echt, nichts überversprochen) | 20 % | 3 | 5 | 4 | 4 | 2 |
| Umsetzbarkeit im bestehenden Code (vor 30.1.2027) | 15 % | 5 | 3 | 5 | 3 | 2 |
| Mobile | 15 % | 4 | 4 | 3 | 4 | 3 |
| **Gewichtet** | | **3,75** | **4,05** | **3,60** | **3,35** | **3,05** |

Was die Matrix nicht abbildet: B hängt an einer echten KI-Qualität, die niemand gesehen hat. Wenn die drei Beispielhefte schwach ausfallen, fällt B im Kriterium „Glaubwürdigkeit“ von 5 auf deutlich weniger. Das ist zugleich der schnellste Realitätscheck für die KI-Qualität vor dem Nutzertest (Kapitel 16).

---

## 13.6 Empfehlung

### Was Agent 10 empfiehlt

**Konzept B als Hero, mit der Schrittlogik aus A und D als zweitem Abschnitt. E wird ein Abschnitt, sobald das Teilen geprüft ist. C lebt als Umschalter „Heft / Lernseite“ in Schritt 2.**

### Wo die Diskussion anders entschieden hat

| Punkt | Agent 10 | Diskussion (maßgeblich) | Folge für die Umsetzung |
|---|---|---|---|
| Headline-Antwort | „Passt.“ → „Fang mit einem Foto an.“, „Passt.“ als A/B-Kontrolle | Headline **bleibt** „Schularbeit am Freitag? Passt.“ (6 von 9). A/B-Test erst, wenn gemessen wird (GRW-04). TXT will „Fang heute an.“ testen | „Passt.“ bleibt. „Fang mit einem Foto an.“ ist ein Testkandidat neben „Fang heute an.“ (Kapitel 17) |
| Unterzeile | „Tipp auf ein Heft und schau, was Prepped daraus macht. Mit deinem Stoff geht's genauso.“ | Unterzeile **jetzt** ersetzen, Reihenfolge Termin → Stoff → Plan, Formulierung von TXT, ohne Bereitschafts-Aussage | siehe Hero-Texte unten |
| Füllerblau für „dein Stoff“ | eingesetzt (Konzept A, B) | neue Markenlinie und Füllerblau vorerst **nicht**; DES hält das für eine verpasste Chance | „aus deinem Heft“ mit Unterstreichung + Symbol markieren, in bestehenden Farben |
| Cookie-Hinweis | P0 (LP-01) | P1 (P1-4) | trotzdem in Woche 1: Aufwand S, laut LP und GRW Voraussetzung für jeden Hero-Test |
| Klasse im Hero (E) | nein, als Abschnitt 4 | Prepped unterscheidet sich beim Inhalt, nicht bei der Bedienung; Klasse als Pilot, Einzelweg zuerst | übereinstimmend |
| Drei Unterschiede | – | CEO-15: Klasse & Termin, Stoff deiner Lehrkraft, Probetest mit eurer Notenlogik; Entscheidung: „Stoff von dir, deiner Klasse oder deiner Lehrkraft“ | in Abschnitt 2–4 der Seite |

### Empfohlener Aufbau (B, angepasst an die Diskussion)

| # | Abschnitt | Inhalt | ersetzt heute |
|---|---|---|---|
| 1 | Hero „Tipp auf ein Heft“ | Headline-Frage, neue Unterzeile, 1 CTA, Beispielhefte mit 4 Schritten | Hero mit Schulsuche, Demo-Link, Quiz, Collage, Fächerband |
| 2 | Bis zum Termin | Datum wählen → Beispielplan; Checkliste; „ungefähr bereit“ (erst nach PA-021 als Aussage) | Video, Lern-Cockpit mit Rangliste, „Drei Schritte“ |
| 3 | Was falsch war, kommt wieder | Fehlerheft 1/3/7/14 + Tutor mit Tipps | Funktionen-Bento, Tutor-Nachtblock |
| 4 | Mit deiner Klasse | Gruppe, geteilter Stoff, Kalender; Lehrkräfte in Sie-Form | „Gemeinsam lernen“, „Für Schulen“ |
| 5 | Gratis, Plus und Eltern | zwei Spalten + drei Eltern-Sätze (unter 14, Werbung, Daten) | Preise |
| 6 | Fragen + Schluss | 5 FAQ, Schluss-CTA | FAQ, Ratgeber-Reihe, Schluss-Nachtblock |

### Hero-Texte

| Element | Text | Herkunft |
|---|---|---|
| Headline | **Schularbeit am Freitag? Passt.** | heute, bleibt (Diskussion 2a) |
| Unterzeile | **Trag den Termin ein und fotografier dein Heft. Prepped macht daraus Lernseite und Lernkarten und plant mit dir bis Freitag. Mit Plus auch Übungen und Probeschularbeit.** | [Synthese] aus TXT Alternative 1, CEO-03 und LP §1; Reihenfolge Termin → Stoff → Plan; ohne Bereitschafts-Aussage; nach dem 30.1. im Gratis-Plan wahr. Die Diskussion hat die Endfassung nicht wörtlich festgelegt |
| Beispiel-Einleitung | Tipp auf ein Heft und schau, was Prepped daraus macht. | LP |
| CTA | **Mein Heft hochladen** | LP |
| Vertrauenszeile | **Gratis bis 30. Jänner 2027, danach Gratis-Plan · Es startet kein Abo · Keine Werbung** | LP |
| Schritt-Etiketten | Dein Heft · Lernseite · Übung (mit Plus) · Probetest (mit Plus) | LP |
| Ende der Interaktion | Das war ein echtes Heft. Jetzt deins. | LP |
| Kleingedruckt | Unter 14? Fürs Bauen aus Fotos brauchen wir das OK deiner Eltern per Mail. | LP |

### Reihenfolge

1. **Sofort (S):** Cookie-Leiste an den Rand (PA-014), Hero auf einen CTA, Schulsuche raus (PA-031), falsche Aussagen korrigieren (PA-003), neue Unterzeile.
2. **Vor dem 30.1.2027 (M):** Konzept B mit **einem** Heft (Mathe), dann Bio und Englisch (PA-041). Vorher die drei Ergebnisse ehrlich prüfen.
3. **Danach:** Abschnitt 2 mit Datum (Konzept D), Abschnitt 4 Klasse (E) nach der Teilen-Prüfung (PA-039), Seite auf 6 Abschnitte (PA-043).
4. **Erst nach PA-019:** Lernkarten mit „Kann ich / Nochmal“ wieder zeigen.
5. **Erst mit Messung (PA-010):** Hero-Tests (Kapitel 17).

---

## 13.7 Markenkommunikations-Basis

Quelle: [LP §6](anhang/10-landingpage-konzepte.md), [TXT §4](anhang/06-ux-writing.md), abgeglichen mit der Diskussion.

### Markenkern in einem Satz

**Prepped macht aus deinem eigenen Unterrichtsstoff einen Plan bis zu deiner nächsten Schularbeit – und zeigt dir ehrlich, was noch fehlt.**

Kurzform für Kopfzeilen und Social: „Dein Heft. Bis Freitag.“ – nur, wenn der Kontext das Datum klar macht.

Einschränkungen aus der Diskussion:
- Die Arbeitshypothese „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ wird **nicht** übernommen. CPO, CEO und TXT: Sie beschreibt die Kategorie, „dein Stoff“ allein haben Knowunity und Gemini auch. TXT: Dreiklang mit dreimal „Dein“ ist ein KI-typisches Slogan-Muster, und „Deine Übungen“ ist im Gratis-Plan nach der Startphase nicht wahr ([TXT §3.1](anhang/06-ux-writing.md)).
- „zeigt dir, was noch fehlt“ hängt am Bereit-Wert. LERN: erst stark formulieren, wenn LERN-05 behoben ist.

### Drei Botschaften-Säulen mit Beweisen

| Säule | Botschaft | Beweise, die heute stimmen | Nicht als Beweis verwenden |
|---|---|---|---|
| **1 Dein Stoff** | Gelernt wird, was im Heft steht, nicht was irgendein Lehrbuch meint. | Upload von Foto/PDF/Word, auch Handschrift auf Foto (`lib/material.ts`); Lernseite mit „Das Wichtigste“ und Kurz-Check (`lib/ki-bau.ts`); echtes Beispielheft (nach PA-041) | „Tutor kennt dein Heft“; GoodNotes-Handschrift; PowerPoint-Grafiken |
| **2 Dein Termin** | Prepped weiß, wann's ernst wird, und plant rückwärts. | Prüfung mit Datum → Checkliste, Lernplan, ungefährer Bereit-Wert (gratis); Notenrechner mit LBVO-Hinweis; Probe-Matura im SRDP-Format (Plus); Lehrkraft liest den Schularbeitsplan per Foto ein | „Du weißt genau, ob du bereit bist“; „Note 1“ als Ergebnisversprechen; „auf allen Geräten“ |
| **3 Ehrlich und sicher** | Tipps statt Lösungen, keine Werbung, und unter 14 entscheiden die Eltern mit. | Tutor-Prompt gibt Tipps (`lib/tutor.ts`); Fehlerheft 1/3/7/14; Eltern-OK per Mail unter 14 mit Widerruf; keine Werbung, kein Datenverkauf, KI-Anbieter genannt; kein Abo in der Startphase | „Garantiert bessere Noten“; Nutzerzahlen; Schul-Logos; Zitate – gibt es nicht |

Optionaler Zusatz [bewusst entscheiden]: „Gebaut von einem Schüler aus Österreich“. Für Gleichaltrige glaubwürdig, für Eltern möglicherweise ein Fragezeichen. Höchstens einmal im Eltern-Abschnitt mit Link zu `/ueber-uns`, nicht im Hero.

### Tonalität

Prepped klingt wie jemand aus der Oberstufe, der gut erklären kann: direkt, ruhig, konkret, nie von oben herab. **Du** zu Schüler:innen, **Sie** zu Eltern und Lehrkräften (heute duzt `/fuer-schulen` Lehrkräfte, UXW-15). Österreichisches Schulvokabular: Schularbeit, Test, Matura, Hausübung, Jänner, Angabe, Zweier. Ein Gedanke pro Satz, Website höchstens 20 Wörter pro Satz. Zahlen nur, wenn gemessen. Plus-Funktionen immer mit „mit Plus“. Stakkato („X rein. Y raus.“) höchstens einmal pro Seite. „Ich“ spricht nur der Tutor. Die KI bekommt keinen Namen.

### Do / Don't

| Do | Don't | Warum |
|---|---|---|
| „Schularbeit am Freitag? Passt.“ + Unterzeile mit Termin, Stoff, Plan | „Revolutioniere dein Lernen mit KI.“ | Situation statt Floskel |
| „Prepped macht aus deinem Heft eine Lernseite mit Fragen.“ | „Dein smarter KI-Lernbegleiter.“ | „KI-Begleiter“ ist Kategorie, gratis bei Gemini/ChatGPT |
| „Was du falsch hattest, kommt nach ein paar Tagen wieder.“ (Fehlerheft) | „Was du nicht kannst, kommt öfter.“ (Lernkarten) | erste Aussage ist gebaut, zweite nicht |
| „Am Ende eine ungefähre Note von 1 bis 5. Mit Plus.“ | „Probetest: Sehr gut!“ | Note ist geschätzt und Plus |
| „Du siehst, was du schon kannst und was noch fehlt.“ (erst nach LERN-05) | „Kein Rätselraten mehr, ob du genug gelernt hast.“ | Bereit-Wert ist Schätzung |
| „Bringt dich drauf. Sagt's dir nicht vor.“ | „Hilft dir drauf.“ | übliche Wendung (TXT-017) |
| „Für Schularbeit, Test und Matura.“ | „Entfalte dein volles Potenzial.“ | konkret statt leer |
| „Fotografier dein Heft oder Arbeitsblatt.“ | „Lade deine Materialien in unsere Plattform.“ | Schülerwort statt Behördenwort |
| „Sie unterrichten? Geben Sie Ihrer Klasse Ihren Stoff frei.“ | „Lehrer:in? Gib deinen Stoff einfach frei.“ | Lehrkräfte siezen, wie in der App |
| „Gratis bis 30. Jänner 2027. Es startet kein Abo.“ | „Für immer kostenlos!“ / „Alles gratis“ ohne Datum | nach der Startphase sind Übungen und Probetest Plus |
| „passt“, „checken“, „draufkommen“ | „lit“, „no cap“, „Digga“ | Umgangssprache ja, künstlicher Slang nein |
| „Ein Heftfoto aus der Klasse – alle lernen damit.“ (erst nach Teilen-Prüfung) | „25 bereit für Freitag“ | keine Zahl ohne Daten |
| Zeitangaben erst nach Messung | „in 28 Sekunden“, „ca. 3 Minuten“ | nicht gemessen |
| KI als Werkzeug benennen | „Mia aus deiner Klasse“ | KI als Mitschülerin ist heikel bei Kindern (UXW-12) |

### Was die Marke behält und was nicht

| Element | Entscheidung | Quelle |
|---|---|---|
| Name „Prepped“ | behalten, nicht umbenennen | CEO-17, Diskussion 4.5 |
| Haken/Kästchen-Logo, Heftfoto-Motiv, Lime für Erfolg | behalten | DES §1.1, LP §8 |
| Website-Ton | behalten | TXT, Diskussion 4.5 |
| Neo-Brutalismus als Grundstil | vorerst behalten; ein Token-Set für Website und App, ein Primärknopf | Diskussion 2h, 3.4 |
| Füllerblau `#1D3F9E` und Linie „Heft, Haken, Füller“ | nach dem Pilot neu bewerten | Diskussion 2h; DES hält das für verpasst |
| Pastellfarben Sky/Peach/Lila, schiefe Drehungen, BETA-Abzeichen | weg | DES §8, UXW-13 |
