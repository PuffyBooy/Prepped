const { chromium, devices } = require('playwright');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
async function login(b, n, pw, dev = 'iPhone 13') { const ctx = await b.newContext({ ...devices[dev] }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const aktiv = (p) => p.locator('.unten-leiste a[aria-current="page"] .unten-text').allTextContents();
const einzeilig = (p) => p.evaluate(() => [...document.querySelectorAll('.unten-text')].every(t => t.getBoundingClientRect().height < 20 && t.scrollWidth <= t.clientWidth + 1));

(async () => {
  const b = await chromium.launch();

  console.log('1 Lehrkraft: Leiste');
  for (const dev of ['iPhone SE', 'iPhone 13']) {
    const l = await login(b, 'lehrerin', 'lehrerin1234', dev);
    pruef(await einzeilig(l), dev + ': alle Beschriftungen einzeilig, nichts abgeschnitten');
    await l.goto(B + '/unterricht/stoff');
    pruef((await aktiv(l)).join() === 'Stoff', dev + ': bei Stoff nur „Stoff“ markiert (nicht auch „Kurse“): ' + (await aktiv(l)));
    await l.goto(B + '/unterricht/kurs/2');
    pruef((await aktiv(l)).join() === 'Kurse', dev + ': Kursseite → „Kurse“');
    await l.goto(B + '/unterricht/material');
    pruef((await aktiv(l)).length === 0 && await l.locator('.unten-leiste button.hier').count() === 1, dev + ': Seite aus „Mehr“ → „Mehr“ markiert');
    await l.context().close();
  }

  console.log('2 Blatt „Mehr“');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  await s.locator('.unten-leiste button').click();
  const blatt = s.locator('.unten-blatt');
  pruef(await blatt.isVisible() && (await blatt.getAttribute('aria-modal')) === 'true', 'öffnet als Dialog');
  pruef(await s.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Schließen', 'Fokus auf „Schließen“');
  pruef(await s.evaluate(() => document.documentElement.style.overflow) === 'hidden', 'Seite dahinter scrollt nicht');
  const t = await blatt.innerText();
  pruef(['Merkzettel', 'Stoff wünschen', 'Frage stellen', 'Anna', 'Darstellung', 'Abmelden'].every(x => t.includes(x)), 'Inhalt: Seiten, Konto, Darstellung, Abmelden');
  await s.keyboard.press('Escape');
  pruef(await blatt.count() === 0 && await s.evaluate(() => document.documentElement.style.overflow) === '', 'Esc schließt, Scrollen wieder frei');
  await s.locator('.unten-leiste button').click();
  await s.mouse.click(200, 60);
  pruef(await blatt.count() === 0, 'Tippen daneben schließt');
  await s.locator('.unten-leiste button').click();
  await s.locator('.blatt-zu').click();
  pruef(await blatt.count() === 0, '× schließt');
  await s.locator('.unten-leiste button').click();
  const kopf = await s.locator('.blatt-kopf').boundingBox();
  const cdp = await s.context().newCDPSession(s);
  const tp = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: kopf.x + 60, y }] });
  await tp('touchStart', kopf.y + 20); for (let y = 40; y <= 180; y += 35) await tp('touchMove', kopf.y + y); await tp('touchEnd');
  await s.waitForTimeout(300);
  pruef(await blatt.count() === 0, 'nach unten wischen schließt');
  await s.locator('.unten-leiste button').click();
  await s.getByRole('radio', { name: 'Dunkel' }).click();
  pruef(await s.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark', 'Darstellung im Blatt umschalten');
  await s.screenshot({ path: S + 'p21-dunkel-mehr.png' });
  await s.getByRole('radio', { name: 'Automatisch' }).click();
  await s.locator('.blatt-kachel', { hasText: 'Merkzettel' }).click(); await s.waitForURL(/merkzettel/);
  pruef(await blatt.count() === 0 && await s.locator('.unten-leiste button.hier').count() === 1, 'Kachel öffnet Seite, Blatt zu, „Mehr“ markiert');
  await s.goto(B + '/mathematik');
  pruef((await aktiv(s)).join() === 'Fächer', 'Fach-Seite → „Fächer“ markiert');
  pruef(!(await s.locator('.kopf button[aria-label^="Farbmodus"]').isVisible()), 'Hell/Dunkel oben am Handy weg (steht im Blatt)');

  console.log('3 Admin');
  const a = await login(b, 'admin', 'testtest1234', 'iPhone SE');
  await a.locator('.unten-leiste button').click();
  pruef((await a.locator('.blatt-gruppe-name').allTextContents()).join() === 'Admin,Unterricht', 'Gruppen Admin und Unterricht');
  await a.locator('.blatt-kachel', { hasText: 'Klassen' }).click(); await a.waitForURL(/\/admin\/klassen$/);
  pruef(await a.locator('.unten-leiste button.hier').count() === 1, 'Admin-Seite → „Mehr“ markiert');
  pruef(await a.evaluate(() => document.documentElement.scrollWidth) <= 375, 'nichts ragt seitlich hinaus');

  console.log('4 Desktop');
  const d = await (await b.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
  await d.context().addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  await d.goto(B + '/login'); await d.fill('#benutzername', 'lehrerin'); await d.fill('#passwort', 'lehrerin1234'); await d.click('button[type=submit]'); await d.waitForURL(B + '/');
  pruef(await d.locator('.unten-leiste').isHidden(), 'keine Leiste unten');
  await d.locator('.menue-klein summary').click();
  pruef(await d.locator('.menue-klein .menue-mit-symbol svg').count() === 9, 'kleines Menü „Mehr“ mit gleichen Symbolen (inkl. Hilfe)');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
