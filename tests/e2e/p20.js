const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw, opt = {}) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const aufraeumen = () => sql(`delete from kurs where id in (select kurs_id from kurs_klasse where klasse_id in (select id from klasse where name='5b')); delete from klasse where name='5b';
  delete from stoff_seite where thema_id='mathematik/p20-thema'; delete from thema_info where thema_id='mathematik/p20-thema'; delete from stoff_thema where slug='p20-thema'; delete from rate_limit`);

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const a = await login(b, 'admin', 'testtest1234');

  console.log('1 Menü');
  await a.goto(B + '/admin');
  const links = await a.locator('.admin-leiste-gross a').evaluateAll(l => l.map(x => [x.getAttribute('href'), x.firstChild.textContent.trim()]));
  pruef(links.map(l => l[1]).join(',') === 'Übersicht,Postfach,Schulen,Personen,Klassen,Pläne,KI,Inhalte,Medien,Server,System', 'Menü: ' + links.map(l => l[1]).join(' · '));
  let alleGut = true;
  for (const [href, name] of links) {
    const r = await a.goto(B + href);
    const aktiv = await a.locator('.admin-leiste-gross a.aktiv').first().getAttribute('href');
    const h1 = (await a.locator('h1').first().innerText()).trim();
    if (r.status() !== 200 || aktiv !== href || !h1) { alleGut = false; console.log('   ', href, r.status(), aktiv, h1); }
  }
  pruef(alleGut, 'jede Seite öffnet, Menüpunkt markiert');
  await a.goto(B + '/admin/email');
  let tabs = await a.locator('.admin-tabs a').allTextContents();
  pruef(tabs.join(',') === 'E-Mail,Sicherheit,Impressum & Datenschutz,Nutzung,Protokoll', 'System: ' + tabs.join(' · '));
  await a.goto(B + '/admin/system');
  tabs = await a.locator('.admin-tabs a').allTextContents();
  pruef(tabs.join(',') === 'Zustand & Backup,Hintergrund,Updates,Überwachung', 'Server: ' + tabs.join(' · '));
  await a.goto(B + '/admin/themen');
  pruef(a.url().endsWith('/admin/faecher'), 'alte Themen-Adresse → Fächer');
  await a.goto(B + '/admin');
  pruef((await text(a, '#uebersicht-bestand')).includes('Fächer') && (await a.locator('#uebersicht-bestand .la-bestand-kachel').count()) === 4, 'Übersicht: Kacheln Fächer, Klassen, Kurse, Personen');

  console.log('2 Klasse über „+ Neu“');
  await a.getByRole('button', { name: '+ Neu' }).click();
  await a.getByRole('menuitem', { name: /^Klasse/ }).click();
  await a.fill('#neu-klasse', '5b');
  pruef((await text(a, 'dialog[open]')).includes('5. Klasse – stimmt das nicht'), 'Stufe aus dem Namen erkannt (5b → 5. Klasse)');
  await a.locator('dialog[open]').getByRole('button', { name: 'Anlegen' }).click();
  await a.waitForURL(/\/admin\/klassen\/\d+$/, { timeout: 8000 });
  const kid = sql("select id from klasse where name='5b'");
  pruef(a.url().endsWith('/admin/klassen/' + kid) && sql(`select stufe from klasse where id=${kid}`) === '5', 'Klasse 5b angelegt, gleich auf ihrer Seite');
  pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${kid}`) === '0', 'ohne Lehrkraft (Admin ist nicht Mitglied)');
  await a.getByRole('tab', { name: /^Kurse/ }).click(); // Klassen-Seite in Reitern: Schüler · Kurse · Einladen · Mehr
  pruef((await text(a)).includes('Noch keine Kurse'), 'Klassen-Seite: noch keine Kurse');

  console.log('3 Kurs aus der Klasse');
  await a.getByRole('link', { name: '+ Kurs' }).click();
  await a.waitForSelector('#neu-kklasse');
  pruef(await a.locator('#neu-kklasse').inputValue() === kid, 'Klasse ist schon gewählt');
  await a.selectOption('#neu-kfach', 'mathematik');
  await a.locator('dialog[open]').getByRole('button', { name: 'Anlegen' }).click();
  await a.waitForURL(/\/admin\/kurse\/\d+$/, { timeout: 8000 });
  const kursId = a.url().split('/').pop();
  pruef(sql(`select fach from kurs where id=${kursId}`) === 'mathematik' && sql(`select count(*) from kurs_lehrkraft where kurs_id=${kursId}`) === '0', 'Kurs Mathematik 5b angelegt, noch ohne Lehrkraft');
  pruef((await text(a)).includes('Mathematik 5b') && (await text(a)).includes('noch keine') && (await a.locator('.admin-leiste-gross a.aktiv').getAttribute('href')) === '/admin/schulen', 'Kurs-Seite im Admin (Bereich „Schulen“)');
  await a.goto(B + '/admin/klassen/' + kid);
  await a.getByRole('tab', { name: /^Kurse/ }).click();
  pruef((await text(a)).includes('Mathematik 5b'), 'Kurs steht bei der Klasse');
  await a.goto(B + '/admin/kurse');
  pruef((await text(a)).includes('Mathematik 5b'), 'Kurs steht in der Kursliste');

  console.log('4 Fach-Seite');
  await a.goto(B + '/admin/faecher');
  await a.getByRole('link', { name: /Mathematik/ }).first().click();
  await a.waitForURL(/\/admin\/faecher\/mathematik/);
  pruef((await text(a, '.admin-tabs')).includes('Stoff') && (await text(a, '.admin-tabs')).includes('Kurse'), 'Tabs Stoff · Kurse · Prüfungen');
  await a.locator('.admin-tabs').getByRole('link', { name: /^Kurse/ }).click(); await a.waitForURL(/tab=kurse/);
  pruef((await text(a)).includes('Mathematik 5b'), 'Tab Kurse zeigt den neuen Kurs');
  await a.locator('.admin-tabs').getByRole('link', { name: /^Prüfungen/ }).click(); await a.waitForURL(/tab=pruefungen/);
  pruef((await text(a)).includes('Schularbeit') || (await text(a)).includes('Test'), 'Tab Prüfungen');
  await a.goto(B + '/admin/faecher/mathematik');
  await a.getByRole('link', { name: '+ Thema' }).click();
  await a.waitForSelector('#neu-titel-feld');
  pruef(await a.locator('#neu-fach').inputValue() === 'mathematik', 'Thema: Fach schon gewählt');
  await a.fill('#neu-titel-feld', 'P20 Thema');
  await a.selectOption('#neu-stufe', '5');
  await a.locator('dialog[open]').getByRole('button', { name: 'Anlegen' }).click();
  await a.waitForURL(/p20-thema/, { timeout: 8000 });
  pruef(sql("select stufe from thema_info where thema_id='mathematik/p20-thema'") === '5' && sql("select coalesce(besitzer_id,'leer') from thema_info where thema_id='mathematik/p20-thema'") === 'leer', 'Thema angelegt: allgemein, 5. Klasse');
  await a.goto(B + '/admin/faecher/mathematik');
  pruef((await text(a)).includes('5. Klasse') && (await text(a)).includes('P20 Thema'), 'Thema steht unter „5. Klasse“');

  console.log('5 Postfach und Handy');
  await a.goto(B + '/admin/postfach');
  pruef((await a.locator('.admin-postfach-karte').count()) === 6, 'Postfach: sechs Karten (mit Feedback und Meldungen)');
  tabs = (await a.locator('.admin-tabs a').allTextContents()).map((t) => t.replace(/\d+/g, '').trim());
  pruef(tabs.join(',') === 'Alles,Vorschläge,Mitschriften,Wünsche,Feedback,Umfragen,Meldungen', 'Postfach: ' + tabs.join(' · '));
  const h = await login(b, 'admin', 'testtest1234', { viewport: { width: 390, height: 844 } });
  await h.goto(B + '/admin/kurse?neu=kurs');
  await h.waitForSelector('#neu-kfach');
  const breit = await h.evaluate(() => document.documentElement.scrollWidth);
  pruef(breit <= 390, 'Handy: Dialog ohne Querscrollen (' + breit + ')');
  await h.screenshot({ path: S + 'p20-handy-dialog.png' });
  await h.goto(B + '/admin/klassen/' + kid);
  pruef(await h.evaluate(() => document.documentElement.scrollWidth) <= 390, 'Handy: Klassen-Seite ohne Querscrollen');

  aufraeumen();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
