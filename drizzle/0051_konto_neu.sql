-- Konto neu (Profil- und Einstellungsseite in Bereichen): Farbe des Profilbilds. Nur ergänzend, die alte Version läuft weiter.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   ALTER TABLE "user" DROP COLUMN "bild_farbe";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
ALTER TABLE "user" ADD COLUMN "bild_farbe" text;
