-- Fertige Funktionen dauerhaft für alle (Entscheidung Alex 13.12.2026): alle Schalter, die noch auf „Nur Tester“,
-- „Eine Schule“ oder „Alle“ (mit Beta) standen, auf „Dauerhaft für alle“. Ausgenommen: Mit Google/Apple anmelden.
-- Bewusst abgeschaltete Schalter („aus“) bleiben aus. Notfall-Aus geht weiter im Admin → Tester & Schalter.
--
-- Zurück: im Admin einzeln auf „Nur Tester“ stellen.
UPDATE "funktion_schalter" SET "stufe" = 'fertig', "schule_id" = NULL, "geaendert_am" = now() WHERE "stufe" IN ('tester', 'schule', 'alle') AND "schluessel" IN ('feedback_knopf','schueler_upload','selbst_bauen','fehler_melden','eltern_zustimmung','teilen','pruefungskalender','wer_lernt_was','challenges','einladungslinks','baukasten_schueler','avatar','mini_profil','gruppe_einladen_name','lernseiten_ansichten','einladen_programm','sprachen_trainer','mathe_interaktiv','faecher_bausteine','baukasten_modi','app_installieren','probeschularbeit','notenrechner','tagesziel','mitdenken','umfragen');
