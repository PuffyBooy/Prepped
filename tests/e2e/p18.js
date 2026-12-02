const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw, opt = {}) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const warte = async (f, ms = 8000) => { const e = Date.now() + ms; while (Date.now() < e) { if (f()) return true; await new Promise(r => setTimeout(r, 300)); } return false; };

(async () => {
  sql('delete from rate_limit');
  const b = await chromium.launch();
  console.log('1 Tutor: Fach wählen wirkt sofort');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  await s.goto(B + '/tutor');
  pruef(await s.getByRole('button', { name: 'Wechseln', exact: true }).count() === 0, 'kein „Wechseln“-Knopf mehr');
  await s.selectOption('#tutor-fach', 'mathematik');
  await s.waitForURL(/fach=mathematik/, { timeout: 8000 });
  pruef((await s.locator('.tutor-fenster').innerText()).includes('Mathematik'), 'Fach sofort gewechselt');
  await s.selectOption('#tutor-fach', 'alle'); await s.waitForURL(u => !String(u).includes('fach='), { timeout: 8000 });
  pruef(true, 'zurück auf „Alle Fächer“');
  const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
  await h.goto(B + '/tutor');
  pruef(await h.locator('#tutor-fach').isVisible(), 'Handy: Fach-Auswahl sichtbar');

  console.log('2 Admin-Einstellungen speichern sofort');
  const a = await login(b, 'admin', 'testtest1234');
  await a.goto(B + '/admin/ki');
  const alt = JSON.parse(sql("select wert from einstellung where schluessel='ki_konfig'")).effortSeiten;
  const neu = alt === 'high' ? 'medium' : 'high';
  await a.selectOption('#k-effort-seiten', neu);
  pruef(await warte(() => JSON.parse(sql("select wert from einstellung where schluessel='ki_konfig'")).effortSeiten === neu), 'KI: Auswahl gespeichert ohne Knopf');
  await a.fill('#k-verlauf', '6'); await a.locator('h3').first().click();
  pruef(await warte(() => JSON.parse(sql("select wert from einstellung where schluessel='ki_konfig'")).verlauf === 6), 'KI: Zahl gespeichert beim Verlassen des Feldes');
  await a.reload();
  pruef(await a.locator('#k-effort-seiten').inputValue() === neu, 'nach Neuladen noch da');
  await a.fill('#tageslimit', '21'); await a.locator('h3').first().click();
  pruef(await warte(() => sql("select wert from einstellung where schluessel='tutor_tageslimit'").includes('21')), 'Tageslimit sofort gespeichert');
  await a.fill('#tageslimit', '20'); await a.locator('h3').first().click(); await a.waitForTimeout(1500);
  await a.goto(B + '/admin/email');
  const box = a.locator('form', { hasText: 'Erinnerungen' }).locator('input[type=checkbox]').first();
  const vorher = await box.isChecked();
  await box.click(); await a.waitForTimeout(2000); await a.reload();
  pruef(await a.locator('form', { hasText: 'Erinnerungen' }).locator('input[type=checkbox]').first().isChecked() === !vorher, 'Erinnerungen: Häkchen sofort gespeichert');
  await a.locator('form', { hasText: 'Erinnerungen' }).locator('input[type=checkbox]').first().click(); await a.waitForTimeout(1500);

  console.log('3 Protokoll-Filter ohne Knopf');
  await a.goto(B + '/admin/protokoll');
  pruef(await a.getByRole('button', { name: 'Filtern' }).count() === 0, 'kein „Filtern“-Knopf');
  await a.selectOption('select[aria-label=Stufe]', 'fehler');
  await a.waitForURL(/stufe=fehler/, { timeout: 8000 });
  pruef(true, 'Auswahl filtert sofort');
  await a.fill('input[aria-label=Suchen]', 'admin');
  await a.waitForURL(/q=admin/, { timeout: 8000 });
  pruef(true, 'Suche filtert beim Tippen');

  console.log('4 Kurs-Einstellungen');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/kurs/2#einstellungen');
  await l.fill('#ke-name', 'Mathe 9a Test'); await l.locator('#ke-name').blur();
  pruef(await warte(() => sql('select name from kurs where id=2') === 'Mathe 9a Test'), 'Kursname sofort gespeichert');
  await l.waitForTimeout(1500);
  await l.fill('#ke-name', ''); await l.locator('#ke-name').blur();
  pruef(await warte(() => sql('select name from kurs where id=2') === ''), 'leer = wieder „Fach Klasse“');
  sql("update kurs set name='' where id=2");
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
