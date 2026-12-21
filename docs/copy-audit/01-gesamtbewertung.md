# 01 · Kritische Gesamtbewertung

Stand 20.12.2026. Grundlage: 13.986 deutsche Texte aus dem Code (rund 92.100 Wörter), 437 Screenshots echter Seiten und Zustände, 1.136 Funde von 12 Prüf-Agents, 398 Entscheidungen der Chefredaktion.

## Note: 6 von 10

App-Microcopy etwa **7**, Marketing und Ratgeber etwa **6**.

Prepped schreibt besser als die meisten Lern-Apps im deutschsprachigen Raum. Die Grammatik ist sauber, der Ton ist österreichisch (Schularbeit, Matura, Zweier), und die Fehlermeldungen in der App nennen meist den nächsten Schritt. Einige Sätze sind richtig gut, zum Beispiel „Schularbeit am Freitag? Passt.“ oder „Noch nicht. Morgen bekommst du eine neue Chance.“ (siehe [04-beste-texte.md](04-beste-texte.md)).

Eine 6 ist es trotzdem, aus vier Gründen.

### 1. Die Texte versprechen mehr, als der Code hält

Das ist der schwerste Befund, weil er Vertrauen kostet.

- Die Startseite verspricht Übungen aus dem eigenen Stoff (5209). Im Gratis-Plan sind KI-Übungen und Probeschularbeit gesperrt (`drizzle/0047_plaene.sql:78`).
- Beim Hochladen steht „Nur für dich“ (4494). Lehrkräfte des Kurses und der Admin sehen den Stoff trotzdem (`app/hochladen/texte.ts:28`).
- „Keine Werbung“ steht auf Über-uns (6948), während die Startphase-Mails selbst werben.
- Die Website nennt den 30.1.2027 als Ende der Startphase, der Code sagt 31.8.2027 (`lib/plaene.ts:42`).
- Ein Ratgeber-Artikel widerspricht einem anderen bei der Jahresnote zur Matura (12632 ff.).

Alle 21 Punkte stehen in [11-widersprueche.md](11-widersprueche.md).

### 2. Derselbe Satz an zu vielen Stellen

Hochladen, lernen, abhaken: Dieser Ablauf steht auf Startseite, Preisseite, Schulseite, „So funktioniert's“, im Ratgeber und in Mails, oft im selben Satzbau. Wer zwei Seiten liest, liest ihn dreimal. Die Startseite verliert dadurch 20 % ihrer Wörter, ohne dass Information fehlt.

### 3. Slogan-Formeln

Dreiklänge, Paare mit Punkt („Eure Schule. Eure Farbe.“), „auf einen Blick“, „Kurz und ehrlich“, „Plus, wenn's ernst wird“. Einzeln harmlos, zusammen klingen sie nach Vorlage. Die Schüler-Rolle (16, AHS Wien, am Handy) sagt dazu: „Danach wird's Werbung: Lern-Cockpit, Null Chaos, Endlich lernbar, Kein Schummeln, Nur Kapieren. Ab „Drei Schritte. Null Chaos.“ scroll ich nur noch.“ Die vollständige Liste steht in [10-unerwuenschte-formulierungen.md](10-unerwuenschte-formulierungen.md).

### 4. Uneinheitliche Begriffe

Lernstapel, Upload, Stoff, Probetest, Probeschularbeit und Thementest werden gemischt. Dasselbe gilt für Plan, Abo und Paket sowie Account, Konto und Profil. Die verbindlichen Begriffe stehen in [08-glossar.md](08-glossar.md).

## Was die Note auf 7 und 8 hebt

- **7:** alle P0- und P1-Funde umgesetzt, die 21 Widersprüche bereinigt, Glossar durchgezogen.
- **8:** danach eine Kürzungsrunde im Marketing (Startseite, Preise, Schulen, Tour) nach dem Vorbild der Ansicht „Radikal reduziert“ im Artefakt.

## Zahlen

| | Anzahl |
|---|---:|
| Untersuchte deutsche Texte | 13.986 |
| Texte mit Empfehlung (Korpus-IDs) | 3.005 |
| Zeilen in der Änderungsliste | 885 |
| davon P0 / P1 / P2 / P3 | 12 / 133 / 321 / 419 |
| Löschen (IDs) | 370 |
| Umformulieren (IDs) | 1.004 |
| Kürzen (IDs) | 419 |
| Umbenennen (IDs) | 382 |
| Zusammenlegen (IDs) | 336 |
| Prüfen, v. a. Recht und Fachliches (IDs) | 290 |
| Behalten, ausdrücklich geprüft (IDs) | 169 |
| Verschieben / Ergänzen (IDs) | 23 / 12 |
| Wörter vorher | 92.098 |
| Wörter nachher, mindestens | 87.127 (−5 %) |

Die −5 % zählen nur Löschungen und wörtlich festgelegte Ersatztexte. Muster-Funde und Kürzungen ohne festen Text sind nicht eingerechnet. Auf den öffentlichen Seiten ist die Reduktion deutlich größer: /preise −40 %, Tour −40 %, Heute −23 %, Startseite −20 %, /fuer-schulen −20 %, /registrieren −20 %. Alle Seiten stehen in [05-seiten-audit.md](05-seiten-audit.md).

Rechtstexte (Datenschutz, Nutzungsbedingungen, Impressum) wurden gelesen und nur mit REVIEW markiert, nicht umgeschrieben.
