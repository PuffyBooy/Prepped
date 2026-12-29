-- Genetik zum Üben, Ruhigere Heute-Seite und Funktions-Tipps dauerhaft für alle (Entscheidung Alex 29.12.2026, Sammel-PR).
-- Gespeicherte Stufen „Nur Tester“, „Eine Schule“ oder „Alle“ werden „Dauerhaft für alle“; bewusst abgeschaltete („aus“) bleiben aus.
-- Zurück: im Admin → Tester & Schalter einzeln auf „Nur Tester“ stellen.
UPDATE "funktion_schalter" SET "stufe" = 'fertig', "schule_id" = NULL, "geaendert_am" = now() WHERE "stufe" IN ('tester', 'schule', 'alle') AND "schluessel" IN ('genetik','heute_ruhiger','funktions_tipps','tafel_modus');
