-- Schalter „wochenziel“ (lib/wochenziel.ts): Lerntage pro Woche (3, 4 oder 5), im Konto wählbar. Die Tabelle hat schon
-- Row Level Security (drizzle/0059_probeschularbeit.sql) – nur die eigene Zeile.
-- Nummer 0078 (nach 0077_gemeinsam_lernen); „when“ im Journal liegt bewusst über allen anderen.
ALTER TABLE "dranbleiben" ADD COLUMN "wochen_ziel" integer DEFAULT 5 NOT NULL;
