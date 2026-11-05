# Neues Thema hinzufügen

Die Inhalte haben drei Ebenen. Am Code musst du nichts ändern, nur Ordner anlegen.

```
inhalte/
└── chemie/                         ← FACH
    ├── fach.json                   ← Name des Fachs (nur einmal pro Fach)
    └── kohlenwasserstoffe/         ← THEMA, z. B. eine Schularbeit
        ├── thema.json              ← Titel, Datum, „aktuelle Schularbeit“ …
        ├── stoff/                  ← BEREICH
        │   ├── index.html          ← die fertige HTML-Seite
        │   └── meta.json           ← Titel, Beschreibung, Reihenfolge
        ├── lernkarten/
        │   ├── index.html
        │   └── meta.json
        └── uebungen/
            ├── index.html
            └── meta.json
```

Auf der Seite sieht das so aus: **Chemie → Kohlenwasserstoffe → Lernkarten**.
Die aktuelle Schularbeit steht im Fach groß oben, darunter die früheren Themen.

## Schritt für Schritt

### 1. Seiten mit Claude erstellen

Lass dir von Claude für jeden Bereich eine **eigenständige HTML-Seite** bauen. Damit sie wie die
anderen aussieht, gib eine bestehende Seite als Beispiel mit, z. B.
`inhalte/chemie/kohlenwasserstoffe/lernkarten/index.html`. Ein Beispiel-Prompt:

> Hier ist meine Mitschrift zum Thema „Alkohole“ (Chemie). Mach daraus drei Lernseiten:
> „Kompletter Stoff“, „Lernkarten“ und „Übungen“. Gleicher Stil wie die angehängte Datei:
> kariertes Papier, blaue Tinte, Schriften Bricolage Grotesque / Atkinson Hyperlegible /
> JetBrains Mono, Hell- und Dunkelmodus über `prefers-color-scheme` **und**
> `data-theme="light"/"dark"` auf `<html>`. Jede Seite ist eine einzige HTML-Datei
> (CSS und JavaScript eingebaut), gut am Handy, mit `<meta charset="utf-8">`.

### 2. Ordner anlegen

Ordnernamen werden zur Adresse: `inhalte/chemie/alkohole/lernkarten/` →
`https://deine-domain/chemie/alkohole/lernkarten`.

Regeln für **alle** Ordnernamen (Fach, Thema, Bereich):
- nur **Kleinbuchstaben a–z, Ziffern und Bindestriche**: `alkohole`, `lineare-funktionen`, `stoff`
- **keine** Umlaute, Leerzeichen oder Großbuchstaben (statt `Übungen` → `uebungen`)
- Diese Namen sind für die Seite selbst reserviert und gehen **nicht** als Fach:
  `admin`, `api`, `konto`, `login`, `registrieren`

### 3. `thema.json` ins Thema-Ordner

```json
{
  "titel": "Alkohole",
  "datum": "2026-12-01",
  "beschreibung": "Ethanol & Co.: Aufbau, Namen und Eigenschaften.",
  "sichtbar": true,
  "aktuelleSchularbeit": true,
  "demo": false
}
```

| Feld | Bedeutung |
|---|---|
| `titel` | Name des Themas, z. B. der Stoff der Schularbeit. |
| `datum` | Format `JJJJ-MM-TT`. Neuere Themen stehen weiter oben. |
| `beschreibung` | Ein, zwei Sätze (darf leer sein: `""`). |
| `sichtbar` | `false` = nur du als Admin siehst es (gut für Entwürfe). Im Admin-Bereich umschaltbar. |
| `aktuelleSchularbeit` | `true` = steht im Fach ganz oben, groß und orange markiert. Nach der Schularbeit auf `false` setzen, dann rutscht es zu „Frühere Themen“. |
| `demo` | *(optional)* `true` = das Thema erscheint auch in der **öffentlichen** Klick-Demo auf GitHub Pages, die jeder im Internet sehen kann. Weglassen oder `false` = nur auf der echten Seite mit Login. |

### 4. `meta.json` in jeden Bereich-Ordner

```json
{
  "titel": "Lernkarten",
  "beschreibung": "Frage vorne, Antwort hinten.",
  "symbol": "🃏",
  "reihenfolge": 3
}
```

| Feld | Bedeutung |
|---|---|
| `titel` | Name des Bereichs, z. B. „Kompletter Stoff“, „Lernkarten“, „Übungen“. |
| `beschreibung` | Kurzer Text auf der Kachel (optional). |
| `symbol` | Zeichen oder Emoji für die Kachel (optional). |
| `reihenfolge` | Kleinere Zahl = weiter vorne (optional, Standard 100). |
| `sichtbar` | *(optional)* `false` = nur Admin sieht den Bereich. |

Ist eine `thema.json` oder `meta.json` fehlerhaft (z. B. Komma vergessen), wird das Thema bzw.
der Bereich einfach nicht angezeigt. In den Logs steht dann, was nicht stimmt:
`docker compose logs app | grep inhalte`

### 5. Neues Fach? Dann noch `fach.json`

Nur wenn es das Fach noch nicht gibt, z. B. `inhalte/mathe/fach.json`:

```json
{
  "name": "Mathe",
  "symbol": "∑",
  "reihenfolge": 2
}
```

### 6. Bilder oder andere Dateien (optional)

Lege sie mit in den Bereich-Ordner und binde sie **relativ** ein: `<img src="molekuel.png">`.
Erlaubt sind u. a. png, jpg, svg, webp, gif, pdf, mp3, mp4. Auch sie sind nur für eingeloggte
Nutzer abrufbar.

### 7. Hochladen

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

## Der KI-Tutor

Der Tutor kennt auf jeder Seite das **ganze Thema**: den Text aller Bereiche (Stoff, Lernkarten,
Übungen …). Was in einem Bereich nur per JavaScript erzeugt wird (Zufallsaufgaben, Zeichnungen),
sieht er nicht. Darum ist es gut, wenn der Stoff auch als normaler Text in einer Seite steht.

## Ändern oder entfernen

- **Ändern:** `index.html`, `thema.json` oder `meta.json` bearbeiten, committen, `deploy.sh`.
- **Kurz verstecken:** im Admin-Bereich unter „Themen“ (geht für ganze Themen und einzelne Bereiche, kein Deploy nötig).
- **Ganz entfernen:** Ordner löschen, committen, `deploy.sh`. Die alten Aufrufe bleiben in der Statistik.
