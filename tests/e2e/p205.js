// Nur-Demo-Themen ("nurDemo": true in thema.json, lib/inhalte.ts): Stoff, den NUR Demo-Konten sehen.
// Test-Inhalte: mathematik/demo-steigung, mathematik/demo-tangente und das Fach astronomie (nur ein Nur-Demo-Thema).
// 1 Schüler:in (schueler.a): Fächer ohne Astronomie, Mathematik ohne die Demo-Themen, Adressen → 404 (Seite und
//   /api/inhalt), Suche findet nichts; der normale Stoff (Integralrechnung) ist weiter da
// 2 Lehrerin: Fächer, Fachseite, Mein Stoff ohne Demo-Themen; Adressen → 404
// 3 Admin: auch mit „alles sehen“ nichts davon (Fächer, Themen-Verwaltung, Adressen)
// 4 Ohne Login: Sitemap ohne Demo-Themen, Adresse führt zum Login
// 5 Demo als Schüler:in: Schularbeit hat die beiden Demo-Themen, Fach Mathematik zeigt sie, Lernseite lädt
//   (Inhalt über /api/inhalt), Astronomie ist da; danach Demo beenden
// Keine Fehler in der Browser-Konsole.
const { chromium } = require('playwright');
const B = process.env.PREPPED_URL || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const DEMO = ['Demo Steigung', 'Demo Tangente', 'Demo Planeten', 'Astronomie', 'P205-NURDEMO'];
const ohneDemo = (t) => DEMO.every((w) => !t.includes(w));

(async () => {
  const b = await chromium.launch();
  const fehler = [];
  async function neu() {
    const c = await b.newContext({ viewport: { width: 1280, height: 850 } });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) fehler.push(m.text()); });
    return p;
  }
  async function login(n, pw) {
    const p = await neu();
    await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw);
    await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 });
    return p;
  }
  const text = async (p) => (await p.locator('main').first().innerText()).replace(/\s+/g, ' ');
  const status = async (p, url) => (await p.goto(B + url)).status();
  async function adressenZu(p, wer) {
    pruef(await status(p, '/mathematik/demo-steigung') === 404, `${wer}: /mathematik/demo-steigung → 404`);
    pruef(await status(p, '/mathematik/demo-steigung/stoff') === 404, `${wer}: /mathematik/demo-steigung/stoff → 404`);
    pruef(await status(p, '/astronomie') === 404, `${wer}: /astronomie → 404`);
    const r = await p.request.get(B + '/api/inhalt/mathematik/demo-steigung/stoff/index.html');
    pruef(r.status() === 404 && !(await r.text()).includes('P205-NURDEMO'), `${wer}: /api/inhalt/… → 404 (${r.status()})`);
  }
  try {
    console.log('1 Schüler:in');
    const s = await login('schueler.a', 'schueler.apass1');
    await s.goto(B + '/faecher');
    let t = await text(s);
    pruef(t.includes('Mathematik') && ohneDemo(t), 'Fächer: Mathematik ja, Astronomie und Demo-Themen nein');
    await s.goto(B + '/mathematik');
    t = await text(s);
    pruef(t.includes('Integralrechnung') && ohneDemo(t), 'Mathematik: Integralrechnung da, Demo-Themen nicht');
    await adressenZu(s, 'Schüler:in');
    await s.goto(B + '/suche?q=' + encodeURIComponent('P205-NURDEMO'));
    // (der Suchbegriff selbst steht im Leer-Hinweis – geprüft werden die Treffer)
    pruef((await s.locator('main a[href*="demo-"], main a[href*="astronomie"]').count()) === 0 && !(await text(s)).includes('Demo Steigung'), 'Suche nach dem Text der Demo-Seite: kein Treffer');
    await s.goto(B + '/suche?q=Steigungsdreieck');
    pruef((await s.locator('main a[href*="demo-"]').count()) === 0 && ohneDemo(await text(s)), 'Suche „Steigungsdreieck“: keine Demo-Seite');

    console.log('2 Lehrerin');
    const l = await login('lehrerin', 'lehrerin1234');
    for (const url of ['/faecher', '/mathematik', '/unterricht/stoff']) {
      await l.goto(B + url);
      pruef(ohneDemo(await text(l)), `${url} ohne Demo-Themen`);
    }
    await adressenZu(l, 'Lehrerin');

    console.log('3 Admin');
    const a = await login('admin', 'testtest1234');
    for (const url of ['/faecher', '/mathematik', '/admin/faecher', '/admin/faecher/mathematik', '/admin/stoff']) {
      await a.goto(B + url);
      pruef(ohneDemo(await text(a)), `${url} ohne Demo-Themen`);
    }
    await adressenZu(a, 'Admin');

    console.log('4 Ohne Login');
    const o = await neu();
    const sm = await (await o.request.get(B + '/sitemap.xml')).text();
    pruef(!sm.includes('demo-steigung') && !sm.includes('astronomie'), 'Sitemap ohne Demo-Themen');
    await o.goto(B + '/mathematik/demo-steigung/stoff');
    pruef(/\/login/.test(o.url()) && !(await o.content()).includes('P205-NURDEMO'), 'Adresse ohne Login → Login');

    console.log('5 Demo als Schüler:in');
    const d = await neu();
    await d.goto(B + '/demo');
    await d.getByRole('button', { name: /Demo starten als Schüler/ }).click();
    await d.waitForURL(B + '/', { timeout: 20000 });
    pruef((await text(d)).includes('1. Schularbeit'), 'Heute: 1. Schularbeit');
    await d.goto(B + '/pruefungen');
    t = await text(d);
    pruef(t.includes('1. Schularbeit') && t.includes('Demo Steigung') && t.includes('Demo Tangente'), 'Schularbeit mit den beiden Demo-Themen');
    await d.goto(B + '/faecher');
    t = await text(d);
    pruef(t.includes('Mathematik') && t.includes('Astronomie'), 'Fächer: Mathematik und Astronomie');
    await d.goto(B + '/mathematik');
    t = await text(d);
    pruef(t.includes('Demo Steigung') && t.includes('Demo Tangente'), 'Mathematik zeigt die Demo-Themen');
    pruef(await status(d, '/mathematik/demo-steigung/stoff') === 200, 'Lernseite /mathematik/demo-steigung/stoff → 200');
    const r = await d.request.get(B + '/api/inhalt/mathematik/demo-steigung/stoff/index.html');
    pruef(r.status() === 200 && (await r.text()).includes('P205-NURDEMO-STEIGUNG'), 'Inhalt der Lernseite kommt');
    pruef(await status(d, '/astronomie') === 200, '/astronomie → 200');
    await d.goto(B + '/');
    await d.getByRole('button', { name: 'Demo beenden' }).click();
    await d.waitForURL(B + '/', { timeout: 15000 });
  } catch (e) {
    fail++; console.log('  ✗ Abbruch:', e.message);
  }
  pruef(fehler.length === 0, 'keine Fehler in der Konsole' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
