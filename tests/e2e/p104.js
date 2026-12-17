// Etappe 9 · Einladungs-Programm und Google-Login (Schalter „einladen_programm“, „google_login“; lib/einladen-programm.ts,
// lib/einladungslinks.ts, app/e/[code], app/eingeladen, app/freunde, app/admin/einladungslinks/programm, lib/sozial-login.ts):
// 1 Wunsch-Link /e/<benutzername> ohne Login → Startseite „Lena lädt dich ein“ (+7 Tage Plus), Cookie mit Lenas Code;
//   ohne GOOGLE_CLIENT_ID kein Knopf „Mit Google weiter“ (Einladung, Anmelden, Registrieren)
// 2 „Konto anlegen“ → Registrieren → eingeladen_von = Lena, Bewertung „ok“, Bonus 7 Tage Guthaben;
//   Lena sieht unter „Freunde einladen“ 1 Einladung, 0 echt dabei, „noch nicht ganz startklar“
// 3 per DB: Mail bestätigt + 3 Lerntage in der Frist → zählt echt, Stufe 1 geschafft, Sticker „Erste:r“, Guthaben 7 Tage;
//   im Mini-Profil (gemeinsame Gruppe) sieht die Freundin den Sticker
// 4 Selbst-Einladung vom selben Gerät (Cookie prepped_geraet von Lena) → „verdächtig“; Admin → Einladungs-Programm:
//   Filter „Nur verdächtige“, Freigeben → Status „frei“
// Kurz-Link /e/<code> geht weiter (p96). Den Google-Ablauf selbst testet nichts (kein echter Google-Server).
// Am Ende: Personen p104.*, Gruppe und Einstellungen aufgeräumt.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

const L = 'p104.lena';
const LID = 'p104-lena-id';
const F = 'p104.freundin';
const F_EMAIL = 'p104.freundin@example.org';
const Z = 'p104.zweit';
const Z_EMAIL = 'p104.zweit@example.org';

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
// merken: Häkchen „Auf diesem Gerät merken“ (Opt-in, lib/geraet-merken.ts) – Teil 4 braucht Lenas gemerktes Gerät
async function login(b, n, pw, merken = false) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw);
  if (merken) await p.check('#geraet-merken');
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForTimeout(300);
  return p;
}
const einladerCookie = async (p) => (await p.context().cookies()).find((c) => c.name === 'prepped_einlader');

/** Registrieren-Formular (offene Registrierung) ausfüllen und absenden */
async function registrieren(p, name, email, vorname) {
  await p.fill('#vorname', vorname); await p.fill('#nachname', 'Test');
  await p.fill('#benutzername', name); await p.fill('#email', email);
  await p.fill('#passwort', 'p104passwort1');
  await p.click('#weiter');
  await p.locator('#schulSuche').waitFor({ state: 'visible', timeout: 8000 });
  await p.locator('input[name=mind14][value=ja]').check(); await p.locator('input[name=hinweisGelesen]').check();
  await p.getByRole('button', { name: /Account anlegen/ }).click();
  await p.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
}

let offenVorher = '';
function aufraeumen() {
  sql(`delete from "user" where username like 'p104.%' or email in ('${F_EMAIL}', '${Z_EMAIL}') or id = '${LID}'`);
  sql(`delete from klasse where name = 'p104-Gruppe'`);
  sql(`delete from seitenaufruf where thema_id = 'p104-thema'`);
  sql(`delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  offenVorher = sql(`select coalesce((select wert from einstellung where schluessel = 'registrierung_offen'), '')`);
  sql(`insert into einstellung (schluessel, wert) values ('registrierung_offen', 'ja') on conflict (schluessel) do update set wert = 'ja'`);
  // Schalter auf „nur Tester“ (einladungslinks, einladen_programm, mini_profil wie in den Grunddaten – ihre Vorgabe ist „fertig“;
  // google_login ohne Zeile = Vorgabe „tester“). Standen sie anders, 30 s warten.
  const anders = sql(`select count(*) from funktion_schalter where schluessel in ('einladungslinks', 'einladen_programm', 'google_login', 'mini_profil') and stufe <> 'tester'`);
  const ohneZeile = sql(`select count(*) from (values ('einladungslinks'), ('einladen_programm'), ('mini_profil')) v(k) where not exists (select 1 from funktion_schalter where schluessel = v.k)`);
  sql(`delete from funktion_schalter where schluessel = 'google_login'`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('einladungslinks', 'tester'), ('einladen_programm', 'tester'), ('mini_profil', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  if (anders !== '0' || ohneZeile !== '0') await warte(31000);
  if (anders !== '0') await warte(31000);

  // Lena (Tester, Mail bestätigt) mit dem Passwort von schueler.a
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, tester, mind14, tour_gesehen_am, hinweise_gesehen)
    values ('${LID}', '${L}', '${L}@example.org', true, '${L}', '${L}', 'mitglied', 'Lena', 'Maier', true, true, now(), '["*"]'::jsonb)`);
  sql(`insert into account (id, account_id, provider_id, user_id, password) select '${LID}-acc', '${LID}', 'credential', '${LID}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Wunsch-Link → „Lena lädt dich ein“');
    const f = await neu(b);
    await f.goto(B + '/e/' + L);
    await f.waitForURL(/\/eingeladen$/, { timeout: 15000 });
    const start = await text(f, '#eingeladen');
    pruef(start.includes('Lena lädt dich ein'), 'Startseite zeigt die Einladende: ' + start.slice(0, 80));
    pruef(start.includes('+7 Tage Plus') && start.includes('Guthaben'), 'Bonus +7 Tage Plus aufs Guthaben');
    const code = sql(`select coalesce(einlade_code, '') from "user" where id = '${LID}'`);
    const keks = await einladerCookie(f);
    pruef(/^[A-Z2-9]{8}$/.test(code) && keks?.value === code && keks.httpOnly, `Cookie mit Lenas Code (${code})`);
    pruef((await f.locator('#mit-google').count()) === 0, 'ohne GOOGLE_CLIENT_ID: kein „Mit Google weiter“ auf der Einladung');
    const lg = await neu(b);
    await lg.goto(B + '/login');
    await lg.locator('#benutzername').waitFor({ timeout: 10000 });
    pruef((await lg.locator('#mit-google, [data-test="sozial-knoepfe"]').count()) === 0, 'kein Google-Knopf beim Anmelden');
    await lg.goto(B + '/registrieren');
    await lg.locator('#benutzername').waitFor({ timeout: 10000 });
    pruef((await lg.locator('#mit-google').count()) === 0, 'kein Google-Knopf beim Registrieren');
    const sozial = await lg.request.post(B + '/api/auth/sign-in/social', { data: { provider: 'google', callbackURL: '/' }, headers: { origin: B } });
    // 403 (lib/auth.ts ANBIETER_AUS), nicht 404: der Weg muss in app/api/auth/[...all]/route.ts freigegeben sein –
    // ein 404 hieße, dass Google auch MIT Zugangsdaten nicht ginge (so war es bis 16.12.2026).
    pruef(sozial.status() === 403, `auch über die API kein Google ohne Zugangsdaten, Weg aber erreichbar (Status ${sozial.status()}, erwartet 403)`);
    const rueck = await lg.request.get(B + '/api/auth/callback/google?state=x&code=x', { maxRedirects: 0 });
    pruef((await rueck.text()) !== 'Nicht gefunden', `Rückweg /api/auth/callback/google ist erreichbar (Status ${rueck.status()})`);
    fehler.push(...lg.__fehler);
    await lg.context().close();

    console.log('2 Registrieren über den Link → Einladung offen');
    await f.click('#eingeladen-registrieren');
    await f.waitForURL(/\/registrieren$/, { timeout: 15000 });
    await registrieren(f, F, F_EMAIL, 'Fiona');
    const FID = sql(`select id from "user" where username = '${F}'`);
    pruef(sql(`select coalesce(eingeladen_von, '') from "user" where id = '${FID}'`) === LID, 'eingeladen_von = Lena');
    pruef(sql(`select status || '|' || coalesce(verdacht, '') from einladung_wertung where eingeladener_id = '${FID}'`) === 'ok|', 'Bewertung „ok“, kein Verdacht');
    pruef(sql(`select coalesce(sum(tage), 0) from plus_guthaben where user_id = '${FID}' and quelle = 'eingeladen'`) === '7', 'Freundin: 7 Tage Plus-Guthaben');

    const l = await login(b, L, 'schueler.apass1', true);
    await l.goto(B + '/freunde');
    await l.locator('#freunde-leiter').waitFor({ timeout: 10000 });
    pruef((await text(l, '#wunsch-link')).endsWith('/e/' + L), 'Wunsch-Link /e/' + L);
    pruef((await text(l, '#kurz-link')).endsWith('/e/' + code), 'Kurz-Link /e/<code>');
    pruef((await l.locator('#freunde-link .einladen-qr svg').count()) === 1, 'QR-Code da');
    pruef((await text(l, '#freunde-anzahl')).startsWith('1'), '1 Einladung');
    pruef((await l.locator('#freunde-echt').getAttribute('data-echt')) === '0', 'noch 0 echt dabei');
    const zeile = await text(l, '#freunde-liste');
    pruef(zeile.includes('Fiona') && zeile.includes('noch nicht ganz startklar'), 'Liste: Fiona, noch nicht ganz startklar');
    pruef((await l.locator('#freunde-liste li[data-zustand="laeuft"]').count()) === 1, 'Zustand „läuft“');
    pruef((await l.locator('#freunde-leiter li[data-stufe="1"]').getAttribute('data-erreicht')) === 'nein', 'Stufe 1 noch nicht geschafft');

    console.log('3 Mail bestätigt + 3 Lerntage → echt, Stufe 1');
    sql(`update "user" set email_verified = true, created_at = now() - interval '5 days' where id = '${FID}'`);
    sql(`insert into seitenaufruf (user_id, thema_id, erstellt_am) values
      ('${FID}', 'p104-thema', now() - interval '4 days'), ('${FID}', 'p104-thema', now() - interval '3 days'),
      ('${FID}', 'p104-thema', now() - interval '3 days' + interval '1 hour'), ('${FID}', 'p104-thema', now() - interval '1 day')`);
    await l.reload();
    await l.locator('#freunde-leiter').waitFor({ timeout: 10000 });
    pruef((await l.locator('#freunde-echt').getAttribute('data-echt')) === '1', 'jetzt 1 echt dabei');
    pruef((await l.locator('#freunde-liste li[data-zustand="echt"]').count()) === 1, 'Fiona zählt');
    pruef((await l.locator('#freunde-leiter li[data-stufe="1"]').getAttribute('data-erreicht')) === 'ja', 'Stufe 1 geschafft');
    pruef((await text(l, '#freunde-naechste')).includes('Noch 2'), 'Fortschritt: ' + (await text(l, '#freunde-naechste')));
    pruef((await l.locator('#freunde-belohnungen .einlade-sticker li[data-stufe="1"]').count()) === 1, 'Sticker „Erste:r“ freigeschaltet');
    pruef((await l.locator('#freunde-belohnungen .einlade-rahmen').count()) === 1, 'Profilrahmen freigeschaltet');
    pruef((await l.locator('#freunde-guthaben').getAttribute('data-tage')) === '7', 'Lena: 7 Tage Guthaben (1 Woche Plus)');
    pruef(sql(`select count(*) from einlade_belohnung where user_id = '${LID}' and stufe = 1`) === '1', 'Stufe 1 gespeichert');
    await l.reload();
    await l.locator('#freunde-leiter').waitFor({ timeout: 10000 });
    pruef(sql(`select coalesce(sum(tage), 0) from plus_guthaben where user_id = '${LID}'`) === '7', 'nochmal ansehen schreibt nichts doppelt gut');

    // Mini-Profil: Freundin (Tester, damit mini_profil/einladen_programm an sind) in gemeinsamer Gruppe sieht den Sticker
    sql(`update "user" set tester = true where id = '${FID}'`);
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p104-Gruppe', '2026/27', 'P104-TEST', 'gruppe', '${LID}') returning id`).split('\n')[0]);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${LID}', 'gruppen_admin'), (${G}, '${FID}', 'schueler')`);
    await f.goto(B + '/profil/' + L);
    await f.locator('.profil-karte').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await f.locator('.profil-karte .einlade-sticker li[data-stufe="1"]').count()) === 1, 'Mini-Profil: Sticker „Erste:r“');
    pruef((await f.locator('.profil-karte .einlade-rahmen').count()) === 1, 'Mini-Profil: Rahmen um den Avatar');

    console.log('4 Selbst-Einladung vom selben Gerät → verdächtig, Admin gibt frei');
    const geraet = (await l.context().cookies()).find((c) => c.name === 'prepped_geraet');
    pruef(Boolean(geraet), 'Lenas Gerät ist gemerkt (prepped_geraet)');
    const z = await neu(b);
    if (geraet) await z.context().addCookies([{ name: geraet.name, value: geraet.value, url: B }]);
    await z.goto(B + '/e/' + code);
    await z.waitForURL(/\/eingeladen$/, { timeout: 15000 });
    await z.click('#eingeladen-registrieren');
    await z.waitForURL(/\/registrieren$/, { timeout: 15000 });
    await registrieren(z, Z, Z_EMAIL, 'Zora');
    const ZID = sql(`select id from "user" where username = '${Z}'`);
    const w = sql(`select status || '|' || coalesce(verdacht, '') from einladung_wertung where eingeladener_id = '${ZID}'`);
    pruef(w.startsWith('verdacht|') && w.includes('gleiches Gerät'), 'als verdächtig markiert: ' + w);

    const adm = await login(b, 'admin', 'testtest1234');
    await adm.goto(B + '/admin/einladungslinks/programm?verdacht=1');
    await adm.locator('#programm-liste').waitFor({ timeout: 10000 });
    const vz = adm.locator(`#programm-liste tr[data-eingeladen="${Z}"]`);
    pruef((await vz.count()) === 1 && (await adm.locator(`#programm-liste tr[data-eingeladen="${F}"]`).count()) === 0, 'Filter „Nur verdächtige“: nur Zora');
    pruef((await vz.getAttribute('data-status')) === 'verdacht', 'Status verdächtig in der Liste');
    await vz.locator('[data-freigeben]').click();
    let frei = '';
    for (let i = 0; i < 30 && frei !== 'frei'; i++) { await warte(300); frei = sql(`select status from einladung_wertung where eingeladener_id = '${ZID}'`); }
    pruef(frei === 'frei', 'Freigeben → Status „frei“');
    await adm.goto(B + '/admin/einladungslinks/programm?sort=einlader&richtung=auf');
    await adm.locator('#programm-liste').waitFor({ timeout: 10000 });
    pruef((await adm.locator(`#programm-liste tr[data-eingeladen="${F}"]`).getAttribute('data-echt')) === 'ja', 'Fiona zählt (sortiert nach Einladender)');
    pruef((await adm.locator('#programm-liste th[data-sort="einlader"]').getAttribute('aria-sort')) === 'ascending', 'Sortierung nach „Von“');

    fehler.push(...f.__fehler, ...l.__fehler, ...z.__fehler, ...adm.__fehler);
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
