-- Schuladressen aus dem BEV-Adressregister (lib/bev-adressen.ts): Stichtag, aus dem Straße und PLZ stammen.
-- null = von Hand eingetragen oder keine Adresse – dann überschreibt der Abgleich nichts.
--
-- Zurück (Umkehr-SQL, nur nach backup.sh und mit der alten Version):
--   ALTER TABLE "schule" DROP COLUMN "adresse_stand";
--   DELETE FROM drizzle.__drizzle_migrations WHERE id = (SELECT max(id) FROM drizzle.__drizzle_migrations);
ALTER TABLE "schule" ADD COLUMN "adresse_stand" date;