// p191 · Code-Feld (Schalter „code_feld“): Python und JavaScript im Browser ausführen und prüfen
//   lib/code/baustein.ts, lib/code/sandbox.ts, lib/code/ausfuehren.ts, components/bloecke/CodeFeld.tsx,
//   app/api/code/sandbox/route.ts, app/api/code/pyodide/[datei]/route.ts
// 1 Kopfzeilen: Rahmen mit eigener CSP (Netz nur /api/code/ – Python und SQL), Python-Dateien mit CORS/CORP, unbekannte Datei 404
// 2 Lernseite (Blöcke per SQL): Python ausführen (Ausgabe), Prüfen mit Fehler → „3 von 4“, Fehlerzeile markiert,
//   kaputter Test der KI wird ausgelassen, Tipp 1, Musterlösung erst nach 3 Versuchen, übernehmen → alle grün
// 3 Endlosschleife bricht nach dem Zeitlimit ab, input() liest die Eingaben
// 4 Abschottung: im Rahmen kein document, kein fetch, kein localStorage; Code bleibt nach Neuladen (localStorage der Seite)
// 5 JavaScript: Ausgabe, Tests tief verglichen, Laufzeitfehler mit Zeile
// 6 Handy (390 px) und dunkel: kein waagrechtes Scrollen; Screenshots
// 7 Baukasten (Admin): Palette „Informatik“, Vorschau interaktiv
// 8 Schalter aus: Text-Ersatz mit Musterlösung, nicht in der Palette
// Am Ende: Bausteine weg, Schalter wie vorher (bzw. tester).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P191_BILDER || path.join(__dirname, 'shots');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const K = 'code_feld';
const VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
fs.mkdirSync(SHOTS, { recursive: true });

const FALSCH = 'def finde(liste, ziel):\n    i = 0\n    while liste[i] != ziel:\n        i += 1\n        if i == len(liste):\n            return -1\n    return i\n\nprint(finde([4, 8, 15, 16], 15))\n';
const P191_BLOECKE = JSON.stringify([
  {
    id: 'p191-py', typ: 'code', titel: 'P191 Lineare Suche', text: 'P191 Schreib `finde(liste, ziel)`.', sprache: 'python',
    start: 'def finde(liste, ziel):\n    return -1\n',
    loesung: 'def finde(liste, ziel):\n    for i in range(len(liste)):\n        if liste[i] == ziel:\n            return i\n    return -1\n\nprint(finde([4, 8, 15, 16], 15))\n',
    tests: [
      { name: 'findet 15', aufruf: 'finde([4, 8, 15, 16], 15)', erwartet: '2', sichtbar: true },
      { name: 'erstes Element', aufruf: 'finde([4, 8], 4)', erwartet: '0', sichtbar: true },
      { name: 'fehlt', aufruf: 'finde([1, 2, 3], 9)', erwartet: '-1', sichtbar: false },
      { name: 'leere Liste', aufruf: 'finde([], 3)', erwartet: '-1', sichtbar: false },
      { name: 'kaputter KI-Test', aufruf: 'finde([5], 5)', erwartet: '7', sichtbar: false },
    ],
    tipps: ['P191 Tipp eins: Schleife.', 'P191 Tipp zwei.'],
    eingabe: '',
  },
  {
    id: 'p191-js', typ: 'code', titel: 'P191 Quadrate', text: 'P191 Schreib `quadrate(n)`.', sprache: 'javascript',
    start: 'function quadrate(n) {\n  const aus = [];\n  for (let i = 1; i <= n; i++) aus.push(i * i);\n  return aus;\n}\nconsole.log(quadrate(3));\n',
    loesung: 'function quadrate(n) {\n  return Array.from({ length: n }, (_, i) => (i + 1) ** 2);\n}\n',
    tests: [
      { name: 'drei', aufruf: 'quadrate(3)', erwartet: '[1, 4, 9]', sichtbar: true },
      { name: 'null', aufruf: 'quadrate(0)', erwartet: '[]', sichtbar: false },
    ],
    tipps: [], eingabe: '',
  },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p191%'), '[]'::jsonb) where ${SEITE_SQL}`);

async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${K}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}
async function bild(p, el, name) {
  const vp = p.viewportSize();
  await p.setViewportSize({ width: vp.width, height: 2400 });
  await p.waitForTimeout(400);
  await el.screenshot({ path: path.join(SHOTS, name) });
  await p.setViewportSize(vp);
}
const palette = (p) => p.locator('.bkx-palette .bkx-pal:not([hidden])').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('data-typ')))]);
const konsole = (sec) => sec.locator('[data-code="konsole"]').innerText();

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P191_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 Kopfzeilen');
    const r = await fetch(B + '/api/code/sandbox');
    const csp = r.headers.get('content-security-policy') || '';
    pruef(r.status === 200 && /connect-src http:\/\/localhost:3000\/api\/code\/(;|$)/.test(csp) && csp.includes("default-src 'none'") && csp.includes("frame-ancestors 'self'"), `Rahmen: eigene CSP (${csp.slice(0, 90)}…)`);
    pruef(!r.headers.get('set-cookie'), 'Rahmen: setzt keine Cookies');
    const w = await fetch(B + '/api/code/pyodide/pyodide.asm.wasm', { method: 'HEAD' });
    pruef(w.status === 200 && w.headers.get('content-type') === 'application/wasm' && w.headers.get('access-control-allow-origin') === '*' && w.headers.get('cross-origin-resource-policy') === 'cross-origin', 'Python-Datei: wasm mit CORS und CORP cross-origin');
    pruef((await fetch(B + '/api/code/pyodide/package.json')).status === 404 && (await fetch(B + '/api/code/pyodide/..%2Fnext%2Fpackage.json')).status === 404, 'nur erlaubte Dateien');

    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('2 Python: ausführen, prüfen, Tipps, Lösung');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + SEITE);
    await s.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('prepped-code:p191')) localStorage.removeItem(k); });
    await s.reload();
    const py = s.locator('section.code-baustein[data-sprache="python"][data-bereit]');
    await py.waitFor({ timeout: 15000 });
    pruef((await s.locator('section.code-baustein').count()) === 2, 'zwei Code-Felder');
    const vorher = await py.locator('[data-code="tests"]').innerText();
    pruef(vorher.includes('finde([4, 8, 15, 16], 15)') && !vorher.includes('finde([], 3)') && vorher.includes('3 versteckte'), 'vor dem Prüfen: nur sichtbare Tests, versteckte gezählt');
    await py.locator('[data-code="feld"]').fill(FALSCH);
    pruef(await warte(async () => (await py.locator('[data-code="feld"]').inputValue()) === FALSCH, 5000), 'Code eingetragen');
    await py.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(py)).trim() === '2', 60000), `Ausführen: Ausgabe „2“ („${(await konsole(py)).trim().slice(0, 60)}“)`);
    await py.locator('[data-code="pruefen"]').click();
    await py.locator('[data-code="ergebnis"]').waitFor({ timeout: 30000 });
    const erg = await py.locator('[data-code="tests"]').innerText();
    pruef(erg.includes('3 von 4 Tests bestanden'), `Prüfen: 3 von 4 („${erg.split('\n')[0]}“, Feld: „${(await py.locator('[data-code="feld"]').inputValue()).slice(0, 60)}“)`);
    pruef(erg.includes('IndexError') && erg.includes('Zeile 3'), 'Fehler mit Zeile');
    pruef(erg.includes('1 Test wurde ausgelassen'), 'kaputter Test ausgelassen');
    pruef((await py.locator('.code-zahlen span.fehler').innerText()) === '3', 'Zeile 3 markiert');
    await py.locator('[data-code="tipp"]').click();
    pruef((await py.locator('.code-tipp').innerText()).includes('P191 Tipp eins'), 'Tipp 1 aufgedeckt');
    pruef(await py.locator('[data-code="loesung"]').isDisabled(), 'Lösung noch gesperrt');
    for (let i = 0; i < 2; i++) {
      await py.locator('[data-code="pruefen"]').click();
      await s.waitForTimeout(400);
      await warte(async () => !(await py.locator('[data-code="pruefen"]').isDisabled()), 20000);
    }
    pruef(!(await py.locator('[data-code="loesung"]').isDisabled()), 'nach 3 Versuchen: Lösung frei');
    await py.locator('[data-code="loesung"]').click();
    await py.locator('.code-loesung button').click();
    await py.locator('[data-code="pruefen"]').click();
    pruef(await warte(async () => (await py.locator('[data-code="tests"]').innerText()).includes('Alle Tests bestanden'), 20000), 'Musterlösung: alle Tests bestanden');
    await bild(s, py, 'p191-python-hell.png');

    console.log('3 Endlosschleife und input()');
    await py.locator('[data-code="feld"]').fill('name = input()\nalter = int(input())\nprint("Hallo", name, alter + 1)\n');
    await py.locator('.code-eingabe textarea').fill('Lena\n15\n');
    await py.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(py)).includes('Hallo Lena 16'), 20000), 'input() liest die Eingaben');
    await py.locator('[data-code="feld"]').fill('while True:\n    pass\n');
    const t0 = Date.now();
    await py.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(py)).includes('6 Sekunden'), 20000), `Endlosschleife abgebrochen (${Date.now() - t0} ms)`);
    await py.locator('[data-code="feld"]').fill('print(1 + 1)\n');
    await py.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(py)).trim() === '2', 60000), 'danach läuft Python wieder');

    console.log('4 Abschottung');
    await py.locator('[data-code="feld"]').fill('import js\nprint(hasattr(js, "document"), getattr(js, "fetch", None), hasattr(js, "localStorage"))\n');
    await py.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(py)).includes('False None False'), 20000), `Python: kein document/fetch/localStorage („${(await konsole(py)).trim()}“)`);
    const jsb = s.locator('section.code-baustein[data-sprache="javascript"][data-bereit]');
    const jsStart = await jsb.locator('[data-code="feld"]').inputValue();
    await jsb.locator('[data-code="feld"]').fill('console.log(typeof document, typeof fetch, typeof localStorage, typeof parent, typeof XMLHttpRequest);\n');
    await jsb.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(jsb)).trim() === 'undefined undefined undefined undefined undefined', 10000), `JS: kein document/fetch/localStorage/parent („${(await konsole(jsb)).trim()}“)`);
    await s.reload();
    await jsb.waitFor();
    pruef(await warte(async () => (await jsb.locator('[data-code="feld"]').inputValue()).startsWith('console.log(typeof document'), 5000), `eigener Code bleibt nach dem Neuladen („${(await jsb.locator('[data-code="feld"]').inputValue()).slice(0, 40)}“)`);
    await jsb.locator('[data-code="feld"]').fill(jsStart);

    console.log('5 JavaScript');
    await jsb.locator('[data-code="ausfuehren"]').click();
    pruef(await warte(async () => (await konsole(jsb)).trim() === '[1,4,9]', 10000), 'JS: Ausgabe [1,4,9]');
    await jsb.locator('[data-code="pruefen"]').click();
    pruef(await warte(async () => (await jsb.locator('[data-code="tests"]').innerText()).includes('Alle Tests bestanden'), 10000), 'JS: Tests tief verglichen, alle grün');
    await jsb.locator('[data-code="feld"]').fill('function quadrate(n) {\n  return n.x.y;\n}\n');
    await jsb.locator('[data-code="pruefen"]').click();
    pruef(await warte(async () => /TypeError.*Zeile 2/s.test(await jsb.locator('[data-code="tests"]').innerText()), 10000), 'JS: Laufzeitfehler mit Zeile 2');
    await jsb.locator('[data-code="feld"]').fill(jsStart);

    console.log('6 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
    seiten.push(h);
    await h.goto(B + SEITE);
    const hpy = h.locator('section.code-baustein[data-sprache="python"][data-bereit]');
    await hpy.waitFor();
    await hpy.locator('[data-code="ausfuehren"]').click();
    await warte(async () => (await konsole(hpy)).trim().length > 0 && !(await konsole(hpy)).includes('…'), 60000);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, `Handy: kein waagrechtes Scrollen (${await h.evaluate(() => document.documentElement.scrollWidth)} px)`);
    await bild(h, hpy, 'p191-python-handy-dunkel.png');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    const djs = d.locator('section.code-baustein[data-sprache="javascript"][data-bereit]');
    await djs.waitFor();
    await djs.locator('[data-code="pruefen"]').click();
    await warte(async () => (await djs.locator('[data-code="tests"]').innerText()).includes('Tests bestanden'), 10000);
    await bild(d, djs, 'p191-javascript-dunkel.png');

    console.log('7 Baukasten');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p191-py"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef((await palette(admin)).includes('code'), 'Palette: Code ausführen');
    pruef((await admin.locator('.bkx-blatt [data-puck-component="p191-py"] section.code-baustein').count()) === 1, 'Vorschau interaktiv');

    console.log('8 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + SEITE);
    pruef((await s.locator('section.code-baustein').count()) === 0, 'aus: kein Code-Feld');
    const ers = await s.locator('.fb-ersatz[data-ersatz="code"]').first().innerText();
    pruef(ers.includes('P191 Lineare Suche') && ers.includes('Musterlösung') && ers.includes('for i in range(len(liste))'), 'aus: Aufgabe mit Musterlösung als Text');
    await admin.goto(B + '/baukasten/' + SID);
    await admin.waitForSelector('.bkx-blatt [data-puck-component="p191-py"]', { timeout: 60000 });
    await admin.waitForTimeout(500);
    pruef(!(await palette(admin)).includes('code'), 'aus: nicht in der Palette');

    for (const p of seiten) pruef(p.__fehler.length === 0, 'keine Fehler im Browser' + (p.__fehler.length ? ': ' + p.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    const v = VORHER || 'tester';
    sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', '${v}') on conflict (schluessel) do update set stufe = '${v}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
