// IndexNow (lib/indexnow.ts, lib/indexnow-melden.ts): neue/geänderte öffentliche Seiten an Bing & Co. melden
// 1 /indexnow.txt (app/indexnow.txt/route.ts) ohne Login: 200, text/plain, Inhalt = Schlüssel (32 Hex-Zeichen), kein X-Robots-Tag
// 2 auf gesperrten Adressen (sacrecoeur., test.) 404
// 3 Einheitstest tests/einheit/indexnow.ts (ohne Netz): Request-Body mit den Adressen der Sitemap-Liste (lib/sitemap-liste.ts),
//   wann gemeldet wird (nur produktiv, https, nicht lokal/gesperrt), welche Adressen nach einem Update, Fehler werfen nie
// 4 Sitemap und IndexNow nutzen dieselbe Liste: /sitemap.xml enthält Startseite, Preise und Ratgeber;
//   der Zeitplan-Takt (/api/zeitplan) meldet lokal (http://localhost) nichts und speichert keinen Stand
const { request } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const REPO = path.resolve(__dirname, '../..');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();

(async () => {
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  try {
    console.log('1 /indexnow.txt ohne Login');
    const quelle = fs.readFileSync(path.join(REPO, 'lib/indexnow.ts'), 'utf8');
    const schluessel = quelle.match(/const SCHLUESSEL = "([^"]+)"/)?.[1];
    pruef(/^[0-9a-f]{32}$/.test(schluessel || ''), `fester Schlüssel im Code: 32 Hex-Zeichen (${schluessel})`);
    const k = await r.get('/indexnow.txt');
    const text = await k.text();
    pruef(k.status() === 200, `200 ohne Login (${k.status()})`);
    pruef(/^text\/plain/.test(k.headers()['content-type'] || ''), `text/plain (${k.headers()['content-type']})`);
    pruef(text === schluessel, `Inhalt = Schlüssel („${text.slice(0, 40)}“)`);
    pruef(!k.headers()['x-robots-tag'], 'kein X-Robots-Tag');

    console.log('2 gesperrte Adressen: 404');
    for (const host of ['sacrecoeur.localhost:3000', 'test.localhost:3000']) {
      const g = await r.get('/indexnow.txt', { headers: { 'X-Forwarded-Host': host, 'X-Forwarded-Proto': 'https' } });
      pruef(g.status() === 404 && !(await g.text()).includes(schluessel), `${host}: 404 ohne Schlüssel (${g.status()})`);
    }

    console.log('3 Einheitstest (ohne Netz)');
    let einheit = { ok: true, text: '' };
    try {
      einheit.text = execFileSync('npx', ['tsx', 'tests/einheit/indexnow.ts'], { cwd: REPO, stdio: ['pipe', 'pipe', 'pipe'] }).toString();
    } catch (e) {
      einheit = { ok: false, text: (String(e.stdout ?? '') + String(e.stderr ?? '')).slice(-800) };
    }
    pruef(einheit.ok && /alles ok/.test(einheit.text), 'tests/einheit/indexnow.ts läuft durch' + (einheit.ok ? '' : ': ' + einheit.text));

    console.log('4 Sitemap aus derselben Liste, lokal keine Meldung');
    const sm = await (await r.get('/sitemap.xml')).text();
    pruef([`<loc>${B}</loc>`, `<loc>${B}/preise</loc>`, `<loc>${B}/ratgeber/schularbeit-vorbereiten</loc>`].every((l) => sm.includes(l)), 'sitemap.xml: Startseite, Preise, Ratgeber-Artikel');
    pruef(/<lastmod>\d{4}-\d{2}-\d{2}/.test(sm), 'Ratgeber mit lastmod');
    sql(`delete from einstellung where schluessel = 'indexnow_stand'`);
    const geheim = crypto.createHash('sha256').update(`prepped-zeitplan:${process.env.BETTER_AUTH_SECRET || ''}`).digest('hex');
    const z = await r.get('/api/zeitplan', { headers: { 'x-zeitplan': geheim }, timeout: 120000 });
    pruef(z.status() === 200, `Zeitplan-Takt läuft (${z.status()})`);
    pruef(sql(`select count(*) from einstellung where schluessel = 'indexnow_stand'`) === '0', 'lokal (http://localhost): kein IndexNow-Stand gespeichert');
    const log = fs.existsSync(path.join(__dirname, 'server.log')) ? fs.readFileSync(path.join(__dirname, 'server.log'), 'utf8') : '';
    pruef(!/\[indexnow\]/.test(log), 'Server-Log: keine IndexNow-Meldung und kein Fehler');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    await r.dispose();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
