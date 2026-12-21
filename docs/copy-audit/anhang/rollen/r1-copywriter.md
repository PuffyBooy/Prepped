# R1 Senior Copywriter: Marketingtexte prepped.at

## Gesamturteil
Die Website ist besser als ihr Ruf: Der Hero („Schularbeit am Freitag? Passt.“), die Tutor-Idee „Tipps statt Lösungen“ und viele kleine Hilfetexte („Handschrift geht auch, solange man sie lesen kann“, „Fast immer liegt's an der Schreibweise“) klingen menschlich und österreichisch. Das Problem ist nicht der Ton. Das Problem sind **Versprechen**. Der wichtigste Satz der Startseite („Prepped baut daraus Lernseite, Lernkarten und Übungen“) stimmt nur in der Startphase: Im Gratis-Plan baut das Hochladen nur Lernseite und Lernkarten (`lib/stoff-bau.ts` Z. 120–135, `drizzle/0047_plaene.sql`). Dazu kommen Noten- und Erfolgsversprechen („Probetest. Wie die echte.“, „Prüfung schaffen … Dann ruhig schlafen“, „Nie wieder ‚Was kommt dran?‘“), eine Attrappe (Umschalter Monatlich/Jährlich ohne Funktion und ohne Jahresabo) und „Video kommt bald“ auf /so-funktionierts, obwohl das Video auf der Startseite läuft. Zweites Problem ist **Häufung**: Unterhalb des Heros wiederholt jede Seite dieselben drei Botschaften in Kicker, Titel, Lead, Karte und FAQ. Viele Abschnitte können ersatzlos weg.

## Die 5 häufigsten Muster
1. **Versprechen, die der Code nicht hält:** Übungen und Probetest ohne Plus-Hinweis (Hero, Meta, Fahrplan, Presse), „echte“ Note, „was drankommt“.
2. **Ehrlichkeits-Beteuerung:** „Kurz und ehrlich“, „Ehrlich und vollständig“, „Ehrlich gesagt“, „Ehrlich bei den Kosten“. Viermal „ehrlich“ zu sagen wirkt das Gegenteil.
3. **Slogan-Formel „X rein. Y raus.“** sieben Mal (Hero-Bühne, Video, Für Schulen, Demo, Notenrechner, Mail). Einmal pro Seite höchstens.
4. **Wiederholung desselben Inhalts auf einer Seite:** /preise sagt Startphase, Gratis/Plus und Gruppen-Pass je drei- bis viermal, /funktionen „Tipps statt Lösungen“ dreimal.
5. **Startup- und Kalendersprache:** „Lern-Cockpit“, „Drei Schritte. Null Chaos.“, „5 Bereiche, ein Ziel“, „Eine Plattform. Vier Blicke.“, „Zusammen lernt's sich leichter“, „Mit deinen Leuten. Wer packt's?“.

## Wichtigste Empfehlungen
- **P0/P1 zuerst:** Hero-Unterzeile und alle Übungen/Probetest-Stellen an den Gratis-Umfang binden (Bedingung im Code wie bei `held.startphase`). Überall „ungefähre Note“ (wie bereits 5343).
- **Feste Zahlen** (10 Mitglieder, 10/50 Fragen, 3 Lernstapel) aus den Plan-Einstellungen lesen; sie sind im Admin änderbar, die Texte nicht.
- **/preise:** „Kurz und ehrlich“, Träger-Karte und -Spalte, Umschalter löschen; Schul-Plan nach /fuer-schulen. Für Duo, Schularbeits-Pass und Team gibt es noch keinen Code. Textvorschlag für die Karten (Preise bewusst offen): *Plus* „Für dich. [Preis] im Monat, monatlich kündbar.“ · *Duo* „Plus zu zweit. [Preis] für beide.“ · *Schularbeits-Pass* „Plus für [Anzahl] Wochen vor einer Schularbeit. Einmal zahlen, kein Abo.“ · *Team* „Plus für eure Lerngruppe ab [Anzahl] Leuten.“ Einziger Anker im Code ist der Ersatzpreis 6,99 € pro Monat (`lib/zahlung-stripe-rein.ts`). Ich habe ihn nicht als Empfehlung übernommen. Offen ist, ob Team den Gruppen-Pass ersetzt.
- **Schulseite:** „Eure Schule. Eure Farbe.“ ersetzen durch „Eure Schule auf Prepped.“ (Nutzen: finden, beitreten). Heute gibt es nur Name, Logo und Akzentfarbe. Als Funktion planen und **erst nach dem Bau bewerben**: Begrüßungstext der Schule, eigenes Titelbild, angepinnte Mitteilungen, Fächer- und Kursübersicht, Schulfarben für Knöpfe und Checklisten.
- **„Keine Werbung“** von /fuer-eltern, /ueber-uns, Meta /fuer-schulen streichen. Im Registrierformular aber nur nach rechtlicher Prüfung, weil die Startphase-Mail Plus bewirbt (REVIEW 6513).
- **„Konto“ statt „Account“**, „Lehrkraft“ statt „Lehrer:in“, „Be prepped.“ statt „Be prepared.“ (Link-Vorschaubild!).

---

## (a) Presse-Seite: Konzept und Texte
**Aufbau (Reihenfolge):** 1 Kurzbeschreibung (Umschalter 1 / 3 / 8 Sätze, je mit „Kopieren“) · 2 Fakten auf einen Blick · 3 Gründer · 4 Logo und App-Icon (bestehende Downloads) · 5 Screenshots als echte PNG-Downloads (heute nur Mock-ups im Browser) · 6 Pressekontakt + Social-Links. Abschnitt „Der Haken im d.“ umbenennen in „Logo und App-Icon.“. Gesamten Seitentext in eine `texte.ts` auslagern (heute fest in `app/presse/page.tsx`).

**1 Satz:** Prepped ist eine Lernplattform aus Wien, mit der Schüler:innen aus ihrem eigenen Unterrichtsstoff Lernseiten, Lernkarten und Übungen machen.

**3 Sätze:** Prepped ist eine Lernplattform aus Wien für Schüler:innen von der Unterstufe bis zur Matura. Aus einem Foto vom Heft, einem Arbeitsblatt oder einer Mitschrift macht Prepped Lernseiten und Lernkarten, mit Plus auch Übungen und Probetests. Ein KI-Tutor kennt diesen Stoff und gibt Tipps statt fertiger Lösungen.

**8 Sätze:** Prepped ist eine Lernplattform für Schüler:innen in Österreich, von der Unterstufe bis zur Matura. Die Idee: Gelernt wird mit dem Stoff, der in der eigenen Klasse wirklich durchgenommen wurde, nicht mit einem fremden Lehrbuch. Schüler:innen fotografieren Heft, Tafel oder Arbeitsblatt oder laden PDF, Word und GoodNotes hoch; Prepped macht daraus Lernseiten und Lernkarten, mit Plus auch Übungen mit wechselnden Zahlen und Probetests mit ungefährer Note. Vor jeder Schularbeit gibt es eine Checkliste zum Abhaken. Der KI-Tutor kennt den hochgeladenen Stoff und hilft mit Tipps und Rückfragen statt mit fertigen Lösungen. Lehrkräfte können Stoff für ihre Klassen freigeben und Abgaben verwalten, Schulen bekommen eine eigene Schulseite. Unter 14 sind die KI-Funktionen erst nach Zustimmung der Eltern nutzbar; Server und Datenbank liegen in der EU. Prepped wurde [Jahr: 2026] von [Vorname Nachname] in Wien gegründet und ist bis [Datum Ende Startphase] kostenlos.

**Fakten auf einen Blick:** Gegründet: [2026] · Sitz: Wien · Gründer: [Vorname Nachname], [Alter/Schule, nur wenn gewünscht] · Team: [derzeit eine Person] · Für: Schüler:innen 10.–13. Schulstufe und Unterstufe [prüfen], Lehrkräfte, Schulen · Läuft im Browser, als App installierbar, kein App-Store · Preis: Gratis-Plan; Plus [Preis]; Startphase gratis bis [Datum] · Nutzer:innen: [Zahl, nur wenn belegt] · Schulen: [Zahl, nur wenn belegt].

**Gründer (Text):** „[Vorname] hat Prepped [Jahr] gegründet, [weil … in eigenen Worten, ein Satz].“ Foto: [Porträt, hoch und quer, mit Bildrecht]. Zitat: [Zitat von Alex, nicht von uns schreiben lassen].

**Kontakt:** Titel „Presseanfragen.“ · Text „Interviews, Hintergrund, Testzugang: Schreib uns, wir antworten [innerhalb von X Werktagen].“ · Mail hallo@prepped.at · darunter Social-Zeile (siehe c).

## (b) Sponsoring → „Kooperationen“
**Bewertung:** „Kooperationen“ ist richtig. Es öffnet die Seite für Firmen, Vereine, Initiativen und Fachleute und sagt „wir machen etwas gemeinsam“. „Partner“ ist kürzer, klingt aber nach einer Liste bestehender Partner (die es nicht gibt) oder nach Affiliate. „Sponsoring“ ist zu eng und klingt nach Logo auf dem Trikot. **Umsetzung:** URL `/kooperationen` (Weiterleitung von `/fuer-firmen`), Footer-Link „Kooperationen“ in die Spalte „Über Prepped“ neben Presse (er ist kein „Für wen“), Kontaktformular-Thema „Kooperation“, Über-uns-Karte „Kooperationen“.

**Seitentext:** h1 „Kooperationen.“ · Unterzeile „Für Firmen, Vereine und alle, die Schüler:innen beim Lernen unterstützen wollen.“ · Kicker WEGE, Titel „So kann es aussehen.“, Lead „Jede Zusammenarbeit ist anders. Das sind Beispiele, keine fertigen Pakete.“ (bleibt) · Karten: **Eine Schule unterstützen**: „Ihr übernehmt den Schul-Plan für eine Schule. Alle bestätigten Schüler:innen und Lehrkräfte dort bekommen Plus.“ **Fachwissen beitragen**: „Ihr kennt euch in einem Fach oder Beruf aus? Zum Beispiel mit einem Artikel im Ratgeber.“ **Eigene Idee**: „Eine Aktion oder ein Projekt mit Schulen: Erzählt uns davon.“ (Karte „Presse“ fällt weg) · Kicker GRENZEN, Titel „Was immer gilt.“, Text „Daten von Schüler:innen geben wir nicht weiter, auch nicht an Kooperationspartner. Wie eure Unterstützung sichtbar wird, besprechen wir gemeinsam. An einer Schule nur, wenn die Schule zustimmt.“ + Datenschutz-Link · Ablauf „In zwei Schritten.“: „Schreibt uns: über das Kontaktformular mit dem Thema ‚Kooperation‘ oder per Mail. Ein paar Sätze reichen.“ / „Wir reden darüber: Wir melden uns und klären, was ihr vorhabt und was zu Prepped passt.“ · Band „Sprecht uns an.“ (bleibt, einmal).

## (c) Social-Links: Platzierung und Text
- **Footer (alle Seiten):** Icon-Reihe unter dem Logo links, Reihenfolge Instagram, TikTok, LinkedIn. Sichtbar nur Icons, `aria-label` „Prepped auf Instagram“, „Prepped auf TikTok“, „Prepped auf LinkedIn“. Keine Zeile wie „Folge uns!“.
- **/presse, Kontaktblock:** Zeile „Auch auf Instagram und TikTok (@preppedat) und LinkedIn (prepped-at).“ mit Links.
- **/kontakt:** unter „Oder schreib direkt an …“: „Oder schreib uns auf Instagram: @preppedat“, wenn dort DMs beantwortet werden; sonst nur die Footer-Icons.
- **Technik:** `lib/suchmaschinen.ts` PROFILE um `https://www.instagram.com/preppedat/` und `https://www.tiktok.com/@preppedat` ergänzen (heute nur LinkedIn). Nicht in Hero, Navigation oder App-Kopfzeile: Social-Links führen von der Anmeldung weg.

---

## Was mich an meiner Sicht unsicher macht
- Ich habe nicht geprüft, ob die Startseite bereits eine Startphase-Bedingung für „Übungen“ rendert. Im Korpus steht keine Variante, live (Startphase) ist der Satz gerade korrekt. P0 gilt für die Zeit nach der Startphase.
- „Keine Werbung“ bei Kooperationen: Alex will es zurücknehmen; für Partner ist es aber die wichtigste Grenze. Ich habe es gestrichen, die Datenregel bleibt. Das ist eine Geschäftsentscheidung.
- Duo, Schularbeits-Pass und Team kenne ich nur als Namen; Plankarten-Texte sind Gerüste ohne Preis.
- Live-Screenshots zeigen teils andere Texte als der Korpus (z. B. „Lad deinen Stoff aus dem Unterricht hoch.“ auf der Startseite). Ich habe den Korpus geprüft.
- Bilder: nur Startseite (Hero), /fuer-firmen und /presse angesehen. Preise, Funktionen, Für Schulen und Über uns habe ich über die .txt-Renderings und den INDEX geprüft.

GEPRÜFT: 1-oeffentlich.md vollständig (IDs 1–18, 2794–3017, 3257–3264, 3417–3902, 4637–4680, 5200–5634, 5873–6141, 6203–6389, 6568–6988, 8570–8573, 10064–10256), 2-onboarding.md marketingnah (3018–3057, 3132–3141, 3296–3322, 5454–5525, 5877–5899, 6485–6567, 8781–8829), 9-mails.md nur Betreffzeilen und Mail-Überschriften (11793–11977, 12028–12079), Footer/Navigation aus 3b (15196–15241). Nicht geprüft: der Rest von 2-onboarding (erste-seite, Tour, Hinweise), 3a–8, Mail-Fließtexte; App-Texte in 6203–6389 (Lernraum) und 10153–10256 (Vokabeln) nur überflogen, weil kein Marketing.
