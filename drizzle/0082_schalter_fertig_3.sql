-- Schulform, Klasse teilen und Bessere Erklärungen (Unklar, Tafel, Beispiel, Ratgeber-Karten, ruhigere Seite) gleich dauerhaft für alle (Entscheidung Alex 15.12.2026, Sammel-PR #170).
-- klasse_teilen bleibt für Schüler:innen ohne mind14=true trotzdem aus (UNTER14_AUS in lib/schalter.ts).
UPDATE "funktion_schalter" SET "stufe" = 'fertig', "schule_id" = NULL, "geaendert_am" = now() WHERE "stufe" IN ('tester', 'schule', 'alle') AND "schluessel" IN ('schulform','klasse_teilen','unklar_markieren','tafel_modus','ganzes_beispiel','ratgeber_karten','seite_ruhiger');
