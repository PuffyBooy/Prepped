-- Row-Level-Security für die persönlichen Tabellen.
--
-- Wie es wirkt: Die App verbindet sich als Besitzer der Tabellen (Superuser im Docker-Postgres) – der ignoriert RLS.
-- Für jede Abfrage einer angemeldeten Person auf eine dieser Tabellen wechselt lib/db/index.ts in einer Transaktion
-- auf die Rolle prepped_nutzer und setzt app.user_id / app.rolle. Nur für prepped_nutzer gelten die Regeln unten.
-- Hintergrund-Jobs, Login und Links ohne Anmeldung (Kalender-Abo, Abmelde-Link) laufen weiter als Besitzer.
-- Bewusst KEINE Regel mit USING (true).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'prepped_nutzer') THEN
    CREATE ROLE prepped_nutzer NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
  END IF;
END $$;--> statement-breakpoint
-- Der App-Benutzer darf auf diese Rolle wechseln (für einen Superuser ohnehin erlaubt)
DO $$
BEGIN
  EXECUTE format('GRANT prepped_nutzer TO %I', current_user);
END $$;--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO prepped_nutzer;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO prepped_nutzer;--> statement-breakpoint
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO prepped_nutzer;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO prepped_nutzer;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO prepped_nutzer;--> statement-breakpoint

-- Wer bin ich? (gesetzt pro Transaktion von lib/db/index.ts; ohne Wert: niemand)
CREATE OR REPLACE FUNCTION prepped_ich() RETURNS text LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.user_id', true), '')
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION prepped_ist_admin() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('app.rolle', true), '') = 'admin' AND prepped_ich() IS NOT NULL
$$;--> statement-breakpoint
-- Lehrkraft dieses Kurses? (wie darfKurs in lib/kurse.ts)
CREATE OR REPLACE FUNCTION prepped_lehrt_kurs(k integer) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('app.rolle', true), '') = 'lehrkraft'
     AND EXISTS (SELECT 1 FROM kurs_lehrkraft kl WHERE kl.kurs_id = k AND kl.user_id = prepped_ich())
$$;--> statement-breakpoint
-- Lehrkraft dieser Klasse? (wie darfKlasse in lib/klassen.ts)
CREATE OR REPLACE FUNCTION prepped_lehrt_klasse(k integer) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('app.rolle', true), '') = 'lehrkraft'
     AND EXISTS (SELECT 1 FROM klassen_mitglied km WHERE km.klasse_id = k AND km.user_id = prepped_ich() AND km.rolle = 'lehrkraft')
$$;--> statement-breakpoint
-- Darf das Aufgabenblatt verwalten? (wie darfBlatt in lib/abgaben.ts: über den Kurs, ältere Blätter über die Klasse)
CREATE OR REPLACE FUNCTION prepped_darf_blatt(b integer) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM aufgabenblatt a
    WHERE a.id = b
      AND CASE WHEN a.kurs_id IS NOT NULL THEN prepped_lehrt_kurs(a.kurs_id)
               WHEN a.klasse_id IS NOT NULL THEN prepped_lehrt_klasse(a.klasse_id)
               ELSE false END
  )
$$;--> statement-breakpoint

-- ---------- Nur die Person selbst (auch nicht der Admin: „Tutor-Chats sieht nur die Person selbst“) ----------
ALTER TABLE tutor_chat ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON tutor_chat FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich()) WITH CHECK (user_id = prepped_ich());--> statement-breakpoint
ALTER TABLE tutor_nachricht ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene ON tutor_nachricht FOR ALL TO prepped_nutzer
  USING (EXISTS (SELECT 1 FROM tutor_chat c WHERE c.id = chat_id AND c.user_id = prepped_ich()))
  WITH CHECK (EXISTS (SELECT 1 FROM tutor_chat c WHERE c.id = chat_id AND c.user_id = prepped_ich()));--> statement-breakpoint

-- ---------- Die Person selbst und der Admin ----------
ALTER TABLE tutor_frage ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON tutor_frage FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE tutor_freischaltung ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON tutor_freischaltung FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE ki_einwilligung ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON ki_einwilligung FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE kalender_token ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON kalender_token FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE mail_abmeldung ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON mail_abmeldung FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE seitenaufruf ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON seitenaufruf FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE erinnerung_versand ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON erinnerung_versand FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
-- Lehrkraft sieht auf „Termine“, wie viele Erinnerungen zu den Prüfungen ihrer Kurse rausgingen (nur lesen)
CREATE POLICY lehrkraft_liest_pruefung ON erinnerung_versand FOR SELECT TO prepped_nutzer
  USING (art = 'pruefung' AND EXISTS (SELECT 1 FROM pruefung p WHERE p.id = bezug_id AND p.kurs_id IS NOT NULL AND prepped_lehrt_kurs(p.kurs_id)));--> statement-breakpoint
ALTER TABLE ki_nutzung ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON ki_nutzung FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE ki_auftrag ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON ki_auftrag FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE stoff_bau ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON stoff_bau FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint
ALTER TABLE stoff_vorschlag ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_oder_admin ON stoff_vorschlag FOR ALL TO prepped_nutzer
  USING (von_id = prepped_ich() OR prepped_ist_admin()) WITH CHECK (von_id = prepped_ich() OR prepped_ist_admin());--> statement-breakpoint

-- ---------- Die Person selbst, ihre Lehrkraft (des Blatts bzw. Kurses) und der Admin ----------
ALTER TABLE abgabe ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_lehrkraft_admin ON abgabe FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id))
  WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id));--> statement-breakpoint
ALTER TABLE abgabe_datei ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_lehrkraft_admin ON abgabe_datei FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id))
  WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id));--> statement-breakpoint
ALTER TABLE abgabe_frage ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_lehrkraft_admin ON abgabe_frage FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id))
  WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id));--> statement-breakpoint
ALTER TABLE abgabe_kommentar ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_lehrkraft_admin ON abgabe_kommentar FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id))
  WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin() OR prepped_darf_blatt(blatt_id));--> statement-breakpoint
ALTER TABLE mitschrift ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY eigene_lehrkraft_admin ON mitschrift FOR ALL TO prepped_nutzer
  USING (user_id = prepped_ich() OR prepped_ist_admin() OR (kurs_id IS NOT NULL AND prepped_lehrt_kurs(kurs_id)))
  WITH CHECK (user_id = prepped_ich() OR prepped_ist_admin() OR (kurs_id IS NOT NULL AND prepped_lehrt_kurs(kurs_id)));
