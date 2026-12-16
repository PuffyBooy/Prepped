# Agent 7 – Lernpsychologie & EdTech: Unterstützt Prepped wirksames Lernen?

Stand: 16.12.2026 · Grundlage: Code `/home/user/Prepped` (lib/, components/, app/, inhalte/), Rundgang `rundgang.md`, Screenshots `shots/app/`, früheres Audit vom 4.12.2026 (Lernwissenschaft damals 5,0/10).
Kennzeichnung: **[Beobachtung]** = im Code oder auf einem Screenshot gesehen, **[Annahme]** = abgeleitet, nicht geprüft, **[Empfehlung]** = mein Vorschlag.

> **Wichtige Einschränkung:** Die KI lief im Test als Mock (`rundgang.md` Abschnitt 0: Ausgaben wie „P37 Rechne 1 + 4“, „P109 Was ist 2+2?“; aus Bio-Heftfotos wurde „Lineare Funktionen“). **Wie gut die erzeugten Inhalte wirklich sind, habe ich nicht gesehen.** Alles, was ich über Inhaltsqualität, Quellenbindung und Aufgabentypen sage, kommt aus den Prompts und dem Code. Das sind Absichten, keine Ergebnisse. Ohne Evals (feste Testuploads, bewertet nach Rubrik) bleibt die zentrale Frage „Passt das Übungsmaterial zum Stoff?“ unbelegt.

---

## 0 Kurzurteil

**Note Lernwissenschaft: 5,5 / 10** (4.12.: 5,0). Seither gab es echte Fortschritte: ein Fehlerheft mit Wiederholung nach Leitner (1/3/7/14 Tage), „Erklär's mir zurück“ (Feynman-Methode), „Erst raten, dann aufdecken“ (Pretesting), Selbsteinschätzung vorher und nachher, ein Wochenziel statt der strengen Tagesserie und einen Lernplan, der sich anpasst. Rund um den Fehler ist die Lernschleife inzwischen besser als bei den meisten KI-Lernwerkzeugen, die ich kenne.

**Der größte Fehler liegt an der Stelle, mit der Prepped wirbt.** Für den **eigenen Stoff** gibt es **kein verteiltes Wiederholen**. Die KI-gebauten Lernkarten sind ein Karussell zum Umdrehen ohne „Gewusst / Nicht gewusst“, ohne Speicherung und ohne Fälligkeit (`components/bloecke/BloeckeAnzeige.tsx:286–340`). Die Dokumentation verspricht „Lernkarten mit Karteikasten (falsche Karten kommen öfter dran)“ (`docs/funktionen.md:59`). Einen solchen Karteikasten gibt es nur in einer Test-Datei (`tests/e2e/basis/inhalte/mathematik/integralrechnung/lernkarten/index.html`), im Vokabeltrainer und im Fehlerheft. Spaced Repetition gilt also nur für **Fehler und Vokabeln**. Was jemand beim ersten Mal richtig hatte, kommt nie wieder, und genau das vergisst man bis zur Schularbeit.

Kernschleife „eigener Stoff → aktives Abrufen → Feedback → Wiederholung bis zur Prüfung“:

| Glied | Stand | Urteil |
|---|---|---|
| Eigener Stoff → Inhalte | starke Prompts, Quellenbindung vorgeschrieben, aber Übungen entstehen aus der **KI-Zusammenfassung** statt aus dem Original; Schulstufe fehlt bei Schüler-Uploads | mittel |
| Aktives Abrufen | viele gute Formate (Lückentext, Rechnen mit Zufallszahlen, Fehlersuche, Erklären); Lernkarten fragen aber kein Abrufen ab | mittel–gut |
| Feedback | sofort, mit Erklärung, „Warum falsch?“ ohne Lösung, gestufte Tipps, Fehlerarten | gut |
| Wiederholung bis zur Prüfung | nur Fehler und Vokabeln; Intervalle ohne Bezug zum Prüfungstermin; Fehlerheft lässt sich umgehen; Lernplan = Lesestoff abhaken | **schwach** |
| Fortschritt | „Bereit“-Prozent belohnt Anschauen und den Bestwert, vergisst nichts | schwach (kann irreführen) |

---

## 1 Spaced Repetition: Gibt es einen echten Algorithmus?

### 1.1 Was es gibt [Beobachtung]

| Ort | Algorithmus | Speicher | Datei |
|---|---|---|---|
| Fehlerheft / Fehler-Training | Leitner, Stufen 0–4, Abstände **1, 3, 7, 14 Tage**; falsch → Stufe 0, morgen wieder; richtig auf Stufe 4 → „gelernt“ | Server (Postgres, RLS) | `lib/fehler-training.ts:25–43` |
| Vokabeltrainer (Sprachen) | Leitner, Fächer 1–5, **1, 2, 4, 9, 21 Tage**; „fast richtig“ bleibt im Fach | Server | `lib/sprachen.ts:243–257`, `lib/sprachen-speicher.ts:143` |
| Lernkarten-Block (KI-gebaut, alle Fächer) | **keiner**: Zurück/Weiter, Umdrehen; Messung nur „Runde geschafft“ | nichts | `components/bloecke/BloeckeAnzeige.tsx:286–340` |
| Lernkarten auf ausgelieferten Demo-Seiten (`inhalte/mathematik/*/lernkarten`) | „Gewusst/Nochmal“ nur in der laufenden Sitzung, ans Ende des Stapels schieben | nichts (kein `localStorage`; `grep` liefert 0 Treffer) | `inhalte/mathematik/ableitungsregeln/lernkarten/index.html` |
| Test-Datei Integralrechnung | 5-Fächer-Leitner mit Fälligkeit | nur `localStorage` | `tests/e2e/…/integralrechnung/lernkarten/index.html:85–150` |
| Lernplan zur Prüfung | kein Wiederholen: offene Bereiche gleichmäßig auf die Tage verteilt, letzter Tag „zum Wiederholen“ | `localStorage` | `lib/lernplan.ts:27–57` |
| „Bereit“-Wert / Wissenslandkarte | kein Vergessen eingerechnet | Server | `lib/wissenslandkarte.ts:47–58`, `lib/bereit-tests.ts` |

**Fazit [Beobachtung]:** Es gibt zwei echte, einfache Leitner-Systeme mit festen Intervallen. Ein lernendes Verfahren (SM-2, FSRS nach Ye et al. 2022, Half-Life Regression nach Settles & Meeder 2016) gibt es nicht. Für Schüler:innen ist das kein Problem, denn Leitner ist verständlich und gut belegt. Das Problem ist der **Geltungsbereich**: Der Algorithmus fasst nur Fehler und Vokabeln an.

### 1.2 Lernpsychologische Bewertung

1. **Nur Fehler wiederholen ist zu wenig.** Der Testing Effect zeigt sich besonders bei Inhalten, die beim ersten Abruf *gelangen*: Wiederholtes Abrufen sichert sie gegen das Vergessen (Roediger & Karpicke 2006; Karpicke & Roediger 2008, *Science*: Wer gelernte Items aus dem Abfragen herausnahm, behielt deutlich weniger). Prepped nimmt jede richtig beantwortete Aufgabe aus dem Kreislauf. Nach zehn Tagen ist dann genau dieser Teil weg, und das Fehlerheft weiß nichts davon.
2. **Die Intervalle kennen den Prüfungstermin nicht.** Cepeda et al. (2006, Meta-Analyse) und Cepeda et al. (2008, *Psychological Science*) zeigen: Der beste Abstand hängt davon ab, wie lange man behalten will. Für eine Schularbeit in 7 Tagen nützt ein 14-Tage-Intervall nichts, weil der Fehler erst nach der Schularbeit wiederkommt. Im Code fehlt diese Kopplung (`ABSTAENDE` fest, `lib/fehler-training.ts:26`) [Beobachtung].
3. **Schlupfloch im Fehlerheft [Beobachtung, `lib/uebungen.ts:356–360`].** Wer auf der Lernseite oder im Set direkt nach „Richtig: 13“ auf „Nochmal“ tippt und 13 eingibt, setzt den Eintrag auf `erledigt: true`. Das umgeht den Leitner-Weg, der „richtig heißt nicht gleich erledigt“ verspricht (`app/uebungen/aktionen.ts:290`). Eine Antwort Sekunden nach dem Anzeigen der Lösung ist Abschreiben aus dem Arbeitsgedächtnis, kein Abruf. Den gleichen Kritikpunkt hatte schon das Audit vom 4.12. („Fehlerheft hakt nach einem Treffer ab“). Er gilt für diesen Weg weiter.
4. **„Falsch → Stufe 0“ ist hart.** Für Schüler:innen mit Prüfungsangst klingt „Leider nicht – richtig ist … Zurück auf Stufe 0“ (`components/bloecke/texte.ts:133`) wie ein Rückschlag. Die Lernforschung verlangt nicht, auf null zurückzusetzen. Eine Stufe zurück reicht und ist motivierend besser (Annahme, aber Standard in neueren SRS-Ansätzen).

[Empfehlung, Kern dieses Berichts] Ein **„Stoff-Karteikasten“** für alle Abruf-Items des eigenen Stoffs, also Lernkarten, Quizfragen, Lücken und Rechnen, mit **prüfungsgebundenen Intervallen**:
- Jedes Item bekommt Stufe und Fälligkeit am Server (Tabelle wie `fehlerheft`, aber für alle Items, nicht nur Fehler).
- Das Intervall richtet sich nach dem Prüfungstermin: höchstens etwa ein Viertel bis ein Drittel der verbleibenden Tage (Faustregel nach Cepeda et al. 2008, „Lücke ≈ 10–30 % der Behaltensdauer“). Liegt die Prüfung 6 Tage entfernt, ergibt das z. B. 1 → 2 → 3 Tage. Ohne Prüfung bleibt es bei 1/3/7/14/30.
- Auf der Lernkarte zwei Knöpfe nach dem Umdrehen, **„Wusste ich“ / „Wusste ich nicht“**. Besser noch: vorher kurz die Antwort tippen lassen (Generation Effect; Slamecka & Graf 1978).
- „Richtig direkt nach dem Ansehen der Lösung“ zählt nicht als Abruf. Ein Eintrag wird erst `erledigt`, wenn die Antwort frühestens am nächsten Tag (oder nach ≥ 10 Minuten und anderer Aufgaben dazwischen) richtig kommt.

---

## 2 Aktives Abrufen und Aufgabentypen

### 2.1 Bausteine [Beobachtung, `lib/ki-bau.ts:491–509`]
Die Auswahl ist lernpsychologisch stark: quiz, richtigfalsch („typische Irrtümer“), lueckentext, zuordnen, reihenfolge, **rechnen mit Zufallszahlen** (unbegrenzt neue Varianten, und das Ergebnis rechnet der Code, nicht die KI, also stimmt es), **fehlersuche** („genau EIN typischer Fehler“), **erklaeren** mit Musterlösung, aufgaben mit **1–3 gestuften Tipps**, schreiben mit Kriterien, dazu Mathe-Bausteine (`rechenweg` mit „warum“ je Schritt und Zwischenergebnis zum Selbst-Probieren, `variante`, `waage`) und `vorhersage` (`lib/ki-bau.ts:516–532`).

Einordnung nach Dunlosky et al. (2013, *Psychological Science in the Public Interest*):
- **Practice Testing (hoher Nutzen):** viele Formate, Rechnen mit Zufallszahlen ist ideal. ✔
- **Distributed Practice (hoher Nutzen):** siehe Kapitel 1, nur bei Fehlern. ✘
- **Elaborative Interrogation / Self-Explanation (mittlerer Nutzen):** `erklaeren`, „warum“ im Rechenweg, Erklär's mir zurück, Mia-Rolle im Tutor (`lib/tutor.ts:150–156`). ✔
- **Interleaved Practice (mittlerer Nutzen):** Übungsseiten sind „nach Unterthemen gegliedert“ (`lib/ki-bau.ts:124`), also geblockt. Die Probeschularbeit mischt. Ein gemischtes Wiederholungsset quer über alle Prüfungsthemen fehlt als Standard. ◐
- **Zusammenfassen, Markieren, Wiederlesen (geringer Nutzen):** Die erste Seite nach dem Upload ist eine **Zusammenfassung**, der Lernplan verteilt **Lernseiten zum Lesen**, der Bereit-Wert gibt bis zu **20 von 100 Punkten fürs Anschauen**. Hier belohnt das Produkt die schwächste Strategie. ✘

### 2.2 Wiedergabe vs. Anwendung vs. Transfer
**[Beobachtung]** Kein Prompt fordert eine Verteilung nach Anforderungsbereichen (Reproduktion / Reorganisation-Transfer / Reflexion-Problemlösen, wie sie die österreichischen Bildungsstandards und die SRDP-Aufgabenkonzepte verwenden). Es heißt nur „von leicht nach schwer“ (`lib/ki-bau.ts:124`, `lib/probeschularbeit.ts:212`) und „Schwierigkeit: leicht / mittel / schwer (wie bei der Schularbeit) / gemischt“ (`lib/uebungen.ts:43`).
**[Annahme]** Ohne Vorgabe neigen Sprachmodelle zu Wiedergabefragen („Was ist k?“, wie auf `s1-21-lernseite-aus-heft.png`, dort allerdings Mock). „Schwer“ wird dann oft „mehr Rechenschritte“ statt „neuer Kontext“.
**[Empfehlung]** Ergänze im Übungs- und Probeschularbeits-Prompt:

> „Verteile die Aufgaben auf drei Anforderungsbereiche und kennzeichne jede Aufgabe im Feld ‚bereich‘: I Wiedergeben (etwa 30 %: Begriff, Regel, Formel nennen), II Anwenden (etwa 50 %: bekanntes Verfahren auf neue Zahlen oder Beispiele), III Übertragen/Begründen (etwa 20 %: unbekannter Kontext, Begründung, Fehler erklären, zwei Themen verbinden). Bereich III darf nicht nur ‚mehr rechnen‘ sein.“

Diese Kennzeichnung erlaubt später auch eine Auswertung nach Anforderungsbereich: „Wiedergabe sitzt, beim Übertragen verlierst du Punkte.“

### 2.3 Die Probeschularbeit misst das Falsche [Beobachtung]
`PROBE_ARTEN` (`lib/probeschularbeit.ts:47`) und der Prompt (`:211–213`) **verbieten den Baustein `aufgaben`** („KEINE aufgaben-, schreiben- oder lernkarten-Bausteine“) und erlauben **höchstens eine** offene Aufgabe `erklaeren`. Eine Mathematik-Schularbeit an AHS oder BHS besteht aber überwiegend aus **mehrschrittigen offenen Aufgaben mit Rechenweg**. Die Probeschularbeit wird also eine Multiple-Choice- und Lückentextprüfung mit einer Note (`s2-24-probeschularbeit-laeuft.png`: „Ankreuzen“). Auch bei der Probe-Matura fehlt `aufgaben` (`lib/probe-matura.ts:329`), obwohl Teil-2-Aufgaben offene Kontextaufgaben sind.
**Folge [Annahme]:** Die Note bildet Wiedererkennen ab, nicht Problemlösen, und überschätzt die Bereitschaft. Wiedererkennen ist leichter als freies Abrufen. Das ist ein Kernbefund der Gedächtnisforschung und deckt sich mit dem schwächeren Testing Effect bei Wiedererkennungsformaten (Rowland 2014, Meta-Analyse).
**[Empfehlung]** `aufgaben` in der Probeschularbeit zulassen, bei Mathematik mindestens 40 % der Punkte. Bewertet wird wie bei `erklaeren` von der KI nach Rubrik (Ansatz / Rechenweg / Ergebnis / Einheit), oder die Schüler:in schätzt sich anhand der Musterlösung selbst ein und rechnet danach eine neue Variante ohne Hilfe.

### 2.4 SRDP-Formate: ernst gemeint, aber nicht formatgetreu [Beobachtung, `lib/matura.ts:102–113`, `lib/ki-bau.ts:131–135`]
Positiv: Grundkompetenzen (AG/FA/AN/WS) werden genannt, Teil 1 und Teil 2 sind getrennt, „keine echten Matura-Aufgaben abschreiben“, Hinweis auf matura.gv.at.
Schwächen:
- „**2 aus 5**“ wird als `richtigfalsch` mit 5 Aussagen umgesetzt. Bei der echten Matura muss man genau zwei ankreuzen, und es gibt den Punkt nur, wenn beide richtig sind und nichts Falsches gewählt ist. Hier wird jede Aussage einzeln bewertet (`PUNKTE.richtigfalsch: 1` je Teil, `lib/probeschularbeit.ts:53`). Wer rät, sammelt Teilpunkte, die es bei der Matura nicht gibt.
- Der **Lückentext „2 Lücken × 3 Möglichkeiten“** wird zu zwei getrennten Quizfragen. Auch hier fehlt die Regel „nur beides richtig zählt“.
- Das Matura-Training im Übungsset braucht **keinen eigenen Stoff** („kein Stoff aus Prepped nötig“, `lib/uebungen.ts:198`). Das ist sinnvoll, steht aber neben dem USP und nicht darin.
**[Empfehlung]** Eigene Bausteine `mc_2aus5` und `lueckentext_srdp` mit Alles-oder-nichts-Wertung, und Probe-Matura-Ergebnisse je Grundkompetenz („AN 1.3: 0 von 2“).

---

## 3 Bindung an das hochgeladene Material (Halluzinationsschutz)

### 3.1 Was die Prompts gut machen [Beobachtung]
- **Seitenbau:** „Halte dich an das Material der Lehrkraft. Erfinde keine Fakten. Wenn Material fehlt, unleserlich ist oder du etwas ergänzt hast, schreib das in ‚hinweis‘“ (`lib/ki-bau.ts:584`).
- **Übungssets:** „Halte dich streng an das Lernmaterial. Erfinde keine Inhalte, die dort nicht vorkommen oder nicht direkt daraus folgen. … Prüfe jede Lösung … bevor du sie hinschreibst“ (`lib/uebungen.ts:116–117`).
- **Mitschrift als Hauptquelle:** Schreibweise, Rechenwege und Schwerpunkte haben Vorrang, mit Herkunftsangabe „(wie in der Mitschrift vom …)“, und „Ist die Handschrift … schlecht lesbar, rate nicht“ (`lib/ki-bau.ts:566`). Lernpsychologisch sehr gut: Die Bezeichnungen der eigenen Lehrkraft vermeiden Verwirrung (Kohärenz).
- **Tutor:** „Halte dich an das Lernmaterial“, ohne Material „sag dann dazu, dass es nicht aus dem Unterrichtsmaterial stammt“ (`lib/tutor.ts:143, 283`), „Wenn du dir … nicht sicher bist, sag das ehrlich“.
- **Erklär's mir zurück:** „Bewerte NUR gegen den Lernstoff … Was dort nicht vorkommt, ist keine Lücke“ (`lib/erklaer-zurueck.ts:121`). Das ist ein guter Schutz vor unfairer Bewertung.
- **Prompt-Injection-Schutz** über markierte Datenblöcke (`lib/ki-sicher.ts`).
- Der **Hinweis auf der Seite** „Von einer KI erstellt – kann Fehler enthalten. Vergleich die Seite mit deinen Unterlagen.“ (`s1-21-lernseite-aus-heft.png`) ist ehrlich.

### 3.2 Strukturelle Schwächen [Beobachtung + Annahme]
1. **Übungen entstehen aus der Zusammenfassung, nicht aus dem Original.** `setBauen`, `probeBauen` und Erklär's mir zurück lesen den Stoff über `themaMaterialLesen` = Text der **KI-gebauten Lernseiten** (`lib/tutor.ts:119–131`). Das hochgeladene Foto oder PDF geht nur in den Seitenbau. Fehler und Auslassungen der ersten KI-Stufe pflanzen sich also fort, und „Halte dich streng an das Lernmaterial“ bindet an eine **Zusammenfassung zweiter Hand**. Was die Zusammenfassung weggelassen hat, kann nie geübt werden.
2. **Abdeckung wird abgeschnitten, und zwar ungleich verteilt.** Übungssets und Probeschularbeit nehmen höchstens 60 000 Zeichen, Thema für Thema der Reihe nach, bis die Grenze erreicht ist (`lib/uebungen.ts:44, 214–218`; `lib/probeschularbeit.ts:47, 237–241`). Beim Fehler-Training ist es die Hälfte. Bei mehreren großen Themen bekommen die letzten wenig oder nichts. Auch `themaMaterialLesen` bricht nach `kontextZeichen` ab. Niemand prüft, **welche Teile des Materials** in Aufgaben vorkommen.
3. **Keine zweite Prüfung der Lösungen.** „Prüfe jede Lösung“ ist eine Bitte im Prompt. Es gibt keinen zweiten Durchgang (z. B. ein günstiges Modell löst jede Aufgabe unabhängig und vergleicht). Ausnahme ist `rechnen`/`variante`: Dort rechnet der Code. **Falsche Musterlösungen sind die schädlichste Fehlerart eines Lernsystems**, weil sie richtiges Wissen als „falsch“ ins Fehlerheft schreiben und über Leitner sogar einüben.
4. **Fehler im eigenen Material werden übernommen.** Die Mitschrift-Regel gibt dem Heft **Vorrang** (`lib/ki-bau.ts:566`). Kein Prompt sagt, was passiert, wenn im Heft etwas **fachlich falsch** steht, etwa ein Vorzeichenfehler oder eine falsch abgeschriebene Formel. Gerade bei Schüler-Mitschriften ist das häufig [Annahme]. Die Regel „Mitschrift hat Vorrang“ und „Erfinde keine Fakten“ zusammen führen dazu, dass der Fehler treu übernommen wird.
5. **Die Schulstufe fehlt bei Schüler-Uploads.** Bei `selbst bauen` wird `stufe: null` gespeichert (`app/hochladen/aktionen.ts:111`). Den Satz „Für die X. Klasse Gymnasium (AHS)“ (`lib/stoff-bau.ts:818`) bekommt nur der Admin-Upload. Der Seitenbau weiß sonst nur „ca. 10–19 Jahre“ (`lib/ki-bau.ts:576`). Damit lässt sich die Schwierigkeit kaum einstellen (Erklärtiefe, Fachsprache, Zahlenraum). Der Schalter `schulform`, der „Richte dich nach dem AHS-Lehrplan“ ergänzen würde (`lib/schulform.ts:110–111`), ist laut KONTEXT in Produktion **aus**.
6. **Der Prompt spricht die falsche Person an.** „hinweis (an die Lehrkraft, 1–3 Sätze)“ (`lib/ki-bau.ts:584`) wird auch bei Schüler-Uploads verwendet (`rundgang.md` Abschnitt 10.6). Unleserliches landet als 💬-Zeile in der Bau-Übersicht (`components/StoffBauKarten.tsx:51,151`). [Annahme, nicht gesehen] Auf der fertigen Lernseite steht der Hinweis nicht. Wer später lernt, weiß also nicht, dass Seite 3 unleserlich war.
7. **Lehrplanbezug fehlt außerhalb der Matura.** Nur der Matura-Prompt nennt „österreichischer Lehrplan, Grundkompetenzkatalog bzw. Europäischer Referenzrahmen“ (`lib/uebungen.ts:133`). Für Schularbeiten fehlen Kompetenzbereiche, Lehrplan-Themen und Handlungsdimensionen ganz. Weil Prepped vom eigenen Stoff ausgeht, ist das vertretbar. Bei dünnem Material (ein Heftfoto) wäre der Lehrplan aber die naheliegende Ergänzung, ausdrücklich als „ergänzt, nicht aus deinem Heft“ gekennzeichnet.

### 3.3 Unleserliche Fotos und Handschrift [Beobachtung]
- Bilder und PDFs gehen direkt an ein Vision-Modell. Es gibt keine eigene OCR. GoodNotes-Dateien: „darin ist nur Handschrift, die kann die KI so nicht lesen. Tipp: … als PDF exportieren“ (`lib/ki-bau.ts:720`).
- Die Vorprüfung lehnt Unschärfe ausdrücklich nicht ab (`rundgang.md` 8.1).
- Planung und Klär-Chat melden „was unleserlich ist“ (`lib/stoff-bau.ts:299, 304, 344`).
- **Lücke:** Es gibt **keinen Rückweg** in der Form „Foto von Seite 2 nochmal machen“. Der Bau läuft weiter und macht eine Seite aus dem lesbaren Rest. Im Test kam der Mock-Text „💬 Ein Foto war schief, aber lesbar.“ bei *jedem* Upload (`rundgang.md` 8.1), also war echtes Verhalten [n. z.].
**[Empfehlung]** Wenn die Planung „unleserlich“ meldet, den Bau anhalten und eine Karte zeigen: „Auf Foto 2 kann ich die Rechnung unten nicht lesen. **Neues Foto aufnehmen** · Ohne diesen Teil weiterbauen“. Wer das überspringt, bekommt den Hinweis dauerhaft oben auf der Lernseite: „⚠ Ein Teil deines Hefts (Foto 2, unten) war unleserlich und fehlt hier.“

### 3.4 Konkreter Ersatztext für den Seitenbau-Prompt (Schüler-Uploads)
Statt „Halte dich an das Material der Lehrkraft … schreib das in ‚hinweis‘ (an die Lehrkraft)“:

> „- Quelle ist das Material der Schülerin oder des Schülers (Heft, Mitschrift, Arbeitsblatt). Halte dich daran; erfinde keine Fakten.
> - Ergänzt du etwas, das nicht im Material steht (z. B. eine fehlende Definition), kennzeichne es auf der Seite mit einem kasten art ‚info‘, Titel ‚Ergänzt – nicht aus deinem Heft‘.
> - Steht im Material etwas, das fachlich falsch ist (Rechenfehler, falsche Formel, Verwechslung), übernimm es NICHT stillschweigend: schreib einen kasten art ‚achtung‘, Titel ‚Im Heft steht … – richtig ist …‘, mit einem Satz Begründung. Im Zweifel: ‚Bitte mit der Lehrkraft klären‘.
> - ‚hinweis‘ richtet sich an die Person selbst (‚du‘): was unleserlich war (Datei, Stelle), was du weggelassen und was du ergänzt hast.“

Und für Übungssets: dem Prompt neben der Lernseite **den Originaltext bzw. Auszug des Uploads** (`material.auszug`/`material.text`) mitgeben und als Regel ergänzen: „Decke jeden Abschnitt des Materials mit mindestens einer Aufgabe ab; liste in ‚abdeckung‘ die Abschnitte und die Nummern der Aufgaben dazu.“ So wird Abdeckung prüfbar.

---

## 4 Feedback und Umgang mit falschen Antworten

### 4.1 Was gut ist [Beobachtung]
- **Sofortiges, inhaltliches Feedback** mit Erklärung (`quiz.erklaerung`, `richtigfalsch.erklaerung`, `fehlersuche.erklaerung`). Feedback mit Erklärung wirkt stärker als bloßes richtig/falsch (Butler, Karpicke & Roediger 2007; Hattie & Timperley 2007).
- **„Warum falsch?“** gibt einen Denkanstoß **ohne die Lösung** (`app/uebungen/warum-falsch.ts:25–30`), und der Code streicht die Lösung, falls die KI sie doch hinschreibt (`:33–38`).
- **Gestufte Tipps**, und richtig mit ≥ 2 Tipps kommt trotzdem ins Fehlerheft (`lib/uebungen.ts:354–355`). Das ist eine gute Umsetzung von Desirable Difficulties (Bjork 1994): Erfolg mit Hilfe zählt nicht als Können.
- **Fehlerarten** („Rechenfehler … Rechne mit einer Probe nach“, `s6-12-fehlerheft-nach-woche.png`) machen aus einzelnen Fehlern ein Muster. Das stärkt die Metakognition.
- **Kurz-Revanche** auf Heute (`s6-11-heute-nach-woche.png`): ein fälliger Fehler mit neuen Zahlen, „dauert etwa eine Minute“. Niedrige Einstiegshürde, gute Rückkehr-Mechanik.
- **„Schritt für Schritt lösen“, „Meine Rechnung prüfen“ (Foto)** direkt am Fehler (`s6-09-uebungsset-beantwortet.png`).
- **Tutor-Regel:** Lösung erst nach eigenem Versuch (`lib/tutor.ts:144`), bei „Erklär mir den Fehler“ zuerst den Denkfehler benennen (`:148`).

### 4.2 Was fehlt oder schadet
1. **Die Lösung kommt sofort, ohne zweiten Versuch.** Bei `rechnen` steht nach einem Fehler sofort „Richtig: 13“ (`s6-09-uebungsset-beantwortet.png`), erst danach „Warum falsch?“. Damit ist der Denkanstoß wertlos, denn die Lösung steht schon da. Für Lernen aus Fehlern ist die bessere Reihenfolge: Fehler markieren → Hinweis → zweiter Versuch → erst dann die Lösung (Metcalfe 2017, *Annual Review of Psychology*, „Learning from errors“; Kapur 2008, *Productive Failure*).
   **[Empfehlung]** Ersatztext nach dem ersten Fehler: *„Noch nicht. Schau dir den zweiten Schritt nochmal an – magst du es nochmal probieren?“* mit den Knöpfen **„Nochmal probieren“** · **„Tipp“** · **„Lösung zeigen“**. Die Lösung kommt erst nach dem zweiten Fehler oder auf Wunsch.
2. **Ein Fehler mit hoher Sicherheit wird nicht genutzt.** Gerade Fehler, bei denen man sich sicher war, werden nach Korrektur besonders gut behalten (Hyperkorrektur-Effekt; Butterfield & Metcalfe 2001). Die Selbsteinschätzung 😬/🙂/😎 gibt es nur für das ganze Set und nur im Browser (`lib/schalter.ts:413–416`).
   **[Empfehlung]** Optional pro Aufgabe „Sicher? ja/nein“. Sichere Fehler kommen im Fehlerheft nach oben, mit dem Text „Da warst du dir sicher – genau solche Fehler lohnen sich am meisten.“
3. **Die Fehlersuche gibt es nur als fertigen Baustein.** Die eigene falsche Rechnung wird nicht als Fehlersuche zurückgegeben („Hier ist dein Weg. Welcher Schritt ist falsch?“). Das wäre der stärkste Weg zur Selbstkorrektur.

---

## 5 Fortschrittsanzeigen: Bereit-Ring, Wissenslandkarte, Prozent

### 5.1 Wie „Bereit“ rechnet [Beobachtung, `lib/wissenslandkarte.ts:12–23, 47–58`, `lib/bereit-tests.ts:8–19`]
Stand = Anschauen (bis 20) + Üben (beste Quote × 55 bzw. Fehlerheft 10–35) + Erklären (× 0,35, bis 35) − offene Fehler (bis 15). „Sitzt“ ab 70. Bereitschaft für eine Prüfung = Mittelwert der Themen.

### 5.2 Probleme
1. **Anschauen bringt bis zu 20 %.** Lesen erzeugt flüssiges Gefühl ohne Wissen. Diese Illusion of Competence ist gut belegt (Koriat & Bjork 2005; Karpicke, Butler & Roediger 2009: Studierende halten Wiederlesen für wirksamer als Abfragen). Der Wert verstärkt diese Illusion, statt sie zu korrigieren. Auf `s6-11-heute-nach-woche-full.png` zeigt „1. Schularbeit · 20 %“ einen Wert, der [Annahme] großteils aus Seitenaufrufen kommt.
2. **Es zählt die *beste* Quote, nicht die letzte.** Wer vor drei Wochen einmal 90 % hatte, bleibt „bereit“. **Das Vergessen fehlt im Modell.** Für eine Prüfungsanzeige ist das der Kardinalfehler: Das Prozent sollte bis zum Prüfungstag *sinken*, wenn nicht wiederholt wird. Erst dann ist es ein Grund zum Wiederholen.
3. **Gezählt wird ab 5 Antworten**, die beim ersten Versuch richtig waren (`MIN_ANTWORTEN`). Das ist statistisch dünn, und es gibt keine Unsicherheitsangabe.
4. **Die Zahl wirkt genauer, als sie ist.** „20 %“ erzeugt bei ängstlichen Schüler:innen Druck („nur 20 %!“) und bei Übermütigen falsche Sicherheit.

**[Empfehlung]**
- Anschauen zählt **0** zur Bereitschaft. Es darf als eigener Punkt „gelesen ✓“ sichtbar bleiben, aber nicht im Prozent.
- Stand = **Abrufleistung der letzten 14 Tage, gewichtet nach Alter** (z. B. Halbwertszeit 7 Tage) plus fällige, noch nicht wiederholte Items als Abzug.
- Statt „20 %“ **Wörter mit Begründung**: „**Noch wackelig** – 2 von 5 Themen hast du schon abgefragt, 3 nur gelesen. Als Nächstes: 10 Fragen zu Quadratische Funktionen.“ Stufen: *Noch nicht geübt · Wackelig · Fast sicher · Sicher*. Die Zahl nur im ⓘ.
- Der Text auf der Prüfungsseite „Noch 3 Punkte, dann bist du prepped“ (`rundgang.md` Szenario 2, Schritt 15) verspricht Bereitschaft durchs Abhaken von Lesestoff. Ersatz: *„3 Themen offen. Prepped bist du, wenn du jedes Thema einmal ohne Hilfe abgefragt hast – nicht nur gelesen.“*

### 5.3 Wissenslandkarte
Die Idee ist gut: Voraussetzungen als Netz, „Als Nächstes“ zeigt das nächste Thema mit erfüllten Voraussetzungen (Wissensstruktur und Vorwissen, Ausubel). Aber die Voraussetzungen setzen Admin und Lehrkräfte (`lib/schalter.ts:298–301`). **Für selbst gebauten Stoff gibt es also keine Kanten** („noch ohne Voraussetzungen“, `s5-01-wissenslandkarte.png`). Für den USP-Nutzer ist die Karte eine Liste. → HIDE für Selbstlernende ohne Kanten, oder die KI schlägt die Kanten beim Bau vor.

---

## 6 Lernorganisation: Lernplan, Probeschularbeit, Probe-Matura

### 6.1 Lernplan [Beobachtung, `lib/lernplan.ts`]
- Ein Punkt je **Bereich** (Lernseite), offen gleichmäßig auf die Tage verteilt, letzter Tag „zum Wiederholen“, abgehakt **nur im Browser** („Abhaken wird nur auf diesem Gerät gespeichert.“, `rundgang.md` S2/15).
- Der Plan passt sich an, wenn Tage ausgelassen werden (`plan_anpassen`, freundlicher Text „Kein Stress, ich hab's auf Mi und Do verteilt“). Das ist gut für Selbstwirksamkeit und gegen das „Jetzt ist eh alles verloren“.
- **Lernpsychologisch ist das ein Lese-Plan.** Jedes Thema kommt **einmal** dran (Massed Practice je Thema), das Wiederholen wird auf den letzten Tag gestaut. Das ist das Gegenteil von Spacing (Cepeda et al. 2006) und von Interleaving (Rohrer & Taylor 2007; Kornell & Bjork 2008).
- Es gibt drei Planer nebeneinander: Checkliste/Lernplan der Prüfung (`lib/lernplan.ts`), „Lernplan rückwärts“ in Dranbleiben (`lib/dranbleiben.ts`) und den Zeit-Plan „Wie viel Zeit hast du heute?“ (`lib/zeit-plan.ts`). Für 14-Jährige ist unklar, welcher gilt.

**[Empfehlung] Ein Plan, neu gebaut nach Retrieval-Logik:**
Tag 1 bis n−2: Jedes Thema einmal **neu** (lesen → sofort 5 Abruffragen), dazu täglich **fällige Wiederholungen** aller schon begonnenen Themen, gemischt. Tag n−1: **Probeschularbeit** gemischt. Prüfungstag: 10 Min Kurz-Abfrage der schwächsten Items, kein neuer Stoff.
Beispieltext in der Karte: *„Heute (25 Min): 1 neues Thema – Mitose lesen + 5 Fragen · 12 fällige Karten aus Zelle und Fotosynthese · 1 Fehler-Revanche.“*
Der Zeit-Plan (`lib/zeit-plan.ts`) hat schon fast diese Form („Lesen, Üben und Wiederholen wechseln sich ab“) → MERGE: Der Prüfungs-Lernplan liefert die Bausteine, der Zeit-Plan ist die Tagesansicht.

### 6.2 Probeschularbeit
Gut: Die Uhr startet erst bei „Los“, die Punkte vergibt der Server nach festen Regeln, Fehler wandern ins Fehlerheft, offene Antworten werden nach Rubrik (Inhalt / Vollständigkeit / Fachsprache) bewertet und mit „verbessert“ zurückgegeben (`lib/probeschularbeit.ts:327–335`), und der Vergleich zur letzten Probe zeigt Fortschritt in Punkten. Die Simulation unter Prüfungsbedingungen ist gut belegt, sowohl für das Lernen (Testing Effect) als auch zur Gewöhnung an die Prüfungssituation.
Probleme: die Format-Schieflage (2.3); die **Note** aus KI-generierten, ungeprüften Aufgaben (auch Kritikpunkt am 4.12.); und bei einem KI-Ausfall „offene Antworten zählen diesmal mit 0 Punkten“ (`:388`). Das senkt die Note für etwas, das die Schüler:in nicht verschuldet hat.
**[Empfehlung]** Note als *Schätzung* kennzeichnen: „**ungefähr Note 3** (Schätzung – die Aufgaben hat eine KI gebaut)“. Bei einem KI-Ausfall offene Aufgaben aus der Wertung nehmen und neu hochrechnen. Zusätzlich ein „Übungsmodus ohne Uhr“ für Schüler:innen mit Prüfungsangst.

### 6.3 Probe-Matura
Ehrgeizig und gut kommuniziert („Neue Aufgaben, keine Kopien echter Matura-Aufgaben – die findest du auf matura.gv.at“, `s5-04-probe-matura.png`), mit Pause und Zwischenspeicher. Die Format-Treue ist wie in 2.4 eingeschränkt, `aufgaben` fehlt. **Lernpsychologisch ist der beste Hebel bei der Matura das Arbeiten mit echten Altaufgaben**, weil dort Format und Schwierigkeit validiert sind. Die Vorlage `matura_original` (`lib/ki-bau.ts:136–140`) kann das, aber nur im Admin-Bau. → MOVE: für Schüler:innen „Offizielle Matura von matura.gv.at üben“ als Hauptweg, KI-Probe als Ergänzung.

---

## 7 Motivation, Gamification, Prüfungsangst, Selbstwirksamkeit

### 7.1 Gamification-Inventar [Beobachtung]
| Element | Ort | Urteil |
|---|---|---|
| Wochenziel 3–5 Lerntage mit Ausweichtag, „Die Woche zählt, nicht jeder Tag.“ | Heute | **sinnvoll**: Autonomie, kein Totalverlust bei einem verpassten Tag |
| Tagesziel-Ring + **Serie** (mit Joker) | Heute → Üben „Tagesziel 0 % · Serie 0 Tage“ | **gleichzeitig** mit dem Wochenziel sichtbar (`s6-11-heute-nach-woche-full.png`): widersprüchliche Botschaft |
| Fokus-Sitzung 25-Min-Timer, „In Folge 0“, „Neu sicher –“ | Übungsset rechts (`s6-09-uebungsset-beantwortet.png`) | „In Folge“ ist ein Mini-Streak für Richtig-Serien und bestraft Fehler sichtbar; der Timer erzeugt Zeitdruck beim Üben |
| Challenges mit Rangliste („Bestes Ergebnis zählt, Versuche zählen hoch“, keine Preise) | Gruppen | ambivalent: sozialer Vergleich motiviert Starke und entmutigt Schwache; erlaubt, die Probe bis zum Bestwert zu wiederholen (Auswendiglernen der Items) |
| Kurz-Revanche | Heute | gut als Einstieg; der Name „Revanche“ deutet Fehler als Niederlage, ist für Teens aber eher spielerisch, okay |
| „Vorher schätzen, nachher staunen“ | Übungsset | **sehr gut** (Kalibrierung, Metakognition) |
| Countdown „3 Tage“ in Neon | Heute | sinnvoller Termin-Anker; ohne konkreten Plan („Noch keine Themen ausgewählt“) erzeugt er aber nur Druck |

Lernpsychologisch: Belohnungen, die an **bloße Aktivität** gebunden sind (Minuten, Aufgabenanzahl), können die intrinsische Motivation untergraben und verlagern den Fokus von Können zu Menge (Deci, Koestner & Ryan 1999, Meta-Analyse). Das Tagesziel zählt jede gemeldete Aufgabe, **auch leere und falsche Antworten** (`app/uebungen/aktionen.ts:256`: `aufgaben: g.data.length` ohne Prüfung von `deine`). Das war schon am 4.12. bemängelt und ist weiter offen [Beobachtung]. Wer auf „Auswerten“ tippt, ohne etwas einzugeben, erfüllt das Tagesziel.

**[Empfehlung]** **REMOVE Tagesziel/Serie** (Schalter `tagesziel` aus) zugunsten des Wochenziels, und Lerntage nur aus *beantworteten* Aufgaben zählen (`deine` nicht leer). „In Folge“ in der Fokus-Sitzung durch **„Heute neu gesichert: 3“** ersetzen (Lernfortschritt statt Fehlerfreiheit). Challenges: Rangliste standardmäßig als **Gruppenziel** („Zusammen 80 % – geschafft!“), die Einzelrangliste nur auf Wunsch.

### 7.2 Ton bei Fehlern und Prüfungsangst
- Die Texte sind überwiegend freundlich: „Noch nicht ganz – schau dir den Rechenweg an oder probier es nochmal.“, „Kommt ins Fehlerheft – du übst es später nochmal.“ (`components/bloecke/texte.ts:129, 189`), der Tutor ist „freundlich und ermutigend“, beim Fehler-Training heißt es „ohne Vorwurf“ (`lib/uebungen.ts:154`).
- Kritisch: „Leider nicht … Zurück auf Stufe 0“, Noten nach jeder Probe, Uhr im Übungsset, rote Markierung plus „0 von 1 richtig“. Prüfungsangst hängt negativ mit Leistung zusammen (Hembree 1988, Meta-Analyse). Häufiges Abfragen *ohne* Benotung senkt die Angst eher, als dass es sie erhöht (Agarwal et al. 2014, *Journal of Applied Research in Memory and Cognition*: Mehrheit der Schüler:innen berichtete weniger Prüfungsangst durch Retrieval Practice). Prepped sollte also **viel abfragen und wenig benoten**.
- **Selbstwirksamkeit** (Bandura 1977) entsteht vor allem aus eigenen Erfolgserlebnissen (Mastery Experiences). Gute Ansätze sind „Du warst unsicher und hast 7 von 8“ und „Kein Stress, ich hab's verteilt“. Es fehlt eine Rückmeldung über **Veränderung über Zeit** („Vor einer Woche 3 Fehler bei Vorzeichen, heute keiner“).
  **[Empfehlung]** Wochenrückblick-Karte auf Heute: *„Diese Woche: 14 Fehler gelernt, die vorher dreimal danebengingen. Am meisten verbessert: Vorzeichen.“*

Ersatztexte:
| Jetzt | Vorschlag |
|---|---|
| „Leider nicht – richtig ist 13. Zurück auf Stufe 0.“ | „Noch nicht – richtig ist 13. Kommt morgen nochmal, dann sitzt es.“ |
| „0 von 1 richtig“ (rot) | „1 Aufgabe zum Wiederholen gemerkt.“ |
| „Note 4“ nach Probeschularbeit | „Ungefähr Note 4 (Schätzung). Die meisten Punkte verloren bei: Steigung ablesen. → 5 Min. gezielt üben“ |
| Fokus „In Folge 0“ | „Heute gesichert: 0 · Fehler gemerkt: 1“ |

---

## 8 Kognitive Belastung

- **Die Startseite „Heute“ ist überladen** [Beobachtung `s6-11-heute-nach-woche-full.png`]: Begrüßung mit Aufgabe, Countdown, Kurz-Revanche, Zeitwahl, Plan mit 4 Schritten, Bereit-Karte, Wochenziel, Tutor mit 5 Chips, Als Nächstes, Weiterlernen, Üben (6 Einträge inkl. Tagesziel), „Neu bei Prepped“ (4 Neuigkeiten). Das sind **mindestens 12 Handlungsangebote**, und 5 davon wollen „jetzt üben“ (Die offene üben / Kurz-Revanche / Plan „Los“ / Fehlerheft / Neues Übungsset). Nach Sweller (1988, Cognitive Load Theory) ist das extrinsische Last vor dem Lernen: Die Entscheidung „womit anfangen“ kostet Arbeitsgedächtnis und Willenskraft.
  **[Empfehlung] Layout „Heute“ in drei Zonen:** (1) **Ein** großer Knopf „Jetzt lernen · 25 Min“ mit dem Plan als Liste (Revanche und fällige Wiederholungen sind Schritte darin, keine eigenen Karten); (2) Prüfungs-Countdown mit Bereitschaft in Worten; (3) alles andere eingeklappt unter „Mehr“. „Neu bei Prepped“ → MOVE ins Glocken-Menü.
- **Lernseiten:** Text, Merke-Kasten, Lernkarten, Kurz-Check und Übungen auf einer Seite (`s1-21-lernseite-aus-heft.png`) sind gut gemischt. Lesen und sofort abfragen, das stützt Lernen. Für Anfänger:innen sind die `rechenweg`-Beispiele mit „warum“ richtig (Worked-Example-Effekt; Sweller & Cooper 1985). Für Fortgeschrittene sollten sie **ausgeblendet werden** (Expertise-Reversal; Kalyuga et al. 2003). Die Bausteine kennen kein Ausblenden (Faded Examples; Renkl & Atkinson 2003). **[Empfehlung]** `rechenweg` mit `ausblenden: true`: In jedem weiteren Beispiel fehlt ein Schritt mehr, den die Schüler:in selbst eingibt (das Feld `ergebnis` gibt es schon).
- **Zu viele Übungswege:** Übungsset, Lernseiten-Übungen, Probetest-Seite, Probeschularbeit, Probe-Matura, Matura-Training, Fehler-Training, Ähnliche Aufgaben, Gezielt üben, Probe-Schularbeit aus Fehlern, Kurz-Revanche, Tutor „Übungsfragen“, Tutor „Mündlich prüfen“, Erklär's mir, Erklär's mir zurück. Das sind **15 Wege zum Abrufen**. Lernpsychologisch sind sie fast gleichwertig, für die Orientierung schaden sie. Siehe Reduktionsliste.

---

## 9 Was sich seit dem 4.12. verbessert oder verschlechtert hat

| Thema | 4.12. | Heute | Richtung |
|---|---|---|---|
| Fehlerheft | hakt nach einem Treffer ab | Leitner 1/3/7/14 im Training; im Set-Weg bleibt das Schlupfloch (1.2 Punkt 3) | ↑ teilweise |
| Tagesziel zählt leere Antworten | ja | weiter ja (`app/uebungen/aktionen.ts:256`) | → |
| Noten aus ungeprüften KI-Sets | ja | weiter ja; die Probeschularbeit hat Hinweis „kann Fehler enthalten“ | → |
| Streak-Druck | Tagesserie | Wochenziel dazu, Tagesserie aber weiter sichtbar | ↑ / ↔ |
| Elaboration | Tutor | Erklär's mir zurück, Mia-Rolle, Vorhersage-Baustein | ↑ |
| Metakognition | – | Selbsteinschätzung vorher/nachher, Fehlerarten | ↑ |
| Spaced Repetition für eigenen Stoff | fehlte | fehlt weiter | → (Kernlücke) |
| Funktionsfülle / Last | hoch | höher (mehr Karten auf Heute, mehr Übungswege) | ↓ |

---

## 10 Reduktion

| Element | Entscheidung | Begründung |
|---|---|---|
| Fehlerheft + Leitner-Training | **KEEP** | stärkster Lernmechanismus im Produkt |
| Rechnen mit Zufallszahlen, Variante, Fehlersuche | **KEEP** | unbegrenzte Abrufgelegenheiten mit korrekter Lösung |
| „Warum falsch?“, gestufte Tipps, „mit Hilfe = nochmal“ | **KEEP** | gute Fehlerdidaktik |
| Erklär's mir zurück | **KEEP** | Elaboration und Self-Explanation |
| Vorher schätzen / nachher | **KEEP**, Ergebnis serverseitig speichern | Kalibrierung über Zeit sichtbar machen |
| Wochenziel | **KEEP** | ohne Tagesdruck |
| Lernkarten-Block | **IMPROVE** | Bewertung + Leitner + prüfungsgebundene Intervalle |
| Bereit-Wert | **IMPROVE** | ohne Anschauen, mit Vergessen, in Worten statt Prozent |
| Lernplan zur Prüfung | **IMPROVE + MERGE** mit Zeit-Plan und Dranbleiben-Lernplan | Retrieval-Plan statt Lese-Plan, ein einziger Plan |
| Probeschularbeit | **IMPROVE** | offene Aufgaben zulassen, Note als Schätzung |
| SRDP-Formate | **IMPROVE** | 2 aus 5 und Lückentext mit Alles-oder-nichts-Wertung |
| Tagesziel-Ring + Serie | **REMOVE** (bzw. Schalter aus) | widerspricht dem Wochenziel, zählt Leere |
| Fokus-Sitzung „In Folge“ | **REMOVE**, Timer optional | Fehler werden sichtbar bestraft |
| Kurz-Revanche, „Die offene üben“, Plan-Schritt „1 Frage“ | **MERGE** zu einem Einstieg „Jetzt lernen“ | dreimal dasselbe Angebot auf einer Seite |
| Ähnliche Aufgaben / Gezielt üben / Probe-Schularbeit aus Fehlern | **MERGE** zu „Aus meinen Fehlern üben“ mit Auswahl Umfang | drei Knöpfe für dieselbe Idee (`s6-12-fehlerheft-nach-woche.png`) |
| Wissenslandkarte für Selbstlernende ohne Kanten | **HIDE** | zeigt nur eine Liste |
| „Neu bei Prepped“ auf Heute | **MOVE** in die Glocke | extrinsische Last |
| Offizielle Matura-Aufgaben üben (heute nur Admin) | **MOVE** zu Schüler:innen | validierte Items schlagen KI-Items |
| Stoff-Karteikasten über alle Items | **ADD** | Kernschleife |
| Zweiter Prüflauf für KI-Lösungen | **ADD** | falsche Musterlösungen verhindern |
| Fehler-im-Heft-Kasten, Anforderungsbereiche | **ADD** (Prompt) | Qualität und Transfer |

---

## 11 Verbesserungstabelle

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| LERN-01 | Lernkarten-Block (KI-Seiten) | Kein Abrufen mit Bewertung, kein Leitner, nichts gespeichert; Doku verspricht Karteikasten | `components/bloecke/BloeckeAnzeige.tsx:286–340`; `docs/funktionen.md:59` | Eigener Stoff wird nie verteilt wiederholt; Versprechen nicht erfüllt | „Wusste ich / nicht“ nach dem Umdrehen, optional Antwort tippen; Stand am Server; Fälligkeit | Kern-USP „bis zur Prüfung“ wird erst damit echt; Rückkehrgrund | M | **P0** | BloeckeAnzeige.tsx, neue Tabelle `karten_stand`, lib/fehler-training.ts als Vorlage |
| LERN-02 | Spaced Repetition (alle Items) | Nur Fehler und Vokabeln werden wiederholt; richtig Gelöstes nie | `lib/fehler-training.ts:25–43`; `lib/sprachen.ts:245` | Vergessen vor der Prüfung bei „gekonntem“ Stoff | Stoff-Karteikasten über Quiz/Lücke/Rechnen/Karten; tägliche „fällig“-Menge in den Plan | höchster Lerneffekt-Hebel, Retention-Treiber | L | **P0** | lib/uebungen.ts (ergebnisseSpeichern), lib/zeit-plan.ts, lib/dranbleiben-heute.ts |
| LERN-03 | Intervalle | Fest 1/3/7/14 bzw. bis 21 Tage, ohne Bezug zum Prüfungsdatum | `lib/fehler-training.ts:26`; `lib/sprachen.ts:245` | Wiederholung fällt hinter die Schularbeit | Intervall ≤ ⅓ der Tage bis zur nächsten Prüfung im Fach; letzte Wiederholung 1–2 Tage vorher erzwingen | „Prepped bringt mich zur Prüfung“ wird messbar | S | P1 | lib/fehler-training.ts, lib/sprachen.ts |
| LERN-04 | Fehlerheft-Schlupfloch | Richtig direkt nach Lösungsanzeige setzt `erledigt` | `lib/uebungen.ts:356–360` | Leitner wird umgangen, falsches Gefühl von „gelernt“ | Im Set/auf der Seite nur Stufe +1, nie erledigt; `erledigt` nur über das Training | Glaubwürdigkeit des Fehlerhefts | S | P1 | lib/uebungen.ts |
| LERN-05 | Bereit-Wert / Wissenslandkarte | Anschauen = bis 20 %, Bestwert statt aktueller Leistung, kein Vergessen | `lib/wissenslandkarte.ts:47–58`; `lib/bereit-tests.ts:8–19`; `s6-11-heute-nach-woche-full.png` | Falsche Sicherheit oder falsche Angst; belohnt Wiederlesen | Nur Abruf zählt, zeitgewichtet; Stufen in Worten + nächster Schritt | Vertrauen; klarer Grund zum Zurückkommen | M | P1 | lib/wissenslandkarte.ts, lib/bereit-tests.ts, app/(Heute) Karte |
| LERN-06 | Übungssets/Probeschularbeit: Quelle | Stoff = KI-Zusammenfassung, nicht Original; 60k-Zeichen-Grenze themenweise | `lib/tutor.ts:119–131`; `lib/uebungen.ts:44, 214–218`; `lib/probeschularbeit.ts:237–241` | Fehler pflanzen sich fort; späte Themen fehlen | Original-Auszug mitgeben; Platz gleichmäßig je Thema; `abdeckung`-Feld im JSON | Inhalt passt wirklich „zu deinem Stoff“ | M | P1 | lib/uebungen.ts, lib/probeschularbeit.ts, lib/tutor.ts |
| LERN-07 | Lösungsprüfung | Keine unabhängige Kontrolle der KI-Lösungen | `lib/uebungen.ts:117` (nur Prompt) | Falsches wird als richtig eingeübt, Richtiges als Fehler gespeichert | Zweiter Lauf (Haiku): jede geschlossene Aufgabe lösen, Abweichung → Aufgabe verwerfen oder markieren | vermeidet den teuersten Vertrauensbruch | M | P1 | lib/uebungen.ts, lib/probeschularbeit.ts, lib/ki-bau.ts |
| LERN-08 | Seitenbau-Prompt | Fehler im Heft werden treu übernommen; Ergänzungen nicht gekennzeichnet; „hinweis an die Lehrkraft“ | `lib/ki-bau.ts:566, 584` | Schüler:in lernt eigene Fehler „bestätigt“ | Ersatzregeln aus 3.4 (Achtung-Kasten „Im Heft steht … richtig ist …“, Info-Kasten „Ergänzt“) | Mehrwert gegenüber bloßem Abtippen; Sicherheit | S | P1 | lib/ki-bau.ts |
| LERN-09 | Schüler-Upload | Schulstufe fehlt (`stufe: null`), Schulform-Schalter aus | `app/hochladen/aktionen.ts:111`; `lib/stoff-bau.ts:818` | Niveau der Aufgaben geraten | Klasse/Schulstufe aus dem Profil (oder einmal fragen) in jeden Bau-Prompt | passendere Schwierigkeit | S | P1 | app/hochladen/aktionen.ts, app/erste-seite/aktionen.ts, lib/stoff-bau.ts |
| LERN-10 | Probeschularbeit / Probe-Matura | `aufgaben` verboten; Mathe = Ankreuzen; Note aus KI-Items | `lib/probeschularbeit.ts:47, 211–213`; `lib/probe-matura.ts:329`; `s2-24-probeschularbeit-laeuft.png` | Misst Wiedererkennen, überschätzt Bereitschaft | Offene Aufgaben ≥ 40 % (Mathe) mit Rubrik; „ungefähr Note X (Schätzung)“ | realistische Prüfungsvorbereitung = Kernversprechen | M | P1 | lib/probeschularbeit.ts, lib/probe-matura.ts |
| LERN-11 | Feedback-Reihenfolge | Lösung sofort sichtbar, „Warum falsch?“ danach nutzlos | `s6-09-uebungsset-beantwortet.png` | verschenkter zweiter Abrufversuch | Erst Hinweis + „Nochmal probieren“, Lösung nach 2. Fehler oder auf Wunsch | mehr Lernen je Aufgabe | S | P2 | components/bloecke/Uebungen.tsx, texte.ts |
| LERN-12 | Aufgaben-Prompts | Keine Anforderungsbereiche (Wiedergabe/Anwendung/Transfer) | `lib/ki-bau.ts:124`; `lib/uebungen.ts:109–125` | vermutlich Wiedergabe-lastig [Annahme] | Verteilung I/II/III + Feld `bereich`, Auswertung je Bereich | „Schularbeitsniveau“ statt Vokabelabfrage | S | P2 | lib/ki-bau.ts, lib/uebungen.ts, lib/bloecke.ts |
| LERN-13 | Lernplan | Lese-Plan, Wiederholung am letzten Tag gestaut; drei Planer | `lib/lernplan.ts:27–57`; `lib/dranbleiben.ts`; `lib/zeit-plan.ts` | Massed statt spaced; Verwirrung | Ein Plan: täglich neu + fällig gemischt, Vortag Probeschularbeit | klarer Tagesauftrag = Gewohnheit | M | P1 | lib/lernplan.ts, lib/zeit-plan.ts, lib/dranbleiben.ts |
| LERN-14 | Gamification | Tagesziel+Serie neben Wochenziel; zählt leere Antworten; „In Folge“ | `s6-11-heute-nach-woche-full.png`; `app/uebungen/aktionen.ts:256`; `s6-09-…png` | Aktivität statt Können; Druck | Tagesziel/Serie aus; nur beantwortete Aufgaben zählen; „Heute gesichert“ statt „In Folge“ | weniger Abbruch bei Ängstlichen | S | P2 | lib/dranbleiben.ts, app/uebungen/aktionen.ts, Fokus-Komponente |
| LERN-15 | SRDP-Formate | 2 aus 5 / Lückentext einzeln gewertet | `lib/matura.ts:104`; `lib/probeschularbeit.ts:53` | Punkte und Note zu hoch, falsches Formatgefühl | Eigene Bausteine mit Alles-oder-nichts-Wertung | Glaubwürdigkeit Matura-Teil | M | P2 | lib/bloecke.ts, lib/matura.ts, components/bloecke |
| LERN-16 | Unleserliches Material | Kein „Foto nochmal machen“, Hinweis nur in der Bau-Übersicht | `lib/stoff-bau.ts:304`; `rundgang.md` 8.1 | Lücken im Stoff bleiben unbemerkt | Bau anhalten mit Karte „Foto 2 neu aufnehmen“; Hinweis dauerhaft auf der Seite | weniger stille Fehler | M | P2 | lib/stoff-bau.ts, components/StoffBauKarten.tsx |
| LERN-17 | Heute-Seite | ≥ 12 Angebote, 5× „jetzt üben“ | `s6-11-heute-nach-woche-full.png` | Entscheidungslast vor dem Start | Drei Zonen, ein Knopf „Jetzt lernen · 25 Min“ | höhere Start-Quote | M | P1 | app/page.tsx und Karten |
| LERN-18 | Worked Examples | Kein Ausblenden für Fortgeschrittene | `lib/ki-bau.ts:517` | Expertise-Reversal | `rechenweg` mit schrittweisem Ausblenden | besseres Üben in Mathe | M | P3 | lib/ki-bau.ts, components/bloecke/Mathe.tsx |
| LERN-19 | Fehler-Feedback | Kein Sicherheitsurteil je Aufgabe (Hyperkorrektur) | `lib/schalter.ts:413–416` (nur Set) | verschenktes Lernpotenzial | optional „Sicher?“ je Aufgabe, sichere Fehler zuerst | – | S | P3 | components/bloecke/Uebungen.tsx, lib/uebungen.ts |
| LERN-20 | Qualitätsmessung | Keine Evals der Inhaltsqualität | `rundgang.md` Abschnitt 0 (Mock) | Kernversprechen unbelegt | 20 echte Uploads (Fächer × Qualität), Rubrik: Korrektheit, Abdeckung, Anforderungsbereich, Halluzination; vor jedem Modellwechsel | Grundlage jeder Qualitätsaussage | M | **P0** | neues Skript, lib/ki-pruefung.ts erweitern |
| LERN-21 | Selbstwirksamkeit | Kein Rückblick über Veränderung | – | Fortschritt unsichtbar | Wochenrückblick „X Fehler gelernt, am meisten verbessert: …“ | Motivation, Retention | S | P2 | lib/dranbleiben-heute.ts |

**Was davon die Kernschleife stärkt:**
- *eigener Stoff →* LERN-06, -08, -09, -16, -20
- *→ aktives Abrufen →* LERN-01, -10, -12, -15
- *→ Feedback →* LERN-07, -11, -19
- *→ Wiederholung bis zur Prüfung:* LERN-02, -03, -04, -05, -13

Wenn nur drei Dinge gebaut werden: **LERN-01/02 (Stoff-Karteikasten), LERN-03 (prüfungsgebundene Intervalle), LERN-13 (ein Plan aus Fälligkeiten)**. Damit wird aus „Foto rein, Lernseite raus“ erst „Foto rein, Schularbeit gekonnt“.

---

## 12 Grundentscheidungen hinterfragt

- **„Dein Stoff“ als USP ist lernpsychologisch nur halb richtig.** Eigener Stoff erhöht Relevanz und Passung zur Prüfung (gute Begründung). Die Lernwirkung entsteht aber nicht beim *Erzeugen* der Inhalte, sondern beim *Abrufen über Zeit*. Heute investiert Prepped den größten Teil der Technik in die Erzeugung (Seitenbau, ≈ 30 Bausteintypen, Simulationen, Moleküle, Karten) und den kleinsten in die Wiederholung. Die Positionierung sollte die Schleife versprechen, nicht die Seite. Vorschlag: **„Dein Stoff. Jeden Tag ein paar Fragen. Bis zur Schularbeit sitzt's.“**
- **Funktionsfülle.** 15 Wege zum Abrufen und drei Planer sind kein Lernvorteil. Jede neue Funktion vergrößert die Entscheidungslast. Bei ~94 Schaltern (`grep` in `lib/schalter.ts`) sollte die Regel gelten: Was nicht in die Kernschleife einzahlt, ist für Schüler:innen standardmäßig aus.
- **Lehrkraft-Zielgruppe.** Didaktisch hat sie großen Wert: Eine Lehrkraft kann Inhalte freigeben (Qualitätsprüfung) und Voraussetzungen der Wissenslandkarte setzen. Für den Selbstlerner bringt das nichts. Entweder erzeugt die KI die Voraussetzungen und die Qualitätsprüfung (LERN-07), oder diese Funktionen verschwinden für Selbstlernende.

---

## 13 Literatur (nur zitierte, bekannte Quellen)

- Agarwal, P. K., D'Antonio, L., Roediger, H. L., McDermott, K. B., & McDaniel, M. A. (2014). Classroom-based programs of retrieval practice reduce middle school and high school students' test anxiety. *Journal of Applied Research in Memory and Cognition, 3*(3), 131–139.
- Bandura, A. (1977). Self-efficacy: Toward a unifying theory of behavioral change. *Psychological Review, 84*(2), 191–215.
- Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. In J. Metcalfe & A. Shimamura (Eds.), *Metacognition: Knowing about knowing* (pp. 185–205). MIT Press.
- Butler, A. C., Karpicke, J. D., & Roediger, H. L. (2007). The effect of type and timing of feedback on learning from multiple-choice tests. *Journal of Experimental Psychology: Applied, 13*(4), 273–281.
- Butterfield, B., & Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 27*(6), 1491–1494.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380.
- Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science, 19*(11), 1095–1102.
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627–668.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest, 14*(1), 4–58.
- Hattie, J., & Timperley, H. (2007). The power of feedback. *Review of Educational Research, 77*(1), 81–112.
- Hembree, R. (1988). Correlates, causes, effects, and treatment of test anxiety. *Review of Educational Research, 58*(1), 47–77.
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist, 38*(1), 23–31.
- Kapur, M. (2008). Productive failure. *Cognition and Instruction, 26*(3), 379–424.
- Karpicke, J. D., Butler, A. C., & Roediger, H. L. (2009). Metacognitive strategies in student learning: Do students practise retrieval when they study on their own? *Memory, 17*(4), 471–479.
- Karpicke, J. D., & Roediger, H. L. (2008). The critical importance of retrieval for learning. *Science, 319*(5865), 966–968.
- Koriat, A., & Bjork, R. A. (2005). Illusions of competence in monitoring one's knowledge during study. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 31*(2), 187–194.
- Kornell, N., & Bjork, R. A. (2008). Learning concepts and categories: Is spacing the "enemy of induction"? *Psychological Science, 19*(6), 585–592.
- Metcalfe, J. (2017). Learning from errors. *Annual Review of Psychology, 68*, 465–489.
- Renkl, A., & Atkinson, R. K. (2003). Structuring the transition from example study to problem solving in cognitive skill acquisition: A cognitive load perspective. *Educational Psychologist, 38*(1), 15–22.
- Richland, L. E., Kornell, N., & Kao, L. S. (2009). The pretesting effect: Do unsuccessful retrieval attempts enhance learning? *Journal of Experimental Psychology: Applied, 15*(3), 243–257.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science, 17*(3), 249–255.
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science, 35*(6), 481–498.
- Rowland, C. A. (2014). The effect of testing versus restudy on retention: A meta-analytic review of the testing effect. *Psychological Bulletin, 140*(6), 1432–1463.
- Settles, B., & Meeder, B. (2016). A trainable spaced repetition model for language learning. *Proceedings of ACL 2016*, 1848–1858.
- Slamecka, N. J., & Graf, P. (1978). The generation effect: Delineation of a phenomenon. *Journal of Experimental Psychology: Human Learning and Memory, 4*(6), 592–604.
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science, 12*(2), 257–285.
- Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction, 2*(1), 59–89.
- Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of KDD 2022*, 4381–4390.

---

## Meine 5 wichtigsten Punkte

1. **Der eigene Stoff wird nicht verteilt wiederholt.** KI-Lernkarten sind ein Umdreh-Karussell ohne Bewertung und Speicherung, entgegen der Doku. Leitner gibt es nur für Fehler und Vokabeln. Ein Stoff-Karteikasten mit prüfungsgebundenen Intervallen (LERN-01/02/03) ist der wichtigste Baustein, der fehlt.
2. **Die Fortschrittsanzeige belohnt das Falsche.** „Bereit“ gibt Punkte fürs Anschauen, merkt sich den Bestwert und kennt kein Vergessen. Sie verstärkt die Illusion of Competence, statt sie zu korrigieren (LERN-05).
3. **Die Quellenbindung ist im Prompt gut, in der Architektur schwach.** Übungen entstehen aus der KI-Zusammenfassung statt aus dem Original, die Abdeckung wird ungleich abgeschnitten, Lösungen werden nicht unabhängig geprüft, Fehler im Heft werden übernommen und die Schulstufe fehlt (LERN-06/07/08/09). Echte Qualität ist unbelegt (Mock) → Evals (LERN-20).
4. **Die Probeschularbeit simuliert eine Ankreuzprüfung.** Offene, mehrschrittige Aufgaben sind verboten, die SRDP-Formate werden zu großzügig gewertet, und am Ende steht trotzdem eine Note (LERN-10/15).
5. **Die Fehlerdidaktik ist der echte Fortschritt seit dem 4.12.** Fehlerheft mit Leitner, „Warum falsch?“ ohne Lösung, Fehlerarten, Revanche, Erklär's mir zurück, Selbsteinschätzung. Was fehlt: der zweite Versuch vor der Lösung, das Schlupfloch muss zu, und Tagesziel/Serie gehören weg zugunsten des Wochenziels (LERN-04/11/14).

## Wo ich anderen Experten widersprechen würde (erwartet)

- **Gegen Growth/CPO, falls sie Streaks, Tagesziel und Challenges-Ranglisten als Bindungshebel ausbauen wollen:** Aktivitätszähler, die leere Antworten belohnen, und Einzelranglisten schaden gerade den Schüler:innen mit Prüfungsangst, also der Zielgruppe für „Schularbeit am Freitag? Passt.“. Der Rückkehrgrund soll das *Fällige* sein („12 Karten fällig, Schularbeit in 4 Tagen“), nicht die Serie.
- **Gegen Design/UX, falls sie den Bereit-Ring als motivierendes Prozent-Element prominenter machen wollen:** Eine Zahl, die Lesen belohnt und nie sinkt, ist ein schöneres Lügen-Instrument. Erst muss sie fachlich stimmen (Abruf, Vergessen), dann darf sie groß werden.
- **Gegen KI-Engineering, falls es Qualität vor allem durch bessere Prompts lösen will:** „Prüfe jede Lösung“ im Prompt ersetzt keinen unabhängigen Prüflauf. Und die Bindung ans Original fehlt in der *Datenzufuhr* (Zusammenfassung statt Upload), nicht im Wortlaut.
- **Gegen CEO/CPO, falls die Positionierung auf „Foto rein, Lernseite raus“ bleibt:** Die Lernseite ist der am wenigsten wirksame Teil (Zusammenfassen/Wiederlesen nach Dunlosky et al. 2013: geringer Nutzen). Das Versprechen muss die Wiederholschleife bis zur Prüfung sein.
- **Gegen den Red Team/QA-Reflex „Funktionen entfernen“ pauschal:** Fehlersuche, Rechnen mit Zufallszahlen, Vorhersage und Erklär's mir zurück sind lernwissenschaftlich die besten Teile und sollten bleiben, auch wenn sie Nischen sind. Kürzen sollte man bei den Wegen dorthin (15 Übungswege, 3 Planer), nicht bei den Lernformaten.
