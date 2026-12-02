// Datensparsamkeit der Antworten: keine Sitzungs-Tokens an den Browser, keine E-Mail-Adressen in der Lehrkraft-Suche
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage(); p.__antworten = [];
  p.on('response', async (r) => { if (r.url().includes('/api/auth/')) { try { p.__antworten.push([r.url(), r.status(), await r.text()]); } catch {} } });
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/');
  return p;
}

(async () => {
  sql(`delete from rate_limit`);
  const b = await chromium.launch();

  console.log('1 Login-Antwort enthält keinen Sitzungs-Token');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  const an = s.__antworten.find(([u]) => u.includes('/sign-in/'));
  pruef(!!an && an[1] === 200, `Login klappt (${an && an[1]})`);
  pruef(!!an && !/"token"|"session"|"user"|"email"/.test(an[2]), `Antwort-Körper ohne token/session/user (${an && an[2].slice(0, 80)})`);
  const token = sql(`select s.token from session s join "user" u on u.id=s.user_id where u.username='schueler.a' order by s.created_at desc limit 1`);
  const html = await (await s.context().request.get(B + '/konto')).text();
  pruef(!html.includes(token), 'Sitzungs-Token steht nirgends in der Seite');
  // Konto → Sicherheit listet die angemeldeten Geräte (Sitzungen) – auch dort nie der Token
  const sicher = await (await s.context().request.get(B + '/konto/sicherheit')).text();
  pruef(sicher.includes('Angemeldete Geräte') && !sicher.includes(token), 'Konto → Sicherheit (Geräte): kein Sitzungs-Token in der Seite');
  const cookie = (await s.context().cookies()).find((c) => c.name.includes('session_token'));
  pruef(!!cookie && cookie.httpOnly, 'Sitzung nur im httpOnly-Cookie');

  console.log('2 Better-Auth-Endpunkte, die Sitzungen/Konten auflisten, sind gesperrt');
  const a = await login(b, 'admin', 'testtest1234');
  for (const [p, wer] of [[s, 'Schülerin'], [a, 'Admin']]) {
    const r = await p.evaluate(async () => {
      const aus = {};
      for (const [m, u] of [['GET', '/api/auth/get-session'], ['GET', '/api/auth/list-sessions'], ['GET', '/api/auth/list-accounts'], ['GET', '/api/auth/admin/list-users'], ['POST', '/api/auth/admin/list-user-sessions'], ['POST', '/api/auth/admin/list-users'], ['GET', '/api/auth/session'], ['POST', '/api/auth/revoke-other-sessions']]) {
        const x = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: m === 'POST' ? '{}' : undefined });
        aus[`${m} ${u}`] = [x.status, (await x.text()).slice(0, 60)];
      }
      return aus;
    });
    const offen = Object.entries(r).filter(([, [st, t]]) => st !== 404 || /token|email/.test(t));
    pruef(offen.length === 0, `${wer}: alle 8 Endpunkte → 404 ${offen.length ? JSON.stringify(offen) : ''}`);
  }

  console.log('3 Abmelden und Passwort ändern gehen weiter');
  const pw = await login(b, 'schueler.c', 'schueler.cpass1');
  const r = await pw.evaluate(async () => { const x = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ currentPassword: 'schueler.cpass1', newPassword: 'schueler.cpass1', revokeOtherSessions: false }) }); return [x.status, await x.text()]; });
  pruef(r[0] === 200 && !/token|"user"/.test(r[1]), `Passwort ändern: 200, Antwort ohne token/user (${r[1].slice(0, 60)})`);
  const aus = await pw.evaluate(async () => (await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status);
  const danach = await pw.context().request.get(B + '/konto', { maxRedirects: 0 });
  pruef(aus === 200 && [302, 303, 307].includes(danach.status()), `Abmelden klappt (${aus}, danach /konto → ${danach.status()})`);

  console.log('4 Lehrkraft-Suche: keine E-Mail-Adressen, keine Teil-Suche in Adressen');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  const drin = sql(`select count(*) from klassen_mitglied where klasse_id=16 and user_id=(select id from "user" where username='lehrerin')`);
  if (drin === '0') sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (16, (select id from "user" where username='lehrerin'), 'lehrkraft')`);
  try {
    const feld = async (q) => {
      await l.goto(B + '/unterricht/16');
      const f = l.locator('input[aria-label^="Schüler suchen"]');
      await f.fill(q); await l.waitForTimeout(1500);
      return (await l.locator('.nutzer-treffer').count()) ? await l.locator('.nutzer-treffer').innerText() : '';
    };
    const mail = sql(`select email from "user" where username='schueler.c'`);
    let t = await feld(mail.split('@')[1]); // nur die Domain, z. B. „x.at“
    pruef(!t.includes('schueler.c'), `Teil einer Adresse („${mail.split('@')[1]}“) findet niemanden`);
    t = await feld(mail);
    pruef(t.includes('schueler.c') || t.includes('Carla') || t.length > 0, `ganze Adresse findet die Person`);
    pruef(!t.includes('@') && !t.includes('•••'), 'Treffer ohne E-Mail-Adresse');
  } finally {
    if (drin === '0') sql(`delete from klassen_mitglied where klasse_id=16 and user_id=(select id from "user" where username='lehrerin')`);
  }

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
