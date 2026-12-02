// Etappe 2 · Admin → Schulen (docs/plan-mega.md „Etappe 2“, lib/schulen-admin.ts, app/admin/schulen/):
// - „Alle Schulen“ als erste Seite im Bereich „Schulen“, nach aktiven Schülern sortiert, Filter, Zahlen oben
// - Schwelle im Admin einstellbar; darüber nur ein Hinweis (Abzeichen, „Zu tun“), inoffiziell → aktiv
// - CSV-Export (/admin/schulen/export): UTF-8 mit BOM, Strichpunkte, keine Personen
// - Schule bearbeiten (offiziell, Subdomain eindeutig und klein), „Schule kontaktieren“ (nur Zahlen, keine Namen)
// - Schul-Admin einladen: bestehende Person (lehrerin) wird sofort schul_admin
// - Schulanfrage → bestehende Schule übernehmen oder neu anlegen (vorausgefüllt)
// - ohne Admin-Rolle: kein Zugang zu /admin/schulen und zum Export
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(400);
  return p;
}
const aufraeumen = () => sql(`delete from schule where slug like 'p76-%'; delete from schul_anfrage where schule like 'P76 %'; delete from einstellung where schluessel = 'schule_schwelle_aktive'`);
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  // zwei Schulen: „Groß“ mit 2 aktiven Schülern, „Klein“ mit 1 aktivem Schüler und einer Lehrkraft
  const gross = sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status, skz) values ('p76-gross', 'P76 Gymnasium Groß', 'Teststadt', '1180', 'Wien', 'AHS', 'inoffiziell', 'P76001') returning id`).split('\n')[0];
  const klein = sql(`insert into schule (slug, name, ort, plz, schultyp, status) values ('p76-klein', 'P76 Mittelschule Klein', 'Dorf', '3100', 'MS', 'inoffiziell') returning id`).split('\n')[0];
  const [a, c, lb, lehrerin] = ['schueler.a', 'schueler.c', 'lehrer.b', 'lehrerin'].map(uid);
  sql(`insert into schul_mitglied (schule_id, user_id, rolle, erstellt_am) values (${gross}, '${a}', 'schueler', now() - interval '40 days'), (${gross}, '${c}', 'schueler', now()), (${klein}, '${c}', 'schueler', now()), (${klein}, '${lb}', 'lehrkraft', now())`);
  sql(`update "user" set last_login_at = now() where id in ('${a}', '${c}')`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Menü und Liste');
    const ad = await login(b, 'admin', 'testtest1234');
    await ad.goto(B + '/admin/schulen');
    const tabs = await ad.locator('.admin-tabs a').evaluateAll((as) => as.map((x) => x.getAttribute('href')));
    pruef(tabs[0] === '/admin/schulen' && tabs.includes('/admin/klassen') && tabs.includes('/admin/anfragen'), 'Bereich „Schulen“: „Alle Schulen“ zuerst, die anderen bleiben (' + tabs.join(' ') + ')');
    pruef((await ad.locator('.admin-leiste-gross a.aktiv').getAttribute('href')) === '/admin/schulen', 'Bereich „Schulen“ führt zu /admin/schulen');
    pruef(/Schulen im Verzeichnis/.test(await ad.locator('main').innerText()) && (await ad.locator('#verzeichnis-import').count()) === 1, 'Zahlen oben: Verzeichnis, letzter Import');

    console.log('2 Schwelle einstellen (2) → Hinweis');
    await ad.fill('#schwelle-wert', '2');
    await ad.locator('#schwelle button[type=submit]').click();
    await ad.locator('#schwelle .meldung.ok').waitFor({ timeout: 8000 });
    pruef(sql(`select wert from einstellung where schluessel = 'schule_schwelle_aktive'`) === '2', 'Schwelle gespeichert (2)');
    await ad.goto(B + '/admin/schulen?q=P76');
    const namen = await ad.locator('.schulen-tabelle tbody tr td:first-child b').allInnerTexts();
    pruef(namen.join('|') === 'P76 Gymnasium Groß|P76 Mittelschule Klein', 'Suche „P76“, sortiert nach aktiven Schülern: ' + namen.join(' · '));
    const zeileG = ad.locator(`tr[data-schule="${gross}"]`);
    const zeileK = ad.locator(`tr[data-schule="${klein}"]`);
    pruef((await zeileG.locator('.schwelle-hinweis').count()) === 1 && (await zeileK.locator('.schwelle-hinweis').count()) === 0, 'Abzeichen „über der Schwelle“ nur bei der großen Schule');
    const zellen = await zeileG.locator('td').allInnerTexts();
    pruef(zellen[5].trim() === '2' && zellen[6].trim() === '2' && zellen[2].includes('AHS'), 'Mitglieder 2, aktive Schüler 2, Schultyp AHS');
    pruef(sql(`select status from schule where id = ${gross}`) === 'aktiv' && sql(`select status from schule where id = ${klein}`) === 'inoffiziell', 'über der Schwelle: inoffiziell → aktiv (die kleine bleibt inoffiziell)');
    pruef((await zeileG.locator('td').nth(3).innerText()).includes('Aktiv'), 'Status in der Liste: Aktiv');
    await ad.goto(B + '/admin/schulen?q=P76&ueber=1');
    pruef((await ad.locator('.schulen-tabelle tbody tr').count()) === 1 && (await ad.locator(`tr[data-schule="${gross}"]`).count()) === 1, 'Filter „nur über der Schwelle“');
    await ad.goto(B + '/admin/schulen?q=Dorf&status=inoffiziell');
    pruef((await ad.locator(`tr[data-schule="${klein}"]`).count()) === 1 && (await ad.locator(`tr[data-schule="${gross}"]`).count()) === 0, 'Filter Ort + Status');
    await ad.goto(B + '/admin');
    pruef((await ad.locator('.zu-tun a[href="/admin/schulen?ueber=1"]').count()) === 1, '„Zu tun“: Hinweis auf Schulen über der Schwelle');

    console.log('3 CSV-Export');
    const r = await ad.request.get(B + '/admin/schulen/export');
    const roh = await r.body();
    const csv = roh.toString('utf8');
    pruef(r.status() === 200 && /^text\/csv; charset=utf-8/.test(r.headers()['content-type']), 'text/csv; charset=utf-8');
    pruef(roh[0] === 0xef && roh[1] === 0xbb && roh[2] === 0xbf, 'mit BOM (Excel erkennt UTF-8)');
    const zeilen = csv.replace(/^﻿/, '').split('\r\n');
    pruef(zeilen[0] === 'SKZ;Name;Ort;PLZ;Bundesland;Schultyp;Status;offiziell;Mitglieder;aktive Schüler 30 Tage', 'Kopf mit Strichpunkten: ' + zeilen[0]);
    pruef(zeilen.includes('P76001;P76 Gymnasium Groß;Teststadt;1180;Wien;AHS;Aktiv (über der Schwelle);nein;2;2'), 'Zeile der großen Schule');
    pruef(!csv.includes('@') && !/Albrecht|Clever|Berger|schueler\.a/.test(csv), 'keine Personen (keine Mail-Adressen, keine Namen)');

    console.log('4 Schule bearbeiten und kontaktieren');
    await ad.goto(B + `/admin/schulen/${gross}`);
    pruef((await ad.locator('[data-zahl="mitglieder"]').innerText()) === '2' && (await ad.locator('[data-zahl="aktive"]').innerText()) === '2', 'Mitglieder 2, aktive 2');
    pruef((await ad.locator('a[href="/schule/p76-gross"]').count()) === 1 && (await ad.locator('a[href="/schule/p76-gross/verwalten"]').count()) === 1, 'Links: öffentliche Seite und Bereich der Schule');
    await ad.locator('#kontakt button', { hasText: 'Schule kontaktieren' }).click();
    const vorlage = (await ad.inputValue('#kontakt-betreff')) + '\n' + (await ad.inputValue('#kontakt-text'));
    pruef(/2 Schülerinnen und Schüler/.test(vorlage) && /2 Personen/.test(vorlage) && /P76 Gymnasium Groß/.test(vorlage), 'Vorlage mit Zahlen (2 aktive, 2 Personen)');
    pruef(!/Anna|Albrecht|Carla|Clever|@/.test(vorlage), 'Vorlage ohne Namen und Adressen');
    const mailto = await ad.locator('#kontakt a[href^="mailto:"]').getAttribute('href');
    pruef(mailto.startsWith('mailto:?subject=') && mailto.includes('&body='), 'mailto-Link mit Betreff und Text (nichts wird verschickt)');

    await ad.check('#s-offiziell');
    await ad.fill('#s-subdomain', 'p76gross');
    await ad.fill('#s-domains', '@P76-Schule.at, p76-schule.at, kaputt');
    await ad.locator('#bearbeiten button[type=submit]').click();
    await ad.locator('#bearbeiten .meldung').waitFor({ timeout: 8000 });
    pruef((await ad.locator('#bearbeiten .meldung').innerText()).includes('Gespeichert'), 'gespeichert');
    pruef(sql(`select offiziell || '|' || subdomain || '|' || array_to_string(mail_domains, ',') from schule where id = ${gross}`) === 'true|p76gross|p76-schule.at', 'offiziell, Subdomain, Mail-Domains (normalisiert)');

    await ad.goto(B + `/admin/schulen/${klein}`);
    await ad.fill('#s-subdomain', 'p76gross');
    await ad.locator('#bearbeiten button[type=submit]').click();
    await ad.locator('#bearbeiten .meldung.fehler').waitFor({ timeout: 8000 });
    pruef(/hat schon/.test(await ad.locator('#bearbeiten .meldung').innerText()) && sql(`select coalesce(subdomain, '-') from schule where id = ${klein}`) === '-', 'Subdomain schon vergeben → Fehler');
    await ad.fill('#s-subdomain', 'P76Klein');
    await ad.locator('#bearbeiten button[type=submit]').click();
    await ad.waitForFunction(() => /Kleinbuchstaben/.test(document.querySelector('#bearbeiten .meldung')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
    pruef(/Kleinbuchstaben/.test(await ad.locator('#bearbeiten .meldung').innerText()), 'Subdomain mit Großbuchstaben → Fehler');

    console.log('5 Schul-Admin einladen');
    await ad.goto(B + `/admin/schulen/${gross}`);
    await ad.fill('#sa-person', 'lehrerin');
    await ad.locator('#schul-admin button[type=submit]').click();
    await ad.locator('#schul-admin .meldung').waitFor({ timeout: 8000 });
    pruef(/ist jetzt Schul-Admin/.test(await ad.locator('#schul-admin .meldung').innerText()), 'Meldung: lehrerin ist jetzt Schul-Admin');
    pruef(sql(`select rolle || '|' || bestaetigt_durch from schul_mitglied where schule_id = ${gross} and user_id = '${lehrerin}'`) === 'schul_admin|admin', 'schul_mitglied: schul_admin, bestätigt durch admin');
    await ad.fill('#sa-person', 'niemand.p76');
    await ad.locator('#schul-admin button[type=submit]').click();
    await ad.waitForFunction(() => /Niemand/.test(document.querySelector('#schul-admin .meldung')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
    pruef(/Niemand/.test(await ad.locator('#schul-admin .meldung').innerText()), 'unbekannter Benutzername → Hinweis');

    console.log('6 Schulanfragen → übernehmen / neu anlegen');
    const anf1 = sql(`insert into schul_anfrage (schule, ort, name, rolle, email) values ('P76 Gymnasium Groß', 'Teststadt', 'Frau P76-Test', 'Lehrkraft', 'test@p76.invalid') returning id`).split('\n')[0];
    const anf2 = sql(`insert into schul_anfrage (schule, ort, name, rolle, email) values ('P76 Privatschule Neu', 'Neudorf', 'Herr P76-Test', 'Schulleitung', 'test2@p76.invalid') returning id`).split('\n')[0];
    await ad.goto(B + '/admin/anfragen');
    const li1 = ad.locator('li.wunsch', { hasText: 'Frau P76-Test' });
    await li1.locator('summary', { hasText: 'Schule anlegen/übernehmen' }).click();
    const treffer = li1.locator('.schule-zu-anfrage li', { hasText: 'P76 Gymnasium Groß' });
    pruef((await treffer.count()) === 1, 'passende Schule gefunden');
    await treffer.locator('button', { hasText: 'übernehmen' }).click();
    await ad.waitForURL(B + `/admin/schulen/${gross}`, { timeout: 10000 });
    pruef(sql(`select status from schul_anfrage where id = ${anf1}`) === 'in Kontakt', '„übernehmen“ → Seite der Schule, Anfrage „in Kontakt“');
    await ad.goto(B + '/admin/anfragen');
    const li2 = ad.locator('li.wunsch', { hasText: 'Herr P76-Test' });
    await li2.locator('summary', { hasText: 'Schule anlegen/übernehmen' }).click();
    await li2.locator('a', { hasText: 'Neu anlegen' }).click();
    await ad.waitForURL(/\/admin\/schulen\/neu\?/, { timeout: 10000 });
    pruef((await ad.inputValue('#s-name')) === 'P76 Privatschule Neu' && (await ad.inputValue('#s-ort')) === 'Neudorf', 'Formular vorausgefüllt (Name, Ort)');
    await ad.fill('#s-plz', '2345');
    await ad.locator('form button[type=submit]', { hasText: 'Schule anlegen' }).click();
    await ad.waitForURL(/\/admin\/schulen\/\d+\?neu=1/, { timeout: 10000 });
    pruef(sql(`select slug || '|' || status || '|' || plz || '|' || offiziell from schule where name = 'P76 Privatschule Neu'`) === 'p76-privatschule-neu|inoffiziell|2345|false', 'neue Schule: freier Slug, inoffiziell');
    pruef(sql(`select status from schul_anfrage where id = ${anf2}`) === 'in Kontakt', 'Anfrage „in Kontakt“');
    await ad.goto(B + '/admin/schulen/neu');
    await ad.fill('#s-name', 'P76 Privatschule Neu');
    await ad.fill('#s-ort', 'Neudorf');
    await ad.locator('form button[type=submit]', { hasText: 'Schule anlegen' }).click();
    await ad.waitForURL(/\/admin\/schulen\/\d+\?neu=1/, { timeout: 10000 });
    pruef(sql(`select slug from schule where name = 'P76 Privatschule Neu' order by id desc limit 1`) === 'p76-privatschule-neu-neudorf', 'gleicher Name nochmal: Slug mit Ort');
    fehler.push(...ad.__fehler);

    console.log('7 ohne Admin-Rolle: kein Zugang');
    for (const [n, pw] of [['lehrerin', 'lehrerin1234'], ['schueler.a', 'schueler.apass1']]) {
      const p = await login(b, n, pw);
      await p.goto(B + '/admin/schulen');
      pruef(!new URL(p.url()).pathname.startsWith('/admin'), `${n}: /admin/schulen → umgeleitet (${new URL(p.url()).pathname})`);
      const e = await p.request.get(B + '/admin/schulen/export', { maxRedirects: 0 });
      const t = await e.text();
      pruef(!(e.headers()['content-type'] ?? '').includes('text/csv') && !t.includes('SKZ;'), `${n}: kein CSV-Export (${e.status()})`);
      fehler.push(...p.__fehler);
    }
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
