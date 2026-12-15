-- Schalter „klasse_teilen“ (lib/klasse-teilen.ts): Schüler:innen teilen selbst gebauten Stoff selbst mit ihrer Klasse,
-- ohne Freigabe durch Admin oder Lehrkraft. Gesetzt = selbst geteilt (kann zurückgezogen werden).
-- Nummer 0080 (0079 ist im offenen PR #166); „when“ im Journal liegt bewusst über allen anderen.
ALTER TABLE "thema_info" ADD COLUMN "selbst_geteilt_am" timestamp with time zone;
