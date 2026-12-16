-- Schalter „klasse_teilen“ (lib/klasse-teilen.ts): Schüler:innen teilen selbst gebauten Stoff selbst mit ihrer Klasse,
-- ohne Freigabe durch Admin oder Lehrkraft. Gesetzt = selbst geteilt (kann zurückgezogen werden).
-- Nummer 0081 (0079 = Schalter fertig, 0080 = Schulform); „when“ im Journal liegt über allen anderen.
ALTER TABLE "thema_info" ADD COLUMN "selbst_geteilt_am" timestamp with time zone;
