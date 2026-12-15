# Neues Thema als HTML-Seiten anlegen

> **Einfacher:** Im Browser unter *Unterricht → Mein Stoff* (Baukasten) Themen anlegen, Material hochladen und Seiten
> selbst oder mit der KI bauen – ohne Code und ohne Server-Zugang (siehe README, „Baukasten“). Diese Anleitung ist
> für fertige HTML-Seiten, die der Betreiber direkt in den Ordner `inhalte/` legt.

Der Ordner `inhalte/` ist im Repository leer. Was du dort ablegst, erscheint für alle Klassen der Installation.
Am Code musst du nichts ändern, nur Ordner anlegen. Die Inhalte haben drei Ebenen:

```
inhalte/
└── mathe/                          ← FACH
    ├── fach.json                   ← Name des Fachs (nur einmal pro Fach)
    ├── pruefungen.json             ← (optional) Schularbeiten, Tests … – siehe unten
    └── prozentrechnung/            ← THEMA, z. B. ein Kapitel
        ├── thema.json              ← Titel, Datum (= Reihenfolge), Beschreibung …
        ├── stoff/                  ← BEREICH
        │   ├── index.html          ← die fertige HTML-Seite
        │   └── meta.json           ← Titel, Beschreibung, Reihenfolge
        └── uebungen/
            ├── index.html
            └── meta.json
```

Auf der Seite sieht das so aus: **Mathe → Prozentrechnung → Übungen**. Im Fach stehen die Themen nach Datum
sortiert, so wie sie im Unterricht kommen. Ein fertiges, erfundenes Beispiel liegt in
`demo/inhalte/mathe/prozentrechnung/` (das ist die öffentliche Klick-Demo).

## 1. Seiten bauen

Jeder Bereich ist eine **eigenständige HTML-Datei** (CSS und JavaScript eingebaut, `<meta charset="utf-8">`, gut am
Handy). Die Farben und Schriften von Prepped bekommt jede Seite automatisch (`public/prepped-inhalt.css`), solange
sie die gemeinsamen CSS-Variablen verwendet: `--paper`, `--card`, `--ink`, `--muted`, `--line`, `--accent`,
`--accent-soft`, `--good`, `--warn`, `--f-display`, `--f-body`, `--f-mono`. Hell- und Dunkelmodus über
`prefers-color-scheme` **und** `data-theme="light"/"dark"` auf `<html>`. Mehr dazu in
[docs/inhalt-design.md](docs/inhalt-design.md). Als Stilvorlage für eine KI eignet sich
`demo/inhalte/mathe/prozentrechnung/grundlagen/index.html`.

## 2. Ordnernamen

Ordnernamen werden zur Adresse: `inhalte/mathe/prozentrechnung/uebungen/` → `https://deine-domain/mathe/prozentrechnung/uebungen`.

- nur **Kleinbuchstaben a–z, Ziffern und Bindestriche**: `prozentrechnung`, `lineare-funktionen`, `stoff`
- **keine** Umlaute, Leerzeichen oder Großbuchstaben (statt `Übungen` → `uebungen`)
- Diese Namen sind für die Seite selbst reserviert und gehen **nicht** als Fach:
  `admin`, `api`, `konto`, `login`, `registrieren`, `pruefungen`, `suche`, `wuensche`,
  `fragen`, `mitschriften`, `chats`, `merkzettel`

## 3. `fach.json` (nur bei einem neuen Fach)

```json
{
  "name": "Mathe",
  "symbol": "∑",
  "reihenfolge": 2
}
```

## 4. `thema.json` im Thema-Ordner

```json
{
  "titel": "Prozentrechnung",
  "datum": "2026-11-01",
  "beschreibung": "Grundwert, Prozentsatz, Prozentwert.",
  "sichtbar": true,
  "demo": false
}
```

| Feld | Bedeutung |
|---|---|
| `titel` | Name des Themas. |
| `datum` | `JJJJ-MM-TT`, am besten der Tag, an dem das Thema im Unterricht beginnt. Die Themen werden danach sortiert (ältestes zuerst, nummeriert 1, 2, 3 …). |
| `beschreibung` | Ein, zwei Sätze (darf leer sein: `""`). |
| `sichtbar` | `false` = nur Admins sehen es (gut für Entwürfe). Im Admin-Bereich umschaltbar. |
| `demo` | *(optional)* `true` = das Thema erscheint auch in der **öffentlichen** Klick-Demo auf GitHub Pages. Weglassen oder `false` = nur auf der echten Seite mit Login. |
| `nachschlagen` | *(optional)* `true` = Nachschlage-Seite wie eine Formelsammlung, siehe unten. |
| `nurDemo` | *(optional)* `true` = das Thema sehen **nur** Besucher:innen der Demo (`/demo`). Für alle anderen (Schüler:innen, Lehrkräfte, Admin, Suche, Tutor) gibt es das Thema nicht; ein Fach mit nur solchen Themen taucht außerhalb der Demo gar nicht auf. Die Demo nimmt solche Themen bevorzugt. Beispiel: `inhalte/mathematik/`. |

## 5. `meta.json` in jedem Bereich-Ordner

```json
{
  "titel": "Übungen",
  "beschreibung": "Aufgaben mit Lösungen.",
  "symbol": "✏️",
  "reihenfolge": 2
}
```

| Feld | Bedeutung |
|---|---|
| `titel` | Name des Bereichs, z. B. „Kompletter Stoff“, „Lernkarten“, „Übungen“. |
| `beschreibung` | Kurzer Text auf der Kachel (optional). |
| `symbol` | Zeichen oder Emoji für die Kachel (optional). |
| `reihenfolge` | Kleinere Zahl = weiter vorne (optional, Standard 100). |
| `sichtbar` | *(optional)* `false` = nur Admins sehen den Bereich. |

Ist eine `thema.json` oder `meta.json` fehlerhaft (z. B. Komma vergessen), wird das Thema bzw. der Bereich nicht
angezeigt. Was nicht stimmt, steht in den Logs: `docker compose logs app | grep inhalte`

**Bilder und andere Dateien:** mit in den Bereich-Ordner legen und **relativ** einbinden (`<img src="diagramm.png">`).
Erlaubt sind u. a. png, jpg, svg, webp, gif, pdf, mp3, mp4. Auch sie sind nur für eingeloggte Nutzer abrufbar.

## 6. Veröffentlichen

Committen und pushen, dann auf dem Server im Ordner der Installation `bash scripts/deploy.sh`
(siehe [docs/betrieb.md](docs/betrieb.md)). Danach sind die neuen Seiten auch sofort suchbar, und der KI-Tutor
kennt den Text aller Bereiche des Themas. Was nur per JavaScript erzeugt wird, sieht er nicht – den Stoff also
auch als normalen Text in eine Seite schreiben.

- **Ändern:** Dateien bearbeiten, committen, `deploy.sh`.
- **Kurz verstecken:** im Admin-Bereich unter „Themen“ (für Themen und einzelne Bereiche, ohne Deploy).
- **Ganz entfernen:** Ordner löschen, committen, `deploy.sh`.

## Prüfungen (Schularbeit, Test, Stundenwiederholung …)

Welche Themen zu einer Prüfung kommen, steht **nicht** in der `thema.json`, sondern in einer eigenen Prüfung. Sie
erscheint im Menü „Prüfungen“, auf der Startseite und im Fach, mit Countdown und Links zu den Themen.

Am einfachsten im Browser (Admin → **Prüfungen**, kein Deploy nötig). Alternativ als Datei
`inhalte/<fach>/pruefungen.json`:

```json
[
  {
    "art": "Schularbeit",
    "titel": "1. Schularbeit",
    "datum": "2026-12-10",
    "themen": ["prozentrechnung", "lineare-funktionen"],
    "notiz": "Taschenrechner mitnehmen"
  }
]
```

| Feld | Bedeutung |
|---|---|
| `art` | Eine von: `Schularbeit`, `Test`, `Stundenwiederholung`, `Mündliche Prüfung`, `Sonstiges`. |
| `titel` | Name, max. 80 Zeichen. |
| `datum` | `JJJJ-MM-TT`. Ab dem Tag danach steht sie unter „Frühere Prüfungen“. |
| `themen` | Ordnernamen der Themen in diesem Fach (optional). Unbekannte Namen werden ignoriert. |
| `notiz` | *(optional)* Kurzer Hinweis, max. 500 Zeichen. |

Prüfungen aus der Datei tragen im Admin das Abzeichen „aus Datei“ und werden in der Datei geändert (danach
`deploy.sh`). Fehler in der Datei: `docker compose logs app | grep pruefungen`.

## Besondere Bereiche

**Probetest:** Ein Bereich mit dem Ordnernamen genau `probetest` (z. B. `inhalte/mathe/prozentrechnung/probetest/`).
Jede Prüfung mit diesem Thema bekommt dann den Knopf **„📝 Probetest machen“**. Der Probetest läuft komplett im
Browser; Punkte und Note werden nicht an den Server geschickt.

**Formelsammlung und andere Nachschlage-Seiten:** ein Thema mit `"nachschlagen": true` in der `thema.json`, z. B.
`inhalte/mathe/formelsammlung/` mit einem Bereich `formeln/`. Es steht nicht in der nummerierten Themenliste,
sondern im Fach oben als Knopf **📐** (und im Menü „Fächer“ ganz oben). Hat es nur einen Bereich, führt der Knopf
direkt dorthin.

**Übersetzungs-Trainer (z. B. Latein):** Jeder Text ist eine JSON-Datei in `<bereich>/texte/` mit allen Sätzen;
zu jedem Wort stehen Grundform, Bedeutung, Form und Satzglied, pro Satz die Zeilen nach der Einrückmethode, die
Musterübersetzung, Tipps und Konstruktionen. Das genaue Format steht in
[docs/uebersetzung-format.md](docs/uebersetzung-format.md). Nach jeder Änderung bauen:

```bash
node scripts/uebersetzung-bauen.mjs inhalte/<fach>/<thema>/<bereich>
```

Das Skript fasst alles zu `texte.json` zusammen und schreibt die Texte am Stück in die `index.html` des Bereichs
(zwischen `<!-- LESETEXT:ANFANG … -->` und `<!-- LESETEXT:ENDE -->`), damit Tutor und Suche sie kennen. Die
Trainer-Seite selbst (`index.html`) ist nicht Teil dieses Repositorys.
