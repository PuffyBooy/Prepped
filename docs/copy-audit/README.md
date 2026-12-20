# Copy-Audit prepped.at (Dezember 2026)

Kritische Prüfung aller Texte auf prepped.at und in der App: Website, Registrierung, Onboarding, App für Schüler:innen, Lehrkraft, Admin, Hilfe/FAQ, Ratgeber, E-Mails, Server-Meldungen, Rechtstexte. Nur Analyse: **am App-Code wurde nichts geändert.**

**Ergebnis: 6 von 10.** Sauber geschrieben und österreichisch, aber mit Versprechen, die der Code nicht hält, viel Wiederholung, Slogan-Formeln und gemischten Begriffen. Details: [01-gesamtbewertung.md](01-gesamtbewertung.md).

**Interaktives Vorher/Nachher:** https://claude.ai/artifact/RRwkRsSUs1k5ysyKar1szJ (siehe [12-artefakt.md](12-artefakt.md))

**Verbindlicher Schreib-Guide für neue Texte und KI-Texte:** [PREPPED_WRITING_GUIDELINES.md](../../PREPPED_WRITING_GUIDELINES.md)

## Inhalt

| Nr. | Dokument | Inhalt |
|---|---|---|
| 01 | [Gesamtbewertung](01-gesamtbewertung.md) | Note, Hauptprobleme, Zahlen |
| 02 | [30 schlechteste Formulierungen](02-schlechteste-formulierungen.md) | mit Ersatz und Begründung |
| 03 | [30 unnötigste Texte](03-unnoetigste-texte.md) | was ersatzlos wegkann |
| 04 | [20 beste Texte](04-beste-texte.md) | Vorbilder, bleiben unverändert |
| 05 | [Seiten-Audit](05-seiten-audit.md) | jede Seite und jeder Bereich, Wörter vorher/nachher |
| 06 | [Änderungsliste](06-aenderungsliste.md) | 885 Zeilen, 3.005 Texte, je Bereich; vollständig als [CSV](06-aenderungsliste.csv) |
| 07 | [Löschliste](07-loeschliste.md) | 370 Texte zum Entfernen |
| 08 | [Produktglossar](08-glossar.md) | verbindliche Begriffe |
| 09 | [Tone of Voice](09-tone-of-voice.md) | Kurzfassung des Guides |
| 10 | [Unerwünschte Formulierungen](10-unerwuenschte-formulierungen.md) | was nicht mehr vorkommen soll |
| 11 | [Widersprüchliche Versprechen](11-widersprueche.md) | 21 Punkte, Text gegen Code |
| 12 | [Artefakt](12-artefakt.md) | Bedienung und Grenzen |
| 13 | [Umsetzung](13-umsetzung.md) | priorisierte Stufen 0–8 |
| 14 | [Endentscheidung Chefredaktion](14-endentscheidung-chefredakteur.md) | Begründung der großen Linien, Sonderthemen, 8 offene Fragen |
| 15 | [Sonderthemen](15-sonderthemen.md) | Preise, Schulen, Hilfe/FAQ, Presse, Kooperationen, Social, Menüs |

## Zahlen

| | |
|---|---:|
| Untersuchte deutsche Texte | 13.986 |
| Texte mit Empfehlung | 3.005 |
| Löschen / Kürzen / Umformulieren / Umbenennen | 370 / 419 / 1.004 / 382 |
| Zusammenlegen / Verschieben / Ergänzen / Prüfen / Behalten | 336 / 23 / 12 / 290 / 169 |
| Zeilen nach Priorität P0 / P1 / P2 / P3 | 12 / 133 / 321 / 419 |
| Wörter vorher → nachher (mindestens) | 92.098 → 87.127 (−5 %) |
| Stärkste Kürzungen | /preise −40 %, Tour −40 %, Heute −23 %, Startseite −20 %, /fuer-schulen −20 %, /registrieren −20 % |

## Methode

1. **Texte erfassen.** Alle Texte aus dem Code mit dem TypeScript-Compiler ausgelesen (`texte.ts`, Komponenten, `lib/texte/meldungen`, Ratgeber, Mails, Hilfe, FAQ, Rechtstexte), mit Datei und Zeile. 15.241 Zeichenketten, davon 13.986 deutsche Texte. Jeder Text hat eine Korpus-ID; alle Funde verweisen darauf.
2. **Echte Seiten ansehen.** Lokale Testinstanz mit Testdaten und Schein-KI. 107 Screenshots öffentlicher Seiten und 330 aus der App (leere Konten, Konten mit Daten, Fehler, Dialoge, Handy und Desktop). Ablage: `/mnt/project-files/copy-audit/bilder/` (nicht im Repo, 123 MB); Verzeichnisse in [anhang/render/](anhang/render/).
3. **Zwölf Prüfungen.** Acht Rollen aus dem Auftrag (Senior Copywriter, Senior UX Writer, Brand Strategist, Anti-AI Copy Editor, Lektor österreichisches Deutsch, Schülerin 16, Conversion Copywriter, minimalistischer Creative Director) plus vier Bereichsprüfer für App-Lernen, App-Organisation, Lehrkraft/Admin und Ratgeber/Mails. 1.136 Funde, alle gegen den Korpus geprüft. Die neunte Rolle, der kritische Chefredakteur, entscheidet am Ende (Schritt 5).
4. **Diskussion.** 103 harte Konflikte zwischen Rollen gesammelt, acht Rollen haben gegenseitig Kritik geschrieben ([anhang/diskussion/](anhang/diskussion/)).
5. **Chefredaktion.** 398 Entscheidungen: 135 Vorschläge geändert, 107 abgelehnt, 156 nur als Muster übernommen. Regeln (Schutz von Datenschutz-, Sicherheits- und Barrierefreiheits-Texten, Rangfolge je Bereich): [anhang/chefredaktion/regeln.md](anhang/chefredaktion/regeln.md).
6. **Gegenprüfung am Code.** Jede Aussage über Preis, Plan-Grenzen, Sichtbarkeit und Datenstandort wurde im Code nachgesehen (Datei:Zeile in den Dokumenten). Agent-Vorschläge mit falschen Fakten (z. B. „Daten bleiben in der EU“) wurden verworfen.

## Grenzen

- **Rechtstexte** (Datenschutz, Nutzungsbedingungen, Impressum, Einwilligungen) wurden gelesen, aber nur mit REVIEW markiert. Sie brauchen eine eigene rechtliche Prüfung.
- **KI-generierte Inhalte** (Lernseiten, Übungen, Tutor-Antworten, Podcasts) sind nicht Teil des Audits, nur die festen Texte und Prompts rund um sie.
- **Englische Fassung** nicht geprüft. Jede umgesetzte Änderung braucht auch den `en`-Text.
- **Sacré-Coeur-Installation** (Zweig `sacre-coeur`) nicht geprüft, nur `main`.
- **Nicht zugänglich:** echte Zahlungsabläufe (Bezahlen ist aus), echte Mails im Postfach (nur Vorlagen im Code), Google-Login, Zustände mit echten KI-Antworten. Der Startphase-Stand in Produktion wurde nicht eingesehen; im Code steht 31.8.2027, auf der Website 30.1.2027.
- **Wortzahlen nachher** zählen nur Löschungen und wörtlich festgelegte Ersatztexte. Die echte Reduktion wird größer.

## Anhang

- [anhang/aenderungsliste.json](anhang/aenderungsliste.json): Änderungsliste maschinenlesbar
- [anhang/rollen/](anhang/rollen/): Berichte und Rohfunde (JSONL) aller zwölf Prüfungen
- [anhang/diskussion/](anhang/diskussion/): Kritik der Rollen aneinander
- [anhang/chefredaktion/](anhang/chefredaktion/): Regeln und alle Einzelentscheidungen
- [anhang/auftrag-an-agents.md](anhang/auftrag-an-agents.md): gemeinsamer Auftrag an alle Rollen
