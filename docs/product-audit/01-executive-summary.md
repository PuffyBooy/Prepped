# 01 · Executive Summary

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

---

## Urteil in drei Sätzen

1. **Prepped kann viel, aber der wichtigste Weg funktioniert für neue Nutzer:innen nicht:** Das erste eigene Foto scheitert an der KI-Einwilligung, und der erste Abend in der App führt weg vom eigenen Stoff. Das haben 8 von 9 Fachleuten unabhängig gefunden, und der Code bestätigt es ([Diskussion 2.1](anhang/expertendiskussion.md)).
2. **„Lernen mit dem eigenen Stoff“ ist 2026 kein Alleinstellungsmerkmal mehr.** Unterscheiden kann sich Prepped nur dort, wo Prüfungstermin, Klasse, Lehrkraft und österreichisches Prüfungsformat zusammenkommen. Genau diese Teile sind gebaut, aber unter 94 Funktionsschaltern versteckt ([CEO §0](anhang/09-ceo-wettbewerb.md), [CPO §0](anhang/01-cpo.md)).
3. **In den 12 Tagen seit dem letzten Audit ist die Produktqualität insgesamt nicht besser geworden.** Es sind 49 neue Schalter dazugekommen. Die nächsten sechs Wochen sollten deshalb Reparatur, Messung und einer Preisentscheidung gehören, nicht neuen Funktionen.

## Gesamtnote: 4,3 / 10 (gewichtet)

| Dimension | Note | Gewicht |
|---|---|---|
| Produkt | 4,0 | 20 % |
| Wettbewerbsposition | 3,5 | 20 % |
| Onboarding | 3,5 | 15 % |
| Lernwirkung | 5,5 | 15 % |
| UX | 4,5 | 10 % |
| Conversion | 4,0 | 10 % |
| Design | 5,5 | 5 % |
| Texte | 5,5 | 5 % |
| **Gewichtet** | **4,25 → 4,3** | ungewichtet 4,5 |

**Warum diese Gewichte:** Produkt und Position entscheiden, ob Prepped überhaupt einen Grund hat, zu existieren. Onboarding und Lernwirkung entscheiden, ob ein Schüler bleibt und ob es ihm etwas bringt. Design und Texte wirken über die anderen Dimensionen und würden sonst doppelt zählen. Herleitung und Dissens stehen in [Kapitel 2](02-gesamtbewertung.md).

**Wie belastbar die Note ist:** Sie beruht auf Code, einem Rundgang mit Mock-KI und einer Schüler-Simulation. Vier der acht Dimensionsnoten hat der Moderator gesetzt, weil die Fachleute keine Gesamtnote vergeben haben. Diese vier sind weicher als die anderen.

## Was sich seit dem 4.12.2026 getan hat

| | Was | Beleg |
|---|---|---|
| **Besser** | Schüler:innen bauen selbst Lernseiten, ohne Freigabe. Die Sackgasse „Fotos gehen an den Admin“ ist im Hauptweg geschlossen. | [CPO §1](anhang/01-cpo.md), `lib/selbst-bauen.ts:20–31` |
| **Besser** | Geführter Ersteinstieg „Deine erste Seite“. Schritte 3–5 sind mit 7,6/10 die am besten bewerteten Bildschirme der App. | [UX §3](anhang/02-ux-research.md) |
| **Besser** | Elternzustimmung unter 14 gilt jetzt für alle, nicht nur für Tester. | `lib/schalter.ts:94–97`, [CEO §16](anhang/09-ceo-wettbewerb.md) |
| **Besser** | Fehlerheft mit Leitner-Stufen 1/3/7/14, Kurz-Revanche und „Erklär's mir zurück“: ein echter lernwissenschaftlicher Fortschritt | [LERN](anhang/07-lernpsychologie.md) |
| **Besser** | Es gibt jetzt eine Messbasis: PostHog EU, Trichter, UTM. | [GRW](anhang/05-growth.md) |
| **Schlechter** | Die Zahl der Funktionsschalter ist von 45 auf 94 gestiegen, 120 Seiten haben jetzt 30 Menüziele. | [CPO §1–2](anhang/01-cpo.md) |
| **Schlechter** | Design ist von 6,0 auf 5,5 gefallen: Website und App sprechen zwei Designsprachen, der Fokusring hat weiter nur 1,48:1. | [DES](anhang/04-design.md) |
| **Schlechter** | Die Wettbewerbslage ist schärfer: Knowunity hat einen Lernplan zum Prüfungsdatum, Gemini Study Notebooks gibt es seit 10/2026 im EWR gratis über Schulkonten, und die Frist für den Marktplatz Lernapps 2026/27 ist verpasst. | [CEO §1, §16](anhang/09-ceo-wettbewerb.md) |
| **Unverändert offen** | Keine Erinnerungen für eigene Prüfungen, Checkliste nur im Browser, keine KI-Evals, „Mia aus deiner Klasse“ als KI, kein Funnel für den Kernablauf | [GRW-03](anhang/05-growth.md), [CPO-06](anhang/01-cpo.md), [LERN-20](anhang/07-lernpsychologie.md), [UXW-12](anhang/06-ux-writing.md) |

Vergleichbar sind nur sechs Dimensionen. Ihr Mittel lag am 4.12. bei 4,58 und liegt heute bei 4,50. Die alte Gesamtnote 4,69 enthielt Technikbereiche, die diesmal nicht geprüft wurden.

## Die 5 Dinge, die Alex diese Woche tun sollte

[Empfehlung] Ausgewählt aus den zehn P0-Punkten des Gremiums. Kriterium: kleiner Aufwand (S), große Wirkung, kein neuer Code-Bereich.

| # | Was | Warum | Quelle |
|---|---|---|---|
| 1 | **KI-Einwilligung in den Assistenten „Deine erste Seite“ vor den Upload ziehen.** Jede Meldung „Bitte stimme zuerst im Tutor …“ bekommt einen Link mit Rücksprung. Der Assistent merkt sich Fach und Fotos. | Heute scheitert jede neue Person ab 14 am ersten Foto (403). 8 von 9 Berichten. | P0-1, P0-2; `app/api/material/hochladen/route.ts`, `app/erste-seite/Assistent.tsx` |
| 2 | **Alle falschen Versprechen streichen:** „Was du nicht kannst, kommt öfter“ und „Nochmal / Kann ich“ bei Lernkarten, Gratis-„Übungen“, „ca. 3 Minuten“, Tutor „nicht aus dem Internet“, „Mia“ als Mitschülerin | Reine Textarbeit. Jeder dieser Sätze kostet Vertrauen bei Eltern und Schulen. | P0-3; `app/landing-texte.ts:132, 214`, `app/erste-seite/texte.ts:14` |
| 3 | **„Heute“ für Neue auf eine Aufgabe reduzieren:** „Lernseite aus deinem Heft“ zuerst, „Klasse beitreten“ nach hinten, „Mitschrift hochladen“ zeigt auf `/hochladen`. Nach dem ersten Bau zeigt Heute: „Deine Seite ist fertig.“ | Der Aha-Moment verpufft heute. Neue landen bei „Klasse beitreten“ oder in einer Sackgasse. | P0-4, P0-5; `components/ErsteSchritte.tsx:25–26`, `lib/start.ts` |
| 4 | **Demo-Knopf „+ Hochladen“ ausblenden** (statt 404), **Cookie-Hinweis als schmale Leiste unten**, **Erinnerungen 7/3/1 auch für eigene Prüfungen** | Drei kleine Fixes an drei Stellen, an denen Nutzer heute abspringen oder nicht zurückkommen | P0-7, P1-4, P0-8; `components/CookieBanner.tsx`, `lib/erinnerungen.ts:189–193` |
| 5 | **Entscheidung zur Startphase vorbereiten** (Frist 15.1.2027) und **Funnel-Ereignisse** für `erste-seite`, Upload-Fehler, Bau und erste Frage einbauen | Am 30.1. werden Übungen und Probetests für neue Gratis-Nutzer Plus, und Plus ist nicht kaufbar. Ohne Messung lässt sich im Februar nichts davon überprüfen. | P0-9, P0-10 |

## Strategische Empfehlung

**Prüfung im Zentrum, Einzelweg repariert, Klasse als Pilot** ([Diskussion 7.2](anhang/expertendiskussion.md)):

- **Produkt:** Zentrales Objekt ist die Prüfung, egal ob sie von Lehrkraft, Klasse oder dir selbst kommt. Der Ablauf heißt Termin → Stoff → Üben → Probetest → Rückblick.
- **Zielgruppe:** Oberstufe ab 14. Unter 14 nur über Schulen.
- **Reihenfolge:** Bis Ende Jänner werden Einzelaktivierung und Messung repariert. Danach folgt ein Klassenpilot mit vorher festgelegten Schwellen, etwa „≥ 40 % einer Klasse lernen an ≥ 3 Tagen vor der Schularbeit“ [Hypothese]. Er läuft bis Ende April.
- **Umfang:** Feature-Freeze mit der Regel „1 neu = 1 raus“. Spezialwerkzeuge werden verborgen, nicht gelöscht.
- **Geld:** Bis 15.1. entscheiden. Die Startphase endet nicht hart, und für eine kleine Gruppe startet ein Bezahltest mit Pässen.
- **Positionierung:** Die Headline „Schularbeit am Freitag? Passt.“ bleibt, die Unterzeile stellt den Termin vor den Stoff. Die Formel „Dein Stoff. Deine Übungen. Deine Prüfungsvorbereitung.“ wird **nicht** übernommen ([Kapitel 5](05-positionierung-usp.md)).

**Gegenstimmen, die sichtbar bleiben:**
- **CEO:** zu vorsichtig. Wer die Klasse erst nach der Reparatur angeht, verliert die Schularbeits-Saison Februar/März. „Klasse ohne Lehrkraft“ (CEO-05) gehört parallel in den Jänner.
- **UX und Schüler-Simulation:** Auch im Pilot dürfen Neue ohne Klasse nicht in einer Schul-App landen.
- **Growth:** Der Pilot ist wertlos, solange ein Schulbezug die Messung beendet (`hatSchulbezug`, GRW-10).
- **Lernwissenschaft:** Lernkarten-Wiederholung und Evals sind P0, nicht P1. „Bis zur Schularbeit sitzt's“ darf erst auf die Website, wenn das stimmt.
- **Schüler-Simulation:** Ohne „Foto testen ohne Konto“ bleibt ChatGPT der schnellere Einstieg.

## Was dieser Audit NICHT prüfen konnte

- **KI-Qualität:** Die KI lief im Rundgang als Mock. Ob Lernseiten, Übungen und Lösungen zum Heft passen und richtig sind, ist **nicht beobachtet**. Es gibt nur Schlüsse aus den Prompts im Code.
- **Echte Nutzer:innen:** Es gab keinen Nutzertest. Die Schüler-Perspektive ist eine **Simulation** (Persona Jonas, 16, HTL). „Steigt aus“ heißt dort „begründete Vermutung“.
- **Daten:** Es gibt keine Nutzungs-, Conversion-, Zahlungs- oder KI-Kostendaten. Alle Zeitangaben wie „7–13 Minuten bis zur ersten Frage“ sind Schätzungen. Gemessen sind nur Klickzahlen, Seitenhöhen und Ladezeiten.
- **Produktion:** Geprüft wurde eine lokale Instanz mit demselben Code und denselben Schaltern. Das Startphase-Datum 31.8.2027 dort ist ein Testartefakt. Live gilt der 30.1.2027.
- **Nicht im Umfang:** Technik, Sicherheit, Performance und Recht. Diese Bereiche waren am 4.12. dabei, diesmal nicht. Die Rechtslage unter 14 und die Rechtsform für den Marktplatz sind offene Lücken.
