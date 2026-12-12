// p144 – Selbst bauen, Admin-Teil (lib/schueler-stoff-admin.ts, app/admin/schueler-stoff, lib/postfach.ts, Rechtstexte)
// Daten per SQL: drei private Themen von schueler.a (Klasse 9a, Kurs Mathematik bei „lehrerin“), eins mit Stapel und eigener Prüfung.
// 1 Lehrerin: Postfach zeigt „Neue Lernseite von …“ mit Link aufs Thema
// 2 Admin: Inhalte → Von Schüler:innen listet die drei Uploads („… · 9a · Mathematik · Test am …“), Zähler im Menü
// 3 „Für die Klasse 9a freigeben“: thema_info.privat = false, klasse_id = 9a, Besitzer bleibt; Prüfung wird Klassen-Prüfung
// 4 „Für alle freigeben“: privat = false, besitzer = null, klasse = null, stufe = Stufe der Klasse; Prüfung bleibt privat
// 5 „Löschen“: Thema, Seiten und thema_info weg; die eigene Prüfung bleibt (ohne das Thema)
// 6 Liste leer, Postfach der Lehrerin ohne die Einträge
// 7 Rechtstexte (de + en): Hinweis „auf eigene Verantwortung“ bei selbst gebauten Lernseiten
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const SHOTS = path.join(__dirname, 'shots');
const S = 'oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc'; // schueler.a (Klasse 9a, id 15, Stufe 8)
const THEMEN = ['p144-brueche', 'p144-prozent', 'p144-weg'];

function aufraeumen() {
  sql(`delete from stoff_seite where thema_id like 'mathematik/p144-%';
       delete from thema_info where thema_id like 'mathematik/p144-%';
       delete from stoff_thema where fach = 'mathematik' and slug like 'p144-%';
       delete from stoff_bau where hinweis = 'p144';
       delete from pruefung where titel like 'p144 %'`);
}

function anlegen() {
  const datum = sql(`select to_char(current_date + 30, 'YYYY-MM-DD')`);
  const pid = sql(`insert into pruefung (fach, art, titel, datum, themen, notiz, nur_fuer, erstellt_von)
    values ('mathematik', 'Test', 'p144 Bruchtest', '${datum}', '["p144-brueche"]', 'um 10:00', '${S}', '${S}') returning id`).split('\n')[0];
  const titel = { 'p144-brueche': 'Brüche p144', 'p144-prozent': 'Prozent p144', 'p144-weg': 'Unpassend p144' };
  for (const slug of THEMEN) {
    sql(`insert into stoff_thema (fach, slug, titel, datum, sichtbar, erstellt_von) values ('mathematik', '${slug}', '${titel[slug]}', '${datum}', true, '${S}');
         insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke, erstellt_von) values ('mathematik/${slug}', 'zusammenfassung', 'Zusammenfassung', true, '[]', '${S}');
         insert into thema_info (thema_id, besitzer_id, privat, ki, wofuer) values ('mathematik/${slug}', '${S}', true, true, '${slug === 'p144-brueche' ? 'Test nächste Woche' : ''}')`);
  }
  const plan = JSON.stringify({ hinweis: '', themen: [{ themaId: 'mathematik/p144-brueche', titel: 'Brüche p144', neu: true, fach: 'mathematik', datum, pruefungId: Number(pid), materialIds: [], materialNeu: [], status: 'freigegeben', seiten: [] }] });
  sql(`insert into stoff_bau (user_id, fach, privat, status, plan, pruefung_id, wofuer, hinweis) values ('${S}', 'mathematik', true, 'fertig', '${plan}', ${pid}, 'Test nächste Woche', 'p144')`);
  return pid;
}

async function login(b, n, pw, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  return p;
}

(async () => {
  aufraeumen();
  const pid = anlegen();
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Lehrerin: Postfach');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    l.on('pageerror', (e) => fehler.push(String(e)));
    await l.goto(B + '/postfach');
    let text = await l.locator('main').innerText();
    pruef(/Neue Lernseite von/.test(text) && text.includes('Brüche p144') && text.includes('Prozent p144'), 'Postfach: „Neue Lernseite von …“ für die Themen');
    pruef(text.includes('Test nächste Woche'), 'Postfach: „Wofür“ steht dabei');
    pruef(await l.locator('a[href="/mathematik/p144-brueche"]').count() >= 1, 'Link aufs Thema');

    console.log('2 Admin: Liste');
    const a = await login(b, 'admin', 'testtest1234');
    a.on('pageerror', (e) => fehler.push(String(e)));
    await a.goto(B + '/admin/schueler-stoff');
    const eintraege = a.locator('article[data-eintrag]');
    pruef(await eintraege.count() === 3, `drei Einträge (${await eintraege.count()})`);
    const bau = eintraege.filter({ hasText: 'Brüche p144' });
    const kopf = await bau.locator('h2').innerText();
    pruef(/9a · Mathematik · Test am \d+\.\d+\./.test(kopf), `Kopfzeile „${kopf}“`);
    pruef((await bau.innerText()).includes('p144 Bruchtest'), 'eigene Prüfung wird gezeigt');
    pruef(await a.locator('a[href="/admin/schueler-stoff"]').count() >= 1, 'Menüpunkt „Von Schüler:innen“');
    await a.screenshot({ path: path.join(SHOTS, 'p144-admin.png'), fullPage: true });
    const h = await login(b, 'admin', 'testtest1234', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await h.goto(B + '/admin/schueler-stoff');
    await h.screenshot({ path: path.join(SHOTS, 'p144-admin-handy.png'), fullPage: true });
    await h.context().close();

    console.log('3 Für die Klasse freigeben');
    await bau.locator('[data-aktion="fuer-klasse"]').click();
    await a.waitForFunction(() => document.querySelectorAll('article[data-eintrag]').length === 2, null, { timeout: 15000 }).catch(() => {});
    const z1 = sql(`select privat, klasse_id, besitzer_id from thema_info where thema_id = 'mathematik/p144-brueche'`);
    pruef(z1 === `f|15|${S}`, `thema_info: nicht privat, Klasse 9a, Besitzer bleibt (${z1})`);
    pruef(sql(`select coalesce(nur_fuer, '-') from pruefung where id = ${pid}`) === '-', 'Prüfung: nur_fuer = null');
    pruef(sql(`select string_agg(klasse_id::text, ',') from pruefung_klasse where pruefung_id = ${pid}`) === '15', 'Prüfung: pruefung_klasse = 9a');

    console.log('4 Für alle freigeben');
    await eintraege.filter({ hasText: 'Prozent p144' }).locator('[data-aktion="fuer-alle"]').click();
    await a.waitForFunction(() => document.querySelectorAll('article[data-eintrag]').length === 1, null, { timeout: 15000 }).catch(() => {});
    const z2 = sql(`select privat, coalesce(besitzer_id, '-'), coalesce(klasse_id::text, '-'), coalesce(stufe::text, '-') from thema_info where thema_id = 'mathematik/p144-prozent'`);
    pruef(z2 === 'f|-|-|8', `thema_info: allgemein, Stufe 8 (${z2})`);

    console.log('5 Löschen');
    sql(`update pruefung set themen = '["p144-brueche","p144-weg"]', nur_fuer = '${S}' where id = ${pid}`);
    await eintraege.filter({ hasText: 'Unpassend p144' }).locator('[data-aktion="loeschen"]').click();
    await a.waitForFunction(() => document.querySelectorAll('article[data-eintrag]').length === 0, null, { timeout: 15000 }).catch(() => {});
    pruef(sql(`select count(*) from thema_info where thema_id = 'mathematik/p144-weg'`) === '0', 'thema_info gelöscht');
    pruef(sql(`select count(*) from stoff_thema where slug = 'p144-weg'`) === '0' && sql(`select count(*) from stoff_seite where thema_id = 'mathematik/p144-weg'`) === '0', 'Thema und Seiten gelöscht');
    pruef(sql(`select themen::text from pruefung where id = ${pid}`) === '["p144-brueche"]', 'Prüfung bleibt, ohne das gelöschte Thema');

    console.log('6 Liste leer, Postfach ohne Einträge');
    await a.reload();
    pruef((await a.locator('main').innerText()).includes('Keine neuen Lernseiten von Schüler:innen'), 'Admin-Liste leer');
    await l.goto(B + '/postfach');
    text = await l.locator('main').innerText();
    pruef(!text.includes('Brüche p144') && !text.includes('Prozent p144'), 'Postfach der Lehrerin ohne freigegebene Themen');

    console.log('7 Rechtstexte');
    const g = await b.newPage();
    await g.goto(B + '/nutzungsbedingungen');
    pruef((await g.locator('main').innerText()).includes('auf eigene Verantwortung'), 'Nutzungsbedingungen: „auf eigene Verantwortung“');
    await g.goto(B + '/datenschutz');
    text = await g.locator('main').innerText();
    pruef(text.includes('„+ Hochladen“') && /prüft sie vorher|vorher geprüft/.test(text), 'Datenschutz: „+ Hochladen“, nicht geprüft');
    await g.close();
    const e = await b.newContext({ locale: 'en' });
    await e.addCookies([{ name: 'prepped_sprache', value: 'en', url: B }, { name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const ep = await e.newPage();
    await ep.goto(B + '/nutzungsbedingungen');
    pruef((await ep.locator('main').innerText()).includes('at your own risk'), 'Terms (en): „at your own risk“');
    await e.close();
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    aufraeumen();
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
