-- Etappe 15: Baukasten Einfach/Profi (Schalter baukasten_modi).
--   user.baukasten_modus: gemerkte Wahl „einfach“ oder „profi“; null = Vorgabe (Lehrkraft/Admin Profi, sonst Einfach)
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   ALTER TABLE "user" DROP COLUMN "baukasten_modus";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
ALTER TABLE "user" ADD COLUMN "baukasten_modus" text;
