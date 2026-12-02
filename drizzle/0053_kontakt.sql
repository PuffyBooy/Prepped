-- Etappe 6: Kontaktformular (/kontakt) speichert ins Feedback-Postfach, auch ohne Konto. Nur ergänzend.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   ALTER TABLE "feedback" DROP COLUMN "kontakt_name", DROP COLUMN "kontakt_email";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
ALTER TABLE "feedback" ADD COLUMN "kontakt_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "feedback" ADD COLUMN "kontakt_email" text DEFAULT '' NOT NULL;