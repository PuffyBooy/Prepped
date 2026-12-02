// Suche nach Bedeutung: Admin schaltet ein, der Server lädt das Modell und baut den Index (Job), die Suche findet
// Stoff nach dem Sinn, nur Geändertes wird nachgerechnet, ausgeschaltet gibt es nur die Wortsuche
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = async (f, ms) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const stand = () => { try { return JSON.parse(sql(`select wert from einstellung where schluessel='bedeutungssuche'`) || '{}'); } catch { return {}; } };
const FRAGE = 'Wie berechnet man die Fläche unter einer Kurve';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from einstellung where schluessel='bedeutungssuche'; delete from einbettung; delete from job where art='bedeutung'`);
  const b = await chromium.launch();
  try {
    console.log('1 Aus: nur Wortsuche');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/ki');
    pruef((await a.locator('#bedeutung-stand').innerText()).includes('Ausgeschaltet'), 'Admin → KI: „Suche nach Bedeutung“ ist aus');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/suche?q=' + encodeURIComponent(FRAGE));
    pruef((await s.locator('#sinn').count()) === 0, 'ohne Bedeutungssuche kein „Passt vom Sinn her“');

    console.log('2 Einschalten → Modell laden, Index bauen');
    await a.locator('#bedeutung').getByRole('button', { name: 'Einschalten' }).click();
    await a.locator('#bedeutung .meldung').waitFor();
    pruef((await a.locator('#bedeutung .meldung').innerText()).includes('130 MB'), 'Hinweis: Modell wird geladen');
    pruef(await warte(() => (stand().abschnitte || 0) > 0, 10 * 60_000), `Index gebaut (${stand().abschnitte} Abschnitte)`);
    pruef(sql(`select count(*) = count(*) filter (where length(vektor) = 1536) from einbettung`) === 't', 'je Abschnitt 384 Zahlen');
    pruef(sql(`select count(distinct split_part(href, '/', 2)) from einbettung`) >= '3', 'Stoff aus mehreren Fächern');
    await a.reload();
    pruef(/\d+ Abschnitte, zuletzt aktualisiert/.test(await a.locator('#bedeutung-stand').innerText()), 'Admin sieht den Stand');

    console.log('3 Suchen nach dem Sinn');
    await s.goto(B + '/suche?q=' + encodeURIComponent(FRAGE));
    const sinn = s.locator('#sinn');
    pruef((await sinn.count()) === 1, '„Passt vom Sinn her“ erscheint');
    const hrefs = await sinn.locator('a').evaluateAll((l) => l.map((x) => x.getAttribute('href')));
    pruef(hrefs[0]?.startsWith('/mathematik/integralrechnung/'), `bester Treffer: Integralrechnung (${hrefs.join(', ')})`);
    await s.goto(B + '/suche?q=' + encodeURIComponent('Warum sehen Kinder ihren Eltern ähnlich'));
    const h2 = await s.locator('#sinn a').evaluateAll((l) => l.map((x) => x.getAttribute('href')));
    pruef(h2[0]?.startsWith('/biologie/genetik/'), `„Kinder ähnlich wie Eltern“ → Genetik (${h2.join(', ')})`);
    pruef(h2.length >= 1 && h2.every((h) => h.startsWith('/biologie/')), 'nichts aus fremden Fächern');

    console.log('4 Nur Geändertes wird nachgerechnet');
    const vorher = sql(`select max(aktualisiert) from einbettung`);
    const vorherZeit = stand().zeit;
    await a.locator('#bedeutung').getByRole('button', { name: 'Jetzt aktualisieren' }).click();
    pruef(await warte(() => stand().zeit !== vorherZeit, 120_000), 'nochmal gelaufen');
    pruef(sql(`select max(aktualisiert) from einbettung`) === vorher, 'nichts neu gerechnet (alles unverändert)');

    console.log('5 Ausschalten');
    await a.reload();
    await a.locator('#bedeutung').getByRole('button', { name: 'Ausschalten' }).click();
    await a.locator('#bedeutung .meldung').waitFor();
    await s.goto(B + '/suche?q=' + encodeURIComponent(FRAGE));
    pruef((await s.locator('#sinn').count()) === 0, 'aus: wieder nur Wortsuche');
    pruef(a.__fehler.length + s.__fehler.length === 0, 'keine Fehler im Browser');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from einstellung where schluessel='bedeutungssuche'; delete from einbettung`);
    sql(`delete from protokoll where text like 'Suche nach Bedeutung:%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
