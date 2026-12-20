// Startseiten-Video „Prepped in 28 Sekunden“ (components/oeffentlich/StartVideo.tsx, Abschnitt #video in app/Landing.tsx)
// 1 Desktop ohne Login: Abschnitt #video mit h2, <video> stumm/Schleife/playsInline, Video und Standbild ohne Login
//   erreichbar (200, video/mp4 bzw. image/webp – nicht zum Login umgeleitet), Video spielt nach Scrollen
// 2 Weniger Bewegung (Gerät): spielt nicht von selbst, Knopf „Video abspielen“ startet es
// 3 Handy 390: Video passt in die Breite (kein waagrechtes Scrollen), Seitenverhältnis 16:9
// 4 Englisch: /en hat den Abschnitt auch
// Keine Fehler in der Browser-Konsole.
const { chromium } = require('playwright');
const B = process.env.PREPPED_URL || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };

(async () => {
  const b = await chromium.launch();
  const fehler = [];
  const seite = async (opt = {}) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opt });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push(m.text()); });
    return p;
  };
  try {
    console.log('1 Desktop');
    let p = await seite();
    await p.goto(B + '/');
    const v = p.locator('#video video');
    pruef(await p.locator('#video h2').count() === 1, 'Abschnitt #video mit Überschrift');
    pruef(await v.count() === 1, 'ein <video>');
    const a = await v.evaluate((e) => ({ muted: e.muted, loop: e.loop, inline: e.playsInline, src: e.getAttribute('src'), poster: e.getAttribute('poster'), label: e.getAttribute('aria-label') }));
    pruef(a.muted && a.loop && a.inline, 'stumm, Schleife, playsInline');
    pruef(!!a.label, 'hat aria-label');
    const rv = await p.request.get(B + a.src, { maxRedirects: 0 });
    pruef(rv.status() === 200 && (rv.headers()['content-type'] || '').includes('video/mp4'), `Video ohne Login erreichbar (${rv.status()})`);
    const rb = await p.request.get(B + a.poster, { maxRedirects: 0 });
    pruef(rb.status() === 200 && (rb.headers()['content-type'] || '').includes('image/webp'), `Standbild ohne Login erreichbar (${rb.status()})`);
    await v.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => { const e = document.querySelector('#video video'); return e && !e.paused && e.currentTime > 0.2; }, null, { timeout: 15000 }).then(() => pruef(true, 'spielt nach Scrollen'), () => pruef(false, 'spielt nach Scrollen'));
    await p.context().close();

    console.log('2 Weniger Bewegung');
    p = await seite({ reducedMotion: 'reduce' });
    await p.goto(B + '/');
    await p.locator('#video video').scrollIntoViewIfNeeded();
    await p.waitForTimeout(1500);
    pruef(await p.locator('#video video').evaluate((e) => e.paused), 'spielt nicht von selbst');
    const k = p.getByRole('button', { name: /Video abspielen/ });
    pruef(await k.count() === 1, 'Knopf „Video abspielen“');
    await k.click();
    await p.waitForFunction(() => !document.querySelector('#video video').paused, null, { timeout: 15000 }).then(() => pruef(true, 'Knopf startet das Video'), () => pruef(false, 'Knopf startet das Video'));
    await p.context().close();

    console.log('3 Handy');
    p = await seite({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.goto(B + '/');
    const box = await p.locator('#video video').boundingBox();
    pruef(box && box.x >= 0 && box.x + box.width <= 390 && Math.abs(box.width / box.height - 16 / 9) < 0.05, `Video passt in die Breite, 16:9 (${box && Math.round(box.width)}×${box && Math.round(box.height)})`);
    pruef(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'kein waagrechtes Scrollen');
    await p.context().close();

    console.log('4 Englisch');
    p = await seite();
    await p.goto(B + '/en');
    pruef(await p.locator('#video video').count() === 1 && (await p.locator('#video h2').innerText()).includes('Prepped in 28 seconds'), '/en hat den Abschnitt');
    await p.context().close();
  } catch (e) {
    fail++; console.log('  ✗ Abbruch:', e.message);
  }
  pruef(fehler.length === 0, 'keine Fehler in der Konsole' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
