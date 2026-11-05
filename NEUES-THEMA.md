# Neues Thema hinzufügen

Ein Thema ist **ein Ordner** mit zwei Dateien. Am Code musst du nichts ändern.

```
inhalte/
└── chemie/                        ← das Fach
    ├── fach.json                  ← Name des Fachs (nur einmal pro Fach)
    └── alkohole/                  ← dein neues Thema
        ├── index.html             ← die fertige Themen-Seite
        └── meta.json              ← Titel, Datum, Beschreibung, sichtbar
```

## Schritt für Schritt

### 1. Themen-Seite mit Claude erstellen

Lass dir von Claude eine **eigenständige HTML-Seite** bauen. Damit sie wie die anderen
aussieht, gib eine der Vorlagen mit, z. B. `vorlagen/kw-uebungen.html`. Ein Beispiel-Prompt:

> Erstelle eine interaktive Lernseite zum Thema „Alkohole“ für die 6. Klasse (Chemie).
> Gleicher Stil wie die angehängte Datei: kariertes Papier, blaue Tinte, Schriften Bricolage
> Grotesque / Atkinson Hyperlegible / JetBrains Mono, Hell- und Dunkelmodus über
> `prefers-color-scheme` **und** `data-theme="light"/"dark"` auf `<html>`.
> Alles in einer einzigen HTML-Datei (CSS und JavaScript eingebaut), gut am Handy.

Speichere das Ergebnis als `index.html`.

### 2. Ordner anlegen

Der **Ordnername** wird zur Adresse: `inhalte/chemie/alkohole/` → `https://deine-domain/chemie/alkohole`.

Regeln für Ordnernamen (Fach und Thema):
- nur **Kleinbuchstaben a–z, Ziffern und Bindestriche**: `alkohole`, `lineare-funktionen`, `ww2-ursachen`
- **keine** Umlaute, Leerzeichen oder Großbuchstaben (statt `Übungen` → `uebungen`)
- Diese Namen sind für die Seite selbst reserviert und gehen **nicht** als Fach:
  `admin`, `api`, `konto`, `login`, `registrieren`

### 3. `meta.json` schreiben

```json
{
  "titel": "Alkohole",
  "datum": "2026-11-20",
  "beschreibung": "Ethanol & Co.: Aufbau, Namen und Eigenschaften.",
  "sichtbar": true,
  "aktuelleSchularbeit": true,
  "demo": false
}
```

| Feld | Bedeutung |
|---|---|
| `titel` | Wird in der Liste und oben in der Leiste angezeigt. |
| `datum` | Format `JJJJ-MM-TT`. Neuere Themen stehen weiter oben. |
| `beschreibung` | Ein, zwei Sätze für die Themenliste (darf leer sein: `""`). |
| `sichtbar` | `false` = nur du als Admin siehst es (gut für Entwürfe). Im Admin-Bereich umschaltbar. |
| `aktuelleSchularbeit` | `true` = steht ganz oben mit dem orangen Hinweis „Aktuelle Schularbeit“. Nach der Schularbeit auf `false` setzen. |
| `demo` | *(optional)* `true` = das Thema erscheint auch in der **öffentlichen** Klick-Demo auf GitHub Pages, die jeder im Internet sehen kann. Weglassen oder `false` = nur auf der echten Seite mit Login. |

Ist die `meta.json` fehlerhaft (z. B. Komma vergessen), wird das Thema einfach nicht angezeigt.
In den Logs steht dann, was nicht stimmt: `docker compose logs app | grep inhalte`

### 4. Neues Fach? Dann noch `fach.json`

Nur wenn es das Fach noch nicht gibt, z. B. `inhalte/mathe/fach.json`:

```json
{
  "name": "Mathe",
  "symbol": "∑",
  "reihenfolge": 2
}
```

`symbol` ist ein Zeichen oder Emoji für die Kachel (optional), `reihenfolge` bestimmt die
Position auf der Startseite (kleinere Zahl = weiter vorne). Fehlt die Datei, wird der
Ordnername als Name verwendet.

### 5. Bilder oder andere Dateien (optional)

Lege sie mit in den Themen-Ordner und binde sie **relativ** ein:
`<img src="molekuel.png">`. Erlaubt sind u. a. png, jpg, svg, webp, gif, pdf, mp3, mp4.
Auch sie sind nur für eingeloggte Nutzer abrufbar.

### 6. Hochladen

Auf deinem Computer:

```bash
git add inhalte/
```

```bash
git commit -m "Neues Thema: Alkohole"
```

```bash
git push
```

Dann auf dem Server:

```bash
cd ~/SacreLernen && bash scripts/deploy.sh
```

Fertig. Das Thema ist nach ein bis zwei Minuten online.

## Thema ändern oder entfernen

- **Ändern:** `index.html` oder `meta.json` bearbeiten, committen, `deploy.sh`.
- **Kurz verstecken:** im Admin-Bereich unter „Themen“ auf „Verstecken“ klicken (kein Deploy nötig).
- **Ganz entfernen:** Ordner löschen, committen, `deploy.sh`. Die alten Aufrufe bleiben in der Statistik.

## Lokal ausprobieren (optional)

Wenn du die Seite lokal laufen hast (siehe README, „Lokal entwickeln“), erscheint ein neuer
Ordner in `inhalte/` sofort, ohne Neustart.
