import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { erinnerungVersand } from "@/lib/db/schema";
import { mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailKontoInaktiv } from "@/lib/mail-vorlagen";
import { kontoLoeschen } from "@/lib/meine-daten";
import { datumDeutsch } from "@/lib/plaene-katalog";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { heuteInWien, ZEITZONE } from "@/lib/zeit";

/**
 * Löschfrist für inaktive Konten (Datensparsamkeit, Art. 5 Abs. 1 lit. e DSGVO).
 *
 * Regeln:
 *  - „Inaktiv“ = seit INAKTIV_MONATE (24) keine Anmeldung und keine Nutzung: der späteste Zeitpunkt aus Registrierung
 *    (user.created_at), letzter Anmeldung (user.last_login_at) und letzter Verlängerung einer Login-Sitzung
 *    (session.updated_at – wer angemeldet bleibt, meldet sich nie neu an; „Als Nutzer ansehen“ zählt nicht).
 *  - Dann eine Vorwarnung per Mail („in 30 Tagen wird dein Konto gelöscht, melde dich einfach an“), einmal.
 *  - Gelöscht wird frühestens VORWARNUNG_TAGE (30) nach der TATSÄCHLICH verschickten Mail (mail_ausgang.gesendet_am),
 *    und nur, wenn seit der Mail keine Anmeldung kam. Über denselben Weg wie die Selbstlöschung (kontoLoeschen in
 *    lib/meine-daten.ts: Stripe-Abos, eigene Lernseiten, Dateien, PostHog …).
 *  - Meldet sich die Person nach der Vorwarnung an, fällt die Vorwarnung weg (die Frist beginnt neu).
 *  - Liegt die Mail mehr als LOESCHFENSTER_TAGE (60) zurück, ohne dass gelöscht wurde (Job lief nicht, Notbremse
 *    „warnen“, Ausnahme trat ein …), wird nicht mehr gelöscht, sondern neu vorgewarnt.
 *
 * Ausgenommen: Admins, Demo-Konten, gesperrte Konten (entscheidet der Admin), Konten mit laufendem bezahltem Abo
 * (zahlung_abo aktiv/gekündigt bis Laufzeitende/Zahlung offen) und Konten ohne echte E-Mail-Adresse (alte
 * Platzhalter-Adressen, z. B. von einer Lehrkraft ohne Mail angelegt). Ohne Adresse können wir nicht vorwarnen –
 * diese Konten löschen wir nicht automatisch; Lehrkraft (sieht „zuletzt angemeldet“ in der Klasse), Schule oder Admin
 * löschen sie. So steht es auch in der Datenschutzerklärung.
 *
 * Gemerkt in erinnerung_versand (keine Migration): art „inaktiv“, bezug_id 0, stufe „eingereiht“ (Mail in der
 * Warteschlange) → „verschickt“ (gesendet_am = Zeitpunkt des Versands laut mail_ausgang). Eingereihte Mails, die nach
 * EINGEREIHT_TAGE (3) nicht rausgingen, fallen weg und werden später neu versucht.
 *
 * Steuerung:
 *  - Schalter „inaktive_konten“ (Admin → Tester & Schalter, Vorgabe „Dauerhaft für alle“): „Aus“ = weder Mails noch
 *    Löschen; „Nur Tester“/„Eine Schule“ = nur diese Konten (zum kontrollierten Start).
 *  - Umgebung INAKTIV_LOESCHEN: „aus“ = gar nichts (Notbremse), „warnen“ = nur Vorwarnungen, nie löschen. Leer = normal.
 *
 * Läuft aus lib/aufraeumen.ts (stündlich); Vorwarnungen höchstens einmal am Tag, zwischen 9 und 19 Uhr (Wien), höchstens
 * WARNUNGEN_PRO_TAG; Löschungen höchstens LOESCHUNGEN_PRO_LAUF je Lauf.
 */
export const INAKTIV_MONATE = 24;
export const VORWARNUNG_TAGE = 30;
const LOESCHFENSTER_TAGE = 60;
const EINGEREIHT_TAGE = 3;
const WARNUNGEN_PRO_TAG = 200;
const LOESCHUNGEN_PRO_LAUF = 50;
const ART = "inaktiv";
const MAIL_ART = "konto-inaktiv";

export type InaktivModus = "aus" | "warnen" | "an";

/** Notbremse aus der Umgebung (INAKTIV_LOESCHEN) */
export function inaktivModus(): InaktivModus {
  const w = (process.env.INAKTIV_LOESCHEN ?? "").trim().toLowerCase();
  if (/^(aus|off|false|0|nein)$/.test(w)) return "aus";
  if (/^(warnen|nur_warnen|nur-warnen|warn)$/.test(w)) return "warnen";
  return "an";
}

/** Letzte Aktivität einer Person (SQL, Tabelle „user“ als u) */
const AKTIV = sql.raw(
  `greatest(u.created_at, coalesce(u.last_login_at, u.created_at), coalesce((select max(s.updated_at) from session s where s.user_id = u.id and s.impersonated_by is null), u.created_at))`,
);

/** Ausnahmen (SQL, Tabelle „user“ als u): wer nie automatisch gelöscht wird */
const AUSGENOMMEN = sql.raw(
  `(u.role = 'admin' or u.demo_welt is not null or coalesce(u.banned, false)
    or u.email like '%@nutzer.sacrelernen.invalid' or u.email like '%@demo.invalid' or u.email not like '%_@_%._%'
    or exists (select 1 from zahlung_abo za where za.user_id = u.id and za.status in ('aktiv', 'gekuendigt', 'zahlung_offen')))`,
);

let warnungenAm = "";

/** Einstieg aus lib/aufraeumen.ts – Systemarbeit ohne RLS-Einschränkung, wirft nie */
export function inaktiveKontenWennFaellig() {
  return inaktiveKontenLauf().catch((e) => console.warn("[inaktive-konten] fehlgeschlagen:", e));
}

/**
 * Ein Durchgang. `sofort` (nur für den Test tests/e2e/p169.js): Vorwarnungen ohne „einmal am Tag, 9–19 Uhr“.
 */
export function inaktiveKontenLauf(opt: { sofort?: boolean } = {}) {
  return alsSystem(async () => {
    const modus = inaktivModus();
    if (modus === "aus") return;
    await vorwarnungenAbgleichen();
    if (modus === "an") await inaktiveLoeschen();
    await vorwarnen(Boolean(opt.sofort));
  });
}

/**
 * Vorwarnungen auf den Stand bringen: weg, wenn die Person seither aktiv war oder nicht mehr existiert;
 * „eingereiht“ → „verschickt“, sobald die Mail laut mail_ausgang wirklich rausging; hängengebliebene weg.
 */
async function vorwarnungenAbgleichen() {
  // seit der Vorwarnung angemeldet (oder Konto weg): Vorwarnung fällt weg, die Frist beginnt neu
  await db.execute(sql`
    delete from ${erinnerungVersand} ev
    where ev.art = ${ART}
      and not exists (select 1 from "user" u where u.id = ev.user_id and ${AKTIV} < ev.gesendet_am)`);
  // Mail rausgegangen: Zeitpunkt des Versands übernehmen (Adressen stehen klein geschrieben, wie in lib/mail.ts)
  await db.execute(sql`
    with z as (
      select ev.id, (
        select min(ma.gesendet_am) from mail_ausgang ma
        where ma.art = ${MAIL_ART} and lower(ma.an) = lower(u.email) and ma.gesendet_am is not null
          and ma.erstellt_am >= ev.gesendet_am - interval '5 minutes'
      ) as gesendet
      from ${erinnerungVersand} ev join "user" u on u.id = ev.user_id
      where ev.art = ${ART} and ev.stufe = 'eingereiht'
    )
    update ${erinnerungVersand} ev
    set stufe = 'verschickt', gesendet_am = z.gesendet
    from z
    where ev.id = z.id and z.gesendet is not null`);
  // nicht rausgegangen (Versand aus, Fehler): später neu versuchen
  await db.execute(sql`
    delete from ${erinnerungVersand} ev
    where ev.art = ${ART} and ev.stufe = 'eingereiht' and ev.gesendet_am < now() - make_interval(days => ${EINGEREIHT_TAGE})`);
}

/** Löschen: Vorwarnung vor 30–60 Tagen verschickt, seither keine Anmeldung, keine Ausnahme */
async function inaktiveLoeschen() {
  // zu alte Vorwarnungen (Job lief nicht, Notbremse „warnen“ …): nicht mehr löschen, sondern neu vorwarnen
  await db.execute(sql`
    delete from ${erinnerungVersand} ev
    where ev.art = ${ART} and ev.stufe = 'verschickt' and ev.gesendet_am < now() - make_interval(days => ${LOESCHFENSTER_TAGE})`);
  const r = await db.execute<{ id: string; rolle: string; name: string; ausgenommen: boolean; noch_inaktiv: boolean }>(sql`
    select u.id, u.role as rolle, coalesce(u.username, u.name) as name, ${AUSGENOMMEN} as ausgenommen,
      (${AKTIV} < now() - make_interval(months => ${INAKTIV_MONATE})) as noch_inaktiv
    from ${erinnerungVersand} ev join "user" u on u.id = ev.user_id
    where ev.art = ${ART} and ev.stufe = 'verschickt'
      and ev.gesendet_am <= now() - make_interval(days => ${VORWARNUNG_TAGE})
      and ${AKTIV} < ev.gesendet_am
    order by ev.gesendet_am
    limit ${LOESCHUNGEN_PRO_LAUF}`);
  let n = 0;
  for (const u of r.rows) {
    // Ausnahme eingetreten (z. B. Abo abgeschlossen) oder Schalter für diese Person aus: nicht löschen, Vorwarnung weg
    if (u.ausgenommen || !u.noch_inaktiv || !(await schalterAn("inaktive_konten", { id: u.id, rolle: u.rolle }))) {
      await db.delete(erinnerungVersand).where(and(eq(erinnerungVersand.art, ART), eq(erinnerungVersand.userId, u.id)));
      continue;
    }
    try {
      await protokollieren("warnung", "konten", `${u.name}: Konto nach ${INAKTIV_MONATE} Monaten ohne Anmeldung gelöscht (Vorwarnung per Mail vor über ${VORWARNUNG_TAGE} Tagen)`, null, { zielId: u.id });
      await kontoLoeschen(u.id);
      n++;
    } catch (e) {
      console.warn("[inaktive-konten] Löschen fehlgeschlagen:", e);
    } finally {
      // erinnerung_versand hat keinen Fremdschlüssel auf das Konto: Merker immer wegräumen
      await db.delete(erinnerungVersand).where(and(eq(erinnerungVersand.art, ART), eq(erinnerungVersand.userId, u.id)));
    }
  }
  if (n) await protokollieren("info", "konten", `Inaktive Konten: ${n} ${n === 1 ? "Konto" : "Konten"} gelöscht`);
}

/** Vorwarnung an Konten, die seit 24 Monaten inaktiv sind und noch keine haben – einmal am Tag, 9–19 Uhr */
async function vorwarnen(sofort: boolean) {
  const heute = heuteInWien();
  if (!sofort) {
    if (warnungenAm === heute) return;
    const stunde = Number(new Date().toLocaleString("en-GB", { timeZone: ZEITZONE, hour: "2-digit", hour12: false }));
    if (stunde < 9 || stunde >= 19) return;
  }
  if (!(await mailBereit())) return;
  const r = await db.execute<{ id: string; rolle: string; email: string; benutzername: string; vorname: string }>(sql`
    select u.id, u.role as rolle, u.email, coalesce(u.display_username, u.username, u.name) as benutzername, u.vorname
    from "user" u
    where not ${AUSGENOMMEN}
      and ${AKTIV} < now() - make_interval(months => ${INAKTIV_MONATE})
      and not exists (select 1 from ${erinnerungVersand} ev where ev.art = ${ART} and ev.user_id = u.id)
    order by ${AKTIV}
    limit ${WARNUNGEN_PRO_TAG}`);
  const url = await seitenUrl("/login");
  // Datum in der Mail: frühestens 30 Tage ab heute (gelöscht wird ab dem Versand, der gleich danach passiert)
  const ab = new Date(Date.now() + VORWARNUNG_TAGE * 24 * 60 * 60 * 1000);
  const datumText = datumDeutsch(heuteInWien(ab));
  const datumTextEn = ab.toLocaleDateString("en-GB", { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
  let n = 0;
  for (const u of r.rows) {
    if (!(await schalterAn("inaktive_konten", { id: u.id, rolle: u.rolle }))) continue;
    // nur einmal: erst eintragen, dann einreihen (wie lib/plaene-mail.ts)
    const neu = await db.insert(erinnerungVersand).values({ art: ART, bezugId: 0, userId: u.id, stufe: "eingereiht" }).onConflictDoNothing().returning({ id: erinnerungVersand.id });
    if (!neu.length) continue;
    const ok = await mailEinreihen(
      u.email,
      mailKontoInaktiv({ name: u.vorname.trim() || u.benutzername, benutzername: u.benutzername, tage: VORWARNUNG_TAGE, datumText, datumTextEn, url }),
      MAIL_ART,
    );
    if (!ok) {
      await db.delete(erinnerungVersand).where(eq(erinnerungVersand.id, neu[0].id));
      continue;
    }
    n++;
  }
  if (!sofort) warnungenAm = heute;
  if (n) await protokollieren("info", "konten", `Inaktive Konten: Vorwarnung an ${n} ${n === 1 ? "Konto" : "Konten"} eingereiht (Löschung frühestens ${VORWARNUNG_TAGE} Tage nach dem Versand)`);
}
