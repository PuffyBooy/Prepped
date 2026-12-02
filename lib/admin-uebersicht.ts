import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { kostenMikro } from "@/lib/ki-bau";
import { bremseStand } from "@/lib/kostenbremse";
import { problemeLetzteWoche } from "@/lib/protokoll";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { offeneVorschlaege } from "@/lib/vorschlaege";
import { heuteInWien } from "@/lib/zeit";

/**
 * Etappe 3c: Zahlen für die Start-Übersicht im Admin (app/admin/page.tsx) – das Wichtigste auf einen Blick.
 * Alles als count/sum in der Datenbank (keine Listen laden), damit es auch bei vielen tausend Personen schnell bleibt.
 * Demo-Accounts (demo_welt) zählen nie mit.
 *
 * „Aktiv“ wie bei den Schulen (aktiveSchuelerProSchule in lib/schulen.ts): letzter Login ODER Sitzung benutzt
 * (session.updated_at) im Zeitraum. „Heute“ = Wiener Kalendertag.
 * KI-Kosten: Monat aus der Kostenbremse (bremseStand, ca. 60 s zwischengespeichert), heute selbst gerechnet –
 * ki_nutzung und tutor_frage haben RLS, Summen über alle laufen deshalb mit alsSystem() (wie in lib/kostenbremse.ts).
 */

/** Beginn des heutigen Tages in Wien, als Zeitpunkt */
const HEUTE_ANFANG = sql.raw(`(date_trunc('day', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna')`);

export type AdminUebersicht = {
  aktivHeute: number;
  aktiv7Tage: number;
  kiHeute: number;
  kiMonat: number;
  /** Gesamtbudget in Millionstel Dollar (0 = keins) */
  kiBudget: number;
  kiProzent: number;
  bremseAn: boolean;
  gedrosselt: boolean;
  /** Schulen, deren eigenes Budget aufgebraucht ist */
  schulenGedrosselt: number;
  neueSchulen: number;
  anfragen: number;
  vorschlaege: number;
  mitschriften: number;
  wuensche: number;
  feedback: number;
  /** Etappe 4: offene Meldungen („Fehler melden“) */
  meldungen: number;
  probleme: number;
};

const zahl = (w: unknown) => Number(w ?? 0) || 0;

/** Aktive Schüler heute und in den letzten 7 Tagen (eine Abfrage) */
async function aktiveSchueler() {
  const r = await db.execute<{ heute: string; woche: string }>(sql`
    select count(*) filter (where x.zuletzt >= ${HEUTE_ANFANG})::text as heute,
           count(*) filter (where x.zuletzt >= now() - interval '7 days')::text as woche
    from (
      select greatest(u.last_login_at, (select max(se.updated_at) from session se where se.user_id = u.id)) as zuletzt
      from "user" u
      where u.role = 'mitglied' and u.demo_welt is null
    ) x`);
  return { heute: zahl(r.rows[0]?.heute), woche: zahl(r.rows[0]?.woche) };
}

/** KI-Kosten heute (Wiener Tag): ki_nutzung + Tutor-Fragen (geschätzt mit dem Preis des Tutor-Modells) */
async function kiKostenHeute() {
  const [modell, zeilen] = await Promise.all([
    tutorEinstellungenLesen().then((e) => e.modell),
    alsSystem(async () => {
      const r = await db.execute<{ mikro: string; ein: string; aus: string }>(sql`
        select (select coalesce(sum(kosten_mikro), 0) from ki_nutzung where erstellt_am >= ${HEUTE_ANFANG})::text as mikro,
               (select coalesce(sum(input_tokens), 0) from tutor_frage where tag = ${heuteInWien()})::text as ein,
               (select coalesce(sum(output_tokens), 0) from tutor_frage where tag = ${heuteInWien()})::text as aus`);
      return r.rows[0];
    }),
  ]);
  return zahl(zeilen?.mikro) + kostenMikro(modell, { input_tokens: zahl(zeilen?.ein), output_tokens: zahl(zeilen?.aus) });
}

/** Zähler fürs Postfach und Co. – dieselben Bedingungen wie in app/admin/layout.tsx */
async function zaehler() {
  const r = await db.execute<{ schulen: string; anfragen: string; mitschriften: string; wuensche: string; feedback: string; meldungen: string }>(sql`
    select
      (select count(*) from (
        select m.schule_id from schul_mitglied m join "user" u on u.id = m.user_id
        where u.demo_welt is null group by m.schule_id having min(m.erstellt_am) >= now() - interval '7 days') s)::text as schulen,
      (select count(*) from schul_anfrage where status = 'neu')::text as anfragen,
      (select count(*) from mitschrift where status = 'neu')::text as mitschriften,
      (select count(*) from wunsch w where w.status = 'offen'
        and not exists (select 1 from "user" u where u.id = w.user_id and u.demo_welt is not null))::text as wuensche,
      (select count(*) from feedback f where f.status = 'neu'
        and not exists (select 1 from "user" u where u.id = f.user_id and u.demo_welt is not null))::text as feedback,
      (select count(*) from meldung m where m.status = 'neu'
        and not exists (select 1 from "user" u where u.id = m.user_id and u.demo_welt is not null))::text as meldungen`);
  const z = r.rows[0];
  return {
    neueSchulen: zahl(z?.schulen),
    anfragen: zahl(z?.anfragen),
    mitschriften: zahl(z?.mitschriften),
    wuensche: zahl(z?.wuensche),
    feedback: zahl(z?.feedback),
    meldungen: zahl(z?.meldungen),
  };
}

export async function adminUebersichtLesen(): Promise<AdminUebersicht> {
  const [aktiv, kiHeute, stand, z, vorschlaege, probleme] = await Promise.all([
    aktiveSchueler(),
    kiKostenHeute().catch(() => 0),
    bremseStand(),
    zaehler(),
    offeneVorschlaege(),
    problemeLetzteWoche(),
  ]);
  return {
    aktivHeute: aktiv.heute,
    aktiv7Tage: aktiv.woche,
    kiHeute,
    kiMonat: stand.gesamt.verbraucht,
    kiBudget: stand.gesamt.budget,
    kiProzent: stand.gesamt.prozent,
    bremseAn: stand.einstellung.an,
    gedrosselt: stand.gesamt.gedrosselt,
    schulenGedrosselt: stand.schulen.filter((s) => s.gedrosselt).length,
    ...z,
    vorschlaege,
    probleme,
  };
}
