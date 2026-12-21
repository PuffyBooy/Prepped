# k2-uxwriter: Kritik aus Sicht UX Writing (App-Texte)

## 1. Zu viel entfernt
- **a3b-092 (P0) / r6-schueler-030, Hochladen 4473/4142:** Beide kürzen auf „Lade Fotos vom Heft … hoch.“ Dabei fällt der Halbsatz zur Sichtbarkeit weg („Ohne Freigabe: im F…“). Die Kürzung geht nur, wenn diese Information direkt an die Auswahl „Wofür baust du?“ kommt, als sichtbarer Text und nicht als Symbol. Sonst weiß niemand mehr, wer den Stoff sieht.
- **r8-creative-075 (MERGE 4474–4478, 9838):** Das Zusammenlegen geht in Ordnung, solange das Pflicht-Häkchen „keine Fotos von Personen“ wörtlich behält. „Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird nichts gebaut.“ darf nur wegfallen, wenn die Ablehnungsmeldung danach genau das sagt. Sonst wirkt eine Ablehnung wie ein Fehler.
- **a3a-062, 7366:** „Dauert etwa eine Minute.“ streicht „Die Uhr läuft erst, wenn du auf ‚Los‘ tippst.“ Genau dieser Satz nimmt vor einer Probeschularbeit die Angst (r6-schueler-050 KEEP). Er bleibt. Die Doppelung im Wartezustand kann weg.
- **r8-creative-088, 3936–3945:** Das Glossar Gruppe/Klasse/Kurs soll in die Hilfe wandern. Die Schülerin (r6-049) hat genau diese Frage an genau dieser Stelle gestellt. Es bleibt da, eingeklappt mit „Was ist der Unterschied?“.
- **r8-creative-083, „Wer sieht was?“ 4935–4943:** Löschen wie geplant (Alex). Ein Verweis auf die Datenschutzerklärung reicht aber nicht. An jedem Feld braucht es eine Kurzzeile („Sehen nur du und der Admin“), sonst fehlt ein Sicherheitshinweis.

## 2. Fehlende Orientierung durch Interface-statt-Text-Vorschläge
- **r8 „Interface statt Text“ Nr. 11, 12, r8-creative-076:** Knöpfe nur als Icon mit Tooltip („Meine Rechnung prüfen“, „Schritt für Schritt lösen“), Begriffe als Tooltip, Klammertext als Tooltip. Am Handy (Hauptgerät laut r6) gibt es keinen Hover. Ein Icon ohne Text ist für 13-Jährige ein Ratespiel. Wenn es reine Icons gibt, brauchen sie ein `aria-label`. Meine Empfehlung: **Knöpfe für Aktionen, die Tutor-Fragen kosten, behalten immer ein Textlabel.**
- **r8 Profil-Nummer als Chip** ist gut. **Support-ID → Hilfe** geht nur, wenn sie im Kontaktformular automatisch eingesetzt wird (so schreibt es r8 selbst). Das gehört dann in die Maßnahme.

## 3. Zu stark vereinfacht: falsche Sammelersetzungen (Gefahr beim Zusammenführen)
- **r4-antiai-044:** EIN Ersatztext „Für heute sind alle KI-Fragen verbraucht. Morgen wieder.“ für 3348 (offene Fragen leer), 7462 (Fehlerheft leer), 7151 (Fehler-Training) und 7069/7432. Das ist für mindestens drei der IDs **sachlich falsch**. Nur 2118/10465 sind Limit-Texte. Die Ersetzung muss pro ID erfolgen: 3348 „Nichts offen.“, 7462 „Noch keine Fehler gesammelt.“, 7151 „Heute ist kein Fehler dran.“
- **r4-antiai-039:** „Alles beim ersten Mal richtig.“ für 10198, 7300, 8593, 10523, 6293, 4225. Falsch bei 7300 (Bestnote Probe-Matura → „Note 1.“), 10523 (Karten-Ziel → „{n} Karten geschafft, das reicht für heute.“), 6293 (ganze Gruppe → „Niemand hatte einen Fehler.“) und 4225 (Satz mit {r} von {g} → nur „Stark –“ streichen). Pro Zustand das Ergebnis nennen, nicht einen Lobersatz durch einen anderen Einheitssatz austauschen.
- **a3b-044:** neu=„Richtig.“ gilt für 4240/4242/4243, aber **4243 ist der Falsch-Zustand** der Revanche. Vorschlag 4243: „Noch nicht. Die Aufgabe kommt morgen wieder.“
- **a3b-112:** „Probetest“ (6168) → „Probeschularbeit“. Auf /pruefungen stehen 6168 „Probetest: {thema}“ und 6170 „Probeschularbeit“ **nebeneinander als zwei Knöpfe**. Es sind zwei Funktionen: der Probetest entsteht beim Hochladen pro Thema (`lib/plaene-katalog.ts` stapel_mehr_seiten), die Probeschularbeit ist eine eigene Route. Nach dieser Umbenennung hätte die Seite zwei gleich beschriftete Knöpfe. Also definieren wie r5-lektor-019 und keinen Begriff streichen.
- **a3b-106:** neu=„Herunterladen“ steht bei orig „Wieder auf neu“. Laut Maßnahme ist „Zurücksetzen“ gemeint. Das Feld `neu` ist verrutscht.
- **a3a-011, 9725:** „Das Limit von {n} KI-Fragen für heute ist erreicht.“ ist Systemsprache. Den Standardsatz soll 9725 liefern („Du hast heute schon alle KI-Fragen gestellt. Morgen geht es weiter.“), nicht umgekehrt.

## 4. Mehr Persönlichkeit, wo sie Information trägt
- Wer Lob streicht, darf die App nicht stumm machen. Erhalten oder einsetzen: 4242 „Erledigt. Der Fehler fliegt aus dem Fehlerheft.“, 404 „Hier gibt's nichts zum Abhaken.“, „Noch 5 Punkte bis zum Vierer.“ und 7193/7468 „Was brauche ich für den Zweier?“ (a3a-076/082 wollen „Notenrechner“ oder löschen; r6-047 hält genau das für den besten Namen). Als Knopf- und Kacheltitel bleibt die Frage. „Notenrechner“ steht nur einmal, als Seitentitel.
- a3b-040, 4191: „1 freier Tag übrig.“ ist gut und sachlich, ersetzt aber eine Wochenlogik-Erklärung. „Die Woche zählt, nicht jeder Tag.“ (4187) einmal stehen lassen, sonst versteht niemand den Zähler.

## 5. Vorschläge der anderen, die selbst künstlich klingen
- r7 Preise: „Gratis lernen. Plus, wenn's ernst wird.“ unterstellt, dass Gratis nicht ernst gemeint ist. „heiße Phase“ bleibt in der Plus-Karte, obwohl r6-016 es ablehnt. „Jede:r mit eigenen Lernstapeln“ widerspricht r5 (kein „jede:r“).
- a3b-056 „Hauptzuordnung“ (4983) ist Behördendeutsch. Als Abzeichen „Standard“ und als Knopf „Als Standard festlegen“ verwenden (r5 „Standardschule“ geht als Langform).
- a3b Footer-Zeile „Folge uns: Instagram · TikTok · LinkedIn“: Aufruf ohne Nutzen. Wie r1/r3/r8 nur Icons mit `aria-label`.
- r3 Kooperationen-Unterzeile „Ihr wollt … etwas machen? Schreibt uns.“ ist eine rhetorische Frage. r1s Unterzeile ist besser.

## 6. Zielgruppe unterschätzt
- r8-creative-059 / r6-024: Gegen das Verschieben ins Kleingedruckte spricht nichts. Die Begründung „das liest keiner“ ist aber kein Kriterium, Einwilligungstexte bleiben REVIEW.
- r1-copywriter-020/r3-014 „Einfacher erklärt“ statt „wie einer 10-Jährigen“: einverstanden. Der Chip im Tutor (3796) muss dann gleich heißen.

## 7. Conversion (App-Strecken)
- Registrieren: **ein** Code-Feld (r6-schueler-022) senkt den Abbruch am stärksten, braucht aber Code-Erkennung im Backend. Bis dahin Label „Code von Lehrkraft oder Schule (falls du einen hast)“ und das Schul-Code-Feld nur nach Auswahl einer Schule.
- 5465 Login-Fehler: **Ich korrigiere meinen eigenen Fund r2-uxwriter-007.** „Das Passwort stimmt nicht“ verrät, dass das Konto existiert. Besser: „Benutzername, E-Mail oder Passwort stimmt nicht.“ plus Link „Code statt Passwort schicken“. Der Ausweg bringt die Conversion, nicht die Genauigkeit.
- 4846 nach abgebrochenem Kauf: a3b-023 („Nichts bezahlt.“) und r7-052 (KEEP) zusammenführen: „Nichts bezahlt. Plus kannst du jederzeit hier holen.“ Der Weg zurück bleibt so drin.
- 4696/4722/4808 Plan-Seite: Karten ohne Kaufknopf sind Sackgassen. Löschen (a3b) und höchstens **eine** Zeile „Bald auch: Duo und Schularbeits-Pass.“ (statt r7-047 als Karte).

## 8. Geschmack (nicht kämpfen)
„Behalten“ oder „Abbrechen“ als Zweitknopf (a45-063). Ich bin für „Abbrechen“, entscheidend ist, dass es überall gleich ist. Dazu Gruß als H1 (a3b), „Hilft dir drauf“, „Be prepped.“, „4,99 €“ gegen „€ 4,99“, „Februar“ gegen „Feber“.

## Harte Konflikte: klare Meinung
- **3215:** KEEP-Inhalt mit r5s Anführungszeichen („Auf „Heute“ siehst du …“). Kein Widerspruch.
- **4292 (a3b-031 P0):** löschen ja, aber P2. Doppelter Aufruf ist kein Launch-Blocker.
- **4351:** „Das hat nicht geklappt“ als Titel behalten (a3b-045). Darunter mein Ausweg-Satz, weil ein Fehler ohne nächsten Schritt eine Sackgasse ist.
- **4492, 8764, 9679, 9681, 10000:** Wortlaut behalten (a3b/a3a KEEP). Meine Funde betreffen nur die Aufteilung in Titel, Text und Knöpfe für den neuen Prepped-Dialog. Inhaltlich sind sie keine Gegenposition.
- **6513:** „Wir verkaufen … keine Werbung.“ hier streichen. Die rechtlich gelesene Zusage steht drei Zeilen tiefer in 6543 (REVIEW) und bleibt dort. Damit ist r3s Einwand erledigt.
- **6529:** r2 statt r6-023 DELETE. Ohne Zweck wirkt die Schulform-Frage wie Datensammeln. Beispiel neutral halten: „z. B. Programmieren an der HTL“ oder ganz ohne Schultyp.
- **7533:** KEEP (Titel = Handlung). a3a-071 macht daraus Zustand plus Anweisung und ist schwächer.
- **9698:** MOVE. Was eine Tutor-Frage kostet, darf nicht nur im Tooltip stehen (a3a-118 KEEP übersieht das Handy).
- **9838, 4476:** unverändert lassen, Sicherheits- und Einwilligungstext. r8-075 nur als Umbau des Layouts.

## Sonderthemen: wo ich widerspreche
- **Preise (r7):** Eine Tabelle mit 5 Spalten passt nicht auf 390 px, also käme wieder „Seitlich wischen“. Vorschlag: Karten für alle Pläne und eine Tabelle nur Gratis gegen Plus. Duo, Pass und Team als „= Plus, für 2 / 7 Tage / eure Gruppe“. „✓/–“ braucht Text für Screenreader. „Probetests mit Note“ in r7 heißt dort „ungefähre Note“ (r1-051). Team: r7 (bezahlt, 3–6) gegen a3b (umbenannter Gratis-Pass). Beide nebeneinander ergeben zwei Gruppenangebote mit unklarer Abgrenzung. Alex muss eins wählen.
- **„Eure Schule. Eure Farbe.“:** r3s „Eingerichtet von eurer Schule.“ nehmen, weil es nur Gebautes verspricht. a45s „Prepped passt sich eurer Schule an.“ verspricht Ungebautes. a45s Funktionsname „Schulprofil“ kollidiert mit „Profil“ im Avatar-Menü. In der Verwaltung besser „Schuleinstellungen“.
- **FAQ + Hilfe (r8):** zusammenlegen ja. Rollen-Reiter als Hauptfilter nein: Schüler:innen ordnen sich nicht selbst ein, und Inhalte in versteckten Reitern findet weder Strg+F noch die Seitensuche. Besser Abschnitte mit Ankern und eine Suche. Alle Links aus der App, die auf /faq#… und /hilfe/… zeigen, müssen umgeleitet werden. Menüname „Hilfe“, nie „Hilfe & FAQ“.
- **Kooperationen:** Der Name stimmt (alle). Das Thema im Kontaktformular muss „Kooperation“ heißen, sonst passen Seite und Auswahl nicht zusammen. Anrede: r1 „ihr“, r5 „Sie“. Ich bin für „ihr“, weil das Kontaktformular, in dem es weitergeht, duzt. „Sie“ auf der Seite und „du“ im Formular wäre ein Bruch mitten im Ablauf.
- **„keine Werbung“:** wie r3, mit meiner Lösung zu 6513 oben.
- **Du/Sie für Lehrkräfte:** r5 (du) statt r3 (Sie). Dialoge, Meldungen (`lib/texte/meldungen/*`) und Auswahl-Komponenten teilen sich Schüler:innen und Lehrkräfte. „Sie“ hieße, jeden geteilten Text je Rolle zu verdoppeln. Das ergibt genau die Uneinheitlichkeit, die wir gerade abbauen. Die 24 Sie-Texte in app/erste-seite fallen weg.
- **Lernstapel:** r6s „Uploads“ ist ein Anglizismus (steht auf r4s Liste). In der UI die Handlung zählen: „3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“, Tabellenzeile „Hochladen pro Monat“. Der Plan-Katalog nennt es selbst „Hochlade-Stapel“.
- **Probetest/Probeschularbeit:** siehe Abschnitt 3. Zwei Funktionen, zwei Namen, auf /pruefungen je eine Zeile Unterschied. **Konto:** Einigkeit, nichts hinzuzufügen.
- **Menüs:** Beim Umstieg auf `components/Auswahl.tsx` (r2, r8, a3a, a45) ist eine Bedingung bisher nicht genannt: Tastatur (Pfeile, Tippen zum Springen, Esc) und VoiceOver/TalkBack müssen so gut funktionieren wie beim nativen `<select>`, bevor ersetzt wird. Für den neuen Bestätigungsdialog gilt: Fokus startet auf „Abbrechen“, Esc schließt, danach springt der Fokus zurück zum auslösenden Knopf.
