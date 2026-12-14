const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function neu(b, opt = {}) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await (typeof sel === 'string' ? p.locator(sel).first() : p).innerText()).replace(/\s+/g, ' ');
const C = "(select id from \"user\" where username='schueler.c')";

(async () => {
  sql(`delete from rate_limit; delete from einladung where notiz like 'Link für %'; delete from "user" where email='lia@x.at'; delete from klassen_mitglied where klasse_id=15 and user_id=${C}`);
  const b = await chromium.launch();

  console.log('1 Lehrkraft erstellt im Kurs einen Link');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/kurs/2#schueler');
  pruef((await text(l, '#schueler')).includes('Schüler einladen'), 'Bereich „Schüler einladen“ im Kurs');
  await l.locator('#schueler').getByRole('button', { name: /Einladungslink erstellen/ }).click();
  await l.waitForSelector('.einladen-neu', { timeout: 10000 });
  const code = (await l.locator('.einladen-neu .einladen-code').innerText()).trim();
  const link = (await l.locator('.einladen-neu code.link-kasten').innerText()).trim();
  pruef(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code) && /\/einladung\/[A-Za-z0-9_-]{16,}$/.test(link), 'Code und Link: ' + code);
  pruef(await l.locator('.einladen-neu .einladen-qr svg').count() === 1, 'QR-Code wird angezeigt');
  pruef(sql(`select k.name||' '||e.rolle||' '||e.max_nutzungen from einladung e join klasse k on k.id=e.klasse_id where e.code='${code.replace('-', '')}'`) === '9a mitglied 0', 'gespeichert: Klasse 9a, Schüler, beliebig oft');
  await l.getByRole('button', { name: '⛶ Groß zeigen' }).click();
  pruef(await l.locator('.einladen-gross .einladen-qr.gross svg').isVisible() && (await text(l, '.einladen-gross')).includes(code), 'Großansicht mit QR-Code und Code');
  await l.screenshot({ path: S + 'p15-gross.png' });
  await l.keyboard.press('Escape');
  pruef(await l.locator('.einladen-gross').count() === 0, 'Esc schließt die Großansicht');
  await l.reload();
  pruef((await text(l, '#schueler')).includes(code) && (await text(l, '#schueler')).includes('Aktive Links ('), 'Link steht bei „Aktive Links“');
  await l.goto(B + '/unterricht/einladungen');
  pruef((await text(l)).includes(code), 'auch unter Unterricht → Einladungen');

  console.log('2 Neue Schülerin registriert sich über den Link');
  const r = await neu(b);
  await r.goto(link);
  await r.fill('#vorname', 'Lia'); await r.fill('#nachname', 'Link');
  await r.fill('#benutzername', 'lia.link'); await r.fill('#email', 'lia@x.at');
  await r.fill('#passwort', 'liapasswort1');
  await r.click('#weiter');
  await r.locator('input[name=mind14][value=ja]').check(); await r.locator('input[name=hinweisGelesen]').check();
  await r.locator('button[type=submit]').click();
  await r.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
  await r.click('#spaeter');
  await r.waitForURL(/\/abgaben$/, { timeout: 15000 });
  pruef(sql("select k.name from klassen_mitglied km join klasse k on k.id=km.klasse_id join \"user\" u on u.id=km.user_id where u.username='lia.link'") === '9a', 'Lia ist sofort in der 9a');
  await r.goto(B + '/kurse');
  pruef((await text(r)).includes('Mathematik 9a'), 'und sieht den Kurs Mathematik 9a');

  console.log('3 Bestehendes Konto nimmt den Link an');
  const c = await login(b, 'schueler.c', 'schueler.cpass1');
  await c.goto(link);
  await c.getByRole('button', { name: 'Einladung annehmen' }).click();
  await c.waitForTimeout(2500);
  pruef(sql(`select count(*) from klassen_mitglied where klasse_id=15 and user_id=${C}`) === '1', 'schueler.c ist jetzt auch in der 9a');

  console.log('4 Klassenseite und Zurückziehen');
  const a = await login(b, 'admin', 'testtest1234');
  await a.goto(B + '/unterricht/15');
  pruef((await text(a, '#einladen')).includes('Schüler einladen') && (await text(a, '#einladen')).includes(code), 'Klassenseite: Bereich mit dem aktiven Link');
  pruef((await text(a.locator('#einladen .einladen-liste li', { hasText: code }), null)).includes('2 beigetreten'), 'zählt die Beitritte (2)');
  await a.locator('#einladen .einladen-liste li', { hasText: code }).getByRole('button', { name: 'Zurückziehen' }).click();
  await a.waitForSelector('text=Zurückgezogen', { timeout: 8000 });
  pruef(sql(`select widerrufen from einladung where code='${code.replace('-', '')}'`) === 't', 'zurückgezogen');
  const g = await neu(b);
  await g.goto(link);
  pruef((await text(g)).includes('nicht mehr gültig') || (await text(g)).includes('widerrufen'), 'alter Link geht nicht mehr');

  console.log('5 Handy');
  const h = await login(b, 'lehrerin', 'lehrerin1234');
  await h.setViewportSize({ width: 390, height: 844 });
  await h.goto(B + '/unterricht/kurs/2#schueler');
  await h.locator('#schueler').getByRole('button', { name: /Einladungslink erstellen/ }).click();
  await h.waitForSelector('.einladen-neu', { timeout: 10000 });
  pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Handy: nichts ragt seitlich raus');
  await h.screenshot({ path: S + 'p15-handy.png', fullPage: false });

  sql(`delete from klassen_mitglied where klasse_id=15 and user_id=${C}; delete from "user" where email='lia@x.at'; update einladung set widerrufen=true where notiz like 'Link für %'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
