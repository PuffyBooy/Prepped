# 14 · Designvorschläge und Wireframes

Teil des Product Audits Prepped, Stand 16.12.2026
Zurück zur [Übersicht](README.md)

Grundlage: [DES §5–§6](anhang/04-design.md), [CPO §8–§9](anhang/01-cpo.md), [UX §4, §7](anhang/02-ux-research.md), [LP §2](anhang/10-landingpage-konzepte.md), [TXT §2.5, §4](anhang/06-ux-writing.md), [SCH §11](anhang/08-schueler-simulation.md), [ONB §7](anhang/03-onboarding.md), Entscheidungen der [Expertendiskussion](anhang/expertendiskussion.md).

**So ist jedes Kapitel aufgebaut:** Ist-Screenshot zum Vergleich (Dateinamen aus `shots/app/` bzw. `shots/web/`) → was heute falsch ist → Wireframe → was sich ändert → Korrekturen aus der Diskussion → Dateien → zugehörige ID der Master-Tabelle ([Kapitel 15](15-umsetzungsroadmap.md)). Wireframes sind ASCII-Skizzen der Fachberichte. Wo eine Skizze hier neu zusammengesetzt wurde, steht [Synthese]. Alle Bewertungen ohne Nutzertest; die KI lief als Mock, echte Inhalte und echte Bauzeiten sind nicht gesehen.

---

## Übersicht

| # | Screen | Ist-Screenshot | Quelle Wireframe | PA-ID | Priorität |
|---|---|---|---|---|---|
| 14.1 | Hero Desktop | `start-desk-fold.png` | DES 6.1, LP B | PA-031, PA-041 | P1 |
| 14.2 | Hero Handy | `start-handy-fold.png`, `s3-02-start-handy.png` | DES 6.2, LP B | PA-031, PA-014 | P1 |
| 14.3 | Heute – neu | `leer-heute.png`, `leer-heute-full.png`, `leer-heute-handy-full.png` | DES 6.3, UX §7, CPO 9.2 | PA-005 | **P0** |
| 14.4 | Heute – nach erster Seite | `s1-25-heute-nach-erster-seite.png` | ONB-16, UX-03, SCH-06 | PA-004 | **P0** |
| 14.5 | Heute – erfahren | `s6-11-heute-nach-woche-full.png` | DES 6.4, CPO 9.3, UX §7 | PA-026 | P1 |
| 14.6 | Upload | `s2-02-hochladen-formular-full.png`, `leer-hochladen-handy.png` | DES 6.5, UX A12 | PA-029, PA-001 | P1 / P0 |
| 14.7 | Ergebnis nach Generierung | `s2-07-bau-fertig-full.png`, `s1-20-erste-seite-fertig.png` | DES 6.6 | PA-004 | **P0** |
| 14.8 | Lernseite | `s6-04-lernseite-schueler-a.png`, `s1-21-lernseite-aus-heft.png` | DES 6.7 | PA-057, PA-040 | P2 / P1 |
| 14.9 | Navigation neu | `s4-menue-lernen.png`, `s4-menue-lernen-handy.png`, `s4-menue-konto.png` | CPO 9.2–9.4, UX-06 | PA-027 | P1 |
| 14.10 | Prüfungsseite als Zentrale | `s2-13-pruefung-detail.png`, `s2-19-pruefung-mit-themen.png` | CPO 9.5 | PA-025 | P1 |
| 14.11 | Übungen-Hub | `leer-uebungen-full.png`, `s2-16-uebungen-full.png` | UX A20, DES-09 | PA-027 | P1 |
| 14.12 | Cookie-Hinweis | `start-handy-fold.png`, `start-desk-fold.png`, `s3-01-start-handy-banner.png` | LP-01, DES-03, TXT-027 | PA-014 | P1 |
| 14.13 | Fehlerzustand KI | `s7-04-generierung-fehlgeschlagen.png`, `s7-06-tutor-ki-aus.png`, `s1-12-erste-seite-upload-fehler-ki-zustimmung.png` | DES-21, TXT-094, SCH-09 | PA-015, PA-001 | P1 / P0 |
| 14.14 | Design-Grundlagen (Tokens, Typo, Karten) | `leer-heute-full.png` vs. `start-desk-fold.png` | DES 5.1–5.5 | PA-036, PA-064 | P1 / P2 |

---

## 14.1 Hero – Desktop

**Ist:** `start-desk-fold.png`, `start-desk-full.png`
**Heute falsch [Beobachtung]:** 4 CTAs + Schulsuche + Mini-Quiz + Collage aus 5 schiefen Objekten (DES-13); 22 konkurrierende Elemente im ersten Bildschirm (ONB §2.2); Cookie-Hinweis liegt über dem Hero-CTA (LP-01); Unterzeile „Mach ein Foto vom Stoff …“ beschreibt die Kategorie und verspricht Gratis-„Übungen“ (CEO-03, TXT-002).

**Vorschlag DES (Wireframe 6.1)**
```
┌───────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped     Funktionen  Preise  Für Schulen  Ratgeber     Anmelden [Kostenlos starten]│
├───────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Schularbeit                         ┌───────────────┐                        │
│  am Freitag?                         │ ░ Karopapier ░ │   ──────►  ┌──────────────────┐ │
│  ▓Passt.▓ ✓                          │ Quadr. Gl.     │  (Pfeil    │ Lernseite        │ │
│                                      │ x²+px+q=0      │  animiert) │ Quadratische Gl. │ │
│  Fotografier dein Heft.              │ (Füllerblau,   │            │ ☑ Lösungsformel  │ │
│  Prepped macht daraus Lernseite,     │  echtes Foto)  │            │ ☑ Diskriminante  │ │
│  Karteikarten und einen Probetest –  └───────────────┘            │ ☐ Textaufgaben   │ │
│  aus genau deinem Stoff.                                           └──────────────────┘ │
│                                       „Foto rein. Lernseite raus.“ (Caveat, Füllerblau) │
│  [ Foto hochladen – gratis  → ]   Erst ansehen: Demo ohne Anmeldung              │
│                                                                               │
│  ✓ Gratis bis 30.1.2027   ✓ Keine App nötig   ✓ Für Unterstufe bis Matura      │
└───────────────────────────────────────────────────────────────────────────────┘
 Cookie-Hinweis: schmale Leiste am unteren Rand (max. 72 px hoch), 2 gleichwertige Knöpfe
```

**Was sich ändert:** 1 Primärknopf + 1 Textlink statt 4 CTAs + Schulsuche + Quiz; Collage → 2 gerade Objekte (Vorher → Nachher); Startphase vom Pill-Abzeichen in die Vertrauenszeile; Schulsuche in eine eigene Sektion „Ist deine Schule schon da?“.

**Korrekturen, die die Skizze braucht:**

| Stelle in der Skizze | Problem | Korrektur | Quelle |
|---|---|---|---|
| „Karteikarten und einen Probetest“ | Glossar sagt „Lernkarten“; Probetest ist Plus | „Lernseite und Lernkarten. Mit Plus auch Übungen und Probeschularbeit.“ | UXW-05, LP §1 |
| „Erst ansehen: Demo ohne Anmeldung“ | Demo-Hochladen führt heute auf 404 | Link erst, wenn die Demo ein Beispielblatt hat (PA-033); bis dahin „Erst ein Beispiel ansehen ↓“ | P0-7, LP Konzept A |
| „Für Unterstufe bis Matura“ | Unterstufe nur mit Eltern-OK, kein B2C-Ausbau unter 14 | „Kein Abo, keine Werbung“ | Diskussion 3.3, LP |
| Füllerblau, Caveat | neue Markenlinie vorerst nicht | bestehende Farben, „aus deinem Heft“ mit Unterstreichung + Symbol | Diskussion 2h |
| 2 Objekte statt 4 Stationen | LP: zeigt Termin und Probetest nicht → sieht aus wie jeder Zusammenfassungs-Dienst | Empfehlung: Konzept B mit 4 Schritten (Kapitel 13) | LP Widerspruch zu DES |

**Empfohlener Hero Desktop nach Diskussion [Synthese aus LP Konzept B + Diskussion 2a]**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Funktionen  Preise  Für Schulen  Ratgeber            Anmelden [Kostenlos starten] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                          Tipp auf ein Heft:                              │
│  Schularbeit                             [MATHE] [ BIO ] [ENGL]   ← echte Heftfotos     │
│  am Freitag?                             ┌─────────────────────────────────────────────┐ │
│  ▓Passt.▓ ✓                              │ ① Heft ② Lernseite ③ Übung+ ④ Probetest+    │ │
│                                          │─────────────────────────────────────────────│ │
│  Trag den Termin ein und fotografier     │ LERNSEITE · echtes Ergebnis · unbearbeitet  │ │
│  dein Heft. Prepped macht daraus         │ Quadratische Gleichungen                    │ │
│  Lernseite und Lernkarten und plant      │ D = b² − 4ac sagt dir …   ← steht so im Heft│ │
│  mit dir bis Freitag. Mit Plus auch      │ ┌ Kurz-Check: Was sagt D < 0? ┐ [Weiter →] │ │
│  Übungen und Probeschularbeit.           │ │ (A) (B) (C)                 │             │ │
│                                          │ └─────────────────────────────┘             │ │
│  [ Mein Heft hochladen  → ]              └─────────────────────────────────────────────┘ │
│  ✓ Gratis bis 30. Jänner 2027, danach Gratis-Plan  ✓ Es startet kein Abo  ✓ Keine Werbung │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ Cookies: Nötige halten dich angemeldet. Mehr erlauben?  [Nur nötige] [Erlauben] Details   │ ≤ 72 px
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Dateien:** `app/Landing.tsx` (Hero `:84–180`), `app/landing-texte.ts` (`held.*`), `app/landing.css`, neu `components/oeffentlich/BeispielHeft.tsx`, `components/CookieBanner.tsx`, `app/globals.css:1417`.
**IDs:** PA-031 (ein Weg, Unterzeile), PA-041 (echtes Beispiel), PA-003 (Texte), PA-014 (Cookie).

---

## 14.2 Hero – Handy

**Ist:** `start-handy-fold.png` (mit Cookie-Hinweis), `s3-02-start-handy.png` (lokal ohne Hinweis), `start-handy-full.png`
**Heute falsch [Beobachtung]:** Cookie-Hinweis verdeckt „Passt.“, Unterzeile und CTA; Seite ≈ 16,6 Bildschirme; „Probier's gleich“ erst bei ≈ 1.350 px; Schulsuche direkt unter dem CTA (ONB §2.3, SCH-11, SCH-14).

**Vorschlag DES (Wireframe 6.2)**
```
┌──────────────────────────────┐
│ [☑] prepped        [≡]      │
├──────────────────────────────┤
│ Schularbeit                  │
│ am Freitag?                  │
│ ▓Passt.▓ ✓                   │
│                              │
│ Fotografier dein Heft. Pre-  │
│ pped macht daraus Lernseite, │
│ Karten und Probetest.        │
│                              │
│ [  Foto hochladen – gratis ] │  ← volle Breite, 52 px
│   Demo ansehen ohne Konto    │
│                              │
│ ┌──────────┐   ┌───────────┐ │
│ │Heftfoto  │ → │Lernseite  │ │  ← 2 Mini-Objekte, gerade
│ │░░░░░░░░░ │   │☑ ☑ ☐      │ │
│ └──────────┘   └───────────┘ │
├──────────────────────────────┤
│ Cookies: Nur nötige | Alle ok│  ← 56 px Leiste, nicht Modal
└──────────────────────────────┘
```

**Empfohlen nach Diskussion [Synthese aus LP Konzept B Handy + Diskussion 2a]**
```
┌──────────────────────────────────┐
│ [☑] prepped           [≡]        │
├──────────────────────────────────┤
│ Schularbeit am Freitag?          │
│ ▓Passt.▓ ✓                       │
│ Trag den Termin ein, fotografier │
│ dein Heft. Prepped plant mit dir │
│ bis Freitag.                     │
│ [MATHE] [ BIO ] [ENGL]   ← Tabs  │
│ ┌──────────────────────────────┐ │
│ │①Heft ②Seite ③Übg+ ④Test+     │ │  ≈ 260 px hoch,
│ │ LERNSEITE · echtes Ergebnis  │ │  nicht intern scrollbar
│ │ D = b²−4ac sagt dir ...      │ │
│ │          [Zurück] [Weiter →] │ │
│ └──────────────────────────────┘ │
│ [    Mein Heft hochladen   → ]   │  klebt unten nach dem Hero
├──────────────────────────────────┤
│ Cookies … [Nur nötige][Erlauben] │  ≤ 120 px, Rand
└──────────────────────────────────┘
```

Die gekürzte Handy-Unterzeile ist eine Verdichtung [Synthese]; die Vollfassung steht in Kapitel 13. Ob CTA und Cookie-Leiste zusammen in den ersten Bildschirm des iPhone 13 passen, ist zu prüfen [Annahme].

**Dateien:** wie 14.1, dazu `components/oeffentlich/StartLeiste.tsx` (klebender CTA).
**IDs:** PA-031, PA-041, PA-014, PA-043 (Seite kürzen).

---

## 14.3 Heute – neue Nutzerin (Tag 1, nichts hochgeladen)

**Ist:** `leer-heute.png`, `leer-heute-full.png`, `leer-heute-handy-full.png`, `s2-01-heute-nach-spaeter.png`
**Heute falsch [Beobachtung]:** drei Onboarding-Systeme parallel (Willkommensfenster, „Erste Schritte 0 von 4“, Untertitel „Vier kurze Schritte“); die einzige lime hervorgehobene Karte ist **„Klasse beitreten – Code eingeben“**; „Mitschrift hochladen“ führt auf `/mitschriften` (nur Datei teilen, `components/ErsteSchritte.tsx:26`); Wochenziel 0/5 mit leeren Balken; auf dem Handy zuerst die Karte „Prepped als App“; 19 klickbare Ziele (Desktop). Quellen: UX-04, ONB-17/18, DES-06, UXW-02, CPO-05.

**Vorschlag DES (Wireframe 6.3)**
```
┌──────────────────────────────────────────────────────────┐
│ Heute  Lernen▾  [+ Hochladen]  Gruppen▾  Tutor     🔍 🔔 (LT)│
├──────────────────────────────────────────────────────────┤
│ Guten Abend, Leo.                                        │
│ Fang mit einer Seite aus deinem Heft an. Dauert 3 Minuten.│
│                                                          │
│ ┌────────────────────────────────────────────────────┐   │
│ │ ░░░░░░ Karopapier ░░░░░░  (Sticker, einziger)       │   │
│ │   [📷 Foto vom Heft]   [📄 Datei]   [Aa Text]        │   │
│ │   Zieh deine Datei hierher.                          │   │
│ │   Nur Schulstoff, keine Personenfotos.  ⓘ mehr       │   │
│ └────────────────────────────────────────────────────┘   │
│                                                          │
│ Danach kannst du                                         │
│  ☐ eine Prüfung eintragen       → zählt die Tage runter  │
│  ☐ deiner Klasse beitreten      → Code von der Lehrkraft │
│                                                          │
│ Frag den Tutor  [ z. B. „Erklär mir Brüche“        ] (→) │
└──────────────────────────────────────────────────────────┘
```

**Was sich ändert:** eine Aufgabe statt Dashboard. Weg: Wochenziel mit leeren Balken, Leerzustände „Als Nächstes“/„Weiterlernen“/„Üben“, Startphase-Pill, 12-Schritt-Tour. „Klasse beitreten“ wird zweite Zeile.

**Zwei Alternativen aus anderen Berichten:**

| Bericht | Hauptkarte | Unterschied |
|---|---|---|
| UX §7 Zustand 1 | „Mach ein Foto von deinem Heft …“ [📷 Foto machen] [📄 Datei wählen] · „Kein Heft da? Beispiel ansehen“ · Zeile „Prüfung schon bekannt? [Eintragen]“ · „Klasse beitreten“ nur mit Code ganz unten | **kein** Tutor-Feld, kein Wochenziel |
| CPO 9.2 | „Wann ist deine nächste Schularbeit oder dein nächster Test?“ [Datum wählen] [Fach] · „Noch keine? Dann fotografier, was ihr gerade macht.“ · „Erst schauen? → Beispiel ansehen“ | **Termin zuerst** (Variante C) |

Die Diskussion hat für den Erstweg „Aufgabe: Lernseite aus deinem Heft“ entschieden (P0-5) und den Termin in den Assistenten gelegt (3.2). DES und UX passen dazu, CPO 9.2 ist die Termin-Variante.

**Korrekturen:** „Dauert 3 Minuten“ widerspricht P0-3 (keine ungemessenen Zeiten) → „Dauert ein paar Minuten.“ „Lernen▾“ und „Gruppen▾“ in der Kopfzeile entfallen mit der neuen Navigation (14.9).

**Dateien:** `components/ErsteSchritte.tsx`, `components/ErsteSeiteStart.tsx`, `app/Heute.tsx`, `app/heute-texte.ts`, `lib/start.ts`, `components/Tour.tsx`.
**IDs:** PA-005 (P0), PA-030 (ein Onboarding, Tour 4 Schritte).

---

## 14.4 Heute – direkt nach der ersten Seite

**Ist:** `s1-25-heute-nach-erster-seite.png`, `s1-25-heute-nach-erster-seite-handy-full.png`
**Heute falsch [Beobachtung]:** Karte „Deine erste Seite … In ein paar Minuten hast du deine erste Lernseite · Weitermachen“ bleibt stehen, obwohl die Seite fertig ist; „Erste Übung machen“ bleibt offen, obwohl der Kurz-Check beantwortet ist; „Weiterlernen – Noch nichts angefangen“, weil `zuletztGelernt` nur `seitenaufruf` liest und Vorschauseiten keinen Eintrag erzeugen; „Bereit für die Tests 0 %“; kein Link zur eigenen Seite. Positiv: „Nächste Prüfung: Test in Biologie. Morgen.“ + Countdown (UX-03, ONB-16, GRW-11, SCH-06).

**Vorschlag [Synthese aus ONB-16, UX-03, SCH-06 und SCH §11 Punkt 4]**
```
┌──────────────────────────────────────────────────────────┐
│ Heute  Prüfungen  [+ Neu]  Tutor                  🔍 🔔 (LT)│
├──────────────────────────────────────────────────────────┤
│ Nächste Prüfung: Test in Biologie. Morgen.               │
│                                                          │
│ ┌──────────────────────── Sticker ───────────────────┐   │
│ │ ✓ Deine Seite „Zelle“ ist fertig.                   │   │
│ │ Dein Plan für heute Abend:                          │   │
│ │  ① Lernseite lesen                                  │   │
│ │  ② Lernkarten durchgehen                            │   │
│ │  ③ Kurz-Check: 5 Fragen                             │   │
│ │ [ Los → ]                     Lernseite öffnen      │   │
│ └────────────────────────────────────────────────────┘   │
│                                                          │
│ + Noch etwas für diesen Test? Foto hochladen             │
└──────────────────────────────────────────────────────────┘
```

Minutenangaben je Schritt (SCH schlägt „5 min / 5 min / 15 min“ vor) erst, wenn gemessen. „Übungen mit Lösungsweg“ nur mit Plus nach dem 30.1. Erledigte Onboarding-Karten verschwinden.

**Dateien:** `app/Heute.tsx`, `lib/start.ts` (`zuletztGelernt` auch aus `/hochladen/vorschau`), `lib/erste-seite.ts`, `components/ErsteSchritte.tsx`.
**IDs:** PA-004 (P0).

---

## 14.5 Heute – erfahrener Nutzer (Prüfung in 3 Tagen)

**Ist:** `s6-11-heute-nach-woche-full.png`, `s6-11-heute-nach-woche-handy-full.png`, `s2-14-heute-mit-pruefung-full.png`
**Heute falsch [Beobachtung]:** 11–12 Blöcke, ≈ 30 Ziele, fünf konkurrierende „Was jetzt?“-Antworten; Tagesziel und Serie neben dem Wochenziel; Tagesziel zählt leere Antworten (DES-05, UX-11, CPO-05, LERN-14, LERN-17). Positiv: Rückkehr-Begrüßung „Zuletzt am 9.12. …“, Kurz-Revanche, Zeit-Plan 10/25/60 (GRW §6).

**Vorschlag DES (Wireframe 6.4)**
```
┌──────────────────────────────────────────────────────────┐
│ Willkommen zurück, Anna.                                  │
│                                                          │
│ ┌──────────────────────────── Sticker ───────────────┐   │
│ │ 3 Tage bis Test Funktionen (Mathe, Fr 19.12.)       │   │
│ │ ███████████░░░░░  62 % bereit · 5 von 8 abgehakt     │   │
│ │ Als Nächstes: Lernkarten Kohlenwasserstoffe · 8 Min  │   │
│ │ [ Los geht's → ]                  Plan ansehen       │   │
│ └────────────────────────────────────────────────────┘   │
│                                                          │
│ Dein Plan heute  ( 10 · [25] · 60 Min )                   │
│  ☑ Mathe · 1 Fehler wiederholen            2 Min          │
│  ☐ Chemie · Lernkarten                     8 Min          │
│  ☐ Mathe · Lernseite „Lineare Funktionen“ 10 Min          │
│  ☐ Mathe · Abschluss-Check                  5 Min          │
│                                                          │
│ Diese Woche  ✓ ✓ · · · · ·   2 von 5 Lerntagen            │
│                                                          │
│ Weiterlernen                                Alle Fächer → │
│  ∫ Integralrechnung — weiter bei Übungen                  │
│  ∫ Flächen unter Kurven — weiter bei Lineare Funktionen   │
│                                                          │
│ Frag den Tutor [                                   ] (→) │
└──────────────────────────────────────────────────────────┘
```

**Was sich ändert:** ein Sticker mit der nächsten Aktion, eine Plan-Liste, Weiterlernen. Weg oder verschoben: Kurz-Revanche (wird Plan-Punkt 1), „Bereit für die Tests“ (im Sticker), Üben-Spalte (→ Lernen), „Neu bei Prepped“ (→ Glocke), Tagesziel-Ring (doppelt zum Wochenziel), Tutor-Chips (max. 2).

**Gleiche Richtung in anderen Berichten:** CPO 9.3 nennt 5 Module (nächste Prüfung mit Bereit-Wert, Zeit-Plan, Weiterlernen, Wochenziel, Tutor-Eingabe). UX §7 Zustand 3 will den Tutor als schwebenden Knopf statt Eingabeblock. LERN-17: drei Zonen, ein Knopf „Jetzt lernen · 25 Min“.

**Korrektur:** „62 % bereit“ ist heute irreführend: Anschauen zählt bis 20 %, es gilt der Bestwert, Vergessen kommt nicht vor (LERN-05, `lib/wissenslandkarte.ts:47–58`, `lib/bereit-tests.ts:8–19`). Bis PA-021 umgesetzt ist, statt Prozent eine Stufe in Worten mit nächstem Schritt (LERN-05).

**Dateien:** `app/page.tsx` bzw. Heute-Route, `app/heute-dran.css`, `components/MeinLernplan.tsx`, `components/TageszielRing.tsx`, `lib/start.ts`, `lib/dranbleiben.ts`.
**IDs:** PA-026, PA-019 (Tagesziel/Serie weg), PA-021.

---

## 14.6 Upload-Screen

**Ist:** `s2-02-hochladen-formular-full.png`, `leer-hochladen-full.png`, `leer-hochladen-handy.png`, `leer-hochladen-handy-full.png`, Assistent `s1-11-erste-seite-stoff.png`
**Heute falsch [Beobachtung]:** Auf dem Handy ist im ersten Bildschirm **kein** Upload-Element; das Hauptelement „Dateien wählen“ ist ein kleiner grauer Knopf mitten im Formular; 8–11 Steuerelemente; zwei Haken sagen dasselbe („eigene Unterlagen“); Plus-Abzeichen mitten im Formular; „Wofür baust du?“ und „Wofür?“ heißen fast gleich; Einwilligungsfehler ohne Rückweg (UX A12, DES-02, SCH-17, GRW-02).

**Vorschlag DES (Wireframe 6.5)**
```
┌──────────────────────────────────────────────────────────┐
│ Lernseite bauen                                           │
│ Aus deinem Heft wird eine Lernseite mit Karten & Übungen. │
│                                                          │
│ ┌────────────────────────────────────────────────────┐   │
│ │ ░░░ Karopapier ░░░                                  │   │
│ │      [ 📷 Fotos aufnehmen ]   [ Dateien wählen ]     │   │
│ │      oder hierher ziehen · Fotos, PDF, Word, PPT     │   │
│ └────────────────────────────────────────────────────┘   │
│  ┌─────┐ ┌─────┐ ┌─────┐  + (Vorschau-Daumen, Füllerblau-  │
│  │ S.1 │ │ S.2 │ │ S.3 │     Rahmen = „dein Stoff“)        │
│  └─────┘ └─────┘ └─────┘                                  │
│                                                          │
│ Fach      [ KI erkennt es automatisch ▾ ]                 │
│ Für       [ Keine Prüfung ▾ ]   (oder Test Fr 19.12.)     │
│ ▸ Mehr Optionen (Hinweis für die KI, ohne Rückfragen,     │
│   Text einfügen, für Gruppe bauen)                        │
│                                                          │
│ ☐ Das ist mein Schulstoff, keine Fotos von Personen. ⓘ    │
│ [ Lernseite bauen → ]            1 von 20 Stapeln im Dez. │
└──────────────────────────────────────────────────────────┘
```

**Handy:** Drop-Bereich wird zu zwei großen Knöpfen direkt unter dem Titel. „Bevor du hochlädst“ wird ein ⓘ neben der Pflicht-Checkbox; die doppelte Checkbox entfällt. „Zuletzt“ wandert nach „Mein Stoff“.

**Was fehlt in der Skizze und dazugehört [Synthese aus P0-1, SCH-01, SCH-17, CPO-11]:**

```
│ ┌ Einmalig: Deine Fotos gehen an eine KI ─────────────┐   │
│ │ (Claude von Anthropic, USA). Nur Schulstoff.        │   │
│ │ Die KI kann Fehler machen.  ▸ Alles lesen           │   │
│ │ [ Einverstanden ]                                   │   │
│ └─────────────────────────────────────────────────────┘   │  ← nur, solange keine
│                                                          │     Einwilligung vorliegt
│ Nur du siehst das.                                        │  ← SCH-17
│ ▸ Nur eine Datei an die Lehrkraft schicken (ohne Lernseite)│  ← ersetzt /mitschriften (CPO-11)
```

**Korrekturen:** Untertitel „mit Karten & Übungen“ → „mit Lernkarten. Mit Plus auch Übungen.“ (Glossar, LP §1). „1 von 20 Stapeln im Dez.“: „Stapel“ ist ein internes Wort; Website nennt 3, App 20 (SCH-15, GRW-07) → eine Zahl aus `lib/plaene-katalog.ts`, Wort „Uploads“. Fach-Liste vollständig mit „Anderes Fach“ (PA-011).

**Dateien:** `components/StoffHochladen.tsx`, `app/hochladen/page.tsx`, `app/hochladen/texte.ts`, `app/mobil-*.css`, `lib/einwilligung.ts`, `app/mitschriften/*`.
**IDs:** PA-029, PA-001, PA-028, PA-011.

---

## 14.7 Ergebnis-Screen nach der Generierung (fehlt heute)

**Ist:** `s2-07-bau-fertig-full.png` (Listeneintrag „Lineare Funktionen · ✓ fertig“ unter dem Formular), `s1-20-erste-seite-fertig.png` (Lime-Kasten mit drei gleichrangigen Knöpfen: „Seite ansehen“, „Zur Startseite“, „Noch eine“), `s1-19-erste-seite-bau-1…3.png`
**Heute falsch:** Der wichtigste Moment hat keinen eigenen Screen (DES-01). „Zur Startseite“ ist gleich laut wie „Seite ansehen“ (UX-26).

**Vorschlag DES (Wireframe 6.6)**
```
┌──────────────────────────────────────────────────────────┐
│                        ✓  (Lime-Haken, animiert)          │
│              Fertig. Aus 3 Fotos wurden:                  │
│                                                          │
│  ┌─────────────────┐ ┌───────────────┐ ┌───────────────┐  │
│  │ Lernseite       │ │ 14 Lernkarten │ │ 12 Übungen    │  │
│  │ Lineare Funkt.  │ │ ┌──────────┐  │ │ + Probetest   │  │
│  │ 4 Abschnitte    │ │ │Was ist k?│  │ │ 20 Min · Note │  │
│  │ ~6 Min lesen    │ │ └──────────┘  │ │               │  │
│  └─────────────────┘ └───────────────┘ └───────────────┘  │
│                                                          │
│  „Aus deinem Heft“: S.1 S.2 S.3  (Füllerblau, klickbar)   │
│                                                          │
│  [ Lernseite öffnen → ]       Erst Karten üben            │
│                                                          │
│  ⓘ Von einer KI erstellt. Vergleich mit deinem Heft –     │
│    Fehler? Direkt auf der Seite melden.                   │
│  ☐ Zur Prüfung „Test Funktionen“ hinzufügen               │
└──────────────────────────────────────────────────────────┘
```

**Was sich ändert:** ein eigener Screen, drei Objekte, **ein** Primärknopf, Haken-Animation, KI-Hinweis mit Melden-Weg, Zuordnung zur Prüfung.

**Korrekturen:**

| Stelle | Problem | Korrektur |
|---|---|---|
| „12 Übungen + Probetest“ | nach dem 30.1. im Gratis-Plan nicht gebaut (`lib/stoff-bau.ts:121`) | dritte Karte nur mit Plus; Gratis: Karte „Übungen mit Plus“ als ehrlicher Hinweis oder weglassen |
| „~6 Min lesen“ | Lesezeit ist berechenbar, aber nicht gemessen | darf bleiben, wenn aus der Wortzahl berechnet |
| „Fertig.“ | Seiten werden nacheinander gebaut; Lernkarten kommen später als die Stoff-Seite (`lib/stoff-bau.ts` `seitenBauen`) | Karten, die noch bauen, als „entsteht gerade“ zeigen |
| Füllerblau | vorerst nicht | Unterstreichung + Symbol |

Mit Variante D (Kapitel 12) steht vor diesem Screen der Blitz-Check; der Ergebnis-Screen kommt dann als Mail/Heute-Karte, wenn die große Seite fertig ist.

**Dateien:** `components/StoffHochladen.tsx`, `components/ErsteSeiteStart.tsx`, `components/StoffBauKarten.tsx`, `app/erste-seite/Assistent.tsx`, `components/wow/haken.css`.
**IDs:** PA-004 (P0, inkl. DES-01, UX-26).

---

## 14.8 Lernseite

**Ist:** `s6-04-lernseite-schueler-a.png`, `s6-05-lernseite-beantwortet.png`, `s1-21-lernseite-aus-heft.png`, `s8-04-bio-lernseite-handy.png`
**Bewertung [Beobachtung]:** Laut DES schon der beste Screen der App, behalten. Probleme: Feedback-Pille, Tutor-Pille und mobile Feedback-Blase überlagern Inhalt; ein Tooltip verdeckt den Titel (DES-11, `s8-04-bio-lernseite-handy.png`); am Ende der Seite keine nächste Aktion (UX-27, `s1-21-…`); richtige Antwort nur als blassgrüner Rahmen (DES-12, `s1-23-kurz-check-ausgewertet.png`).

**Vorschlag DES (Wireframe 6.7)**
```
┌───────────────────────────────────────────────────────────────────┐
│ ← Mathematik / Integralrechnung    [Lesen] Karten  Üben  Probetest │
├───────────────────────────────────────────────────────────────────┤
│ Integralrechnung: vom Ableiten zurück            ┌──────────────┐  │
│ 4 Min · 10 Abschnitte · aus deinem Heft S.1–3    │ Deine Liste  │  │
│                                                  │ 3 / 10  ███░ │  │
│ 01 ☐ Stammfunktion                               │ ☑ Stammfkt.  │  │
│    Eine Funktion F heißt … (18 px, 680 px Spalte)│ ☑ Best. Int. │  │
│    ┌ Merke ─────────────────────────┐            │ ☐ Fläche …   │  │
│    │ ∫ f(x)dx = F(b) − F(a)          │            │ …            │  │
│    └────────────────────────────────┘            └──────────────┘  │
│    „Heft S.2: ‚Konstante c nicht vergessen!!‘“   (Caveat, Füllerblau)│
│    [ ✓ Verstanden – abhaken ]                                      │
│                                                                   │
│ 02 ☐ Bestimmtes Integral …                                        │
│                                                     (Tutor ◎)      │
└───────────────────────────────────────────────────────────────────┘
```

**Was sich ändert:** Abhaken pro Abschnitt als sichtbarer Knopf; Zitat aus dem eigenen Heft (USP sichtbar); Werkzeuge „Fehler melden / Vorlesen / Merken“ in ein ⋯-Menü; nur ein schwebender Knopf (Tutor); kein Feedback-Pill; kein Tooltip über dem Titel.

**Ergänzungen aus anderen Berichten:**

| Ergänzung | Quelle |
|---|---|
| Abschlusskasten am Seitenende: „Weiter: Lernkarten / Übungen / Checkliste“ | UX-27 |
| Haken-Animation bei richtiger Antwort (`components/wow/haken.css` wiederverwenden) | DES-12 |
| Achtung-Kasten „Im Heft steht … richtig ist …“ und Info-Kasten „Ergänzt“, wenn die KI etwas hinzufügt | LERN-08 (Bau-Prompt, PA-022) |
| Hinweis „Foto 2 neu aufnehmen“, wenn etwas unleserlich war, dauerhaft auf der Seite | LERN-16 |
| Erst Hinweis + „Nochmal probieren“, Lösung nach dem 2. Fehler | LERN-11 (P2) |

**Korrektur:** „Abhaken = Verstanden“ darf nicht in den Bereit-Wert als Können einfließen (LERN-05). Füllerblau/Caveat vorerst nicht (Diskussion 2h).

**Dateien:** `components/lernseite/*`, `components/bloecke/BloeckeAnzeige.tsx`, `components/FeedbackKnopf.tsx`, `components/TutorSeitenchat.tsx`, `app/mobil-schwebend.css`, `components/SeitenHinweis.tsx`.
**IDs:** PA-040 (schwebende Elemente), PA-057 (Seitenende), PA-058 (Antwort-Feedback), PA-022 (Prompt).

---

## 14.9 Navigation neu

**Ist:** `s4-menue-lernen.png`, `s4-menue-lernen-handy.png`, `s4-menue-gruppen.png`, `s4-menue-konto.png`
**Heute [Beobachtung, rundgang.md §1.1]:**

```
Desktop:  Heute · Lernen ▾ · [+ Hochladen] · Gruppen ▾ · Tutor · Suche · 🔔 · ◐ · Konto ▾
Lernen ▾: Alle Fächer · Prüfungen & Kalender · Abgaben · Übungen · Fehlerheft · Matura ·
          Probeschularbeit · Notenrechner · Dranbleiben · Formelsammlung · Merkzettel · Mein Stoff
Gruppen ▾: Meine Gruppen · Gruppe gründen · Mit Code beitreten · (Meine Klasse) · Meine Kurse · (Frage an die Lehrkraft)
Konto ▾:  Mein Konto · Meine Chats · Merkzettel · Freunde einladen · Mitgliedschaft · Einstellungen · Hilfe · Darstellung · Abmelden
Handy:    Heute · Lernen · (+) · Gruppen · Tutor
```

Probleme: 12 gleichrangige Punkte unter „Lernen“, „Mein Stoff“ an letzter Stelle, Merkzettel doppelt, Abgaben für Selbstlernende sichtbar, ≈ 30 Menüziele (UX-06, CPO-04, CEO-10, UXW-17, SCH-13, DES-10).

**Entscheidung der Diskussion (3.1):** Ziel-Navigation **Heute · Prüfungen · Fächer · + Neu · Tutor**. Untermenü höchstens 5 Einträge. „Dein Stoff“ fasst Mein Stoff und Fächer zusammen. Gruppen-Pass und Fehlerheft bleiben sichtbar. Spezialwerkzeuge (Simulationen, SQL/ER/Code, Karte, Begriffsnetz, Avatar, Podcast-Werbung, Challenges, Lernräume) auf Schalter-Stufe „schule“ oder „tester“; der Code bleibt.

**Kopfzeile – neue Nutzer:innen (Tag 1–7, oder < 1 Prüfung und < 1 Lernseite) [Darstellung von CPO 9.2]**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped    Heute   Prüfungen   [ + Neu ]   Tutor          🔍  🔔  (LT)▾ │
└──────────────────────────────────────────────────────────────────────────┘
Handy unten:
┌──────────────────────────────────┐
│  Heute   Prüfungen   (+)   Tutor │
└──────────────────────────────────┘
```

**Kopfzeile – erfahrene Nutzer:innen (ab 1 Prüfung oder 2 Lernseiten) [Darstellung von CPO 9.3]**
```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ [☑] prepped   Heute  Prüfungen  Fächer  [ + Neu ]  Tutor  (Gruppen)   🔍  🔔  (LT)▾ │
└──────────────────────────────────────────────────────────────────────────────────┘
                                         „Gruppen“ erst ab ≥ 1 Gruppe/Klasse
Handy unten [Synthese, CPO nennt für Erfahrene keine Handy-Leiste]:
┌──────────────────────────────────────────┐
│  Heute  Prüfungen  (+)  Fächer   Tutor   │
└──────────────────────────────────────────┘
```

**Blatt „+ Neu“ [Darstellung von CPO 9.2/9.3]**
```
┌──────────────────────────────────┐
│ Was möchtest du anlegen?         │
│                                  │
│ [ 📅 Prüfung eintragen        → ]│  Fach, Art, Datum – Themen danach
│ [ 📷 Stoff hochladen          → ]│  für mich · für Gruppe · nur Datei teilen
│ [ ✏️ Übungsset                → ]│  (für Erfahrene)
└──────────────────────────────────┘
```

**Was wohin wandert (CPO 9.3)**

| Ort | Inhalt | ersetzt |
|---|---|---|
| Heute | 5 Module (14.5) | 12 Module |
| Prüfungen | Liste nach Datum; je Prüfung Checkliste (serverseitig), Lernplan, Üben für diese Prüfung, Probeschularbeit, Notenrechner, „Mit Klasse teilen“, nach dem Termin „Wie lief's?“ | Prüfungen, Dranbleiben, Probeschularbeit, Notenrechner, Übungsset-Einstieg |
| Fächer („Dein Stoff“) | Fach → Themen (eigene + geteilte + Lehrkraft) → Thema: Lernseite · Lernkarten · Üben · Erklär's mir zurück · Wissenslandkarte · Formelsammlung (Mathe) · Vokabeln (Sprachen) · Matura (ab Maturajahrgang) | Alle Fächer, Mein Stoff, Formelsammlung, Wissenslandkarte, Matura, Simulationen, Schritte |
| + Neu | Prüfung eintragen · Stoff hochladen · Übungsset | Hochladen, Mitschriften, Gruppen-Upload, Übungsset |
| Tutor | Chats darin | „Meine Chats“ im Konto |
| Gruppen (progressiv) | Klassen und Gruppen, Kalender, Abgaben (nur mit Lehrkraft), Kurse, Frage an Lehrkraft | Gruppen ▾, Abgaben, Kurse |
| Konto | Profil, Mitgliedschaft, Einstellungen, Hilfe, Freunde einladen (erst mit Bezahlen) | 7 Einträge inkl. Dublette |
| Fehlerheft | kein eigener Menüpunkt bei CPO; erscheint im Zeit-Plan („2 Fehler fällig“) und im Fach | – |

**Progressive Disclosure (CPO 9.4):** erste Prüfung → Bereit-Wert, Lernplan, Probeschularbeit · erste Lernseite → „Fächer“ in der Navigation, Lernkarten-Wiederholung im Plan · erste falsche Antwort → Fehler-Schritt im Plan · Klasse/Gruppe → „Gruppen“, Klassen-Puls ab 5 · Maturajahrgang → Matura · 3 Lerntage → Wochenziel · auf Wunsch „Mehr Werkzeuge“ → Simulationen, Lernräume, Challenges, Podcast. Die Suche (Strg K) bleibt vollständig (ONB Hypothese 7).

**Abweichungen zwischen den Berichten:**
- UX-06 will im Lernen-Menü: Mein Stoff · Prüfungen · Üben · Fehlerheft · Formelsammlung.
- CEO-10: Prüfungen · Fächer · Üben · Matura (saisonal) · Mein Stoff. Die Diskussion übernimmt CEOs Fünferliste für das Untermenü.
- Diskussion: Fehlerheft bleibt **sichtbar** (anders als CPO 9.3, wo es nur kontextuell erscheint).

**Dateien:** `lib/navigation.ts`, `components/Kopfzeile.tsx`, `components/nav/UntenLeiste.tsx`, `components/nav/*`, `lib/funktion-pfade.ts`, `lib/schalter.ts`.
**ID:** PA-027.

---

## 14.10 Prüfungsseite als Zentrale

**Ist:** `s2-13-pruefung-detail.png`, `s2-19-pruefung-mit-themen-full.png`, `s2-21-dranbleiben-full.png`, `s2-22-probeschularbeit-pruefung-gewaehlt.png`
**Heute falsch:** Lernplan, Probeschularbeit, Übungsset und Notenrechner liegen über vier Menüpunkte verteilt; drei Planer (`lib/lernplan.ts`, `lib/dranbleiben.ts`, `lib/zeit-plan.ts`); Checkliste nur im Browser (CPO-08, LERN-13, CPO-06, UX-13).

**Vorschlag CPO (Layout 9.5)**
```
┌───────────────────────────────────────────────────────────────┐
│ Mathe-Schularbeit · Fr 23.1. · in 9 Tagen       [Ändern]      │
│ ███████████░░░░░░░  62 % bereit   „2 Themen noch nie geübt“   │
├───────────────────────────────────────────────────────────────┤
│ HEUTE DRAN (aus dem Lernplan)                                 │
│ ☐ Diskriminante – Lernseite lesen (4 min)          [Los]      │
│ ☐ 8 Übungen Lösungsformel (10 min)                 [Los]      │
├───────────────────────────────────────────────────────────────┤
│ WAS KOMMT DRAN (Checkliste, auf allen Geräten)     3 von 5    │
│ ✓ Lösungsformel  ✓ Diskriminante  ☐ Textaufgaben  …           │
│ [+ Stoff dazu hochladen]                                       │
├───────────────────────────────────────────────────────────────┤
│ [Üben für diese Prüfung]   [Probeschularbeit 50 min]          │
│ Was brauche ich für einen Zweier?  → 3 von 4 Punkten im Schnitt│
├───────────────────────────────────────────────────────────────┤
│ 4 aus deiner Klasse schreiben auch am 23.1. [Stoff teilen]    │
└───────────────────────────────────────────────────────────────┘
```

**Voraussetzungen, bevor die Skizze wahr ist:** „auf allen Geräten“ erst mit serverseitiger Checkliste (PA-012); „62 % bereit“ erst nach PA-021; „4 aus deiner Klasse“ erst nach Klassen-Prüfung (PA-039) – sonst zeigt die Seite Versprechen, die der Code nicht hält. Nach dem Termin: „Wie ist's gelaufen? (1–5, freiwillig)“ (PA-034, CEO-06). Ein Plan statt drei: täglich neu + fällig gemischt, Vortag Probeschularbeit (LERN-13).

**Dateien:** `app/pruefungen/[id]`, `app/uebungen/dranbleiben`, `app/uebungen/probeschularbeit`, `app/notenrechner`, `components/PrepListe.tsx`, `lib/lernplan.ts`, `lib/zeit-plan.ts`, `lib/dranbleiben.ts`.
**IDs:** PA-025, PA-012, PA-034.

---

## 14.11 Übungen-Hub

**Ist:** `leer-uebungen-full.png`, `leer-uebungen-handy-full.png`, `s2-16-uebungen-full.png`
**Heute falsch:** 11–12 gleichrangige Kacheln, 7–8× BETA („BETA – Du bist Tester: Du siehst neue Funktionen zuerst.“), 3–4× Plus, „Erklär's mir zurück“ doppelt (Kachel + Kasten „Mia aus deiner Klasse (die KI)“) (DES-09, UX-16, UXW-13, UXW-12, SCH-13).

**Vorschlag [Darstellung von UX A20 und DES-09]**
```
┌──────────────────────────────────────────────────────────┐
│ Üben                                                      │
│                                                          │
│ Deine Übungssets                                          │
│  Noch keine – bau dein erstes aus deinem Stoff.          │
│ [ Neues Übungsset → ]                                     │
│                                                          │
│ Vor der Prüfung                                           │
│  ▸ Probeschularbeit                              Plus     │
│  ▸ Fehlerheft                         2 fällig            │
│  ▸ Matura   (nur ab Maturajahrgang)              Plus     │
│                                                          │
│ ▸ Weitere Werkzeuge  (Neu)                                │
│   Schritt für Schritt · Erklär's mir zurück ·            │
│   Notenrechner · Simulationen · Wissenslandkarte         │
└──────────────────────────────────────────────────────────┘
```

Liste statt Kachelraster, sobald mehr als 4 gleichartige Dinge da sind (DES-Kartenregel 5). BETA-Abzeichen → einmal „Neu“ im Aufklapper (Diskussion 4.3). Wissenslandkarte ist laut DES-22 und UX-17 heute kein Netz → verstecken, bis sie eines ist.

**Dateien:** `app/uebungen/page.tsx`, `app/uebungen/texte.tsx`, `components/ueben/ueben.css`, `components/BetaAbzeichen.tsx`, `lib/schalter.ts`.
**IDs:** PA-027, PA-063, PA-065, PA-003 (Mia).

---

## 14.12 Cookie-Hinweis

**Ist:** `start-handy-fold.png` (verdeckt ≈ 50–60 % des ersten Bildschirms inkl. „Passt.“, Unterzeile, CTA), `start-desk-fold.png` (unten links, über dem Hero-CTA), `s3-01-start-handy-banner.png`, `registrieren-handy-fold.png`, `preise-handy-fold.png`, `funktionen-handy-fold.png`, `demo-handy-fold.png`
**Heute falsch:** 58 Wörter Kurztext (`lib/texte/rahmen.ts:46`); Kurztext verschweigt die Sitzungsaufzeichnung, die der Detailtext nennt; „Außerdem lädt Prepped schneller“ ist unklar; „Unter 14?“ als erste Altersfrage, bevor man weiß, was Prepped ist; Position `bottom: calc(76px + …)` (`app/globals.css:1417`). 6 Berichte haben es gefunden (Diskussion 2.1 Nr. 6).

**Vorschlag [Synthese aus LP-01, DES-03, DES 6.2, TXT-027]**

Desktop – Leiste am unteren Rand, ≤ 72 px:
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Nötige Cookies halten dich angemeldet. Erlaubst du mehr, sehen wir, welche Seiten        │
│ genutzt werden (auch als Aufzeichnung, Eingaben verdeckt).    [Nur nötige] [Erlauben] Details │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

Handy – Leiste am unteren Rand, ≤ 120 px (LP) bzw. ≈ 56 px (DES), nie über CTA oder Unterzeile:
```
┌──────────────────────────────────┐
│ … Hero bleibt frei sichtbar …    │
├──────────────────────────────────┤
│ Nötige Cookies halten dich ange- │
│ meldet. Mehr erlauben? Details   │
│ [ Nur nötige ]  [ Erlauben ]     │  ← zwei gleich große Knöpfe
└──────────────────────────────────┘
```

| Regel | Quelle |
|---|---|
| Zwei gleich große Knöpfe; „Auswählen/Details“ als Link | DES-03, LP-01 |
| Kurztext nennt die Aufzeichnung | TXT-027, UXW-11 |
| Kein „Unter 14?“ im Banner; die Altersfrage gehört in den Einverständnis-Screen vor dem ersten Foto | ONB §5 |
| Nie Modal, nie über dem Hero-CTA | LP §2 |

Offener Konflikt: TXT-027 behält „Unter 14? Bitte ‚Nur nötige'.“ im Kurztext, ONB will den Satz aus dem Banner nehmen. Die Rechtsfrage, ob der Hinweis dort nötig ist, ist nicht geprüft → mit dem Datenschutz-Check entscheiden (Kapitel 16).

**Dateien:** `components/CookieBanner.tsx`, `app/globals.css:1410–1417`, `lib/texte/rahmen.ts`.
**ID:** PA-014.

---

## 14.13 Fehlerzustand KI

**Ist:** `s7-04-generierung-fehlgeschlagen.png` und `-handy.png` („Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)“ nach **6 min 40 s** [gem.], nur „Alle übrigen verwerfen“), `s7-05-heute-nach-fehler.png`, `s7-06-tutor-ki-aus.png` (fehlgeschlagene Frage zählt: „heute noch 49 von 50“), `s7-07-uebungsset-ki-aus.png`, `s7-03-unleserlich-ende.png`; Einwilligungs-Sperre `s1-12-erste-seite-upload-fehler-ki-zustimmung.png`.
**Ursache der Wartezeit:** 3 Versuche mit Pausen 1/5/15 min (`lib/jobs.ts` `PAUSEN_MS`) (ONB §4.4).

**Regel für jede Fehlermeldung (TXT-Leitfaden §6):** (1) Was ist passiert, ohne Schuld beim Nutzer und ohne Technik. (2) Was ist mit meinem Zeug und meinem Kontingent. (3) Was jetzt: ein Knopf.

**Vorschlag A – Bau dauert ungewöhnlich lang (nach 90 s) [Synthese aus SCH-09, UX-09]**
```
┌──────────────────────────────────────────────────────────┐
│ ◌ Das dauert ungewöhnlich lang.                           │
│   Deine Fotos sind gespeichert.                           │
│                                                          │
│ [ Nochmal versuchen ]     Benachrichtige mich, wenn fertig│
└──────────────────────────────────────────────────────────┘
```

**Vorschlag B – Bau fehlgeschlagen [DES-21 + TXT-094]**
```
┌──────────────────────────────────────────────────────────┐
│ ⚠ Das Bauen hat diesmal nicht geklappt –                  │
│   an deinen Fotos liegt's nicht.                          │
│   Deine Fotos sind gespeichert. Der Upload zählt nicht.   │
│                                                          │
│ [ Nochmal bauen ]                                         │
│                                                          │
│ Fehler-Nr. QN5MLB · über Feedback melden      (klein)     │
└──────────────────────────────────────────────────────────┘
```

**Vorschlag C – Foto unleserlich [TXT-101, LERN-16]**
```
┌──────────────────────────────────────────────────────────┐
│ Auf Foto 2 konnten wir nichts lesen.                      │
│ Fotografier die Seite gerade, hell und ohne Schatten.     │
│                                                          │
│ [ 📷 Foto 2 neu aufnehmen ]     Ohne Foto 2 weiterbauen   │
└──────────────────────────────────────────────────────────┘
```

**Vorschlag D – KI-Einwilligung fehlt (überall, wo heute „Bitte stimme zuerst im Tutor …“ steht) [ONB-02, UX-02]**
```
┌──────────────────────────────────────────────────────────┐
│ Dafür brauchen wir einmal dein OK zur KI.                 │
│ Deine Fotos gehen an Claude von Anthropic (USA).          │
│ ▸ Alles lesen                                             │
│ [ Einverstanden ]     → danach geht's genau hier weiter   │
└──────────────────────────────────────────────────────────┘
```

**Weitere Ersatztexte (TXT §2.5)**

| Heute | Ersatz |
|---|---|
| „Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.“ + Zähler zieht ab | „Der Tutor antwortet gerade nicht. Versuch es in einer Minute nochmal – diese Frage zählt nicht.“ (Zähler im Code anpassen) |
| „Die KI hat zu wenige brauchbare Aufgaben geliefert.“ | „Aus diesem Stoff kamen zu wenige Aufgaben heraus. Wähl ein zweites Thema dazu oder versuch es nochmal.“ |
| „Die KI hat keine Bausteine geliefert.“ | „Die Seite konnte nicht gebaut werden. Bitte nochmal versuchen.“ |
| „Dein KI-Budget für diesen Monat (${dollar}) ist aufgebraucht. Ab dem 1. geht es wieder.“ | „Du hast diesen Monat schon viel gebaut. Neue Uploads gehen wieder ab 1. Jänner. Deine fertigen Lernseiten kannst du weiter nutzen.“ |

**Bedingung:** „Der Upload zählt nicht“ und „diese Frage zählt nicht“ dürfen nur dastehen, wenn der Code das Kontingent wirklich nicht abzieht (TXT-094, GRW-19). Sonst ist der Text eine neue Unwahrheit.

**Dateien:** `lib/stoff-bau.ts:549, :598`, `lib/ki-bau.ts:101`, `lib/jobs.ts`, `components/StoffTexte.ts`, Upload-Verlauf-Komponente, `app/api/tutor/route.ts`, `lib/einwilligung.ts`.
**IDs:** PA-015, PA-001, PA-050, PA-072.

---

## 14.14 Design-Grundlagen

**Ist:** zwei Designsprachen – Website mit Lime-Primärknopf und Stickern (`start-desk-fold.png`), App mit Schwarz-Primärknopf und weichen Karten (`leer-heute-full.png`); 45 Schriftgrößen, 29 Radien, 33 gap-Werte, 155 Schatten, 140 Hex-Werte, 542 Emoji, 46 Badge-Klassen (DES-07, DES-17–19); Fokusring `#a9d915` mit 1,48:1 auf Papier, seit 4.12. unverändert (DES-04); Hilfetext `#8a8a82` mit 3,09:1 (DES-20).

### Was jetzt kommt (Diskussion 2h, 3.4)

| Baustein | Vorschlag | Status |
|---|---|---|
| Fokusring | 2 px Tinte `#111111` + 4 px Lime-Halo (`--c-fokus`), 17,6:1 | **jetzt** (P1-26) |
| Hilfetext-Kontrast | `--c-text-3` `#6B6B64` statt `#8A8A82`, 4,78:1 (AA) | jetzt |
| Ein Token-Set für Website und App | `.oe`-Variablen auf ein Set mappen; Primärknopf überall Lime | jetzt (P1-26) |
| Ein Primärknopf | 4 Varianten × 2 Größen; deaktiviert ohne Schatten, 40 % Deckkraft + Grund | P2 (DES-08) |
| Schwebende Elemente | nur der Tutor schwebt; Feedback ins Konto-Menü/Fußzeile | P1 (DES-11, Diskussion 3.4) |

### Farbtokens (DES 5.2)

| Token | Hell | Dunkel | Verwendung | Kontrast |
|---|---|---|---|---|
| `--c-papier` | `#F2F2EC` | `#0E0F0C` | Seitenhintergrund | – |
| `--c-karte` | `#FFFFFF` | `#1A1B17` | Karten | – |
| `--c-flaeche` | `#E9E9E1` | `#22231E` | Felder | – |
| `--c-linie` | `#E4E4DE` | `#2C2D27` | 1-px-Linien | – |
| `--c-tinte` | `#111111` | `#F2F2EC` | Text, UI | 17,6:1 |
| `--c-text-2` | `#55554F` | `#A3A398` | Nebentext | 6,68:1 / 6,8:1 |
| `--c-text-3` | `#6B6B64` | `#8D8D82` | Hinweise | 4,78:1 |
| `--c-lime` | `#C6F432` | `#C6F432` | Primärknopf, Erfolg – nie als Text auf Hell | Tinte darauf 14,7:1 |
| `--c-lime-text` | `#4D6B00` | `#C6F432` | Lime als Text auf Hell | 5,47:1 |
| `--c-fokus` | `#111111` + Lime-Halo | `#C6F432` | Fokusring | 17,6:1 |
| `--c-fueller` | `#1D3F9E` | `#9DB3F5` | „Dein Stoff“ – **vorerst nicht** | 8,28:1 / 9,34:1 |
| `--c-richtig` | `#1E7A3C` | `#6FD08C` | richtig | 4,79:1 |
| `--c-falsch` | `#B42318` | `#FF7A5C` | nur Fehler | 5,85:1 |
| `--c-hinweis` | `#8A5A00` | `#F2C94C` | Warnung | 5,27:1 |

Streichen: Sky, Peach, Lila, BETA-Lavendel, Rosa für „Schularbeit“, Gold-Punkte. Fachfarben nur als 8-px-Punkt. Kontrastwerte sind DES-Berechnungen.

### Typo und Abstände (DES 5.3–5.4)

| Token | Größe / Zeilenhöhe | Schrift | Wofür |
|---|---|---|---|
| `display-xl` | clamp(48, 8vw, 96) / 0.95 | Inter Tight 800 | nur Website-Hero |
| `display` | clamp(36, 5vw, 56) / 1.0 | Inter Tight 800 | Seiten-H1 Website, Erfolgsscreen |
| `h1` | 32 / 1.1 (Handy 28) | Inter Tight 800 | App-Seitentitel |
| `h2` | 22 / 1.2 | Inter Tight 700 | Abschnitt |
| `h3` | 18 / 1.3 | Inter Tight 700 | Kartentitel |
| `body-l` | 18 / 1.55 | Inter 400 | Lernseite, Lead |
| `body` | 16 / 1.5 | Inter 400/600 | Standard |
| `small` | 14 / 1.45 | Inter 500 | Meta, nie kleiner |
| `zahl` | 14 / 1 | JetBrains Mono 600 | nur Zahlen |

Abstände: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 px. Radien 8 / 12 / 16 / 24 / 999. Schatten nur `--sh-sticker` und `--sh-schwebend`. Container App 1040 px, Lesespalte 680 px. Stylelint-Regel „nur Tokens“ (DES-19, Aufwand L, P2).

### Kartenregeln (DES 5.5)

1. Karte nur, wenn der Inhalt als Ganzes anklickbar ist oder als Objekt abgehakt wird.
2. Nie Karte in Karte.
3. Leerzustand ersetzt den Block.
4. Pro Screen höchstens ein Sticker (harter Schatten): das, was jetzt zählt.
5. Liste statt Kachelraster ab mehr als 4 gleichartigen Dingen.
6. Formulare sind keine Karten; nur der Upload-Bereich ist ein Objekt.
7. Farbe auf Karten nur mit Bedeutung.

### Was vorerst nicht kommt

Creative Direction „Heft, Haken, Füller“ mit Füllerblau und Karopapier-Textur (DES 5.1): nach dem Pilot neu bewerten (Diskussion 2h, 3.4). DES hält das für eine verpasste Chance. CEO: ein Rebrand würde Wochen kosten, ohne belegten Nutzen.

**Dateien:** `lib/stile/checkliste.css`, `components/oeffentlich/css/basis.css`, `public/prepped-inhalt.css`, `app/globals.css`, alle 70 CSS-Dateien (Skalen).
**IDs:** PA-036, PA-059, PA-064, PA-040.
