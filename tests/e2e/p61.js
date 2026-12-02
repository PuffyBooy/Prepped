// Hochladen in Teilen (lib/teil-upload.ts): großes Video über die Oberfläche, Verbindung reißt ab → geht weiter;
// nach dem Neuladen an derselben Stelle weiter; falsche Stelle, fremde Uploads und falscher Inhalt werden abgelehnt
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
const TEILE = path.join(__dirname, '../../uploads/.teile');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = async (f, ms) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const THEMA = 'mathematik/lineare-funktionen';
const VIDEO = path.join(__dirname, 'p61-gross.mp4');
const offen = () => (fs.existsSync(TEILE) ? fs.readdirSync(TEILE).length : 0);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  if (!fs.existsSync(VIDEO)) execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=1280x720:rate=30', '-t', '20', '-vf', 'noise=alls=60:allf=t+u', '-b:v', '16M', '-maxrate', '16M', '-bufsize', '4M', '-pix_fmt', 'yuv420p', '-y', VIDEO]);
  const groesse = fs.statSync(VIDEO).size;
  sql(`delete from material where dateiname like 'p61-%'`);
  const b = await chromium.launch();
  try {
    console.log(`1 Großes Video (${Math.round(groesse / 1048576)} MB) über die Oberfläche, Verbindung reißt einmal ab`);
    pruef(groesse > 24 * 1048576, 'Testvideo größer als 24 MB (also in Teilen)');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const teile = [];
    let abgebrochen = 0;
    await l.route('**/api/material/teile?id=*&offset=*', async (route) => {
      teile.push(new URL(route.request().url()).searchParams.get('offset'));
      // den zweiten Teil einmal kappen, wie ein abreißendes WLAN
      if (teile.length === 2 && !abgebrochen) { abgebrochen++; return route.abort('connectionreset'); }
      return route.continue();
    });
    await l.goto(B + '/unterricht/stoff/thema/' + THEMA);
    await l.locator('#material label.haken input[type=checkbox]').first().check();
    await l.setInputFiles('#material input[type=file]', { name: 'p61-gross.mp4', mimeType: 'video/mp4', buffer: fs.readFileSync(VIDEO) });
    pruef(await warte(() => sql(`select count(*) from material where dateiname='p61-gross.mp4'`) === '1', 120_000), 'Video ist angekommen');
    pruef(sql(`select groesse from material where dateiname='p61-gross.mp4'`) === String(groesse), 'vollständig (gleiche Größe)');
    pruef(abgebrochen === 1 && teile.filter((o) => o === '8388608').length >= 2, `abgerissener Teil wurde wiederholt (${teile.join(', ')})`);
    pruef(await warte(() => offen() === 0, 5000), 'keine halben Uploads übrig');
    pruef(sql(`select count(*) from protokoll where text like 'Material hochgeladen: „p61-gross.mp4“%'`) === '1', 'steht im Protokoll');
    await l.unroute('**/api/material/teile?id=*&offset=*');

    console.log('2 Nach dem Neuladen an derselben Stelle weiter');
    const q = (x) => new URLSearchParams({ name: 'p61-zwei.mp4', urheberrecht: '1', thema: THEMA, groesse: String(groesse), schluessel: `p61-zwei.mp4|${groesse}|1`, ...x });
    const daten = fs.readFileSync(VIDEO);
    const s1 = await (await l.request.post(B + '/api/material/teile?' + q({}))).json();
    pruef(s1.ok && s1.offset === 0, 'Upload angelegt');
    const t1 = await (await l.request.patch(B + `/api/material/teile?id=${s1.id}&offset=0`, { data: daten.subarray(0, 8 << 20) })).json();
    pruef(t1.offset === 8 << 20, 'erster Teil da');
    const s2 = await (await l.request.post(B + '/api/material/teile?' + q({}))).json();
    pruef(s2.id === s1.id && s2.offset === 8 << 20, 'dieselbe Datei nochmal gewählt → derselbe Upload, ab 8 MB');
    const falsch = await (await l.request.patch(B + `/api/material/teile?id=${s1.id}&offset=0`, { data: daten.subarray(0, 1024) })).json();
    pruef(falsch.offset === 8 << 20, 'falsche Stelle: nichts angehängt, Server sagt, wo er steht');

    console.log('3 Fremde Uploads und Rollen');
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1').catch(() => null);
    if (lb) {
      const r = await lb.request.get(B + `/api/material/teile?id=${s1.id}`);
      pruef(r.status() === 404, `andere Lehrkraft sieht den Upload nicht (${r.status()})`);
      const r2 = await lb.request.patch(B + `/api/material/teile?id=${s1.id}&offset=${8 << 20}`, { data: Buffer.alloc(10) });
      pruef(r2.status() === 404, 'und kann nichts anhängen');
    }
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    pruef((await s.request.post(B + '/api/material/teile?' + q({}))).status() === 403, 'Schüler:innen dürfen nicht');
    for (let o = 8 << 20; o < groesse; o += 8 << 20) await l.request.patch(B + `/api/material/teile?id=${s1.id}&offset=${o}`, { data: daten.subarray(o, o + (8 << 20)) });
    pruef(sql(`select count(*) from material where dateiname='p61-zwei.mp4'`) === '1', 'fortgesetzter Upload fertig');

    console.log('4 Getarnte Datei und Grenzen');
    const fake = Buffer.alloc(20 << 20, 0x41);
    const f1 = await (await l.request.post(B + '/api/material/teile?' + new URLSearchParams({ name: 'p61-fake.mp4', urheberrecht: '1', groesse: String(fake.length), schluessel: 'p61-fake' }))).json();
    // der Inhalt wird schon nach dem ersten Teil geprüft – danach gibt es den Upload nicht mehr
    const f3 = await l.request.patch(B + `/api/material/teile?id=${f1.id}&offset=0`, { data: fake.subarray(0, 8 << 20) });
    const f4 = await l.request.patch(B + `/api/material/teile?id=${f1.id}&offset=${8 << 20}`, { data: fake.subarray(8 << 20, 16 << 20) });
    pruef(f3.status() === 415 && f4.status() === 404 && sql(`select count(*) from material where dateiname='p61-fake.mp4'`) === '0', `Inhalt passt nicht zu .mp4 → nach dem ersten Teil abgelehnt (${f3.status()}, danach ${f4.status()})`);
    pruef(offen() === 0, 'auch dann nichts übrig');
    const gross = await l.request.post(B + '/api/material/teile?' + new URLSearchParams({ name: 'p61-riesig.mp4', urheberrecht: '1', groesse: String(50 * 1024 ** 3), schluessel: 'x' }));
    pruef(gross.status() === 413, 'zu groß für die Grenze → gleich beim Anlegen abgelehnt');
    pruef(l.__fehler.length === 0, 'keine Fehler im Browser');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    for (const n of fs.existsSync(TEILE) ? fs.readdirSync(TEILE) : []) fs.rmSync(path.join(TEILE, n), { force: true });
    sql(`delete from material where dateiname like 'p61-%'`);
    sql(`delete from protokoll where text like 'Material hochgeladen: „p61-%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
