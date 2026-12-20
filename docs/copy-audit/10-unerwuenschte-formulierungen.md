# 10 · Unerwünschte Formulierungen

Stand: 20.12.2026 · gehört zu `PREPPED_WRITING_GUIDELINES.md` (Abschnitt 11) und `08-glossar.md`

Grundlage: `ergebnisse/r4-antiai.md` (Liste und Zählungen), ergänzt um Funde aus r1, r2, r3, r5, den Kritiken `diskussion/k*.md`, `chef/listen.md`, `chef/widersprueche.md` und den verbotenen Aussagen aus `chef/regeln.md` F2.

**Zählmethode.** „Häufigkeit heute“ ist, wo nicht anders vermerkt, neu gezählt: Regex über die deutschen Textzeilen von `korpus/1-oeffentlich.md` bis `korpus/9-mails.md` (14 286 Zeilen, ohne `KERN-fuer-rollen.md`, das Zeilen doppelt enthält, ohne englische Meldungen). Angegeben sind Vorkommen und in Klammern die Zahl der Texte. „(r4)“ heißt: Zahl aus r4, weil ein Regex das Muster nicht sauber trennt (z. B. Überschriften, geteilte Strings). Rechtstexte (`6-rechtliches`) sind mitgezählt, werden aber nie ohne Rechtsprüfung geändert (regeln.md S1). Zählungen zeigen Häufungen, nicht automatisch Fehler: Ein Teil der Gedankenstriche ist ein echter Einschub, ein Teil der Pfeile steht in Formeln.

**Grundregel für jeden Treffer:** Zuerst fragen, ob der Text ganz weg kann. Ersatz nur pro ID, nie ein Sammelersatz für verschiedene Originale (regeln.md M2).

## A. Satzzeichen, Zeichen, Typografie

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| Gedankenstrich „ – “ als Satzverbinder | 738 (721 Texte); Dichte pro 100 Texte: 3a 7,4 · 7-hilfe 12,0 · Rechtliches 16,0 · öffentlich 1,1 | 2930 „Einen Termin – oder gleich den ganzen Schularbeitsplan als Foto.“ · 2948 „Tafelbild fotografieren, hochladen – die KI baut die Lernseite.“ · 9839 „Die KI kann Fehler machen – vergleich das Ergebnis mit deinen Unterlagen.“ · 7074 „Du hast heute schon alle {n} KI-Fragen gestellt – morgen geht es wieder.“ | Punkt, Doppelpunkt oder Komma. Höchstens ein echter Einschub pro Text. |
| Ausrufezeichen in Rückmeldungen und Begrüßungen | 131 (130 Texte), CSS `!important` herausgerechnet; dichteste Bereiche: Mails, App-Lernen | 3010 „Schön, dass du da bist!“ · 3826 „Gut!“ · 2118 „Für heute sind alle KI-Fragen verbraucht. Morgen geht es weiter!“ | Punkt. Ausrufezeichen nur in Grüßen wie „Viel Erfolg!“. |
| „Richtig!“, „Alles richtig!“ | 21 Texte | 9458 „Richtig!“ · 9412 „Alles richtig!“ · 10686 „Alles richtig! Nächstes Thema: {titel}“ | „Richtig.“ / „Alles richtig.“ |
| Emojis als Text oder Icon | 108 Vorkommen (104 Texte) | 2114 „✨ Ganze Seite mit KI verbessern“ · 3343 „Keine offenen Fragen. 🎉“ · 10523 „Du hast genug – stark! 💪“ · 2094 „💬 Mit der KI besprechen“ · 9823 „📅 Heute ist die Prüfung – viel Erfolg!“ | Linien-Icon aus dem App-Set mit `aria-label`, sonst nichts. ✨ an KI-Knöpfen ersatzlos. |
| Symbole im Knopftext | Teil der Emoji-Zählung | 5569 „⬇ Herunterladen“ · 8851 „🔎 Bild aus dem Internet suchen“ | „Herunterladen“, „Bild suchen“ (Icon getrennt) |
| Pfeile als Textzeichen (→, ←) | 269 (205 Texte), davon ein Teil in Formeln | 2977 „Weiter →“ · 3858 „Mehr zum Gruppen-Pass →“ · 6037 „Seitlich wischen für alle Pläne →“ · 8758 „mehr unter Konto → Mitgliedschaft“ | Pfeil als Icon. Im Text nur zwischen UI-Namen: „Mein Konto“ → „Plan“. |
| Gerader Apostroph ' | 370 (359 Texte, alle Bereiche) | 2918 „Los geht's“ · 3555 „19 von 24 haben's geschafft“ · 3580 „So läuft's für Lehrkräfte“ | ’ (U+2019): geht’s. |
| GROSSBUCHSTABEN als Hervorhebung | 5 (r5); maschinell 131 Treffer, fast alle Abkürzungen (DSGVO) | 2155 „Wirklich ALLE deine Tutor-Chats löschen?“ · 2893 „TIPP“ | Normale Schreibung, Konsequenz im Satz nennen. |
| „&“ in Text und Überschrift | 77 Texte | 3475 „Zusammenarbeit & Sponsoring · Prepped“ · 3575 „Bildungsdirektion & Träger“ | „und“. „&“ nur in kurzen Menülabels. |
| „min“ statt „Min.“ | 5 Texte | 5280 „4 min“ · 5286 „ca. 26 min“ | „Min.“ |
| Uhrzeit mit führender Null | 1 | 11309 „am Montag um 08:00 Uhr“ | „8:00 Uhr“ |
| „Januar“, „Jan“ | 2 | 8001 „Jan“ · 11267 „13 Jan 2027“ | „Jänner“, „Jän“. Februar bleibt Februar (nie „Feber“, heute 0). |
| Imperativ ohne e bei -igen | 1 (r5: 2) | 11799 „Bestätig noch kurz deine Adresse …“ | „Bestätige“ |

## B. Formeln, Slogans, Wiederholungen

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| „Tipps statt Lösungen“, „statt fertige Lösungen“ | 25 Texte (r4: 31 inkl. Varianten) | 2890 „Tipps statt Lösungen.“ · 3429 „Tipps statt Lösungen“ · 10800 „… statt fertige Lösungen hinzuschreiben. So verstehst du den Stoff wirklich, und das merkst du bei der Schularbeit.“ · 12440 (Ratgeber) | Tutor: „Der Tutor kennt deinen Stoff. Er gibt dir zuerst einen Tipp, nicht gleich die Lösung.“ Übungen: „Erst Tipps, dann die Lösung.“ Einmal pro Seite. 10091 (Demo) bleibt. |
| „X rein. Y raus.“ | 5 Texte (r4: 7 Varianten inkl. geteilter Strings) | 2896 „Stoff rein. Seite raus.“ · 5239 „Foto rein. Lernseite raus.“ · 11801 „Ab jetzt gilt: Foto vom Stoff rein, Lernseite raus.“ · 3530 „Stoff rein.“ · 5288 „Dein Stoff rein.“ | Nur beim Notenrechner (5601/5602 „Punkte rein, Note raus.“). Sonst streichen oder sachlicher Satz. |
| Slogan-Paare und Staccato-Überschriften | ca. 12 (r4, geteilte Strings) | 5294/5295 „Drei Schritte. Null Chaos.“ · 5380 „Kein Schummeln. Nur Kapieren.“ · 3558/3559 „Eine Plattform. Vier Blicke.“ · 3763/3764 „Dein Stoff. Endlich lernbar.“ · 3639/3640 „Eure Schule. Eure Farbe.“ | Normaler Satz oder streichen. 3639/3640 → „Eure Schule stellt Prepped ein.“ |
| Dreiklang „Hochladen, lernen, abhaken“ und andere Dreierketten aus Gewohnheit | 402 Listen „A, B und C“ (r4), die meisten sachlich nötig | 5310 „Checkliste abhaken, Probetest schreiben, Note sehen. Dann ruhig schlafen.“ · 3939 „Freund:innen, Lerngruppe, Projekt.“ · Vorschlag r8-061 „Schulen unterstützen, Wissen beitragen oder gemeinsam etwas bauen.“ | Der Dreiklang steht nur im Hero als normaler Satz (5207–5209). Sonst die eine Aussage, die zählt. Sachlich nötige Aufzählungen bleiben. |
| Produktformel „Lernseite(n) und/mit Lernkarten“, „Prepped/KI baut/macht daraus“ | 17 Texte bzw. 26 Texte | 5423 „Lernseiten und Lernkarten aus deinem Stoff“ · 5964 (gleich) · 10309 „… die KI baut dir gleich Lernseiten, Lernkarten und Übungen daraus.“ | Höchstens einmal pro Seite (regeln.md 5, k4). Sonst konkret zum Abschnitt. |
| „Es startet kein Abo“, „Gratis heißt gratis“ | 12 Texte | 3450, 3657, 3900, 5418 „… es startet kein Abo.“ · 6961 „Gratis heißt gratis. Ein Abo startet nie von selbst.“ | Einmal pro Seite; auf /fuer-eltern bleibt 3452. „Gratis heißt gratis.“ streichen. |
| „geschenkt“ | 6 Texte | 5417 „{monate} Monate Plus geschenkt“ · 5948 „+{monate} Monate Plus geschenkt“ | Einmal, nur im Startphase-Hinweis. Bei Einladungstagen „dazu“. |
| „an einem Ort“ | 8 Texte (1 legitim im Ratgeber) | 3866 „Termine, Checklisten und deine Schule. Alles an einem Ort.“ · 3921 „Gemeinsam lernen: Prüfungstermine, Stoff und Dateien an einem Ort.“ · 5902 „Mitteilungen, Antworten und Fristen an einem Ort.“ · 7733 „Deine Unterlagen, Videos und Links an einem Ort.“ | Ersatzlos streichen. |
| „auf einen Blick“ | 2 Texte (+5 in Vorschlägen, k4) | 3868 „Was drankommt, auf einen Blick.“ · 5254 „Checkliste, Countdown und Fortschritt auf einen Blick.“ | Streichen oder sagen, was man sieht: „Du siehst, welche Themen noch fehlen und wie viele Tage bleiben.“ |
| „Alles, was du (zum Lernen) brauchst“, „Hier ist alles, was Prepped kann“ | 3 Texte (ohne sachliche Treffer) | 6727 „Prepped macht daraus alles, was du zum Lernen brauchst.“ · 5316 „Alles, was du vor dem …“ · 3748 „… Hier ist alles, was Prepped kann.“ | Konkret aufzählen oder streichen. |
| „Ohne Login / ohne Anmeldung / ohne E-Mail“-Ketten | 27 (25 Texte) | 2810 „Ohne Login. Ohne E-Mail.“ · 2841 „Kein Login, keine E-Mail, keine Installation.“ · 3006 „Jetzt selbst ausprobieren – ohne Anmeldung.“ | Einmal pro Seite, „ohne Konto“. |
| „Be prepped.“ / „Be prepared.“ im Fließtext | 8 Texte | 2794 „Be prepared.“ · 5448 „Be prepped.“ · 5923 „Be prepped.“ | Nur als Logo-Zusatz, Schreibweise „Be prepped.“ |
| „heiße Phase“ | 4 | 5938 „Plus ist für die heiße Phase vor Schularbeit und Matura.“ · 5969 „Für die heiße Phase“ · 4695 (gleich) | „vor Schularbeit und Matura“ |
| „Plus, wenn’s ernst wird“, „Gratis lernen. Plus, wenn’s ernst wird.“ | 0 im Korpus, Vorschlag r7 | – | Nie verwenden (unterstellt, Gratis sei nicht ernst). |
| „X statt Y“ als Ratgeber-Überschrift | 6 (r4) | 12143 „Schritt 5: Erklären statt lesen“ · 12586 „Mathe-Schularbeit üben: rechnen statt lesen“ · 13083 „2. Abfragen statt anschauen“ | Höchstens zwei pro Artikel, Rest positiv formulieren. |
| „nicht X, sondern Y“ als künstlicher Gegensatz | 14 Texte mit „sondern“ (a89: 42 inkl. „statt“) | 12405 „Die KI macht die Arbeit nicht für dich, sondern mit dir.“ · 5321 „…, nicht aus irgendeinem Lehrbuch.“ | Positiv sagen, was ist. |
| Ratgeber-Schablone „Frage? So …: A, B, C.“ | 9 (r4) | 12121 „Chaotisches Heft, Lücken in der Mitschrift? So machst du …“ · 13025 „Schularbeit in einer Woche? So planst du die letzten 7 bis 10 Tage: …, ruhig schlafen.“ | Satzbau variieren. |
| „Damit …“ / „So …“-Nutzensatz, der Offensichtliches erklärt | 94 (r4), davon 34 im Ratgeber | 3874 „Alle Tests und Schularbeiten deiner Gruppe. Damit nichts überraschend kommt.“ | Streichen. |
| Eigenwerbung am Ende jedes Ratgeber-Artikels | 22 Anreißer (a89) | 12165 „Du fotografierst Heft, Tafel oder Arbeitsblatt … Prepped macht daraus eine Lernseite …, Lernkarten und Übungen.“ | Nur im Kasten „So geht’s in Prepped“, einmal. Prüfungsangst-Artikel ohne Produktblock. |
| Übersichtssatz unter eindeutiger Überschrift | Einzelfälle | 7831 „Kurse, Klassen, Stoff und Abgaben an einem Ort.“ · 4160 „Lesen, Üben und Wiederholen wechseln sich ab. …“ · 3745 „5 Bereiche, ein Ziel“ | Ersatzlos streichen. |

## C. Lob, Coach-Ton, Begrüßung

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| „Stark!“, „– stark!“ | 8 | 10198 „Stark!“ · 7080 „Stark! Das hast du richtig gut verstanden.“ · 7300 „Besser geht’s nicht. Stark!“ · 6293 „Niemand hatte einen Fehler – stark!“ | Ergebnis pro ID: 7080 „Das hast du gut erklärt.“ · 7300 „Note 1.“ · 6293 „Niemand hatte einen Fehler.“ · 10198 streichen (Ergebnis steht daneben). |
| „Super!“, „Super gemacht“ | 3 | 7442 „Super gemacht – du hast die Aufgabe selbst gelöst.“ · 9478 „Super!“ | 7442 „Selbst gelöst.“ |
| „Gut!“, „Gemerkt!“ | 2 + 1 | 3826 „Gut!“ · 13856 „Gemerkt! Die Frage steht jetzt auf der Liste für den Lehrer.“ | „Gemerkt. Die Frage steht jetzt auf der Liste für deine Lehrkraft.“ |
| „Weiter so“, „Lust auf …?“ | 2 + 1 | 4226 „Weiter so – heute vielleicht das nächste Thema?“ · 4225 „Stark – Lust auf ein neues Set?“ · 10662 „Weiter so“ | 4225 „{w}: {titel} {r} von {g}.“ Sonst streichen. |
| „Ganz knapp!“ | 2 | 10690 „Ganz knapp! Gleich nochmal – diesmal ohne Fehler.“ · 10689 „Ganz knapp! Gleich nochmal – mit neuen Zahlen.“ | „Nochmal mit neuen Zahlen.“ (erscheint auch bei 0 von 1) |
| „Gut so!“ im Leerzustand | 2 | 3348 „Gerade keine. Gut so!“ · 7462 „Noch leer – gut so!“ | 3348 „Nichts offen.“ · 7462 „Noch keine Fehler gesammelt.“ |
| „kein Problem“ | 2 | 4243 „Noch nicht – kein Problem. Morgen bekommst du eine neue Chance.“ · 9149 „Du hast nicht geraten – kein Problem.“ | 4243 „Noch nicht. Morgen bekommst du eine neue Chance.“ |
| „startklar“, „Du bist startklar!“, „steht!“ | 5 | 10267 „Du bist startklar!“ · 4292 „… dann ist Prepped startklar.“ · 3240 „Deine erste Seite steht!“ | 10267 „Startklar.“ · 3240 „Deine erste Seite ist fertig.“ · 4292 streichen. |
| „Schön, dass du (wieder) da bist“ | 5 | 3010 „Schön, dass du da bist!“ · 4216 „Schön, dass du wieder da bist“ · 5508 „Schön, dass du da bist.“ | In der App streichen. Statt Begrüßung: „Weiterlernen“. |
| „Hallo {vorname}!“, „Willkommen, {vorname}!“ mit Wir-Frage | 4 Wir-Fragen; „Hallo“ 32, „Willkommen“ 19 Texte gesamt (Mails teils korrekt) | 3141 „Hallo {vorname}! Bauen wir gleich deine erste Lernseite?“ · 3144 „Willkommen, {vorname}! Bauen wir gleich Ihre erste Seite?“ · 10439 „Hallo! Womit fangen wir an?“ | Handlung statt Begrüßung: 3141 „Deine erste Lernseite“. Bedingten Vornamen erhalten. |
| „Los geht’s“ als Knopf oder Abschluss | 7 | 2918, 6258, 3322, 7050, 10258 „Los geht’s“ | Verb der Aktion („Lernseite öffnen“, „Rundgang starten“). |
| Trost- und Erziehungssätze | Einzelfälle | 4191 „Jeder Lerntag zählt trotzdem.“ · 6906 „Das bringt dir bei der Schularbeit viel mehr.“ · 5357 „Genau das bleibt bei der Schularbeit hängen.“ · 5010 „… nur die Freude am gemeinsamen Lernen.“ | Streichen. |
| Jugendsprache als Deko | Einzelfälle | 5383 „Wer packt’s?“ · 5295 „Null Chaos.“ · 5311 „der beste Teil“ · 5386 „Crew“ | Streichen. 5382/5383 → „Mit deiner Klasse lernen.“ |
| Verkindlichung | 3 | 3811 „„Erklär's mir wie einer 10-Jährigen““ · 5362 „Wie einer 10-Jährigen“ · 6866 „Kannst du's mir wie einer 10-Jährigen erklären?“ | „Einfacher erklärt“ / „Erklär’s mir einfacher“ |

## D. Stimme und Absender

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| Ich-Stimme der App außerhalb des Tutor-Chats | 6 (r4) | 3205 „Ich baue deine Seite …“ · 4251 „Kein Stress, ich hab's auf {tage} verteilt.“ · 4253 „… Mein Vorschlag: zuerst die schwierigeren …“ · 3180 „Woraus soll ich bauen?“ · 3143 „… gibst mir etwas Stoff … Ich baue daraus …“ | Zustand oder „Prepped“: 3205 „Deine Lernseite wird erstellt …“ · 3180 „Was hast du aus dem Unterricht?“ |
| Wir-Fragen der App | 4 | 3141, 3142, 3144, 3145 „Bauen wir gleich …?“ | Handlung als Titel. |
| KI mit Personennamen | 6 | 10420 „Mia · KI-Tutor“ · 10449 „Du erklärst gerade Mia (gespielt von der KI).“ | „Tutor“. Keine Figur. |
| „KI baut“ als Überschrift | 10 (r4) | 3591 „KI baut, du prüfst“ · 6746 „KI baut“ · 6774 „Schritt 2 · Die KI baut“ | Ergebnis nennen („Lernseite und Lernkarten“), KI im Text. |
| Sie für Lehrkräfte | 24 Texte in `app/erste-seite` (r5) | 3144 „Willkommen, {vorname}! Bauen wir gleich Ihre erste Seite?“ · 3236 „Alle Seiten, die Sie bauen.“ | Du (Endentscheidung 3.2). |

## E. Fehler, Laden, Dialoge

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| „leider“ ohne Ursache | 12 | 3217 „Das hat leider nicht geklappt.“ · 10210 „Leider falsch“ · 3255 „Gerade geht das leider nicht“ | Ursache und nächster Schritt. Beim Üben: „Nicht ganz.“ |
| „Bitte nochmal.“ ohne Weg | 37 Texte mit „Bitte (später) nochmal“ | 5462 „Die Sicherheitsprüfung hat nicht geklappt. Bitte nochmal.“ · 6223 „Keine Verbindung. Bitte nochmal versuchen.“ | Was jetzt: „Lade die Seite neu und versuch es nochmal.“ (13877) |
| Server- und Behördendeutsch | „Ungültige …“ 7, „Zu viele Anfragen.“ 4 | 13822 „Ungültige Auswahl.“ · 14579 „Ungültige Eingabe.“ · 13881 „Zu viele Anfragen. Bitte gleich nochmal.“ | Sagen, was nicht passt und was zu tun ist. |
| Fehlermeldung im Infinitiv | 62 (maschinell; r5: 65) | 4675 „Bitte deinen Namen angeben.“ · 4676 „Bitte eine gültige E-Mail-Adresse angeben.“ · 13971 „Bitte Benutzername oder E-Mail-Adresse eingeben.“ | Du-Imperativ: „Gib deinen Namen an.“ |
| Schönfärben einer Sperre | 1 | 14631 „Prepped ist diesen Monat sehr beliebt – die KI macht kurz Pause.“ | „Die KI-Fragen für Prepped sind diesen Monat aufgebraucht. Ab dem 1. geht es weiter.“ |
| Limit in Systemsprache | Einzelfälle | Vorschlag a3a-011 „Das Limit von {n} KI-Fragen für heute ist erreicht.“ | Standard 9725: „Du hast heute schon alle KI-Fragen gestellt. Morgen geht es weiter.“ |
| „Einen Moment …“ als Ladetext | 11 | 3056, 3321, 5480, 5887 „Einen Moment …“ | Verb im Verlauf: „Wird gespeichert …“ |
| „Wirklich …?“ in Bestätigungen | 8 | 2155 „Wirklich ALLE deine Tutor-Chats löschen?“ · 5073 „Wirklich entfernen?“ · 864 „Wirklich zum Admin machen? Admins dürfen alles.“ | Titel = Folge mit Verb und Objekt (B1). |
| „OK“ als Knopf | 2 | 9331 „OK“ · 1168 „OK“; dazu 73 Stellen `window.confirm` mit System-„OK“ | Verb aus dem Titel; Zweitknopf „Abbrechen“ (B3). |
| „Ja, …“ als Knopf | 13 Texte, davon einige als echte Antwort korrekt | 3147 „Ja, erste Seite bauen“ · 5000 „Ja, verlassen“ · 5074 „Ja, entfernen“ | „Verlassen“, „Entfernen“. 8805 „Ja, mindestens 14“ ist Einwilligungskontext: REVIEW. |
| „Das hat nicht geklappt“ ohne Ausweg | Einzelfälle | 4351 (Titel) | Titel bleibt, darunter der nächste Schritt (k2). |
| Englische Browser-Validierung | Registrierformular | „Please fill out this field.“ | Eigene Feldfehler auf Deutsch (E4). |

## F. Versprechen (regeln.md F2 und Widersprüche)

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| „Daten bleiben in der EU / bei uns“ | 0 im Produkt; 3 Agent-Vorschläge (r1-087, r3-039, r8-064) | Vorschlag „Deine Daten bleiben bei uns“ für 6948 | Nie. „Kein Verkauf von Daten.“ bzw. „Server und Datenbank liegen in der EU. KI-Anfragen gehen ohne Namen an Anthropic (USA).“ |
| „Keine Werbung“ | 12 Texte mit „Werbung“, davon mehrere Rechtstext | 3432 „… Es gibt keine Werbung.“ · 6948 „Keine Werbung“ · 3502 „Keine Werbung in der App und keine Weitergabe …“ · 6513 „… und schicken keine Werbung.“ | Außerhalb Rechtstext streichen (6948 → „Kein Verkauf von Daten“, 6513 → nur Halbsatz weg). Rechtstexte REVIEW. |
| Übungen, Probetest als Gratis-Leistung | 6 Stellen (widersprueche.md 1) | 5209 „Prepped baut daraus Lernseite, Lernkarten und Übungen. Du hakst ab, bis du bereit bist.“ · 6722 „… die KI baut Lernseite, Lernkarten und Übungen …“ · 5201 | „mit Plus“ dazu oder streichen. 5209 → „. Prepped baut daraus eine Lernseite und Lernkarten. Dann hakst du ab, was du kannst.“ |
| „bereit“, „bis du bereit bist“, „Bereit?“ | 16 Texte | 5209, 5212 „… bis du bereit bist.“ · 7272 „Bereit?“ | Streichen oder „was du kannst“. |
| „was drankommt“ als Zusage | 18 Texte (teils sachlich in Checklisten-Kontext) | 6941 „Lernen mit dem Stoff, der wirklich drankommt.“ · 3864/3865 „Nie wieder „Was kommt dran?““ · 2862 „Alle sehen, was drankommt.“ | Kein Prüfungsversprechen: 6941 → „Lernen mit dem Stoff aus deinem Unterricht.“ Termin-Sätze mit „eingetragen“ formulieren. |
| Note ohne „ungefähr“ | Einzelfälle | 2885 „Der Probetest zeigt die Note.“ · 5310 „… Note sehen. Dann ruhig schlafen.“ | „eine ungefähre Note von 1 bis 5“ (5343). |
| Gefühlsversprechen | Einzelfälle | 5310 „Dann ruhig schlafen.“ · 6729 „… gehst entspannt in die Schularbeit.“ · 6840 „Kein Panik-Lernen um Mitternacht.“ · 3868 „Kopf wird frei.“ · 5254 „Kein Rätselraten mehr …“ | Streichen. |
| „Nie wieder …“ | 1 | 3864 „Nie wieder“ | Streichen; 3864/3865 → „Termine und Checklisten.“ |
| „Nur für dich“ | 5 | 4494 „Nur für dich“ · 4152, 4486 „Entwurf – nur du siehst das“ | „Nicht geteilt“ (P0). Hinweis auf Lehrkraft und Admin bleibt. |
| Falsche Zeitangaben | 5 | 10296 „In einer Minute zeigen wir dir, wo alles ist.“ (12 Schritte) · 6022 „Mit E-Mail, in einer Minute.“ | Nur gemessene Zeiten. 10296 → „Wir zeigen dir kurz, wo alles ist.“ |
| Schrittzahl, die nicht aufgeht | Vorschlag r1-061 | „In fünf Schritten …“ mit vier Schritten | Zahl streichen oder stimmen lassen. |
| „Kommt bald“, „Bald verfügbar“ ohne Datum | 5 | 6739 „Video kommt bald“ · 4722 „Die Pakete kommen bald.“ · 4848 „Duo und der Schularbeits-Pass kommen bald.“ | Weglassen, bis es ein Datum gibt. |
| „Preis folgt“, Umschalter ohne Jahrespreis | 6 | 5427, 5971, 6041 „Preis folgt“ · 5954–5956 „Abrechnung (Preise folgen) ‖ Monatlich ‖ Jährlich“ | Karte erst mit Preis und gebautem Produkt. Umschalter streichen (P0). |
| „für immer“ zu Gratis oder Preisen | 0 im Produkt (1 Admin-Text, sachlich); Vorschlag r7 „Für immer, ohne Abo.“ | – | Nie. „Ohne Abo.“ |
| Reichweite ohne Zahl | 0 im Produkt; Vorschlag r7-034 | „… von Schüler:innen in ganz Österreich genutzt“ | Nie, außer mit belegter Zahl. |
| „Uploads“ als Zähleinheit | 2 Plan-Texte (r6-Vorschlag), Upload(s) gesamt 17 | 2090 „Aus Upload ergänzen“ · 13203 „Zu viele Uploads auf einmal.“ | „3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“. |
| „Mit einem Klick kündigen“ | Vorschlag r7 | – | „Jederzeit kündbar, im Konto unter „Plan“.“ und nur, wenn Bezahlen an ist. |
| „mit Google“ ohne Schalter | Registrier-Texte | – | Nur anzeigen, wenn `google_login` an ist. |
| „natürliche Stimme“ | 1 | 10597 „Die Seite zum Anhören, mit natürlicher Stimme erklärt.“ | „Die Seite zum Anhören, von einer KI-Stimme gesprochen.“ |
| Hinweis, der ein Konto verrät | Vorschlag r2-007 | „Das Passwort stimmt nicht.“ | 5465 bleibt: „Benutzername/E-Mail oder Passwort stimmt nicht.“ |
| Vorgerechnete Kaufentscheidung, Nachhilfe-Vergleich, Streichpreis | Vorschläge a3b, r7 | „unter einem Fünftel einer Nachhilfestunde“ | Eine sachliche Zeile: „Ab der zweiten Schularbeit im Monat ist Plus günstiger.“ |

## G. Begriffe außerhalb des Glossars

Häufigkeiten und Begründungen stehen in `08-glossar.md`. Hier nur die häufigsten Verstöße.

| Wort/Muster | Häufigkeit heute | Beispiel-IDs mit Wortlaut | Ersatzregel |
|---|---|---|---|
| Account | 54 | 3053 „Schon einen Account?“ · 5464 „Dein Account ist gesperrt.“ · 3052 „Mit diesem Account annehmen?“ | Konto |
| Probetest | 96 | 2825 „Probetest“ · 2885 „Der Probetest zeigt die Note.“ · 5283 „Probetest: Kapitel 4“ | Thementest (pro Thema) oder Probeschularbeit |
| Probe-Schularbeit, Probe-SA, Probe-Matura, Prüfungsmodus | 21 / 1 / 19 / 16 | 7506, 7391, 7160, 7175 | Probeschularbeit, Probematura |
| Lernstapel öffentlich, Stapel | 18 / 14 | 5422 „3 Lernstapel pro Monat“ · 8740 „… schon {schon} von {max} Stapeln hochgeladen.“ | Öffentlich „3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“; App „Lernstapel“. |
| Mitgliedschaft, Paket, Grundpaket, Abo als Name | 9 / 9 / Abo 43 (meist Sachaussage) | 10295 „Mitgliedschaft, Einstellungen (hell/dunkel) und Hilfe“ · 4721 „Im Grundpaket · immer dabei“ · 4686 „Pakete“ | Plan |
| Sponsoring, „Firmen & Sponsoring“, Zusammenarbeit als Titel | 8 / 6 | 3480 „Sponsoring.“ · 4662 „Firmen & Sponsoring“ · 3475 „Zusammenarbeit & Sponsoring · Prepped“ | Kooperationen (Überschrift ohne Punkt), Kontaktthema „Kooperation“ |
| „Für Schulen und Träger“, Träger | 13 | 3525 „Für Schulen und Träger · Prepped“ · 3575 „Bildungsdirektion & Träger“ | Streichen (Endentscheidung 3.7). |
| Hauptschule (als Standard) | 6 | 4983 „Hauptschule“ · 4994 „Als Hauptschule“ · 14141 „Hauptschule geändert.“ | Standardschule, „Als Standard festlegen“ |
| Prep-Liste | 4 | 10150 „Deine Prep-Liste“ · 12171 „… einer Prep-Liste zum Abhaken.“ | Checkliste |
| Lehrer, Lehrer:in | 7 / 1 | 3337 „Fragen für den Lehrer“ · 13856 „… Liste für den Lehrer.“ · 5404 „Lehrer:in? Gib deinen Stoff einfach frei.“ | Lehrkraft; „Fragen an die Lehrkraft“ |
| jede:r, generisch „Schüler“ | 4 / 74 | 3939 „Gründen kann jede:r.“ · 4110 „… dann sieht jede:r den Countdown.“ | „alle“, „jedes Mitglied“; Schüler:innen |
| Login | 22 | 2810 „Ohne Login. Ohne E-Mail.“ | anmelden, Anmeldung, Konto |
| kostenlos, „Kostenlos starten“ | 57 | 2914, 3901, 5214 „Kostenlos starten“ | gratis, „Gratis starten“ |
| Gründer-Vorteil, Gründer-Plus | 18 Texte | 5415, 5947, 6016 „Gründer-Vorteil“ | Kein Etikett; nur der Startphase-Satz mit „{monate} Monate Plus geschenkt“. |
| Dranbleiben, Fehler-Training, Kurz-Revanche | 4 / 6 / 3 | 10277 „Dranbleiben“ · 7109 „Fehler-Training“ | Lernplan, Revanche |
| Lern-Cockpit, Dashboard | 1 / 0 | 5250 „Dein Lern-Cockpit“ | Heute |
| „Neue Funktion, noch nicht für alle“, „Du bist Tester“, Beta | 3 / 1 / 7 | 4071 „Neue Funktion, noch nicht für alle“ · 9904 „Du bist Tester: Du siehst neue Funktionen zuerst.“ · 10304 „Diese Funktionen sind ganz neu – probier sie aus:“ | Abzeichen „Neu“ oder nichts; Changelog im Rundgang streichen. |
| „abschreiben“ für Spracherkennung | 1 von 19 Treffern (10459, Einwilligungstext) | 10459 „… geht deine Aufnahme zum Abschreiben an ElevenLabs Inc. (USA)“ | „in Text umwandeln“; 10459 nur über REVIEW (S1). |
| „Erklär’s mir zurück“, „Erklär’s mir anders“ | 4 / 2 | 7040 „Erklär's mir zurück“ · 9160 „Erklär's mir anders“ | Selbst erklären, Anders erklären |
| „Folge uns“, „Folgen“ über Social-Links | 0 im Produkt; Vorschläge a3b, r2-099 | „Folge uns: Instagram · TikTok · LinkedIn“ | Nur Icons mit `aria-label` „Prepped auf Instagram“. |

## H. Floskeln, die heute fehlen und fehlen sollen

Diese Wörter kommen im Korpus 0-mal vor (r4 und Neuzählung). KI-generierte Texte bringen sie gern mit. Sie werden nie verwendet.

| Wort/Muster | Häufigkeit heute | Ersatzregel |
|---|---|---|
| Lernreise, nächstes Level, Potenzial (entfalten) | 0 | Konkret sagen, was passiert. |
| smart, clever, intelligent (als Produktlob), smarter Lernbegleiter | 0 | Streichen. |
| maßgeschneidert, individuell (als Etikett), personalisiert | 0 | Sagen, woran es sich anpasst („aus deinem Stoff“). |
| nahtlos, mühelos, im Handumdrehen, revolutionär | 0 | Streichen. |
| „Bereit, durchzustarten?“, „Hey!“, „Wow“ | 0 | Streichen. |
| „Nahtlos. Intelligent. Individuell.“ (Einwort-Dreiklang) | 0 | Normaler Satz. |
| Füllwörter als Verstärker: wirklich, einfach, endlich, sofort, genau, ganz | wirklich 40 · einfach 36 · sofort 53 · endlich 1 (r4 gesamt 464, viele sachlich) | Streichen, wo sie nur verstärken. Beispiele: 5363 „„Erklär's mir einfach“ funktioniert wirklich.“ · 3766 „wirklich lernen kannst“ · 3764 „Endlich lernbar.“ · 5404 „Gib deinen Stoff einfach frei.“ |
| „ehrlich“ als Selbstbeschreibung | 10 Texte (4 öffentlich als Etikett) | 6082/6083 „Kurz und ehrlich.“ · 3891 „Ehrlich gesagt“ · 6035 „Ehrlich und vollständig.“ · 6960 „Ehrlich bei den Kosten“: streichen bzw. 6960 → „Kosten“. |
| Rhetorische Frage als Überschrift | 33 (r4) | 5383 „Wer packt’s?“ · 6017 „Früh dabei?“ · 7272 „Bereit?“: Aussage. Echte Nutzerfragen als Titel bleiben (7193 „Was brauche ich für den Zweier?“, 3936). |
| Anglizismen ohne Not: Feature, Tool, Session, Cockpit, Upload, Account, Support, Bento | 261 (r4, alle Bereiche, meist Admin) | Deutsch, außer Alltagswort (App, Link, Chat, Code). |
