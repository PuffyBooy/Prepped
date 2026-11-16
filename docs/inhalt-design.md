# Design der Inhaltsseiten („Prepped“)

Jede Lernseite (`inhalte/<fach>/<thema>/<bereich>/index.html`) ist eine eigenständige HTML-Datei.
Damit alle gleich aussehen, halten sie sich an diese Regeln. Die App hängt zusätzlich
`public/prepped-inhalt.css` an (Sicherheitsnetz für Farben/Schriften), aber jede Seite soll auch
**ohne** diese Datei richtig aussehen (z. B. in der Demo oder lokal geöffnet).

## 1. Farben und Schriften (immer genau diese Variablen)

```css
:root{
  --paper:#f2f2ec; --grid:transparent; --ink:#111111; --muted:#55554f; --card:#ffffff; --line:#e4e4de;
  --accent:#111111; --accent-soft:rgba(198,244,50,.55); --lime:#c6f432;
  --pi:#d9431f; --pi-soft:rgba(255,90,54,.14);
  --good:#1e7a3c; --good-soft:rgba(30,122,60,.12); --warn:#c8341b; --warn-soft:rgba(200,52,27,.10);
  --f-display:"Inter Tight","Segoe UI",system-ui,sans-serif;
  --f-body:"Inter","Segoe UI",system-ui,sans-serif;
  --f-mono:"JetBrains Mono",ui-monospace,Menlo,monospace;
  --radius:20px; --radius-s:12px;
}
/* dunkel – beide Varianten (prefers-color-scheme ohne data-theme="light" UND data-theme="dark") */
  --paper:#121211; --ink:#f2f2ec; --muted:#a8a8a0; --card:#1c1c1a; --line:#2e2e2a;
  --accent:#c6f432; --accent-soft:rgba(198,244,50,.16); --lime:#c6f432;
  --pi:#ff8a6b; --pi-soft:rgba(255,138,107,.16); --good:#6fd08c; --good-soft:rgba(111,208,140,.14);
  --warn:#ff7a5c; --warn-soft:rgba(255,122,92,.14); color-scheme:dark;
```

Seiteneigene Zusatzfarben (z. B. `--lila`, `--tuerkis` für Satzglieder, Atomfarben) bleiben erlaubt,
wenn sie in hell **und** dunkel mindestens 4,5:1 Kontrast zum Hintergrund haben.

Schriften und KaTeX werden **selbst ausgeliefert** (Datenschutz: keine Anfragen an Google oder externe CDNs):
`<link rel="stylesheet" href="/fonts/fonts.css">` (Inter, Inter Tight, JetBrains Mono, Literata) und für Formeln
`/katex/katex.min.css`, `/katex/katex.min.js`, `/katex/contrib/auto-render.min.js`. **Keine** Links zu
fonts.googleapis.com, cdn.jsdelivr.net o. Ä. Die Demo schreibt diese Pfade beim Bauen auf relative Pfade um.

**Kein Karopapier mehr:** `body` hat nur `background:var(--paper)`, kein `background-image`.

## 2. Bausteine (überall gleich aussehen)

| Baustein | Aussehen |
|---|---|
| Seitenrahmen `.wrap` | `max-width` 860–960 px, `padding: 32px 16px 80px`, `gap` 20–28 px |
| Kopf | Oben eine **Kicker-Zeile** (13 px, 600, Großbuchstaben, `letter-spacing:.12em`, `--muted`), z. B. „CHEMIE · KOHLENWASSERSTOFFE · LERNKARTEN“; dann `h1`; darunter `.lead` (18 px, `--muted`, max. 60ch) |
| Überschriften | `--f-display`; `h1` 800, `clamp(34px,6vw,54px)`, `letter-spacing:-.04em`, `line-height:1.04`; `h2` 700, `clamp(24px,4vw,30px)`, `letter-spacing:-.02em`; `h3` 700, 19 px |
| Text | `--f-body`, 16.5–17 px, `line-height:1.6` |
| Karte / Kasten | `background:var(--card); border:1px solid var(--line); border-radius:var(--radius); padding:20px 22px` – **kein** Schatten, kein farbiger Rand links |
| Hervorgehobener Kasten (Merke, Definition, Satz) | wie Karte, dazu oben ein Etikett-Chip (siehe Chip); „Merke“/„Tipp“ bekommen `background:var(--accent-soft)` statt Rahmen |
| Warnung / Typischer Fehler | `background:var(--warn-soft)`, Text `--ink`, Etikett in `--warn` |
| Primärknopf | `background:var(--ink); color:var(--card); border:0; border-radius:var(--radius-s); padding:10px 18px; font-weight:600; min-height:44px` (dunkel: automatisch hell auf dunkel, weil `--ink` hell wird – Text dann `--paper`) |
| Zweitknopf | `background:transparent; border:1px solid var(--line); color:var(--ink)`; Hover: `border-color:var(--ink)` |
| Chip / Etikett | `background:var(--lime); color:#111; border-radius:999px; padding:4px 10px; font-size:13px; font-weight:700` |
| Auswahl-Pillen (Tabs, Modi) | Ruhezustand wie Zweitknopf mit `border-radius:999px`; aktiv: `background:var(--ink); color:var(--card)` |
| Inhaltsverzeichnis `nav.toc` | sticky oben, `background:var(--paper)`, Links als Text (`--muted`, 15 px), aktiver/hover Link `--ink` mit 2 px Unterstrich in `--ink`; horizontal scrollbar am Handy |
| `<details>`/Lösung | Karte; `summary` 600, mit „+“/„−“ rechts statt Dreieck; geöffnet: Trennlinie `--line` |
| Eingabefelder | `background:var(--paper); border:1px solid var(--line); border-radius:var(--radius-s); padding:10px 12px; font:inherit`; Fokus: `outline:3px solid var(--accent-soft); border-color:var(--ink)` |
| Richtig/Falsch | richtig: `--good-soft` Hintergrund + `--good` Text/Icon; falsch: `--warn-soft` + `--warn` |
| Fortschritt | Balken 10 px hoch, Spur `--line`, Füllung `--ink` (dunkel: `--lime`); Zahlen in `--f-display` 800 |
| Tabellen | Kopfzeile `--f-display` 700, 14 px, `--muted`; Zeilen durch 1 px `--line` getrennt; breite Tabellen in `overflow-x:auto`-Box |
| Fußzeile | kleine Zeile `--muted` mit Quelle/Hinweis, oben 1 px `--line` |

Ecken: Karten 20 px, Knöpfe/Felder 12 px, Chips/Pillen 999 px. Abstände in 4er-Schritten.
Icons: einfache Strich-SVGs oder Text, **keine Emojis in Überschriften** (Emojis in `meta.json`-Symbolen sind ok).

## 3. Seitenarten („Arten“)

Jede Seite gehört zu einer Art und folgt deren Aufbau:

1. **Stoff / Erklärseite** (`stoff`, `einfach-erklaert`, `hintergrund`): Kopf → `nav.toc` → Abschnitte mit `h2` (nummeriert „1 · …“), Karten für Definitionen, „Das Wichtigste auf einen Blick“ am Ende.
2. **Lernkarten / Vokabeln**: Kopf → Steuerleiste (Pillen: Themen/Richtung, Zähler „12 / 60“, Fortschrittsbalken) → **eine große Karte** in der Mitte (Vorderseite `--card`, Rückseite `background:var(--ink); color:var(--card)`), darunter zwei große Knöpfe „Nochmal“ (Zweitknopf) / „Gewusst“ (Primärknopf) → „Alle Karten als Liste“ in `<details>`.
3. **Übungen**: Kopf → Pillen-Navigation der Übungsarten → pro Übung eine Karte: Aufgabe, Eingabe, Knöpfe „Prüfen“ (primär) · „Tipp“ · „Lösungsweg“ · „Neue Aufgabe“ (zweit), Ergebnis-Box richtig/falsch, Punktestand als Chip.
4. **Probetest**: Startkarte (Länge/Zeit als Pillen, großer Primärknopf) → Test mit fixer Leiste oben (Zeit, Fortschritt) → Ergebnis: große Note/Punktzahl in `--f-display` 800, Tabelle nach Bereichen, Lösungen in `<details>`.
5. **Trainer** (Übersetzungs-Trainer, Syntax, Formen): Kopf → Auswahlleiste (Pillen) → Arbeitskarten pro Satz/Aufgabe; Hilfen (Tipp, Lösung, Tutor) als Zweitknöpfe in einer Reihe.
6. **Nachschlagen** (Formelsammlung): Kopf → Suchfeld (groß, 48 px) → Kapitel als Karten mit Formel-Tabellen.

## 4. Pflicht

- Hell/dunkel über `prefers-color-scheme` **und** `data-theme` auf `<html>`.
- Am Handy (360 px) kein seitliches Scrollen; Touch-Ziele ≥ 44 px.
- Kontrast Text ≥ 4,5:1 in hell und dunkel (auch kleine graue Texte).
- Funktionen, `localStorage`-Schlüssel, IDs/Klassen, die das JavaScript oder Tests benutzen, und
  die statischen Inhalte für den Tutor bleiben unverändert – das Redesign ändert **nur Aussehen**.
