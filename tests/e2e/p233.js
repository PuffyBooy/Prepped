// Öffentlicher Kopf auf schmalen Handys (Produktcheck 30.12., F05): der Knopf „Starten“ ist bei 320, 360 und 390 px
// ganz sichtbar (nicht rechts abgeschnitten), die Seite scrollt nicht seitwärts, der Knopf behält die volle
// Beschriftung „Kostenlos starten“ für Screenreader.
const { chromium } = require('playwright');
const B = process.env.PREPPED_URL || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };

(async () => {
  const b = await chromium.launch();
  for (const w of [320, 360, 390]) {
    const c = await b.newContext({ viewport: { width: w, height: 700 } });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const p = await c.newPage();
    await p.goto(B + '/', { waitUntil: 'domcontentloaded' });
    const knopf = p.locator('header a[href="/registrieren"]').first();
    await knopf.waitFor({ timeout: 15000 });
    const r = await knopf.boundingBox();
    pruef(!!r && r.x >= 0 && r.x + r.width <= w, `${w} px: Knopf ganz im Bild (rechts bei ${r ? Math.round(r.x + r.width) : '?'} px)`);
    pruef((await knopf.getAttribute('aria-label')) === 'Kostenlos starten', `${w} px: volle Beschriftung für Screenreader`);
    const breit = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    pruef(breit <= 0, `${w} px: kein seitliches Scrollen (${breit} px zu breit)`);
    await c.close();
  }
  await b.close();
  console.log(`p233 ${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
