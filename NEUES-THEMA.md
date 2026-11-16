# Neues Thema hinzufügen

> **Einfacher:** Im Browser unter *Unterricht → Mein Stoff* (Baukasten) Themen anlegen, Material hochladen und Seiten
> selbst oder mit der KI bauen – ohne Code und ohne Server-Zugang (siehe README, „Baukasten“). Diese Anleitung hier ist
> für fertige HTML-Seiten im Ordner `inhalte/`.

Die Inhalte haben drei Ebenen. Am Code musst du nichts ändern, nur Ordner anlegen.

```
inhalte/
└── chemie/                         ← FACH
    ├── fach.json                   ← Name des Fachs (nur einmal pro Fach)
    ├── pruefungen.json             ← (optional) Schularbeiten, Tests … – siehe unten
    └── kohlenwasserstoffe/         ← THEMA, z. B. ein Kapitel
        ├── thema.json              ← Titel, Datum (= Reihenfolge), Beschreibung …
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
Im Fach stehen die Themen nach Datum sortiert, so wie sie im Unterricht kommen. Welche Themen zu
welcher Schularbeit oder welchem Test gehören, legst du als **Prüfung** fest (siehe [Prüfungen](#prüfungen-schularbeit-test-stundenwiederholung-)).

## Schritt für Schritt

### 1. Seiten mit Claude erstellen

Lass dir von Claude für jeden Bereich eine **eigenständige HTML-Seite** bauen. Damit sie wie die
anderen aussieht, gib eine bestehende Seite als Beispiel mit, z. B.
`inhalte/chemie/kohlenwasserstoffe/lernkarten/index.html`. Die Farben und Schriften von „Prepped“
bekommt jede Seite automatisch (`public/prepped-inhalt.css` überschreibt die gemeinsamen Variablen),
solange sie diese Variablen verwendet. Ein Beispiel-Prompt:

> Hier ist meine Mitschrift zum Thema „Alkohole“ (Chemie). Mach daraus drei Lernseiten:
> „Kompletter Stoff“, „Lernkarten“ und „Übungen“. Gleicher Stil wie die angehängte Datei:
> verwende die gemeinsamen CSS-Variablen (--paper, --card, --ink, --muted, --line, --accent,
> --accent-soft, --good, --warn, --f-display, --f-body, --f-mono) für alle Farben und Schriften,
> Hell- und Dunkelmodus über `prefers-color-scheme` **und**
> `data-theme="light"/"dark"` auf `<html>`. Jede Seite ist eine einzige HTML-Datei
> (CSS und JavaScript eingebaut), gut am Handy, mit `<meta charset="utf-8">`.

### 2. Ordner anlegen

Ordnernamen werden zur Adresse: `inhalte/chemie/alkohole/lernkarten/` →
`https://deine-domain/chemie/alkohole/lernkarten`.

Regeln für **alle** Ordnernamen (Fach, Thema, Bereich):
- nur **Kleinbuchstaben a–z, Ziffern und Bindestriche**: `alkohole`, `lineare-funktionen`, `stoff`
- **keine** Umlaute, Leerzeichen oder Großbuchstaben (statt `Übungen` → `uebungen`)
- Diese Namen sind für die Seite selbst reserviert und gehen **nicht** als Fach:
  `admin`, `api`, `konto`, `login`, `registrieren`, `pruefungen`, `suche`, `wuensche`,
  `fragen`, `mitschriften`, `chats`, `merkzettel`

### 3. `thema.json` ins Thema-Ordner

```json
{
  "titel": "Alkohole",
  "datum": "2026-12-01",
  "beschreibung": "Ethanol & Co.: Aufbau, Namen und Eigenschaften.",
  "sichtbar": true,
  "demo": false
}
```

| Feld | Bedeutung |
|---|---|
| `titel` | Name des Themas, z. B. der Stoff der Schularbeit. |
| `datum` | Format `JJJJ-MM-TT`, am besten der Tag, an dem ihr das Thema angefangen habt. Die Themen werden danach sortiert: **so wie sie im Unterricht kommen** (ältestes zuerst, nummeriert 1, 2, 3 …). |
| `beschreibung` | Ein, zwei Sätze (darf leer sein: `""`). |
| `sichtbar` | `false` = nur du als Admin siehst es (gut für Entwürfe). Im Admin-Bereich umschaltbar. |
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

## Prüfungen (Schularbeit, Test, Stundenwiederholung …)

Welche Themen zu einer Prüfung kommen, legst du **nicht** in `thema.json` fest, sondern als
eigene Prüfung. Die erscheint dann oben im Menü „Prüfungen“, auf der Startseite und im Fach,
mit Countdown („in 5 Tagen“) und Links zu allen Themen, die drankommen.

**Weg 1 – im Admin-Bereich (am einfachsten, kein Deploy nötig):**
Admin → **Prüfungen** → Fach, Art, Titel und Datum wählen, Themen anhaken, speichern.
Bearbeiten und Löschen gehen dort auch.

**Weg 2 – als Datei im Git:** `inhalte/<fach>/pruefungen.json`, z. B. `inhalte/chemie/pruefungen.json`:

```json
[
  {
    "art": "Schularbeit",
    "titel": "1. Schularbeit",
    "datum": "2026-12-10",
    "themen": ["kohlenwasserstoffe", "alkohole"],
    "notiz": "Taschenrechner mitnehmen"
  },
  {
    "art": "Test",
    "titel": "Test Alkane",
    "datum": "2026-11-20",
    "themen": ["kohlenwasserstoffe"]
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

Prüfungen aus der Datei siehst du im Admin mit dem Abzeichen „aus Datei“; geändert werden sie in
der Datei (danach `deploy.sh`). Ein Tippfehler in der Datei? Dann steht in
`docker compose logs app | grep pruefungen`, welcher Eintrag nicht passt.

## Formelsammlung und andere Nachschlage-Seiten

Eine Formelsammlung ist ein Thema mit `"nachschlagen": true` in der `thema.json`, z. B.
`inhalte/chemie/formelsammlung/thema.json` mit einem Bereich `formeln/`. So ein Thema steht
**nicht** in der nummerierten Themenliste, sondern im Fach oben als Knopf **📐 Formelsammlung**
(und im Menü „Fächer“ ganz oben). Hat es nur einen Bereich, führt der Knopf direkt dorthin.

```json
{
  "titel": "Formelsammlung",
  "datum": "2026-09-01",
  "beschreibung": "Alle wichtigen Formeln zum Nachschlagen.",
  "nachschlagen": true
}
```

Neue Formeln? Einfach `inhalte/<fach>/formelsammlung/formeln/index.html` erweitern lassen
(Claude die Datei und den neuen Stoff geben).

## Aus hochgeladenen Mitschriften Seiten machen

1. Admin-Bereich → **Mitschriften** → Datei herunterladen (bei GoodNotes am besten als PDF).
2. Claude die Datei geben, dazu eine bestehende Seite als Vorlage, z. B.:
   > Mach aus dieser Mitschrift eine Seite „Kompletter Stoff“ im Stil der Vorlage. Korrigier
   > fachliche Fehler und markier sie. Dazu Lernkarten und Übungen mit Beispielen.
3. Ordner anlegen wie oben (Schritt 2 bis 4), committen, `deploy.sh`.
4. Zurück im Admin bei der Datei auf **Verarbeitet** drücken. Die Person sieht das dann.

## Übersetzungs-Trainer (Latein und andere Sprachen)

Vorbild: `inhalte/latein/christen-im-roemischen-reich/uebersetzen/`. Jeder Text ist eine
JSON-Datei in `uebersetzen/texte/` mit allen Sätzen, und zu jedem Wort stehen dort
Grundform, Bedeutung, Form und Satzglied. Pro Satz gibt es die Zeilen nach der
Einrückmethode, die Musterübersetzung, Tipps und Konstruktionen. Das genaue Format steht in
`docs/uebersetzung-format.md`.

So kommt ein neuer Text dazu:

1. Fotos oder Scans der Buchseiten und die Wortangaben an Claude geben, dazu
   `docs/uebersetzung-format.md` und eine bestehende Textdatei als Beispiel:
   > Erstell nach diesem Format die Datei für den Text auf S. 166. Jedes Wort bestimmen,
   > Einrückmethode, Musterübersetzung, Tipps. Wortangaben aus dem Buch verwenden.
2. Die Datei nach `uebersetzen/texte/<name>.json` legen.
3. Bauen (fasst alles zu `texte.json` zusammen und schreibt die Texte am Stück in die Seite,
   damit Tutor und Suche sie kennen):

   ```bash
   node scripts/uebersetzung-bauen.mjs inhalte/latein/<thema>/uebersetzen
   ```

4. Committen, `deploy.sh`. Die Vokabeln-Seite nimmt die neuen Wörter automatisch mit.

Für ein neues Lateinthema einfach den ganzen Ordner `christen-im-roemischen-reich` kopieren,
`thema.json` anpassen, die alten Dateien in `texte/` löschen und die neuen hineinlegen.

## Probetest für ein Thema

Ein Probetest ist einfach ein weiterer **Bereich** mit dem Ordnernamen `probetest`, z. B.
`inhalte/chemie/alkohole/probetest/` (mit `index.html` und `meta.json` wie oben). Heißt der Ordner
genau so, bekommt jede Prüfung mit diesem Thema oben den Knopf **„📝 Probetest machen“**.

Vorlage ist `inhalte/chemie/kohlenwasserstoffe/probetest/index.html`. Gib sie Claude mit und
schreib dazu, z. B.:

> Bau mir nach dieser Vorlage einen Probetest für das Thema „Alkohole“. Nimm als Stoff die
> Seite im Anhang. Gleiche Bedienung (Länge wählen, Zeitlimit, Abgeben, Punkte, Note, Lösungen),
> aber andere Aufgaben und Kategorien. Die Antworten müssen fachlich stimmen.

Der Probetest läuft komplett im Browser: Punkte und Note werden **nicht** an den Server
geschickt, nur die letzten 5 Ergebnisse merkt sich der Browser selbst.

## Wunsch-Box

Unter **Wünsche** (oben in der Leiste, am Handy im Menü) und unten auf jeder Thema-Seite kann
jede und jeder reinschreiben, was noch fehlt. Andere drücken „👍 Ich auch“. Du siehst alles
im Admin-Bereich unter **Wünsche**, mit Namen und sortiert nach Stimmen. Wenn du etwas
umgesetzt hast: kurze Antwort eintippen („Ist jetzt bei Übungen drin“) und **Erledigt**
drücken. Die Klasse sieht dann den Wunsch mit deiner Antwort unter „Erledigt“.

## Suche

Die Suche oben (am Handy: Lupe) durchsucht Fächer, Themen, Bereiche, Prüfungen **und den Text
aller Bereiche**. Groß/klein und Umlaute sind egal („huckel“ findet „Hückel“). Bei mehreren
Wörtern müssen alle vorkommen. Neue Themen sind nach `deploy.sh` sofort suchbar.

## Der KI-Tutor

Der Tutor kennt auf jeder Seite das **ganze Thema**: den Text aller Bereiche (Stoff, Lernkarten,
Übungen …). Was in einem Bereich nur per JavaScript erzeugt wird (Zufallsaufgaben, Zeichnungen),
sieht er nicht. Darum ist es gut, wenn der Stoff auch als normaler Text in einer Seite steht.

## Ändern oder entfernen

- **Ändern:** `index.html`, `thema.json`, `meta.json` oder `pruefungen.json` bearbeiten, committen, `deploy.sh`.
- **Kurz verstecken:** im Admin-Bereich unter „Themen“ (geht für ganze Themen und einzelne Bereiche, kein Deploy nötig).
- **Ganz entfernen:** Ordner löschen, committen, `deploy.sh`. Die alten Aufrufe bleiben in der Statistik.
