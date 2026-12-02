const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map(m => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
async function neu(b) { const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

(async () => {
  sql("delete from kalender_token; delete from kurs_mitteilung");
  const b = await chromium.launch();

  console.log('1 Kalender-Abo');
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  await sa.goto(B + '/konto/benachrichtigungen');
  await sa.getByRole('button', { name: 'Kalender-Link erstellen' }).click();
  await sa.waitForSelector('text=Im Kalender abonnieren', { timeout: 8000 });
  const url = await sa.locator('input[aria-label="Kalender-Link"]').inputValue();
  pruef(/\/api\/kalender\/[A-Za-z0-9_-]{20,}\.ics$/.test(url), 'Link erstellt: ' + url.replace(/[A-Za-z0-9_-]{20,}/, '…'));
  pruef((await sa.locator('a', { hasText: 'Im Kalender abonnieren' }).getAttribute('href')).startsWith('webcal://'), 'webcal-Link zum Abonnieren');
  let r = await fetch(url);
  const ics = await r.text();
  pruef(r.status === 200 && r.headers.get('content-type').startsWith('text/calendar'), 'ohne Login abrufbar (text/calendar)');
  pruef(ics.startsWith('BEGIN:VCALENDAR') && ics.includes('END:VCALENDAR') && ics.includes('\r\n'), 'gültiges iCalendar');
  pruef(ics.includes('Test Funktionen') && ics.includes('1. Schularbeit') && ics.includes('DTSTART;VALUE=DATE:'), 'Prüfungen als ganztägige Termine');
  pruef(ics.includes('SUMMARY:Abgabe: HÜ Funktionen'), 'Abgabefrist drin');
  pruef(ics.split('\r\n').every(z => Buffer.byteLength(z) <= 75), 'Zeilen höchstens 75 Bytes');
  pruef((await fetch(B + '/api/kalender/falschertokenfalschertoken123.ics')).status === 404, 'falscher Link: 404');
  await sa.getByRole('button', { name: 'Neuen Link erstellen' }).click(); await sa.waitForTimeout(1500);
  pruef((await fetch(url)).status === 404, 'alter Link gilt nach „Neuen Link erstellen“ nicht mehr');
  const sc = await login(b, 'schueler.c', 'schueler.cpass1');
  await sc.goto(B + '/konto/benachrichtigungen'); await sc.getByRole('button', { name: 'Kalender-Link erstellen' }).click(); await sc.waitForSelector('text=Im Kalender abonnieren');
  const icsC = await (await fetch(await sc.locator('input[aria-label="Kalender-Link"]').inputValue())).text();
  pruef(!icsC.includes('Test Funktionen'), 'schueler.c: keine Prüfungen fremder Kurse');

  console.log('2 Mitteilungen an den Kurs');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/kurs/2');
  const vorher = mails().length;
  await l.fill('textarea[name=text]', 'Morgen bitte Taschenrechner mitnehmen!');
  await l.locator('input[name=perMail]').check();
  await l.getByRole('button', { name: '📣 Mitteilung schicken' }).click();
  await l.waitForSelector('text=auch per Mail an', { timeout: 8000 });
  pruef(true, 'Mitteilung verschickt');
  await l.waitForTimeout(2500);
  pruef(mails().slice(vorher).some(m => m.to.includes('a@x.at') && m.msg.includes('Taschenrechner')), 'schueler.a bekommt die Mail');
  pruef(!mails().slice(vorher).some(m => m.to.includes('c@x.at')), 'schueler.c (anderer Kurs) nicht');
  await sa.goto(B + '/');
  pruef((await text(sa)).includes('Morgen bitte Taschenrechner mitnehmen!') && (await text(sa)).includes('Mathematik 9a'), 'steht auf der Startseite (Zeile über dem Tutor)');
  await sa.goto(B + '/kurse'); pruef((await text(sa)).includes('Taschenrechner'), 'steht bei „Meine Kurse“');
  await sc.goto(B + '/'); pruef(!(await text(sc)).includes('Taschenrechner'), 'schueler.c sieht sie nicht');

  console.log('3 Lernplan (jetzt auf der Seite der Prüfung)');
  // die Prüfung in den Grunddaten hat ein festes Datum – für den Lernplan muss sie in der Zukunft liegen
  sql("update pruefung set datum = (now() at time zone 'Europe/Vienna')::date + 7 where kurs_id=2 and titel='1. Schularbeit'");
  await sa.goto(B + '/pruefungen/' + sql("select id from pruefung where kurs_id=2 and titel='1. Schularbeit' order by id desc limit 1"));
  const start = await text(sa);
  pruef(start.includes('Lernplan:') || start.includes('Morgen ist die Prüfung'), 'Lernplan auf der Checkliste');
  pruef(await sa.locator('.prep-chip').count() >= 1, 'heutige Punkte markiert');
  await sa.screenshot({ path: S + 'p10-heute.png', fullPage: true });

  console.log('4 Vorlesen und mündlich üben');
  await sa.goto(B + '/mathematik/lineare-funktionen/lineare-funktionen');
  // der Knopf erscheint erst, wenn die Seite im Browser fertig ist (Sprachausgabe gibt es nur dort)
  await sa.getByRole('button', { name: /Vorlesen/ }).waitFor({ timeout: 15000 }).catch(() => {});
  pruef(await sa.getByRole('button', { name: /Vorlesen/ }).count() === 1, 'Knopf „Vorlesen“ auf Lernseiten');
  await sa.getByRole('button', { name: /Vorlesen/ }).click();
  pruef(await sa.getByRole('button', { name: 'Stopp' }).count() === 1, 'Vorlesen startet (Pause/Stopp/Tempo)');
  await sa.getByRole('button', { name: 'Stopp' }).click();
  await sa.getByRole('button', { name: /Tutor/ }).first().click();
  const zust = sa.locator('.tutor-einwilligung');
  if (await zust.count()) { await zust.locator('input[type=checkbox]').check(); await zust.getByRole('button').click(); await sa.waitForTimeout(1000); }
  await sa.locator('.tutor-schnell').getByRole('button', { name: 'Mündlich prüfen', exact: true }).click();
  // mit Spracheingabe kommt erst die Wahl „Mit Stimme“ / „Lieber tippen“
  await sa.getByRole('button', { name: /Lieber tippen/ }).click();
  await sa.waitForTimeout(2500);
  pruef((await text(sa, '.tutor-verlauf')).includes('Prüf mich bitte mündlich'), 'Mündlich prüfen schickt den Auftrag an den Tutor');

  console.log('5 App (Manifest)');
  r = await fetch(B + '/manifest.webmanifest');
  const mf = await r.json().catch(() => ({}));
  pruef(r.status === 200 && mf.name === 'Prepped' && mf.display === 'standalone', 'Manifest ohne Login abrufbar');
  for (const i of ['/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png']) pruef((await fetch(B + i)).status === 200, 'Symbol ' + i);
  pruef((await (await fetch(B + '/login')).text()).includes('manifest.webmanifest'), 'Seite verweist auf das Manifest');

  console.log('6 Mitteilung löschen');
  await l.goto(B + '/unterricht/kurs/2'); await l.locator('#mitteilungen').getByRole('button', { name: 'Löschen' }).click(); await l.waitForTimeout(1500);
  pruef(sql('select count(*) from kurs_mitteilung') === '0', 'gelöscht');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
