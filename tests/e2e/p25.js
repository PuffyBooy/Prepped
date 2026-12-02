// Broken Access Control: manipulierte Anfragen mit fremden IDs (so wie ein Angreifer sie schicken würde)
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }

(async () => {
  sql(`delete from rate_limit; delete from wunsch where text like 'P25%'`);
  const b = await chromium.launch();

  console.log('1 Demo-Lehrkraft will eine echte Klasse an ihren Kurs hängen');
  const d = await (await b.newContext()).newPage();
  await d.context().addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  await d.goto(B + '/demo'); await d.getByText('Als Lehrkraft', { exact: true }).click(); await d.getByRole('button', { name: /Demo starten als Lehrkraft/ }).click();
  await d.waitForURL((u) => !u.pathname.startsWith('/demo'), { timeout: 30000 });
  const welt = sql(`select max(id) from demo_welt`);
  const echt = sql(`select id from klasse where demo_welt is null order by id limit 1`);
  await d.goto(B + '/unterricht/kurs-neu');
  const demoKlassen = sql(`select string_agg(id::text, ',') from klasse where demo_welt=${welt}`).split(',');
  const angeboten = await d.locator('input[name=klassen]').evaluateAll((l) => l.map((x) => x.value));
  pruef(angeboten.length > 0 && angeboten.every((v) => demoKlassen.includes(v)), `Formular der Demo-Lehrkraft bietet nur Klassen der eigenen Demo-Welt an (${angeboten.join(',')})`);
  // Angriff am Formular vorbei: echte Anfrage einer Lehrkraft mitschneiden (abbrechen), dann als Demo-Lehrkraft abschicken
  const lv = await login(b, 'lehrerin', 'lehrerin1234');
  let anfrage = null;
  await lv.route('**/unterricht/kurs-neu*', async (r) => { if (r.request().method() === 'POST') { anfrage = { headers: r.request().headers(), body: r.request().postDataBuffer() }; await r.abort(); } else await r.continue(); });
  await lv.goto(B + '/unterricht/kurs-neu');
  await lv.locator(`input[name=klassen][value="${echt}"]`).check();
  await lv.locator('form button[type=submit]').first().click(); await lv.waitForTimeout(1500);
  pruef(!!anfrage && anfrage.body.toString().includes("klassen"), 'Anfrage „Kurs anlegen“ mitgeschnitten (nicht abgeschickt)');
  const kurseVorher = sql(`select count(*) from kurs where demo_welt=${welt}`);
  if (anfrage) {
    const h = { ...anfrage.headers }; delete h.cookie; delete h['content-length'];
    const r = await d.context().request.post(B + '/unterricht/kurs-neu', { headers: h, data: anfrage.body, maxRedirects: 0 });
    const t = await r.text();
    console.log('    Antwort an Demo-Lehrkraft:', r.status(), (t.match(/Diese Klasse gibt es nicht|NEXT_REDIRECT[^"]*/) || ['?'])[0]);
    pruef(t.includes('Diese Klasse gibt es nicht'), 'Antwort: „Diese Klasse gibt es nicht.“');
  }
  pruef(sql(`select count(*) from kurs_klasse kk join kurs k on k.id=kk.kurs_id where k.demo_welt=${welt} and kk.klasse_id=${echt}`) === '0' && sql(`select count(*) from kurs where demo_welt=${welt}`) === kurseVorher, 'Server lehnt ab: kein Demo-Kurs mit echter Klasse');

  console.log('2 Lehrkraft ändert ihren Kurs auf eine fremde Demo-Klasse');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  const demoKlasse = demoKlassen[0];
  let aktion = null;
  l.on('request', (r) => { const h = r.headers(); if (h['next-action'] && r.method() === 'POST' && !aktion) aktion = { id: h['next-action'], baum: h['next-router-state-tree'], body: r.postData() }; });
  await l.goto(B + '/unterricht/kurs/2');
  // „Einstellungen“ des Kurses: Klassen-Haken umschalten löst kursAendernAktion aus
  const haken = l.locator('#einstellungen input[type=checkbox]').first();
  if (await haken.count()) {
    const war = await haken.isChecked();
    await haken.click(); await l.waitForTimeout(1500);
    if (war !== (await haken.isChecked())) await haken.click(); await l.waitForTimeout(1500);
  }
  if (aktion && /^\[2,/.test(aktion.body || '')) {
    const args = JSON.parse(aktion.body); args[2] = [Number(demoKlasse)];
    const st = await l.evaluate(async ({ a, args }) => (await fetch('/unterricht/kurs/2', { method: 'POST', headers: { 'next-action': a.id, 'content-type': 'text/plain;charset=UTF-8', 'next-router-state-tree': a.baum }, body: JSON.stringify(args) })).status, { a: aktion, args });
    pruef(st === 200 && sql(`select count(*) from kurs_klasse where kurs_id=2 and klasse_id=${demoKlasse}`) === '0', 'Server lehnt ab: echte Lehrkraft kann keine Demo-Klasse anhängen');
    pruef(sql(`select count(*) from kurs_klasse where kurs_id=2`) !== '0', 'Kurs behält seine Klassen');
  } else console.log('    (Kurs-Einstellungs-Aktion nicht abgefangen:', aktion && aktion.body, ')');

  console.log('3 Schülerin stimmt für einen Wunsch aus einem fremden Kurs');
  const C = sql(`select id from "user" where username='schueler.c'`);
  const sichtbar = sql(`insert into wunsch (user_id, text, kurs_id, fach) values ('${C}', 'P25 sichtbar', null, null) returning id`).split('\n')[0];
  const fremd = sql(`insert into wunsch (user_id, text, kurs_id, fach) values ('${C}', 'P25 fremder Kurs', 3, 'mathematik') returning id`).split('\n')[0];
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  let stimme = null;
  s.on('request', (r) => { const h = r.headers(); if (h['next-action'] && r.method() === 'POST') stimme = { id: h['next-action'], baum: h['next-router-state-tree'], body: r.postData() }; });
  await s.goto(B + '/wuensche');
  pruef(!(await s.locator('main').innerText()).includes('P25 fremder Kurs'), 'Liste zeigt den fremden Wunsch nicht');
  await s.locator('li, article, div').filter({ hasText: 'P25 sichtbar' }).getByRole('button', { name: /Ich auch/ }).last().click(); await s.waitForTimeout(1500);
  pruef(sql(`select count(*) from wunsch_stimme where wunsch_id=${sichtbar}`) === '1', 'Stimme für sichtbaren Wunsch zählt');
  if (stimme) {
    const st = await s.evaluate(async ({ a, id }) => (await fetch('/wuensche', { method: 'POST', headers: { 'next-action': a.id, 'content-type': 'text/plain;charset=UTF-8', 'next-router-state-tree': a.baum }, body: JSON.stringify([id, true]) })).status, { a: stimme, id: Number(fremd) });
    pruef(st === 200 && sql(`select count(*) from wunsch_stimme where wunsch_id=${fremd}`) === '0', 'manipulierte Stimme für fremden Wunsch wird ignoriert');
  } else pruef(false, 'Stimm-Aktion nicht abgefangen');

  sql(`delete from wunsch where text like 'P25%'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
