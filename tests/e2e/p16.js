const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function neu(b, opt = {}) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw, opt) { const p = await neu(b, opt); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const tutorSystem = () => JSON.parse(fs.readFileSync(__dirname + '/mock-tutor.json', 'utf8')).systemText || '';
async function zustimmen(p) {
  const z = p.locator('.tutor-einwilligung');
  if (await z.count()) { await z.locator('input[type=checkbox]').check(); await z.getByRole('button').click(); await p.waitForTimeout(800); }
}
async function fragen(p, f) {
  await p.locator('.tutor-eingabe textarea').fill(f);
  await p.locator('.tutor-eingabe button[type=submit]').click();
  await p.waitForFunction(() => {
    const u = document.querySelectorAll('.tutor-verlauf .blase.user').length;
    const a = [...document.querySelectorAll('.tutor-verlauf .blase.assistant')];
    const letzte = a.at(-1)?.textContent ?? '';
    return u >= 1 && a.length >= u && letzte.length > 20 && !letzte.includes('denkt nach') && !document.querySelector('.tutor-eingabe button[type=submit]')?.textContent?.includes('…');
  }, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
}

(async () => {
  sql(`delete from rate_limit; delete from tutor_frage where tag=to_char(now() at time zone 'Europe/Vienna','YYYY-MM-DD')::date; delete from tutor_chat where bereich like 'allgemein/%'; delete from klasse where name in ('7z')`);
  const b = await chromium.launch();

  console.log('1 Tutor-Seite (allgemein)');
  const a = await login(b, 'schueler.a', 'schueler.apass1');
  const nav = await text(a, '.kopf-nav');
  pruef(nav.includes('Tutor'), 'Tutor in der Leiste: ' + nav);
  await a.goto(B + '/faecher');
  await a.locator('.kopf-nav a.kopf-link[href="/tutor"]').click();
  await a.waitForURL(B + '/tutor');
  pruef(await a.locator('.tutor-fenster.seite').count() === 1 && (await text(a)).includes('Neues Gespräch'), 'Seite mit Chat und „Neues Gespräch“');
  pruef((await text(a, '.tutor-fenster')).includes('deinem ganzen Stoff'), 'Begrüßung: ganzer Stoff');
  await zustimmen(a);
  await fragen(a, 'Wie berechne ich ein Integral von x^2?');
  let sys = tutorSystem();
  pruef(sys.includes('<uebersicht>') && sys.includes('Integralrechnung') && sys.includes('Lineare Funktionen'), 'Tutor bekommt die Übersicht über den ganzen Stoff');
  pruef(/<bereich fach=\\?"Mathematik\\?" thema=\\?"Integralrechnung/.test(sys), 'passendes Material (Integralrechnung) dabei');
  pruef(sys.includes('<pruefungen>'), 'und die nächsten Prüfungen');
  await a.waitForTimeout(1500);
  pruef(/\/tutor\?chat=\d+$/.test(a.url()), 'Adresse zeigt das Gespräch: ' + a.url().replace(B, ''));
  pruef(sql("select bereich from tutor_chat where bereich like 'allgemein/%' order by id desc limit 1") === 'allgemein/alle', 'Gespräch gespeichert (allgemein)');
  pruef((await text(a, '.tutor-seite-liste')).includes('Heute') && (await text(a, '.tutor-seite-liste')).includes('Wie berechne ich ein Integral'), 'links in der Liste unter „Heute“');
  await a.screenshot({ path: S + 'p16-tutor.png' });

  console.log('2 Fach wählen, Gespräch wechseln');
  await a.selectOption('#tutor-fach', 'mathematik');
  await a.waitForURL(/fach=mathematik/);
  pruef((await text(a, '.tutor-fenster')).includes('deinem Stoff in Mathematik'), 'Fach Mathematik gewählt');
  await fragen(a, 'Was ist eine Steigung?');
  sys = tutorSystem();
  pruef(sys.includes('im Fach Mathematik') && !sys.includes('Chemie:'), 'nur Mathematik im Kontext');
  pruef(sql("select count(*) from tutor_chat where bereich='allgemein/mathematik'") === '1', 'zweites Gespräch (Mathematik)');
  await a.locator('.tutor-seite-chat', { hasText: 'Wie berechne ich ein Integral' }).click();
  await a.waitForTimeout(1500);
  pruef((await text(a, '.tutor-verlauf')).includes('Wie berechne ich ein Integral'), 'früheres Gespräch lädt');
  await a.goto(B + '/chats');
  pruef((await text(a)).includes('Tutor · ganzer Stoff') && (await a.locator('a[href^="/tutor?chat="]').count()) >= 1, '„Meine Tutor-Chats“ verlinkt zurück zur Tutor-Seite');

  console.log('3 Jeder sieht nur seinen Stoff');
  const c = await login(b, 'schueler.c', 'schueler.cpass1');
  await c.goto(B + '/tutor');
  await zustimmen(c);
  await fragen(c, 'Erklär mir das Integral');
  sys = tutorSystem();
  const uebersicht = (sys.match(/<uebersicht>([\s\S]*?)<\/uebersicht>/) || [])[1] || '';
  pruef(!uebersicht.includes('Integralrechnung'), 'schueler.c (anderer Kurs) bekommt fremden Stoff nicht');

  console.log('4 Handy');
  const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
  await h.goto(B + '/tutor');
  pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Handy: nichts ragt seitlich raus');
  pruef((await text(h, '.unten-leiste')).includes('Tutor'), 'Handy-Leiste mit Tutor');
  await h.screenshot({ path: S + 'p16-handy.png' });

  console.log('5 Keine Klasse doppelt');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  const vorher = sql('select count(*) from klasse where demo_welt is null');
  await l.goto(B + '/unterricht');
  await l.locator('summary', { hasText: 'Neue Klasse' }).click();
  await l.fill('#name', '9 A');
  await l.locator('form', { has: l.locator('#name') }).locator('button[type=submit]').click();
  await l.waitForURL(/\/unterricht\/15\?schon=1/, { timeout: 10000 });
  pruef((await text(l)).includes('gab es schon'), '„9 A“ → bestehende 9a, mit Hinweis');
  pruef(sql('select count(*) from klasse where demo_welt is null') === vorher, 'keine neue Klasse angelegt');
  pruef(sql("select rolle from klassen_mitglied where klasse_id=15 and user_id=(select id from \"user\" where username='lehrerin')") === 'lehrkraft', 'Lehrerin ist jetzt Lehrkraft der 9a');
  await l.goto(B + '/unterricht');
  await l.locator('summary', { hasText: 'Neue Klasse' }).click();
  await l.fill('#name', '7z');
  await l.locator('form', { has: l.locator('#name') }).locator('button[type=submit]').click();
  await l.waitForURL(/\/unterricht\/\d+$/, { timeout: 10000 });
  pruef(sql("select count(*) from klasse where name='7z'") === '1', 'neue Klasse 7z angelegt');
  const id7z = sql("select id from klasse where name='7z'");
  await l.goto(B + '/unterricht/' + id7z);
  await l.fill('#k-name', '8C');
  await l.locator('form', { has: l.locator('#k-name') }).locator('button[type=submit]').click();
  await l.waitForTimeout(1500);
  pruef((await text(l)).includes('Die Klasse 8c gibt es schon') && sql(`select name from klasse where id=${id7z}`) === '7z', 'Umbenennen auf bestehenden Namen abgelehnt');

  sql(`delete from klasse where name='7z'; delete from klassen_mitglied where klasse_id=15 and user_id=(select id from "user" where username='lehrerin')`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
