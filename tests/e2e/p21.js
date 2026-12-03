const { chromium, devices } = require('playwright');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
async function login(b, n, pw, dev = 'iPhone 13') { const ctx = await b.newContext({ ...devices[dev] }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
// markiert: Link mit aria-current oder Menü-Knopf mit „hier“ (die Seite liegt in seinem Blatt)
const aktiv = (p) => p.locator('.unten-leiste a[aria-current="page"] .unten-text, .unten-leiste button.hier .unten-text').allTextContents();
const einzeilig = (p) => p.evaluate(() => [...document.querySelectorAll('.unten-text')].every(t => t.getBoundingClientRect().height < 20 && t.scrollWidth <= t.clientWidth + 1));

(async () => {
  const b = await chromium.launch();

  console.log('1 Lehrkraft: Leiste');
  for (const dev of ['iPhone SE', 'iPhone 13']) {
    const l = await login(b, 'lehrerin', 'lehrerin1234', dev);
    pruef(await einzeilig(l), dev + ': alle Beschriftungen einzeilig, nichts abgeschnitten');
    await l.goto(B + '/unterricht/stoff');
    pruef((await aktiv(l)).join() === 'Baukasten', dev + ': bei Stoff nur „Baukasten“ markiert (nicht auch „Unterricht“): ' + (await aktiv(l)));
    await l.goto(B + '/unterricht/kurs/2');
    pruef((await aktiv(l)).join() === 'Unterricht', dev + ': Kursseite → „Unterricht“: ' + (await aktiv(l)));
    await l.goto(B + '/unterricht/material');
    pruef((await aktiv(l)).join() === 'Baukasten', dev + ': Mediathek → „Baukasten“');
    await l.goto(B + '/unterricht/texte');
    pruef((await aktiv(l)).join() === 'Abgaben', dev + ': Texte → „Abgaben“');
    await l.context().close();
  }

  console.log('2 Blatt „Lernen“');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  pruef(await einzeilig(s), 'Schüler: alle Beschriftungen einzeilig');
  const knopf = s.locator('.unten-leiste [data-menue="lernen"]');
  await knopf.click();
  const blatt = s.locator('.unten-blatt');
  pruef(await blatt.isVisible() && (await blatt.getAttribute('aria-modal')) === 'true' && (await knopf.getAttribute('aria-expanded')) === 'true', 'öffnet als Dialog, Knopf aria-expanded');
  pruef(await s.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Schließen', 'Fokus auf „Schließen“');
  pruef(await s.evaluate(() => document.documentElement.style.overflow) === 'hidden', 'Seite dahinter scrollt nicht');
  const t = await blatt.innerText();
  pruef(['Alle Fächer', 'Prüfungen', 'Abgaben', 'Fehlerheft', 'Matura', 'Formelsammlung', 'Merkzettel'].every(x => t.includes(x)), 'Inhalt: ' + t.replace(/\s+/g, ' '));
  await s.keyboard.press('Escape');
  pruef(await blatt.count() === 0 && await s.evaluate(() => document.documentElement.style.overflow) === '', 'Esc schließt, Scrollen wieder frei');
  pruef(await s.evaluate(() => document.activeElement?.getAttribute('data-menue')) === 'lernen', 'Fokus zurück auf „Lernen“');
  await knopf.click();
  await s.mouse.click(200, 60);
  pruef(await blatt.count() === 0, 'Tippen daneben schließt');
  await knopf.click();
  await s.locator('.blatt-zu').click();
  pruef(await blatt.count() === 0, '× schließt');
  await knopf.click();
  const kopf = await s.locator('.blatt-kopf').boundingBox();
  const cdp = await s.context().newCDPSession(s);
  const tp = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: kopf.x + 60, y }] });
  await tp('touchStart', kopf.y + 20); for (let y = 40; y <= 180; y += 35) await tp('touchMove', kopf.y + y); await tp('touchEnd');
  await s.waitForTimeout(300);
  pruef(await blatt.count() === 0, 'nach unten wischen schließt');
  await s.locator('.kopf [data-menue="konto"] > button').click();
  await s.getByRole('radio', { name: 'Dunkel' }).click();
  pruef(await s.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark', 'Darstellung im Konto-Menü umschalten');
  await s.screenshot({ path: S + 'p21-dunkel-konto.png' });
  await s.getByRole('radio', { name: 'Automatisch' }).click();
  const konto = await s.locator('.kopf [data-menue="konto"] .menue-liste').innerText();
  pruef(['Mein Konto', 'Meine Chats', 'Merkzettel', 'Mitgliedschaft', 'Einstellungen', 'Hilfe', 'Abmelden'].every(x => konto.includes(x)), 'Konto-Menü: ' + konto.replace(/\s+/g, ' '));
  await s.keyboard.press('Escape');
  await knopf.click();
  await s.locator('.blatt-kachel', { hasText: 'Merkzettel' }).click(); await s.waitForURL(/merkzettel/);
  pruef(await blatt.count() === 0 && (await aktiv(s)).join() === 'Lernen', 'Kachel öffnet Seite, Blatt zu, „Lernen“ markiert');
  await s.goto(B + '/mathematik');
  pruef((await aktiv(s)).join() === 'Lernen', 'Fach-Seite → „Lernen“ markiert');
  await s.goto(B + '/mitschriften');
  pruef((await aktiv(s)).join() === 'Hochladen', '„+“ führt zu Mitschriften und ist dort markiert');
  pruef(!(await s.locator('.kopf button[aria-label^="Farbmodus"]').isVisible()), 'Hell/Dunkel oben am Handy weg (steht im Konto-Menü)');

  console.log('3 Admin');
  const a = await login(b, 'admin', 'testtest1234', 'iPhone SE');
  await a.locator('.unten-leiste [data-menue="admin"]').click();
  const kacheln = (await a.locator('.unten-blatt .blatt-kachel').allTextContents()).map((x) => x.trim());
  pruef(kacheln.join() === 'Übersicht,Schulen,Personen,Pläne,Postfach,KI,Inhalte,Medien,Server,System', 'Blatt „Admin“: ' + kacheln.join(' · '));
  await a.locator('.blatt-kachel', { hasText: 'Schulen' }).click(); await a.waitForURL(/\/admin\/schulen$/);
  pruef((await aktiv(a)).join() === 'Admin', 'Admin-Seite → „Admin“ markiert');
  pruef(await a.evaluate(() => document.documentElement.scrollWidth) <= 375, 'nichts ragt seitlich hinaus');

  console.log('4 Desktop');
  const d = await (await b.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
  await d.context().addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  await d.goto(B + '/login'); await d.fill('#benutzername', 'lehrerin'); await d.click('#mit-passwort'); await d.fill('#passwort', 'lehrerin1234'); await d.click('button[type=submit]'); await d.waitForURL(B + '/');
  pruef(await d.locator('.unten-leiste').isHidden(), 'keine Leiste unten');
  await d.locator('.kopf [data-menue="stoff"] > button').click();
  pruef(await d.locator('.kopf [data-menue="stoff"] .menue-mit-symbol svg').count() === 6, 'Menü „Stoff“ mit gleichen Symbolen wie am Handy');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
