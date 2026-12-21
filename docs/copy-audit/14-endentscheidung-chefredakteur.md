# Endentscheidung Copy-Audit prepped.at

Stand: 20.12.2026. Verbindlich sind `entscheidungen.jsonl` (Einzelfunde) und `regeln.md` (Rangfolge, Schutzregeln). Dieses Dokument begründet die großen Linien. Code wurde nur gelesen, Fundstellen stehen als Datei:Zeile.

## 1. Gesamtnote: 6 von 10

**App-Microcopy etwa 7, Marketing und Ratgeber etwa 6.**

Was trägt: Die Grammatik ist sauber, das Vokabular österreichisch (Schularbeit, Matura, Jänner, Zweier), die Fehlermeldungen in der App sind meist konkret und nennen den nächsten Schritt. Einzelne Texte sind stark (siehe `listen.md`, Top 20: z. B. 7366, 3936, 5343, 10091).

Was die Note drückt:
- **Falsche oder ungedeckte Versprechen.** Gratis-Übungen und Gratis-Probetest (5209, 5201/5202, 6722) gegen `drizzle/0047_plaene.sql:78` (ki_uebungen und probetest im Gratis-Plan false). „Nur für dich“ (4494, 4152, 4486) obwohl Lehrkräfte und Admin den Stoff sehen (`app/hochladen/texte.ts:28`). Mehrere Agent-Vorschläge behaupten „Daten bleiben in der EU“, obwohl KI-Anfragen an Anthropic USA gehen (`lib/rechtliches.ts:115–127`). Siehe `widersprueche.md`, 21 Punkte.
- **Wiederholung.** Derselbe Ablauf (hochladen, lernen, abhaken) steht auf Startseite, Preisseite, Schulseite, Ratgeber und in Mails, oft im selben Satzbau.
- **Slogan-Formeln.** Dreiklänge, Paare mit Punkt („Eure Schule. Eure Farbe.“), „auf einen Blick“, „Kurz und ehrlich“. Das liest sich nach Vorlage, nicht nach einem Schüler-Produkt.
- **Uneinheitliche Begriffe.** Lernstapel, Upload, Stoff, Probetest, Probeschularbeit und Thementest werden gemischt; „Plan“, „Abo“ und „Paket“ ebenso.

Eine 7 ist erreichbar, sobald die P0/P1-Funde umgesetzt und die Widersprüche bereinigt sind; eine 8 braucht danach eine Kürzungsrunde im Marketing.

## 2. Die acht Diskussionsfragen

### 2.1 Wurde zu viel entfernt?

Ja, an neun Stellen. Diese Texte bleiben oder kommen zurück:
- **5290** (Startseiten-Kicker-Folge): bleibt in der Fassung von r1-010, P1. 5288/5289 entfallen, 5287 bleibt.
- **5343**: steht in den Top 20 und bleibt unverändert.
- **7366** (Uhr-Satz): a3a-062 abgelehnt. Der Satz erklärt eine echte Regel, die sonst niemand erklärt.
- **3936** (Glossar Gruppe/Klasse/Kurs): bleibt, eingeklappt. Ohne ihn verwechseln Lehrkräfte die drei Begriffe, siehe die a45-Funde.
- **4478** (KI kann Fehler machen) und **4476** (keine Personen fotografieren): Schutzhinweise, Regel S2. Kürzen ja, streichen nein.
- **2839** (Demo-Daten werden gelöscht): bleibt; es ist eine Datenzusage.
- **Sichtbarkeit beim Hochladen**: Die Zeile, wer den Stoff sieht, darf nur weg, wenn „Nur für dich“ korrigiert ist (a3b-093 bleibt P0: „Nicht geteilt“).
- **Tooltips am Handy**: Mehrere Vorschläge verschieben Erklärungen in Tooltips. Auf Touch-Geräten gibt es kein Hover. Erklärungen, die man zum Handeln braucht, bleiben sichtbarer Text.

### 2.2 Wo fehlt Orientierung?

- **Nach der Startphase.** Niemand erklärt an einer Stelle, was am Ende der Startphase passiert. Das wird die erste Frage in der Hilfe (siehe 3.8).
- **Plan-Grenzen in der App.** Jede Limit-Meldung (10 Tutor-Fragen am Tag, 3-mal hochladen im Monat) muss sagen, wann es wieder geht: „Morgen wieder“ bzw. „Ab {datum} wieder“. Vorbild 4243: „Noch nicht. Morgen bekommst du eine neue Chance.“
- **Thementest gegen Probeschularbeit.** Zwei Funktionen, ein Wort (siehe 3.1).
- **Code-Felder.** Codes für Schule, Klasse und Plus werden an mehreren Stellen mit eigenem Text abgefragt. Ziel: ein Feld, ein Satz, das System erkennt die Art.
- **Tour.** Der Start verspricht „in einer Minute“, die Tour hat zwölf Schritte (`components/tour-texte.ts`). Neu: „Wir zeigen dir kurz, wo alles ist.“

### 2.3 Wo wurde zu stark vereinfacht?

- **„Uploads“ als Zähleinheit.** „3 Uploads im Monat“ klingt nach drei Dateien. Der Code erlaubt 3 Lernstapel mit je bis zu 10 Dateien (`0047_plaene.sql:76–85`). Öffentlich: „3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“.
- **Sammelersatz.** 201 Funde fassen mehrere Stellen mit unterschiedlichen Originalen unter einen Ersatztext. Das ist als Muster brauchbar, als Ersatz nicht. Regel M1–M4: Solche Funde gelten als `nur_muster`, umgesetzt wird nur mit ID-genauem Text.
- **Einwilligungen.** Vorschläge, Einwilligungs- und Elterntexte „einfacher“ zu machen (r2-021, r2-132, a3a-045, r5-021, r5-047), werden REVIEW. Rechtstexte ändert dieses Audit nicht.

### 2.4 Wo darf mehr Persönlichkeit hinein?

Die besten Stellen haben sie schon, und zwar dort, wo sie aus dem Schulalltag kommt: „Passt.“, „Hilft dir drauf“, der Zweier, „Die nächste Schularbeit kommt bestimmt.“ (5449, bleibt), „Du bist prepped.“ Mehr davon an Leerzuständen und Abschlussmomenten, nicht in Überschriften. Kein Witz in Fehlermeldungen, die Geld oder Daten betreffen.

### 2.5 Was klingt noch künstlich?

Wird ersetzt oder gestrichen:
- „Hochladen, lernen, abhaken“ als Dreiklang an mehr als einer Stelle. Er bleibt nur im Hero, dort als normaler Satz (5207–5209): „. Prepped baut daraus eine Lernseite und Lernkarten. Dann hakst du ab, was du kannst.“
- Slogan-Paare mit Punkt („Eure Schule. Eure Farbe.“, ähnliche Paare).
- „auf einen Blick“, „Kurz und ehrlich“ (Preisseite, entfällt).
- „Gründer-Vorteil“ als wiederkehrendes Etikett. Er steht künftig nur im Ticket: „+{monate} Monate Plus geschenkt, wenn du dich bis {kurz} registrierst. Danach endet es von selbst.“
- „Plus, wenn’s ernst wird“.
- „Drei Stellen“-Aufzählungen, die nur der Form halber drei sind.

### 2.6 Wo wird die Zielgruppe unterschätzt?

- **Vorgerechnete Kaufentscheidungen.** Texte, die Schüler:innen vorrechnen, ab wann Plus „sich lohnt“, wirken wie Verkaufsdruck. Eine sachliche Zeile genügt (siehe Schularbeits-Pass).
- **Sprache für 10-Jährige.** Die jüngsten Nutzer:innen sind 10. Das heißt kurze Sätze, nicht Kindersprache. Vorschläge mit Verniedlichung abgelehnt.
- **Lob-Totalverbot.** Einige Agents wollten jedes Lob streichen. Abgelehnt: Ein trockenes „Passt.“ oder „Du bist prepped.“ nach echter Leistung bleibt. Gestrichen werden Emojis, Ausrufezeichen-Ketten und Lob ohne Anlass.

### 2.7 Conversion

In dieser Reihenfolge:
1. Hero-Satz reparieren (5207–5209, P0).
2. Ein Code-Feld statt drei.
3. Echte Preise zeigen, aber nur für Gebautes (siehe 3.6). Kein Monats/Jahres-Umschalter ohne Jahrespreis (5954–5956, P0).
4. Unter-18-Zeile: „Unter 18 zahlen deine Eltern.“ direkt an der Plus-Karte.
5. Kündbarkeit nur so versprechen, wie sie gebaut ist (Kundenportal, `lib/zahlung-stripe.ts:150`).
6. Gründer-Angebot einmal, nicht auf jeder Seite.
7. Gesperrte Plus-Funktionen als Textknopf mit Grund („Plus: Foto an den Tutor schicken“), nicht als graues Schloss ohne Text.

### 2.8 Geschmacksfragen, entschieden

- **„Be prepped“**: nur als Logo-Zusatz, nicht im Fließtext.
- **Feber/Februar**: überall „Februar“ (Lektorat und `regeln.md` Abschnitt 5; „Feber“ ist korrekt, wirkt bei 13- bis 19-Jährigen aber ungewohnt). „Jänner“ bleibt.
- **€-Stellung**: „6,99 €“, Zeichen hinten, wie im Code (`lib/zahlung-stripe-rein.ts:21`, `:170`).
- **Kicker „Heute“** auf dem Dashboard: bleibt.
- **„Mit deiner Klasse lernen“** statt „mit der Klasse“: Die eigene Klasse ist gemeint.

## 3. Sonderthemen

### 3.1 Begriffe (verbindlich)

| Begriff | Verwendung |
|---|---|
| Lernstapel | nur in der App. Öffentlich: „Stoff hochladen“ |
| Thementest | Test zu einem Thema (`app/pruefungen/[id]/page.tsx:71–74`) |
| Probeschularbeit | ganze Schularbeit, eigene Route (`:80–84`) |
| Probematura | Matura-Übung |
| Konto | nicht „Profil“ für Einstellungen |
| Hilfe | ein Menüpunkt, FAQ ist ein Abschnitt darin |
| Kooperationen | statt „Sponsoring“ und statt „Partner“ |
| Standardschule | statt „Hauptschule“ |
| Plan | statt „Abo“ und „Paket“ (Gratis, Plus, Schul-Plan) |
| Checkliste | für die Abhak-Liste |

Das Plus-Flag heißt im Code `probetest`, sperrt aber die Probeschularbeit (`app/uebungen/probeschularbeit/aktionen.ts:41`). Der Text auf der Plan-Seite sagt „Probeschularbeit“, nicht „Probetest“.

### 3.2 Anrede

Schüler:innen und Lehrkräfte: du. Schulen: ihr. Eltern: Sie. Kooperationen: ihr. Presse: keine Anrede, dritte Person.

### 3.3 Tutor-Formel

Laut `lib/tutor.ts:144` gibt der Tutor bei Übungsaufgaben zuerst einen Tipp; die Lösung kommt nach einem Versuch oder einem Tipp. „Nie die Lösung“ ist falsch. Verbindlich: „Der Tutor kennt deinen Stoff. Er gibt dir zuerst einen Tipp, nicht gleich die Lösung.“ Auch `lib/hilfe.ts:128` („erst danach die Lösung“) ist damit konsistent.

### 3.4 „Keine Werbung“

Bleibt nur dort, wo es eine rechtliche Zusage ist (Datenschutz, Einwilligung), dort als REVIEW für Alex (offene Frage 7). In Marketing, Kooperationen (3502) und Mails (6513: nur der Halbsatz „schicken keine Werbung“ entfällt) fällt es weg, weil die Startphase-Mails (11962–11966) selbst werbend sind.

### 3.5 Stimme, Emojis, Lob

Die KI sagt nie „ich“, außer im Tutor-Chat. Keine Emojis in Produkttexten. Lob nur mit Anlass; „Du bist prepped.“ ist der eine feste Satz.

### 3.6 Preise

Festgelegt im Code: Plus 6,99 € pro Monat (`lib/zahlung-stripe-rein.ts:21`, `docs/bezahlen.md:48`), nur Monatsabo (`lib/zahlung-stripe.ts:130`). Bezahlen ist per Schalter aus (`lib/schalter.ts:268–272`). Startphase bis 31.8.2027 (`lib/plaene.ts:42`).

**Endempfehlung:**
- **Gratis** bleibt Einstieg, Grenzen ehrlich benannt: 10 Tutor-Fragen am Tag, 3-mal hochladen im Monat, keine KI-Übungen, keine Probeschularbeit.
- **Plus 6,99 € im Monat.** Karte: „Plus · 6,99 € im Monat · bis {kurz} gratis“.
- **Plus Schuljahr 49 € einmalig, gültig bis 30.6.** Das sind rund 30 % weniger als 10 × 6,99 €. Kein Abo, also keine Kündigung nötig. Passt zum Schuljahr und zu Eltern als Zahlenden.
- **Schularbeits-Pass 3,99 € für 7 Tage.** Für die Woche vor einer Schularbeit. Karte mit einer sachlichen Zeile: „Ab der zweiten Schularbeit im Monat ist Plus günstiger.“
- **Duo 9,99 € im Monat für 2 Konten.** Zuerst für Geschwister.
- **Team 14,99 € im Monat für 3–6 Personen.**
- Unter 18 zahlen die Eltern; die Zeile steht an jeder Kaufkarte.
- Keine Streichpreise, keine „statt“-Preise, keine Vergleiche mit Nachhilfe-Stundensätzen.
- Karten mit Kaufknopf erst, wenn das Produkt gebaut ist. Heute: Duo und Pass „Preis folgt“ (`app/konto/plan/daten.ts:18–21`), Team gar nicht.

**Team gegen Gratis-Gruppen-Pass (offen für Alex).** Heute gibt es einen Gruppen-Pass: ab 10 Personen in einer Gruppe gratis Plus (`lib/gruppen-pass.ts:13,17`, Vorgabe 10, im Admin änderbar). Ein bezahltes Team für 3–6 kollidiert damit nicht direkt, sendet aber zwei Signale.
- *Variante A (Empfehlung):* Der Gratis-Gruppen-Pass ist ein Startphasen-Angebot und endet mit ihr. Danach gibt es Team (3–6, 14,99 €) und den Schul-Plan.
- *Variante B:* Team und Gruppen-Pass sind dasselbe: unter 10 zahlt man Team, ab 10 ist es gratis. Einfacher zu erklären, aber ein dauerhaftes Gratis-Schlupfloch, sobald sich 10 Leute zusammentun.

### 3.7 „Eure Schule. Eure Farbe.“

Entfällt (`app/fuer-schulen/texte.ts:134–135`). Ersatz: „Eure Schule stellt Prepped ein.“ und darunter „Wer dazugehört, ob die KI läuft, Logo und Farbe. Das gilt für alle Schüler:innen und Lehrkräfte eurer Schule.“ Funktionsname in der App: „Schuleinstellungen“. Beworben wird nur, was gebaut ist; der Ausbau-Fahrplan aus den a45-Funden ist interne Reihenfolge, keine Seitenaussage (offene Frage 8). „Für Schulen und Träger“ entfällt überall.

### 3.8 Hilfe und FAQ

Es gibt heute `app/faq` und `app/hilfe`. Entscheidung: **eine** Seite `/hilfe`. `/faq` leitet per 301 auf `/hilfe#fragen`. Abschnitte mit Ankern und einer Suche statt versteckter Reiter. Erste Frage: „Was passiert nach der Startphase?“ Preisfragen unter `/hilfe#preise`, damit die Preisseite ohne Erklärblock auskommt. Menüpunkt: „Hilfe“.

### 3.9 Presse

`/presse` bekommt: Kurzbeschreibung in einem und in drei Sätzen; Fakten (Start, Schularten, Preis, Datenstandorte); Logo mit einem Satz zum Haken; Screenshots als PNG; „Presseanfragen: hallo@prepped.at“; die Social-Handles sichtbar. Datensatz korrekt: „Server und Datenbank liegen in der EU. KI-Anfragen gehen ohne Namen an Anthropic (USA).“ (wie 3688, 10787). Angaben zum Gründer nur nach Alex’ ausdrücklichem OK (offene Frage 5).

### 3.10 Kooperationen

„Sponsoring“ heißt künftig „Kooperationen“. Route `/kooperationen`, `/fuer-firmen` leitet weiter. Aufbau: H1 ohne Punkt; Unterzeile „Für alle, die mit Prepped etwas für Schüler:innen machen wollen.“; drei Karten (z. B. Inhalte, Aktionen für Schulen, Stipendien/Plätze); ein Datensatz (keine Schülerdaten an Kooperationspartner); ein Knopf zum Kontaktformular mit Thema „Kooperation“. Das Wort „Werbung“ im Datensatz nur, wenn Alex es als Zusage halten will (3502 vorerst ohne).

### 3.11 Social Media

Footer: Icons in der Reihenfolge Instagram, TikTok, LinkedIn, jeweils mit `aria-label` („Prepped auf Instagram“). Presse-Seite: eine Zeile mit den Handles. Kontaktseite: Instagram nur nennen, wenn DMs beantwortet werden (offene Frage 6). `lib/suchmaschinen.ts:57` (PROFILE) enthält nur LinkedIn und muss um Instagram und TikTok ergänzt werden, sonst fehlen sie in den strukturierten Daten. Kein „Folge uns“, kein Social-Block mitten in der App.

### 3.12 Menüs und Dialoge einheitlich

Heute: 17 Dateien mit nativem `<select>`, 57 Dateien mit `components/Auswahl.tsx`, 73 Stellen mit `confirm(`. Entscheidung:
- Alle `<select>` auf `Auswahl.tsx` umstellen. Bedingung: Auswahl.tsx ist mit Tastatur bedienbar und für Screenreader beschriftet; sonst zuerst das reparieren.
- Alle `confirm(` durch einen Prepped-Dialog ersetzen. Regeln: B1 Titel sagt die Folge („Lernstapel löschen?“). B2 ein Satz, was verloren geht. B3 Knöpfe mit Verb („Löschen“ / „Abbrechen“), nie „OK“. B4 Fokus startet auf „Abbrechen“. B5 Esc schließt.

### 3.13 „Wer sieht was“

Der Block darf nur entfernt werden, wenn jede Eingabe mit Sichtbarkeit eine eigene Zeile bekommt und „Nur für dich“ korrigiert ist. Bis dahin bleibt er.

## 4. Offene Fragen an Alex

1. **Team oder Gruppen-Pass?** Variante A (Gruppen-Pass endet mit der Startphase, danach Team 3–6) oder B (Team = Gruppen-Pass, ab 10 gratis)?
2. **Preispunkte.** 6,99 € im Monat steht. Sind 49 € fürs Schuljahr, 3,99 € für den 7-Tage-Pass, 9,99 € Duo und 14,99 € Team so gewollt?
3. **Duo nur innerhalb einer Familie** oder für zwei beliebige Personen?
4. **Startphase-Ende.** Code sagt 31.8.2027 (`lib/plaene.ts:42`), Texte nennen 30.1. Welches Datum gilt in Produktion?
   **Antwort Alex, 20.12.2026:** Die Startphase läuft derzeit bis **30.1.2027**. Alle Texte nennen dieses Datum (aus der Einstellung, nicht fest im Text); die Code-Vorgabe 31.8.2027 in `lib/plaene.ts:42` gilt nur, wo kein Datum eingestellt ist, und sollte angeglichen werden.
5. **Gründer in der Presse.** Name, Alter, Schule, Foto: was darf öffentlich stehen?
6. **Instagram-DMs.** Werden sie beantwortet? Nur dann kommt Instagram auf die Kontaktseite.
7. **„Keine Werbung“** in Datenschutzerklärung und Einwilligung behalten, und wie verträgt es sich mit den Startphase-Mails?
8. **Schuleinstellungen.** In welcher Reihenfolge wird ausgebaut (Mitglieder, KI an/aus, Logo, Farbe, weitere)? Davon hängt ab, was die Schulseite versprechen darf.

### Antworten von Alex, 21.12.2026

1. **Team gegen Gruppen-Pass:** Variante A. Der Gratis-Gruppen-Pass gilt nur in der Startphase, danach gibt es Team (3 bis 6 Personen). Im Code endet er noch nicht von selbst (`lib/gruppen-pass.ts`), nur die Texte sagen es.
2. **Preise:** wie vorgeschlagen. Plus 6,99 € im Monat oder 49 € fürs Schuljahr, Schularbeits-Pass 3,99 € für 7 Tage, Duo 9,99 €, Team 14,99 €.
3. **Duo:** für zwei beliebige Personen.
5. **Gründer in der Presse:** nur „Alex, Gründer“, kein Alter, keine Schule, kein Foto.
6. **Instagram:** Nachrichten werden beantwortet, Instagram steht auf der Kontaktseite.
7. **„Keine Werbung“:** überall raus (Datenschutz, Einwilligung, Über uns, Kooperationen, Impressum-Kurztext). „Kein Verkauf von Daten“ bleibt.
8. **Schuleinstellungen:** zuerst Mitglieder, KI an/aus, danach Logo und Farbe.
