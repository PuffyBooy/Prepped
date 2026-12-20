# k5-lektor: Kritik aus Sicht des Lektorats

Geprüft: alle 696 Ersatztexte (`neu`, `kurz`, `reduziert`) der anderen Agents in alle-funde.json. Maschinell gegen die Stilregeln aus r5-lektor.md, danach jeden Text gelesen; Originale in inventar.json nachgeschlagen. Ergebnis: Grammatik und Rechtschreibung sind fast überall sauber, aber **14 Vorschläge sind falsch oder führen in die Irre** und sollten nicht so übernommen werden.

## A. Fehlerhafte Ersatztexte (vor Übernahme korrigieren)

**Falsche Sachaussage oder kaputter Platzhalter (P0)**
- **r2-uxwriter-007** „Das Passwort stimmt nicht.“ statt 5465 „Benutzername/E-Mail oder Passwort stimmt nicht.“ verrät, dass das Konto existiert (Konto-Aufzählung). Das schwächt die Sicherheit. Original oder die `kurz`-Variante („Name oder Passwort stimmt nicht.“) behalten.
- **r1-copywriter-087** „Daten bleiben in der EU“ und **r3-brand-039 / r8-creative-064** „(Deine) Daten bleiben bei uns“: Beides stimmt nicht. Fotos und Texte gehen an Anthropic (9838), Sprachaufnahmen an ElevenLabs, USA (10459). Das Original 6949 sagt nur „Server und Datenbank liegen in der EU“, und das ist richtig. Vorschlag: „Kein Verkauf von Daten“.
- **a3a-116** „{g} von {n} gewusst. {n} Wörter kommen nochmal.“: `{n}` steht hier für zwei verschiedene Zahlen, und `{g}` gibt es im Original 9452 gar nicht. Das ist ein Code-Fehler.
- **r8-creative-068** „Willkommen, {vorname}. …“: Das Original 10266 fügt den Vornamen nur an, wenn es einen gibt. Ohne Vornamen steht dann „Willkommen, .“ da. „Drei Stellen“ versteht außerdem niemand.
- **r1-copywriter-061** „In fünf Schritten …“ zählt danach nur vier Schritte auf.
- **r3-brand-027** „Gründer-Vorteil“: Gegründet hat Alex Prepped, nicht die Nutzer:innen. Besser „Früh dabei“ wie in r1-040.

**Falsche Lesart, Mehrdeutigkeit, Grammatik**
- **r2-uxwriter-116** Titel „Versuch löschen?“ liest sich als Aufforderung („versuch zu löschen“). Das Original 7105 „Diesen Versuch löschen?“ behalten.
- **r2-uxwriter-128** „Tipp zum Bestätigen den Namen der Gruppe ein.“ Am Satzanfang liest man „Tipp“ als Hauptwort. Besser: „Gib zum Bestätigen den Namen der Gruppe ein.“
- **r2-uxwriter-059** „Lernseiten gehen dann auch offline“: „offline gehen“ heißt „vom Netz gehen“. Besser: „… funktionieren dann auch ohne Internet.“
- **a89-070** „Gerade Textaufgaben lassen viele aus.“ kann man als „gerade (nicht schiefe) Textaufgaben“ lesen. Besser: „Vor allem Textaufgaben …“
- **a45-051** „erst nach deiner Prüfung“: In Prepped heißt „Prüfung“ sonst Schularbeit oder Test. Besser: „erst, wenn du sie geprüft hast“.
- **r2-uxwriter-069** „Die KI ist für diesen Monat aufgebraucht“: Gemeint ist das Kontingent, nicht die KI. Besser: „Deine KI-Fragen für diesen Monat sind aufgebraucht.“
- **a3b-070** „Automatisch folgt deinem Gerät.“ Ohne Anführungszeichen fehlt dem Satz scheinbar das Subjekt. Besser: „„Automatisch“ folgt der Einstellung deines Geräts.“
- **a3b-068** „Beim Anmelden zusätzlich ein Code …“ hat kein Verb. Besser: „Beim Anmelden brauchst du zusätzlich einen Code aus einer Authenticator-App.“
- **a3a-042** Ein Komma fehlt: „Sag, was es ist, warum es so ist, und gib ein Beispiel.“
- **r3-brand-036** Zwei Doppelpunkte in einem Satz („Direktion: Ihr richtet … ein: wer …“).
- **r6-schueler-015 (kurz)** „Hochladungen“ ist kein Wort. **r1-copywriter-070**: „Lehrkräfte laden hoch …, du gibst frei“ wechselt mitten im Satz die Person.
- **r1-copywriter-003/-004/-010/-029/-058, r3-brand-047**: „macht daraus Lernseite und Lernkarten“ ist Telegrammstil im ganzen Satz. Richtig: „eine Lernseite und Lernkarten“. Ebenso **r1-053 / r4-019** „Mit Freund:innen und Klasse“ und **r8-089** „oder Lerngruppe“: Dort fehlt „deiner“.
- Plural bei 1: **a89-025** „Noch {d.tage} Tage“, **r1-040** „{monate} Monate“, **r2-113** „{n} Aufgaben“. Das Original 11962 löst das mit `=== 1`; diese Fallunterscheidung muss bleiben.

## B. Verstöße gegen die Stilregeln (Glossar), nach Gruppen
- **Anrede:** Für Eltern gilt Sie. **a3b-125** duzt auf /eltern/plus (Original 3114 siezt), das ist P1. Lehrkräfte werden geduzt: **r3-brand-031** „Sie entscheiden“ siezt, r1-074, r4-036 und r8-040 duzen bei derselben ID 3583 korrekt.
- **Account/generisch:** **a45-056** „Die Accounts der Schüler bleiben“ ist doppelt falsch, **a45-065** mischt „Account“ und „Konto“ in einem Satz. r2-uxwriter-147 löst dieselbe Stelle richtig („Die Konten der Schüler:innen“).
- **Lehrkraft:** **r8-creative-012** schreibt „Lehrer:in?“.
- **gratis:** **r8-creative-003/-016/-024** und der Preisvorschlag von r7 schreiben „Kostenlos starten“. Die Regel lautet „Gratis starten“, weil der Plan so heißt.
- **Apostroph:** Alle „geht's/wenn's/Sagt's“ in den Vorschlägen haben den geraden Apostroph ' (r1-008, -020, -050, -056, -065; r2-012; r4-018; r6-003, -014, -031; r8-068; a89-016). Richtig ist ’.
- **Begriffe gehen schon in den Vorschlägen auseinander:** „Fragen an die Lehrkraft“ (a3a-027) gegen „Fragen für die Lehrkraft“ (a3b-088). „Probetest“ steht 16× (r1, r3, r4, r7), „Probeschularbeit“ 4× (a3a, a3b, r2, r4-054). Der Hinweis zur KI kommt in vier Fassungen vor (a3a-073, a3b-099 mit Gedankenstrich, r2-064, r8-090 „gebaut“). „lässt sich nicht rückgängig machen“ (a3a, r2) steht gegen „geht nicht rückgängig“ (a3b-104, -127), „nochmal“ (11×) gegen „noch einmal“ (a3b-046). Bei „Fotografiere/lade“ (a3b-096, r2-074, wie bei Alex) gegen „Fotografier/lad“ (r8-067) gilt Alex' Wortlaut.
- **UI-Namen ohne „…“:** a3b-115 „Heute zeigt …“, r2-044 „auf Heute“, r7-046 „unter Mitgliedschaft“, a3a-102 „(Konto → Mitgliedschaft)“. Richtig ist „Mein Konto“ → „Mitgliedschaft“.
- **Kleinkram:** r2-052 „⌘K“ gibt es nur am Mac, a3a-014 schreibt „Strg+Z“; man braucht eine Regel für die Tastenkürzel. Für Pfeile als Textzeichen (a3a-060, -068, -128, a45-026, r1-035, r8-012, -013) gilt die Regel „keine Pfeile“. Bei a45-042 „3 Wochen … eine Woche“ steht derselbe Satz einmal in Ziffern, einmal in Buchstaben. Gendern: r7 schreibt in der Preistabelle „Jede:r mit eigenen Lernstapeln“, das verstößt gegen die Regel. Dort reicht „Jedes Konto mit eigenen Lernstapeln“.

## C. Zu den 8 Fragen (nur, wo ich anderer Meinung bin)
1. **Zu viel entfernt:** **r2-uxwriter-133** streicht in der Blockier-Meldung den Satz „verlassen kannst du sie selbst“. Das ist ein Sicherheitskontext und widerspricht der Regel im Auftrag. **a3b-099/r2-064** kürzen den KI-Hinweis um „Bei Zweifeln frag …“ (a3a-073 behält den Satz). Er sollte bleiben.
2. **Orientierung fehlt:** **r2-uxwriter-099** „Folgen“ als Überschrift über den Social-Links kann man als „Konsequenzen“ lesen. Besser „Prepped auf Instagram, TikTok und LinkedIn“ (r3-046 hat die richtigen aria-labels).
3. **Zu stark vereinfacht:** **r2-uxwriter-021** und **r7-conversion-040** sagen verschiedene Dinge darüber, was unter 14 ohne Zustimmung der Eltern geht. Bei r2 gehört „Hochladen“ dazu, bei r7 nicht. Das berührt eine Einwilligung: zuerst im Code klären, Kategorie REVIEW, keine Umformulierung. Dasselbe gilt für **r2-uxwriter-132** (8812, Zustimmung zurücknehmen) und **a3a-045**.
4. **Persönlichkeit:** r1-050/r4-018/r6-014 „Hilft dir drauf. Sagt's dir nicht vor.“ ist gutes, umgangssprachliches Österreichisch. Ich habe keinen Einwand, nur der Apostroph muss ’ sein.
5. **Klingt noch künstlich:** r1-011 und r3-010 „Hochladen, lernen, abhaken.“, r4-038 „Hochladen, prüfen, freigeben.“ und r8-061 sind genau die Dreieraufzählungen, die der Auftrag verbietet. Dazu der Gegensatz nach Schema „nicht X, sondern Y“ in r1-016/r4-012/r7-018 „nicht aus (irgend)einem Lehrbuch“. Weiter r8-019 „Ein Plan für jede Phase.“ und r1-117 „Schön, dass du da bist.“
6. **Zielgruppe unterschätzt:** keine neuen Fälle aus meiner Sicht.
7. **Conversion:** r7-034 „von Schüler:innen in ganz Österreich genutzt“ lässt sich nicht belegen. Ohne Zahlen streichen.
8. **Geschmack:** „Be prepped.“ (r1-028, r3-021), „Startklar.“ (r2-054), „Wer was davon hat.“ (r1-071).

## D. Harte Konflikte
- **5465:** r6-051 KEEP. Der Grund steht oben unter A (Sicherheit).
- **6513:** r1-106 REVIEW. Das ist eine Zusage im Registrierformular. Ob man sie streichen darf, entscheidet die Rechtsprüfung, nicht der Stil.
- **4476 / 9838 / 10459:** KEEP bzw. REVIEW, ohne den Text umzuschreiben. **Selbstkorrektur:** Meine eigenen Funde r5-lektor-047 („widerrufen“ → „zurücknehmen“ in 3443) und r5-lektor-021 („abschreiben“ in 10459) berühren Einwilligungstexte. Ich stufe beide auf REVIEW zurück, damit Linktext in der Mail und Einwilligung gleich bleiben.
- **936:** a45-101 KEEP ist in Ordnung, nur ohne Versalien. r2-148 ist die beste Fassung.
- **10000:** a3b-121 KEEP und nicht r2-133 (siehe C1).

## E. Sonderthemen: Widerspruch
- **Du/Sie bei Lehrkräften:** Ich widerspreche r3-brand (Sie). Das Produkt duzt Lehrkräfte schon überall außer im Onboarding, und ein Wechsel innerhalb derselben App ist schlimmer als ein Du. Für Kooperationen schreiben r1-093/-095/-097 und r3-045 „ihr“. Das geht, wenn Alex es so entscheidet, dann aber auf der ganzen Seite und auch in der Presse.
- **Preise:** r7 verwendet „7 Tage“ (r7-047) und „Eine Woche“ (r7-049) nebeneinander, r1-038 „[Anzahl] Wochen“. Wir brauchen eine Angabe. Schreibweise „6,99 € im Monat“, nicht „/Monat“ im Fließtext. „Probetests mit Note“ muss „mit ungefährer Note“ heißen (Auftrag: kein Notenversprechen).
- **Lernstapel:** r6 schlägt „Uploads“ vor, das ist ein Anglizismus. Ich empfehle „3 Mal hochladen pro Monat“ oder „Lernstapel“ mit Erklärung direkt bei der Zahl.
- **Kooperationen:** Den Namen tragen alle mit. Überschrift ohne Punkt („Kooperationen“, nicht „Kooperationen.“ wie in r1-091 und r3-045). „Partner“ nur als Kurzform, nicht gemischt (r3-042 schreibt „Partner bekommen …“ auf derselben Seite).
- **„Eure Schule. Eure Farbe.“:** r3-035/-036 lassen „Farbe“ im Ersatztext stehen. Alex will genau das loswerden.
