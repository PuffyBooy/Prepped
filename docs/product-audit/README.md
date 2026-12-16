# Product Audit Prepped · 16.12.2026

Kritische Produkt-, UX-, UI-, Onboarding-, Conversion- und Kommunikationsanalyse von [prepped.at](https://prepped.at).
Nur Analyse: Am Produktcode wurde nichts geändert.

**Ergebnis in einem Satz:** 4,3 / 10 (gewichtet). Prepped kann viel, aber der wichtigste Weg – erstes eigenes Foto bis zur ersten beantworteten Frage – scheitert für neue Nutzer:innen ab 14 an der KI-Einwilligung, und „Lernen mit dem eigenen Stoff“ ist 2026 kein Alleinstellungsmerkmal mehr. → [Executive Summary](01-executive-summary.md)

**Vorher/Nachher als Design:** [Prepped Audit: Vorher und Nachher](https://claude.ai/artifact/H8g1KwLCTqu93UQ2BTuyN6) (privat, nur für Alex)

## Kapitel

| # | Kapitel | Inhalt |
|---|---|---|
| 1 | [Executive Summary](01-executive-summary.md) | Urteil, Note, 5 Dinge für diese Woche, Strategie, Grenzen |
| 2 | [Gesamtbewertung](02-gesamtbewertung.md) | Noten je Dimension, Gewichtung, Vergleich 4.12. |
| 3 | [Die zehn größten Probleme](03-top-10-probleme.md) | mit Belegen und wer sie unabhängig fand |
| 4 | [Die zehn größten Stärken](04-top-10-staerken.md) | und wie man sie besser nutzt |
| 5 | [Positionierung und USP](05-positionierung-usp.md) | 12 USP-Fragen, Funktionsprüfung, Alternativen zu „Dein Stoff …“ |
| 6 | [Die ersten 60 Sekunden](06-erste-60-sekunden.md) | Landingpage und nach Registrierung, je Zeitfenster, 7 Hypothesen, 8 Szenarien |
| 7 | [Seiten-Audit](07-seiten-audit.md) | Sitemap, 62 Seiten/Zustände × 10 Kriterien, KEEP…ADD |
| 8 | [UI- und Designanalyse](08-ui-design-analyse.md) | Identität, Designsystem, Tokens, Barrierefreiheit |
| 9 | [Text-Audit](09-text-audit.md) | Glossar, 207 Texte mit Neufassung, Tonalität |
| 10 | [Wettbewerbsanalyse](10-wettbewerbsanalyse.md) | Matrix, Table Stakes, Differenzierung, Preise, Marktplatz Lernapps |
| 11 | [Informationsarchitektur](11-informationsarchitektur.md) | neue Navigation, Progressive Disclosure |
| 12 | [Onboarding-Flow](12-onboarding-flow.md) | Varianten A–D mit Screens, Texten, Wireframes, Empfehlung |
| 13 | [Landingpage-Konzepte](13-landingpage-konzepte.md) | 5 Konzepte, Bewertung, Markenbasis |
| 14 | [Designvorschläge und Wireframes](14-designvorschlaege-wireframes.md) | Ist-Screenshot ↔ Vorschlag |
| 15 | [Umsetzungsroadmap](15-umsetzungsroadmap.md) | 84 Maßnahmen PA-001 … (10 × P0), Phasen, Löschen/Vereinfachen/Behalten/Neu/Nicht bauen |
| 16 | [Offene Fragen und Nutzertests](16-offene-fragen-nutzertests.md) | Entscheidungen für Alex, Dissens, Testpläne |
| 17 | [KPIs, Tracking, A/B-Tests](17-kpis-tracking-ab-tests.md) | Events, Aktivierungsmetrik, 5 A/B-Tests |

## Anhang: die unabhängigen Analysen

Jede Fachperspektive hat zuerst allein gearbeitet; danach hat ein CPO die Diskussion moderiert, ohne Konsens zu erzwingen.

| Datei | Perspektive |
|---|---|
| [anhang/01-cpo.md](anhang/01-cpo.md) | Chief Product Officer |
| [anhang/02-ux-research.md](anhang/02-ux-research.md) | Senior UX Researcher (inkl. Seitenbewertung) |
| [anhang/03-onboarding.md](anhang/03-onboarding.md) | Onboarding & Activation |
| [anhang/04-design.md](anhang/04-design.md) | Creative Director & UI |
| [anhang/05-growth.md](anhang/05-growth.md) | Conversion & Growth |
| [anhang/06-ux-writing.md](anhang/06-ux-writing.md) | UX Writing & Brand |
| [anhang/07-lernpsychologie.md](anhang/07-lernpsychologie.md) | Lernpsychologie & EdTech |
| [anhang/08-schueler-simulation.md](anhang/08-schueler-simulation.md) | Kritischer Schüler, 16 – **Simulation, kein Nutzertest** |
| [anhang/09-ceo-wettbewerb.md](anhang/09-ceo-wettbewerb.md) | CEO & Wettbewerb |
| [anhang/10-landingpage-konzepte.md](anhang/10-landingpage-konzepte.md) | Creative Director Landingpage |
| [anhang/expertendiskussion.md](anhang/expertendiskussion.md) | Moderierte Diskussion, Zielkonflikte, Dissens |
| [anhang/rundgang.md](anhang/rundgang.md) | Rundgang durch 8 Szenarien, Schritt für Schritt, alle UI-Texte |
| [anhang/wettbewerb.md](anhang/wettbewerb.md) | Wettbewerbsrecherche mit Quellen |

## Wie geprüft wurde

- **Öffentliche Website:** live auf prepped.at am 16.12.2026, Desktop 1440×900 und iPhone 13, 21 Seiten, Ladezeiten gemessen.
- **Angemeldeter Bereich:** lokale Instanz mit dem Code von `main` (Stand Merge #173) und denselben Funktionsschaltern wie in Produktion (alles an außer Bezahlen), Testkonten und synthetische Testmaterialien (3 Bio-Heftfotos, 10-seitiges PDF, unleserliches Foto).
- **KI:** im Rundgang ein Test-Server statt Claude. Die Qualität generierter Inhalte ist deshalb **nicht beobachtet**, nur aus den Prompts im Code abgeleitet.
- **Kein echter Nutzertest, keine Nutzungsdaten.** Zahlen zu Conversion oder Verhalten sind nirgends erfunden; Zeiten sind als gemessen oder geschätzt gekennzeichnet.
- **Bilder:** eine Auswahl in [bilder/](bilder/); alle rund 480 Screenshots liegen im Projektordner unter `product-audit/shots/`. Das runde „N“ unten links in App-Screenshots ist das Next.js-Entwicklerwerkzeug der Testinstanz.
- Vergleich mit dem Audit vom 4.12.2026 (4,69/10, damals inkl. Technik): in den 6 vergleichbaren Bereichen 4,58 → 4,50.
