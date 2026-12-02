// Etappe 2 · Schulseite, Schul-Verwaltung und Schul-Marke (app/schule/[slug], lib/schul-verwaltung.ts, lib/stile/schule.css):
// - öffentliche Schulseite ohne Login: inoffiziell mit Hinweis, ohne Logo, noindex; offiziell mit Name; unbekannt → 404;
//   „verzeichnis“ (noch niemand dabei) mit Hinweis und Link zum Registrieren; keine Zahl der Nutzer
// - „Schule verwalten“ nur für Schul-Admins dieser Schule (sonst 404)
// - Schul-Admin setzt Akzentfarbe (Vorschau passt zu helle Farben an) und lädt ein PNG-Logo hoch (falscher Inhalt abgelehnt)
// - Mitglieder der offiziellen Schule sehen Logo + Name in der Kopfzeile und --schule; inoffizielle Schule: nichts davon
// - der letzte Schul-Admin kann sich nicht selbst herabstufen
// - /api/intern/tls-erlaubt: <subdomain>.prepped.at nur für offizielle Schulen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const holen = (pfad) => fetch(B + pfad, { redirect: 'manual' });
const tls = (domain) => fetch(B + '/api/intern/tls-erlaubt?domain=' + encodeURIComponent(domain), { redirect: 'manual' }).then((r) => r.status);
// 1×1-PNG (durchsichtig)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

function aufraeumen() {
  sql(`delete from schule where slug like 'p75-%'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const uid = (n) => sql(`select id from "user" where username = '${n}'`);
  const [lehrerin, sa, sc] = ['lehrerin', 'schueler.a', 'schueler.c'].map(uid);
  const inoff = sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status, offiziell, subdomain)
    values ('p75-inoffiziell', 'P75 Gymnasium Inoffiziell', 'Graz', '8010', 'Steiermark', 'AHS', 'inoffiziell', false, 'p75inoff') returning id`).split('\n')[0];
  const off = sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status, offiziell, subdomain)
    values ('p75-offiziell', 'P75 Realgymnasium Offiziell', 'Wien', '1180', 'Wien', 'AHS', 'pilot', true, 'p75schule') returning id`).split('\n')[0];
  sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status, offiziell) values ('p75-verzeichnis', 'P75 Mittelschule Verzeichnis', 'Linz', '4020', 'Oberösterreich', 'MS', 'verzeichnis', false)`);
  sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${inoff}, '${sa}', 'schueler'), (${off}, '${lehrerin}', 'schul_admin'), (${off}, '${sc}', 'schueler')`);
  sql(`update "user" set haupt_schule_id = ${inoff} where id = '${sa}'; update "user" set haupt_schule_id = ${off} where id in ('${lehrerin}', '${sc}')`);

  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Öffentliche Schulseite ohne Login');
    let r = await holen('/schule/p75-inoffiziell');
    let html = await r.text();
    pruef(r.status === 200, 'inoffizielle Schule: 200 ohne Login (' + r.status + ')');
    pruef(html.includes('P75 Gymnasium Inoffiziell') && html.includes('8010 Graz'), 'Name und Ort');
    pruef(html.includes('Von Schülern genutzt – keine offizielle Seite der Schule'), 'Hinweis „Von Schülern genutzt – keine offizielle Seite der Schule“');
    pruef(/<meta name="robots" content="noindex/.test(html), 'robots: noindex');
    pruef(!html.includes('/api/schulen/' + inoff + '/logo') && !/<img[^>]*Logo P75/.test(html), 'kein Logo');
    r = await holen('/schule/p75-offiziell');
    html = await r.text();
    pruef(r.status === 200 && html.includes('P75 Realgymnasium Offiziell') && !html.includes('keine offizielle Seite'), 'offizielle Schule: 200, ohne Inoffiziell-Hinweis');
    pruef(/<meta name="robots" content="noindex/.test(html), 'offizielle Schule vorerst auch noindex');
    r = await holen('/schule/p75-verzeichnis');
    html = await r.text();
    pruef(r.status === 200 && html.includes('Noch niemand von dieser Schule bei Prepped') && html.includes('href="/registrieren"'), 'Verzeichnis-Schule: „Noch niemand …“ und Registrieren');
    pruef((await holen('/schule/p75-gibt-es-nicht')).status === 404, 'unbekannte Schule → 404');

    console.log('2 Schule verwalten: nur der Schul-Admin dieser Schule');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/schule/p75-offiziell');
    pruef((await l.locator(`main a[href="/schule/p75-offiziell/verwalten"]`).count()) === 1, 'Schul-Admin sieht „Schule verwalten“');
    let antwort = await l.goto(B + '/schule/p75-offiziell/verwalten');
    pruef(antwort.status() === 200 && (await l.locator('h1').innerText()) === 'P75 Realgymnasium Offiziell', 'lehrerin: Verwaltung ihrer Schule');
    pruef((await l.locator('#personen tr[data-person]').count()) === 2, 'Personen: 2');
    antwort = await l.goto(B + '/schule/p75-inoffiziell/verwalten');
    pruef(antwort.status() === 404, 'lehrerin: fremde Schule → 404');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    antwort = await c.goto(B + '/schule/p75-offiziell/verwalten');
    pruef(antwort.status() === 404, 'schueler.c: keine Verwaltung (404)');
    await c.goto(B + '/schule/p75-offiziell');
    pruef((await c.locator('main a[href$="/verwalten"]').count()) === 0 && (await c.locator('main').innerText()).includes('Schüler:in'), 'Mitglied: „Du bist hier als Schüler:in eingetragen“, kein Verwalten-Link');

    console.log('3 Akzentfarbe und Logo');
    await l.goto(B + '/schule/p75-offiziell/verwalten');
    await l.fill('#s-farbe', '#ffd700');
    await l.locator('[data-vorschau="hell"]').waitFor({ timeout: 5000 });
    const hell = await l.locator('[data-vorschau="hell"]').getAttribute('data-farbe');
    pruef(hell !== '#ffd700' && (await l.locator('[data-vorschau="hell"]').innerText()).includes('angepasst'), 'Vorschau: zu helles Gelb wird für Hell angepasst (' + hell + ')');
    await l.locator('#aussehen form').first().locator('button:has-text("Speichern")').click();
    await l.locator('#aussehen .meldung').first().waitFor({ timeout: 10000 });
    pruef(sql(`select akzentfarbe from schule where id = ${off}`) === '#ffd700', 'Akzentfarbe gespeichert');
    await l.setInputFiles('#s-logo', { name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from('<html>kein Bild</html>') });
    await l.click('button:has-text("Logo hochladen")');
    await l.locator('#aussehen .meldung.fehler').waitFor({ timeout: 10000 });
    pruef(/passt nicht/.test(await l.locator('#aussehen .meldung.fehler').innerText()) && sql(`select coalesce(logo, '') from schule where id = ${off}`) === '', 'falscher Inhalt (HTML als .png) abgelehnt');
    await l.reload();
    await l.setInputFiles('#s-logo', { name: 'logo.png', mimeType: 'image/png', buffer: PNG });
    await l.click('button:has-text("Logo hochladen")');
    await l.locator('#aussehen .meldung.ok').waitFor({ timeout: 10000 });
    const logo = sql(`select logo from schule where id = ${off}`);
    pruef(logo.startsWith(`/api/schulen/${off}/logo`), 'Logo gespeichert: ' + logo);
    r = await holen(logo);
    pruef(r.status === 200 && r.headers.get('content-type') === 'image/png' && r.headers.get('x-content-type-options') === 'nosniff' && /public/.test(r.headers.get('cache-control') ?? ''), 'Logo ohne Login: PNG, nosniff, zwischenspeicherbar');
    pruef(Buffer.from(await r.arrayBuffer()).equals(PNG), 'Logo-Inhalt stimmt');
    pruef((await holen(`/api/schulen/${inoff}/logo`)).status === 404, 'inoffizielle Schule: kein Logo (404)');
    r = await holen('/schule/p75-offiziell');
    pruef((await r.text()).includes(logo.replace(/&/g, '&amp;')), 'öffentliche Seite zeigt das Logo');

    console.log('4 Kopfzeile: Schul-Marke');
    await c.goto(B + '/');
    pruef(await c.locator('.kopf .kopf-schule img').isVisible(), 'schueler.c: Schullogo in der Kopfzeile');
    pruef((await c.locator('.kopf .kopf-schule').innerText()).includes('P75 Realgymnasium Offiziell'), 'schueler.c: Schulname in der Kopfzeile');
    const varC = await c.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--schule').trim());
    pruef(/^#[0-9a-f]{6}$/i.test(varC) && varC.toLowerCase() !== '#ffd700', '--schule gesetzt und lesbar angepasst (' + varC + ')');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    pruef((await a.locator('.kopf .kopf-schule').count()) === 0, 'schueler.a (inoffizielle Schule): kein Schullogo/-name');
    pruef((await a.evaluate(() => document.documentElement.hasAttribute('data-schule') || getComputedStyle(document.documentElement).getPropertyValue('--schule-hell').trim() !== '')) === false, 'schueler.a: keine Schulfarbe (kein data-schule, --schule bleibt die Limette)');

    console.log('5 Letzter Schul-Admin bleibt');
    await l.goto(B + '/schule/p75-offiziell/verwalten');
    const zeile = l.locator('#personen tr[data-person="lehrerin"]');
    await zeile.locator('select').selectOption('schueler');
    await zeile.locator('.meldung.fehler').waitFor({ timeout: 10000 });
    pruef(/mindestens einen Schul-Admin/.test(await zeile.locator('.meldung.fehler').innerText()), 'Hinweis: mindestens ein Schul-Admin');
    pruef(sql(`select rolle from schul_mitglied where schule_id = ${off} and user_id = '${lehrerin}'`) === 'schul_admin', 'Rolle bleibt schul_admin');
    const zc = l.locator('#personen tr[data-person="schueler.c"]');
    await zc.locator('button:has-text("Bestätigen")').click();
    await zc.locator('.abzeichen.gruen').waitFor({ timeout: 10000 }).catch(() => {});
    pruef(sql(`select bestaetigt_durch from schul_mitglied where schule_id = ${off} and user_id = '${sc}'`) === 'admin', 'schueler.c bestätigt');

    console.log('6 Zertifikate für Schul-Subdomains');
    pruef((await tls('p75schule.prepped.at')) === 200, 'offizielle Schule: p75schule.prepped.at → 200');
    pruef((await tls('p75inoff.prepped.at')) === 404, 'inoffizielle Schule: p75inoff.prepped.at → 404');
    pruef((await tls('p75unbekannt.prepped.at')) === 404, 'unbekannte Subdomain → 404');

    fehler.push(...l.__fehler, ...c.__fehler, ...a.__fehler);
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
