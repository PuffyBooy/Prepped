# R7 Conversion Copywriter: Urteil und Preise-Seite neu

GEPRÜFT: korpus/1-oeffentlich.md vollständig (IDs 1–18, 2794–3017, 3257–3264, 3417–3902, 4637–4680, 5200–5634, 5873–6141, 6203–6389, 6568–6720, 6721–6988, 8570–8573, 10064–10256), korpus/2-onboarding.md vollständig (3018–3057, 3132–3322, 5454–5525, 5877–5899, 6485–6567, 8781–8829, 9729–9847, 10257–10369, 13865–14015), aus 3b nur Plan/Plus/Abo/Pass/Duo (3080–3115, 3371–3398, 4067–4071, 4683–4876, 4897–4901, 4967, 5124–5125, 9905–9914). Screenshots: preise-desktop-teil1, registrieren-desktop, neu.s-konto-plan-desktop, preise.txt, preise-kurz-und-ehrlich.txt. Code gelesen: lib/plaene.ts, lib/plaene-katalog.ts, lib/gruppen-pass.ts, lib/schalter.ts (bezahlen, einladungslinks), lib/zahlung-stripe.ts, app/preise/page.tsx, app/konto/plan/page.tsx + daten.ts, drizzle/0047_plaene.sql, 0052_etappe5.sql, docs/bezahlen.md.
NICHT GEPRÜFT: /fuer-schulen im Detail (nur Sonderthemen), Ratgeber, Hilfe/FAQ, Mails, Rechtstexte.

## Gesamturteil
Die Website verkauft gut, wo sie konkret wird: „Kostenlos starten“, „Tutor-Fragen pro Tag: Gratis 10, Plus 50“, „Unter 18 zahlt Ihr Kind nie selbst“, „Was Prepped nicht macht“. Sie verliert Vertrauen dort, wo sie Ehrlichkeit ankündigt statt zeigt („Kurz und ehrlich“, „Ehrlich und vollständig“), wo sie dasselbe Argument viermal bringt (Gründer-Vorteil, „es startet kein Abo“, „keine Werbung“) und wo die Kaufstrecke aus Attrappen besteht: ein Monatlich/Jährlich-Umschalter ohne Funktion und ohne Jahrespreis, drei von vier Paketen mit „Preis folgt / Bald verfügbar“, und ein Banner, das nach der Startphase „einen Code“ verlangt, obwohl Plus per Stripe kaufbar ist. Für Eltern, die zahlen (unter 18 immer), fehlt auf /preise eine ruhige Antwort auf „Was kostet es, wer zahlt, wie kündige ich“.

## Die 5 häufigsten Muster
1. Wiederholung desselben Verkaufsarguments (Gründer-Vorteil 4×, „kein Abo“ 5× auf /preise, „keine Werbung“ auf fast jeder Seite).
2. Platzhalter im Kaufmoment („Preis folgt“, „Bald verfügbar“, „Details folgen“), obwohl 6,99 €/Monat in docs/bezahlen.md schon feststeht.
3. Überversprechen („Prüfung schaffen“, „passt genau zu deiner Schularbeit“, „entspannt in die Schularbeit“).
4. Selbstbehauptung statt Beleg („Kurz und ehrlich“, „Ehrlich und vollständig“).
5. Falsche Zielgruppe auf der falschen Seite (Schul-Plan und Träger auf /preise; Feature-Katalog „Neu dabei“ im ersten Rundgang).

## Wichtigste Empfehlungen
- P0: Toten Umschalter Monatlich/Jährlich entfernen. Startphase-Ende angleichen (Website-Render 30.1.2027, App-Render und Code-Vorgabe 31.8.2027). Banner „danach brauchst du einen Code“ umschreiben.
- P1: Preise-Seite neu wie unten. Plus-Preis nennen, sobald er feststeht. „Sponsoring“ → „Kooperationen“. Altersfrage ohne „fast überall KI“. Duo-Text „eine Freundin“ → „Zu zweit“.
- Klar trennen, was es gibt und was neu ist (siehe Tabelle unten): Duo, Schularbeits-Pass und Team dürfen erst als kaufbar auf /preise, wenn sie gebaut sind. Bis dahin: Karten mit „Kommt im …“ und ohne Knopf, oder nur Gratis + Plus zeigen.

## Was mich an meiner Sicht unsicher macht
- Ob „Team“ der umbenannte Gruppen-Pass sein soll (gratis ab 10 Personen) oder ein bezahlter Gruppenplan. Ich schlage Letzteres vor, mit Gruppen-Pass als Bonus; das ist eine Geschäftsentscheidung.
- Die Preispunkte sind Annahmen. Es gibt keine Daten zur Zahlungsbereitschaft von Prepped-Nutzer:innen. Vor dem Festlegen 2–3 Preise testen (z. B. Eltern-Mail mit Preis A/B).
- Wettbewerbspreise aus dem App Store sind uneinheitlich (mehrere Preise pro Produkt, teils Aktionen); ich nenne Spannen.
- Das Datumspaar 30.1./31.8. kann an zwei Umgebungen liegen und ist dann kein Fehler im Produkt.

---

## Was im Code existiert und was neu wäre

| Plan | Stand im Code | Quelle |
|---|---|---|
| Gratis | existiert: 10 Tutor-Fragen/Tag, 3 Lernstapel/Monat, 10 Dateien pro Stapel, keine Plus-Funktionen | drizzle/0047_plaene.sql |
| Plus | existiert: 50 Fragen/Tag, 20 Stapel/Monat, 50 Dateien, alle 8 Funktionen. Kaufbar als **Monatsabo** über Stripe (Schalter „bezahlen“, Preis-ID aus .env; vorgesehen 6,99 €/Monat). Unter 18 zahlen die Eltern über /eltern/plus. **Kein Jahrespreis.** | lib/zahlung-stripe.ts (mode "subscription"), docs/bezahlen.md |
| Gruppen-Pass | existiert, **gratis**: Plus für alle Mitglieder einer Lerngruppe ab 10 bestätigten E-Mails (Admin-Wert 2–500). Nicht für Klassen/Kurse von Lehrkräften. | lib/gruppen-pass.ts, Schalter „einladungslinks“ |
| Duo | **nur Anzeige** in /konto/plan („Preis folgt“, „Bald verfügbar“). Kein Plan in der DB, kein Stripe-Preis, keine Logik für 2 Konten. | app/konto/plan/daten.ts Z. 21 |
| Schularbeits-Pass | **nur Anzeige** („einmal, 7 Tage Plus“). Einmalzahlung fehlt: Stripe-Kasse kann nur Abos (mode "subscription"); Plan-Zuweisung mit Ablaufdatum gibt es (plan_zuweisung.bis), die ließe sich nutzen. | app/konto/plan/page.tsx, lib/plaene.ts |
| Team | **neu**, nichts im Code außer dem verwandten Gruppen-Pass. | – |
| Schul-Plan | existiert, kommt laut Alex nicht auf /preise. | drizzle/0047_plaene.sql |
| Gründer-Vorteil | existiert: 3 Monate Plus nach Startphase für alle bis dahin Registrierten. | lib/plaene.ts STARTPHASE_VORGABE |

## Preise-Seite neu, von oben nach unten (fertige Texte)

**1. Hero**
- Kicker (nur in der Startphase): `Startphase bis {bis}: alles gratis`
- Überschrift (Startphase): `Alles gratis. Auch Plus.` (bleibt, ist gut) / nach der Startphase: `Gratis lernen. Plus, wenn's ernst wird.`
- Unterzeile (Startphase): `Bis {bis} zahlst du nichts. Wer sich bis dahin registriert, hat danach noch {monate} Monate Plus.`
- Unterzeile (danach): `Der Gratis-Plan reicht für den Alltag. Plus ist für die Wochen vor Schularbeit und Matura.`
- Knöpfe: `Kostenlos starten` · `Pläne vergleichen`
- Ticket rechts: bleibt, aber nur noch dieser eine Gründer-Hinweis: `+{monate} Monate Plus geschenkt`, Unterzeile `Wenn du dich bis {kurz} registrierst.`
- Unter-14-Zeile: ersatzlos weg auf /preise (steht im Registrieren und auf /fuer-eltern; hier ist sie kein Preis-Thema).

**2. Pläne**
- Kicker: `Pläne`
- Überschrift: `Allein, zu zweit oder als Gruppe.`
- Keine Unterzeile. Kein Monatlich/Jährlich-Umschalter, solange es keinen Jahrespreis gibt; danach echter Umschalter mit Label `Monatlich` / `Jährlich · 2 Monate gratis` (wenn der Jahrespreis so gesetzt wird).
- Einstiegszeile über den Karten (Gratis als Einstieg, nicht als Karte gleichrangig): `Gratis: 10 Tutor-Fragen am Tag, 3 Lernstapel im Monat, Lernseiten, Lernkarten, Checklisten und Gruppen. Für immer, ohne Abo.` Knopf: `Kostenlos starten`

Karte **Plus**
- Für wen: `Für die heiße Phase vor Schularbeit und Matura.`
- Preis: `6,99 €` `im Monat` · darunter `oder 49 € im Jahr` (wenn eingeführt) · in der Startphase Stempel `bis {kurz} gratis`
- Punkte: `50 Tutor-Fragen am Tag` · `Foto deiner Rechnung prüfen lassen` · `Mündlich abfragen lassen` · `Übungen und Probetests mit Note aus deinem Stoff` · `Matura-Training und Podcasts` · `20 Lernstapel im Monat`
- Knopf: `Plus holen` (Startphase: `Plus gratis nutzen`); Zeile darunter: `Monatlich kündbar. Unter 18 zahlen deine Eltern.`

Karte **Duo** (neu)
- Für wen: `Für dich und eine zweite Person, zum Beispiel Freund:in oder Geschwister.`
- Preis: `9,99 €` `im Monat für beide`
- Punkte: `Plus für zwei Konten` · `Jede:r mit eigenen Lernstapeln und eigenem Verlauf` · `Eine Rechnung` · `Monatlich kündbar`
- Knopf: `Duo holen` (bis gebaut: kein Knopf, Etikett `Kommt bald`)

Karte **Schularbeits-Pass** (neu)
- Für wen: `Für eine Schularbeit, ohne Abo.`
- Preis: `3,99 €` `einmal, 7 Tage Plus`
- Punkte: `Eine Woche alles von Plus` · `Probetests und Übungen bis zur Schularbeit` · `Endet von selbst, nichts zu kündigen`
- Knopf: `Pass holen`

Karte **Team** (neu)
- Für wen: `Für eure Lerngruppe, 3 bis 6 Leute.`
- Preis: `14,99 €` `im Monat für die ganze Gruppe`
- Punkte: `Plus für alle in der Gruppe` · `Gemeinsamer Prüfungskalender und Challenges` · `Einer zahlt oder ihr teilt euch das` (nur wenn gebaut, sonst streichen) · `Monatlich kündbar`
- Knopf: `Team holen`
- Unter der Karte, solange der Gruppen-Pass gilt: `Seid ihr 10 mit bestätigter E-Mail? Dann ist Plus für die ganze Gruppe gratis (Gruppen-Pass).` Link: `So geht der Gruppen-Pass`

**3. Gruppen-Pass-Block (bleibt kurz)**
- Überschrift `Zehn Leute. Plus für alle.` bleibt. Lead bleibt. Schritt 1: `Leg eine Lerngruppe an, zum Beispiel für deine Klasse.` (siehe JSONL, Klassen von Lehrkräften zählen nicht).

**4. Gründer-Abschnitt:** streichen (steht im Ticket). Falls Alex die Zeitleiste mag: nur die Zeitleiste ohne Überschrift und Lead.

**5. Vergleichstabelle** (Spalten: Gratis · Plus · Duo · Schularbeits-Pass · Team; Kopfzeile mit Preis)
- Preis: `0 €` · `6,99 €/Monat` · `9,99 €/Monat für 2` · `3,99 € einmal` · `14,99 €/Monat für bis zu 6`
- Laufzeit: `unbegrenzt` · `monatlich kündbar` · `monatlich kündbar` · `7 Tage, endet von selbst` · `monatlich kündbar`
- Konten: `1` · `1` · `2` · `1` · `3 bis 6`
- Tutor-Fragen pro Tag: `10` · `50` · `50` · `50` · `50`
- Lernstapel pro Monat: `3` · `20` · `20 je Konto` · `20` (anteilig) · `20 je Konto`
- Lernseiten und Lernkarten aus deinem Stoff: alle ✓
- Übungen und Probetests beim Hochladen: – · ✓ · ✓ · ✓ · ✓
- Thema mit eigenem Hinweis neu bauen: – · ✓ · ✓ · ✓ · ✓
- Foto deiner Rechnung prüfen: – · ✓ · ✓ · ✓ · ✓
- Mündlich abfragen: – · ✓ · ✓ · ✓ · ✓
- Eigene Übungen mit KI: – · ✓ · ✓ · ✓ · ✓
- Probetest mit Note: – · ✓ · ✓ · ✓ · ✓
- Matura-Training: – · ✓ · ✓ · ✓ · ✓
- Podcast und Hörfassung: – · ✓ · ✓ · ✓ · ✓
- Checkliste, Gruppen, Challenges, Prüfungskalender: alle ✓
- Fuß (Startphase): `Bis {kurz} ist alles aus der Plus-Spalte für alle frei.`
- Kein Lead über der Tabelle.

**6. Fragen zu Preisen** (Überschrift schlicht `Fragen zu Preisen`, keine Unterzeile, ersetzt „Kurz und ehrlich“)
1. `Wer zahlt, wenn ich unter 18 bin?` → `Deine Eltern. Du schickst ihnen aus deinem Konto eine Mail. Sie sehen Preis und Bedingungen und zahlen auf ihrer eigenen Seite. Du gibst keine Zahlungsdaten ein.` (Code: bezahlen.nurEltern, /eltern/plus)
2. `Kann ich jederzeit kündigen?` → `Ja. Plus, Duo und Team kündigst du mit einem Klick, sie laufen dann bis zum Ende des bezahlten Monats. Der Schularbeits-Pass endet von selbst.` (Code: Stripe-Kundenportal; Pass-Teil neu)
3. `Was passiert mit meinen Sachen, wenn Plus endet?` → `Nichts geht verloren. Lernseiten, Lernkarten und Checklisten bleiben. Nur die Plus-Funktionen sind wieder gesperrt, bis du Plus wieder holst.` (REVIEW: im Code prüfen, ob Podcasts und KI-Übungen sichtbar bleiben)
4. `Plus oder Schularbeits-Pass?` → `Lernst du jede Woche mit Prepped, ist Plus günstiger. Brauchst du es nur vor einer Schularbeit, reicht der Pass.`
5. `Was ist mit der Startphase?` → `Bis {bis} ist alles gratis, auch Plus. Danach bleibt Gratis. Ein Abo startet nur, wenn du oder deine Eltern es buchen.`
6. (optional) `Ist Prepped billiger als Nachhilfe?` → nicht verwenden. Vergleich mit Nachhilfe wirkt als Werbung und unterstellt Gleichwertigkeit. Nur intern als Preisanker.

**7. Schluss** bleibt: `Kostenlos starten` · `Demo ohne Anmeldung`. Kein Abschnitt „Für Schulen & Träger“. Wenn ein Schul-Hinweis nötig ist, eine Zeile über dem Footer: `Für Schulen gibt es eine eigene Seite.` → /fuer-schulen.

## Preisideen (Annahmen, vor dem Festlegen testen)

Anker (mit Quelle):
- simpleclub unlimited: 16,49 €/Monat, 89,99 €/12 Monate; unlimited plus 129,99 €/12 Monate, danach 29,99 €/Monat (simpleclub.com Produktseite, App Store DE; Aktionspreise ab 46,99 €/Jahr gelistet).
- Knowunity Pro: App-Store-Einträge 14,49 € und 20,49 € sowie 71,99–83,99 € (Laufzeit dort nicht angegeben, vermutlich Monat bzw. Jahr).
- StudySmarter Premium: App-Store-Einträge 4,99–19,99 €/Monat und 34,99–89,99 €/Jahr.
- AK-Nachhilfebarometer 2026: 32 % der Schüler:innen bekommen bezahlte Nachhilfe, durchschnittlich 720 € pro Kind und Jahr.
- Annahme ohne Quelle: Nachhilfestunde 20–40 € (Vorgabe aus dem Auftrag); Taschengeld 13–17 Jahre grob 20–50 €/Monat.

| Plan | Preispunkte | Begründung |
|---|---|---|
| Plus | **6,99 €/Monat** (im Code vorgesehen) · **49 €/Jahr** (≈ 4,10 €/Monat) · Alternative 4,99 €/Monat als Einstieg | Klar unter simpleclub (16,49) und Knowunity (14,49+), damit Schüler:innen es aus dem Taschengeld oder als „kleines Ja“ der Eltern bekommen. Jahrespreis ≈ 7 % der durchschnittlichen Nachhilfeausgabe und unter einem Drittel von simpleclubs Jahrespreis. 49 € statt 59 €, weil ein Schuljahr 10 Monate hat und Sommerkündigungen sonst den Jahresplan entwerten. |
| Duo | **9,99 €/Monat für 2** · 74 €/Jahr · Alternative 8,99 € | ~5 € pro Person, also ein spürbarer Grund, eine zweite Person zu holen (Wachstum), aber nicht so billig, dass Einzelne Duo statt Plus teilen. Geschwister sind der Eltern-Fall: eine Rechnung. |
| Schularbeits-Pass | **3,99 € einmal / 7 Tage** · 5,99 € / 14 Tage (für Matura-Wochen) · Alternative 2,99 € als Einführungspreis | Impulskauf in der Woche vor der Schularbeit, ohne Abo-Angst. Bewusst über dem Wochenanteil von Plus (6,99/4 ≈ 1,75), damit Dauernutzer Plus wählen. Braucht Stripe-Einmalzahlung (neu). |
| Team | **14,99 €/Monat für 3–6 Leute** · 119 €/Jahr · Alternative 2,99 € pro Person und Monat | Bei 6 Leuten 2,50 € pro Kopf, deutlich unter Plus, damit Gruppen gemeinsam zahlen. Konflikt mit dem gratis Gruppen-Pass ab 10: entweder Pass nach der Startphase auf Gruppen mit Lehrkraft beschränken oder Schwelle anheben, sonst kauft niemand Team. |

Weitere Hinweise: Preise immer mit Komma und „€“ hinten (österreichisch), Monatsbetrag groß, Jahresbetrag klein. Keine Streichpreise, keine Countdown-Rabatte: passt nicht zur Marke und verunsichert Eltern.

Quellen: simpleclub.com/purchase/product-select-unlimited-and-unlimited-plus; apps.apple.com/de/app/simpleclub-die-lernapp/id1089299986; apps.apple.com/DE/app/id1484296272 (Knowunity); apps.apple.com/DE/app/id1439949520 (StudySmarter); wien.arbeiterkammer.at/interessenvertretung/bildung/AK-Nachhilfebarometer_2026.html (alle abgerufen Dezember 2026, teils zwischengespeicherte Fassungen).
