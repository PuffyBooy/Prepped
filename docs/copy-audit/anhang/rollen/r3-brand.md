# R3 Brand Strategist: Markenpersönlichkeit und Tone of Voice

Stand 20.12.2026. Funde mit IDs in `r3-brand.jsonl` (47 Zeilen, davon 10 KEEP-Vorbilder).
GEPRÜFT: KERN-fuer-rollen.md vollständig (1-oeffentlich IDs 1–10256, 2-onboarding 3018–14025, 7-hilfe-faq 3265–11256); Bilder startseite-desktop-teil1, fuer-schulen-desktop-teil2, neu.s-heute-willkommensdialog-handy; Code: drizzle/0047_plaene.sql, lib/plaene-katalog.ts, lib/schulen.ts, app/schule/[slug]/verwalten/*, Fundstellen „Werbung“. Nicht geprüft: App-Lernen/Organisation, Lehrkraft, Admin, Ratgeber, Mails.

## 1. Ist-Persönlichkeit (5 Sätze)

1. **Wenn Prepped gut ist, redet es knapp und in der Sprache der Schule:** „Schularbeit am Freitag? Passt.“ (5204–5206), „Punkte rein, Note raus.“ (5601–5602), „HÜ 12: 5 von 7 fertig“ (2832), „Daneben? Dann gibt's einen Tipp, keine Lösung.“ (10091).
2. **Es will um jeden Preis ehrlich wirken und sagt das zu oft dazu:** „Ehrlich gesagt“ (3891), „Kurz und ehrlich.“ (6082–6083), „Ehrlich und vollständig.“ (6035), „Ehrlich bei den Kosten“ / „Gratis heißt gratis.“ (6960–6961), „Es startet kein Abo“ an sieben Stellen (3451, 3657, 3900, 5418, 6019, 6089, 10777).
3. **Auf der Website spricht es in Slogan-Paaren aus der Agentur:** „Drei Schritte. Null Chaos.“ (5294–5295), „Dein Stoff. Endlich lernbar.“ (3763–3764), „Eine Plattform. Vier Blicke.“ (3558–3559), „Früh dabei? Lohnt sich.“ (6017–6018), „Kein Schummeln. Nur Kapieren.“ (5380). In der App ist die Stimme dagegen freundlich und sachlich (Hilfe, Fehler 13961, Lernraum 6222).
4. **Die Stimme hat keinen festen Absender:** Mal spricht „Prepped“ (10309), mal „ich“ als KI (3143, 3180, 3205), mal „wir“ (6513). Lehrkräfte werden mal geduzt (3533, 10329), mal gesiezt (3144), Eltern immer gesiezt (3423).
5. **Der Kern stimmt:** Tipps statt Lösungen (2890, 3430), österreichisches Vokabular (Schularbeit, HÜ, Jänner, LBVO 5605), Regeln in Zahlen (5421, 6222). Daraus kann eine eigene Marke werden: die Lern-App, die wie ein gut organisierter Mitschüler redet und nicht wie eine Werbeagentur.

## 2. Wo die Marke kippt

| Richtung | Stellen (IDs) | Warum |
|---|---|---|
| **zu cool** | „Null Chaos“ 5295, „Kein Schummeln. Nur Kapieren.“ 5380, „Wer packt's?“ 5383, „der beste Teil“ 5311, „Dann ruhig schlafen.“ 5310, 🎯 2988 | Jugendsprache als Deko, nicht als Info |
| **zu belehrend** | „Das bringt dir bei der Schularbeit viel mehr.“ 6906, „…und das merkst du bei der Schularbeit.“ 10800, „Genau das bleibt bei der Schularbeit hängen.“ 5357, „Kein Panik-Lernen um Mitternacht.“ 6840, „Du bleibst die Instanz.“ 3583 | Erziehender Nachsatz nach einer fertigen Antwort |
| **zu werblich** | „Alles für die Schularbeit.“ / „Hier ist alles, was Prepped kann.“ 3746–3748, „Alles an einem Ort.“ 3866, „Nie wieder …“ 3864, „Dein Lern-Cockpit“ / „Kein Rätselraten mehr“ 5250/5254, „alles, was du zum Lernen brauchst“ 6727, „funktioniert wirklich“ 5363, Ehrlichkeits-Etiketten (s. o.) | Alles- und Nie-Versprechen, Kunstwörter, Beteuerung |
| **zu technisch** | „Neue Funktionen per Schalter“ 3574, ER-Diagramm/CREATE TABLE in der Schüler-Tour 10281–10283, „Prepped passt den Kontrast für Hell und Dunkel selbst an“ 3641, „Auftragsverarbeitungsvertrag“ in fast jedem Schulblock | Admin- und Entwicklersprache auf Marketingflächen |
| **zu kindlich** | „Erklär's mir wie einer 10-Jährigen“ 3811/5362/6866, „Du bist startklar!“ 10267, „Deine erste Seite steht!“ 3240, „Stark!“ 10198 | Vergleicht 13–19-Jährige mit Kindern, Jubel ohne Inhalt |

## 3. Entwurf Tone of Voice

**Prepped redet wie jemand aus der Klasse, der immer weiß, was am Freitag drankommt.** Sachlich, kurz, mit Humor in Dosen.

| # | Grundsatz | So | Nicht so |
|---|---|---|---|
| 1 | **Sag, was passiert.** Verben, Dinge, Zahlen. | „Punkte rein, Note raus.“ (5601) · „Lade deine Mitschrift hoch.“ | „Prepped macht daraus alles, was du zum Lernen brauchst.“ (6727) |
| 2 | **Schulsprache statt Produktsprache.** Die Wörter, die in der Klasse fallen; App und Website nennen Dinge gleich. | „HÜ 12: 5 von 7 fertig“ (2832) · „Heute“ | „Dein Lern-Cockpit“ (5250) · „Lernreise“ |
| 3 | **Ehrlich, ohne es anzukündigen.** Grenzen und Kosten nennen, aber nie das Wort „ehrlich“ als Etikett. | „Der Gratis-Plan bleibt gratis. Es startet kein Abo von selbst.“ (3452) | „Kurz und ehrlich.“ (6082) · „Ehrlich gesagt“ (3891) |
| 4 | **Augenhöhe.** Einmal erklären, nicht nacherziehen, nie verkindlichen. | „Daneben? Dann gibt's einen Tipp, keine Lösung.“ (10091) | „Das bringt dir bei der Schularbeit viel mehr.“ (6906) · „wie einer 10-Jährigen“ (3811) |
| 5 | **Zahlen statt Adjektive.** Erfolg und Regeln messbar. | „Höchstens 4 Personen, 24 Stunden gültig.“ (6222) · „8 von 10 richtig.“ | „Stark!“ (10198) · „Alles drin.“ (5942) |
| 6 | **Ein Absender.** Produkt = „Prepped“, Team = „wir“, KI nie „ich“ (außer im Tutor-Chat). Schüler:innen du, Lehrkräfte und Eltern Sie (Entscheidung offen, siehe Unsicherheit). | „Prepped baut daraus eine Lernseite.“ | „Ich baue deine Seite …“ (3205) |

**Ton nach Situation**

| Situation | Ton | Beispiel so |
|---|---|---|
| Marketing | Eine konkrete Szene, ein Nutzen, höchstens eine Pointe pro Abschnitt | „Schularbeit am Freitag? Passt.“ |
| Onboarding | Nächster Schritt, keine Begrüßungsprosa, Zeitangabe nur wenn gemessen | „Wähl ein Fach und lad etwas Stoff hoch.“ |
| Fehler | Was ist passiert, was jetzt tun; kein „leider“ ohne Ursache | „Der Code ist abgelaufen. Hol dir einen neuen.“ (13961) statt „Das hat leider nicht geklappt.“ (3217) |
| Erfolg | Ergebnis in Zahlen, „du bist prepped“ nur bei abgehakter Checkliste (9820) | „Alle drei selbst gelöst.“ (10097) |
| Lehrkräfte | Sie, kollegial, Zeitersparnis konkret, keine Agenturformeln | „Die KI macht den Entwurf, Sie entscheiden, was die Klasse sieht.“ |
| Eltern | Sie, ruhig, Fakten zu KI, Alter, Kosten, Daten | „Der KI-Tutor schreibt keine fertigen Hausübungen.“ (3430) |
| Rechtliches | Nicht umformulieren (nur REVIEW); Kurzfassungen außerhalb der Rechtstexte in Alltagssprache | „Wir nutzen deine Angaben nur, um dir zu antworten …“ (4671) |

**Humor-Regel:** Humor nur, wenn er die Schulsituation trifft und eine Information trägt („Passt.“). Höchstens eine Pointe pro Seite bzw. Ablauf, nie in Fehlern, Datenschutz, Elterntexten oder Bezahlung. Keine Emojis in Antworten, kein Gag als zweiter Halbsatz unter einer klaren Überschrift („Null Chaos“, „Wer packt's?“). Wenn der Witz erklärt werden muss oder auch bei Duolingo stehen könnte, raus.

## 4. Produktversprechen

Prüfbasis: Gratis-Plan ab 30.1.2027 laut `drizzle/0047_plaene.sql` = Lernseiten und Lernkarten, Checkliste, Prüfungen, Lernplan (`lib/lernplan.ts` ohne Plan-Sperre), Tutor 10 Fragen/Tag, 3 Stapel/Monat; **nicht** gratis: Übungen beim Hochladen, Probetest, Matura, Foto/Mündlich im Tutor.

**Hauptsatz:** „Prepped macht aus deinem Unterrichtsstoff Lernseiten und Lernkarten und plant dich bis zur nächsten Schularbeit durch.“
Gratis: wahr (Lernseite, Karten, Prüfung, Lernplan). Code: wahr. Einschränkung: Abhaken der Checkliste speichert nur im Browser (9835), „plant“ ist deshalb ehrlicher als „merkt sich“.

| Variante | Gratis | Code | Risiko |
|---|---|---|---|
| A „Trag ein, wann sie ist, und mach ein Foto vom Stoff. Prepped zeigt dir jeden Tag, was noch offen ist.“ | wahr | Lernplan auf Heute/Prüfung vorhanden | keine Erinnerungsmail für eigene Prüfungen (Vorarbeit 05): „zeigt“, nicht „erinnert“ |
| B „Lernen mit dem Stoff aus deinem Unterricht.“ (statt 6941 „…der wirklich drankommt“) | wahr | wahr | austauschbar; „wirklich drankommt“ wäre ein Prüfungsversprechen und fällt weg |
| C „Einer lädt hoch, die ganze Klasse lernt damit.“ | wahr (Gruppen, Stoff teilen gratis, 5424) | wahr ohne „Übungen“ (10307 nennt Übungen, die sind Plus) | Teilen ohne Schule muss im Alltag funktionieren |

Nicht verwenden: „bis du bereit bist“ (5209), „Übungen“ als Gratis-Leistung, „Probetest mit Note“ ohne Plus-Hinweis, jede Note- oder Prüfungsfragen-Aussage.

## 5. Alex' Wunsch: weg mit „Eure Schule. Eure Farbe.“ und „Für Schulen und Träger“

Was Schulen **heute** im Code einstellen (app/schule/[slug]/verwalten/Formulare.tsx, lib/schulen.ts): Name, Logo, Akzentfarbe (nur offizielle Schulen), Mail-Domains und Schul-Code (wer dazugehört), KI an/aus, größte Datei, Löschfristen, AVV-Modus, Verantwortliche, Botschafter:innen. Geplant laut Code-Kommentar: eigene Subdomain. Die Verwaltungsseite sagt selbst: „nicht alles wirkt schon sofort überall“ (6676). Deshalb: nur Gebautes versprechen, Geplantes erst bei Freischaltung ergänzen.

**Vorschlag (empfohlen):**
> **Eingerichtet von eurer Schule.**
> Ihr legt fest, wer dazugehört, ob die KI läuft und wie lange Daten bleiben. Name, Logo und Farbe eurer Schule erscheinen bei allen Schüler:innen und Lehrkräften.

Alternativen: **„Ihr richtet Prepped ein.“** + gleiche zwei Sätze · **„Prepped, so wie eure Schule es braucht.“** (weicher, etwas werblicher). Bewusst kein Parallelismus à la „Eure Schule. Eure Regeln.“, weil das dasselbe Muster wäre. „Wie lange Daten bleiben“ erst schreiben, wenn die Löschfristen wirklich greifen; bis dahin Satz 1 ohne diesen Teil. Wenn die Anpassung als Funktion ausgebaut wird (Fächer, Stundenplan, eigene Vorlagen, Subdomain), wird nur die Aufzählung im zweiten Satz länger.

**Betroffene Stellen:**
- /fuer-schulen: Abschnitt Schulseite 3638–3651 plus Mockup 3522–3524 (Farbwähler durch Einstellungsliste ersetzen); Rolle Direktion 3567; Plan-Punkt 3665; **Träger löschen:** Etikett 3529, Rolle 3575–3579, Plan-Karte 3669–3675, Formular-Option 3710, Meta-Titel 3525, „Eine Plattform. Vier Blicke.“ 3558 (Zahl stimmt dann nicht mehr).
- /preise: Karte „Für Schulen & Träger“ 5990–5997, Spalte 6044–6045, Zeilen 6076/6079, Meta 5926–5927, Kurz-und-ehrlich-Antwort 6095, Schulseiten-Punkt 5988 (entfällt ohnehin, wenn /preise keine Schule mehr zeigt).
- /faq: Antwort 10826 (AVV-Satz behalten), Band 3295.
- Startseite 5405/5407, /schulen 6701. Englische Spiegeltexte und `app/llms.txt/route.ts` mitziehen.

## 6. „Nie Werbung“: was bleibt

| Stelle | Empfehlung |
|---|---|
| Registrieren, E-Mail-Hilfe 6513 | **bleibt.** Einzige Stelle, an der es konkret ist (keine Werbemails an diese Adresse). |
| Über uns, Kartentitel „Keine Werbung“ 6948 | Titel → „Deine Daten bleiben bei uns“, Inhalt (kein Verkauf, EU) bleibt |
| Für Eltern 3432 „Es gibt keine Werbung.“ | streichen |
| Für Schulen, Meta 3526 | „, keine Werbung“ streichen |
| Kooperationen (heute /fuer-firmen) 3502 | „Keine Werbung in der App“ streichen, Datenzusage bleibt („Partner bekommen keine Daten von Schüler:innen“); widerspricht sonst dem Satz zur Sichtbarkeit im selben Absatz |
| Für Schulen Daten 3690, FAQ 10787, Datenschutzerklärung, lib/rechtliches.ts | **REVIEW, nicht anfassen.** Dort ist es eine rechtlich gelesene Zusage. Alex muss entscheiden, ob sie bleibt; falls nein, zuerst Datenschutzerklärung, dann diese Absätze gleichzeitig. |
| „Ein Abo startet nie von selbst“ 6961 | bleibt (belegbar, wichtig für Eltern); nur „Gratis heißt gratis.“ streichen |

Zur Umbenennung: „Sponsoring“ überall → **„Kooperationen“** (Footer, Kontakt-Thema 4662, Über uns 6975, H1 3479–3480), H1 „Kooperationen.“, Unterzeile „Ihr wollt mit Prepped etwas für Schüler:innen machen? Schreibt uns.“ Social-Links: Symbolzeile im Footer unter dem Logo (aria-labels „Prepped auf Instagram/TikTok/LinkedIn“), LinkedIn im Pressekontakt, Instagram auf /kontakt. Kein „Folg uns!“.

## Was mich an meiner Sicht unsicher macht

- **Sie oder du für Lehrkräfte:** Ich empfehle Sie (Österreich, Erstkontakt), aber viele Lehrkräfte duzen sich in Tools wie Teams; eine kurze Rückfrage bei zwei, drei Lehrkräften wäre besser als mein Urteil.
- **Humor-Dosis:** Ich streiche viele Pointen. Ob 13–16-Jährige „Wer packt's?“ peinlich oder sympathisch finden, habe ich nicht getestet; ich urteile aus Sicht einer erwachsenen Marke.
- **Schul-Anpassung:** Der Vorschlag nennt nur, was im Code steht. Ob Löschfristen und KI-Schalter pro Schule schon überall wirken, habe ich nicht im Ablauf geprüft (6676 sagt: teilweise nicht).
- **„Be prepped.“:** Ich halte das Wortspiel als einzige englische Signatur für tragfähig; jemand mit Fokus auf Verständlichkeit für 13-Jährige könnte es streichen wollen.
