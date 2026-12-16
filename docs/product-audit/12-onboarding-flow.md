# 12 · Onboarding-Flow: vier Varianten und eine Empfehlung

Teil des Product Audits Prepped, Stand 16.12.2026
Zurück zur [Übersicht](README.md)

Grundlage: [ONB-Bericht §2–§9](anhang/03-onboarding.md), [Expertendiskussion Runde 2e/2f, 3.2, 3.3, 7.1](anhang/expertendiskussion.md), [UX-Bericht §7](anhang/02-ux-research.md), [GRW-Bericht §5, §11](anhang/05-growth.md), [SCH-Simulation §9–§11](anhang/08-schueler-simulation.md), [rundgang.md §2, §5](anhang/rundgang.md).

**Lesehilfe.** [Beobachtung] = im Rundgang gesehen, gemessen oder im Code gelesen. [Annahme] = abgeleitet, nicht beobachtet. [Empfehlung] = Vorschlag. **[gem.]** = gemessen, **[gesch.]** = geschätzt. Die KI lief im Rundgang als Mock. Alle KI-Wartezeiten unten sind deshalb Schätzungen aus dem Code, keine Produktionswerte. Es gab keinen Nutzertest. Aussagen von „Jonas“ stammen aus der Schüler-**Simulation**.

---

## Das Wichtigste in fünf Punkten

1. **Heute ist der Hauptweg kaputt.** [Beobachtung] Der Assistent „Deine erste Seite“ holt die KI-Einwilligung erst in Schritt 3 ein. Der Upload in Schritt 2 verlangt sie aber schon und liefert 403 (`app/api/material/hochladen/route.ts:29–30`, `lib/selbst-bauen.ts:59–60`, `app/erste-seite/Assistent.tsx:351–360`). Bild: `s1-12-erste-seite-upload-fehler-ki-zustimmung.png`. 8 von 9 Fachberichten haben das gefunden. Jede Variante unten setzt die Reparatur voraus.
2. **Erste beantwortete Frage aus dem eigenen Stoff heute: 29 Klicks [gem.] und 7–13 Minuten [gesch.], nicht garantiert.** Ohne den Einwilligungs-Umweg wären es 19 Klicks [gesch.].
3. **Vier Varianten im Vergleich:** A (radikal einfach), B (Foto ohne Konto), C (zuerst das Lernziel), D (zuerst abfragen, dann bauen). D bringt die erste eigene Frage laut ONB in 60–110 s mit 7 Klicks [gesch.].
4. **Empfehlung der Diskussion:** Variante **D auf Basis von A, mit dem Termin-Teil aus C**. Reihenfolge: erst die P0-Reparaturen (damit läuft A schon ohne D, 8–10 Klicks, 5–9 min [gesch.]), dann D als Experiment, und zwar nur mit den drei Bedingungen von LERN (Wörtlich-Regel, Melden-Knopf, Eval-Stichprobe).
5. **B kommt vorerst nicht.** Anonyme Uploads Minderjähriger an einen US-Anbieter sind für ein Ein-Personen-Projekt nicht tragbar. Die Simulation hält B trotzdem für den besseren Einstieg. Das ist offener Dissens.

---

## 12.1 Ausgangslage: der Ist-Weg

### Gemessene und geschätzte Eckwerte

| Messgröße | Wert | Art | Beleg |
|---|---|---|---|
| Klicks bis zur ersten beantworteten Frage (Szenario 1) | 29, davon 10 Umweg über den Tutor | [gem.] | rundgang.md §2.3; [ONB §4.1](anhang/03-onboarding.md) |
| Klicks ohne Umweg | 19 | [gesch.] | ONB §4.1 |
| Texteingaben vor dem ersten Inhalt | 12 (5 Felder, 6 Ziffern, 1 Datum) | [gem.] | ONB §4.1 |
| Für den ersten Nutzen nötige Registrierungsangaben | 2 von 10 (E-Mail, Alter) | Bewertung | ONB §4.3 |
| Time to First Success (erste selbst beantwortete Frage aus eigenem Stoff) | 7–13 min, nicht garantiert | [gesch.] | ONB §4.2 |
| Versprechen im Willkommensfenster | „ca. 3 Minuten“ | [Beobachtung] | `app/erste-seite/texte.ts:14` |
| Seitenbau gleichzeitig | plattformweit 1 Job `stoff_bau` | [Beobachtung] | `lib/jobs.ts` `JOB_ARTEN.stoff_bau` |
| Modell für Plan und Seiten | `claude-opus-5-5`, ≈ 15 000–25 000 Ausgabe-Token je Seite | [Beobachtung] | `lib/stoff-bau.ts:176–196`, `:870` |
| Erste Seite fertig | 3,5–10 min, Mittel ≈ 5–6 min | [gesch.] | ONB §4.4 |
| Quiz in der Stoff-Vorlage | nicht verlangt | [Beobachtung] | `lib/ki-bau.ts:108–112` |
| Gratis-Seitenarten nach der Startphase | nur „stoff“ und „lernkarten“ | [Beobachtung] | `lib/stoff-bau.ts:121` |
| KI-Fehler sichtbar nach | 6 min 40 s | [gem.] | rundgang.md §8.2, `s7-04-generierung-fehlgeschlagen.png` |

### Die Abbruchstellen im Ist-Weg (Simulation, nicht beobachtet)

| Moment | Wo | Screenshot | Risiko laut Simulation |
|---|---|---|---|
| 4 | Registrierung 2/3, Statistik-Pflichthaken | `s1-05-registrieren-schritt2.png` | hoch |
| 8 | Fach wählen: nur 4 Fächer | `s1-10-erste-seite-fach.png` | mittel |
| 9 | Fotos hochladen → „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ | `s1-12-…png` | **sehr hoch** |
| 10 | Zurück auf Heute: Assistent startet bei „1 von 5“ | `s1-15-heute-nach-zustimmung.png` | hoch |
| 14 | Heute nach der ersten Seite: „Noch nichts angefangen“, 0 % | `s1-25-heute-nach-erster-seite.png` | mittel |
| 15 | Tour mit 13 Schritten ohne Hochladen | `s4-tour-01…13-handy.png` | mittel |

Quelle: [SCH §9](anhang/08-schueler-simulation.md). Die Simulation zeigt nichts Neues, aber dass diese Stellen nacheinander im selben Weg liegen (Diskussion Runde 2.1).

### Ist-Ablauf in einer Zeile

Landing → Cookies → Registrierung 1/3 (5 Felder) → 2/3 (Alter, Statistik-Haken, 3 Schul-/Code-Felder) → 3/3 (Mail-Code) → Heute + Willkommensfenster → Fach → Haken + Fotos → **403** → Tutor → Einwilligung → Heute → Fenster erneut → Fach erneut → Fotos erneut → Wofür/Datum → Bau (Minuten) → Fertig → Lernseite → Kurz-Check (falls die KI einen gebaut hat).

---

## 12.2 Regeln, die für alle Varianten gelten

Aus der Diskussion (Runde 3.2, 3.3) und dem ONB-Bericht (§5):

| Regel | Quelle |
|---|---|
| Die KI-Einwilligung wird **einmal im Ablauf vor dem ersten Upload** eingeholt, nicht „im Tutor“. Volltext aufklappbar und identisch mit dem Tutor-Text, gespeichert über `kiEinwilligungErteilen` (`lib/einwilligung.ts`). | P0-1; ONB §5 |
| Ein Konto ist Pflicht vor jedem eigenen Upload (gilt nicht für Variante B, die deshalb zurückgestellt ist). | Diskussion 3.3 |
| Registrierung: E-Mail und Passwort oder Google. Google-Login oben für alle ab 14. Apple vorerst nicht. | Diskussion 3.3, 4.7; SCH-08; CEO-12 |
| Individualisiert wird im Assistenten, nicht in der Registrierung. | Diskussion 3.2 |
| Die Mailbestätigung darf nach dem ersten Erfolg kommen, aber nur mit Grenzen: bis zur Bestätigung 1 Blitz-Check und 1 Bau, damit Wegwerf-Adressen keine KI-Kosten verursachen. | ONB §4.8; Diskussion 3.3 |
| Unter 14: kein B2C-Ausbau. Repariert wird nur, dass der Weg nicht in einem 404 endet und ehrlich sagt, dass Eltern zustimmen müssen. | Diskussion 3.3; ONB-20, UX-20, GRW-18 |
| Erklärt wird nur, was rechtlich nötig ist oder einen Fehler auflöst. | Diskussion 3.7 |
| Ohne Messung (P0-10) ist keine Variante bewertbar. | Diskussion Schluss |

**Offene Lücke:** Wie das Recht für Minderjährige genau aussieht (KI-Übermittlung in die USA, Einwilligung ab 14, Elternzustimmung), hat kein Bericht geprüft. ONB weist zusätzlich darauf hin, dass die Kurzfassung im Assistenten heute weder Anthropic noch USA nennt, aber dieselbe Einwilligungsfassung speichert wie der lange Tutor-Text [Annahme: informierte Einwilligung angreifbar, Jurist:in fragen].

---

## 12.3 Variante A – Radikale Einfachheit

**Idee:** Ein Weg, ein Knopf je Screen. Alles, was nicht zur ersten Seite führt, ist bis dahin unsichtbar. Quelle: [ONB §7.1](anhang/03-onboarding.md).

### A1 – Landing-Hero

```
┌──────────────────────────────────┐
│ prepped                 Anmelden │
│                                  │
│ Schularbeit am Freitag?          │
│ Passt.                           │
│                                  │
│ Foto vom Heft rein.              │
│ Fragen zum Üben raus.            │
│                                  │
│ [ 📷 Foto vom Heft machen  → ]   │
│                                  │
│ Gratis. Kein Abo.                │
│ ─────────────────────────────    │
│ (Bühne: Foto → Frage → ✓)        │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Schularbeit am Freitag? Passt.“ |
| Unterzeile | „Foto vom Heft rein. Fragen zum Üben raus.“ |
| Buttons | „📷 Foto vom Heft machen →“ (primär) · Link „Anmelden“ |
| Sichtbar | Logo, Headline, Unterzeile, 1 CTA, Vertrauenszeile „Gratis. Kein Abo.“, Bühne Foto → Frage → ✓ |
| Versteckt | Schulsuche (→ „Für Schulen“), Demo-Link, Startphase-Etikett (→ Preisblock), Handy-Menü hinter Burger |
| Aktion | 1 Klick auf den CTA |
| Übergang | → A2 |
| Klicks kumuliert | 1 |
| Dauer | 10–20 s [gesch.] |

Hinweis zur Unterzeile: Die Diskussion hat entschieden, dass die Unterzeile den **Termin vorn** nennt (Kapitel 13). Für das Onboarding ist nur wichtig, dass es **einen** CTA gibt. „Fragen zum Üben“ ist im Gratis-Plan nur wahr, wenn die erste Seite garantiert Fragen enthält (PA-017 / ONB-06).

### A2 – Konto

```
┌──────────────────────────────────┐
│ ← Zurück                 1 von 3 │
│                                  │
│ Wohin sollen wir deine           │
│ Seiten schicken?                 │
│                                  │
│ [ E-Mail-Adresse            ]    │
│                                  │
│ [        Weiter        → ]       │
│                                  │
│ ── oder ──                       │
│ [ Mit Google weiter ]            │
│ [ Mit Apple weiter  ]            │
│                                  │
│ Schon ein Konto? Anmelden        │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Wohin sollen wir deine Seiten schicken?“ |
| Buttons | „Weiter →“ · „Mit Google weiter“ · („Mit Apple weiter“ – laut Diskussion 4.7 **vorerst nicht**) · Link „Anmelden“ |
| Sichtbar | 1 Feld E-Mail, Fortschritt „1 von 3“ |
| Versteckt | Vorname, Nachname, Benutzername, Passwort, Schule, Schul-Code, Klassen-Code |
| Aktion | E-Mail tippen, „Weiter“ |
| Übergang | → A3 |
| Klicks kumuliert | 2 |
| Dauer | 15–25 s [gesch.] |

Abweichung zur Diskussion: Die Diskussion nennt „E-Mail und Passwort oder Google“ (3.3). ONB will das Passwort ganz weglassen, weil die Anmeldung per Mail-Code schon existiert. Beides ist mit dem Code machbar. [Empfehlung] Passwort optional („Passwort später festlegen“), so wie ONB. Google gehört nach SCH-08 **über** das Formular, nicht darunter.

### A3 – Einverständnis

```
┌──────────────────────────────────┐
│                          2 von 3 │
│ Kurz das Wichtige                │
│                                  │
│ ( ) Ich bin 14 oder älter        │
│ ( ) Ich bin jünger als 14        │
│                                  │
│ Deine Fotos gehen an eine KI     │
│ (Claude von Anthropic, USA).     │
│ Nur Schulstoff, keine Gesichter. │
│ Die KI kann Fehler machen.       │
│ ▸ Alles genau lesen              │
│                                  │
│ [ Einverstanden – los → ]        │
│ Mit „Einverstanden“ akzeptierst  │
│ du Nutzungsbedingungen.          │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Kurz das Wichtige“ |
| Buttons | Auswahl „Ich bin 14 oder älter“ / „Ich bin jünger als 14“ · „Einverstanden – los →“ · Aufklapper „Alles genau lesen“ |
| Sichtbar | Altersfrage, KI-Kurztext mit Anbieter und Land, Hinweis „Nur Schulstoff, keine Gesichter“, Hinweis „Die KI kann Fehler machen“, Nutzungsbedingungen |
| Zusammengelegt | Altersfrage, KI-Einwilligung (Kurz + Volltext), Rechte an den Unterlagen („Ich darf diese Unterlagen hochladen“), Statistik-Hinweis als Link statt Pflicht-Haken |
| Aktion | 2 Klicks |
| Übergang | ≥ 14 → A4 · unter 14 → A3u |
| Klicks kumuliert | 4 |
| Dauer | 10–20 s [gesch.] |

### A3u – Unter 14 (eigener Screen)

ONB beschreibt diesen Screen nur in Worten. Die Skizze setzt diese Worte um [Empfehlung].

```
┌──────────────────────────────────┐
│                                  │
│ Fast geschafft.                  │
│ Deine Eltern müssen kurz         │
│ Ja sagen.                        │
│                                  │
│ Fürs Bauen aus deinen Fotos      │
│ brauchen wir ihr OK.             │
│                                  │
│ [ An Mama/Papa schicken → ]      │  ← Teilen-Menü (WhatsApp, Nachricht)
│   Mail-Adresse eintippen         │
│                                  │
│ Bis dahin geht ohne KI:          │
│ ▸ Lernkarten selbst schreiben    │
│ ▸ Fächer ansehen                 │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Fast geschafft. Deine Eltern müssen kurz Ja sagen.“ |
| Buttons | „An Mama/Papa schicken“ (Teilen-Menü) · Link „Mail-Adresse eintippen“ |
| Sichtbar | Grund in einem Satz, benannter Weg ohne KI |
| Versteckt | Upload, Assistent, alles mit KI |
| Danach | Heute zeigt ganz oben den Status „Warte auf Eltern“ (ONB §5) |
| Heute stattdessen | Eltern-Mail optional, kein Willkommensfenster, `/erste-seite` = 404, `/hochladen` sichtbar, baut aber nicht (rundgang.md §2.2, `s1-31-heute-unter14.png`, `s1-32-erste-seite-unter14.png`, `s1-34-hochladen-unter14.png`) |

Die Diskussion begrenzt das bewusst: kein Ausbau für unter 14 im B2C, nur kein 404 und ein ehrlicher Weg (P1-25). Ob „An Mama/Papa“ als Text passt, ist nicht geprüft. Neutral wäre „An deine Eltern schicken“ [Empfehlung].

### A4 – Kamera / Upload

```
┌──────────────────────────────────┐
│                          3 von 3 │
│ Foto vom Heft                    │
│ 1–3 Seiten, gerade und hell.     │
│                                  │
│ ┌──────────────────────────────┐ │
│ │         [ Kamera ]           │ │
│ └──────────────────────────────┘ │
│ ✓ IMG_1.jpg   ✓ IMG_2.jpg        │
│                                  │
│ [ Fertig – Seite bauen → ]       │
│ Aus Datei · Text einfügen        │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Foto vom Heft“ |
| Hilfetext | „1–3 Seiten, gerade und hell.“ |
| Buttons | „Kamera“ · „Fertig – Seite bauen →“ · Links „Aus Datei“, „Text einfügen“ |
| Sichtbar | Kamera-Bereich, Liste der aufgenommenen Fotos |
| Versteckt | Fach (die KI erkennt es), „Wofür?“, Hinweis an die KI, „Ohne Rückfragen“ |
| Aktion | 2–4 Klicks je nach Fotoanzahl |
| Übergang | → A5 (Bau startet) |
| Klicks kumuliert | 6–8 |
| Dauer | 15–30 s [gesch.] |

### A5 – Bau und erste Seite

```
┌──────────────────────────────────┐
│ Deine Seite entsteht …           │
│ ✓ Stoff gelesen: Biologie, Zelle │
│ ◌ Seite schreiben (≈ 4 min)      │
│                                  │
│ Wann ist die Prüfung? (freiwillig)│
│ [Test][Schularbeit][Keine]  [Datum]│
│                                  │
│ Wir schicken dir eine Mail,      │
│ wenn sie fertig ist.             │
│ [ Zu meiner Startseite ]         │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Deine Seite entsteht …“ |
| Buttons | „Test“ · „Schularbeit“ · „Keine“ · „Datum“ · „Zu meiner Startseite“ |
| Sichtbar | Fortschritt mit erkanntem Fach und Thema, freiwillige Prüfungsfrage, Hinweis auf Mail |
| Aktion | optional Termin wählen; warten oder zur Startseite |
| Übergang | Seite fertig → Mail „Deine Seite ist fertig“ (gibt es heute nicht, ONB-21) und Heute-Karte mit Link (PA-004) → Lernseite → Kurz-Check |
| Klicks kumuliert | bis Bau 6–8; bis zur ersten Frage + Seite öffnen + Antwort = **8–10** |
| Dauer bis erste Frage | **5–9 min** [gesch.] |

Achtung beim Text: „≈ 4 min“ ist eine ONB-Schätzung. Nach P0-3 dürfen Zeitangaben erst erscheinen, wenn sie gemessen sind. [Empfehlung] Bis dahin „Dauert ein paar Minuten – wir sagen dir Bescheid.“ (ONB-04).

### A – Bewertung

| Punkt | Inhalt |
|---|---|
| Erstes Erfolgserlebnis | erst, wenn die Seite fertig ist (Minuten), und nur, wenn die KI eine Frage einbaut (heute nicht verlangt) |
| Vorteile | wenig Bauaufwand, ehrlich, sofort messbar, halbiert die Klicks |
| Nachteile | Wartezeit bleibt; „Erfolg“ erst nach Minuten; ohne Quiz-Pflicht in der Stoff-Vorlage eventuell keine Frage |
| Technische Umsetzbarkeit | `app/Landing.tsx`, `app/landing-texte.ts` (CTA, Schulsuche raus); `app/registrieren/RegistrierenFormular.tsx`, `app/registrieren/aktionen.ts` (Benutzername aus E-Mail ableiten, Name optional, Passwort optional; passwortloser Login existiert); `app/registrieren/bestaetigen` (nach hinten); neue Einverständnis-Komponente über `kiEinwilligungErteilen` (`lib/einwilligung.ts`) bzw. `ersteSeiteKiZustimmen` (`app/erste-seite/aktionen.ts`); `app/erste-seite/Assistent.tsx` (Fach-Standard „KI erkennt“, Einwilligung vor Upload); Quiz-Pflicht in `lib/ki-bau.ts` |
| Aufwand | M |

---

## 12.4 Variante B – Product-Led vor der Registrierung

**Idee:** Foto hochladen **ohne Konto**, Ergebnis sehen, dann speichern = registrieren. Quelle: [ONB §7.2](anhang/03-onboarding.md), Wunsch der Simulation [SCH-05](anhang/08-schueler-simulation.md).

### B1 – Landing

```
┌──────────────────────────────────┐
│ Schularbeit am Freitag? Passt.   │
│                                  │
│ Probier's mit deinem Heft –      │
│ ohne Anmeldung.                  │
│                                  │
│ ( ) Ich bin 14 oder älter        │
│ [ 📷 Foto hochladen → ]          │
│ Deine Fotos gehen an eine KI     │
│ (Anthropic, USA). ▸ Mehr         │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Schularbeit am Freitag? Passt.“ |
| Unterzeile | „Probier's mit deinem Heft – ohne Anmeldung.“ |
| Buttons | Auswahl „Ich bin 14 oder älter“ · „📷 Foto hochladen →“ · Aufklapper „Mehr“ |
| Sichtbar | Altersfrage und KI-Hinweis **vor** dem Upload (Pflicht, weil die Datei sofort an die KI geht) |
| Versteckt | Registrierung, alle Kontofelder |
| Unter 14 | „Frag deine Eltern“ + Beispiel ohne Upload |
| Klicks kumuliert | 2 |
| Dauer | nicht einzeln geschätzt; gesamt bis erste Frage 40–70 s [gesch.] |

### B2 – Vorschau-Ergebnis (anonym)

```
┌──────────────────────────────────┐
│ Aus deinem Foto: Biologie · Zelle│
│                                  │
│ Frage 1 von 3                    │
│ Was ist die Aufgabe der          │
│ Mitochondrien?                   │
│ [A] Fotosynthese                 │
│ [B] Zellatmung / Energie         │
│ [C] Zellteilung                  │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Aus deinem Foto: [Fach] · [Thema]“ |
| Buttons | Antwortknöpfe A/B/C |
| Sichtbar | 3 Fragen aus dem Foto |
| Aktion | 1 Antwort |
| Klicks kumuliert | **3** bis zur ersten Frage |
| Erstes Erfolgserlebnis | **vor** der Registrierung, ≈ 40–70 s ab Landing [gesch.] |

### B3 – Speichern-Wand

```
┌──────────────────────────────────┐
│ 2 von 3 richtig. 💪              │
│                                  │
│ Soll ich dir daraus eine ganze   │
│ Lernseite + 20 Lernkarten bauen? │
│                                  │
│ [ E-Mail-Adresse            ]    │
│ [ Ja, speichern & bauen → ]      │
│ Ohne Konto ist alles in 1 Std weg│
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Soll ich dir daraus eine ganze Lernseite bauen?“ |
| Buttons | „Ja, speichern & bauen →“ |
| Sichtbar | Ergebnis, 1 E-Mail-Feld, Löschhinweis |
| Klicks kumuliert | 5 bis zum Konto |
| Textregel | „Ich“ spricht laut Tonalitäts-Leitfaden nur der Tutor ([TXT §4](anhang/06-ux-writing.md)). [Empfehlung] „Soll Prepped daraus eine ganze Lernseite bauen?“ |

### B – Bewertung

| Punkt | Inhalt |
|---|---|
| Erstes Erfolgserlebnis | vor dem Konto, am schnellsten von allen Varianten |
| Vorteile | kürzeste Time to Value; Registrierung kommt nach dem Beweis; stärkster Hebel für Besucher aus Social Media [Annahme] |
| Nachteile | anonyme KI-Kosten und Missbrauch (Personenfotos, Nicht-Schulstoff, Massen-Uploads) → Bot-Schutz, IP-/Geräte-Limits nötig; anonyme Uploads Minderjähriger: Einwilligung muss trotzdem dokumentiert werden; sichere Löschung nach Ablauf; unter 14 ohne Eltern geht gar nichts |
| Recht | schwierig, nicht geprüft |
| Technische Umsetzbarkeit | neu: anonyme Sitzung (Muster: Demo-Wegwerfsitzung 2 h, Schalter `demo`), Upload-Route ohne Login (heute verlangt `app/api/material/hochladen/route.ts` Login), Kontingent je IP/Gerät (Rate-Limits existieren), Übernahme ins Konto |
| Aufwand | L, wenig wiederverwendbarer Code |
| Entscheidung | **vorerst nicht** (Diskussion 2f). Ersatz: Demo mit vorgefertigtem Beispielblatt (UX-05, CEO-13) und kurze Registrierung (ONB-08). SCH hält das für einen schwächeren Ersatz (Dissens). |

---

## 12.5 Variante C – Personalisierter Einstieg über das Lernziel

**Idee:** Zuerst „Was steht an?“, dann gezielt Stoff anfordern, dann ein Plan bis zum Termin. Quelle: [ONB §7.3](anhang/03-onboarding.md), passt zu CPO-05 („Wann ist deine nächste Schularbeit?“).

Reihenfolge [Empfehlung, ONB nennt nur „+ Registrierung wie A: +4 Klicks“]: Landing (A1) → Konto (A2) → Einverständnis (A3) → C1 → C2 → Bau → C3.

### C1 – Ziel

```
┌──────────────────────────────────┐
│ Was steht als Nächstes an?       │
│                                  │
│ [ 📝 Schularbeit ]  [ ✏️ Test ]  │
│ [ 🎓 Matura ]   [ 🔁 Wiederholen]│
│                                  │
│ Wann?  [ Morgen ][ diese Woche ] │
│        [ Datum wählen ]          │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Was steht als Nächstes an?“ |
| Buttons | „Schularbeit“ · „Test“ · „Matura“ · „Wiederholen“ · „Morgen“ · „Diese Woche“ · „Datum wählen“ |
| Sichtbar | Art der Prüfung, Zeitpunkt |
| Versteckt | Fach (kommt aus Foto oder Thema) |
| Aktion | 2 Klicks |
| Übergang | → C2 |
| Dauer | 5–10 s [gesch.] |

Datumsfeld: heute zeigt das Prüfungsformular `mm/dd/yyyy` in deutscher Oberfläche (DES-25, `s2-11-pruefung-eintragen.png`). Schnellwahl wie oben behebt das nebenbei.

### C2 – Fach und Stoff

```
┌──────────────────────────────────┐
│ Bio-Test morgen. Was kommt dran? │
│                                  │
│ [ 📷 Heftseiten fotografieren ]  │
│ [ Arbeitsblatt / PDF ]           │
│ [ Ich weiß nur das Thema … ]     │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „[Art] [wann]. Was kommt dran?“ |
| Buttons | „📷 Heftseiten fotografieren“ · „Arbeitsblatt / PDF“ · „Ich weiß nur das Thema …“ |
| Aktion | Foto/Datei → Bau; oder Thema tippen → Übungsset aus Thema (`lib/uebungen.ts`, `/uebungen/neu`) ohne Upload |
| Übergang | → Bau → C3 |
| Hinweis | „Ich weiß nur das Thema“ deckt Szenario 8 (keine Unterlagen) ab, wie es SCH-16 wünscht |

### C3 – Plan

```
┌──────────────────────────────────┐
│ Dein Plan bis morgen             │
│ Heute Abend (25 min)             │
│  ☐ 5 Fragen zu „Zelle“   5 min   │
│  ☐ Lernseite lesen      10 min   │
│  ☐ 20 Lernkarten        10 min   │
│ Morgen früh: Kurz-Wiederholung   │
│ [ Mit Frage 1 anfangen → ]       │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Dein Plan bis [Termin]“ |
| Buttons | „Mit Frage 1 anfangen →“ |
| Sichtbar | Tagesplan mit Minuten (Beispielwerte aus ONB, nicht gemessen) |
| Klicks bis erste Frage | 6–8, plus Registrierung wie A (+4) → **10–12** |
| Dauer bis erste Frage | mit Blitz-Check (D) 1–2 min, sonst 5–9 min [gesch.] |

### C – Bewertung

| Punkt | Inhalt |
|---|---|
| Erstes Erfolgserlebnis | erste Frage im Plan, sobald gebaut ist; ohne D erst nach Minuten |
| Vorteile | trifft das reale Motiv („Test morgen“); füllt Countdown, Checkliste, Lernplan und Erinnerungen 7/3/1 sofort → stärkste Wiederkehr-Mechanik; nutzt den eigentlichen Unterschied (Schularbeits-Kontext) |
| Nachteile | zwei Screens Fragen vor dem Nutzen; Matura und „Wiederholen“ brauchen andere Wege; Lernplan gibt es heute nur bei eingetragener Prüfung mit Themen (`/uebungen/dranbleiben`) |
| Voraussetzung | Erinnerungen müssen für **eigene** Prüfungen funktionieren (heute nur Kurs-Prüfungen, `lib/erinnerungen.ts:189–193`, GRW-03). Sonst verspricht C einen Rückholmechanismus, den es nicht gibt. |
| Bugs vorher | Prüfung ohne Fach bricht ab, Fächerliste ohne Geschichte (rundgang.md §3 #10–13, `s2-12a-pruefung-ohne-fach.png`) |
| Technische Umsetzbarkeit | vorhanden: Wofür-Schritt + Datum im Assistenten (`app/erste-seite/Assistent.tsx`, `pruefungNeu`), `/pruefungen/eintragen`, Lernplan `/uebungen/dranbleiben`, „Dein Plan für 25 Minuten“ (`lib/start.ts`). Neu: Ziel-Screen vor dem Assistenten, Plan-Screen nach dem Bau |
| Aufwand | M |

---

## 12.6 Variante D – „Erst abfragen, dann bauen“ (Blitz-Check)

**Idee:** Die Reihenfolge umdrehen. Statt „Seite bauen → lesen → irgendwann üben“ kommt **zuerst ein schneller Selbsttest aus dem eigenen Foto**: 3 Fragen, kleines schnelles Modell, Ziel unter 20 s. Was falsch ist, bestimmt den Schwerpunkt der großen Seite, die im Hintergrund weiterbaut. Lernpsychologisch ist das Abrufen vor dem Lesen (Testeffekt). Quelle: [ONB §7.4](anhang/03-onboarding.md). Kein Wettbewerber in `research/wettbewerb.md` positioniert „zuerst abgefragt werden“ als Einstieg [Beobachtung: dort nicht genannt].

### D1 – Landing

```
┌──────────────────────────────────┐
│ Schularbeit am Freitag? Passt.   │
│                                  │
│ Foto vom Heft. 3 Fragen in       │
│ 20 Sekunden. Dann weißt du,      │
│ was noch fehlt.                  │
│                                  │
│ [ 📷 Mich abfragen → ]           │
│ Gratis · ab 14 · Kein Abo        │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Schularbeit am Freitag? Passt.“ |
| Unterzeile | „Foto vom Heft. 3 Fragen in 20 Sekunden. Dann weißt du, was noch fehlt.“ |
| Buttons | „📷 Mich abfragen →“ |
| Sichtbar | Vertrauenszeile „Gratis · ab 14 · Kein Abo“ |
| Versteckt | Schulsuche, Demo-Link (wie A1) |
| Darunter | „Probier's gleich“ als Beispiel mit Fach-Chips – laut Diskussion fällt es aber weg, sobald D läuft („1 neu = 1 raus“, ONB-15) |
| Klicks kumuliert | 1 |

Wahrheitsregel: „20 Sekunden“ darf erst auf die Seite, wenn es gemessen ist (P0-3). Bis dahin [Empfehlung] „Foto vom Heft. 3 Fragen daraus. Dann weißt du, was noch fehlt.“

### D2 – Konto = A2 · D3 – Einverständnis = A3

Gleich wie oben. Klicks kumuliert nach D3: 4.

### D4 – Foto

```
┌──────────────────────────────────┐
│ Foto von dem, was drankommt      │
│ [        Kamera        ]         │
│ ✓ 1 Foto                         │
│ [ Abfragen → ]  + noch ein Foto  │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „Foto von dem, was drankommt“ |
| Buttons | „Kamera“ · „Abfragen →“ · Link „+ noch ein Foto“ |
| Versteckt | Fach, Wofür, Hinweis an die KI |
| Aktion | 2 Klicks (Kamera, Abfragen) |
| Klicks kumuliert | 6 |
| Dauer | 15–25 s [gesch., aus ONB §4.8] |

Handy: iOS fragt bei Dateiwahl „Foto aufnehmen / Mediathek / Datei“. ONB empfiehlt, die Kamera direkt anzubieten (`capture`-Hinweis).

### D5 – Blitz-Check

```
┌──────────────────────────────────┐
│ Bio · Zelle (aus deinem Foto)  1/3│
│                                  │
│ Wo läuft die Zellatmung ab?      │
│ [ Zellkern     ]                 │
│ [ Mitochondrien]                 │
│ [ Ribosomen    ]                 │
│                                  │
│ ◌ Im Hintergrund: deine ganze    │
│   Lernseite (≈ 5 min)            │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „[Fach] · [Thema] (aus deinem Foto)“ |
| Buttons | Antwortknöpfe, danach „Nächste“ |
| Rückmeldung | „Richtig – steht so in deinem Heft: ‚…'“ (Zitat aus dem Foto als Beweis, dass es **sein** Stoff ist) |
| Pflicht laut LERN | Knopf „Frage falsch? melden“ (in der ONB-Skizze noch nicht eingezeichnet) |
| Sichtbar | Fortschritt 1/3, Hinweis auf den Hintergrundbau |
| Klicks kumuliert | **7** bei der ersten Antwort |
| Erstes Erfolgserlebnis | Frage 1 beantwortet, ≈ 60–90 s nach Registrierungsstart [gesch.] |
| KI-Wartezeit | 10–20 s [Annahme, kleines Modell] |

### D6 – Auswertung und Übergang

```
┌──────────────────────────────────┐
│ 2 von 3 ✓                        │
│ Wackelt noch: Fotosynthese       │
│                                  │
│ Deine Seite legt den Schwerpunkt │
│ darauf. Fertig in ≈ 4 min –      │
│ wir sagen dir Bescheid.          │
│                                  │
│ Wann ist der Test?               │
│ [Morgen][Diese Woche][Später]    │
│ [ OK, bis gleich ]               │
└──────────────────────────────────┘
```

| Feld | Inhalt |
|---|---|
| Headline | „2 von 3 ✓ – Wackelt noch: [Thema]“ |
| Buttons | „Morgen“ · „Diese Woche“ · „Später“ · „OK, bis gleich“ |
| Wirkung | Datum füllt Countdown und Prüfung (wie C). Falsche Antworten landen im Fehlerheft. |
| Danach | E-Mail-Bestätigung per Code nachholen („Damit wir dir Bescheid sagen können: Code aus der Mail“) |
| Zeitangabe | „≈ 4 min“ erst nach Messung (P0-3) |

Hinweis aus der Lernpsychologie: „2 von 3 ✓“ zählt richtig/falsch. LERN und GRW lehnen „korrekt“ als Erfolgsmaß ab; für die Kennzahl zählt der Abrufversuch (Kapitel 17). Für die Anzeige an die Schülerin ist die Rückmeldung trotzdem sinnvoll.

### D – Bewertung

| Punkt | Inhalt |
|---|---|
| Klicks bis erste Frage | 1 (Landing) + 1 (E-Mail) + 2 (Einverständnis) + 2 (Kamera, Abfragen) + 1 (Antwort) = **7** |
| Dauer bis erste Frage | **60–110 s ab Landing** [gesch.] |
| Erstes Erfolgserlebnis | garantiert, unabhängig vom Seitenbau |
| Vorteile | erlebter USP in unter 2 Minuten; Wartezeit wird Lernzeit; Fehler füllen sofort das Fehlerheft (Wiederkehr-Anker); bessere Vorgabe für die große Seite; günstig (kleines Modell, 1 Foto) |
| Nachteile | neue KI-Strecke mit eigener Qualitätsfrage, genau im ersten Moment (unleserliches Foto, falsche Lösung als „richtig“); zusätzliche Kosten je neuem Konto; zwei KI-Aufrufe auf dasselbe Foto |
| Technische Umsetzbarkeit | vorhanden: Tutor mit Foto und Haiku-Modell (`lib/tutor.ts:76–83`), Quiz-Baustein und Auswertung (`lib/baukasten/vorlagen.ts:49`, Darstellung auf `/hochladen/vorschau`), Fehlerheft-Eintrag aus Übungen (`lib/uebungen.ts`), Vorprüfung (`lib/vorpruefung.ts`), Assistent-Rahmen (`app/erste-seite/*`), Prüfung aus dem Assistenten (`pruefungNeu`). Neu: Server-Aktion „Blitz-Check“ (1 Foto → 3 Quiz-Fragen, strukturierte Ausgabe, direkt und **nicht über die Warteschlange**), z. B. `app/erste-seite/blitz.ts`; falsche Themen als `hinweis` an `selbstStartenAktion` (`app/erste-seite/aktionen.ts`); Mail „Seite fertig“ |
| Aufwand | M, ≈ 1 Woche [gesch.] |

---

## 12.7 Vergleich

| | A Einfachheit | B vor Registrierung | C Lernziel | D Blitz-Check |
|---|---|---|---|---|
| Klicks bis erste eigene Frage | 8–10 | **3** (vor Konto) | 10–12 | **7** |
| Zeit bis erste eigene Frage [gesch.] | 5–9 min | 40–70 s | 1–2 min (mit D) / 5–9 min | **60–110 s** |
| Erste Frage garantiert | nein (Vorlage) | ja | nein | **ja** |
| Erstes Erfolgserlebnis | fertige Seite nach Minuten | 3 Fragen vor dem Konto | Plan + erste Frage nach dem Bau | Frage aus dem eigenen Foto mit Heft-Zitat |
| Rechtlich | einfach | **schwierig** (anonym, Minderjährige) | einfach | einfach |
| Missbrauch / KI-Kosten | gering | **hoch** | gering | mittel |
| Unter 14 | A3u | geht nicht ohne Eltern | wie A | wie A |
| Wiederkehr-Mechanik | schwach | schwach | **stark** (Termin) | stark (Fehler + Termin) |
| Qualitätsrisiko im ersten Moment | gering | mittel | gering | **mittel–hoch** ohne LERN-Bedingungen |
| Aufwand | M | L | M | M |
| Nutzt vorhandenen Code | viel | wenig | viel | viel |
| Fällt unter „1 neu = 1 raus“ | nein (Reparatur) | ja | teilweise | ja → „Probier's gleich“ fällt weg |

Zahlen: alle aus [ONB §7.5](anhang/03-onboarding.md), geschätzt. Die Zeilen „Erstes Erfolgserlebnis“, „Unter 14“, „Qualitätsrisiko“ und „1 neu = 1 raus“ ergänzen die Diskussion (Runde 2e, 2f, 3.3).

---

## 12.8 Empfehlung

### Was empfohlen wird

**Variante D auf Basis von A, mit dem Termin-Teil aus C.** So steht es in der Diskussion (Runde 7.1). Das Ziel:

> Landing → kurze Registrierung (oder Google) → **KI-Einwilligung im Ablauf** → Fach, Schulstufe, Termin (freiwillig) → Foto → Blitz-Check mit 3 Fragen → die große Seite baut im Hintergrund → Heute zeigt „Deine Seite ist fertig“ und die Prüfung.

### Warum

1. Der Kern („dein Stoff“) ist nur glaubwürdig, wenn man ihn erlebt. D zeigt ihn in rund einer Minute mit einem Zitat aus dem eigenen Heft. Das kann „Probier's gleich“ nicht (fremder Mathe-Stoff, `components/oeffentlich/probier-texte.ts`) und die Demo auch nicht (Hochladen = 404, `s3-13-demo-hochladen-handy.png`).
2. D entkoppelt den ersten Erfolg von der Opus-Warteschlange (`stoff_bau` gleichzeitig 1). Die Warteschlange bleibt, aber niemand wartet untätig.
3. B wäre schneller, trägt aber ein rechtliches und finanzielles Risiko, das ein Solo-Projekt nicht tragen kann.
4. C allein stellt Fragen vor dem Nutzen. Der Termin wird trotzdem gebraucht, weil er die Erinnerungen und den Countdown füttert.

### In welcher Reihenfolge

| Stufe | Inhalt | Ergebnis [gesch.] | Voraussetzung |
|---|---|---|---|
| 1 | P0-1 bis P0-7 reparieren (Einwilligung vor Upload, Assistent merkt Stand, falsche Versprechen raus, Heute nach dem Bau, Heute für Neue, Statistik-Haken, Demo-404) | Variante A läuft auch ohne D: **8–10 Klicks, 5–9 min** | keine |
| 2 | Messung (P0-10), kurze Registrierung (P1-3), Quiz-Pflicht in der ersten Seite (P1-7), Warteschlange für den Erstbau (P1-6) | erste Frage zuverlässig, Weg messbar | Stufe 1 |
| 3 | D als **Experiment mit Abbruchmöglichkeit** | 7 Klicks, 60–110 s | LERN-Bedingungen (unten), Stufe 2 |

### Die Ziel-Variante Screen für Screen (Synthese)

Die Diskussion legt eine Reihenfolge fest, die vom reinen ONB-Vorschlag abweicht: Fach, Schulstufe und Termin kommen **vor** dem Foto auf eine Seite (Runde 3.2), nicht nach dem Blitz-Check (ONB D6). Die folgende Tabelle setzt das zusammen. Texte, die aus keinem Bericht wörtlich stammen, sind als [Synthese] markiert.

| # | Screen | Headline | Buttons | Quelle |
|---|---|---|---|---|
| S1 | Landing | „Schularbeit am Freitag? Passt.“ + neue Unterzeile (Kapitel 13) | ein CTA | Diskussion 2a; A1/D1 |
| S2 | Konto | „Wohin sollen wir deine Seiten schicken?“ | „Mit Google weiter“ (oben) · E-Mail · „Weiter →“ | A2; SCH-08 |
| S3 | Einverständnis | „Kurz das Wichtige“ | „Einverstanden – los →“ | A3 |
| S4 | Worum geht's? | „Für welches Fach?“ (heutiger Assistent-Text) | Fach-Chips (volle österreichische Liste + „Anderes Fach“) · Schulstufe · „Lernst du für etwas Bestimmtes?“ (heutiger Text, UX nennt ihn vorbildlich) · „Weiter“ | Diskussion 3.2; UX-12, SCH-07, LERN-09 |
| S5 | Foto | „Foto von dem, was drankommt“ | „Kamera“ · „Abfragen →“ | D4 |
| S6 | Blitz-Check | „[Fach] · [Thema] (aus deinem Foto)“ | Antworten · „Frage falsch? melden“ · „Nächste“ | D5; LERN-Bedingung |
| S7 | Auswertung | „Wackelt noch: [Thema]“ | „OK, bis gleich“ | D6 ohne Terminfrage (schon in S4) |
| S8 | Heute | „Deine Seite ‚[Thema]' ist fertig“ | „5 Fragen üben →“ | ONB-16, UX-03 |

**S4 – Worum geht's? [Synthese aus Diskussion 3.2, Texte aus dem heutigen Assistenten]**

```
┌──────────────────────────────────┐
│ ← Zurück                         │
│ Für welches Fach?                │
│ [Deutsch][Englisch][Mathe][Bio]  │
│ [Geschichte][Chemie] … [Anderes] │
│                                  │
│ Welche Klasse?                   │
│ [ 5. Klasse / 1. HTL …      ▾ ]  │
│                                  │
│ Lernst du für etwas Bestimmtes?  │
│ (freiwillig)                     │
│ [Test][Schularbeit][Matura][Nein]│
│ [ Datum wählen ]                 │
│                                  │
│ [ Weiter zum Foto → ]            │
└──────────────────────────────────┘
```

Zielkonflikt: ONB hält schon ein Feld mehr für Reibung und würde das Fach von der KI erkennen lassen. Der Moderator hat die Schulstufe trotzdem aufgenommen, weil der Schüler-Upload heute ohne Stufe baut (`stufe: null`, `app/hochladen/aktionen.ts:111`, LERN-09). Diese Entscheidung ist die des Moderators, nicht einvernehmlich.

**S8 – Heute nach dem ersten Bau [Empfehlung aus ONB-16, UX-03, SCH-06]**

```
┌──────────────────────────────────┐
│ Nächste Prüfung: Test in Bio.    │
│ Morgen.                          │
│ ┌──────────────────────────────┐ │
│ │ ✓ Deine Seite „Zelle“ ist    │ │
│ │   fertig.                    │ │
│ │ [ 5 Fragen üben → ]          │ │
│ │   Lernseite öffnen           │ │
│ └──────────────────────────────┘ │
│ 1 Fehler aus dem Blitz-Check     │
│ wartet im Fehlerheft.            │
└──────────────────────────────────┘
```

Heute stattdessen (`s1-25-heute-nach-erster-seite.png`): „Deine erste Seite … In ein paar Minuten hast du deine erste Lernseite · Weitermachen“, „Weiterlernen – Noch nichts angefangen“, „Bereit für die Tests 0 %“, kein Link zur eigenen Seite.

### Bedingungen für D (LERN, verbindlich laut Diskussion 2e)

| Bedingung | Warum | Quelle |
|---|---|---|
| Nur Fragen, deren Antwort wörtlich im Foto steht | Ein kleines Modell auf einem unleserlichen Heftfoto kann eine falsche Lösung als richtig werten. Im ersten Moment zerstört das Vertrauen. | ONB §7.4; LERN-16 |
| Knopf „Frage falsch? melden“ | Fehler sichtbar und messbar machen | ONB §7.4; LERN |
| Eval-Stichprobe **vor** dem Start | Heute gibt es keine Evals (LERN-20) und keine unabhängige Lösungsprüfung (LERN-07). LERN schlägt 20 echte Uploads (Fächer × Qualität) mit Rubrik vor. | LERN-20 |
| D erst nach den P0-Reparaturen | sonst testet man einen kaputten Weg | Diskussion 2e |
| „Probier's gleich“ fällt im Gegenzug weg | Freeze-Regel „1 neu = 1 raus“ | CPO-10; ONB-15 |
| Abbruchmöglichkeit | Das Qualitätsrisiko ist real und nicht gemessen | Diskussion 2e |

### Gegenstimmen aus der Diskussion

| Wer | Einwand |
|---|---|
| SCH (Simulation) | Auch D verlangt ein Konto vor dem ersten eigenen Foto. ChatGPT tut das nicht. Variante B bleibt aus Schülersicht der bessere Einstieg. |
| LERN | D darf nicht starten, bevor eine Eval-Stichprobe zeigt, dass ein kleines Modell auf echten Heftfotos richtige Fragen stellt. LERN hält außerdem Evals (LERN-20) für P0, nicht P1. |
| CPO | D ist eine neue Funktion und wird nur mit „Probier's gleich“ als Gegenstück mitgetragen. |
| CEO | D ist ein Einzelweg. Für Klassen braucht es zusätzlich „Stoff der Klasse übernehmen“ ohne eigenen Bau. Außerdem kostet D je neuem Konto zusätzlich KI, bei einem Gratisplan ohne Preis ein Kostenrisiko (CEO-16). |
| ONB | Gegen den Opus-Erstbau überhaupt. Modellwahl ist offen, bis Kosten und Qualität gemessen sind (Dissens 12). |
| ONB zu S4 | Schulstufe im Assistenten ist ein Feld zu viel. |

### Recht unter 14

| Punkt | Stand |
|---|---|
| Heute | Eltern-Mail optional; danach kein Willkommensfenster, `/erste-seite` = 404, `/hochladen` sichtbar, baut aber nicht; die Tour verspricht Stoff (rundgang.md §2.2, ONB-20, UX-20, GRW-18) |
| Entscheidung | kein B2C-Ausbau für unter 14; Unterstufe nur über Schulen (CEO, Diskussion 7.2) |
| Was trotzdem repariert wird (P1-25) | kein 404; Screen A3u mit Teilen-Knopf; ehrlicher Status „Warte auf Eltern“; benannter Weg ohne KI |
| Behalten | Elternzustimmung unter 14 für alle (Diskussion 4.5) |
| Messung | Unter 14 wird nicht gemessen (`lib/nutzung.ts:110–120`). Variante A3u lässt sich deshalb nicht mit Zahlen bewerten. |
| Offen | Rechtslage nicht geprüft (Diskussion 3.3). Vor jeder Änderung an Einwilligungstexten rechtliche Beratung. |

### Woran der Erfolg gemessen wird

Festgelegt in der Diskussion (Runde 2b), Details in [Kapitel 17](17-kpis-tracking-ab-tests.md):

- **Hauptkennzahl Aktivierung:** „Woche-1-Lerner“ = eigene Seite gebaut und Lerntage an mindestens 2 verschiedenen Tagen in den ersten 7 Tagen (GRW).
- **Frühindikator:** erster echter Abrufversuch aus eigenem Stoff innerhalb von 24 h. Nicht „korrekt“, nicht „irgendeine Eingabe“ (GRW Kandidat A, LERN-14).
- **Tempomaß:** Time to First Success (ONB).
- Ohne P0-10 hat keine dieser Kennzahlen einen Wert.

---

## 12.9 Was beim Onboarding wegfällt oder wandert

Aus [ONB §9](anhang/03-onboarding.md), abgeglichen mit der Diskussion.

| Element | Urteil | Begründung |
|---|---|---|
| Willkommensfenster | KEEP | einzige Hauptaktion, gut gemacht (`s1-09-…png`) |
| Assistent-Schritt „Lernst du für etwas Bestimmtes?“ | KEEP | UX: vorbildlich (Diskussion 4.5) |
| Vorname, Nachname, Benutzername, Passwort in der Registrierung | REMOVE / MOVE | nach dem ersten Erfolg bzw. Klassenbeitritt |
| Statistik-Pflichthaken | REMOVE | eine Information braucht keinen Pflicht-Haken (`RegistrierenFormular.tsx:358`) |
| Schule, Schul-Code, Klassen-Code | HIDE | hinter „Ich habe einen Code“ |
| Altersfrage + KI-Einwilligung + Rechte-Haken | MERGE | ein Einverständnis-Screen vor dem ersten Foto |
| E-Mail-Code | MOVE | nach dem ersten Erfolg, mit Grenzen |
| „Während du wartest“-Tipps | REMOVE | durch Blitz-Check ersetzen |
| App-Tour 12/13 Schritte | IMPROVE | 4 Schritte, Ende „Erste Seite bauen“ (P1-20) |
| Tour-Schritt „Neu dabei“ (16 Funktionen) | REMOVE | gehört ins Postfach für Bestandsnutzer |
| „Erste Schritte“ (4 Karten) + Willkommensfenster + Untertitel | MERGE | ein Onboarding statt drei (ONB-18) |
| „Klasse beitreten“ als einzige hervorgehobene Karte | MOVE | nach hinten (P0-5) |
| „Mitschrift hochladen“ → `/mitschriften` | IMPROVE | auf den Bau zeigen; `/mitschriften` läuft über den halben-Preis-Stapel (Minuten bis Stunden, `lib/ki-stapel.ts:20–21`) |
| Wochenziel am Tag 1 | HIDE | leere Balken motivieren nicht |
| „Probier's gleich“ (Mathe-Quiz) | REMOVE, sobald D läuft | Diskussion 4.3 |
| Blitz-Check | ADD | Variante D |
| Mail „Deine Seite ist fertig“ | ADD | Wiederkehr (ONB-21) |
| Google-Anmeldung | ADD | für alle ab 14, oben (CEO-12, SCH-08) |
| Apple-Anmeldung | vorerst nicht | Diskussion 4.7 |
