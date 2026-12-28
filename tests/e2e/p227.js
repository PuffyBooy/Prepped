// p227 · Genetik zum Üben (Schalter „genetik“) – lib/genetik.ts, components/genetik/Genetik.tsx, Seite app/uebungen/genetik
// 1 Übungen: Kachel „Genetik zum Üben“ führt zur Seite
// 2 Kreuzen: Aa × Aa → 3 : 1 und 1 : 2 : 1 (Genotypen); unvollständig dominant 2 : 1 : 1; zwei Merkmale AaBb × AaBb → 9 : 3 : 3 : 1
// 3 Aufgabe: falsche und richtige Antwort, Lösung zeigen
// 4 Mutieren: stumm (3. Base), Nonsense, Leserasterverschiebung – die drei Ziele werden abgehakt; Zurücksetzen
// 5 Handy (390 px): kein waagrechtes Scrollen; Screenshots
// 6 Schalter aus: keine Kachel, Seite abgeschaltet
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P227_BILDER || path.join(__dirname, 'shots');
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

const K = 'genetik';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
fs.mkdirSync(SHOTS, { recursive: true });

/** Stufe des Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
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


(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Übungen');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/uebungen');
    const kachel = s.locator('[data-test="einstieg-genetik"]');
    pruef((await kachel.count()) === 1 && (await kachel.innerText()).includes('Genetik'), 'Übungen: Kachel „Genetik zum Üben“');
    await kachel.click();
    await s.waitForURL(/\/uebungen\/genetik/);
    await s.locator('[data-test="genetik-quadrat"]').waitFor({ timeout: 10000 });

    console.log('2 Kreuzen');
    const phaeno = async () => (await s.locator('[data-test="genetik-phaenotypen"] li').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    pruef((await s.locator('[data-test="genetik-quadrat"] td.gen-zelle').count()) === 4, 'Start: ein Merkmal, 4 Felder');
    await s.locator('button', { hasText: 'Ein Merkmal' }).click();
    pruef((await s.locator('[data-test="genetik-quadrat"] td.gen-zelle').count()) === 4, 'Ein Merkmal: 4 Felder');
    let p = await phaeno();
    pruef(p.length === 2 && p[0].includes('violett') && p[0].includes('3 von 4') && p[0].includes('75') && p[1].includes('weiß') && p[1].includes('1 von 4'), `Aa × Aa: 3 : 1 (${p.join(' | ')})`);
    pruef((await s.locator('text=Verhältnis 3 : 1').count()) === 1 && (await s.locator('text=Verhältnis 1 : 2 : 1').count()) === 1, 'Verhältnis 3 : 1 und 1 : 2 : 1');
    await s.locator('button', { hasText: 'Unvollständig dominant' }).click();
    p = await phaeno();
    pruef(p.length === 3 && p[0].includes('rosa') && p[0].includes('2 von 4'), `Unvollständig dominant: 2 : 1 : 1 (${p.join(' | ')})`);
    await s.locator('button', { hasText: 'Dominant-rezessiv' }).click();
    await s.locator('[data-test="genetik-eltern1-0"]').selectOption('AA');
    await s.locator('[data-test="genetik-eltern2-0"]').selectOption('aa');
    p = await phaeno();
    pruef(p.length === 1 && p[0].includes('4 von 4'), `AA × aa: alle gleich (${p.join(' | ')})`);
    await s.locator('[data-test="genetik-eltern1-0"]').selectOption('Aa');
    await s.locator('[data-test="genetik-eltern2-0"]').selectOption('Aa');
    await s.locator('button', { hasText: 'Zwei Merkmale' }).click();
    await s.locator('[data-test="genetik-eltern1-1"]').selectOption('Bb');
    await s.locator('[data-test="genetik-eltern2-1"]').selectOption('Bb');
    p = await phaeno();
    pruef(p.length === 4 && p[0].includes('violett, rund') && p[0].includes('9 von 16'), `AaBb × AaBb: 9 : 3 : 3 : 1 (${p.join(' | ')})`);
    pruef((await s.locator('text=Verhältnis 9 : 3 : 3 : 1').count()) === 1, 'Verhältnis 9 : 3 : 3 : 1');
    await s.screenshot({ path: path.join(SHOTS, 'p227-kreuzen.png'), fullPage: true });

    console.log('3 Aufgabe');
    await s.locator('[data-test="genetik-aufgabe-neu"]').click();
    await s.locator('[data-test="genetik-antwort"]').waitFor({ timeout: 5000 });
    await s.locator('[data-test="genetik-pruefen"]').click();
    pruef((await s.locator('[data-test="genetik-rueckmeldung"]').innerText()).includes('Schreib zuerst eine Zahl'), 'Aufgabe: leere Antwort wird freundlich abgefangen');
    await s.locator('[data-test="genetik-antwort"]').fill('abc');
    await s.locator('[data-test="genetik-pruefen"]').click();
    pruef((await s.locator('[data-test="genetik-rueckmeldung"]').innerText()).includes('keine Zahl'), 'Aufgabe: Text statt Zahl');
    await s.locator('[data-test="genetik-antwort"]').fill('0,5');
    await s.locator('[data-test="genetik-pruefen"]').click();
    pruef((await s.locator('[data-test="genetik-rueckmeldung"]').innerText()).includes('Nicht ganz'), 'Aufgabe: falsche Antwort');
    await s.locator('button', { hasText: 'Lösung zeigen' }).click();
    const loesung = await s.locator('[data-test="genetik-rueckmeldung"]').innerText();
    const m = loesung.match(/(\d+) von (\d+) Feldern sind ([\d,]+) %/);
    pruef(!!m, `Aufgabe: Lösung („${loesung}“)`);
    if (m) {
      await s.locator('[data-test="genetik-antwort"]').fill(m[3]);
      await s.locator('[data-test="genetik-pruefen"]').click();
      pruef((await s.locator('[data-test="genetik-rueckmeldung"]').innerText()).includes('Richtig'), 'Aufgabe: richtige Antwort');
    }

    console.log('4 Mutieren');
    await s.locator('[data-test="genetik-reiter-mutieren"]').click();
    const dna = s.locator('[data-test="genetik-dna"] button.gen-base');
    await dna.first().waitFor({ timeout: 5000 });
    pruef((await dna.count()) === 18, 'Gen 1: 18 Basen');
    const urteil = () => s.locator('[data-test="genetik-urteil"]').getAttribute('data-ergebnis');
    pruef((await urteil()) === 'gleich', 'Start: keine Veränderung');
    // Gen 1: TAC GTG CTT AAA CCG ATT (Matrize) → AUG CAC GAA UUU GGC UAA = M H E F G Stopp
    await dna.nth(8).click(); // letzte Base von CTT
    await s.locator('[data-test="genetik-ersetzen-C"]').click();
    pruef((await urteil()) === 'stumm', 'CTT → CTC: stumme Mutation');
    await s.locator('[data-test="genetik-zurueck"]').click();
    await dna.nth(3).click(); await s.locator('[data-test="genetik-ersetzen-A"]').click();
    await dna.nth(4).click(); await s.locator('[data-test="genetik-ersetzen-T"]').click();
    await dna.nth(5).click(); await s.locator('[data-test="genetik-ersetzen-T"]').click();
    pruef((await urteil()) === 'nonsense', 'GTG → ATT: Nonsense (Stopp zu früh)');
    pruef((await s.locator('.gen-chip.stopp').count()) >= 2, 'Eiweiß endet mit Stopp früher');
    await s.locator('[data-test="genetik-zurueck"]').click();
    await dna.nth(4).click(); await s.locator('[data-test="genetik-loeschen"]').click();
    pruef((await urteil()) === 'raster', 'Base gelöscht: Leserasterverschiebung');
    pruef((await s.locator('.gen-ziele li[data-erledigt="ja"]').count()) === 3, 'Alle drei Ziele abgehakt');
    await s.screenshot({ path: path.join(SHOTS, 'p227-mutieren.png'), fullPage: true });
    await s.locator('[data-test="genetik-zurueck"]').click();
    pruef((await urteil()) === 'gleich' && (await dna.count()) === 18, 'Zurücksetzen');

    console.log('5 Handy');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 800 } });
    seiten.push(h);
    await h.goto(B + '/uebungen/genetik');
    await h.locator('[data-test="genetik-quadrat"]').waitFor({ timeout: 10000 });
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy Kreuzen: kein waagrechtes Scrollen');
    await h.screenshot({ path: path.join(SHOTS, 'p227-handy-kreuzen.png'), fullPage: true });
    await h.locator('[data-test="genetik-reiter-mutieren"]').click();
    await h.locator('[data-test="genetik-dna"]').waitFor();
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy Mutieren: kein waagrechtes Scrollen');
    await h.screenshot({ path: path.join(SHOTS, 'p227-handy-mutieren.png'), fullPage: true });

    console.log('6 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-genetik"]').count()) === 0, 'aus: keine Kachel unter Üben');
    await s.goto(B + '/uebungen/genetik');
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1 && (await s.locator('[data-test="genetik-quadrat"]').count()) === 0, 'aus: Seite abgeschaltet');

    for (const pg of seiten) pruef(pg.__fehler.length === 0, 'keine Fehler im Browser' + (pg.__fehler.length ? ': ' + pg.__fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`delete from funktion_schalter where schluessel = '${K}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
