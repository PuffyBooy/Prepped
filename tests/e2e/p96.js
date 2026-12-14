// Etappe 5 · Einladungslinks, Botschafter:innen und Gruppen-Pass (Schalter „einladungslinks“, lib/einladungslinks.ts,
// lib/gruppen-pass.ts, lib/plaene.ts planVon, app/e/[code], app/konto/schule, app/admin/einladungslinks, app/admin/plaene,
// app/schule/[slug]/verwalten, app/gruppen/[id]):
// - Konto → Schule & Klassen: Tester sieht „Freund:innen einladen“ mit Link /e/<code> (Code beim ersten Anzeigen angelegt,
//   8 Zeichen), QR und „0 Personen“; beim zweiten Anzeigen derselbe Code
// - /e/<code> ohne Login: merkt sich den Code (Cookie, httpOnly) und schickt (seit Etappe 9 über /eingeladen) zum Registrieren; Registrieren → eingeladen_von
//   gesetzt, Cookie weg; danach im Konto „1 Person hat sich …“; die neue Person (kein Tester) sieht den Bereich nicht
// - ungültiger Code → Registrieren ohne Cookie; Registrieren ohne Code aus → Hinweis statt Weiterleitung (Cookie trotzdem)
// - Admin → Personen → Einladungslinks: Zeile mit 1 Einladung
// - Admin → Pläne → „Gruppen-Pass ab 3 Mitgliedern“; Gruppe mit 2 bestätigten Mitgliedern: „Noch 1 Mitglied …“,
//   mit 3: „Gruppen-Pass aktiv“, Konto → Plan zeigt „Gruppen-Pass (Gruppe p96-Gruppe)“
// - Schule verwalten (Admin): Person zur Botschafter:in machen → Liste mit 1 Einladung, auch im Admin bei der Schule;
//   Entfernen → wieder Schüler:in
// Am Ende: Personen p96.*, Gruppe, Schule und Einstellungen aufgeräumt.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

const W = 'p96.werber';
const F = 'p96.freund';
const F_EMAIL = 'p96.freund@example.org';
const DUMMIES = ['p96.d1', 'p96.d2'];
const SLUG = 'p96-schule';

async function neu(b, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 }, ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 });
  return p;
}
const einladerCookie = async (p) => (await p.context().cookies()).find((c) => c.name === 'prepped_einlader');

let offenVorher = '';
function aufraeumen() {
  sql(`delete from "user" where username like 'p96.%' or email = '${F_EMAIL}'`);
  sql(`delete from klasse where name = 'p96-Gruppe'`);
  sql(`delete from schule where slug = '${SLUG}'`);
  sql(`delete from einstellung where schluessel = 'gruppen_pass_ab'`);
  sql(`delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  offenVorher = sql(`select coalesce((select wert from einstellung where schluessel = 'registrierung_offen'), '')`);
  sql(`insert into einstellung (schluessel, wert) values ('registrierung_offen', 'ja') on conflict (schluessel) do update set wert = 'ja'`);
  // Schalter auf „nur Tester“ (wie in den Grunddaten; ohne Zeile gilt die Vorgabe „fertig“). Stand er anders
  // (und war schon im Speicher), 30 s warten.
  const stufeVorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'einladungslinks'), '')`);
  if (stufeVorher !== 'tester') {
    sql(`insert into funktion_schalter (schluessel, stufe) values ('einladungslinks', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    await warte(31000);
  }
  // Werber:in (Tester) mit dem Passwort von schueler.a, dazu zwei Mitglieder ohne Login (E-Mail bestätigt)
  for (const n of [W, ...DUMMIES]) {
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      values ('${n}-id', '${n}', '${n}@example.org', ${n === W ? 'false' : 'true'}, '${n}', '${n}', 'mitglied', 'P96', '${n.split('.')[1]}', ${n === W}, true, now(), '["*"]'::jsonb)`);
  }
  sql(`insert into account (id, account_id, provider_id, user_id, password) select '${W}-acc', '${W}-id', 'credential', '${W}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  const WID = `${W}-id`;
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Konto → Schule & Klassen: persönlicher Link');
    const w = await login(b, W, 'schueler.apass1');
    await w.goto(B + '/konto/schule');
    await w.locator('#einladen').waitFor({ timeout: 10000 });
    const code = sql(`select coalesce(einlade_code, '') from "user" where id = '${WID}'`);
    pruef(/^[A-Z2-9]{8}$/.test(code) && !/[01OIL]/.test(code), `Code angelegt: ${code}`);
    const link = await text(w, '#einlade-link');
    pruef(link.endsWith('/e/' + code), 'Link zeigt /e/<code>: ' + link);
    pruef((await w.locator('#einladen .einladen-qr svg').count()) === 1, 'QR-Code da');
    pruef((await w.locator('#einladen button', { hasText: 'Link kopieren' }).count()) === 1, 'Knopf „Link kopieren“');
    pruef((await text(w, '#einlade-anzahl')).includes('0 Personen haben sich'), '„0 Personen haben sich über deinen Link angemeldet“');
    await w.reload();
    await w.locator('#einladen').waitFor({ timeout: 10000 });
    pruef((await w.locator('#einladen').getAttribute('data-einladecode')) === code, 'beim zweiten Anzeigen derselbe Code');

    console.log('2 /e/<code> → Registrieren, eingeladen_von gesetzt');
    const f = await neu(b);
    await f.goto(B + '/e/' + code);
    // Etappe 9: mit dem Einladungs-Programm (in den Grunddaten „nur Tester“, Werber:in ist Tester) erst die Startseite „… lädt dich ein“
    await f.waitForURL(/\/eingeladen$/, { timeout: 15000 });
    await f.click('#eingeladen-registrieren');
    await f.waitForURL(/\/registrieren$/, { timeout: 15000 });
    const keks = await einladerCookie(f);
    pruef(Boolean(keks) && keks.value === code && keks.httpOnly, `Cookie gemerkt (httpOnly: ${keks?.httpOnly})`);
    pruef(keks && keks.expires > Date.now() / 1000 + 23 * 3600 && keks.expires < Date.now() / 1000 + 25 * 3600, 'Cookie gilt nur 1 Tag (nur für die Registrierung)');
    await f.fill('#vorname', 'Fritz'); await f.fill('#nachname', 'Freund');
    await f.fill('#benutzername', F); await f.fill('#email', F_EMAIL);
    await f.fill('#passwort', 'p96passwort1');
    await f.click('#weiter');
    await f.locator('#schulSuche').waitFor({ state: 'visible', timeout: 8000 });
    await f.locator('input[name=mind14][value=ja]').check(); await f.locator('input[name=hinweisGelesen]').check();
    await f.getByRole('button', { name: /Account anlegen/ }).click();
    await f.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    pruef(sql(`select coalesce(eingeladen_von, '') from "user" where username = '${F}'`) === WID, 'eingeladen_von = Werber:in');
    pruef(!(await einladerCookie(f)), 'Cookie nach dem Registrieren gelöscht');
    await f.click('#spaeter');
    await f.waitForURL((u) => !u.pathname.startsWith('/registrieren'), { timeout: 15000 });
    await f.goto(B + '/konto/schule');
    await f.locator('#klassen').waitFor({ timeout: 10000 });
    pruef((await f.locator('#einladen').count()) === 0, 'neue Person (kein Tester): kein Bereich „Freund:innen einladen“');

    await w.reload();
    await w.locator('#einlade-anzahl').waitFor({ timeout: 10000 });
    pruef((await text(w, '#einlade-anzahl')).includes('1 Person hat sich'), 'Werber:in: „1 Person hat sich über deinen Link angemeldet“');

    console.log('3 ungültiger Code, Registrieren ohne Code aus');
    const x = await neu(b);
    await x.goto(B + '/e/ZZZZ2345');
    await x.waitForURL(/\/registrieren$/, { timeout: 15000 });
    pruef(!(await einladerCookie(x)), 'ungültiger Code: Registrieren, kein Cookie');
    sql(`update einstellung set wert = 'nein' where schluessel = 'registrierung_offen'`);
    await x.goto(B + '/e/' + code.toLowerCase());
    await x.waitForURL(/\/eingeladen$/, { timeout: 15000 });
    await x.click('#eingeladen-registrieren');
    await x.waitForURL(/\/e\/hinweis/, { timeout: 15000 });
    pruef((await text(x, '#einladung-hinweis')).includes('nur mit einem Code'), 'Registrieren ohne Code aus: Hinweis statt Weiterleitung');
    pruef((await einladerCookie(x))?.value === code, 'Zuordnung trotzdem gemerkt (Cookie, Code auch klein geschrieben erkannt)');
    sql(`update einstellung set wert = 'ja' where schluessel = 'registrierung_offen'`);
    fehler.push(...x.__fehler, ...f.__fehler);
    await x.context().close();
    await f.context().close();

    console.log('4 Admin → Einladungslinks');
    const adm = await login(b, 'admin', 'testtest1234');
    await adm.goto(B + '/admin/einladungslinks');
    const zeile = adm.locator(`#einlader-liste tr[data-einlader="${W}"]`);
    await zeile.waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await zeile.locator('td[data-anzahl]').getAttribute('data-anzahl').catch(() => '')) === '1', 'Werber:in mit 1 Einladung in der Liste');
    pruef((await text(adm, '#einladungen-summe')).includes('registriert'), 'Summe steht da');
    pruef((await adm.locator('a[href="/admin/einladungslinks"]').count()) > 0, 'im Admin-Menü unter Personen');

    console.log('5 Gruppen-Pass');
    await adm.goto(B + '/admin/plaene#gruppen-pass');
    await adm.locator('#gp-ab').waitFor({ timeout: 10000 });
    await adm.fill('#gp-ab', '3');
    await adm.click('#gruppen-pass-formular button[type=submit]');
    await adm.locator('#gruppen-pass-formular .meldung.ok').waitFor({ timeout: 10000 }).catch(() => {});
    pruef(sql(`select wert from einstellung where schluessel = 'gruppen_pass_ab'`) === '3', 'Einstellung „ab 3 Mitgliedern“ gespeichert');
    pruef((await adm.locator('#plan-gruppen_pass').count()) === 1, 'Plan „Gruppen-Pass“ (art klasse) auf der Plan-Seite');

    sql(`update "user" set email_verified = true where id = '${WID}'`);
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p96-Gruppe', '2026/27', 'P96T-ESTG', 'gruppe', '${WID}') returning id`).split('\n')[0]);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${WID}', 'gruppen_admin'), (${G}, 'p96.d1-id', 'schueler')`);
    await w.goto(B + `/gruppen/${G}`);
    await w.locator('#gruppen-pass').waitFor({ timeout: 10000 });
    pruef((await text(w, '#gruppen-pass')).includes('Noch 1 Mitglied bis zum Gruppen-Pass'), 'Gruppe: „Noch 1 Mitglied bis zum Gruppen-Pass“');
    await w.goto(B + '/konto/plan');
    const quelleVorher = await text(w, '[data-plan-quelle]').catch(() => '');
    pruef(!quelleVorher.includes('Gruppen-Pass'), 'noch kein Gruppen-Pass im Plan: ' + quelleVorher);

    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, 'p96.d2-id', 'schueler')`);
    await w.goto(B + `/gruppen/${G}`);
    await w.locator('#gruppen-pass').waitFor({ timeout: 10000 });
    pruef((await w.locator('#gruppen-pass').getAttribute('data-aktiv')) === 'ja' && (await text(w, '#gruppen-pass')).includes('Gruppen-Pass aktiv: Plus für alle'), 'Gruppe: „Gruppen-Pass aktiv: Plus für alle“');
    await w.goto(B + '/konto/plan');
    const quelle = await text(w, '[data-plan-quelle]').catch(() => '');
    pruef(quelle.includes('Gruppen-Pass (Gruppe p96-Gruppe)'), 'Konto → Plan: ' + quelle);
    sql(`update "user" set email_verified = false where id = 'p96.d2-id'`);
    await w.goto(B + `/gruppen/${G}`);
    await w.locator('#gruppen-pass').waitFor({ timeout: 10000 });
    pruef((await w.locator('#gruppen-pass').getAttribute('data-aktiv')) === 'nein', 'nur bestätigte E-Mails zählen: wieder „Noch 1 Mitglied“');

    console.log('6 Botschafter:innen');
    const S = Number(sql(`insert into schule (slug, name, ort, status) values ('${SLUG}', 'P96 Testschule', 'Wien', 'inoffiziell') returning id`).split('\n')[0]);
    sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${S}, '${WID}', 'schueler'), (${S}, 'p96.d1-id', 'schueler')`);
    await adm.goto(B + `/schule/${SLUG}/verwalten#botschafter`);
    await adm.locator('#botschafter').waitFor({ timeout: 10000 });
    pruef((await text(adm, '#botschafter')).includes('Noch keine Botschafter:innen'), 'noch keine Botschafter:innen');
    await adm.selectOption('#botschafter-wahl', WID);
    await adm.click('#botschafter-machen');
    const bz = adm.locator(`#botschafter-liste tr[data-botschafter="${W}"]`);
    await bz.waitFor({ timeout: 10000 }).catch(() => {});
    pruef(sql(`select rolle from schul_mitglied where schule_id = ${S} and user_id = '${WID}'`) === 'botschafter', 'Rolle „botschafter“ gespeichert');
    pruef((await bz.locator('td[data-anzahl]').getAttribute('data-anzahl').catch(() => '')) === '1', 'Liste: Werber:in mit 1 Einladung');
    await adm.goto(B + `/admin/schulen/${S}`);
    await adm.locator('#botschafter').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await adm.locator(`#botschafter-liste tr[data-botschafter="${W}"]`).count()) === 1, 'auch im Admin bei der Schule');
    await adm.click(`#botschafter-liste tr[data-botschafter="${W}"] [data-botschafter-entfernen]`);
    await adm.locator(`#botschafter-liste tr[data-botschafter="${W}"]`).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    pruef(sql(`select rolle from schul_mitglied where schule_id = ${S} and user_id = '${WID}'`) === 'schueler', 'Entfernen → wieder Schüler:in');

    fehler.push(...w.__fehler, ...adm.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
    if (offenVorher) sql(`update einstellung set wert = '${offenVorher}' where schluessel = 'registrierung_offen'`);
    else sql(`delete from einstellung where schluessel = 'registrierung_offen'`);
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
