# 11 · Informationsarchitektur

Teil des Product Audits Prepped, Stand 16.12.2026 · [Übersicht](README.md)

Dieses Kapitel beschreibt, wie Prepped heute gegliedert ist, warum das neue Schüler überfordert, und wie eine neue Gliederung aussieht: für neue und für erfahrene Nutzer, mit klaren Regeln, wann welche Funktion sichtbar wird.

Grundlage: der Code der Navigation (`lib/navigation.ts`, geprüft, nicht verändert), [CPO §2 und §9](anhang/01-cpo.md), [UX §4.4, §7, §9](anhang/02-ux-research.md), [ONB](anhang/03-onboarding.md), [DES §2.8](anhang/04-design.md), [UXW](anhang/06-ux-writing.md), [CEO](anhang/09-ceo-wettbewerb.md) und die [Expertendiskussion](anhang/expertendiskussion.md), die für Prioritäten maßgeblich ist.

**Grenzen:** Alle Aussagen zur Wirkung sind [Annahme], es gab keinen Nutzertest und keine Nutzungsdaten. Startphase: live 30.1.2027, lokal 31.8.2027 (Testartefakt).

---

## 11.1 Ist-IA

### 11.1.1 Navigation Desktop (Rolle Schüler:in)

Quelle: `lib/navigation.ts:234–243` (`navigationRoh`, Rolle „mitglied“), `leer-heute.png`, `s4-menue-lernen.png`.

```
[Logo]  Heute · Lernen ▾ · [+ Hochladen] · Gruppen ▾ · Tutor     Suche (Strg K) · Glocke · Farbmodus · Avatar ▾
```

| Ziel | Einträge | Code |
|---|---|---|
| **Heute** | Link `/` | `navigation.ts:237` |
| **Lernen ▾** | 12: Alle Fächer · Prüfungen & Kalender · Abgaben · Übungen · Fehlerheft · Matura · Probeschularbeit · Notenrechner · Dranbleiben · Formelsammlung · Merkzettel · Mein Stoff | `lernen()` `navigation.ts:52`, Einträge Z. 63–76; „Mein Stoff“ nur mit Schalter `selbst_bauen` (Z. 76) |
| **+ Hochladen** | Link; zeigt auf `/hochladen`, wenn `selbst_bauen` an ist, sonst auf `/mitschriften` | Z. 239–240 |
| **Gruppen ▾** | für ein neues Konto 5: Meine Gruppen · Gruppe gründen · Mit Code beitreten · Meine Kurse · Frage an die Lehrkraft. Mit Klasse zusätzlich „Meine Klasse(n)“ | `gruppen()` `navigation.ts:87`; „Frage an die Lehrkraft“ hängt an `mitLehrkraft` (Standardwert `true`, Z. 234) |
| **Tutor** | Link `/tutor` | Z. 235 |
| **Konto ▾** | 7: Mein Konto · Meine Chats · Merkzettel · Freunde einladen · Mitgliedschaft · Einstellungen · Hilfe | `konto()` `navigation.ts:191`, Z. 193–200 |
| Werkzeuge | Suche (Strg K), Glocke/Postfach, Farbmodus | `components/Kopfzeile.tsx`, `components/nav/Befehle.tsx` |
| Schwebend | Feedback-Knopf, Tutor-Pille | `components/FeedbackKnopf.tsx` |

**Zählung für ein neues Konto:** 3 Links + 12 (Lernen) + 5 (Gruppen) + 7 (Konto) = **27 Navigationsziele**, dazu **3 Werkzeuge** (Suche, Glocke, Farbmodus) = **30**. Das deckt sich mit der Zählung von CPO (30 Menüziele). Dazu kommen 11 Kacheln auf `/uebungen` und auf Heute bis zu 12 Module.

### 11.1.2 Navigation Handy

Quelle: `lib/navigation.ts:243` (oben und unten identisch), `components/nav/UntenLeiste.tsx`, `s4-menue-lernen-handy.png`.

```
Oben:  [Logo]                          Lupe · Glocke · Avatar
Unten: Heute · Lernen · (+) · Gruppen · Tutor
```

- „Lernen“ öffnet ein Blatt mit denselben **12 Kacheln** im 3er-Raster. „Mein Stoff“ ist die letzte Kachel, der Name wird von der Feedback-Blase abgeschnitten („Mein Sto…“).
- „Gruppen“ öffnet ein Blatt mit den Gruppen-Einträgen.
- Die Feedback-Blase liegt über Inhalt und Leiste (`leer-heute-handy-full.png`).

### 11.1.3 Was außerhalb des Menüs liegt

Nicht im Menü, aber erreichbar über Kacheln, Links, Tour oder Suche (rundgang.md §1.2): Probe-Matura, Wissenslandkarte, Simulationen, Schritt für Schritt, Erklär's mir zurück, Fehler-Training, Mitschriften (über „Erste Schritte“), Postfach, Wünsche, Freunde. Die Probe-Matura fand die Maturantin in Szenario 5 nur über eine Kachel.

### 11.1.4 Wie heute gefiltert wird

[Beobachtung] `lib/funktion-pfade.ts` ordnet jedem Pfad einen Funktionsschalter zu (`lib/schalter.ts`, 94 Schalter). Ist ein Schalter aus, verschwindet der Link aus Menü und Schnellsuche (`nurAktive`, `navigation.ts:180`). Diese Filterung gilt **für die ganze Instanz**, nicht für den einzelnen Nutzer. Pro Nutzer wird heute nur wenig unterschieden: Gruppen-Einträge nach Klasse und Lehrkraft, „Mein Stoff“ nach Schalter. Ein Konto am ersten Tag sieht dieselben 12 Lernen-Einträge wie ein Konto nach drei Monaten.

---

## 11.2 Probleme der Ist-IA

| # | Problem | Beleg | Folge [Annahme, wo nicht gemessen] |
|---|---|---|---|
| 1 | **Navigation zeigt Werkzeuge, nicht Orte.** 12 gleichrangige Einträge ohne Gruppierung; Fehlerheft, Matura, Probeschularbeit, Notenrechner, Dranbleiben sind Unterfunktionen von Übungen und stehen daneben. | `navigation.ts:63–76` | Orientierung; „Wo ist meine Seite?“ (UX D8) |
| 2 | **Der eigene Stoff steht ganz unten.** „Mein Stoff“ ist der 12. Eintrag; daneben „Alle Fächer“ mit „Aller Stoff, den es gibt.“ | `navigation.ts:76`, `s8-01-faecher.png` | USP strukturell versteckt (UX §5: 18 verwässernde Stellen) |
| 3 | **Schulspur im Selbstlern-Konto.** „Abgaben“ an Position 3, „Meine Kurse“ und „Frage an die Lehrkraft“ für Konten ohne Klasse; „Klasse beitreten“ als erste Aufgabe auf Heute | `navigation.ts:65`, `gruppen()`; `components/ErsteSchritte.tsx:24–28` | „Schul-App-Gefühl“ (**Simulation**, SCH-11) |
| 4 | **Drei Upload-Wege mit verschiedenem Ergebnis.** „+ Hochladen“ (Lernseiten), „Mitschrift hochladen“ → `/mitschriften` (Datei an Lehrkraft), Tutor-Foto (Chat) | `navigation.ts:240`, `ErsteSchritte.tsx:26` | Neue landen im falschen Weg (ONB H4) |
| 5 | **Dubletten.** Merkzettel in Lernen und Konto; „Erklär's mir“ als Kachel und als Kasten; Notenrechner öffentlich und in der App | `navigation.ts:74, 195` | Unruhe |
| 6 | **Namen passen nicht zu Seiten.** „Dranbleiben“ → Seite „Lernplan bis zur Prüfung“; „Mitgliedschaft“ → „Dein Plan“; „Einstellungen“ → „Darstellung & Hilfe“ | TXT-149/154/155 | Orientierung |
| 7 | **Keine Stufen.** Alles ist ab Tag 1 sichtbar; die Tour erklärt am Tag 1 16 Neuheiten | rundgang.md §5.2 | Überforderung (ONB H1 bestätigt) |
| 8 | **Wichtiges ist versteckt, Unwichtiges sichtbar.** Probe-Matura nicht im Menü, Notenrechner und Formelsammlung schon | rundgang.md §6 | schwer zu finden |
| 9 | **Die Prüfung ist kein Ort.** Lernplan, Probeschularbeit, Notenrechner und Übungsset hängen fachlich an einer Prüfung, liegen aber als eigene Menüpunkte daneben | CPO §9.1 | Prüfung im Zentrum der Strategie, aber nicht in der Struktur |
| 10 | **Suche beginnt mit Schulzielen.** Vorschläge „Heute, Tutor, Meine Kurse, Abgaben“ | `s4-suche-strg-k.png`, `components/nav/Befehle.tsx` | für Neue nicht die besten Treffer |

---

## 11.3 Empfohlene neue IA

### 11.3.1 Leitidee

[Empfehlung CPO, von der Diskussion getragen] **Die Prüfung ist der Ordner.** Alles, was heute als Werkzeug nebeneinander steht, hängt an einer Prüfung oder an einem Thema. Die Navigation zeigt Orte, nicht Werkzeuge. Strategie der Diskussion (Runde 7): „Prüfung im Zentrum, Einzelweg repariert, Klasse als Pilot.“

**Zwei Vorschläge, eine Entscheidung:**

| Quelle | Vorschlag |
|---|---|
| CPO §9 | Hauptnavigation Heute · Prüfungen · Fächer · + Neu · Tutor |
| CEO-10 | „Lernen“ mit höchstens 5 Punkten: Prüfungen · Fächer · Üben (inkl. Fehlerheft) · Matura (saisonal) · Mein Stoff |
| UX A10 | „Lernen“ mit 5 Punkten: Mein Stoff · Prüfungen · Üben · Fehlerheft · Formelsammlung |
| UX §5 | ein zentrales Objekt „Dein Stoff“ |
| **Diskussion P1-17** | „Lernen“ mit höchstens 5 Punkten, „Dein Stoff“ als ein Ort, Spezialwerkzeuge verborgen. Ziel-Navigation nach CPO, Untermenü ≤ 5 nach CEO. |

Die Diskussion nennt den Ort einmal „Fächer“ (CPO) und einmal „Dein Stoff“ (P1-17). [Empfehlung] Ein Ort, der Name ist **„Dein Stoff“**: Er fasst „Alle Fächer“ und „Mein Stoff“ zusammen, ist innen nach Fach gegliedert und trennt eigene Themen von Themen der Klasse. In der Navigation reicht das kurze Wort „Stoff“, der Seitentitel lautet „Dein Stoff“. Das passt zu Glossar G1 („Stoff“) und zu „Fächer“ als innerer Gliederung.

### 11.3.2 Baum für neue Nutzer

Gilt, solange es keine Prüfung und keine gebaute Lernseite gibt (CPO 9.2).

```
Desktop:  Heute · Prüfungen · [+ Neu] · Tutor                              Suche · Glocke · Avatar ▾
Handy:    Heute · Prüfungen · (+) · Tutor

Heute
 └─ eine Karte: „Lernseite aus deinem Heft“  [Foto] [Datei] · „Kein Heft da? Beispiel ansehen“
    klein: „Prüfung schon bekannt? Eintragen“ · ganz unten: „Code von der Lehrkraft?“
Prüfungen
 └─ leer: „Trag deine nächste Schularbeit ein“ [Prüfung eintragen]
+ Neu (Blatt)
 ├─ Stoff hochladen  (Foto · Datei · Text)
 └─ Prüfung eintragen
Tutor
 └─ Chat; KI-Zustimmung hier oder dort, wo sie zuerst gebraucht wird (P0-1)
Avatar ▾
 └─ Mein Konto · Plan & Plus · Darstellung · Hilfe · Feedback
```

**Sichtbare Ziele:** 4 in der Hauptnavigation + Suche, Glocke + 5 im Konto ≈ 11 statt 30. CPO nennt als Ziel 9.

**Reihenfolge auf Heute (Dissens):** CPO will zuerst nach dem Termin fragen, UX und DES zuerst nach dem Foto. Die Diskussion entscheidet für die Aufgabe „Lernseite aus deinem Heft“ (P0-5); der Termin kommt im Assistenten (Variante D mit Termin-Teil aus C).

### 11.3.3 Baum für erfahrene Nutzer

Gilt ab 1 Prüfung oder 1 gebauter Lernseite (CPO 9.3; CPO nennt „1 Prüfung oder 2 Lernseiten“, [Empfehlung] schon ab der ersten Lernseite, weil der eigene Stoff sonst keinen Ort hat).

```
Desktop:  Heute · Prüfungen · Stoff · [+ Neu] · Tutor   (· Gruppen, sobald Mitglied)   Suche · Glocke · Avatar ▾
Handy:    Heute · Prüfungen · (+) · Stoff · Tutor      (Gruppen im Avatar-Blatt oder als 6. Ziel nur mit Gruppe)

Heute (5 Module, P1-16)
 ├─ Nächste Prüfung: Bereit-Wert · „Weiter im Plan“
 ├─ Zeit-Plan 10 / 25 / 60 Min (enthält fällige Fehler und Lernkarten)
 ├─ Weiterlernen (eigene Themen zuerst)
 ├─ Wochenziel (ab 3 Lerntagen)
 └─ Tutor (schwebender Knopf)
Prüfungen
 └─ Prüfung
     ├─ Checkliste (serverseitig, P1-2)
     ├─ Lernplan (ersetzt „Dranbleiben“)
     ├─ Üben für diese Prüfung
     ├─ Probeschularbeit
     ├─ Was brauche ich? (Notenrechner)
     ├─ Mit Klasse teilen (nur mit Klasse)
     └─ nach dem Termin: Wie lief's? (P1-24)
Stoff  →  Seite „Dein Stoff“ (ersetzt „Alle Fächer“ und „Mein Stoff“)
 └─ Fach
     ├─ Themen: von dir · von deiner Klasse
     │   └─ Thema: Lernseite · Lernkarten · Üben · Probetest · Mehr ▾ (Erklär's zurück, Podcast, Gemeinsam lernen)
     ├─ Fehlerheft des Fachs
     ├─ Formelsammlung (nur Mathe)
     ├─ Vokabeln (nur Sprachen)
     └─ Matura (nur Maturajahrgang)
+ Neu (Blatt)
 ├─ Stoff hochladen  (für mich · für Gruppe · nur Datei an Lehrkraft, nur mit Kurs)
 ├─ Prüfung eintragen
 └─ Übungsset
Tutor
 └─ Chat · Meine Chats (aus dem Konto hierher)
Gruppen (progressiv)
 └─ Meine Gruppen · Klasse · Hausübungen (nur mit Lehrkraft) · Frage an die Lehrkraft (nur mit Lehrkraft)
Avatar ▾
 └─ Mein Konto · Plan & Plus · Darstellung · Hilfe · Feedback · Merkzettel · Mehr Werkzeuge · Leute einladen (erst mit Bezahlen)
```

**Fehlerheft:** kein Hauptmenüpunkt (CPO). Es erscheint im Zeit-Plan („2 Fehler fällig“) und als Bereich im Fach. Die Suche findet es weiter.

### 11.3.4 Übergangslösung: „Lernen ▾“ mit höchstens 5 Punkten

Die volle Umstellung auf „Prüfungen · Stoff · + Neu“ ist M–L Aufwand. Bis dahin [Empfehlung, nach P1-17 und CEO-10]:

| Heute (12) | Übergang (≤ 5) | Wohin der Rest geht |
|---|---|---|
| Alle Fächer, Mein Stoff | **Dein Stoff** | zusammengeführt |
| Prüfungen & Kalender | **Prüfungen** | – |
| Übungen, Fehlerheft | **Üben** (Fehlerheft als erster Bereich darin) | – |
| Matura | **Matura** (nur Maturajahrgang oder in der Matura-Saison) | – |
| Probeschularbeit, Notenrechner, Dranbleiben | – | in die Prüfungsseite |
| Abgaben | – | in „Gruppen“, nur mit Lehrkraft; Name „Hausübungen“ |
| Formelsammlung | – | ins Fach Mathe |
| Merkzettel | – | ins Konto (Dublette weg) |

Damit hat „Lernen ▾“ für Neue 3 Punkte (Dein Stoff, Prüfungen, Üben), mit Maturajahrgang 4.

---

## 11.4 Progressive Disclosure: wann wird was sichtbar?

**Regeln:**
1. Freischalten nach **Ereignis**, nicht nach Zeit (ONB H7).
2. **Verbergen statt löschen** (Diskussion): Code und Schalter bleiben; die Funktion ist über Kontext und Suche erreichbar. Die Suche bleibt vollständig (ONB H7: „darf keine Funktion verstecken, die jemand gezielt sucht“).
3. Neue Funktionen werden **Bestandsnutzern** in der Glocke angekündigt, nicht Neuen in der Tour.
4. Pro Ereignis höchstens **eine** neue sichtbare Sache, mit einem Satz, warum sie jetzt kommt [Empfehlung].

| Ereignis | Was sichtbar wird | Wo | Quelle |
|---|---|---|---|
| Konto angelegt | Heute (Zustand 1), Prüfungen, + Neu, Tutor | Hauptnavigation | CPO 9.2, UX §7 |
| KI-Zustimmung erteilt | KI-Funktionen ohne Sperrhinweis | überall | P0-1 |
| Erste Prüfung eingetragen | Countdown auf Heute; Bereit-Wert, Lernplan, Probeschularbeit, „Was brauche ich?“ auf der Prüfungsseite | Heute, Prüfung | CPO 9.4 |
| Erste Lernseite gebaut | „Stoff“ in der Hauptnavigation; Heute Zustand 2 mit „Deine Seite ist fertig“; Lernkarten im Zeit-Plan | Navigation, Heute | CPO 9.4, P0-4 |
| Erste falsche Antwort | Fehler-Schritt im Zeit-Plan; Fehlerheft im Fach | Heute, Fach | CPO 9.4 |
| 3 Lerntage in einer Woche | Wochenziel-Karte (vorher keine leeren Balken) | Heute | CPO 9.4 (UX: ab dem 2. Lerntag) |
| ≥ 7 Lerntage oder ≥ 4 Themen | Heute Zustand 3 (5 Module, „Jetzt dran“-Karte) | Heute | UX §7, P1-16 |
| Mitglied einer Gruppe oder Klasse | „Gruppen“ in der Navigation; „Mit Klasse teilen“ auf Prüfung und Thema | Navigation, Prüfung | CPO 9.4 |
| Klasse mit ≥ 5 Mitgliedern | Klassen-Puls | Gruppe | CPO 8 (im Code schon so) |
| Lehrkraft in der Klasse | Hausübungen (heute „Abgaben“), Kurse, Frage an die Lehrkraft, „Datei an Lehrkraft schicken“ | Gruppen, + Neu | CPO 9.4, UX A32 |
| Schulstufe = Maturajahrgang (Schalter `schulform`) oder Prüfungsart Matura | Matura-Bereich im Fach und auf Heute, Probematura | Fach, Heute | CPO 9.4, UX A28 |
| Sprachfach angelegt | Vokabeltrainer im Fach | Fach | CPO 8 |
| Prüfungstermin vorbei | „Wie lief's?“ | Prüfung, Heute | P1-24 |
| Bezahlen ist live | Leute einladen mit Belohnung; Pläne mit Preis | Konto | CPO 8, UX-24 |
| Auf Wunsch (Konto → „Mehr Werkzeuge“) | Simulationen, Lernräume, Challenges, Podcast, Selbsteinschätzung, Fokus-Leiste | Konto | CPO 9.4 |
| Nie für Schüler sichtbar, bis es Wert hat | Wissenslandkarte (bis es ein echtes Netz gibt) | – | UX A29, DES-22 |
| Unter 14 ohne Elternzustimmung | eine Karte „Deine Eltern müssen zustimmen“ statt KI-Wegen; kein 404 | Heute, Hochladen | P1-25 |

**Grenzwerte sind Hypothesen.** Für die Grenze zwischen Zustand 2 und 3 gibt es zwei Vorschläge (UX: 7 Lerntage oder 4 Themen; CPO: 1 Prüfung oder 2 Lernseiten). [Empfehlung] Mit den Funnel-Ereignissen aus P0-10 messen, dann festlegen.

---

## 11.5 Umbenennungen

| Heute | Neu | Grund | Quelle |
|---|---|---|---|
| Alle Fächer + Mein Stoff | **Dein Stoff** (Navigation: „Stoff“) | ein Ort für den eigenen Stoff | P1-17, UX §5 |
| Prüfungen & Kalender | **Prüfungen** | kürzer; Kalender ist eine Ansicht | CPO 9.3 (Code hat schon `kurz: "Prüfungen"`, `navigation.ts:64`) |
| Dranbleiben | **Lernplan** (in der Prüfung) | Seite heißt „Lernplan bis zur Prüfung“ | TXT-149, G12 |
| Abgaben | **Hausübungen** | österreichisches Schulwort | TXT-152, G26 |
| + Hochladen (Titel der Seite „Lernseiten bauen“) | **+ Neu** (Hauptknopf) / Seite **„Stoff hochladen“** | der Knopf öffnet mehr als Hochladen; Seitentitel nennt die Handlung | CPO 9.2, UX A12 |
| Mitschrift hochladen (`/mitschriften`) | **Datei an Lehrkraft schicken** (nur mit Kurs) | anderes Ergebnis als Hochladen | UX-15, UXW-02 |
| Meine Kurse | **Klasse** (Schülersicht) | „Kurs“ bleibt Lehrkraft-Wort | G22 |
| Probe-Matura | **Probematura** | österreichisches Schulwort | G9 |
| Mitgliedschaft | **Plan & Plus** | Seite heißt „Dein Plan“ | TXT-154, G28 |
| Einstellungen | **Darstellung** | Seite enthält Darstellung; Hilfe ist eigener Punkt | TXT-155, UX A35 |
| Freunde einladen | **Leute einladen** | neutral, ohne Doppelpunkt im Knopf | TXT-153 |
| Fehler-Training / Kurz-Revanche | **Revanche** | ein Wort | G15 |
| BETA | **Neu** | wirkt sonst unfertig | Diskussion 4.3, G30 |

---

## 11.6 Was wohin wandert

| Element | Heute | Neu | Quelle |
|---|---|---|---|
| Meine Chats | Konto-Menü | **in den Tutor** | CPO 9.3 |
| Merkzettel | Lernen ▾ **und** Konto | **nur Konto** (Dissens: UXW TXT-150 will „Lernen“) | Diskussion 4.3, CPO 8 |
| Feedback-Knopf | schwebend über Inhalt | **Konto-Menü + Fußzeile** | DES-11 |
| Farbmodus | Hauptleiste | **Konto → Darstellung** | DES 2.8 |
| Notenrechner (App) | Lernen ▾ | **Prüfungsseite** („Was brauche ich?“); öffentliche Seite bleibt | CPO 8, UX W14 |
| Probeschularbeit, Lernplan | Lernen ▾ | **Prüfungsseite** | CPO 9.3 |
| Formelsammlung | Lernen ▾ | **Fach Mathe** | CPO 8 |
| Wissenslandkarte | Kachel | **verborgen**; Fortschritt auf Fach-Karten | UX A29 |
| Simulationen, Lernräume, Challenges, Podcast, Selbsteinschätzung, Fokus-Leiste | Kacheln, Themenseite | **Konto → „Mehr Werkzeuge“** | CPO 9.4 |
| Erklär's mir zurück, Schritt für Schritt | Kacheln | **im Kontext** (Thema, Fehler) | UX A37 |
| Abgaben, Kurse, Frage an Lehrkraft | Lernen ▾, Gruppen ▾ | **Gruppen, nur mit Lehrkraft** | UX A32, CPO 9.4 |
| „Neu bei Prepped“, Tour-Schritt „Neu dabei“ | Heute, Tour | **Glocke** („Was ist neu?“) | UX, TXT-158 |
| Freunde-Programm | Konto | **verborgen bis Bezahlen** | CPO 8 |
| Duo, Schularbeits-Pass | Mitgliedschaft | **verborgen bis buchbar** | UX-24 |
| Startphase-Badge | Heute | **Konto → Plan & Plus** | UX A06 |
| Demo-Link | Hero | **Fußzeile**; in der App „Beispiel ansehen“ | ONB-13 |

---

## 11.7 Betroffene Dateien

Alle Pfade existieren im Repo (geprüft, nicht verändert).

| Datei | Was sich ändert |
|---|---|
| `lib/navigation.ts` | `lernen()` (Z. 52, Einträge Z. 63–76) auf ≤ 5; `gruppen()` (Z. 87) nur mit Gruppe/Klasse; `konto()` (Z. 191, Z. 193–200) ohne Chats, Merkzettel nur hier; `navigationRoh` (Z. 234, Rückgabe Z. 243) mit Zustand „neu/erfahren“; `Daten` um Nutzerzustand erweitern (Prüfungen, gebaute Themen, Lerntage, Schulstufe) |
| `lib/funktion-pfade.ts` | bleibt für globale Schalter; Nutzerzustand kommt **zusätzlich** über `Daten`, nicht über Schalter |
| `lib/schalter.ts` (767 Zeilen, 94 Schalter) | Wissenslandkarte aus; Gruppe „Mehr Werkzeuge“ kennzeichnen; Freeze-Regel „1 neu = 1 raus“ (P1-27) |
| `lib/start.ts` | Heute-Zustände 1–3; `zuletztGelernt` auch aus der Vorschau |
| `app/Heute.tsx`, `app/page.tsx` | Zustände 1–3, 5 Module |
| `components/ErsteSchritte.tsx` | Z. 24–28 (`SCHRITTE`): Reihenfolge und Ziele; Z. 112 (erste offene Karte lime) |
| `components/Kopfzeile.tsx` | Farbmodus raus; „+ Neu“ statt „+ Hochladen“ |
| `components/nav/UntenLeiste.tsx`, `components/nav/NavMenue.tsx` | Handy-Leiste Heute · Prüfungen · (+) · Stoff · Tutor; Blätter ≤ 5 |
| `components/nav/texte.ts` | Umbenennungen 11.5 |
| `components/nav/Befehle.tsx` | Suchvorschläge für Neue: „Stoff hochladen“, „Prüfung eintragen“, „Dein Stoff“ zuerst |
| `components/Tour.tsx`, `components/tour-texte.ts` | 4 Schritte: Heute · Prüfungen · + Neu · Tutor; Schritt „Neu dabei“ weg |
| `components/FeedbackKnopf.tsx` | ins Konto-Menü |
| `app/faecher/*`, `app/hochladen/meins/*` | zusammen zu „Dein Stoff“ |
| `app/pruefungen/*` | Prüfungsseite als Zentrale (Lernplan, Probeschularbeit, Notenrechner, Teilen, Rückblick) |
| `app/mitschriften/*`, `app/hochladen/*` | zusammenführen (P1-18) |
| `app/uebungen/page.tsx` | Hub mit Übungssets + 3 Kacheln + „Weitere Werkzeuge“ |

---

## 11.8 Verbesserungen (Kapitel 11)

Konsolidierte IDs PA-1101 ff. Quell-IDs in Klammern.

| ID | Seite/Komponente | Problem | Beleg | Auswirkung | Lösung | Business Impact | Aufwand | Priorität | Dateien |
|---|---|---|---|---|---|---|---|---|---|
| PA-1101 (P1-17; UX-06/07, CPO-04, CEO-10, UXW-17, DES-10) | Lernen ▾ / Handy-Blatt | 12 gleichrangige Einträge, eigener Stoff zuletzt | `lib/navigation.ts:63–76`; `s4-menue-lernen(-handy).png` | Orientierung, USP versteckt | Übergang ≤ 5 (11.3.4); „Dein Stoff“ als ein Ort | Aktivierung, Retention | S | P1 | `lib/navigation.ts`, `components/nav/*`, `app/faecher/*`, `app/hochladen/meins/*` |
| PA-1102 (Diskussion 4.3) | Merkzettel | doppelt in Lernen und Konto | `navigation.ts:74, 195` | Unruhe | aus Lernen entfernen | – | S | P1 (sofort) | `lib/navigation.ts` |
| PA-1103 (CPO 9.2–9.3) | Hauptnavigation | gleiche Navigation für Tag 1 und Monat 3 | `navigation.ts:243` | Überforderung | zwei Bäume (11.3.2, 11.3.3), Umschaltung nach Nutzerzustand | Aktivierung | M | P1 | `lib/navigation.ts`, `components/Kopfzeile.tsx`, `components/nav/UntenLeiste.tsx` |
| PA-1104 (CPO 9.4, ONB H7) | Progressive Disclosure | alles ab Tag 1 sichtbar; Filter nur global | `lib/funktion-pfade.ts`; `nurAktive` `navigation.ts:180` | Funktionsfülle | Ereignisregeln 11.4; Nutzerzustand in `Daten` | Aktivierung | M | P1 | `lib/navigation.ts`, `lib/start.ts`, `app/Heute.tsx` |
| PA-1105 (P1-15; CPO-08, LERN-13) | Prüfungsseite | Prüfung ist kein Ort; drei Planer | CPO 9.5 | Strategie nicht in der Struktur | Prüfungsseite als Zentrale mit einem Plan | Retention, Lernerfolg | M | P1 | `app/pruefungen/*`, `lib/navigation.ts` |
| PA-1106 (UX A32, CPO 8) | Schulspur | Abgaben, Kurse, Frage an Lehrkraft ohne Klasse sichtbar | `navigation.ts:65`, `gruppen()` | Schul-App-Gefühl (Simulation) | nur mit Lehrkraft-Bezug zeigen | Aktivierung Einzelweg | S | P1 | `lib/navigation.ts` |
| PA-1107 (P1-22; TXT-149 … 155) | Menünamen | Namen ≠ Seitentitel | 11.5 | Orientierung | Umbenennungen 11.5 | Klarheit | S | P1 | `lib/navigation.ts`, `components/nav/texte.ts` |
| PA-1108 (UX A36) | Suche | Vorschläge beginnen mit Schulzielen | `s4-suche-strg-k.png` | schlechte erste Treffer | für Neue „Stoff hochladen“, „Prüfung eintragen“ zuerst | Aktivierung | S | P2 | `components/nav/Befehle.tsx` |
| PA-1109 (DES-11, CPO 9.3) | Konto-Menü | Chats, Feedback, Farbmodus verteilt | `navigation.ts:193–200`; `components/FeedbackKnopf.tsx` | Unruhe | Chats in Tutor; Feedback und Farbmodus ins Konto; „Mehr Werkzeuge“ | Ruhe | S | P2 | `lib/navigation.ts`, `components/Kopfzeile.tsx`, `components/FeedbackKnopf.tsx` |
| PA-1110 (P1-27; CPO-10) | Funktionsumfang | 94 Schalter, neue Funktionen kommen ohne Abgang | `lib/schalter.ts` | Wucherung | Freeze-Regel „1 neu = 1 raus“; zwei Drittel der Schalter aus der Navigation (CEO), Code bleibt | Fokus | S | P1 | `lib/schalter.ts` |

**Für das Design-Artefakt geeignet** [Empfehlung]: die Navigation heute (30 Ziele) gegen die Navigation für Neue (≈ 11) und Erfahrene, als zwei Bäume nebeneinander; dazu die Ereignis-Tabelle 11.4 als Zeitleiste „Tag 1 → erste Seite → erste Prüfung → Klasse“.
