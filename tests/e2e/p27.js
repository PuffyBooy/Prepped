// Rate-Limits: am Server durchgesetzt (Antwort 429 bzw. Hinweis), nicht im Browser
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
// Absenden und auf die Antwort warten: vor dem Senden rechnet der Browser den Botschutz (Proof-of-Work) – auf einem
// langsamen CI-Rechner dauert das länger als eine feste Pause, dann bricht das nächste goto den Versuch ab und er zählt nicht
async function absenden(p) { await p.locator('button[type=submit]').click(); await p.locator('main').getByText(/Wenn es diesen Account|Zu viele Versuche/).waitFor({ timeout: 20000 }); }
const mails = () => fs.existsSync(__dirname + '/mails.log') ? fs.readFileSync(__dirname + '/mails.log', 'utf8').split('\n').filter(Boolean).length : 0;

(async () => {
  sql(`delete from rate_limit; delete from tutor_frage where user_id=(select id from "user" where username='schueler.c') and tag=(now() at time zone 'Europe/Vienna')::date`);
  const b = await chromium.launch();

  console.log('1 KI (kostet pro Anfrage)');
  const c = await login(b, 'schueler.c', 'schueler.cpass1');
  const stati = [];
  for (let i = 0; i < 11; i++) {
    const r = await c.request.post(B + '/api/tutor', { data: { bereich: 'allgemein/start', nachrichten: [{ rolle: 'user', text: 'Was ist 2+2? ' + i }] } });
    stati.push(r.status()); if (i === 10) { const h = r.headers(); pruef(r.status() === 429 && Number(h['retry-after']) > 0, `Tutor: 11. Frage in einer Minute → 429, Retry-After ${h['retry-after']} s`); }
    await r.body().catch(() => {});
  }
  pruef(stati.slice(0, 10).every((s) => s !== 429), 'die ersten 10 gehen durch (' + stati.slice(0, 10).join(',') + ')');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  let t = [];
  for (let i = 0; i < 11; i++) t.push((await l.request.post(B + '/api/termine/auslesen', { multipart: { text: '' } })).status());
  pruef(t[10] === 429 && t.slice(0, 10).every((s) => s !== 429), 'Schularbeitsplan auslesen: 11. in einer Stunde → 429');

  console.log('2 Konto: Passwort vergessen, neues Passwort, Anfrage');
  const v = await (await b.newContext()).newPage();
  const m0 = mails();
  for (let i = 0; i < 4; i++) { await v.goto(B + '/passwort-vergessen'); await v.fill('#wer', 'lehrer.b'); await absenden(v); }
  await v.waitForTimeout(2500);
  const neu = mails() - m0;
  pruef(neu === 3, `Passwort vergessen für dieselbe Person: nur 3 Mails pro Stunde (gekommen: ${neu})`);
  await v.goto(B + '/passwort-vergessen'); await v.fill('#wer', 'jemand.anders'); await absenden(v);
  await v.goto(B + '/passwort-vergessen'); await v.fill('#wer', 'noch.jemand'); await absenden(v);
  pruef((await v.locator('main').innerText()).includes('Zu viele Versuche'), 'pro IP: 6. Versuch in 15 Minuten abgelehnt');
  const n = await (await b.newContext()).newPage();
  let text = '';
  for (let i = 0; i < 11; i++) { await n.goto(B + '/passwort-neu?token=falsch' + i); await n.fill('#passwort', 'langesPasswort1'); await n.fill('#passwort2', 'langesPasswort1'); await n.locator('button[type=submit]').click(); await n.waitForTimeout(700); text = await n.locator('main').innerText(); }
  pruef(/Zu viele Anfragen/.test(text), 'Neues Passwort mit Token: 11. Versuch in 15 Minuten abgelehnt');
  const a = await (await b.newContext()).newPage();
  const anfragen0 = Number(sql('select count(*) from schul_anfrage'));
  for (let i = 0; i < 4; i++) {
    await a.goto(B + '/fuer-schulen?n=' + i + '#anfrage'); await a.fill('#anfrage-schule', 'P27 Schule ' + i); await a.fill('#anfrage-name', 'Test'); await a.fill('#anfrage-email', 'p27@example.org');
    await a.locator('input[name=datenschutz]').check(); await a.locator('form').filter({ has: a.locator('#anfrage-schule') }).locator('button[type=submit]').click(); await a.waitForTimeout(1200);
  }
  pruef(Number(sql('select count(*) from schul_anfrage')) - anfragen0 === 3, 'Anfrageformular (Mail an den Admin): höchstens 3 pro Stunde und IP');
  sql(`delete from schul_anfrage where schule like 'P27%'`);

  console.log('3 Offene Routen und alle API-Routen');
  let k = [];
  for (let i = 0; i < 61; i++) k.push((await b.newContext().then((x) => x.request.get(B + '/api/kalender/unbekannt' + i + '.ics'))).status());
  pruef(k[60] === 429 && k.slice(0, 60).every((s) => s === 404), 'Kalender-Abo ohne Login: 61. Abruf pro Minute → 429');
  const anon = await b.newContext();
  let g = []; for (let i = 0; i < 300; i++) g.push((await anon.request.get(B + '/api/konto/daten')).status());
  const durch = g.filter((s) => s !== 429).length;
  pruef(g.includes(429) && durch <= 300 && g.slice(g.indexOf(429)).every((s) => s === 429), `alle API-Routen zusammen: höchstens 300 pro Minute und IP, dann nur noch 429 (${durch} durch, ${300 - durch} schon vorher in dieser Minute von derselben IP)`);
  const r = await anon.request.get(B + '/api/konto/daten');
  pruef(r.status() === 429 && Number(r.headers()['retry-after']) > 0, 'Antwort 429 mit Retry-After');
  pruef((await anon.request.get(B + '/login')).status() === 200, 'normale Seiten gehen weiter');

  sql(`delete from tutor_frage where user_id=(select id from "user" where username='schueler.c') and tag=(now() at time zone 'Europe/Vienna')::date`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
