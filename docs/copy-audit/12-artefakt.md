# 12 · Interaktives Vorher-Nachher-Artefakt

**Link:** https://claude.ai/artifact/RRwkRsSUs1k5ysyKar1szJ (Titel „Copy-Audit prepped.at · Vorher / Nachher“, derzeit nur für Alex sichtbar)

## Was es zeigt

Zwölf Bereiche als echte Seiten aus einer lokalen Testinstanz (gespeicherte Seitenabzüge mit dem echten Prepped-CSS, keine nachgebauten Attrappen): Startseite, Preise, Registrierung & Login, Onboarding (Willkommensfenster, Rundgang, Erste Seite), Dashboard „Heute“, Hochladen, Lernseite, Übungen, Leerzustände, Fehlermeldungen, Funktionen und Für Schulen. Jede markierte Stelle ist mit ihrer Zeile aus der Änderungsliste verknüpft. Fehlermeldungen sind eine Sammelansicht der echten Meldungstexte, weil man sie nicht alle gleichzeitig auf einer Seite auslösen kann.

Daneben gibt es eine Liste aller 885 Zeilen der Änderungsliste mit Filtern nach Bereich, Kategorie, Priorität und Entscheidung.

## Ansichten

- **Original:** die Seite so, wie sie heute ist.
- **Überarbeitet:** alle Funde mit exaktem Ersatztext eingesetzt, Löschungen entfernt. Muster-Funde bleiben sichtbar markiert, weil es für sie noch keinen wörtlichen Text gibt.
- **Radikal reduziert:** die Kurzfassung des minimalistischen Creative Directors, wo es eine gibt. Auf der Preisseite zeigen Überarbeitet und Radikal die neue Struktur aus [15-sonderthemen.md](15-sonderthemen.md). Zeigt, wie weit man gehen könnte, nicht, was beschlossen ist.

## Review-Modus

Farben wie im Auftrag: **Rot** löschen, **Orange** kürzen, **Blau** umformulieren, **Grün** behalten, **Violett** verschieben. Ein Klick auf eine markierte Stelle zeigt Original, Vorschlag, Begründung, Kurzversion und Priorität. Jede Stelle lässt sich annehmen oder ablehnen. Die Auswahl bleibt im Browser gespeichert.

**Export:** Unter „Export“ legt „JSON kopieren“ alle Entscheidungen (Zeile, Korpus-IDs, angenommen/abgelehnt, neuer Text oder Muster, Kategorie, Datei) in die Zwischenablage; daneben gibt es eine Markdown-Fassung. Ein direkter Datei-Download ist in der Artefakt-Umgebung nicht erlaubt. Die JSON-Datei kann man in ein Ticket oder in einen Umsetzungs-PR legen.

## Grenzen

- Die Seiten sind Momentaufnahmen vom 20.12.2026 aus einer lokalen Instanz mit Testdaten und Schein-KI. Echte KI-Antworten und personenbezogene Inhalte sind nicht drin.
- Nicht jeder Fund ist auf einer gezeigten Seite verortet. Admin, Lehrkraft, Ratgeber und Mails stehen nur in der Liste und in der [Änderungsliste](06-aenderungsliste.md).
- Das Artefakt ändert keinen Code. Was angenommen wird, muss in einem eigenen PR umgesetzt werden.
