// Prüfungen nur für bestimmte Klassen: Lehrkraft (Kurs mit 2 Klassen), Admin, Sichtbarkeit, Erinnerungs-Mails
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map((m) => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.on('dialog', (d) => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const plusTage = (n) => sql(`select to_char((now() at time zone 'Europe/Vienna')::date + ${n}, 'YYYY-MM-DD')`);

function aufraeumen() {
  sql(`delete from pruefung where titel like 'P35%'`);
  sql(`delete from kurs where name like 'P35%'`);
  sql(`delete from klasse where name in ('P35a','P35b','P35x')`);
}

(async () => {
  aufraeumen();
  sql(`delete from rate_limit`);
  const A = sql(`select id from "user" where username='schueler.a'`), C = sql(`select id from "user" where username='schueler.c'`), L = sql(`select id from "user" where username='lehrerin'`);
  const ka = sql(`insert into klasse (name, code, schuljahr) values ('P35a', 'P35AAAAA', '2026/27') returning id`).split('\n')[0];
  const kb = sql(`insert into klasse (name, code, schuljahr) values ('P35b', 'P35BBBBB', '2026/27') returning id`).split('\n')[0];
  const kx = sql(`insert into klasse (name, code, schuljahr) values ('P35x', 'P35XXXXX', '2026/27') returning id`).split('\n')[0];
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${ka}, '${A}', 'schueler'), (${kb}, '${C}', 'schueler')`);
  const kurs = sql(`insert into kurs (fach, name) values ('mathematik', 'P35 Mathe') returning id`).split('\n')[0];
  sql(`insert into kurs_klasse (kurs_id, klasse_id) values (${kurs}, ${ka}), (${kurs}, ${kb}); insert into kurs_lehrkraft (kurs_id, user_id) values (${kurs}, '${L}')`);
  sql(`delete from mail_abmeldung where user_id in ('${A}','${C}') and art='pruefung'`);
  const b = await chromium.launch();
  try {
    console.log('1 Lehrkraft: Prüfung nur für eine Klasse des Kurses');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(`${B}/unterricht/kurs/${kurs}`);
    await l.locator('#pruefungen summary', { hasText: 'Prüfung eintragen' }).click();
    const form = l.locator('#pruefungen form');
    pruef(await form.getByText('Für welche Klassen?').isVisible(), 'Kurs mit 2 Klassen: Formular fragt „Für welche Klassen?“');
    await form.locator('input[name=titel]').fill('P35 Test nur a');
    await form.locator('input[name=datum]').fill(plusTage(7));
    await form.locator(`input[name=klassen][value="${ka}"]`).check();
    await form.locator('button[type=submit]').click();
    await l.waitForTimeout(1500);
    const pa = sql(`select id from pruefung where titel='P35 Test nur a'`);
    pruef(!!pa && sql(`select string_agg(klasse_id::text, ',') from pruefung_klasse where pruefung_id=${pa}`) === ka, 'gespeichert mit Klasse P35a');
    pruef((await l.locator('#pruefungen').innerText()).includes('nur P35a'), 'Liste im Kurs zeigt „nur P35a“');
    // ganzer Kurs (nichts angehakt)
    await l.goto(`${B}/unterricht/kurs/${kurs}`);
    await l.locator('#pruefungen summary', { hasText: 'Prüfung eintragen' }).click();
    await form.locator('input[name=titel]').fill('P35 Test ganzer Kurs');
    await form.locator('input[name=datum]').fill(plusTage(7));
    await form.locator('button[type=submit]').click();
    await l.waitForTimeout(1500);
    const pg = sql(`select id from pruefung where titel='P35 Test ganzer Kurs'`);
    pruef(!!pg && sql(`select count(*) from pruefung_klasse where pruefung_id=${pg}`) === '0', 'ohne Haken: gilt für den ganzen Kurs');
    // fremde Klasse unterschieben (am Formular vorbei)
    await l.goto(`${B}/unterricht/kurs/${kurs}`);
    await l.locator('#pruefungen summary', { hasText: 'Prüfung eintragen' }).click();
    await form.locator('input[name=titel]').fill('P35 Fremd');
    await form.locator('input[name=datum]').fill(plusTage(9));
    await form.evaluate((f, id) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'klassen'; i.value = id; f.appendChild(i); }, kx);
    await form.locator('button[type=submit]').click();
    await l.waitForTimeout(1500);
    pruef(sql(`select count(*) from pruefung where titel='P35 Fremd'`) === '0' && (await form.innerText()).includes('gehört nicht zum Kurs'), 'Klasse außerhalb des Kurses: abgelehnt');

    console.log('2 Admin: Prüfung nur für eine Klasse');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(`${B}/admin/pruefungen`);
    const af = a.locator('form').filter({ hasText: 'Neue Prüfung' });
    pruef(await af.getByText('Für welche Klassen?').isVisible(), 'Admin-Formular fragt „Für welche Klassen?“');
    await af.locator('#fach').selectOption('mathematik');
    await af.locator('#titel').fill('P35 Admin nur b');
    await af.locator('#datum').fill(plusTage(12));
    await af.locator(`input[name=klassen][value="${kb}"]`).check();
    await af.locator('button[type=submit]').click();
    await a.waitForTimeout(1500);
    const pb = sql(`select id from pruefung where titel='P35 Admin nur b'`);
    pruef(!!pb && sql(`select string_agg(klasse_id::text, ',') from pruefung_klasse where pruefung_id=${pb}`) === kb, 'gespeichert mit Klasse P35b');
    await a.goto(`${B}/admin/pruefungen`);
    pruef((await a.locator('main').innerText()).includes('nur P35b'), 'Admin-Liste zeigt „nur P35b“');
    await a.goto(`${B}/admin/pruefungen?bearbeiten=${pb}`);
    pruef(await a.locator(`input[name=klassen][value="${kb}"]`).isChecked(), 'Bearbeiten: Klasse ist angehakt');

    console.log('3 Wer sieht was');
    const sa = await login(b, 'schueler.a', 'schueler.apass1');
    const sc = await login(b, 'schueler.c', 'schueler.cpass1');
    await sa.goto(`${B}/pruefungen`); const ta = await sa.locator('main').innerText();
    await sc.goto(`${B}/pruefungen`); const tc = await sc.locator('main').innerText();
    pruef(ta.includes('P35 Test nur a') && !tc.includes('P35 Test nur a'), 'Test nur für P35a: A sieht ihn, C nicht');
    pruef(tc.includes('P35 Admin nur b') && !ta.includes('P35 Admin nur b'), 'Admin-Prüfung nur für P35b: C sieht sie (auch ohne Mathe als Fach), A nicht');
    pruef(ta.includes('P35 Test ganzer Kurs') && tc.includes('P35 Test ganzer Kurs'), 'Prüfung für den ganzen Kurs: beide sehen sie');
    const direkt = await sc.context().request.get(`${B}/pruefungen/${pa}`);
    pruef(direkt.status() === 404 || !(await direkt.text()).includes('P35 Test nur a'), `C kann die Prüfung von P35a auch direkt nicht öffnen (${direkt.status()})`);

    console.log('4 Erinnerungs-Mail nur an die Klasse');
    const vorher = mails().length;
    await a.goto(`${B}/admin/einstellungen`);
    await a.getByRole('button', { name: 'Fällige jetzt verschicken' }).click();
    await a.waitForSelector('text=Verschickt:', { timeout: 20000 });
    // warten, bis alle erwarteten Mails da sind (sie gehen nacheinander raus)
    const erwartet = [['a@x.at', 'P35 Test nur a'], ['a@x.at', 'P35 Test ganzer Kurs'], ['c@x.at', 'P35 Test ganzer Kurs']];
    for (let i = 0; i < 40 && !erwartet.every(([adr, t]) => mails().slice(vorher).some((m) => m.to.includes(adr) && m.msg.includes(t))); i++) await a.waitForTimeout(500);
    const neu = mails().slice(vorher);
    const an = (adr, titel) => neu.some((m) => m.to.includes(adr) && m.msg.includes(titel));
    pruef(an('a@x.at', 'P35 Test nur a') && !an('c@x.at', 'P35 Test nur a'), 'Erinnerung „P35 Test nur a“: nur an Schülerin aus P35a');
    pruef(an('a@x.at', 'P35 Test ganzer Kurs') && an('c@x.at', 'P35 Test ganzer Kurs'), 'Erinnerung für den ganzen Kurs: an beide');
  } finally {
    aufraeumen();
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
})().catch((e) => { console.error(e); aufraeumen(); process.exit(1); });
