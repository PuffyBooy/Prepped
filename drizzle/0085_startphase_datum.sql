-- Startphase endet überall am 30.1.2027 (Test-Bericht 17.12.2026: öffentlich 30.1., eingeloggt 31.8.). Das Datum steht in der
-- Einstellung „plaene_startphase“ (Admin → Pläne). Vorhandene Einstellung: nur „bis“ ändern; keine: mit den Vorgaben anlegen.
INSERT INTO "einstellung" ("schluessel", "wert")
VALUES ('plaene_startphase', '{"an":true,"bis":"2027-01-30","vorlaufTage":30,"gruenderMonate":3}')
ON CONFLICT ("schluessel") DO UPDATE
SET "wert" = (COALESCE(NULLIF("einstellung"."wert", '')::jsonb, '{}'::jsonb) || '{"bis":"2027-01-30"}'::jsonb)::text,
    "aktualisiert_am" = now();
