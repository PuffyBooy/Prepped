// Eingabe-Prüfung am Server: manipulierte Anfragen (falscher Typ, zu lang, Steuerzeichen, kaputte IDs) werden abgelehnt
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }

(async () => {
  sql(`delete from rate_limit; delete from wunsch where text like 'P29%'`);
  const b = await chromium.launch();
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  const C = sql(`select id from "user" where username='schueler.c'`);
  const w = sql(`insert into wunsch (user_id, text, kurs_id, fach) values ('${C}', 'P29 Stimme', null, null) returning id`).split('\n')[0];

  console.log('1 Server-Funktion mit falschen Typen (JSON am Formular vorbei)');
  let stimme = null;
  s.on('request', (r) => { const h = r.headers(); if (h['next-action'] && r.method() === 'POST' && (r.postData() || '').startsWith('[')) stimme = { id: h['next-action'], baum: h['next-router-state-tree'] }; });
  await s.goto(B + '/wuensche');
  await s.locator('li, article, div').filter({ hasText: 'P29 Stimme' }).getByRole('button', { name: /Ich auch/ }).last().click(); await s.waitForTimeout(1500);
  pruef(sql(`select count(*) from wunsch_stimme where wunsch_id=${w}`) === '1', 'normale Stimme (Zahl, true) geht durch');
  sql(`delete from wunsch_stimme where wunsch_id=${w}`);
  const schick = (args) => s.evaluate(async ({ a, args }) => { const r = await fetch('/wuensche', { method: 'POST', headers: { 'next-action': a.id, 'content-type': 'text/plain;charset=UTF-8', 'next-router-state-tree': a.baum }, body: JSON.stringify(args) }); return { st: r.status, t: await r.text() }; }, { a: stimme, args });
  if (stimme) {
    for (const [args, was] of [[[String(w), true], 'ID als Text'], [[`${w} or 1=1`, true], 'ID mit SQL-Anhang'], [[w, 'ja'], 'Schalter als Text'], [[w + 0.5, true], 'Kommazahl'], [[{ id: w }, true], 'Objekt statt Zahl'], [[99999999999, true], 'Zahl zu groß']]) {
      const r = await schick(args);
      pruef(r.st === 500 && sql(`select count(*) from wunsch_stimme where wunsch_id=${w}`) === '0', `abgelehnt: ${was} (Status ${r.st})`);
    }
  } else pruef(false, 'Stimm-Aktion nicht abgefangen');

  console.log('2 Formular: zu lang und mit Null-Byte');
  let anfrage = null;
  await s.route('**/wuensche*', async (r) => { if (r.request().method() === 'POST' && (r.request().postDataBuffer() || Buffer.alloc(0)).toString().includes('P29MARKE')) { anfrage = { headers: r.request().headers(), body: r.request().postDataBuffer().toString('utf8') }; await r.abort(); } else await r.continue(); });
  await s.goto(B + '/wuensche');
  await s.fill('textarea[name=text]', 'P29MARKE');
  await s.locator('form').filter({ has: s.locator('textarea[name=text]') }).locator('button[type=submit]').click(); await s.waitForTimeout(1500);
  pruef(!!anfrage, 'Wunsch-Anfrage mitgeschnitten (nicht abgeschickt)');
  if (anfrage) {
    const h = { ...anfrage.headers }; delete h.cookie; delete h['content-length'];
    const senden = (text) => s.context().request.post(B + '/wuensche', { headers: h, data: Buffer.from(anfrage.body.replace('P29MARKE', text), 'utf8'), maxRedirects: 0 });
    let r = await senden('P29 ' + 'x'.repeat(150000));
    pruef(r.status() === 500 && sql(`select count(*) from wunsch where text like 'P29 xxx%'`) === '0', `150 000 Zeichen: abgelehnt (Status ${r.status()})`);
    r = await senden('P29 mit\u0000Null\u0007Byte');
    pruef(r.status() === 200, `Text mit Steuerzeichen: Anfrage läuft durch statt Datenbankfehler (Status ${r.status()})`);
    pruef(sql(`select count(*) from wunsch where text = 'P29 mitNullByte'`) === '1', 'Steuerzeichen wurden entfernt gespeichert');
  }

  console.log('3 API-Routen: IDs nur aus Ziffern');
  const lv = await login(b, 'lehrerin', 'lehrerin1234');
  const m = sql(`select id from material where datei is not null order by id limit 1`);
  if (m) {
    const echt = await lv.context().request.get(`${B}/api/material/${m}`);
    pruef(echt.status() === 200 || echt.status() === 404, `gültige ID wird normal behandelt (${echt.status()})`);
    for (const id of [`${m}abc`, `${m}.0`, `0${m}`, ` ${m}`, '-1', '99999999999']) {
      const r = await lv.context().request.get(`${B}/api/material/${encodeURIComponent(id)}`);
      pruef(r.status() === 404, `/api/material/${id} → 404 (${r.status()})`);
    }
  } else console.log('    (kein Material mit Datei vorhanden)');
  const r1 = await lv.context().request.put(`${B}/api/material/hochladen?${new URLSearchParams({ name: 'a'.repeat(300) + '.pdf', urheberrecht: '1' })}`, { data: Buffer.from('%PDF-1.4') });
  pruef(r1.status() === 400, `Material: Dateiname mit 300 Zeichen → 400 (${r1.status()})`);
  const r2 = await lv.context().request.put(`${B}/api/material/hochladen?${new URLSearchParams({ name: '../x.pdf', urheberrecht: '1' })}`, { data: Buffer.from('%PDF-1.4') });
  pruef(r2.status() === 400, `Material: Dateiname mit Pfad → 400 (${r2.status()})`);
  const r3 = await lv.context().request.put(`${B}/api/material/hochladen?${new URLSearchParams({ name: 'x.pdf', titel: 't'.repeat(201), urheberrecht: '1' })}`, { data: Buffer.from('%PDF-1.4') });
  pruef(r3.status() === 400, `Material: Titel mit 201 Zeichen → 400 (${r3.status()})`);
  const r4 = await s.context().request.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ name: 'n.pdf', fuer: 'mathematik', kurs: '1 or 1=1' })}`, { data: Buffer.from('%PDF-1.4 test') });
  pruef(r4.status() === 400, `Mitschrift: Kurs „1 or 1=1“ → 400 (${r4.status()})`);

  console.log('4 Passwort-Links und „Passwort vergessen“');
  const p = await (await b.newContext()).newPage();
  await p.goto(B + '/passwort-neu?token=' + encodeURIComponent("x' or '1'='1"));
  if (await p.locator('input[name=passwort]').count()) {
    await p.fill('input[name=passwort]', 'einlangespasswort1'); await p.fill('input[name=passwort2]', 'einlangespasswort1');
    await p.locator('form button[type=submit]').click(); await p.waitForTimeout(1500);
    pruef((await p.locator('main').innerText()).includes('Der Link ist ungültig'), 'Token mit falschem Format: „Der Link ist ungültig“');
  } else pruef(true, 'Seite zeigt bei kaputtem Token gar kein Formular');

  sql(`delete from wunsch where text like 'P29%'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
