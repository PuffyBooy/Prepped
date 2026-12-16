# Agent 10 – Creative Direction & Brand-Text: Landingpage und Markenkommunikation (Abschnitt 8)

Stand 16.12.2026 · Rolle: Creative Director + Brand-Texter · Grundlage: Live-Startseite (`shots/web/start-desk-fold.png`, `start-handy-fold.png`, `start-desk-full.png`, `start-handy-full.png`), `texte-web/start.txt`, `research/web-messung.json`, Code `app/Landing.tsx`, `app/landing-texte.ts`, `components/oeffentlich/ProbierGleich.tsx`, `components/oeffentlich/StartVideo.tsx`, `components/CookieBanner.tsx`, Berichte `agents/01-cpo.md` (USP-Tabelle §3), `04-design.md`, `05-growth.md`, `06-ux-writing.md` (§3 Positionierung), `09-ceo-wettbewerb.md`.
Kennzeichnung: **[Beobachtung]** belegt · **[Annahme]** plausibel, nicht geprüft · **[Empfehlung]** mein Vorschlag. Keine Nutzungsdaten, keine Conversion-Zahlen, KI-Ausgaben im Test waren Mock. Ich erfinde keine Zahlen, Zitate oder Nutzerstimmen.

---

## 0 Kurzurteil

1. [Beobachtung] Die heutige Startseite hat die richtige **Frage** („Schularbeit am Freitag?“) und eine eigene Bildsprache (Haken, Heftfoto, „SA am Fr, Kap. 4 + 5“). Sie zeigt den Kernvorteil aber nur als **Collage aus fünf schiefen Objekten** (Heftfoto, Lernseite, „12 Übungen fertig“, Lernkarte, Probetest-Siegel, `start-desk-fold.png`). Man sieht Ergebnisse, aber keinen Weg dorthin, und nichts davon ist ein echtes Ergebnis.
2. [Beobachtung] Im Hero konkurrieren vier Wege (Registrieren, Schulsuche, Demo-Link, Mathe-Quiz „Probier's gleich“), `05-growth.md` §3.1. Das Quiz zu `(x + 3)²` zeigt genau das, was jede Quiz-App kann, nicht „aus **deinem** Stoff“.
3. [Beobachtung] Auf dem Handy verdeckt der Cookie-Hinweis rund die Hälfte des ersten Bildschirms, inklusive „Passt.“, Subline und CTA (`start-handy-fold.png`). Auf dem Desktop liegt er exakt über dem Hero-CTA (`start-desk-fold.png`). Das ist der billigste und wirksamste Fix der ganzen Seite.
4. [Beobachtung] Die Seite ist 10.490 px (Desktop) bzw. 11.002 px (Handy, ≈ 16,5 Bildschirme) hoch (`research/web-messung.json`, `04-design.md` §2.1). Im Code sind es 11 `<section>`-Blöcke (`app/Landing.tsx:55–937`). Der beste USP-Satz („Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch“) steht erst im 5. Block.
5. [Beobachtung] Drei Werbeaussagen auf der Startseite stimmen heute nicht oder nur in der Startphase: „Was du nicht kannst, kommt öfter“ / „Nochmal – Kann ich“ (Lernkarten ohne Wiederholungslogik, `01-cpo.md` §3.1), „Lernseite, Lernkarten **und Übungen**“ aus dem Foto im Gratis-Plan (Übungen sind Plus, `lib/stoff-bau.ts:121`), „Probetest · 1 · Sehr gut“ ohne Hinweis, dass die Note geschätzt ist und Plus braucht.
6. [Empfehlung] **Der stärkste Hebel ist kein neuer Slogan, sondern ein echtes Beispiel:** ein reales Heftfoto, aus dem man auf der Startseite per Tippen die echte, unbearbeitete Lernseite, eine echte Übung und den Probetest-Ausschnitt sieht. Das beweist „dein Stoff → deine Prüfung“, ohne Nutzerzahlen zu brauchen, die es nicht gibt. Meine Empfehlung ist Konzept B („Tipp auf ein Heft“) mit dem Ablauf aus Konzept A und der Headline-Frage, die bleibt.

---

## 1 Was die Konzepte versprechen dürfen – Wahrheits-Check

Alle Texte unten sind gegen diese Tabelle geprüft. Grundlage: `01-cpo.md` §3.1–3.3, `09-ceo-wettbewerb.md` §2, §5.

| Aussage | Heute wahr? | Für wen | Kennzeichnung in den Konzepten |
|---|---|---|---|
| Heftfoto, Arbeitsblatt, PDF, Word hochladen → Lernseite | ja | Gratis (3 Uploads/Monat), ab 14 bzw. mit Eltern-OK | frei verwendbar |
| Lernseite enthält Kurz-Check-Fragen | ja (`rundgang.md` §2.3) | Gratis | frei verwendbar |
| Lernkarten aus dem Stoff | ja, aber nur Umdrehen/Weiter | Gratis | **ohne** „kommt öfter“, **ohne** „Kann ich / Nochmal“ |
| Übungsseite aus dem Upload | ja | **Plus** (in der Startphase bis 30.1.2027 für alle) | immer „mit Plus“ |
| Probetest / Probeschularbeit mit ungefährer Note 1–5 | ja | **Plus** | „ungefähre Note“, „mit Plus“ |
| Prüfung eintragen → Checkliste + Lernplan bis zum Termin | ja | Gratis | Checkliste wird nur im Browser gespeichert → kein „auf allen Geräten“ |
| „Bereit“-Wert | ja, Schätzung | Gratis | „ungefähr“, nie „du weißt genau“ |
| Fehlerheft: Falsches kommt nach 1/3/7/14 Tagen wieder | ja (`lib/fehler-training.ts`) | Gratis | **das** ist der wahre „kommt wieder“-Satz |
| Tutor gibt Tipps statt Lösungen | ja (Prompt `lib/tutor.ts:133ff.`) | Gratis 10/Tag | kein USP, nur Nebenaussage |
| Tutor „kennt dein Heft“ | nein, er kennt die gebaute Lernseite | – | „kennt deine Lernseite“ |
| Lernkarten: „Was du nicht kannst, kommt öfter“ | **nein** | – | ⚠ erst nach Umbau CEO-02 (Leitner nach Vokabel-Muster) |
| Bauzeit „28 Sekunden“ / „in 2 Minuten“ | nicht gemessen (Mock) | – | ⚠ keine Zeitangabe, bis gemessen |
| Stoff mit der Klasse teilen, Gruppe sieht ihn | gebaut (Gruppen, Freigabe) | Gratis | Klassen-Versprechen „25 bereit für Freitag“ ⚠ erst, wenn Teilen ohne Schulvertrag geprüft ist (CEO-05) |
| GoodNotes-Handschrift lesen | **nein** (nur eingebettete Bilder/PDFs) | – | GoodNotes nicht gleichrangig bewerben |
| Unter 14: Bauen aus Fotos | nur mit Eltern-OK per Mail | – | im Kleingedruckten offen sagen |
| Kein Abo, keine Werbung, kein Datenverkauf | ja (`texte-web/fuer-eltern.txt`, Preise) | alle | Vertrauenszeile |

Konsequenz für alle fünf Konzepte: **Die Hero-Aussage muss nach dem 30. Jänner 2027 im Gratis-Plan noch stimmen.** Deshalb ist der Kern immer „Heft → Lernseite mit Fragen → Plan bis zum Termin“; Übungen und Probetest erscheinen als sichtbarer Schritt, aber mit „mit Plus“.

---

## 2 Fünf Konzepte

Gemeinsame Regeln: ein Primär-CTA, höchstens ein Textlink daneben; Schulsuche raus aus dem Hero (Fußbereich „Ist deine Schule schon dabei?“); Cookie-Hinweis als Leiste am unteren Rand, nie über CTA oder Subline; Startphase wandert vom Pill-Badge in die Vertrauenszeile; eine Seite ≤ 7 Abschnitte (der Fuß zählt nicht).

---

### Konzept A – „Der Weg deines Hefts“ (Prozess als Bühne)

**Idee.** Der Hero zeigt nicht fünf Ergebnisse durcheinander, sondern **eine Linie mit vier Stationen**: Heftfoto → Lernseite → Übung → Probetest, darunter ein Termin („Fr, 16. Jänner“). Die Linie *ist* das Produktversprechen. Die Bildsprache bleibt Prepped (Haken, Füllerblau für alles, was aus dem Heft kommt, `04-design.md` §5.1), aber gerade statt schief.

- **Headline:** Schularbeit am Freitag? Fang mit einem Foto an.
- **Subline:** Fotografier dein Heft oder Arbeitsblatt. Prepped macht daraus eine Lernseite mit Fragen und plant mit dir bis zum Termin. Mit Plus kommen Übungen und eine Probeschularbeit dazu.
- **Primary CTA:** Erstes Foto hochladen
- **Secondary:** Textlink „Erst ein Beispiel ansehen“ (springt zu Abschnitt 2, nicht zur Demo, weil die Demo Hochladen nicht kann)
- **Visuelles Konzept:** vier gleich große, gerade Karten auf einer gezeichneten Füllerlinie. Station 1 ist ein echtes Heftfoto (Karopapier, blaue Schrift), Station 2 ein Ausschnitt einer Lernseite, deren Merksatz mit Füllerblau auf die Heftstelle zurückzeigt, Station 3 eine Rechenübung mit neuen Zahlen, Station 4 ein Probetest-Kopf „ungefähre Note“. Ein Haken wandert beim Laden einmal von links nach rechts (nur bei `prefers-reduced-motion: no-preference`).
- **Produktdemonstration:** statisch, aber zusammenhängend: Dieselbe Formel/derselbe Begriff ist in allen vier Stationen sichtbar (z. B. „Diskriminante“ im Heft, auf der Lernseite markiert, in der Übung gefragt, im Probetest als Aufgabe 3). Das macht „aus genau deinem Stoff“ sichtbar, ohne es zu behaupten.
- **Vertrauenselemente (Zeile unter dem CTA):** Gratis bis 30. Jänner 2027, danach Gratis-Plan · Kein Abo, keine Werbung · Läuft im Browser, keine App nötig.

**Erster Bildschirm Desktop (1440 × 900)**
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

**Rest der Seite (6 Abschnitte nach dem Hero)**
1. *So sieht das mit echtem Stoff aus* – ein reales Beispiel (Heftfoto + echte Lernseite, aufklappbar). Ersetzt Video-Block und Bento „Alles, was du vor dem Test brauchst“.
2. *Bis zum Termin* – Prüfung eintragen → Checkliste → Plan → ungefähr bereit. Ersetzt „Lern-Cockpit“ (ohne Rangliste „Lena 1 240“).
3. *Was falsch war, kommt wieder* – Fehlerheft + Tutor „Tipps statt Lösung“ in einem Block. Ersetzt den großen Tutor-Nachtblock.
4. *Mit deiner Klasse* – Gruppe, geteilter Stoff, gemeinsamer Prüfungskalender; ein Satz für Lehrkräfte mit Link. Fasst „Gemeinsam lernen“ und „Für Schulen“ zusammen.
5. *Gratis und Plus* – zwei Spalten, ehrlich, mit Datum. Bleibt, gekürzt.
6. *Fragen* – 5 FAQ inkl. „Unter 14?“, „Was passiert mit meinem Heftfoto?“, dann Schluss-CTA im selben Abschnitt.

Wegfall gegenüber heute: Fächer-Laufband (Deko, `aria-hidden`), Video „Prepped in 28 Sekunden“ (Zeitangabe unbelegt, doppelt zum Hero), „Drei Schritte. Null Chaos.“ (steckt im Hero), Funktionen-Bento (Feature-Katalog), Ratgeber-Kartenreihe (gehört nach `/ratgeber`, im Fuß verlinkt), eigener Schluss-Nachtblock. Erwartete Höhe [Annahme]: 5.500–6.500 px statt 10.490.

**Mobile (390 × 664 sichtbar)**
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

- **Stärken:** Klarster Prozess; Headline-Asset bleibt; funktioniert ohne JavaScript; gleicht die fünf heutigen schiefen Sticker auf eine Linie aus (wenig neues Material).
- **Risiken:** Bleibt ein *Bild* vom Produkt, kein Erlebnis; wenn die Stationen gestaltete Mockups statt echter Ausgaben sind, ist der Beweiswert gleich null wie heute. „Fang mit einem Foto an“ ist für die, die keine Unterlagen haben, keine Antwort (Szenario 8, `rundgang.md` §9).
- **Aufwand:** **S–M.** `o-buehne` in `app/Landing.tsx:110–180` umbauen (die fünf `o-sticker` → vier `o-station`), Texte in `app/landing-texte.ts` `held.*`, CSS in `app/landing.css` (Drehungen raus). Cookie-Leiste: `components/CookieBanner.tsx` + `app/globals.css:1417` (`bottom: calc(76px + …)` → `bottom: 0`).

---

### Konzept B – „Tipp auf ein Heft“ (interaktives echtes Beispiel)

**Idee.** Im Hero liegen drei echte Heftseiten nebeneinander: Mathe (Quadratische Gleichungen, 5. Klasse), Bio (Zellteilung), Englisch (past perfect). Wer eine antippt, sieht, was Prepped **wirklich** daraus gebaut hat – in vier Schritten zum Durchtippen, und kann die erste Kurz-Check-Frage selbst beantworten. Das ersetzt das generische Mathe-Quiz (`ProbierGleich`) durch eine Frage, die sichtbar aus dem Heftfoto stammt.

- **Headline:** Schularbeit am Freitag? Fang mit einem Foto an. *(Variante für Test: „Lern aus deinem Heft, nicht aus irgendeinem Buch.“)*
- **Subline:** Tipp auf ein Heft und schau, was Prepped daraus macht. Mit deinem eigenen Stoff geht's genauso.
- **Primary CTA:** Mein Heft hochladen
- **Secondary:** keiner im Hero – das Beispiel *ist* die zweite Option. „Demo“ nur noch im Fuß.
- **Visuelles Konzept:** links Headline, rechts ein Tisch aus drei leicht überlappenden Heftseiten (echte Fotos, Karopapier/Linien, Füllerschrift). Die gewählte Seite rutscht nach vorne, daneben öffnet sich ein „Ergebnis-Blatt“ mit einer Schrittleiste `1 Heft · 2 Lernseite · 3 Übung · 4 Probetest`. Füllerblau markiert in der Lernseite die Sätze, die direkt aus dem Heft kommen.
- **Produktdemonstration:** siehe Interaktion unten. Jede Ausgabe ist ein **echtes, einmal mit der Produktions-KI gebautes und unbearbeitetes Ergebnis** aus einer eigenen oder freigegebenen Mitschrift, mit Etikett „Echtes Ergebnis · unbearbeitet · gebaut am …“. Fehler, die die KI dabei gemacht hat, bleiben drin oder werden offen markiert. [Empfehlung] Lieber ein echtes, leicht holpriges Ergebnis als ein poliertes Mockup – das ist das einzige Vertrauenssignal, das Prepped heute ehrlich liefern kann (`05-growth.md` §3.3).
- **Vertrauenselemente:** Etikett „echtes Ergebnis“; Zeile „Gratis bis 30. Jänner 2027 · Kein Abo · Keine Werbung, kein Datenverkauf“; kleiner Satz unter der Schrittleiste „Schritt 3 und 4 mit Plus“; Link „Was passiert mit meinem Heftfoto?“ (zur FAQ).

**Interaktion – genau beschrieben**

| Moment | Was passiert | Dauer |
|---|---|---|
| Laden | Drei Heftseiten sichtbar, die erste (Mathe) ist vorausgewählt, Schritt 1 „Dein Heft“ offen: großes Foto + Bildunterschrift „Mitschrift 5b, Kap. 4“. Kein Autoplay, kein Ton. | sofort (Bilder `loading="eager"` nur für die erste Seite, AVIF/WebP ≤ 120 KB) |
| Tipp auf ein anderes Heft | Heft rutscht nach vorne (200 ms, transform), Ergebnis-Blatt wechselt auf dieses Fach, Schrittleiste springt auf 1. | 200 ms; bei reduzierter Bewegung sofort |
| Tipp auf „Weiter“ oder Schritt 2 | Lernseiten-Ausschnitt (≈ 120 Wörter, Merke-Kasten, Formel). Zwei Sätze sind füllerblau unterstrichen mit Mini-Hinweis „steht so in deinem Heft“. | 150 ms Überblendung |
| Schritt 3 | Eine Kurz-Check-Frage aus genau diesem Heft (z. B. „Was sagt D < 0?“) mit drei Antworten. Falsch: Tipp, keine Lösung, Kästchen wackelt (bestehendes `Kaestchen` aus `components/wow`). Richtig: Haken + „Das kommt so auch in der Übung.“ | Nutzer:in bestimmt Tempo; ≈ 10–20 s [Annahme] |
| Schritt 4 | Kopf eines Probetests: 3 Aufgaben-Titel, Punkte, „ungefähre Note“, Etikett „mit Plus“; darunter der Termin-Streifen „Mathe-SA Fr 16.1. · Plan: 4 Tage · je ca. 20 min“ (Lernplan ist gratis). | – |
| Ende | Fester Satz: „Das war das Mathe-Heft von [Vorname, mit Erlaubnis] / aus Alex' Mitschrift. Jetzt deins.“ + CTA „Mein Heft hochladen“. | Gesamtlänge ≈ 30–60 s bei vier Schritten [Annahme] |

- **Steuerung:** Heft-Auswahl ist eine Tab-Liste (`role="tablist"`, Pfeiltasten wechseln, `aria-selected`, `aria-controls`). Schrittleiste ist eine zweite, nummerierte Tab-Liste mit „Zurück/Weiter“-Knöpfen. Kein Wisch-Zwang: Wischen ist zusätzlich, nie einziger Weg.
- **Fallback ohne JS:** Der Server rendert für das erste Heft alle vier Schritte untereinander als normale Abschnitte (`<ol>` mit Überschriften); die anderen zwei Hefte sind Links auf `/beispiel/bio` und `/beispiel/englisch` (statische Seiten, auch für Suche und Teilen nützlich). Die Quizfrage ist ohne JS ein `<details>` „Antwort zeigen“.
- **Barrierefreiheit:** Jedes Heftfoto bekommt eine Textfassung („Transkript der Heftseite“ aufklappbar) – sonst ist Schritt 1 für Screenreader leer. Rückmeldungen über `aria-live="polite"` (Muster existiert in `ProbierGleich.tsx`). Fokus wandert nach Schrittwechsel auf die Überschrift des Panels. Touch-Ziele ≥ 44 × 44 px. Bewegung nur unter `prefers-reduced-motion: no-preference` bzw. der Prepped-Einstellung „Bewegung“. Kontrast Füllerblau `#1D3F9E` auf Weiß 8,28:1 (`04-design.md` §5.2). Farbe nie einziges Signal: „aus dem Heft“ zusätzlich mit Unterstreichung + Symbol.
- **Messung (falls Einwilligung):** Ereignisse `beispiel_heft_gewaehlt {fach}`, `beispiel_schritt {nr}`, `beispiel_frage_beantwortet {richtig}` – sonst ist das Konzept nicht bewertbar (`05-growth.md` §10.2).

**Erster Bildschirm Desktop (1440 × 900)**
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

**Rest der Seite (6 Abschnitte)**
1. *Bis zum Termin* – „Trag die Schularbeit ein. Prepped verteilt den Stoff auf die Tage davor.“ Checkliste, Plan, ungefähr bereit (ein Bild, kein Dashboard).
2. *Was falsch war, kommt wieder* – Fehlerheft (1/3/7/14 Tage) + Tutor „Bringt dich drauf. Sagt's dir nicht vor.“ (`06-ux-writing.md` TXT-017).
3. *Mit deiner Klasse* – Gruppe gründen, Stoff teilen, gemeinsamer Kalender. Darunter ein Satz in Sie-Form für Lehrkräfte mit Link zu `/fuer-schulen`.
4. *Für Eltern in drei Sätzen* – unter 14 nur mit Eltern-OK, keine Werbung, kein Datenverkauf, KI-Anbieter offen genannt; Link zu `/fuer-eltern` (heute nur im Fuß).
5. *Gratis und Plus* – zwei Spalten, Datum, „Es startet kein Abo“.
6. *Fragen + Schluss-CTA* – 5 FAQ, dann „Die nächste Schularbeit kommt bestimmt. Fang mit einem Foto an.“ (TXT-025).

Wegfall: wie A, zusätzlich das generische Quiz `ProbierGleich` im Hero (ersetzt durch die Heft-Frage) und die Rangliste „Lena / Jonas / Du“ (Gamification ist laut `09-ceo-wettbewerb.md` §5 kein Vorteil).

**Mobile (390)**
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
Auf dem Handy steht der CTA **unter** dem Beispiel, aber noch im ersten Bildschirm, wenn das Beispiel auf ≈ 260 px begrenzt bleibt (Schritt-Inhalt intern scrollbar ist verboten – lieber kürzen). Bis zur Cookie-Entscheidung kostet die Leiste ≈ 120 px; dann muss der CTA gerade noch sichtbar sein [Annahme, am iPhone 13 zu prüfen].

- **Stärken:** Zeigt den USP als Erlebnis, nicht als Behauptung; einzig ehrlicher Ersatz für fehlenden Social Proof; schließt die Lücke, dass die Demo Hochladen nicht kann; drei Fächer zeigen, dass es nicht nur Mathe ist; dient zugleich als Antwort für Szenario 8 („keine Unterlagen“).
- **Risiken:** Steht und fällt mit der **echten Qualität** der KI-Ausgabe – die im Audit nie beobachtet wurde (Mock). Wenn das echte Ergebnis schwach ist, zeigt Konzept B das schonungslos (das ist auch ein Vorteil: besser jetzt als nach der Registrierung). Rechte am Heftfoto (eigene Mitschrift oder schriftliche Erlaubnis, keine Namen, keine Lehrbuch-Scans). Mehr JavaScript im Hero → Ladezeit heute schon 2.995 ms auf `/` gegenüber ≈ 400 ms auf Unterseiten (`web-messung.json`); Beispiel muss als Server-HTML kommen und nur die Tab-Logik als Client-Insel.
- **Aufwand:** **M.** Neue Client-Komponente `components/oeffentlich/BeispielHeft.tsx` nach dem Muster von `ProbierGleich.tsx` (Zustand, `aria-live`, `Kaestchen`). Inhalte als statische JSON-Datei mit den echten Bausteinen; Darstellung über `components/bloecke/BloeckeAnzeige.tsx`, falls öffentlich lauffähig [Annahme, prüfen: Abhängigkeiten zu Konto/Session], sonst eine schlanke Nur-Lesen-Variante. Drei statische Seiten `/beispiel/[fach]`. Plus Inhaltsarbeit: drei Hefte fotografieren, einmal bauen, ehrlich prüfen (½–1 Tag).

---

### Konzept C – „Schieberegler: Links dein Heft, rechts dein Lernzettel“

**Idee.** Ein einziges großes Vorher-Nachher-Bild: links das Heftfoto, rechts die fertige Lernseite in derselben Größe. Ein Regler in der Mitte zieht die Lernseite über das Heft.

- **Headline:** Links dein Heft. Rechts dein Lernzettel für Freitag.
- **Subline:** Prepped macht aus deinen Mitschriften eine Lernseite mit Fragen. Aus deinem Stoff, nicht aus irgendeinem Lehrbuch.
- **Primary CTA:** Heft fotografieren
- **Secondary:** keiner
- **Visuelles Konzept:** Querformat 4:3, Heftseite und Lernseite exakt übereinander ausgerichtet; der Reglergriff ist das Haken-Kästchen aus dem Logo. Unter dem Bild drei Etiketten, die je nach Reglerstellung aufleuchten: „deine Schrift“ · „sortiert“ · „mit Fragen“.
- **Produktdemonstration:** eine Transformation, ein Bild. Interaktion: Ziehen oder Tippen auf Pfeil links/rechts; Startstellung 50 %; Doppeltipp springt auf 0 / 100. Ohne JS: zwei Bilder nebeneinander (Desktop) bzw. untereinander (Handy) mit Überschriften „Vorher“ / „Nachher“. Barrierefreiheit: `<input type="range">` mit `aria-label="Heft und Lernseite vergleichen"` und `aria-valuetext="70 % Lernseite sichtbar"`, zusätzlich zwei Knöpfe „Nur Heft“ / „Nur Lernseite“; Textfassung beider Seiten aufklappbar.
- **Vertrauenselemente:** „echtes Ergebnis · unbearbeitet“, Gratis-Zeile, „Kein Abo“.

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
**Rest der Seite:** wie Konzept A, Abschnitte 2–6 (5 Abschnitte + Hero = 6).

**Mobile (390)**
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
- **Stärken:** In 3 Sekunden verständlich – das stärkste Einzelbild aller Konzepte. Wenig Text. Sehr teilbar als Bild (Social, Presse).
- **Risiken:** Zeigt nur **zwei** Zustände – Übungen, Plan und Termin fehlen, damit sieht Prepped aus wie jeder „Notizen zusammenfassen“-Dienst (Knowunity, Gemini, `09-ceo-wettbewerb.md` §7). Der Regler-Metapher gehört zu „Bildbearbeitung/Retusche“: Heft und Lernseite sind nicht deckungsgleich, das Überblenden wirkt technisch schief. Horizontales Ziehen kollidiert auf dem Handy mit Seiten-Scroll und Zurück-Geste (iOS-Randwisch) – deshalb vertikal. Headline zwingt zu „Lernzettel“, ein drittes Wort neben Lernseite/Zusammenfassung (Glossar-Bruch, `06-ux-writing.md` §1).
- **Aufwand:** **S.** Eine Client-Komponente (≈ 120 Zeilen), zwei Bilder, Texte. Die vorhandenen Objekte `o-foto` und `o-lernseite` (`app/Landing.tsx:111–155`) sind fast schon die zwei Hälften.

**Bewertung des Schiebereglers als Mittel:** Er kommuniziert „Unordnung → Ordnung“ besser als jeder Erklärtext, aber **nicht** „passt zu deiner Prüfung“. Ich empfehle ihn nur als Teil von Schritt 2 in Konzept B (Toggle „Heft / Lernseite“), nicht als ganzen Hero.

---

### Konzept D – „Wann ist deine nächste Schularbeit?“ (Termin zuerst)

**Idee.** Der Hero fragt nicht nach dem Stoff, sondern nach dem Datum. Ein Datumswähler mit drei Schnellknöpfen („diese Woche“, „nächste Woche“, „im Jänner“). Wer wählt, sieht sofort einen beispielhaften Plan bis dahin – Tag für Tag, mit dem Hinweis, dass der Stoff aus dem eigenen Heft kommt.

- **Headline:** Wann ist deine nächste Schularbeit?
- **Subline:** Sag uns den Tag und fotografier deinen Stoff. Prepped verteilt ihn auf die Tage davor und zeigt dir, was noch fehlt.
- **Primary CTA:** (nach Wahl) „Plan mit meinem Stoff bauen“ → `/registrieren?termin=2027-01-16` (Termin wird nach der Registrierung vorausgefüllt)
- **Secondary:** „Ich hab keinen Termin, nur Stoff“ (Textlink → Registrierung ohne Termin)
- **Visuelles Konzept:** Ein großer Wandkalender-Streifen (Mo–Fr), heute markiert, Schularbeits-Tag mit dem Lime-Haken-Kästchen. Darunter füllen sich die Tage mit Mini-Karten „Lernseite lesen · 10 min“, „Kurz-Check“, „Wiederholen“, am Tag davor „nur wiederholen, früh schlafen“ (wörtlich aus dem eigenen Ratgeber „Schularbeit vorbereiten“, `start.txt`).
- **Produktdemonstration:** Interaktion: Datum wählen (natives `<input type="date">` + drei Knöpfe) → Plan-Vorschau rechnet clientseitig 2–14 Tage rückwärts, reine Darstellung ohne Konto. Länge: 1 Tipp, sofort. Ohne JS: Vorschau für „Freitag in 7 Tagen“ fest gerendert; das Formular schickt per GET an `/registrieren`. Barrierefreiheit: echte Formularfelder mit `<label>`, Ergebnis als `<ol>` mit `aria-live`, Kalender nicht als Bild.
- **Vertrauenselemente:** „Den Plan gibt's auch im Gratis-Plan“ (Lernplan ist gratis – wahr), Gratis-Zeile, „Kein Abo“.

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
**Rest der Seite (6):** 1 *Aus deinem Heft* (Heftfoto → Lernseite, Konzept-C-Bild als Abschnitt) · 2 *Wie bereit bist du?* (Checkliste, ungefähr bereit) · 3 *Was falsch war, kommt wieder* · 4 *Mit deiner Klasse: ein Termin für alle* (Lehrkraft liest Schularbeitsplan per Foto ein – belegter Vorteil, `09-ceo-wettbewerb.md` §5.1) · 5 *Gratis und Plus* · 6 *Fragen + Schluss*.

**Mobile (390)**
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
- **Stärken:** Dringlichkeit; nutzt das, was Jugendliche wirklich im Kopf haben (den Termin); der Lernplan ist gratis, also ehrlich; Datum lässt sich in die Registrierung mitnehmen (Aktivierung kürzer).
- **Risiken:** Der **eigene Stoff** – der Auftrag dieses Abschnitts – rutscht in die Subline; die 3-Sekunden-Klarheit für „mit meinem Stoff“ ist schwächer. Knowunity wirbt inzwischen mit „Lernplan Tag für Tag rund um dein Prüfungsdatum“ (`09-ceo-wettbewerb.md` §0.1) – Termin allein ist nicht mehr exklusiv. Minuten-Angaben im Beispielplan sind Beispiel, nicht gemessen → muss als „Beispielplan“ beschriftet sein.
- **Aufwand:** **M.** Neue Client-Insel (Datum → Tage), Übergabe `?termin=` an `/registrieren` und Vorbelegung in `app/erste-seite/Assistent.tsx` (dort ist die Einwilligungs-Reihenfolge ohnehin P0 zu fixen).

---

### Konzept E – „Einer fotografiert. Die Klasse lernt.“ (Klasse als Hauptfigur)

**Idee.** Konsequente Umsetzung der CEO-Empfehlung „Schularbeits-App deiner Klasse“. Der Hero zeigt einen Gruppenchat-artigen Strom: „Mia hat Kap. 4 hochgeladen“ → „Lernseite für die 6b fertig“ → „Mathe-SA Fr 16.1. · 6 von 9 haben angefangen“.

- **Headline:** Einer fotografiert. Die ganze Klasse lernt.
- **Subline:** Lad deinen Stoff für die nächste Schularbeit hoch und teil ihn mit deiner Gruppe. Alle üben mit genau dem, was bei euch drankommt.
- **Primary CTA:** Gruppe für die Schularbeit gründen
- **Secondary:** „Allein starten“ (Textlink)
- **Visuelles Konzept:** Handy-Rahmen mit Gruppenansicht, links daneben Avatare (gezeichnet, keine echten Gesichter), eine Heftseite „fliegt“ in die Gruppe. Lime nur beim gemeinsamen Termin.
- **Produktdemonstration:** statische Animation in drei Zuständen (Upload → Seite fertig → Gruppe sieht Termin), je 2 s, einmal, dann Standbild; bei reduzierter Bewegung sofort Endzustand.
- **Vertrauenselemente:** „Die Gruppe sehen nur die, die du einlädst“, „Keine Rangliste, wenn ihr keine wollt“ [Annahme: prüfen, ob abschaltbar], Gratis-Zeile.
- **Versprechens-Status:** ⚠ **Gilt erst nach Prüfung/Umbau.** Gruppen und geteilter Stoff sind gebaut, aber ob eine selbst gebaute Lernseite ohne Schulvertrag reibungslos mit der Gruppe geteilt werden kann, ist offen (CEO-05). „6 von 9 haben angefangen“ setzt eine Gruppen-Fortschrittsanzeige voraus, die ich nicht belegt habe – bis dahin nur „Gruppe sieht den Stoff“.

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
**Rest der Seite (6):** 1 *Was aus dem Heft wird* (Beispiel, Konzept B in klein) · 2 *Ein Termin für alle* · 3 *Was falsch war, kommt wieder* · 4 *Für Lehrkräfte* (Sie-Form, Schularbeitsplan per Foto) · 5 *Gratis und Plus* · 6 *Fragen + Schluss*.

**Mobile (390)**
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
- **Stärken:** Höchste Differenzierung gegenüber Gemini/Knowunity/StudySmarter (Klasse + gemeinsamer Termin, `09-ceo-wettbewerb.md` §5.1); eingebauter Wachstumsweg (Einladung).
- **Risiken:** Der Einzelne, der heute allein auf die Seite kommt, muss erst Leute organisieren → höhere Hürde vor dem ersten Wert. Kein einziger Beleg, dass Klassen gemeinsam lernen (`09-ceo-wettbewerb.md` §0.2). Datenschutz-Fragen von Eltern (wer sieht was?). Als Hero zu früh, als Abschnitt richtig (so auch `06-ux-writing.md` §3.3 Nr. 9).
- **Aufwand:** **M–L** (Text S, aber Produktprüfung Teilen + Gruppenfortschritt nötig).

---

## 3 Prozessdemonstration und Interaktivität – Bewertung

**Lässt sich „Heftfoto → Lernseite → Übungen → Probetest“ direkt zeigen?** Ja, und zwar am besten als **vier antippbare Schritte an einem echten Beispiel** (Konzept B), nicht als Video und nicht als Collage.

| Mittel | Kommuniziert „eigener Stoff“? | „für die eigene Prüfung“? | Ehrlich prüfbar? | Mobile | Urteil |
|---|---|---|---|---|---|
| Collage (heute) | schwach (Etikett „aus deinem Foto“) | schwach (Siegel „1 Sehr gut“) | nein, Mockup | 1,5 Bildschirme bis zum Beweis | ersetzen |
| Video 28 s (heute, `StartVideo.tsx`) | mittel | mittel | Zeitangabe unbelegt | lädt erst bei Sichtbarkeit, ohne Ton | aus dem Hero-Umfeld nehmen; ggf. auf „So funktioniert's“ |
| Erklärtexte „Drei Schritte“ | mittel | mittel | ja | lang | kürzen, in den Hero-Ablauf ziehen |
| Schieberegler (C) | **stark** für „aus deinem Heft“ | **fehlt** | ja | nur vertikal | als Detail in B |
| Tipp auf ein Beispielheft (B) | **stark** | stark (Schritt 4 + Termin) | ja, wenn echt | gut mit Tabs | **empfohlen** |
| Datum wählen (D) | schwach | **stark** | ja (Plan gratis) | gut | als Abschnitt 2 |

**Warum Tippen besser ist als Erklären** [Annahme, nicht getestet]: Die heutige Seite erzählt den Ablauf viermal in Worten (Hero-Subline, „Foto rein. Lernseite raus.“, Video-Lead, „Drei Schritte“). Eine Interaktion, bei der man eine Frage *aus einem fremden Heft* richtig beantwortet, lässt den Schluss „das geht mit meinem auch“ selbst ziehen – das ist überzeugender als die vierte Wiederholung. Messbar mit A3-Variante aus `05-growth.md` §12 (Hero mit einem Weg) plus Ereignis `beispiel_schritt`.

**Grenzen:** Ein Beispiel bleibt *fremder* Stoff. Darum endet die Interaktion zwingend mit „Jetzt deins“ und direktem Upload-CTA. Und: Beispiele sind kein Ersatz für eine Demo, in der man selbst hochladen kann – die bleibt ein Produktthema (Demo-Upload ist aus).

---

## 4 Bewertungsmatrix

Skala 1 (schwach) bis 5 (stark). Begründungen in Abschnitt 2. Keine Messwerte, Experten-Einschätzung.

| Kriterium | Gewicht | A Weg des Hefts | B Tipp auf ein Heft | C Schieberegler | D Termin zuerst | E Klasse |
|---|---|---|---|---|---|---|
| Klarheit in 3 s („mein Stoff → meine Prüfung“) | 30 % | 4 | 4 | 4 (Stoff 5, Prüfung 2) | 3 | 3 |
| Differenzierung (vs. Knowunity, Gemini, StudySmarter) | 20 % | 3 | 4 | 2 | 3 | 5 |
| Glaubwürdigkeit (echt, nichts überversprochen) | 20 % | 3 | 5 | 4 | 4 | 2 |
| Umsetzbarkeit im bestehenden Code (vor 30.1.2027) | 15 % | 5 | 3 | 5 | 3 | 2 |
| Mobile | 15 % | 4 | 4 | 3 | 4 | 3 |
| **Gewichtet** | | **3,75** | **4,05** | **3,60** | **3,35** | **3,05** |

---

## 5 Empfehlung

**Konzept B als Hero, mit A's Schrittlogik und D als zweitem Abschnitt. E wird ein Abschnitt, sobald das Teilen geprüft ist. C lebt als Umschalter „Heft / Lernseite“ in Schritt 2.**

Konkreter Startseiten-Aufbau (6 Abschnitte + Fuß):

| # | Abschnitt | Inhalt | ersetzt heute |
|---|---|---|---|
| 1 | Hero „Tipp auf ein Heft“ | Headline-Frage, Subline, 1 CTA, Beispielhefte mit 4 Schritten | Hero mit Schulsuche, Demo-Link, Quiz, Collage, Fächerband |
| 2 | Bis zum Termin | Datum wählen → Beispielplan; Checkliste; „ungefähr bereit“ | Video, Lern-Cockpit (mit Rangliste), Drei Schritte |
| 3 | Was falsch war, kommt wieder | Fehlerheft 1/3/7/14 + Tutor mit Tipps | Funktionen-Bento, Tutor-Nachtblock |
| 4 | Mit deiner Klasse | Gruppe, geteilter Stoff, Kalender; Lehrkräfte in Sie-Form | Gemeinsam lernen, Für Schulen |
| 5 | Gratis, Plus und Eltern | zwei Spalten + drei Eltern-Sätze (unter 14, Werbung, Daten) | Preise |
| 6 | Fragen + Schluss | 5 FAQ, Schluss-CTA | FAQ, Ratgeber-Reihe, Schluss-Nachtblock |

**Hero-Texte (final, für `app/landing-texte.ts` `held`)**
- Headline: **Schularbeit am Freitag? Fang mit einem Foto an.**
- Subline: **Tipp auf ein Heft und schau, was Prepped daraus macht. Mit deinem Stoff geht's genauso.**
- CTA: **Mein Heft hochladen**
- Vertrauenszeile: **Gratis bis 30. Jänner 2027, danach Gratis-Plan · Es startet kein Abo · Keine Werbung**
- Schritt-Etiketten: **Dein Heft · Lernseite · Übung (mit Plus) · Probetest (mit Plus)**
- Ende der Interaktion: **Das war ein echtes Heft. Jetzt deins.**
- Kleingedruckt unter dem Hero: **Unter 14? Fürs Bauen aus Fotos brauchen wir das OK deiner Eltern per Mail.**

Warum „Passt.“ → „Fang mit einem Foto an.“: Die Frage bleibt (stärkstes Asset laut `06-ux-writing.md` §3.2, `09-ceo-wettbewerb.md` §5.6), die Antwort wird eine Handlung statt eines Ergebnisversprechens und nennt den eigenen Stoff schon in der Headline. „Passt.“ als A/B-Kontrolle behalten.

**Reihenfolge der Umsetzung** [Empfehlung]
1. Sofort (S): Cookie-Leiste an den Rand, Hero auf einen CTA, Schulsuche raus, drei falsche Aussagen korrigieren („kommt öfter“, „Nochmal/Kann ich“, Gratis-Übungen, „Sehr gut“ → „ungefähre Note · Plus“).
2. Vor dem 30.1.2027 (M): Konzept B mit **einem** Heft (Mathe), dann Bio/Englisch nachziehen.
3. Danach: Abschnitt 2 mit Datum (D), Abschnitt 4 Klasse (E) nach Teilen-Prüfung.
4. Erst nach Umbau CEO-02: Lernkarten mit „Kann ich / Nochmal“ wieder zeigen.

---

## 6 Markenkommunikations-Basis

### 6.1 Markenkern in einem Satz
**Prepped macht aus deinem eigenen Unterrichtsstoff einen Plan bis zu deiner nächsten Schularbeit – und zeigt dir ehrlich, was noch fehlt.**

(Kurzform für Kopfzeilen und Social: „Dein Heft. Bis Freitag.“ – nur verwenden, wenn der Kontext das Datum klar macht.)

### 6.2 Drei Botschaften-Säulen mit Beweisen (nur echte)

| Säule | Botschaft | Beweise, die heute stimmen | Nicht als Beweis verwenden |
|---|---|---|---|
| **1 Dein Stoff** | Gelernt wird, was im Heft steht, nicht was irgendein Lehrbuch meint. | Upload von Foto/PDF/Word, auch Handschrift auf Foto (`lib/material.ts`); Lernseite mit „Das Wichtigste“ und Kurz-Check (`lib/ki-bau.ts`); echtes Beispielheft auf der Startseite (nach Umsetzung B). | „Tutor kennt dein Heft“ (er kennt die Lernseite); GoodNotes-Handschrift; PowerPoint-Grafiken. |
| **2 Dein Termin** | Prepped weiß, wann's ernst wird, und plant rückwärts. | Prüfung mit Datum → Checkliste, Lernplan, ungefährer Bereit-Wert (gratis); Notenrechner mit LBVO-Hinweis; Probe-Matura im SRDP-Format (Plus); Lehrkraft kann Schularbeitsplan per Foto einlesen (`09-ceo-wettbewerb.md` §5.1–5.2). | „Du weißt genau, ob du bereit bist“; „Note 1“ als Ergebnisversprechen; „auf allen Geräten“ (Checkliste lokal). |
| **3 Ehrlich und sicher** | Tipps statt Lösungen, keine Werbung, und unter 14 entscheiden die Eltern mit. | Tutor-Prompt gibt Tipps (`lib/tutor.ts`); Fehlerheft mit Wiederholung 1/3/7/14 Tage; Eltern-OK per Mail unter 14, Widerruf (`rundgang.md` §2.2); keine Werbung, kein Datenverkauf, KI-Anbieter genannt (`fuer-eltern.txt`); kein Abo in der Startphase. | „Garantiert bessere Noten“; Nutzerzahlen; Schul-Logos; Zitate – gibt es nicht. |

Optionaler Zusatzbeweis [Empfehlung, bewusst entscheiden]: „Gebaut von einem Schüler aus Österreich“. Für Gleichaltrige glaubwürdig und gesprächswürdig, für Eltern möglicherweise ein Fragezeichen (`05-growth.md` §3.3). Auf der Startseite einmal im Eltern-Abschnitt mit Link zu `/ueber-uns`, nicht im Hero.

### 6.3 Tonalität
Prepped klingt wie jemand aus der Oberstufe, der gut erklären kann: direkt, ruhig, konkret, nie von oben herab (übernommen aus `06-ux-writing.md` §4). Du zu Schüler:innen, Sie zu Eltern und Lehrkräften. Österreichisches Schulvokabular (Schularbeit, Test, Matura, Hausübung, Jänner, Angabe, Zweier). Ein Gedanke pro Satz, Website ≤ 20 Wörter pro Satz. Zahlen nur, wenn gemessen. Plus-Funktionen immer mit „mit Plus“. Stakkato („X rein. Y raus.“) höchstens einmal pro Seite.

### 6.4 Do / Don't

| Do | Don't | Warum |
|---|---|---|
| „Schularbeit am Freitag? Fang mit einem Foto an.“ | „Revolutioniere dein Lernen mit KI.“ | Situation statt Floskel; verboten laut Briefing. |
| „Prepped macht aus deinem Heft eine Lernseite mit Fragen.“ | „Dein smarter KI-Lernbegleiter.“ | Sagt, was passiert; „KI-Begleiter“ ist Kategorie (Gemini/ChatGPT gratis). |
| „Was du falsch hattest, kommt nach ein paar Tagen wieder.“ (Fehlerheft) | „Was du nicht kannst, kommt öfter.“ (bei Lernkarten) | Erste Aussage ist gebaut, zweite nicht. |
| „Am Ende eine ungefähre Note von 1 bis 5. Mit Plus.“ | „Probetest: Sehr gut!“ | Note ist geschätzt und Plus. |
| „Du siehst, was du schon kannst und was noch fehlt.“ | „Kein Rätselraten mehr, ob du genug gelernt hast.“ | Bereit-Wert ist Schätzung (`06-ux-writing.md` TXT-009). |
| „Bringt dich drauf. Sagt's dir nicht vor.“ | „Hilft dir drauf.“ | übliche Wendung (TXT-017). |
| „Für Schularbeit, Test und Matura.“ | „Entfalte dein volles Potenzial.“ / „Lernen auf dem nächsten Level.“ | konkret statt leer. |
| „Fotografier dein Heft oder Arbeitsblatt.“ | „Lade deine Materialien in unsere Plattform.“ | Schülerwort statt Behördenwort. |
| „Sie unterrichten? Geben Sie Ihrer Klasse Ihren Stoff frei.“ | „Lehrer:in? Gib deinen Stoff einfach frei.“ | Lehrkräfte siezen, wie in der App. |
| „Gratis bis 30. Jänner 2027. Es startet kein Abo.“ | „Für immer kostenlos!“ / „Alles gratis“ ohne Datum | Nach der Startphase sind Übungen/Probetest Plus. |
| „passt“, „checken“, „draufkommen“ | „lit“, „no cap“, „Digga“ | Umgangssprache ja, künstlicher Slang nein. |
| „Ein Heftfoto aus der Klasse – alle lernen damit.“ (erst nach Teilen-Prüfung) | „25 bereit für Freitag“ | Keine Zahl ohne Daten. |

---

## 7 Verbesserungen im Audit-Format

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Prio | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| LP-01 | Cookie-Hinweis | Verdeckt Hero (Handy ~50 %, Desktop CTA) | `start-handy-fold.png`, `start-desk-fold.png`, `globals.css:1417` | Erster Eindruck = Datenschutztext | Leiste am unteren Rand, ≤ 72 px Desktop / ≤ 120 px Handy, 2 gleich große Knöpfe, Text gekürzt (TXT-027) | Hero wird überhaupt gesehen | S | P0 | `components/CookieBanner.tsx`, `app/globals.css` |
| LP-02 | Hero | 4 konkurrierende Wege | `05-growth.md` §3.1, `Landing.tsx:84–107` | Entscheidungslast | 1 CTA, Schulsuche raus, Demo in den Fuß | Klickrate Registrierung [Annahme] | S | P1 | `app/Landing.tsx`, `landing-texte.ts` |
| LP-03 | Hero-Bühne + Funktionen | Falsche/ungekennzeichnete Versprechen (Kann ich/Nochmal, kommt öfter, Gratis-Übungen, „Sehr gut“) | `01-cpo.md` §3.2, `landing-texte.ts` `held.nochmal/kannIch`, `preise.gratisListe` | Glaubwürdigkeit, Eltern | Texte nach Tabelle §1 ersetzen | Vertrauen, weniger Enttäuschung nach Registrierung | S | P0 | `app/landing-texte.ts`, `app/Landing.tsx` |
| LP-04 | Hero | Kein echtes Ergebnis, nur Mockup | `start.txt:47–70` | USP behauptet, nicht bewiesen | Konzept B „Tipp auf ein Heft“ mit echten, unbearbeiteten Ausgaben | Differenzierung ohne Social Proof | M | P1 | neu `components/oeffentlich/BeispielHeft.tsx`, `/beispiel/[fach]` |
| LP-05 | Hero-Quiz | `ProbierGleich` zeigt generische Mathe-Aufgabe | `ProbierGleich.tsx`, `05-growth.md` §3.1 | zeigt Kategorie statt USP | Frage aus dem Beispielheft, Komponente wiederverwenden | – | S (in LP-04) | P2 | `ProbierGleich.tsx` |
| LP-06 | Startseite gesamt | 11 Abschnitte, 10.490 / 11.002 px | `web-messung.json`, `Landing.tsx` | USP-Satz erst im 5. Block | 6 Abschnitte nach §5 | Scrolltiefe, Ladezeit (heute 2.995 ms) | M | P1 | `app/Landing.tsx`, `app/landing.css` |
| LP-07 | Video | „28 Sekunden“ unbelegt, doppelt | `StartVideo.tsx`, `start.txt` | Erwartungsbruch beim Bauen [Annahme] | Von Startseite entfernen oder Titel ohne Zeit | – | S | P2 | `app/Landing.tsx:194–211` |
| LP-08 | Abschnitt Termin | Termin-Vorteil nur als Dashboard-Bild mit Rangliste | `start.txt` „Lern-Cockpit“ | Gamification statt Plan | Konzept D als Abschnitt 2, `?termin=` an Registrierung | kürzere Aktivierung [Annahme] | M | P2 | `Landing.tsx`, `app/registrieren`, `app/erste-seite/Assistent.tsx` |
| LP-09 | Eltern | Eltern-Argumente nur im Fuß | `05-growth.md` §3.3 | Eltern finden Schutz unter 14 nicht | 3 Sätze im Preis-Abschnitt + Link | Vertrauen Eltern | S | P2 | `landing-texte.ts` |
| LP-10 | Messung | Hero-Interaktion nicht messbar | `05-growth.md` §10 | Konzeptwahl bleibt geraten | Ereignisse `cta_geklickt{ort}`, `beispiel_schritt` | A/B-fähig | S | P1 | `components/NutzungMessen.tsx` |

## 8 Reduktion

- **KEEP:** Frage „Schularbeit am Freitag?“, Haken/Kästchen-Logo, Heftfoto-Motiv, Füllerblau für eigenen Stoff, FAQ, Preisblock (gekürzt), „Es startet kein Abo“.
- **IMPROVE:** Hero-Antwort („Passt.“ → „Fang mit einem Foto an.“), Subline, Preis-Gratisliste, Tutor-Titel.
- **REMOVE:** Fächer-Laufband, „Lern-Cockpit“-Rangliste, Bento „Alles, was du vor dem Test brauchst“, „Drei Schritte. Null Chaos.“, Siegel „Probetest 1 Sehr gut“, „Nochmal / Kann ich“-Mockup.
- **MERGE:** Gemeinsam lernen + Für Schulen → „Mit deiner Klasse“; Tutor + Fehlerheft → „Was falsch war, kommt wieder“; FAQ + Schluss.
- **HIDE:** Demo-Link (nur Fuß, bis Demo-Upload geht).
- **MOVE:** Schulsuche → Fuß/„Ist deine Schule schon dabei?“; Ratgeber-Reihe → `/ratgeber`; Video → `/so-funktionierts` (ohne Zeitversprechen).
- **ADD:** Beispielhefte mit echten Ausgaben, Datumswahl mit Beispielplan, Eltern-Kurzblock, Mess-Ereignisse.

---

## Meine 5 wichtigsten Punkte

1. **Cookie-Hinweis an den Rand – heute.** Solange er Subline und CTA verdeckt, ist jede Hero-Diskussion akademisch.
2. **Ein echtes Beispiel schlägt jeden Slogan.** „Tipp auf ein Heft“ mit unbearbeiteten Ausgaben ist der einzige ehrliche Beweis, den Prepped ohne Nutzerzahlen hat – und der schnellste Realitätscheck für die KI-Qualität.
3. **Frage behalten, Antwort tauschen:** „Schularbeit am Freitag? Fang mit einem Foto an.“ bringt den eigenen Stoff in die Headline und verspricht kein Ergebnis.
4. **Nichts zeigen, was nicht gebaut oder nicht gratis ist:** „Kann ich / Nochmal“, „kommt öfter“, Gratis-Übungen und „Sehr gut“ müssen vor dem 30. Jänner 2027 weg oder gekennzeichnet sein.
5. **Von 11 auf 6 Abschnitte.** Jeder Abschnitt beantwortet eine Frage (Was wird aus meinem Heft? Bis wann? Was, wenn ich's falsch hab? Mit wem? Was kostet's? Noch Fragen?).

## Wo ich anderen Experten widersprechen würde (erwartet)

- **CEO (09):** Die Klasse ist der bessere Burggraben, aber **kein guter Hero heute**. Wer allein auf die Seite kommt, braucht zuerst einen Wert für sich. Klasse als Abschnitt 4, nicht als Headline – und „25 bereit für Freitag“ erst, wenn es Daten dafür gibt.
- **Design (04):** Der vorgeschlagene Hero mit „Foto → Lernseite“ (zwei Objekte) ist mir zu knapp: Er lässt Termin und Probetest weg und sieht damit aus wie jeder Zusammenfassungs-Dienst. Vier Schritte, aber antippbar statt alle gleichzeitig.
- **UX-Writing (06):** Einverstanden mit Alternative 1; ich würde die Subline aber nicht mit „zeigt dir bis Freitag jeden Tag“ schließen – das setzt Erinnerungen voraus, deren Funktion im Rundgang nicht sauber belegt ist. Lieber die Interaktion sprechen lassen.
- **Growth (05):** „Ohne Abo · in 2 Minuten zur ersten Lernseite“ als Mikrozeile nur, wenn die Bauzeit gemessen ist – heute ist sie es nicht.
