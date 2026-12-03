-- Datenminimierung: Tokens von Google/Apple (access_token, refresh_token, id_token) braucht Prepped nach dem Login nie.
-- Neue werden nicht mehr gespeichert (lib/auth.ts databaseHooks.account), die schon gespeicherten leeren wir hier.
-- Die Verknüpfung selbst (provider_id, account_id) bleibt – Anmelden mit Google/Apple geht weiter wie bisher.
--
-- Zurück: nicht nötig (die Tokens kommen beim nächsten Login nicht wieder, weil der Haken sie nicht speichert).
UPDATE "account" SET "access_token" = NULL, "refresh_token" = NULL, "id_token" = NULL, "access_token_expires_at" = NULL, "refresh_token_expires_at" = NULL
WHERE "provider_id" <> 'credential' AND ("access_token" IS NOT NULL OR "refresh_token" IS NOT NULL OR "id_token" IS NOT NULL);
