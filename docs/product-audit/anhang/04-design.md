# Agent 4 – Creative Direction & UI-Design-Audit Prepped (Stand 16.12.2026)

Rolle: Creative Director / Senior UI Designer. Maßstab: internationale Consumer-Produkte (Duolingo, Linear, Arc, Notion, Headspace) als Qualitätsniveau, nicht als Vorlage.
Grundlage: 42 Web-Screenshots (alle 21 Seiten als Desktop-Fold, Handy-Folds von Start, Preise, Funktionen, Demo, sowie Ganzseiten von Start, Funktionen, Preise, So funktioniert's, Demo, Ratgeber in Ausschnitten), 42 App-Screenshots (Liste unten), Code: `lib/stile/checkliste.css`, `app/globals.css`, `components/oeffentlich/css/basis.css`, `public/prepped-inhalt.css`, `lib/logo.ts`, `app/layout.tsx`, alle 70 CSS-Dateien außerhalb `node_modules/.next` (11.919 Zeilen), Klassen-Zählung per grep.

Gesehene App-Screenshots: leer-heute-full, leer-heute-handy-full, s1-09, s1-11, s1-19-bau-2, s1-20, s1-21-full, s1-22-handy, s1-23, s1-24, s1-25-full, s1-31, s2-02-full, s2-04-bau-2, s2-05, s2-07-full, s2-11, s2-13, s2-16-full, s2-24, s3-12-handy, s4-menue-lernen-handy, s4-suche-strg-k, s4-tour-03, s5-01, s5-06, s6-03-full, s6-04, s6-08, s6-09, s6-11-full, s6-11-handy, s7-04, s8-01, s8-04-handy, leer-konto, leer-konto-darstellung, leer-gruppen, leer-pruefungen, leer-tutor-handy, leer-hochladen-handy, s1-14.

Wichtige Einschränkung: Es gibt **keine Screenshots im Dunkelmodus** (grep „dunkel“ in `rundgang.md` findet nur Einstellungstexte). Dunkelmodus bewerte ich nur über die Tokens im Code. Der runde „N“-Knopf unten links in allen App-Screenshots ist das Next.js-Entwicklerwerkzeug der lokalen Instanz, nicht Teil des Produkts – ich werte ihn nicht als Fehler. Die KI war ein Mock, deshalb stehen in Inhalten Platzhalter wie „P37 Frage: 2+2?“; das bewerte ich nicht als Designfehler.

---

## 0. Urteil in fünf Sätzen

1. [Beobachtung] Die öffentliche Website hat eine **kräftige, sofort wiedererkennbare Oberfläche** (Riesen-Headline, Limetten-Markierung, Haken, harte Schatten, schief gestellte „Sticker“). Sie ist aber **zu 80 % Stil eines Trends** (Neo-Brutalismus mit Neon-Akzent, wie er seit etwa 2023 in Indie-SaaS-, Portfolio- und Gumroad-artigen Seiten verbreitet ist) und **nur zu 20 % eigene Idee** – die eigene Idee ist der **Haken/die Checkliste**, und die ist stark.
2. [Beobachtung] Die App sieht aus wie **ein anderes, ruhigeres Produkt**: weiße, weich gerundete Karten mit 1-px-Linie statt harter Sticker; der Hauptknopf ist schwarz statt limettengrün. Wer von prepped.at kommt, landet in einer Notion-artigen Kartenwand.
3. [Beobachtung] Das größte Designproblem ist nicht Geschmack, sondern **Menge**: Heute für erfahrene Nutzer hat 11 Blöcke und rund 30 klickbare Ziele (s6-11-heute-nach-woche-full.png), „Üben“ zeigt 11 gleich gewichtete Kacheln mit 7 BETA- und 3 Plus-Abzeichen (s2-16-uebungen-full.png). Das Design versucht, ~70 Funktionsschalter sichtbar zu machen, statt sie zu ordnen.
4. [Beobachtung] Der **magische Moment** (Stoff hochgeladen → Lernseite fertig) hat **keine eigene Bühne**: Nach dem Bauen steht das Ergebnis als unterstrichener Link „Lineare Funktionen · ✓ fertig“ in einer Liste unter einem Formular (s2-07-bau-fertig-full.png). Das ist der teuerste Designfehler des Produkts.
5. Gesamtnote Design: **5,5 / 10** (4.12.2026: 6,0). Marke und Lernseite sind besser geworden, Token-Drift ist kleiner geworden, aber Funktionsdichte und Abzeichen-Inflation haben zugenommen, und der Fokusring hat immer noch 1,48:1 Kontrast.

---

## 1. Visuelle Identität: eigenständig oder Trend-Kopie?

### 1.1 Was wirklich Prepped gehört (KEEP)

- **Das Kästchen mit Haken als Logo** (`lib/logo.ts`: um −9° gedrehtes Limetten-Kästchen, harter Schatten, drei Funkenstriche). Es übersetzt das Produktversprechen („abhaken, bis du bereit bist“) in ein Zeichen. Das ist die eigenständigste Entscheidung im ganzen System. [Beobachtung]
- **Sprache und Bild greifen ineinander**: „Fragen? Abgehakt.“ (faq-desk-fold.png), „Schularbeit am Freitag? Passt.“ (start-desk-fold.png), Checklisten als UI-Element (Prep-Liste in s6-04-lernseite-schueler-a.png). Das ist ein echtes Markensystem, nicht nur eine Farbe.
- **Schul-Artefakte**: Heftfoto mit karierter Seite und blauer Handschrift im Hero (start-desk-fold.png), Tafelbild in Dunkelgrün auf Für-Schulen (fuer-schulen-desk-fold.png), „SA am Fr, Kap. 4 + 5“. Das sind österreichische Schulmotive, die kein US-SaaS hat. Sie werden aber nur als Deko-Nebendarsteller verwendet.

### 1.2 Was Trend ist (IMPROVE/REMOVE)

- Harte Offset-Schatten (`--schatten-sticker: 5px 6px 0`, `--schatten-knopf: 4px 4px 0`), schief gedrehte Karten (105 `rotate(`-Angaben allein in `components/oeffentlich/css/*.css` und `app/landing.css`), Pastellflächen Sky/Peach/Lila, Mono-Labels in Versalien („LERNKARTE 3 / 18“), Pill-Badges mit grünem Punkt. Das ist das 2023/24er Neo-Brutalismus-Kit. [Annahme: Verbreitung aus Designbeobachtung, nicht gemessen]
- **Jede Seite hat dieselbe Hero-Formel**: Pill-Badge mit grünem Punkt → zweizeilige Riesen-Headline → ein Wort limettengrün hinterlegt → handgezeichneter Haken daneben. Belegt auf Start, Funktionen, Preise, So funktioniert's, Demo, Für Schulen, Ratgeber, Für Eltern, Firmen, FAQ, Über uns, Kontakt, Presse, Hilfe, Notenrechner, Schulen (alle *-desk-fold.png). 16 von 21 Seiten. Nach der dritten Seite ist das kein Akzent mehr, sondern Tapete. Duolingo oder Headspace haben auch starke Wiedererkennung, wechseln aber die Komposition je Seite.
- **Bento-Grids mit Pastellkarten**: Start „Alles, was du vor dem Test brauchst“ (5 Karten in 4 Farben), Funktionen „Üben, bis es sitzt“ und „Nie wieder ‚Was kommt dran?‘“ (je 4 Karten in 3–4 Farben), Funktionen-Hero (5 Kacheln in Lime/Schwarz/Sky/Peach/Lila) – crops von start-desk-full.png und funktionen-desk-full.png. Die Farben tragen **keine Bedeutung** (Peach = „Gemeinsam“ auf einer Seite, Peach = „Lernseiten & Matura“ auf der nächsten).

**Fazit Identität:** Prepped hat eine Marke, aber sie steckt im Haken, nicht in den Schatten. Empfehlung: Den Trend-Anteil halbieren und den eigenen Anteil (Haken, Heft, Füllerblau, Checkliste) zum System machen (siehe Kap. 5).

---

## 2. Designbefunde je Bereich

### 2.1 Öffentliche Website

**Hero Startseite** (start-desk-fold.png, start-handy-fold.png, crop start-desk-full-0)
- [Beobachtung] Gute Headline, gute Typo-Wucht, gutes Bildversprechen „Foto rein. Lernseite raus.“ – aber im Hero konkurrieren **fünf Dinge**: Startphase-Pill, Headline, Unterzeile, Schulsuche-Feld mit „Finde deine Schule“ (schwarz), „Erst mal ohne Anmeldung ausprobieren“, ein Mini-Quiz „Probier's gleich 1/3“ und rechts eine Collage aus fünf schiefen Objekten (Heftfoto, Lernseite, „12 Übungen fertig“, Lernkarte, Probetest-Siegel). Laut `texte-web/start.txt` stehen „Kostenlos starten“, „Schule suchen“, „Finde deine Schule“ und „Erst mal ohne Anmeldung ausprobieren“ alle im Hero.
- [Beobachtung] Der Cookie-Banner deckt auf Desktop das linke untere Viertel inklusive der CTAs ab, auf dem Handy **rund 50 % des ersten Bildschirms** inklusive des Headline-Pointe-Worts „Passt.“ (start-handy-fold.png, identisch auf preise-, funktionen-, demo-handy-fold.png). Der Banner selbst hat drei Knöpfe, zwei davon gleich schwarz gewichtet.
- [Beobachtung] Mobile: Die Collage wird zum senkrechten Stapel schiefer Karten; bis zum ersten echten Produktbeweis muss man ca. 1,5 Bildschirme scrollen (crop start-handy-full-0). Seitenhöhe Start Handy: 11.002 px = ~16,5 iPhone-Bildschirme (`research/web-messung.json`).

**Startseite gesamt** (start-desk-full.png, 10.490 px): 11 Abschnitte, davon 3 schwarze „Nacht“-Blöcke mit radialem Limetten-Schein, 1 Laufband mit Fächern, 1 Video, 1 Bento, 1 Preisblock, 1 Ratgeber-Kartenreihe, FAQ, Abschluss „Be [Logo] prepped“. Im Abschluss steht zwischen Logo und „prepped“ eine sichtbare Lücke (crop start-desk-full-4, funktionen-desk-full-2) – wirkt wie ein Layoutfehler, nicht wie Absicht.

**Funktionen** (funktionen-desk-full.png): Fünf nummerierte Kapitel mit Outline-Ziffern „01…05“, jedes mit Kartenraster. Sauber gebaut, aber es ist ein **Feature-Katalog**: 20+ Karten. Der Abschnitt „Was Prepped nicht macht“ mit gestrichelten Rahmen ist der beste, weil ehrlichste und ruhigste.

**Preise** (preise-desk-fold.png, preise-desk-full-1): Das „Startphase-Ticket“ mit Perforation und Abriss-Loch ist eine starke, eigenständige Idee. Die Vergleichstabelle danach ist gut lesbar, Plus-Spalte limettengrün getönt. Problem: vier Spalten (Gratis/Plus/Schul-Plan/Schulen & Träger) auf einer Schülerseite.

**So funktioniert's** (so-funktionierts-desk-fold.png, crop -1): Der Video-Platzhalter mit Play-Knopf und „Video kommt bald“-Sticker verspricht etwas, das es nicht gibt – das ist ein Design-Ehrlichkeitsproblem (ein Play-Knopf, der nicht spielt). Die Schritt-Darstellungen 03–05 (Checkliste, Probetest, „Du bist bereit“) gehören zu den besten Grafiken der Site.

**Für Eltern / Firmen** (fuer-eltern-desk-fold.png, fuer-firmen-desk-fold.png): Hier sind die Karten plötzlich **weiß, weich gerundet, ohne harten Schatten** – ein dritter Kartenstil auf der Website.

**Login/Registrieren** (login-desk-fold.png, registrieren-desk-fold.png): Eigenes Layout mit schwarzem Panel links und „Be prepped.“; Logo hier **mit** Funkenstrichen, im Website-Kopf **ohne**. Login bietet 5 Wege (Google, Passwort, Mail-Code, Passkey, „Sacré Coeur? Hier anmelden“) – visuell sauber, aber eine Schulspezialanmeldung im Login einer Marke wirkt provisorisch.

**Demo-Rundgang** (demo_rundgang-desk-fold.png): eigener Kopf mit nur „So funktioniert Prepped“ und schwarzem „Ausprobieren“-Knopf, Logo kleiner, Highlight als Balken unter dem Wort statt hinterlegt – ein vierter Headline-Stil.

### 2.2 Typografie

- Familien: Inter (Text), Inter Tight (Display), JetBrains Mono (Labels), Caveat (Handschrift-Notizen, `app/layout.tsx:65`, `components/wow/wow.css:7`), dazu Literata deklariert (`components/oeffentlich/css/basis.css` `--serif`, Impressum nennt sie). **Fünf Familien** für eine Lern-App ist eins bis zwei zu viel. [Beobachtung]
- Display-Headlines mit `letter-spacing: -.035em` bis `-0.04em` und `line-height: 1`/`1.04` (`basis.css`, `globals.css:20`): Auf Desktop stark. Auf Handy berühren sich Ober- und Unterlängen („Schularbeit / am Freitag?“, start-handy-fold.png) – lesbar, aber an der Grenze.
- Schriftgrößen im Code: **45 verschiedene px-Werte** für `font-size` (u. a. 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 17 …) plus clamp-Werte; 195 verschiedene `font-size`-Deklarationen insgesamt. Das frühere Audit zählte 77 – **Verbesserung**, aber halbe Pixel-Schritte sind kein System, sondern Nachjustieren.
- App-Fließtext 16,5 px (`globals.css:16`), Website 17 px (`basis.css`). Kleintexte in der App oft 13–14 px in `--muted`/`--leise` (z. B. Upload-Hinweise s2-02, Erste-Schritte-Beschreibungen leer-heute-full).
- Mono-Versalien-Labels („MITTWOCH, 16. DEZEMBER“, „DEINE ERSTE SEITE · 2 VON 5“, „FOKUS-SITZUNG“) sind überall. Für 12-Jährige ist ein Terminal-Font als Ordnungselement eine Designer-Geste, kein Nutzen.

### 2.3 Farbe

- Kern ist gut: Papier `#f2f2ec`, Tinte `#111111`, Limette `#c6f432` (`lib/stile/checkliste.css`). Limette mit Tinte darauf: 14,7:1.
- **Limette als Text oder Linie ist unsichtbar**: `#c6f432` auf Papier 1,14:1; `--lime-tief #a9d915` als **Fokusring** 1,48:1 (`globals.css` `.logo:focus-visible`, `.nav-menue-knopf:focus-visible`; `basis.css` `outline:3px solid var(--lime-tief)`). Exakt der Befund vom 4.12. – unverändert. Tastaturnutzer:innen sehen den Fokus praktisch nicht.
- `--leise #8a8a82` auf Papier 3,09:1 – unter AA für normalen Text; wird für Hilfetexte verwendet.
- **Zusatzfarben ohne Bedeutung**: Sky/Peach/Lila (Website-Karten, App-Hilfe-Icons), Lavendel für BETA (s2-16), Rosa/Rot für die Kategorie „Schularbeit“ und „Nur für dich“ (s2-13-pruefung-detail.png – Rot signalisiert Fehler, hier ist es nur eine Art), Fachpunkte Lila/Grün/Blau (s8-01-faecher.png), Gold-Punkte im Konto-Menü (leer-konto.png), Grün für „freigegeben“, Rot für „Fehler“. Insgesamt **140 verschiedene Hex-Werte** in den CSS-Dateien.
- **Zwei parallele Token-Systeme** mit verschiedenen Namen: App `--paper/--ink/--muted/--leise` (`lib/stile/checkliste.css`), Website `--seite/--tinte/--muted/--leise` (`basis.css` `.oe{…}`), dazu `public/prepped-inhalt.css` (443 Zeilen) für Inhaltsseiten. Werte sind meist gleich, aber driften im Dunkelmodus: `--muted` App `#a3a398` vs. Website `#a8a89d`; `--leise` App `#75756c` vs. Website `#8d8d82`. Das alte Audit hatte drei Systeme – es sind immer noch drei Dateien, nur besser abgeglichen.

### 2.4 Weißraum, Abstände, Layout

- Website: großzügig, Sektionen mit viel Luft – eher zu viel Länge als zu wenig Luft.
- App: Container-Breite wechselt je Seite: Heute ~1150 px, Hochladen/Prüfungen/Übungen ~890 px (`.seite max-width: 920px`), Lernseite ~1240 px mit Seitenleiste, Probeschularbeit ~790 px. Beim Wechsel zwischen Tabs springt die linke Kante (vergleiche leer-heute-full mit s2-02 und s2-24). [Beobachtung]
- Abstände im Code: `gap` nimmt 33 verschiedene px-Werte an (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24 … 130), `padding` 429 verschiedene Deklarationen. Es gibt keine Abstandsskala.
- Radien: 29 verschiedene px-Werte (2–44 px, plus 99/999/50 %), obwohl `checkliste.css` fünf Tokens definiert (`--r-karte 22`, `--r-kasten 16`, `--r-klein 12`, `--r-mini 10`, `--r-gross 28`). Die Tokens werden in nur ca. 107 von über 1.000 Radius-Angaben benutzt.
- Schatten: 155 verschiedene `box-shadow`-Deklarationen, 54 Verläufe.

### 2.5 Icons und Illustrationen

- Eigene Icon-Komponente (`components/Ikon.tsx`, 398 Zeilen, Linien-Icons im Lucide-Stil) – gut und einheitlich, wo sie verwendet wird.
- Daneben **542 Emoji-Vorkommen** in .ts/.tsx (häufigste: ✓ 137, ✕ 36, 👎 24, 👍 21, 🎙 17, 📷 15, 💬 15, 💡 15, ✨ 14). Sichtbar z. B. in der Suche (s4-suche-strg-k.png: ☀️ 💬 📚 ✅ 📅 🎯 ✏️ als Menü-Icons), im Übungsset („📷 Meine Rechnung prüfen“, „✍ Schritt für Schritt lösen“, s6-09), in der Selbsteinschätzung (😬 🙂 😎, s6-08), im Fehlerhinweis (💬, s7-04). Zwei Icon-Sprachen nebeneinander – System-Emoji sehen auf jedem Gerät anders aus.
- Illustrationen: Es gibt keine eigenen Illustrationen, nur UI-Mockups als Illustration. Das ist ehrlich und zeitgemäß; aber die Mockups auf der Website (Challenge-Rangliste, Gruppen-Pass, Podcast) zeigen Funktionen, die in der App teils BETA oder Plus sind – das alte Audit nannte das „Ehrlichkeitsproblem“, es besteht weiter.

### 2.6 Buttons

Zählung `className="knopf …"` in `app/` und `components/`:

| Variante | Vorkommen | Aussehen |
|---|---|---|
| `knopf geist klein` | 385 | weiß, dünner Rand, kein Schatten |
| `knopf` (Standard) | 142 | **schwarz**, 2-px-Rand, Limetten-Offsetschatten 3 px |
| `knopf klein` | 119 | schwarz klein |
| `knopf geist` | 85 | weiß |
| `knopf warn klein` | 36 | rot |
| `knopf lime` (+klein/gross) | 46 | limettengrün, schwarzer Schatten |
| `knopf hell (klein)` | 32 | weiß mit Rand |

Plus 43 eigene Knopf-Klassen (`.tutor-knopf`, `.schul-knopf`, `.fehler-melden-knopf`, `.tafel-knopf-klein` …) und auf der Website `.o-knopf` mit `.o-hell/.o-geist/.o-klein` (**limettengrün als Standard**). Ergebnis:
- [Beobachtung] **Die Primärfarbe kippt zwischen Website und App**: Website-Hauptknopf limettengrün („Kostenlos starten“), App-Hauptknopf schwarz („+ Hochladen“, „Fragen“, „Jetzt bauen“). Innerhalb der App sind beide primär: leer-heute-full hat „Code eingeben“ (Lime) und „Fragen“ (Schwarz) als gleichrangige Hauptaktionen, s1-20 hat „Seite ansehen“ (Schwarz) **und** „Zur Startseite“ (Lime) übereinander – der Ausweg ist auffälliger als das Ziel.
- [Beobachtung] Deaktivierte Knöpfe sind grau mit **weiter sichtbarem Limetten-Schatten** („Lernseiten bauen“ s2-02, „Auswerten“ s1-21, „Senden“ s1-14). Sieht kaputt aus statt gesperrt.
- [Beobachtung] Größen springen auf engstem Raum: „Ändern“ (normal) neben „Löschen“ (klein) in s2-13.

### 2.7 Karten und Container

- 155 CSS-Klassen mit karte/card/kachel/panel/kasten/sticker/box im Namen.
- Sichtbare Kartenstile: (1) Website-Sticker mit 2-px-Tinte-Rand und hartem Schatten, schief; (2) Website-Pastell-Bento; (3) Website weiß-weich (Eltern/Firmen); (4) App `.panel` weiß, 1-px-Linie, 22-px-Radius; (5) App „hervorgehoben“ mit 2-px-Tinte-Rand und Schatten (Plan-Karte, Konto-Check, Tutor-Eingabe); (6) App gestrichelte Leerzustands-Box **innerhalb** einer Karte (leer-heute-full: „Noch nichts geplant“ als gestrichelte Karte in der Karte „Als Nächstes“); (7) Lime-Vollfläche (Countdown, Willkommen, „Deine erste Seite steht!“); (8) Schwarze Vollfläche („Neues Übungsset“ s2-16).
- **Karte in Karte in Karte**: Heute-Erfahren „Kurz-Revanche“: Außenkarte → Innenkarte „Rechnen“ → Eingabefeld mit Rand (s6-11). „Üben“-Spalte auf Heute: Karte mit 4–6 Unterkarten. Die Seite besteht aus Rahmen.

### 2.8 Navigation

- Desktop-Kopf App: Logo · Heute · Lernen ▾ · **[+ Hochladen]** (schwarz) · Gruppen ▾ · Tutor · Suche (Strg K) · Glocke · Farbmodus · Avatar ▾ (leer-heute-full). Klar und gut. Der Farbmodus-Schalter muss nicht in die Hauptleiste.
- Handy: Tab-Leiste Heute · Lernen · (+) · Gruppen · Tutor (s6-11-handy). Gut. Aber **„Lernen“ öffnet ein Blatt mit 12 Kacheln** (Alle Fächer, Prüfungen, Abgaben, Übungen, Fehlerheft, Matura, Probeschularbeit, Notenrechner, Dranbleiben, Formelsammlung, Merkzettel, Mein Stoff – s4-menue-lernen-handy.png). Das ist die Funktionsfülle in einer Schublade.
- Schwebende Elemente rechts unten: „Feedback“-Pille + „Frag den Tutor“-Pille übereinander (s6-04, s6-08, s2-16); auf dem Handy eine runde Feedback-Blase, die **über Inhalt und über der Tab-Leiste** liegt (s6-11-handy: über dem Countdown-Pfeil; s8-04-handy: neben dem Lerntext; leer-heute-handy-full: mitten über „Ziel ändern“). Dazu Tooltip „Hängst du irgendwo?“, der die Seitenüberschrift „Tierlexikon“ verdeckt (s8-04-bio-lernseite-handy.png).

### 2.9 Konsistenz öffentliche Seite vs. App

| Merkmal | Website | App |
|---|---|---|
| Hauptknopf | Lime, 16-px-Radius, 4-px-Schatten, 17 px | Schwarz, 12-px-Radius, 3-px-Lime-Schatten, 15 px |
| Karten | Sticker, harter Schatten, gedreht, Pastell | Weiß, 1-px-Linie, weich, gerade |
| Headline-Akzent | Lime-Block hinter Wort + Haken | Lime-Unterstrich unter ganzem Titel |
| Tokens | `.oe --seite/--tinte` | `--paper/--ink` |
| Dunkle Flächen | große „Nacht“-Sektionen mit Glow | fast keine |

[Beobachtung] Die Website verkauft ein lautes, verspieltes Produkt; die App liefert ein ruhiges Werkzeug. Beides ist für sich okay – der **Bruch** ist das Problem. Meine Empfehlung geht nicht „App lauter machen“, sondern „Website ruhiger, App wärmer“, Treffpunkt in der Mitte (Kap. 5).

### 2.10 Animation und visuelles Feedback

- Es gibt 100 `@keyframes` und ein eigenes „wow“-Modul (`components/wow/haken.css`, `wow.css`) mit Einstellung „Bewegung: Wie Gerät / Voll / Ruhig“ (leer-konto-darstellung.png). Das ist durchdacht. Statische Screenshots zeigen davon nichts – [Annahme] Wirkung nicht beobachtet.
- **Richtige Antwort**: blassgrüner Rahmen, „1 von 1 richtig“ in Fettschrift (s1-23, s1-24). Kein Haken-Moment, kein Lime, keine Bewegung sichtbar. Ausgerechnet das Produkt, dessen Logo ein Haken ist, feiert den Haken nicht.
- **Falsche Antwort**: rosa Feld, „Richtig: 13“, Knopf „Warum falsch?“ (s6-09). Klar und nicht beschämend – gut.
- **Bau-Fortschritt** (s1-19-bau-2): Liste mit grünen Haken-Kreisen + Spinner + „Während du wartest“-Tipps. Gute Idee, aber gestalterisch nüchtern; „1 von 3 Seiten fertig“ ist Fließtext statt Fortschrittsanzeige.
- **Fehler**: „Fehler der KI (?). Bitte später nochmal versuchen. (Fehler-Nr. QN5MLB)“ in rotem Balken (s7-04). Fragezeichen in Klammern und Fehlernummer als Hauptinformation – technisch statt menschlich.

### 2.11 Informationsdichte

- Heute neu (leer-heute-full): 6 Blöcke, 3 davon mit Leerzuständen, ein „Wochenziel“ aus 5 leeren grauen Balken und 7 leeren Punkten – ein Nutzer ohne Daten sieht als Erstes eine leere Statistik.
- Heute erfahren (s6-11-full): Begrüßung + „Die offene üben“ + Startphase-Pill + Countdown-Karte + Kurz-Revanche + Zeitwahl (10/25/60 Min) + Plan (4 Karten) + Bereit für die Tests + Wochenziel + Tutor (mit 5 Vorschlags-Chips) + Als Nächstes + Weiterlernen + Üben (6 Zeilen) + „Neu bei Prepped“ (4 Spalten). Mindestens **5 verschiedene Antworten auf „Was soll ich jetzt tun?“** (Die offene üben, Kurz-Revanche, Plan-„Los“, Countdown „Zur Prüfung“, Weiterlernen-Liste). Das widerspricht dem eigenen Seitenzweck.
- Hochladen (s2-02-full): Erklärtext 4 Zeilen, „Bevor du hochlädst“-Kasten 4 Punkte, Fehlerhinweis, dann ein Formular mit 2 Selects, 3 Checkboxen, Kontingent-Text mit 2 Plus-Abzeichen, nativer Dateiknopf, 2 Textfeldern, 1 Optionscheckbox, Knopf. **Auf dem Handy ist im ersten Bildschirm kein Upload-Element sichtbar** – nur Text (leer-hochladen-handy.png).

### 2.12 Mobile Darstellung

Stärken: Tab-Leiste, große Touch-Flächen im Lernen-Blatt, Lernkarte auf Handy gut (s1-22-handy). Schwächen: Cookie-Banner halbiert den ersten Bildschirm; schwebende Feedback-Blase überlagert Inhalte; Tooltips verdecken Überschriften; Hochladen ohne sichtbare Aktion; Tour-Karten (12 Schritte, s4-tour-*, s3-12) überdecken fast den ganzen Bildschirm; Demo-Leiste oben + Tour + Tab-Leiste = auf s3-12-demo-heute-handy.png bleibt kein Produkt sichtbar.

### 2.13 Abzeichen-Inflation

46 Badge-/Chip-Klassen. Sichtbar gleichzeitig auf einem Screen (s2-16): „+ Plus“ (schwarz/lime), „BETA“ (lavendel, Mono, Versal) ×7, „+ Plus“ grau-deaktiviert. Auf Heute: „Startphase: Plus gratis bis 31.8.2027“, „+ Plus“, „Neu“, „morgen“/„in 3 Tagen“/„vorbei“. Upload-Verlauf: „nur für dich“, „Erledigt“, „neues Thema“, „freigegeben“, „kommt dazu“, „Fehler“, „Wartet auf deine Antwort“ (s2-05, s2-07, s7-04). Konto: „#3075“, „Schüler:in“, „★Gründer“ (leer-konto). Abzeichen sind die Art, wie das Design ungeklärte Produktfragen (Plus? Beta? fertig?) auf die Oberfläche schiebt.

### 2.14 Widerspruch auf dem Bildschirm

[Beobachtung] Website: „Startphase: bis 30. Jänner 2027 alles gratis“ (start-desk-fold.png, preise-desk-fold.png). App: „Startphase: Plus gratis bis 31.8.2027“ (leer-heute-full, s6-11). [Annahme] In der lokalen Instanz kommt das Datum aus dem Admin-Vorgabewert (`lib/plus-funktionen.ts:4` „Vorgabe bis 31.8.2027“), live kann es anders sein. Muss trotzdem geprüft werden: Wenn das live auseinanderläuft, zerstört es Vertrauen schneller als jedes Layout.

---

## 3. Was sich seit 4.12.2026 verändert hat

| Thema | 4.12. | Heute | Richtung |
|---|---|---|---|
| Schriftgrößen | 77 | 45 px-Werte (+ clamp) | besser |
| Token-Systeme | 3 | 3 Dateien, Werte weitgehend angeglichen, Dunkel-Drift | etwas besser |
| Fokusring | 1,48:1 | 1,48:1 (`--lime-tief`) | unverändert |
| Lernseite | – | editorial, Prep-Liste rechts, KaTeX-Formeln, Merke-Kasten (s6-04) | deutlich besser |
| Logo | – | einheitliche Quelle `lib/logo.ts` | besser |
| Funktionsfläche | – | Üben 11 Kacheln, 7 BETA; Lernen-Blatt 12 Kacheln; Heute 11 Blöcke | schlechter |
| Website-Bildversprechen | „Mockups von Tester-Funktionen“ | weiterhin (Challenges, Gruppen-Pass, Podcast, Video-Platzhalter) | unverändert |

---

## 4. Komponenteninventar und Konsolidierung

| Familie | Heute (gezählt/gesehen) | Ziel | Aktion |
|---|---|---|---|
| Buttons | `.knopf` mit 7 Varianten-Kombis + 43 Sonderklassen + `.o-knopf` mit 3 Varianten | **4 Varianten × 2 Größen**: `primary` (Lime), `secondary` (Tinte-Rand weiß), `quiet` (Text), `danger` (nur Löschen); `md` 44 px / `sm` 36 px | MERGE |
| Karten | ≥8 sichtbare Stile, 155 Klassen | **3**: `Fläche` (keine Karte, nur Abschnitt), `Karte` (weiß, 1 px, 16 px Radius), `Sticker` (2-px-Tinte + harter Schatten – max. 1 pro Screen, nur für „das Eine“) | MERGE |
| Badges/Chips | 46 Klassen, ~12 sichtbare Arten | **3**: `Status` (Text + Punkt, keine Fläche), `Plus` (ein Stil, nur an Sperrstellen), `Filter-Chip` (auswählbar). BETA nicht als Abzeichen, sondern in einem Abschnitt „Experimente“ sammeln | REMOVE/MERGE |
| Headline-Akzent | Lime-Block + Haken, Lime-Unterstrich, Balken-Unterstrich, Text-Lime auf Schwarz | 1 Stil: Lime-Marker hinter **einem** Wort, Haken nur auf Start & Erfolgs-Screens | MERGE |
| Leerzustand | gestrichelte Box mit Icon-Kachel + Titel + Text + Knopf, oft in Karte | Leerzustand ersetzt den Block, nicht in ihm; max. 1 Leerzustand pro Screen, andere Blöcke ausblenden | IMPROVE |
| Fortschritt | Balken (4 Stile), Ring (Tagesziel), 5 Wochen-Balken + 7 Punkte, „x von y“-Text, Mono-Zähler | Balken (1 Stil) + Haken-Zähler; Ring entfernen | MERGE |
| Icons | `Ikon.tsx` + 542 Emoji | nur `Ikon.tsx`; Emoji höchstens in Tutor-Chat-Inhalt | REMOVE Emoji in UI |
| Schwebendes | Feedback-Pille, Tutor-Pille, Feedback-Blase mobil, Tooltips | 1 schwebender Tutor-Knopf; Feedback ins Konto-Menü und Fußzeile | REMOVE/MOVE |
| Hinweisleisten | „Neu hier?“-Leiste, „Bevor du hochlädst“, Startphase-Pill, „Neu bei Prepped“, Tour (12 Schritte), Seiten-Tooltips, Fehlerbalken | 1 Hinweis-Komponente (Inline-Note), Tour max. 4 Schritte | MERGE |
| Schriften | 5 Familien | 3: Inter Tight (Display), Inter (Text), Caveat nur für „Heft“-Notizen; JetBrains Mono nur für Zahlen/Timer | REMOVE Literata, Mono reduzieren |

---

## 5. Designvorschläge

### 5.1 Creative Direction: „Heft, Haken, Füller“

Statt „Neo-Brutalismus mit Neon“ eine Identität aus dem Schulalltag, die nur Prepped besetzen kann:
- **Haken** (Lime) = geschafft. Lime nur dort, wo etwas erledigt, bereit oder die eine Hauptaktion ist.
- **Füllerblau** = dein eigener Stoff. Alles, was aus dem Heft des Nutzers stammt (Heftfoto-Vorschau, „aus deinem Foto“, Zitate aus der Mitschrift, Caveat-Randnotizen), bekommt Füllerblau. Das macht den USP („dein Stoff“) **sichtbar**, nicht nur behauptet. `#1d3f9e` steckt schon als Randnotiz-Farbe in `components/wow/wow.css:69`.
- **Karopapier** als einzige Textur: dezentes 5-mm-Raster nur hinter Stoff-Vorschauen und dem Upload-Bereich – nie als Seitenhintergrund.
- **Tinte** (Schwarz) = Werkzeug/UI.
- Harte Schatten bleiben **nur** für den einen Sticker pro Screen (z. B. die Prüfungs-Countdown-Karte) und den Primärknopf. Keine Drehung außer beim Logo und bei echten „Foto“-Objekten.

### 5.2 Farbtokens (ein System für Website und App)

| Token | Hell | Dunkel | Verwendung | Kontrast geprüft |
|---|---|---|---|---|
| `--c-papier` | `#F2F2EC` | `#0E0F0C` | Seitenhintergrund | – |
| `--c-karte` | `#FFFFFF` | `#1A1B17` | Karten | – |
| `--c-flaeche` | `#E9E9E1` | `#22231E` | Felder, ruhige Flächen | – |
| `--c-linie` | `#E4E4DE` | `#2C2D27` | 1-px-Linien | – |
| `--c-tinte` | `#111111` | `#F2F2EC` | Text, UI | 17,6:1 |
| `--c-text-2` | `#55554F` | `#A3A398` | Nebentext | 6,68:1 / 6,8:1 |
| `--c-text-3` | `#6B6B64` (ersetzt `#8A8A82`) | `#8D8D82` | Hinweise, Meta | 4,78:1 (AA) |
| `--c-lime` | `#C6F432` | `#C6F432` | Flächen: Primärknopf, Erfolg, Markierung – **nie** als Text/Linie auf Hell | Tinte darauf 14,7:1 |
| `--c-lime-text` | `#4D6B00` | `#C6F432` | Lime als Text/Icon auf Hell | 5,47:1 |
| `--c-fokus` | `#111111` 2 px + 4 px Lime-Halo | `#C6F432` | Fokusring (ersetzt `#A9D915`) | 17,6:1 |
| `--c-fueller` | `#1D3F9E` | `#9DB3F5` | „Dein Stoff“, Handschrift | 8,28:1 / 9,34:1 |
| `--c-richtig` | `#1E7A3C` | `#6FD08C` | Status richtig | 4,79:1 |
| `--c-falsch` | `#B42318` | `#FF7A5C` | Fehler, nur Fehler | 5,85:1 |
| `--c-hinweis` | `#8A5A00` | `#F2C94C` | Warnung | 5,27:1 |

Streichen: `--sky`, `--peach`, `--lila`, BETA-Lavendel, Rosa für „Schularbeit“, Gold-Punkte. Fachfarben bleiben nur als 8-px-Punkt.

### 5.3 Typo-Skala (8 Stufen, ganze Pixel)

| Token | Größe / Zeilenhöhe | Schrift | Laufweite | Wofür |
|---|---|---|---|---|
| `display-xl` | clamp(48, 8vw, 96) / 0.95 | Inter Tight 800 | −0,04em | nur Website-Hero |
| `display` | clamp(36, 5vw, 56) / 1.0 | Inter Tight 800 | −0,035em | Seiten-H1 Website, Erfolgsscreen |
| `h1` | 32 / 1.1 (Handy 28) | Inter Tight 800 | −0,03em | App-Seitentitel |
| `h2` | 22 / 1.2 | Inter Tight 700 | −0,02em | Abschnitt |
| `h3` | 18 / 1.3 | Inter Tight 700 | −0,01em | Kartentitel |
| `body-l` | 18 / 1.55 | Inter 400 | 0 | Lernseite-Fließtext, Lead |
| `body` | 16 / 1.5 | Inter 400/600 | 0 | Standard |
| `small` | 14 / 1.45 | Inter 500 | 0 | Meta, Hinweise (nie kleiner) |
| `zahl` | 14 / 1 | JetBrains Mono 600, tabular | 0 | nur Zahlen, Timer, Zähler |

Mono-Versal-Labels („MITTWOCH, 16. DEZEMBER“) ersetzen durch `small` in Satzschreibung („Mittwoch, 16. Dezember“).

### 5.4 Abstands-Skala (4-px-Basis, 9 Stufen)

`--s-1: 4` · `--s-2: 8` · `--s-3: 12` · `--s-4: 16` · `--s-5: 24` · `--s-6: 32` · `--s-7: 48` · `--s-8: 64` · `--s-9: 96`.
Regeln: Abstand innerhalb einer Karte `s-4`, zwischen Elementen einer Gruppe `s-3`, zwischen Blöcken `s-6` (App) / `s-8` (Website), Sektionen Website `s-9`. Radien: `--r-s 8` (Chips, Felder), `--r-m 12` (Knöpfe), `--r-l 16` (Karten), `--r-xl 24` (Sticker, Modal), `999` (Pillen). Schatten: nur `--sh-sticker: 4px 4px 0 var(--c-tinte)` und `--sh-schwebend: 0 12px 32px rgba(17,17,17,.12)`. Container: App überall 1040 px, Lese-Spalte 680 px.

### 5.5 Kartenregeln: wann eine Karte, wann keine

1. **Eine Karte nur, wenn der Inhalt als Ganzes anklickbar ist oder als Objekt bewegt/abgehakt wird** (Thema, Prüfung, Lernkarte). Sonst: Abschnitt mit Überschrift auf Papier.
2. **Nie Karte in Karte.** Innerhalb einer Karte trennen Linien oder Abstand, nicht Rahmen.
3. **Leerzustand ersetzt den Block**, er wird nicht als gestrichelte Box in den Block gesteckt.
4. **Pro Screen höchstens ein Sticker** (harter Schatten): das, was jetzt zählt.
5. **Listen statt Kachelraster**, sobald mehr als 4 gleichartige Dinge da sind (Üben-Kacheln → Liste mit Gruppen).
6. **Formulare sind keine Karten**: Felder stehen direkt auf Papier, nur der Upload-Drop-Bereich ist ein Objekt.
7. **Farbe auf Karten nur mit Bedeutung** (Lime = erledigt/bereit, Füllerblau = dein Stoff). Keine Pastell-Dekor-Karten.

---

## 6. Wireframes

### 6.1 Neuer Hero – Desktop (1440 px)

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
Änderungen: 1 Primärknopf + 1 Textlink (statt 4 CTAs + Schulsuche + Mini-Quiz); Collage von 5 schiefen Objekten auf **2 gerade Objekte** mit Transformation (Vorher → Nachher); Startphase vom Pill-Badge in die Vertrauenszeile. Schulsuche wandert in eine eigene Sektion „Ist deine Schule schon da?“.

### 6.2 Neuer Hero – Handy (390 px)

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

### 6.3 Heute – neue Nutzerin (Tag 1, nichts hochgeladen)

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
Weg: Wochenziel mit leeren Balken, „Als Nächstes“/„Weiterlernen“/„Üben“-Leerzustände, Startphase-Pill, Willkommens-Modal + 12-Schritt-Tour. Der erste Bildschirm hat **eine** Aufgabe.

### 6.4 Heute – erfahrener Nutzer (Prüfung in 3 Tagen)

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
Weg/verschoben: Kurz-Revanche (wird Plan-Punkt 1), „Bereit für die Tests“ (steckt im Sticker), Üben-Spalte (→ Lernen), „Neu bei Prepped“ (→ Glocke), Tagesziel-Ring (doppelt zum Wochenziel), Tutor-Vorschlagschips (max. 2). Eine Antwort auf „Was jetzt?“: der Knopf im Sticker.

### 6.5 Upload-Screen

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
Handy: Drop-Bereich wird zu zwei großen Knöpfen direkt unter dem Titel (im ersten Bildschirm). Der „Bevor du hochlädst“-Kasten wird zu einem ⓘ neben der Pflicht-Checkbox; die zweite, doppelte Checkbox „Ich darf diese Unterlagen hochladen“ entfällt (s1-11 und s2-02 fragen dasselbe in anderen Worten). „Zuletzt“ wandert unter „Mein Stoff“.

### 6.6 Ergebnis-Screen nach der Generierung (fehlt heute komplett)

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
Ersetzt den Listeneintrag „Lineare Funktionen · ✓ fertig“ (s2-07) und den Lime-Kasten mit drei gleichrangigen Knöpfen (s1-20). Hier entscheidet sich, ob jemand wiederkommt.

### 6.7 Lernseite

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
Die heutige Lernseite (s6-04) ist schon der beste Screen der App – behalten. Änderungen: Abhaken pro Abschnitt als sichtbarer Knopf am Abschnittsende (Haken-Animation), Zitat aus dem eigenen Heft (USP sichtbar machen), Werkzeuge „Fehler melden / Vorlesen / Merken“ in ein ⋯-Menü, nur ein schwebender Knopf (Tutor), kein Feedback-Pill, kein Tooltip über dem Titel.

---

## 7. Verbesserungstabelle

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Prio | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| DES-01 | Hochladen → Ergebnis | Kein Ergebnis-Screen; fertige Lernseite ist ein Listenlink unter dem Formular | s2-07-bau-fertig-full.png, s1-20 | Magischer Moment verpufft, Nutzer findet Ergebnis nicht | Eigener Ergebnis-Screen (Wireframe 6.6) mit 3 Objekten, 1 Primärknopf, Haken-Animation | Aktivierung, Wiederkehr | M | P0 | `components/StoffHochladen.tsx`, `components/ErsteSeiteStart.tsx`, `components/StoffBauKarten.tsx` |
| DES-02 | Hochladen (Handy) | Erster Bildschirm nur Text, kein Upload-Element sichtbar; Formular mit 11 Steuerelementen | leer-hochladen-handy.png, s2-02-full | Abbruch beim Kern-Flow | Drop-/Kamera-Bereich als erstes Element; Optionen in „Mehr Optionen“; doppelte Rechte-Checkbox zusammenlegen (Wireframe 6.5) | Aktivierung | M | P0 | `components/StoffHochladen.tsx`, `app/mobil-*.css` |
| DES-03 | Cookie-Banner | Deckt auf Handy ~50 % des ersten Screens inkl. Headline-Pointe | start-handy-fold.png, preise-/funktionen-/demo-handy-fold.png | Erster Eindruck und Hero-CTA verdeckt | Untere Leiste ≤72 px, 2 gleichwertige Knöpfe, „Auswählen“ als Link | Conversion Landing | S | P1 | `components/CookieBanner.tsx` |
| DES-04 | Fokusring global | `--lime-tief #a9d915` = 1,48:1 auf Papier, seit 4.12. unverändert | `globals.css` `.logo:focus-visible`, `basis.css` `outline:3px solid var(--lime-tief)` | Tastatur-/Barrierefreiheit, Schulvergabe-Risiko | 2-px-Tinte + 4-px-Lime-Halo (`--c-fokus`) | Schulen/Behörden-Tauglichkeit | S | P1 | `lib/stile/checkliste.css`, `app/globals.css`, `components/oeffentlich/css/basis.css` |
| DES-05 | Heute (erfahren) | 11 Blöcke, ~30 Ziele, 5 konkurrierende „Was jetzt?“-Antworten | s6-11-heute-nach-woche-full.png | Entscheidungslähmung, kein Fokus | Ein Sticker mit nächster Aktion + Plan-Liste + Weiterlernen (Wireframe 6.4); Üben/Neu/Tageszielring raus | Retention | M | P1 | `app/page.tsx` bzw. Heute-Route, `app/heute-dran.css`, `components/MeinLernplan.tsx`, `components/TageszielRing.tsx` |
| DES-06 | Heute (neu) | Leere Statistik (Wochenziel) als erster Block, 3 Leerzustände in Karten, Modal + 12-Schritt-Tour | leer-heute-full, s1-09, s1-31, s4-tour-03 | Erster Eindruck „leer“, Overlay-Müdigkeit | Ein Upload-Sticker, zwei Folge-Haken (Wireframe 6.3); Tour auf ≤4 Schritte oder streichen | Aktivierung | M | P1 | `components/ErsteSchritte.tsx`, `components/Tour.tsx`, `components/SeitenTour.tsx` |
| DES-07 | Website ↔ App | Zwei Designsprachen (Lime- vs. Schwarz-Primärknopf, Sticker vs. weiche Karten), zwei Token-Dateien mit Dunkel-Drift | start-desk-fold vs. leer-heute-full; `checkliste.css` vs. `basis.css` (`--muted` #a3a398 vs #a8a89d) | Marke wirkt wie zwei Produkte, Pflegeaufwand | Ein Token-Set (Kap. 5.2), `.oe`-Variablen darauf mappen; Primärknopf überall Lime | Vertrauen, Wartbarkeit | M | P1 | `lib/stile/checkliste.css`, `components/oeffentlich/css/basis.css`, `public/prepped-inhalt.css` |
| DES-08 | Buttons | 7 Kombis + 43 Sonderklassen; zwei Primärfarben; deaktiviert mit Lime-Schatten | Zählung grep; s1-20, s2-02 „Lernseiten bauen“, s1-21 „Auswerten“ | Hierarchie unklar, Disabled wirkt kaputt | 4 Varianten × 2 Größen; disabled ohne Schatten, 40 % Deckkraft + Hinweis warum | Klarheit | M | P2 | `app/globals.css` `.knopf*` |
| DES-09 | Üben-Übersicht | 11 gleichgewichtete Kacheln, 7 BETA, 3 Plus | s2-16-uebungen-full.png | Funktionsfülle statt Weg | Liste in 3 Gruppen (Jetzt üben / Prüfung simulieren / Werkzeuge); BETA in „Experimente“ einklappen | Fokus, Wahrnehmung Qualität | S | P1 | Üben-Route, `components/ueben/ueben.css`, `lib/schalter.ts` |
| DES-10 | Lernen-Blatt (Handy) | 12 Kacheln in der Tab-Schublade | s4-menue-lernen-handy.png | Navigation als Funktionsliste | 4 Einträge (Fächer, Prüfungen, Üben, Mein Stoff) + „Mehr“ | Orientierung | S | P2 | `lib/navigation.ts`, `components/nav/*` |
| DES-11 | Schwebende Elemente | Feedback-Pille + Tutor-Pille + mobile Feedback-Blase überlagern Inhalt; Tooltip verdeckt Titel | s6-04, s6-08, s6-11-handy, s8-04-bio-lernseite-handy | Lesbarkeit, Unruhe | Nur Tutor schwebt; Feedback in Konto-Menü/Fußzeile; Tooltips nie über H1 | Lesequalität | S | P1 | `components/FeedbackKnopf.tsx`, `components/TutorSeitenchat.tsx`, `app/mobil-schwebend.css`, `components/SeitenHinweis.tsx` |
| DES-12 | Antwort-Feedback | Richtige Antwort = blassgrüner Rahmen, kein Haken-Moment | s1-23, s1-24 | Kein Belohnungsgefühl im Kernloop | Lime-Haken-Animation am Item, Zähler springt, haptisches Feedback mobil; `wow/haken.css` wiederverwenden | Motivation, Retention | S | P2 | `components/wow/haken.css`, Quiz-Komponenten in `components/bloecke/` |
| DES-13 | Website Hero | 4 CTAs + Schulsuche + Mini-Quiz + 5-teilige Collage | start-desk-fold, `texte-web/start.txt` | Aufmerksamkeit zerstreut | Wireframe 6.1/6.2: 1 CTA + 1 Link, Vorher→Nachher | Conversion | M | P1 | `app/landing-texte.ts`, `app/landing.css`, `components/oeffentlich/*` |
| DES-14 | Website Hero-Formel | 16 von 21 Seiten gleiche Hero-Komposition (Pill + Lime-Wort + Haken) | alle *-desk-fold.png | Abnutzung der Signatur | Haken-Headline nur Start, Preise, Erfolgs-Screens; Unterseiten ruhige Typo-Hero | Markenwert | S | P2 | `components/oeffentlich/css/basis.css` (`o-haken`, `o-mark`) |
| DES-15 | Bento/Pastell | Pastellfarben ohne Bedeutung, wechselnde Zuordnung | crops start-desk-full-1, funktionen-desk-full-1/2, funktionen-desk-fold | Generischer SaaS-Look | Sky/Peach/Lila streichen; Funktionen als 3 erzählte Szenen statt 20 Karten | Eigenständigkeit | M | P2 | `components/oeffentlich/css/seiten.css`, `wow-start.css` |
| DES-16 | Video-Platzhalter | Play-Knopf ohne Video, „Video kommt bald“ | so-funktionierts-desk-fold.png | Enttäuschtes Versprechen | Platzhalter durch animiertes GIF/Loop aus echtem Rundgang ersetzen oder entfernen | Vertrauen | S | P2 | So-funktioniert's-Seite |
| DES-17 | Abzeichen | 46 Badge-Klassen, Rot für neutrale Kategorie | s2-13 („Schularbeit“ rosa), s2-05/s2-07/s7-04 Statuschips | Rauschen, falsche Signale | 3 Badge-Typen (Kap. 4); Kategorie als Text, Rot nur für Fehler | Klarheit | S | P2 | `components/BetaAbzeichen.tsx`, `PlusAbzeichen.tsx`, diverse CSS |
| DES-18 | Icons | 542 Emoji neben eigenem Icon-Set | s4-suche-strg-k.png, s6-08, s6-09 | Uneinheitlich, geräteabhängig | Emoji in UI durch `Ikon` ersetzen; Selbsteinschätzung mit eigenen 3 Gesichtern oder Text | Qualitätseindruck | M | P3 | `components/Ikon.tsx`, Suche, Übungs-Komponenten |
| DES-19 | Tokens/Skalen | 45 Schriftgrößen, 29 Radien, 33 gap-Werte, 155 Schatten, 140 Hex | grep-Zählung (Kap. 2.2–2.4) | Inkonsistenz, Drift | Skalen Kap. 5.3/5.4 + Stylelint-Regel „nur Tokens“ | Wartbarkeit, Tempo | L | P2 | alle 70 CSS-Dateien |
| DES-20 | Text-Kontrast | `--leise #8a8a82` 3,09:1 für Hilfetexte | `checkliste.css`, `basis.css` | Lesbarkeit, A11y | `#6b6b64` (4,78:1) | A11y | S | P2 | `lib/stile/checkliste.css`, `basis.css` |
| DES-21 | Fehlerzustand | „Fehler der KI (?)… (Fehler-Nr. QN5MLB)“ | s7-04-generierung-fehlgeschlagen.png | Technisch, verunsichert | „Das hat nicht geklappt. Dein Foto ist gespeichert – [Nochmal bauen]. Code für den Support: QN5MLB“ (klein) | Vertrauen | S | P2 | Upload-Verlauf-Komponente, `components/StoffTexte.ts` |
| DES-22 | Wissenslandkarte | Versprochen „Themen als Netz“, gezeigt 3 Karten = Fächer-Übersicht | s5-01 vs. s8-01 | Feature-Versprechen ohne Visualisierung | Entweder echtes Netz oder Feature verstecken (HIDE) | Glaubwürdigkeit | M | P3 | Wissenslandkarte-Route, `lib/schalter.ts` |
| DES-23 | Startphase-Datum | Website „bis 30. Jänner 2027“, App „Plus gratis bis 31.8.2027“ | start-desk-fold vs. leer-heute-full | Widerspruch zu Preis | Ein Datum aus einer Quelle in beiden Oberflächen; prüfen, ob nur lokale Admin-Vorgabe | Vertrauen | S | P1 | `lib/plaene.ts`, `components/StartphaseHinweis.tsx`, `app/landing-texte.ts` |
| DES-24 | Container-Breiten | App-Seiten 790–1240 px, linke Kante springt | leer-heute-full, s2-02, s2-24, s6-04 | Unruhe beim Tabwechsel | 1040 px App-Raster, Lese-Spalte 680 px | Ruhe | S | P3 | `app/globals.css` `.seite`, Seitenlayouts |
| DES-25 | Datumseingabe | `mm/dd/yyyy` in deutscher UI | s2-11-pruefung-eintragen.png | Verwirrung (AT: TT.MM.JJJJ) | Eigener Datumswähler mit „in 3 Tagen / nächste Woche“-Schnellwahl | UX-Qualität | S | P2 | Prüfung-Eintragen-Formular |
| DES-26 | Schriften | 5 Familien inkl. Literata und Caveat | `app/layout.tsx:7`, `basis.css --serif` | Ladezeit, Stilmix | Literata entfernen; Caveat nur für Füllerblau-Notizen; Mono nur für Zahlen | Performance, Ruhe | S | P3 | `app/layout.tsx`, CSS |

---

## 8. Reduktion: KEEP / IMPROVE / REMOVE / MERGE / HIDE / MOVE / ADD

- **KEEP**: Logo (Kästchen + Haken), Limette als Erfolgs-/Primärfarbe, Papier `#f2f2ec`, Inter Tight 800 Headlines, Lernseite-Layout mit Prep-Liste (s6-04), Lernkarte mobil (s1-22-handy), Startphase-Ticket auf Preise, „Was Prepped nicht macht“, Tab-Leiste mobil, Suche Strg+K (Funktion), Einstellung „Bewegung“.
- **IMPROVE**: Fokusring, `--leise`-Kontrast, Upload-Screen, richtig/falsch-Feedback, Fehlermeldung, Cookie-Banner, Hero Startseite, Datumseingabe, Bau-Fortschritt (echte Fortschrittsanzeige statt „1 von 3 Seiten fertig“ als Text).
- **REMOVE**: Pastellfarben Sky/Peach/Lila, BETA-Lavendel-Abzeichen, Emoji im UI-Chrome, Tageszielring auf Heute, „Neu bei Prepped“-Block auf Heute, Video-Platzhalter mit Play-Knopf, Mono-Versal-Datumszeile, schiefe Drehungen außer Logo/Foto, Literata, Farbmodus-Knopf in der Hauptleiste (bleibt in Konto).
- **MERGE**: Button-Varianten → 4; Kartenstile → 3; Badges → 3; zwei Token-Dateien → eine; zwei Rechte-Checkboxen beim Upload → eine; Kurz-Revanche + Plan → eine Plan-Liste; Countdown + „Bereit für die Tests“ → ein Sticker; Hinweisleisten/Tooltips/Tour → eine Hinweis-Komponente.
- **HIDE**: Wissenslandkarte (bis es eine Karte ist), Simulationen, Probe-Matura und weitere BETA-Kacheln unter „Experimente“; Schul-Spezial-Login („Sacré Coeur? Hier anmelden“) hinter Schulsuche.
- **MOVE**: Feedback-Knopf → Konto-Menü + Fußzeile; Schulsuche vom Hero in eigene Sektion; „Zuletzt“ aus Hochladen → „Mein Stoff“; Üben-Spalte von Heute → Lernen.
- **ADD**: Ergebnis-Screen nach Generierung; Füllerblau als „dein Stoff“-Farbe; Karopapier-Drop-Zone; Haken-Animation bei richtiger Antwort und beim Abhaken eines Abschnitts; Stylelint-Regel gegen Roh-Pixel/Hex; Dunkelmodus-Screenshots in den Testlauf aufnehmen.

---

## 9. Was ich nicht beurteilen kann

- Dunkelmodus (keine Screenshots). Laut Tokens konsistent definiert, aber doppelt notiert (`@media` und `[data-theme]`), mit Drift zur Website.
- Animationen (nur statische Bilder).
- Qualität generierter Inhalte (Mock) – also auch nicht, wie eine lange echte Lernseite typografisch trägt.
- Reaktionen echter 12–18-Jähriger auf Neo-Brutalismus vs. ruhigeres Design: [Annahme] Jüngere (Unterstufe) mögen das Spielerische, Maturant:innen eher Ruhe. Muss getestet werden, nicht geglaubt.

---

## Meine 5 wichtigsten Punkte

1. **Der Ergebnis-Screen fehlt.** Nach dem Hochladen ist das Produktversprechen erfüllt, aber das Design zeigt es als Link in einer Liste (s2-07). Das ist der einzelne Screen mit dem größten Hebel auf Aktivierung (DES-01, P0).
2. **Hochladen muss ein Objekt sein, kein Formular.** Auf dem Handy ist im ersten Bildschirm keine Upload-Aktion sichtbar (leer-hochladen-handy.png); auf Desktop 11 Steuerelemente vor dem Knopf (DES-02, P0).
3. **Weniger zeigen.** Heute (11 Blöcke), Üben (11 Kacheln, 7 BETA), Lernen-Blatt (12 Kacheln): Das Design ist zum Schaufenster für ~70 Feature-Schalter geworden. Ein Screen, eine Aufgabe (DES-05, DES-06, DES-09).
4. **Eine Marke statt zwei.** Website laut und lime-primär, App ruhig und schwarz-primär, zwei Token-Dateien mit Drift. Ein Token-Set, ein Primärknopf (Lime), drei Kartentypen (DES-07, DES-08).
5. **Die eigene Identität ist der Haken, nicht der harte Schatten.** Neo-Brutalismus-Elemente (Pastell-Bento, schiefe Sticker, 16-fach gleicher Hero) zurückfahren; Haken, Heft, Füllerblau ausbauen – und den Haken endlich bei richtigen Antworten feiern (DES-12, DES-14, DES-15). Nebenbei: Fokusring 1,48:1 ist seit zwei Wochen bekannt und in einer Stunde behoben (DES-04).

## Wo ich anderen Experten widersprechen würde (erwartet)

- **Growth/Marketing** wird vermutlich die laute Website (Sticker, Bento, Social-Proof-Mockups wie Challenge-Ranglisten) als „konvertiert gut, nicht anfassen“ verteidigen. Ich widerspreche: Es gibt keine Conversion-Daten, und die Mockups zeigen teils BETA/Plus-Funktionen – das ist Versprechen, nicht Beweis. Ein ruhigerer Hero mit echtem Vorher→Nachher ist ehrlicher und vermutlich nicht schlechter. Gehört A/B-getestet, nicht behauptet.
- **CPO/Produkt** wird die Funktionsbreite als USP sehen und sichtbar halten wollen („alles drin“). Aus Designsicht ist Sichtbarkeit von 70 Funktionen das Gegenteil von Qualität. Verstecken ist kein Löschen.
- **UX/Barrierefreiheit** könnte die Tour (12 Schritte) und die vielen Hinweisleisten als „Onboarding-Hilfe“ verbuchen. Ich halte sie für ein Symptom: Wer 12 Tourschritte braucht, hat 8 Elemente zu viel auf dem Screen.
- **Lernwissenschaft** wird Gamification (Streaks, Tagesziel, Wochenziel, Challenges) eventuell positiv bewerten. Ich stimme dem Prinzip zu, aber nicht der Umsetzung: drei parallele Fortschrittssysteme (Tagesziel-Ring, Wochenziel-Balken, Bereitschafts-%) sind keine Motivation, sondern Rauschen. Ein Fortschritt: „bereit für die Prüfung“.
- **Gründer Alex** selbst vermutlich beim Neo-Brutalismus-Look als „unsere Marke“. Ich würde sagen: Die Marke ist das Kästchen mit Haken. Der Rest ist Kostüm – gut genäht, aber geliehen.
