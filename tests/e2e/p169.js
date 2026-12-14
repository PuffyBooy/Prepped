// Datenschutz-Nachtrag: Löschfrist für inaktive Konten (lib/inaktive-konten.ts, Schalter „inaktive_konten“, INAKTIV_LOESCHEN)
// und keine Nutzungsmessung in Schulkonten (lib/nutzung.ts hatSchulbezug, components/CookieBanner.tsx).
// Läuft über die Hilfe tests/e2e/p169-lauf.ts (npx tsx --conditions react-server) gegen die Test-Datenbank.
// 1 Vorwarnung: nur das Konto, das seit 24 Monaten inaktiv ist (nicht: aktive Sitzung, laufendes Abo, Platzhalter-Adresse,
//   Admin), Mail „konto-inaktiv“ geht raus, Merker in erinnerung_versand wird „verschickt“
// 2 zweiter Durchgang: keine zweite Mail, nichts gelöscht (Vorwarnung jünger als 30 Tage)
// 3 Anmeldung nach der Vorwarnung: Merker fällt weg
// 4 Notbremse: INAKTIV_LOESCHEN=aus bzw. =warnen → nichts gelöscht, obwohl die Mail 31 Tage alt ist
// 5 Löschen: Mail vor 31 Tagen verschickt, keine Anmeldung → Konto weg (wie Selbstlöschung), Merker weg, Protokoll
// 6 Vorwarnung zu alt (70 Tage): nicht gelöscht, neu vorgewarnt
// 7 Schulbezug: Lehrkraft, Schulmitglied, Klasse (selbst beigetreten), Gruppe einer Schule → ja; freie Gruppe, ohne → nein
// 8 Cookie-Banner: als Lehrerin steht bei „Statistik“ „bei Schulkonten immer aus“, ohne Login nicht
// Am Ende: Konten p169.*, Merker, Mails, Klassen und Schule weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const REPO = path.resolve(__dirname, '../..');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const hilfe = (args, env = {}) =>
  execFileSync('npx', ['tsx', '--conditions', 'react-server', 'tests/e2e/p169-lauf.ts', ...args], {
    cwd: REPO,
    env: { ...process.env, DATABASE_URL: DB, ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 120000,
  }).toString().trim();
const lauf = (env) => hilfe(['lauf'], env);
const da = (id) => sql(`select count(*) from "user" where id = '${id}'`) === '1';
const merker = (id) => sql(`select coalesce((select stufe from erinnerung_versand where art = 'inaktiv' and user_id = '${id}'), '')`);
const mails = (n) => Number(sql(`select count(*) from mail_ausgang where art = 'konto-inaktiv' and an = '${n}@example.at'`));

function aufraeumen() {
  sql(`delete from erinnerung_versand where art = 'inaktiv' and user_id like 'p169-%';
    delete from mail_ausgang where an like 'p169.%';
    delete from zahlung_abo where user_id like 'p169-%';
    delete from klasse where name like 'p169-%';
    delete from "user" where id like 'p169-%';
    delete from schule where slug = 'p169-schule';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Konto anlegen: inaktiv = zuletzt vor 25 Monaten angemeldet */
function konto(n, { rolle = 'mitglied', inaktiv = true, email = `${n}@example.at` } = {}) {
  const id = n.replace('.', '-');
  const zeit = inaktiv ? `now() - interval '30 months'` : 'now()';
  const login = inaktiv ? `now() - interval '25 months'` : 'now()';
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, created_at, last_login_at, vorname)
    values ('${id}', '${n}', '${email}', true, '${n}', '${n}', '${rolle}', ${zeit}, ${login}, 'Test')`);
  return id;
}

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  try {
    const ALT = konto('p169.alt');
    const ZURUECK = konto('p169.zurueck');
    const BREMSE = konto('p169.bremse');
    const ZUALT = konto('p169.zualt');
    const SITZUNG = konto('p169.sitzung');
    sql(`insert into session (id, expires_at, token, user_id, updated_at) values ('p169-s', now() + interval '10 days', 'p169-token', '${SITZUNG}', now() - interval '1 day')`);
    const ABO = konto('p169.abo');
    sql(`insert into zahlung_abo (user_id, status) values ('${ABO}', 'aktiv')`);
    const OHNE = konto('p169.ohne', { email: 'p169.ohne@nutzer.sacrelernen.invalid' });
    const ADMIN = konto('p169.admin', { rolle: 'admin' });

    console.log('1 Vorwarnung nur für inaktive Konten ohne Ausnahme');
    lauf();
    for (const [id, n] of [[ALT, 'p169.alt'], [ZURUECK, 'p169.zurueck'], [BREMSE, 'p169.bremse'], [ZUALT, 'p169.zualt']]) {
      pruef(mails(n) === 1, `${n}: eine Vorwarn-Mail eingereiht (${mails(n)})`);
      pruef(['eingereiht', 'verschickt'].includes(merker(id)), `${n}: Merker gesetzt (${merker(id)})`);
    }
    for (const [id, n, was] of [[SITZUNG, 'p169.sitzung', 'aktive Sitzung'], [ABO, 'p169.abo', 'laufendes Abo'], [OHNE, 'p169.ohne', 'ohne E-Mail-Adresse'], [ADMIN, 'p169.admin', 'Admin']]) {
      pruef(merker(id) === '' && mails(n) === 0, `${was}: keine Vorwarnung`);
    }
    const inhalt = sql(`select betreff from mail_ausgang where art = 'konto-inaktiv' and an = 'p169.alt@example.at'`);
    pruef(/in 30 Tagen gelöscht/.test(inhalt), `Betreff: „${inhalt}“`);

    console.log('2 zweiter Durchgang: keine zweite Mail, Merker „verschickt“');
    lauf();
    pruef(mails('p169.alt') === 1, 'keine zweite Mail');
    pruef(merker(ALT) === 'verschickt', `Merker „verschickt“, sobald die Mail raus ist (${merker(ALT)})`);
    pruef(sql(`select (gesendet_am = (select gesendet_am from mail_ausgang where art = 'konto-inaktiv' and an = 'p169.alt@example.at')) from erinnerung_versand where art = 'inaktiv' and user_id = '${ALT}'`) === 't', 'Merker trägt den Zeitpunkt des Versands');
    pruef(da(ALT), 'noch nicht gelöscht (Mail jünger als 30 Tage)');

    console.log('3 Anmeldung nach der Vorwarnung');
    sql(`update "user" set last_login_at = now() where id = '${ZURUECK}'`);
    lauf();
    pruef(merker(ZURUECK) === '' && da(ZURUECK), 'Merker weg, Konto bleibt');

    console.log('4 Notbremse');
    sql(`update erinnerung_versand set gesendet_am = now() - interval '31 days' where art = 'inaktiv' and user_id in ('${ALT}', '${BREMSE}')`);
    lauf({ INAKTIV_LOESCHEN: 'aus' });
    pruef(da(ALT) && da(BREMSE), 'INAKTIV_LOESCHEN=aus: nichts gelöscht');
    lauf({ INAKTIV_LOESCHEN: 'warnen' });
    pruef(da(ALT) && da(BREMSE), 'INAKTIV_LOESCHEN=warnen: nichts gelöscht');

    console.log('5 Löschen 30 Tage nach der verschickten Vorwarnung');
    lauf();
    pruef(!da(ALT) && !da(BREMSE), 'beide Konten gelöscht');
    pruef(merker(ALT) === '' && merker(BREMSE) === '', 'Merker weg');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'konten' and ziel_id = '${ALT}' and text like '%ohne Anmeldung gelöscht%'`)) === 1, 'Protokoll-Eintrag');
    pruef(da(SITZUNG) && da(ABO) && da(OHNE) && da(ADMIN) && da(ZURUECK), 'Ausnahmen bleiben');

    console.log('6 Vorwarnung zu alt: nicht löschen, neu vorwarnen');
    sql(`update erinnerung_versand set gesendet_am = now() - interval '70 days' where art = 'inaktiv' and user_id = '${ZUALT}'`);
    lauf();
    pruef(da(ZUALT), 'Konto bleibt');
    pruef(mails('p169.zualt') === 2 && sql(`select gesendet_am > now() - interval '1 day' from erinnerung_versand where art = 'inaktiv' and user_id = '${ZUALT}'`) === 't', 'neue Vorwarnung');

    console.log('7 Schulbezug (keine Nutzungsmessung)');
    const S = sql(`insert into schule (slug, name, status) values ('p169-schule', 'P169 Schule', 'inoffiziell') returning id`).split('\n')[0];
    const LK = konto('p169.lehrkraft', { rolle: 'lehrkraft', inaktiv: false });
    const SM = konto('p169.schulmitglied', { inaktiv: false });
    sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${S}, '${SM}', 'schueler')`);
    const KL = konto('p169.klasse', { inaktiv: false });
    const kl = sql(`insert into klasse (name, code, art) values ('p169-7b', 'P169KL', 'klasse') returning id`).split('\n')[0];
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${kl}, '${KL}', 'schueler')`);
    const GS = konto('p169.gruppeschule', { inaktiv: false });
    const gs = sql(`insert into klasse (name, code, art, schule_id) values ('p169-gruppe-schule', 'P169GS', 'gruppe', ${S}) returning id`).split('\n')[0];
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${gs}, '${GS}', 'schueler')`);
    const GF = konto('p169.gruppefrei', { inaktiv: false });
    const gf = sql(`insert into klasse (name, code, art) values ('p169-gruppe-frei', 'P169GF', 'gruppe') returning id`).split('\n')[0];
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${gf}, '${GF}', 'schueler')`);
    const FREI = konto('p169.frei', { inaktiv: false });
    const sb = JSON.parse(hilfe(['schulbezug', LK, SM, KL, GS, GF, FREI]));
    pruef(sb[LK] === true, 'Lehrkraft: Schulbezug');
    pruef(sb[SM] === true, 'Mitglied einer Schule: Schulbezug');
    pruef(sb[KL] === true, 'Klasse (selbst beigetreten): Schulbezug');
    pruef(sb[GS] === true, 'Gruppe einer Schule: Schulbezug');
    pruef(sb[GF] === false, 'freie Gruppe ohne Schule: kein Schulbezug');
    pruef(sb[FREI] === false, 'ohne alles: kein Schulbezug');

    console.log('8 Cookie-Banner');
    const ohne = await (await b.newContext()).newPage();
    await ohne.goto(B + '/datenschutz');
    await ohne.locator('.cookie-banner button.geist').click();
    const tOhne = await ohne.locator('.cookie-banner').innerText();
    pruef(/PostHog, Server in der EU/.test(tOhne) && !/Schulkonten/.test(tOhne), 'ohne Login: normale Statistik-Option');
    const ctx = await b.newContext();
    const p = await ctx.newPage();
    await p.goto(B + '/login'); await p.fill('#benutzername', 'lehrerin'); await p.click('#mit-passwort'); await p.fill('#passwort', 'lehrerin1234'); await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
    await p.locator('.cookie-banner button.geist').click();
    const tL = await p.locator('.cookie-banner').innerText();
    pruef(/bei Schulkonten immer aus/.test(tL), 'Lehrerin: „Die Nutzungsmessung mit PostHog ist bei Schulkonten immer aus.“');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
