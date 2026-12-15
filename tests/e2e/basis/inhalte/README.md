# Test-Inhalte

Nur für die Browser-Tests (`tests/e2e`). `lauf.sh` setzt `INHALTE_ORDNER` auf diesen Ordner, damit die Tests
nicht vom echten Ordner `inhalte/` abhängen. Die Seiten sind kurz und eigens für die Tests geschrieben – kein Lernstoff.

Ordnernamen nicht umbenennen: Tests und Grunddaten (`../daten.sql`) verweisen darauf.

`mathematik/demo-steigung`, `mathematik/demo-tangente` und das ganze Fach `astronomie` haben `"nurDemo": true`: Nur
Demo-Konten sehen sie (die Demo nimmt die beiden Mathe-Themen für Schularbeit und Test). p205 prüft, dass alle
anderen davon nichts sehen.
