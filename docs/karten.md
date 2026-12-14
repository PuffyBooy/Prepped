# Karten für den Baustein „Karte mit Orten“ (Schalter `karte`)

Der Baustein „Karte mit Orten“ (`components/bloecke/Karte.tsx`, Rechnungen in `lib/karte.ts`) zeigt Orte mit Markern:
**Erkunden** (Marker antippen → Erklärung, optional mit Zeitregler), **Aufdecken** (Orte nacheinander) und
**Setz den Pin** (Ort suchen, der Abstand in km wird mit Toleranz bewertet).

Datenschutz: Die Karte lädt **nichts** von fremden Servern – keine OpenStreetMap-, Google- oder sonstigen Kachelserver,
keine fremden Schriften (Glyphs) oder Symbole (Sprites). Es gibt zwei Kartengrundlagen:

| Grundlage | Wann | Wie |
|---|---|---|
| **PMTiles-Datei** (Protomaps-Basiskarte) | Datei `basis.pmtiles` liegt im Karten-Ordner | `maplibre-gl` + `pmtiles` (beide BSD-3-Clause, npm), nur auf Seiten mit Karte nachgeladen. Kacheln per HTTP-Range von `/api/karten/basis.pmtiles`, Worker von `/api/karten/maplibre-gl-worker.mjs`. Beschriftungen der Marker sind HTML. |
| **Umrisskarte (SVG)** | keine Datei (z. B. Tests/CI), oder der Browser kann kein WebGL | eingebaute, stark vereinfachte Umrisse aus `lib/karten/umrisse.json` (Welt-Länder 1:50 Mio. und Österreichs Bundesländer 1:10 Mio., Natural Earth, gemeinfrei, ~130 KB, nur bei Bedarf geladen). Gleiche Projektion (Web-Mercator) und Marker-Logik. |

Ob eine Datei da ist, fragt der Browser einmal pro Seite mit `HEAD /api/karten/basis.pmtiles`.

## Kartendatei ablegen

Ordner: Umgebungsvariable `KARTEN_ORDNER`, Standard `<UPLOAD_ORDNER>/karten` – im Docker-Betrieb also
`/app/uploads/karten` im Volume `mitschriften` (bleibt bei Updates erhalten). Dateiname: `basis.pmtiles`.

Die Route `app/api/karten/[datei]/route.ts` liefert nur Dateien `<name>.pmtiles` aus diesem Ordner, mit
`Accept-Ranges`, `206 Partial Content`, `ETag`/`If-Range` und nur mit Login-Cookie. Sie läuft am Proxy vorbei
(`proxy.ts`, matcher), weil eine Karte viele kleine Bereiche anfragt und sonst die API-Bremse pro IP (300/min, eine
Schule = oft eine IP) aufbrauchen würde.

### Ausschnitt mit dem pmtiles-CLI ziehen

Protomaps baut täglich eine Weltkarte (`https://build.protomaps.com/JJJJMMTT.pmtiles`, über 100 GB). Man lädt sie
**nicht** ganz herunter – das CLI holt per Range-Anfrage nur den gewünschten Ausschnitt (einmalig am Server, danach
fragt die App nie wieder bei Protomaps an):

```bash
# 1. pmtiles-CLI (go-pmtiles, BSD-3-Clause) holen: https://github.com/protomaps/go-pmtiles/releases
#    die Datei go-pmtiles_<VERSION>_Linux_x86_64.tar.gz der neuesten Version herunterladen, dann:
tar xzf pmtiles.tar.gz pmtiles

# 2. aktuellen Build wählen (Liste: https://maps.protomaps.com/builds/) und Ausschnitt ziehen
#    Europa bis Zoom 10 (~1–2 GB) – für Österreich allein reicht --bbox=9.4,46.3,17.2,49.1 --maxzoom=12 (~300 MB)
./pmtiles extract https://build.protomaps.com/20261214.pmtiles basis.pmtiles --bbox=-25,34,45,72 --maxzoom=10

# 3. prüfen und ablegen (Docker: in den Container des Dienstes app kopieren)
./pmtiles show basis.pmtiles
docker compose cp basis.pmtiles app:/app/uploads/karten/basis.pmtiles
```

Ohne Docker einfach nach `$KARTEN_ORDNER/basis.pmtiles` (bzw. `uploads/karten/basis.pmtiles`) kopieren. Ein Neustart
ist nicht nötig; beim nächsten Seitenaufruf nimmt die Karte die Datei. Zum Entfernen die Datei löschen – dann gibt es
wieder die Umrisskarte.

Kleinere Ausschnitte (niedrigerer `--maxzoom`) gehen auch; außerhalb des Ausschnitts bzw. über dem höchsten Zoom bleibt
die Karte leer bzw. unscharf. Für Schulzwecke reicht Europa bis Zoom 8–10.

## Lizenz und Namensnennung

- **Kartendaten:** © OpenStreetMap-Mitwirkende, Open Database License (ODbL) –
  <https://www.openstreetmap.org/copyright>. Die ODbL verlangt die Namensnennung: Der Baustein zeigt unter der Karte
  „Kartendaten © OpenStreetMap-Mitwirkende (ODbL) · Kartenbild Protomaps“, **sobald die PMTiles-Datei genutzt wird**.
  Wer die Datei weitergibt, gibt sie unter der ODbL weiter.
- **Protomaps-Basiskarte** (Schema und Build): Protomaps, <https://protomaps.com> – Daten wie oben (OSM, ODbL; dazu
  Natural Earth, gemeinfrei, und weitere freie Quellen laut Protomaps).
- **Umrisskarte** (`lib/karten/umrisse.json`): Natural Earth, gemeinfrei (public domain), <https://www.naturalearthdata.com>;
  unter der Karte steht „Umrisse: Natural Earth (gemeinfrei)“. Erzeugt aus `ne_50m_admin_0_countries` und
  `ne_10m_admin_1_states_provinces` (nur Österreich): Douglas-Peucker (0,2° bzw. 0,012°), nur Außenringe,
  Koordinaten auf 0,01° gerundet, die Antarktis und sehr kleine Inseln/Staaten (z. B. Liechtenstein, Malta) fallen weg.
- **Software:** `maplibre-gl` (BSD-3-Clause), `pmtiles` (BSD-3-Clause).

## Stil

`components/bloecke/KarteMaplibre.tsx` baut einen schlichten Stil aus den Farben der App (hell/dunkel): Meer, Land,
etwas Grün, Wasser, große Straßen ab Zoom 6, Landes- und Bundesländergrenzen. Keine Schrift-Ebenen – darum braucht es
keine Glyphs. Wer Ortsnamen auf der Karte möchte, müsste Glyphs selbst hosten (z. B. unter `public/karten/fonts/`) und
im Stil `glyphs` auf diese eigene Adresse setzen.
