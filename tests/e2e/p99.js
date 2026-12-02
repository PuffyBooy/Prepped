// Feature-Schalter für ältere, fertige Funktionen (Vorgabe „fertig“) – Notfall-Abschalten am Beispiel Formelsammlung
// (lib/schalter.ts, lib/funktion-pflicht.ts, lib/funktion-pfade.ts, components/Abgeschaltet.tsx,
// app/formelsammlung/layout.tsx, app/api/formelsammlung, lib/navigation.ts, components/Kopfzeile.tsx):
// - ohne Zeile in funktion_schalter: Formelsammlung für schueler.a wie immer (Seite, Link im Menü „Lernen“, PDF 200)
// - Zeile „aus“ direkt per SQL (der Server merkt sich die Tabelle 30 Sekunden – darum warten, bis es gilt):
//   schueler.a sieht „Gerade abgeschaltet“ und den Satz „Diese Funktion ist gerade abgeschaltet …“, der Link im Menü fehlt,
//   PDF-Route antwortet 403 mit { fehler }; auch der Admin sieht die Seite nicht (bei „Aus“ niemand)
// - andere Funktionen (Übungen, Merkzettel im Menü) bleiben normal
// - Zeile gelöscht → nach höchstens 30 Sekunden wieder wie vorher
// Am Ende: funktion_schalter-Zeile „formelsammlung“ gelöscht und wieder an.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const aufraeumen = () => sql(`delete from funktion_schalter where schluessel = 'formelsammlung'`);
const abgeschaltet = async (p) => {
  await p.goto(B + '/formelsammlung');
  return (await p.locator('[data-abgeschaltet]').count()) === 1;
};
const LINK = '.kopf a[href="/formelsammlung"]';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Vorgabe „fertig“: alles wie immer');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    // falls ein früherer Lauf abgebrochen ist: höchstens 30 Sekunden alter Zwischenspeicher
    pruef(await warte(async () => !(await abgeschaltet(a)), 40000), 'Seite /formelsammlung normal');
    pruef((await a.locator('main h1').innerText()).includes('Formelsammlung'), 'Überschrift „Formelsammlung“');
    pruef((await a.locator(LINK).count()) >= 1, 'Link im Menü „Lernen“');
    let r = await a.request.get(B + '/api/formelsammlung');
    pruef(r.status() === 200 && r.headers()['content-type'] === 'application/pdf', 'PDF: 200 (' + r.status() + ')');

    console.log('2 Schalter „aus“ (per SQL, gilt nach höchstens 30 Sekunden)');
    sql(`insert into funktion_schalter (schluessel, stufe) values ('formelsammlung', 'aus') on conflict (schluessel) do update set stufe = 'aus'`);
    pruef(await warte(() => abgeschaltet(a), 40000), 'schueler.a: Seite „Gerade abgeschaltet“');
    pruef((await a.locator('[data-abgeschaltet]').innerText()).includes('Diese Funktion ist gerade abgeschaltet. Bitte versuch es später nochmal.'), 'freundlicher Satz');
    pruef((await a.locator(LINK).count()) === 0, 'Link im Menü fehlt');
    pruef((await a.locator('.kopf a[href="/merkzettel"]').count()) >= 1, 'andere Links (Merkzettel) bleiben');
    r = await a.request.get(B + '/api/formelsammlung');
    const j = await r.json().catch(() => ({}));
    pruef(r.status() === 403 && (j.fehler || '').includes('abgeschaltet'), 'PDF: 403 mit Hinweis (' + r.status() + ')');
    await a.goto(B + '/uebungen');
    pruef((await a.locator('[data-abgeschaltet]').count()) === 0, 'Übungen gehen weiter');
    const admin = await login(b, 'admin', 'testtest1234');
    pruef(await abgeschaltet(admin), 'bei „Aus“ auch der Admin nicht');

    console.log('3 Zeile gelöscht → wieder an');
    aufraeumen();
    pruef(await warte(async () => !(await abgeschaltet(a)), 40000), 'Seite wieder normal');
    pruef((await a.locator(LINK).count()) >= 1, 'Link wieder im Menü');
    r = await a.request.get(B + '/api/formelsammlung');
    pruef(r.status() === 200, 'PDF wieder 200');

    fehler.push(...a.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from funktion_schalter where schluessel = 'formelsammlung'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
