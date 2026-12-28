// p227 · Ruhigere Heute-Seite (Schalter „heute_ruhiger“, Vorgabe tester): Karte „Dein nächster Schritt“ (app/Heute.tsx,
// lib/heute-naechster-schritt.ts). Personen: p227.t (Tester, Prüfung in 3 Tagen), p227.n (kein Tester, gleiche Prüfung)
// 1 Tester: Karte da, genau ein Knopf, Prüfung als Schritt, führt zu „Neues Übungsset“
// 2 Tester: „Erklär’s mir“ fällt aus der Kachel „Üben“ weg, Tutor-Frage und drei Kacheln bleiben
// 3 Nicht-Tester: keine Karte, Seite wie bisher
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();

const PERSONEN = [['p227.t', true], ['p227.n', false]];
function aufraeumen() {
  sql(`delete from pruefung where titel = 'P227 Schularbeit';
    delete from "user" where username like 'p227.%';
    insert into funktion_schalter (schluessel, stufe) values ('heute_ruhiger', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null;
    delete from rate_limit; delete from login_fehlversuch`);
}
async function login(b, n) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', 'schueler.apass1'); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P227', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into pruefung (fach, art, titel, datum, themen, nur_fuer, erstellt_von) values ('mathematik', 'Schularbeit', 'P227 Schularbeit', current_date + 3, '[]'::jsonb, '${id}-id', '${id}-id')`);
  }
  const b = await chromium.launch();
  const alle = [];
  try {
    console.log('1 Tester');
    const t = await login(b, 'p227.t'); alle.push(t);
    await t.goto(B + '/');
    const karte = t.locator('[data-test="heute-schritt"]');
    await karte.waitFor({ timeout: 15000 });
    pruef(await karte.isVisible(), 'Karte „Dein nächster Schritt“ sichtbar');
    pruef((await karte.getAttribute('data-art')) === 'pruefung', 'Schritt ist die Prüfung');
    pruef(/P227 Schularbeit/.test(await karte.innerText()), 'nennt die Prüfung');
    pruef((await karte.locator('a').count()) === 1, 'genau ein Knopf');

    console.log('2 Kachel „Üben“ ruhiger');
    pruef((await t.locator('.heute-schueler').getByText("Erklär's mir").count()) === 0, '„Erklär’s mir“ weg');
    pruef(await t.locator('.heute-tutor').isVisible(), 'Tutor-Frage bleibt');
    pruef((await t.locator('.heute-raster.drei > section').count()) >= 3, 'drei Kacheln bleiben');

    await karte.locator('a').click();
    await t.waitForURL(/\/uebungen\/neu/, { timeout: 10000 });
    pruef(true, 'Knopf führt zu „Neues Übungsset“');

    console.log('3 Nicht-Tester');
    const n = await login(b, 'p227.n'); alle.push(n);
    await n.goto(B + '/');
    await n.waitForSelector('.heute-schueler', { timeout: 15000 });
    pruef((await n.locator('[data-test="heute-schritt"]').count()) === 0, 'keine Karte ohne Schalter');
  } finally {
    for (const p of alle) pruef(p.__fehler.length === 0, 'keine Seitenfehler' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ') : ''));
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
