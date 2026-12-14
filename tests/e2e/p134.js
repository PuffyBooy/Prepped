// Schul-Installation (lib/schul-installation.ts): eine Installation nur für EINE Schule (z. B. sacrecoeur.prepped.at)
// - „/“ ohne Login → /login; öffentliche Seiten von Prepped (Preise, Demo, Schulseiten …) → 308 zur Basis-Domain;
//   Verwalten der Schule bleibt hier; nichts in Suchmaschinen
// - Login zeigt die Schule; /login?name=… füllt den Namen vor (es geht gleich mit dem Passwort weiter)
// - Registrieren ohne Schulwahl: neue Konten kommen gleich zur Schule (Hauptschule), mit Code bestätigt
// - Kopfzeile zeigt die Schule auch ohne Hauptschule; eigenes Cookie-Präfix (COOKIE_PRAEFIX)
// - /api/intern/konto-da: nur mit richtigem Geheimnis, sonst 404 – und im normalen Prepped gar nicht
// - normales Prepped (Port 3000) bleibt wie es ist
// Dafür: eine zweite App auf 3002 mit SCHUL_INSTALLATION.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync, spawn } = require('child_process');
const path = require('path');
const B = 'http://localhost:3000';
const S = 'http://localhost:3002';
const SLUG = 'p134-schule';
const SCHULNAME = 'P134 Gymnasium Testberg';
const GEHEIM = 'p134-gemeinsames-geheimnis-nur-fuer-tests-0123456789';
const PASSWORT = 'p134passwort1';
const REPO = path.join(__dirname, '../..');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const holen = (url, opt = {}) => fetch(url, { redirect: 'manual', ...opt });
const UID = (name) => `(select id from "user" where username='${name}')`;

const server = spawn('npx', ['next', 'start', '-p', '3002'], {
  cwd: REPO,
  env: { ...process.env, BETTER_AUTH_URL: S, SCHUL_INSTALLATION: SLUG, COOKIE_PRAEFIX: 'p134', INTERN_GEHEIMNIS: GEHEIM },
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: S }]);
  return c.newPage();
}

/** Registrieren auf der Schul-Installation (beide Schritte), danach „Später bestätigen“ */
async function registrieren(b, d) {
  const p = await neu(b);
  await p.goto(S + '/registrieren');
  await p.fill('#vorname', d.vorname); await p.fill('#nachname', 'Test');
  await p.fill('#benutzername', d.benutzername); await p.fill('#email', d.benutzername + '@example.org');
  await p.fill('#passwort', PASSWORT);
  await p.click('#weiter');
  await p.locator('#klassenCode').waitFor({ state: 'visible', timeout: 8000 });
  const ohneWahl = (await p.locator('#schulSuche').count()) === 0 && (await p.locator('#schulCode').count()) === 0;
  const feste = await p.locator('[data-test=feste-schule]').innerText().catch(() => '');
  if (d.code) await p.fill('#klassenCode', d.code);
  await p.locator('input[name=mind14][value=ja]').check(); await p.locator('input[name=hinweisGelesen]').check();
  await p.getByRole('button', { name: 'Account anlegen' }).click();
  let da = await p.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 }).then(() => true, () => false);
  if (da) {
    await p.click('#spaeter');
    da = await p.waitForURL((u) => !u.pathname.startsWith('/registrieren'), { timeout: 15000 }).then(() => true, () => false);
  }
  return { p, da, ohneWahl, feste };
}

(async () => {
  sql(`delete from "user" where username in ('p134.ohne','p134.code','p134.zu')`);
  sql(`delete from schule where slug='${SLUG}'`);
  sql(`delete from einstellung where schluessel='registrierung_offen'`);
  sql(`insert into schule (slug, name, ort, plz, schultyp, status, offiziell) values ('${SLUG}', '${SCHULNAME}', 'Testberg', '1234', 'AHS', 'pilot', true)`);
  const SID = sql(`select id from schule where slug='${SLUG}'`);
  const [klasseId, klassenCode] = sql(`select id, code from klasse where code is not null order by id limit 1`).split('|');
  const b = await chromium.launch();
  try {
    for (let i = 0; i < 90; i++) { if ((await fetch(S + '/login').catch(() => null))?.ok) break; await warte(1000); }
    pruef((await fetch(S + '/login').catch(() => null))?.ok, 'Schul-Installation läuft auf 3002');

    console.log('1 Ohne Login: „/“ → Login, öffentliche Seiten → Basis-Domain');
    let r = await holen(S + '/');
    pruef([302, 307].includes(r.status) && new URL(r.headers.get('location'), S).pathname === '/login', `/ → ${r.status} ${r.headers.get('location')}`);
    for (const pfad of ['/preise', '/demo', '/demo/rundgang', '/faq', '/presse/logo/prepped-favicon.svg', `/schule/${SLUG}`, '/schulen?q=BRG', '/eingeladen']) {
      r = await holen(S + pfad);
      pruef(r.status === 308 && r.headers.get('location') === 'https://prepped.at' + pfad, `${pfad} → ${r.status} ${r.headers.get('location')}`);
    }
    r = await holen(S + `/schule/${SLUG}/verwalten`);
    pruef([302, 307].includes(r.status) && r.headers.get('location').includes('/login?weiter='), `Verwalten bleibt hier (→ Login): ${r.headers.get('location')}`);
    for (const pfad of ['/login', '/registrieren', '/datenschutz', '/impressum', '/hilfe', '/passwort-vergessen']) {
      r = await holen(S + pfad);
      pruef(r.status === 200, `${pfad}: ${r.status}`);
    }
    pruef((await holen(S + '/login')).headers.get('x-robots-tag') === 'noindex, nofollow', 'X-Robots-Tag: noindex');
    pruef((await (await fetch(S + '/robots.txt')).text()).includes('Disallow: /'), 'robots.txt sperrt alles');

    console.log('2 Login-Seite zeigt die Schule');
    const p = await neu(b);
    await p.goto(S + '/login');
    pruef((await p.locator('.auth-schule strong').innerText()) === SCHULNAME, 'Name der Schule im Rahmen');
    pruef((await p.locator('main').innerText()).includes(`Für Schülerinnen, Schüler und Lehrkräfte: ${SCHULNAME}.`), 'Unterzeile mit der Schule');
    pruef((await p.locator('a[href="https://prepped.at/login"]').count()) === 1, '„Nicht an dieser Schule?“ führt zu prepped.at');
    pruef(!(await p.locator('main').innerText()).includes('Sacré Coeur?'), 'kein Link zu Sacré Coeur');

    console.log('3 Registrieren: keine Schulwahl, gleich an der Schule');
    // Vorgabe in einer Schul-Installation: nur mit Code (wie bisher bei Sacré Coeur)
    const z = await registrieren(b, { vorname: 'Zora', benutzername: 'p134.zu' });
    pruef(!z.da && sql(`select count(*) from "user" where username='p134.zu'`) === '0', 'ohne Code standardmäßig kein Konto');
    sql(`insert into einstellung (schluessel, wert) values ('registrierung_offen', 'ja')`);
    const o = await registrieren(b, { vorname: 'Olga', benutzername: 'p134.ohne' });
    pruef(o.ohneWahl && o.feste.includes(SCHULNAME), `keine Schulwahl, „Deine Schule: ${SCHULNAME}“`);
    pruef(o.da, 'registriert (ohne Code)');
    pruef(sql(`select rolle||' '||coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${SID} and user_id=${UID('p134.ohne')}`) === 'schueler -', 'an der Schule (ohne Code nicht bestätigt)');
    pruef(sql(`select haupt_schule_id from "user" where username='p134.ohne'`) === SID, 'Hauptschule gesetzt');
    const c = await registrieren(b, { vorname: 'Carl', benutzername: 'p134.code', code: klassenCode });
    pruef(c.da, 'registriert mit Klassen-Code');
    pruef(sql(`select rolle||' '||coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${SID} and user_id=${UID('p134.code')}`) === 'schueler code', 'mit Code: bestätigt');
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${klasseId} and user_id=${UID('p134.code')}`) === '1', 'in der Klasse');
    const kekse = (await c.p.context().cookies()).map((k) => k.name);
    pruef(kekse.includes('p134.session_token'), `Cookie mit eigenem Präfix: ${kekse.join(', ')}`);

    console.log('4 Kopfzeile zeigt die Schule – auch ohne Hauptschule');
    await c.p.goto(S + '/');
    pruef(new URL(c.p.url()).pathname === '/' && (await c.p.locator('.kopf-schule-name').innerText()) === SCHULNAME, 'mit Hauptschule: Name in der Kopfzeile, „/“ ist Heute');
    sql(`update "user" set haupt_schule_id=null where username='p134.code'`);
    await c.p.reload();
    pruef((await c.p.locator('.kopf-schule-name').innerText().catch(() => '')) === SCHULNAME, 'ohne Hauptschule: trotzdem die Schule der Installation');

    console.log('5 /login?name=… (von prepped.at): Name vorausgefüllt, gleich das Passwort');
    const l = await neu(b);
    await l.goto(S + '/login?name=P134.Ohne');
    await l.locator('#passwort').waitFor({ timeout: 8000 });
    pruef((await l.locator('.meldung.ok').innerText()) === `Dein Konto ist hier bei ${SCHULNAME}. Melde dich mit deinem Passwort an.`, 'Meldung mit dem Namen der Schule');
    pruef((await l.locator('.auth-wer b').innerText()) === 'p134.ohne', 'Name vorausgefüllt');
    await l.fill('#passwort', PASSWORT);
    await l.click('button[type=submit]');
    pruef(await l.waitForURL((u) => u.pathname === '/', { timeout: 15000 }).then(() => true, () => false), 'mit dem Passwort angemeldet');

    console.log('6 /api/intern/konto-da');
    const frage = (basis, geheimnis, name) => holen(basis + '/api/intern/konto-da', { method: 'POST', headers: { 'content-type': 'application/json', ...(geheimnis ? { 'x-prepped-geheimnis': geheimnis } : {}) }, body: JSON.stringify({ name }) });
    pruef((await frage(S, null, 'p134.ohne')).status === 404, 'ohne Geheimnis: 404');
    pruef((await frage(S, 'falsch-'.repeat(8), 'p134.ohne')).status === 404, 'falsches Geheimnis: 404');
    r = await frage(S, GEHEIM, 'P134.Ohne');
    pruef(r.status === 200 && (await r.json()).da === true, 'Konto da: { da: true }');
    r = await frage(S, GEHEIM, 'p134.gibts-nicht');
    pruef(r.status === 200 && (await r.json()).da === false, 'Konto nicht da: { da: false }');
    r = await holen(S + '/api/intern/konto-da', { headers: { 'x-prepped-geheimnis': GEHEIM, 'x-forwarded-for': '203.0.113.5' }, method: 'POST', body: '{"name":"p134.ohne"}' });
    pruef(r.status === 404, 'von außen (X-Forwarded-For öffentlich): 404');
    pruef((await frage(B, GEHEIM, 'p134.ohne')).status === 404, 'normales Prepped: 404');

    console.log('7 Normales Prepped bleibt wie es ist');
    r = await holen(B + '/');
    pruef(r.status === 200 && (await r.text()).includes('application/ld+json'), `/ ohne Login: öffentliche Startseite (${r.status})`);
    pruef((await holen(B + '/preise')).status === 200, '/preise: 200');
    pruef(!(await holen(B + '/login')).headers.get('x-robots-tag'), 'kein X-Robots-Tag');
    const n = await neu(b);
    await n.goto(B + '/login');
    pruef((await n.locator('.auth-schule').count()) === 0, 'Login ohne Schule');
  } catch (e) {
    console.log('ABBRUCH', e);
    console.log(serverLog.slice(-2000));
    fail++;
  }
  await b.close();
  try { process.kill(-server.pid, 'SIGTERM'); } catch {}
  sql(`delete from "user" where username in ('p134.ohne','p134.code','p134.zu')`);
  sql(`delete from schule where slug='${SLUG}'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
