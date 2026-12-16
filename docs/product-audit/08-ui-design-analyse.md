# 08 · UI- und Design-Analyse

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

Dieses Kapitel bewertet, wie Prepped aussieht und sich bedient: Identität, Konsistenz zwischen Website und App, Komponenten, Farben und Kontraste, Barrierefreiheit und Handy. Es schlägt ein Token-System vor.

Grundlage ist der Design-Bericht ([DES](anhang/04-design.md)) mit Zählungen aus dem Code und Screenshots, ergänzt um [UX](anhang/02-ux-research.md), [ONB](anhang/03-onboarding.md) und die [Expertendiskussion](anhang/expertendiskussion.md). Alle Kontrastwerte in diesem Kapitel wurden nach WCAG 2.x nachgerechnet.

**Grenzen:** Kein Dunkelmodus-Screenshot, keine Animationen gesehen (nur statische Bilder), keine Reaktion echter Schüler auf den Stil. Das „N“ unten links in App-Screenshots ist das Next.js-Dev-Werkzeug, kein Designelement. Startphase: live 30.1.2027, lokal 31.8.2027 (Testartefakt).

---

## 8.1 Urteil

| Punkt | Befund |
|---|---|
| Note Design | **5,5/10** (DES, von der Diskussion übernommen; 4.12.2026: 6,0) |
| Eigene Identität? | **Teilweise.** Etwa 80 % Trend (Neo-Brutalismus mit Neon-Akzent), etwa 20 % eigen: Kästchen mit Haken, Checkliste, Heft-Motive [Beobachtung + Bewertung DES; der Anteil ist eine Einschätzung, keine Messung] |
| Größtes Problem | nicht Geschmack, sondern **Menge**: Das Design versucht, rund 70 Funktionsschalter sichtbar zu machen, statt sie zu ordnen |
| Teuerster Einzelfehler | Der magische Moment (Seite fertig) hat keine Bühne. Das Ergebnis ist ein Listenlink unter dem Formular (`s2-07-bau-fertig-full.png`). |
| Website gegen App | zwei Produkte: Website laut und lime, App ruhig und schwarz |
| Barrierefreiheit | Fokusring 1,48:1, seit dem 4.12. unverändert |

**Was die Diskussion entschieden hat:**
- **Jetzt:** ein Token-Set und ein sichtbarer Fokusring (P1-26). DES ergänzt: Barrierefreiheit gehört nicht in „später“, sie ist seit dem 4.12. offen.
- **Nicht jetzt:** neue Markenlinie und Füllerblau als „Dein-Stoff“-Farbe. Erst nach dem Pilot (Dissens 7: DES will P2 bis P1, CEO will keinen Rebrand).
- **P0 mit Designanteil:** Ergebnis-Screen nach dem Bau (P0-4, DES-01). DES-02 (Hochladen am Handy) hatte DES als P0, die Diskussion stuft es als P1 ein (P1-19, Gegenstimme DES).

---

## 8.2 Identität: eigen oder generisch?

### Was Prepped gehört (behalten)

| Element | Beleg | Warum es trägt |
|---|---|---|
| Kästchen mit Haken als Logo | `lib/logo.ts` (−9° gedreht, Lime, harter Schatten, drei Funkenstriche) | übersetzt das Versprechen „abhaken, bis du bereit bist“ in ein Zeichen |
| Sprache und Bild greifen ineinander | „Fragen? Abgehakt.“ (`faq-desk-fold.png`), „Schularbeit am Freitag? Passt.“ | echtes Markensystem, nicht nur eine Farbe |
| Schul-Artefakte | Heftfoto mit Karopapier und blauer Handschrift, Tafelbild, „SA am Fr, Kap. 4 + 5“ | österreichische Schulmotive, die kein US-Produkt hat; heute nur Deko-Nebendarsteller |
| Startphase-Ticket auf Preise | `preise-desk-fold.png` | eigenständige Idee |
| Abschnitt „Was Prepped nicht macht“ | Funktionen | ruhigster, ehrlichster Teil der Website |

### Was generisch ist

| Muster | Beleg | Urteil |
|---|---|---|
| Harte Offset-Schatten, schief gedrehte Karten | 105 `rotate(`-Angaben in `components/oeffentlich/css/*.css` und `app/landing.css` | Neo-Brutalismus-Kit 2023/24 [Annahme zur Verbreitung] |
| Dieselbe Hero-Formel auf 16 von 21 Seiten | Pill mit grünem Punkt → Riesen-Headline → ein Wort lime hinterlegt → Haken | nach der dritten Seite Tapete statt Akzent |
| Bento-Raster mit Pastellkarten | Start, Funktionen | Farben ohne Bedeutung: Peach = „Gemeinsam“ auf einer Seite, „Lernseiten & Matura“ auf der nächsten |
| Mono-Versal-Labels | „MITTWOCH, 16. DEZEMBER“, „DEINE ERSTE SEITE · 2 VON 5“ | Designer-Geste, kein Nutzen |
| Mockups von Funktionen, die BETA oder Plus sind | Challenge-Rangliste, Gruppen-Pass, Podcast auf der Website | Versprechen statt Beweis |

**Fazit:** Die Marke steckt im Haken, nicht in den Schatten. [Empfehlung DES] Trend-Anteil halbieren, Haken und Heft zum System machen. Den Haken auch dort zeigen, wo er hingehört: bei richtigen Antworten (heute nur ein blassgrüner Rahmen, `s1-23`, `s1-24`).

---

## 8.3 Befund je Designbereich

| Bereich | Befund [Beobachtung] | Beleg | Bewertung |
|---|---|---|---|
| **Hero Startseite** | Fünf Dinge konkurrieren: Startphase-Pill, Headline, Unterzeile, Schulsuche, Demo-Link, Mini-Quiz, rechts Collage aus fünf schiefen Objekten | `start-desk-fold.png` | gute Headline, zu viel daneben |
| **Startseite gesamt** | 10 490 px, 11–12 Abschnitte, 3 schwarze „Nacht“-Blöcke; im Abschluss „Be [Logo] prepped“ eine sichtbare Lücke, wirkt wie Layoutfehler | `start-desk-full.png` | zu lang |
| **Typografie** | 5 Familien (Inter, Inter Tight, JetBrains Mono, Caveat, Literata); **45** verschiedene px-Schriftgrößen (am 4.12.: 77), halbe Pixel; Kleintexte oft 13–14 px in Grau | `app/layout.tsx:65`, `components/oeffentlich/css/basis.css`, `app/globals.css:16` | besser, aber kein System |
| **Farbe** | Kern gut (Papier, Tinte, Lime). Lime als Text oder Linie unsichtbar. **140** Hex-Werte. Zusatzfarben ohne Bedeutung (Sky, Peach, Lila, BETA-Lavendel, Rosa für „Schularbeit“, Gold-Punkte). Zwei Token-Systeme mit verschiedenen Namen (`--paper/--ink` gegen `--seite/--tinte`) plus `public/prepped-inhalt.css` | `lib/stile/checkliste.css`, `basis.css` | Drift |
| **Abstände, Layout** | **33** verschiedene `gap`-Werte, 429 `padding`-Deklarationen, **29** Radien (Tokens nur in ≈ 107 von über 1 000 Angaben), **155** Schatten, 54 Verläufe. App-Container springt zwischen ≈ 790 und 1 240 px | `app/globals.css` `.seite` | keine Skala |
| **Icons** | eigene Linien-Icons (`components/Ikon.tsx`, 398 Zeilen) neben **542** Emoji-Vorkommen in .ts/.tsx (✓ 137, ✕ 36, 👎 24, 👍 21 …) | `s4-suche-strg-k.png`, `s6-09` | zwei Icon-Sprachen |
| **Buttons** | Primärfarbe kippt: Website lime, App schwarz. In der App sind beide primär (`leer-heute.png`: „Code eingeben“ lime und „Fragen“ schwarz; `s1-20`: „Zur Startseite“ lime über „Seite ansehen“ schwarz). Deaktivierte Knöpfe grau mit weiter sichtbarem Lime-Schatten | `s2-02`, `s1-21`, `s1-14` | Hierarchie unklar |
| **Karten** | mindestens 8 sichtbare Stile, 155 Karten-Klassen. Karte in Karte in Karte (Kurz-Revanche auf Heute) | `s6-11…png` | Seite besteht aus Rahmen |
| **Navigation** | Desktop-Kopf klar; Farbmodus braucht keinen Platz in der Hauptleiste. Handy-Leiste gut, aber „Lernen“ öffnet 12 Kacheln. Schwebende Feedback- und Tutor-Pillen überlagern Inhalt | `s4-menue-lernen-handy.png`, `s8-04-bio-lernseite-handy.png` | Funktionsfülle in einer Schublade |
| **Animation, Feedback** | 100 `@keyframes`, Modul `components/wow/*` mit Einstellung „Bewegung“. Richtige Antwort ohne Haken-Moment. Fehler „Fehler der KI (?) … (Fehler-Nr. QN5MLB)“ technisch statt menschlich | `s1-23`, `s7-04` | Wirkung nicht beobachtet [Annahme] |
| **Informationsdichte** | Heute erfahren: mindestens 5 Antworten auf „Was soll ich jetzt tun?“. Hochladen: 11 Steuerelemente, am Handy kein Upload im ersten Bildschirm | `s6-11…png`, `leer-hochladen-handy.png` | zu voll |
| **Abzeichen** | **46** Badge-Klassen; auf einem Screen 7× BETA, Plus-Varianten, Status-Chips | `s2-16-uebungen-full.png` | Abzeichen schieben ungeklärte Produktfragen auf die Oberfläche |
| **Datumsfeld** | `mm/dd/yyyy` in deutscher Oberfläche | `s2-11-pruefung-eintragen.png` | Österreich erwartet TT.MM.JJJJ |
| **Lernseite** | editorial, Prep-Liste rechts, KaTeX, Merke-Kasten | `s6-04` | **bester Screen der App, behalten** |

### Website gegen App

| Merkmal | Website | App |
|---|---|---|
| Hauptknopf | Lime, 16-px-Radius, 4-px-Schatten, 17 px | Schwarz, 12-px-Radius, 3-px-Lime-Schatten, 15 px |
| Karten | Sticker, harter Schatten, gedreht, Pastell | weiß, 1-px-Linie, weich, gerade |
| Headline-Akzent | Lime-Block hinter einem Wort + Haken | Lime-Unterstrich unter dem ganzen Titel |
| Tokens | `.oe --seite/--tinte` (`basis.css`) | `--paper/--ink` (`checkliste.css`) |
| Fließtext | 17 px | 16,5 px |
| Dunkle Flächen | große „Nacht“-Sektionen | fast keine |

[Beobachtung] Wer von prepped.at kommt, landet in einem ruhigeren, anderen Produkt. [Empfehlung DES] „Website ruhiger, App wärmer“, Treffpunkt in der Mitte; Primärknopf überall Lime.

---

## 8.4 Komponenteninventar und Konsolidierung

| Familie | Heute | Ziel | Aktion |
|---|---|---|---|
| Buttons | `.knopf` in 7 Kombinationen (`geist klein` 385×, Standard 142×, `klein` 119×, `geist` 85×, `lime` 46×, `warn klein` 36×, `hell` 32×) + 43 Sonderklassen + `.o-knopf` mit 3 Varianten | **4 Varianten × 2 Größen**: `primary` (Lime), `secondary` (weiß, Tinte-Rand), `quiet` (Text), `danger` (nur Löschen); `md` 44 px / `sm` 36 px. Deaktiviert: ohne Schatten, 40 % Deckkraft, Grund daneben | MERGE |
| Karten | ≥ 8 Stile, 155 Klassen | **3**: Fläche (Abschnitt ohne Rahmen), Karte (weiß, 1 px, 16 px Radius), Sticker (2 px Tinte + harter Schatten, höchstens einer pro Screen) | MERGE |
| Badges/Chips | 46 Klassen, ≈ 12 sichtbare Arten | **3**: Status (Text + Punkt), Plus (ein Stil, nur an Sperrstellen), Filter-Chip. BETA → „Neu“ (Diskussion 4.3) | REMOVE/MERGE |
| Headline-Akzent | 4 Stile | 1: Lime-Marker hinter einem Wort; Haken nur auf Start und Erfolgs-Screens | MERGE |
| Leerzustand | gestrichelte Box in der Karte | ersetzt den Block; höchstens einer pro Screen | IMPROVE |
| Fortschritt | Balken (4 Stile), Ring, 5 Wochenbalken + 7 Punkte, Text, Mono-Zähler | ein Balken + Haken-Zähler; Ring weg (fällt mit Tagesziel) | MERGE |
| Icons | `Ikon.tsx` + 542 Emoji | nur `Ikon.tsx`; Emoji höchstens im Tutor-Chat | REMOVE |
| Schwebendes | Feedback-Pille, Tutor-Pille, mobile Feedback-Blase, Tooltips | ein schwebender Tutor-Knopf; Feedback ins Konto und in die Fußzeile | REMOVE/MOVE |
| Hinweise | „Neu hier?“-Leiste, „Bevor du hochlädst“, Startphase-Pill, „Neu bei Prepped“, Tour, Seiten-Tooltips, Fehlerbalken | eine Hinweis-Komponente; Tour ≤ 4 Schritte | MERGE |
| Schriften | 5 Familien | 3: Inter Tight (Display), Inter (Text), Caveat nur für Heft-Notizen; Mono nur für Zahlen und Timer; Literata weg | REMOVE |
| Ergebnis-Screen | fehlt | neu: 3 Objekte (Lernseite, Karten, Übungen), ein Primärknopf, Haken-Animation | ADD (P0-4) |

---

## 8.5 Neues Token-System

Ein Set für Website und App. Die `.oe`-Variablen der Website werden auf dieselben Werte gemappt. Vorschlag aus [DES §5.2–5.5](anhang/04-design.md), Kontraste nachgerechnet.

### 8.5.1 Farben

Kontrast nach WCAG 2.x; „Papier“ = `#F2F2EC`, „Karte“ = `#FFFFFF`, Dunkel „Papier“ = `#0E0F0C`, Dunkel „Karte“ = `#1A1B17`. AA verlangt 4,5:1 für normalen Text, 3:1 für große Schrift und UI-Grenzen.

| Token | Hell | Dunkel | Verwendung | Kontrast hell (Papier / Karte) | Kontrast dunkel (Papier / Karte) |
|---|---|---|---|---|---|
| `--c-papier` | `#F2F2EC` | `#0E0F0C` | Seitenhintergrund | – | – |
| `--c-karte` | `#FFFFFF` | `#1A1B17` | Karten | – | – |
| `--c-flaeche` | `#E9E9E1` | `#22231E` | Felder, ruhige Flächen | – | – |
| `--c-linie` | `#E4E4DE` | `#2C2D27` | 1-px-Linien | – | – |
| `--c-tinte` | `#111111` | `#F2F2EC` | Text, UI | **16,8 / 18,9** | 17,1 / 15,4 |
| `--c-text-2` | `#55554F` | `#A3A398` | Nebentext | 6,68 / 7,50 | 7,55 / 6,80 |
| `--c-text-3` | `#6B6B64` (ersetzt `#8A8A82`) | `#8D8D82` | Hinweise, Meta | 4,78 / 5,37 | 5,74 / 5,16 |
| `--c-lime` | `#C6F432` | `#C6F432` | Flächen: Primärknopf, Erfolg, Markierung. **Nie** als Text oder Linie auf Hell | Tinte auf Lime: 14,7 | – |
| `--c-lime-text` | `#4D6B00` | `#C6F432` | Lime als Text/Icon | 5,47 / 6,14 | 15,0 / 13,5 |
| `--c-fokus` | 2 px `#111111` + 4 px Lime-Halo | 2 px `#C6F432` | Fokusring (ersetzt `#A9D915`) | Ring 16,8 | Ring 15,0 |
| `--c-fueller` | `#1D3F9E` | `#9DB3F5` | Heft-Notizen; als „Dein Stoff“-Farbe erst nach dem Pilot (Dissens 7) | 8,28 / 9,30 | 9,34 / 8,41 |
| `--c-richtig` | `#1E7A3C` | `#6FD08C` | Status richtig | 4,79 / 5,38 | 10,1 / 9,13 |
| `--c-falsch` | `#B42318` | `#FF7A5C` | nur Fehler | 5,85 / 6,57 | 7,50 / 6,75 |
| `--c-hinweis` | `#8A5A00` | `#F2C94C` | Warnung | 5,27 / 5,93 | 12,1 / 10,9 |

**Heutige Problemwerte zum Vergleich:**

| Farbe heute | Wo | Kontrast auf Papier | Urteil |
|---|---|---|---|
| `#A9D915` `--lime-tief` | Fokusring (`app/globals.css:92, 133, 171`; `lib/stile/checkliste.css:67`; `basis.css`) | **1,48** (auf Weiß 1,66) | fällt durch, auch gegen 3:1 für UI-Grenzen |
| `#C6F432` Lime | als Text oder Linie | 1,14 | unsichtbar |
| `#8A8A82` `--leise` | Hilfetexte (`lib/stile/checkliste.css:63`) | 3,09 | unter AA für normalen Text |
| `#75756C` `--leise` dunkel (App) | Hilfetexte im Dunkelmodus | 4,14 auf `#0E0F0C` | knapp unter AA [aus DES-Werten nachgerechnet] |

**Korrektur gegenüber DES:** DES nennt für `--c-tinte` 17,6:1. Nachgerechnet sind es **16,8:1 auf Papier** und 18,9:1 auf Weiß. Am Ergebnis ändert das nichts, beides liegt weit über AA. Die DES-Werte für `--c-text-2` dunkel (6,8) gelten auf der dunklen Karte, auf dunklem Papier sind es 7,55.

**Streichen:** `--sky`, `--peach`, `--lila`, BETA-Lavendel, Rosa für „Schularbeit“, Gold-Punkte. Fachfarben bleiben nur als 8-px-Punkt.

### 8.5.2 Typografie (8 Stufen, ganze Pixel)

| Token | Größe / Zeilenhöhe | Schrift | Laufweite | Wofür |
|---|---|---|---|---|
| `display-xl` | clamp(48, 8vw, 96) / 0.95 | Inter Tight 800 | −0,04em | nur Website-Hero |
| `display` | clamp(36, 5vw, 56) / 1.0 | Inter Tight 800 | −0,035em | Seiten-H1 Website, Erfolgsscreen |
| `h1` | 32 / 1.1 (Handy 28) | Inter Tight 800 | −0,03em | App-Seitentitel |
| `h2` | 22 / 1.2 | Inter Tight 700 | −0,02em | Abschnitt |
| `h3` | 18 / 1.3 | Inter Tight 700 | −0,01em | Kartentitel |
| `body-l` | 18 / 1.55 | Inter 400 | 0 | Lernseite, Lead |
| `body` | 16 / 1.5 | Inter 400/600 | 0 | Standard |
| `small` | 14 / 1.45 | Inter 500 | 0 | Meta, Hinweise (nie kleiner) |
| `zahl` | 14 / 1 | JetBrains Mono 600, tabular | 0 | nur Zahlen, Timer, Zähler |

Mono-Versal-Labels („MITTWOCH, 16. DEZEMBER“) werden `small` in normaler Schreibung („Mittwoch, 16. Dezember“).

### 8.5.3 Abstände, Radien, Schatten

| Gruppe | Werte | Regel |
|---|---|---|
| Abstände (4-px-Basis) | `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 24 · `--s-6` 32 · `--s-7` 48 · `--s-8` 64 · `--s-9` 96 | in der Karte `s-4`; innerhalb einer Gruppe `s-3`; zwischen Blöcken `s-6` (App) / `s-8` (Website); Website-Sektionen `s-9` |
| Radien | `--r-s` 8 (Chips, Felder) · `--r-m` 12 (Knöpfe) · `--r-l` 16 (Karten) · `--r-xl` 24 (Sticker, Modal) · 999 (Pillen) | statt 29 Werten |
| Schatten | `--sh-sticker: 4px 4px 0 var(--c-tinte)` · `--sh-schwebend: 0 12px 32px rgba(17,17,17,.12)` | statt 155 Deklarationen |
| Container | App 1 040 px, Lese-Spalte 680 px | linke Kante springt nicht mehr |

### 8.5.4 Kartenregeln

1. Eine Karte nur, wenn der Inhalt als Ganzes anklickbar ist oder als Objekt abgehakt wird (Thema, Prüfung, Lernkarte). Sonst Abschnitt auf Papier.
2. Nie Karte in Karte. Innen trennen Linien oder Abstand.
3. Der Leerzustand ersetzt den Block. Keine gestrichelte Box im Block.
4. Höchstens ein Sticker (harter Schatten) pro Screen: das, was jetzt zählt.
5. Ab mehr als 4 gleichartigen Dingen eine Liste statt eines Kachelrasters.
6. Formulare sind keine Karten. Nur die Upload-Fläche ist ein Objekt.
7. Farbe auf Karten nur mit Bedeutung (Lime = erledigt, bereit, Hauptaktion).

**Umsetzung** [Empfehlung DES]: eine Token-Datei, `.oe`-Variablen darauf mappen, Stylelint-Regel „nur Tokens“ gegen neue Roh-Pixel und Hex-Werte. Die volle Skalen-Umstellung (DES-19) ist groß (L); Token-Datei und Fokusring sind klein und gehören laut Diskussion jetzt umgesetzt.

---

## 8.6 Barrierefreiheit

| Thema | Befund | Beleg | Lösung | Aufwand |
|---|---|---|---|---|
| **Fokusring** | `--lime-tief #A9D915` mit 1,48:1 auf Papier. Tastaturnutzer sehen den Fokus praktisch nicht. Seit dem 4.12. unverändert. | `app/globals.css:92, 133, 171`; `lib/stile/checkliste.css:67`; `basis.css` `outline:3px solid var(--lime-tief)` | 2 px Tinte `#111111` (16,8:1) plus 4 px Lime-Halo als Außenring. Im Dunkelmodus 2 px Lime (15,0:1). Gilt für `:focus-visible` überall | S (DES: „in einer Stunde behoben“) |
| Hilfetext-Kontrast | `--leise #8A8A82` 3,09:1 | `lib/stile/checkliste.css:63` | `#6B6B64` (4,78:1) | S |
| Lime als Text | 1,14:1 | diverse | `--c-lime-text #4D6B00` (5,47:1) | S |
| Rot als neutrale Kategorie | „Schularbeit“ rosa/rot | `s2-13-pruefung-detail.png` | Kategorie als Text, Rot nur für Fehler | S |
| Deaktivierte Knöpfe | sehen kaputt aus, kein Grund genannt | `s2-02`, `s1-21` | Grund neben dem Knopf | S |
| Tour-Hinweis „Strg+K“ am Handy | Bedienhinweis passt nicht zum Gerät | rundgang.md §5.2 | gerätabhängiger Text | S |
| Schwebende Elemente | überlagern Text und Leiste | `s6-11-…-handy`, `s8-04-…-handy` | nur Tutor schwebt | S |

[Annahme] Für Schulen und öffentliche Vergaben ist Barrierefreiheit ein Prüfpunkt. DES nennt das als Risiko für das Schulgeschäft.

---

## 8.7 Mobile Darstellung

| Stärke | Beleg |
|---|---|
| Tab-Leiste unten mit großem „+“ | `s6-11-…-handy` |
| Große Touch-Flächen im Lernen-Blatt | `s4-menue-lernen-handy.png` |
| Lernkarte am Handy gut | `s1-22-handy` |

| Schwäche | Beleg | Folge |
|---|---|---|
| Cookie-Banner deckt ≈ 50–60 % des ersten Bildschirms inkl. „Passt.“ | `start-handy-fold.png`, auch Preise, Funktionen, Demo | erster Eindruck = Rechtstext |
| Seite 11 002 px ≈ 16,6 Bildschirme; erster Produktbeweis nach ≈ 1,5 Bildschirmen | `research/web-messung.json` | Länge |
| Hochladen ohne sichtbares Upload-Element im ersten Bildschirm | `leer-hochladen-handy.png` | Kernweg versteckt |
| Feedback-Blase über Inhalt und Leiste | `leer-heute-handy-full.png` (über „Ziel ändern“), `s8-04-…-handy` | Unruhe |
| Tooltip „Hängst du irgendwo?“ verdeckt den Seitentitel | `s8-04-bio-lernseite-handy.png` | Lesbarkeit |
| Tour-Karten über fast dem ganzen Bildschirm; Demo: Demo-Leiste + Tour + Tab-Leiste lassen kein Produkt sichtbar | `s3-12-demo-heute-handy.png` | Overlay-Müdigkeit |
| Display-Headlines mit enger Laufweite: Ober- und Unterlängen berühren sich | `start-handy-fold.png` | an der Grenze |
| Lernen-Blatt mit 12 Kacheln, „Mein Sto…“ abgeschnitten | `s4-menue-lernen-handy.png` | Navigation als Funktionsliste |

---

## 8.8 Verbesserungen (Kapitel 8)

Konsolidierte IDs PA-801 ff. Quell-IDs in Klammern. Prioritäten nach der [Expertendiskussion](anhang/expertendiskussion.md); wo DES anders priorisiert, steht es dabei.

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| PA-801 (P1-26; DES-04) | Fokusring global | 1,48:1, seit 4.12. offen | `app/globals.css:92, 133, 171`; `lib/stile/checkliste.css:67`; `basis.css` | Tastatur-Nutzung, Schulvergabe | 2 px Tinte + 4 px Lime-Halo (`--c-fokus`) | Schultauglichkeit | S | P1 (DES: „nicht später“) | `lib/stile/checkliste.css`, `app/globals.css`, `components/oeffentlich/css/basis.css` |
| PA-802 (P1-26; DES-07, DES-20) | Tokens Website/App | zwei Token-Dateien mit Dunkel-Drift, `--leise` 3,09:1 | `checkliste.css` gegen `basis.css` | zwei Produkte, Pflegeaufwand | ein Token-Set (8.5.1), `.oe` darauf mappen, `#6B6B64` | Vertrauen, Tempo | M | P1 | `lib/stile/checkliste.css`, `components/oeffentlich/css/basis.css`, `public/prepped-inhalt.css` |
| PA-803 (P0-4; DES-01) | Ergebnis-Screen | magischer Moment ohne Bühne | `s2-07-bau-fertig-full.png`, `s1-20` | Ergebnis wird übersehen | Screen mit 3 Objekten, 1 Primärknopf, Haken-Animation | Aktivierung | M | **P0** | `components/StoffHochladen.tsx`, `components/ErsteSeiteStart.tsx`, `components/StoffBauKarten.tsx` |
| PA-804 (P1-19; DES-02) | Hochladen am Handy | erster Bildschirm nur Text | `leer-hochladen-handy.png` | Kernweg versteckt | Upload-/Kamera-Fläche als erstes Element | Aktivierung | M | P1 (DES: P0) | `components/StoffHochladen.tsx`, `app/mobil-*.css` |
| PA-805 (DES-08) | Buttons | 7 Kombinationen + 43 Sonderklassen; zwei Primärfarben; Disabled mit Schatten | `s1-20`, `s2-02` | Hierarchie unklar | 4 Varianten × 2 Größen, Primär überall Lime | Klarheit | M | P2 | `app/globals.css` `.knopf*` |
| PA-806 (DES-11) | Schwebende Elemente | Feedback- und Tutor-Pillen, Feedback-Blase, Tooltip über dem Titel | `s6-11-…-handy`, `s8-04-…-handy` | Lesbarkeit | nur Tutor schwebt; Feedback ins Konto und in die Fußzeile | Lesequalität | S | P1 | `components/FeedbackKnopf.tsx`, `components/TutorSeitenchat.tsx`, `app/mobil-schwebend.css`, `components/SeitenHinweis.tsx` |
| PA-807 (DES-17, Diskussion 4.3) | Abzeichen | 46 Klassen, 7× BETA, Rot für Kategorie | `s2-16-uebungen-full.png`, `s2-13` | Rauschen, „unfertig“-Signal | 3 Badge-Typen; BETA → „Neu“ | Qualitätseindruck | S | P1 (BETA sofort) | `components/BetaAbzeichen.tsx`, `components/PlusAbzeichen.tsx` |
| PA-808 (DES-12) | Antwort-Feedback | richtige Antwort ohne Haken-Moment | `s1-23`, `s1-24` | kein Belohnungsgefühl im Kernablauf | Lime-Haken-Animation aus `components/wow/haken.css` | Motivation | S | P2 | `components/wow/haken.css`, `components/bloecke/*` |
| PA-809 (DES-13, DES-14, DES-15) | Website-Hero und -Stil | 1 Hero-Formel auf 16 Seiten, Pastell-Bento ohne Bedeutung | `*-desk-fold.png`, `funktionen-desk-full.png` | Abnutzung, generischer Look | Haken-Headline nur Start, Preise, Erfolg; Pastell streichen | Eigenständigkeit | M | P2 | `components/oeffentlich/css/basis.css`, `seiten.css`, `app/landing.css` |
| PA-810 (DES-18, DES-26) | Icons, Schriften | 542 Emoji, 5 Schriftfamilien | `s4-suche-strg-k.png`; `app/layout.tsx` | uneinheitlich, Ladezeit | Emoji in UI → `Ikon`; Literata weg, Mono nur für Zahlen | Qualitätseindruck | M | P3 | `components/Ikon.tsx`, `app/layout.tsx` |
| PA-811 (DES-19, DES-24) | Skalen, Container | 45 Schriftgrößen, 29 Radien, 33 gap-Werte, 155 Schatten; Container 790–1 240 px | grep-Zählung DES | Drift | Skalen 8.5.2–8.5.3, Stylelint „nur Tokens“, App 1 040 px | Wartbarkeit | L | P2 | alle CSS-Dateien, `app/globals.css` |
| PA-812 (DES-25) | Datumsfeld | `mm/dd/yyyy` | `s2-11-pruefung-eintragen.png` | Verwirrung | Datumswähler TT.MM.JJJJ mit „in 3 Tagen / nächste Woche“ | UX-Qualität | S | P2 | Prüfung-Eintragen-Formular |
| PA-813 (DES-21, P1-5) | Fehlerzustand | „Fehler der KI (?) … (Fehler-Nr. …)“ | `s7-04-…png` | verunsichert | „Das hat nicht geklappt. Dein Foto ist gespeichert. [Nochmal bauen]“, Code klein | Vertrauen | S | P1 | Upload-Verlauf, `components/StoffTexte.ts` |
| PA-814 (Dissens 7; DES-Kap. 5.1) | Markenlinie „Heft, Haken, Füller“ | Füllerblau als „Dein-Stoff“-Farbe | `components/wow/wow.css:69` | USP sichtbar machen | **nach dem Pilot**; DES will früher, CEO keinen Rebrand | offen | M | nach Pilot | – |

**Für das Design-Artefakt geeignet** [Empfehlung]: Website-Knopf neben App-Knopf (heute) gegen einen Knopf (Soll); Fokusring vorher/nachher mit Kontrastwert; Farbpalette mit Kontrasten; Ergebnis-Screen als Wireframe.
