// Login- und Sitzungs-Tokens: nur im HttpOnly-Cookie, nie im Browser-Speicher; Sitzungen laufen ab
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage(); let setCookie = '';
  p.on('response', async (r) => { if (r.url().includes('/api/auth/sign-in')) setCookie = (await r.allHeaders())['set-cookie'] || ''; });
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/');
  return { p, setCookie };
}
// Sitzung genau dieses Browsers: über den Token im Cookie (Teil vor dem Punkt ist der Token in der Datenbank)
const sitzungVon = async (p) => { const c = (await p.context().cookies()).find((x) => x.name.includes('session_token')); return sql(`select id from session where token='${decodeURIComponent(c.value).split('.')[0]}'`); };

(async () => {
  sql('delete from rate_limit');
  const b = await chromium.launch();

  console.log('1 Cookie');
  const { p: s, setCookie } = await login(b, 'schueler.a', 'schueler.apass1');
  const zeile = setCookie.split('\n').find((z) => z.includes('session_token')) || '';
  pruef(/HttpOnly/i.test(zeile), 'Sitzungs-Cookie ist HttpOnly');
  pruef(/SameSite=Lax/i.test(zeile), 'SameSite=Lax');
  pruef(/Path=\//.test(zeile), 'Path=/');
  pruef(/Max-Age=1209600/.test(zeile), 'Max-Age 14 Tage (vorher 30): ' + (zeile.match(/Max-Age=\d+/) || ['?'])[0]);
  console.log('    (Secure kommt nur über HTTPS dazu – am Server ist BETTER_AUTH_URL immer https://…, hier läuft der Test über http)');
  const token = (await s.context().cookies()).find((c) => c.name.includes('session_token'));
  pruef(!!token && token.httpOnly, 'Browser kennt das Cookie nur als httpOnly');
  await s.goto(B + '/');
  const sichtbar = await s.evaluate(() => document.cookie);
  pruef(!sichtbar.includes('session_token'), 'JavaScript sieht das Sitzungs-Cookie nicht (document.cookie)');
  const speicher = await s.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  const roh = decodeURIComponent(token.value).split('.')[0];
  pruef(!speicher.includes(roh) && !/token/i.test(speicher), 'kein Token in localStorage/sessionStorage');

  console.log('2 Ablauf');
  // Better Auth: abgelaufene Sitzung
  sql(`update session set expires_at = now() - interval '1 minute' where id='${await sitzungVon(s)}'`);
  await s.goto(B + '/abgaben'); pruef(s.url().includes('/login'), 'nach Ablauf (expires_at) → Login');
  // Höchstdauer ab Login: 60 Tage (Schüler), 7 Tage (Admin)
  const { p: s2 } = await login(b, 'schueler.a', 'schueler.apass1');
  const alt = await sitzungVon(s2);
  sql(`update session set created_at = now() - interval '59 days' where id='${alt}'`);
  await s2.goto(B + '/abgaben'); pruef(!s2.url().includes('/login'), 'Schülerin: 59 Tage nach Login noch angemeldet');
  sql(`update session set created_at = now() - interval '61 days' where id='${alt}'`);
  await s2.goto(B + '/abgaben'); pruef(s2.url().includes('/login'), 'Schülerin: nach 61 Tagen → Login');
  pruef(sql(`select count(*) from session where id='${alt}'`) === '0', '… und die Sitzung ist in der Datenbank gelöscht');
  const { p: a } = await login(b, 'admin', 'testtest1234');
  const adm = await sitzungVon(a);
  sql(`update session set created_at = now() - interval '6 days' where id='${adm}'`);
  await a.goto(B + '/admin'); pruef(a.url().endsWith('/admin'), 'Admin: 6 Tage nach Login noch angemeldet');
  sql(`update session set created_at = now() - interval '8 days' where id='${adm}'`);
  await a.goto(B + '/admin'); pruef(!a.url().endsWith('/admin'), 'Admin: nach 8 Tagen → abgemeldet');
  const api = await a.context().request.get(B + '/api/konto/daten');
  pruef(api.status() === 401, 'auch API-Routen lehnen die alte Sitzung ab (401)');

  console.log('3 Abmelden');
  const { p: s3 } = await login(b, 'schueler.a', 'schueler.apass1');
  const id3 = await sitzungVon(s3);
  await s3.goto(B + '/konto');
  await s3.locator('.kopf [data-menue="konto"] > button').click();
  await s3.locator('.kopf [data-menue="konto"]').getByRole('button', { name: 'Abmelden' }).first().click(); await s3.waitForURL(/\/login/);
  pruef(sql(`select count(*) from session where id='${id3}'`) === '0', 'Abmelden löscht die Sitzung am Server');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
