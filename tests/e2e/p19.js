const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const warte = async (f, ms = 90000) => { const e = Date.now() + ms; while (Date.now() < e) { if (f()) return true; await new Promise(r => setTimeout(r, 1000)); } return false; };
const aufraeumen = () => sql(`delete from stoff_seite where thema_id like 'geschichte/%'; delete from thema_info where thema_id like 'geschichte/%'; delete from stoff_thema where fach='geschichte'; delete from fach_info where slug='geschichte'; delete from stoff_bau where fach='geschichte'; delete from rate_limit`);

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const a = await login(b, 'admin', 'testtest1234');
  console.log('1 Neues Fach');
  await a.goto(B + '/admin/faecher');
  await a.getByRole('button', { name: '+ Neu' }).click();
  await a.getByRole('menuitem', { name: /^Fach/ }).click();
  await a.fill('#neu-name', 'Geschichte');
  await a.locator('dialog[open]').getByRole('button', { name: 'Anlegen' }).click();
  await a.waitForURL(/\/admin\/faecher\/geschichte/, { timeout: 8000 });
  pruef(sql("select name from fach_info where slug='geschichte'") === 'Geschichte', 'Fach angelegt (ohne Thema), gleich auf seiner Seite');
  pruef((await a.locator('main').innerText()).includes('Noch kein Stoff'), 'leeres Fach: Hinweis zum Hochladen');
  await a.goto(B + '/admin/faecher?neu=fach');
  await a.fill('#neu-name', 'geschichte');
  await a.locator('dialog[open]').getByRole('button', { name: 'Anlegen' }).click();
  await a.waitForSelector('text=gibt es schon', { timeout: 8000 });
  pruef(true, 'doppeltes Fach abgelehnt');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  await s.goto(B + '/faecher');
  pruef(!(await s.locator('main').innerText()).includes('Geschichte'), 'Schüler sehen leere Fächer nicht');

  console.log('2 Stoff dazu hochladen');
  await a.goto(B + '/admin/faecher/geschichte');
  await a.getByRole('link', { name: '+ Stoff hochladen' }).click();
  await a.waitForURL(/hochladen\?fach=geschichte/);
  pruef(await a.locator('#h-fach').inputValue() === 'geschichte', 'Fach ist schon ausgewählt');
  await a.selectOption('#h-stufe', '8');
  await a.locator('label.haken input[type=checkbox]:not(#h-gleich)').check();
  await a.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
  await a.locator('#h-gleich').check(); // alter Ablauf: ohne Rückfragen gleich bauen (sonst startet der Chat, p75)
  await a.setInputFiles('#h-dateien', __dirname + '/heft.png');
  await a.waitForSelector('text=1 Datei bereit', { timeout: 15000 });
  await a.getByRole('button', { name: 'Mach daraus Stoff' }).click();
  await a.waitForTimeout(3000); console.log('   Meldung:', await a.locator('form .meldung').allTextContents());
  pruef(await warte(() => sql("select status from stoff_bau where fach='geschichte' order by id desc limit 1") === 'fertig'), 'KI hat Stoff gebaut');
  await a.reload();
  await a.locator('.bau-karte').first().getByRole('button', { name: 'Alle freigeben' }).click(); await a.waitForTimeout(2000);
  await s.goto(B + '/faecher');
  pruef((await s.locator('main').innerText()).includes('Geschichte'), 'jetzt sieht die 9a das Fach');
  aufraeumen();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
