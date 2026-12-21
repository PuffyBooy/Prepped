// Mehrsprachigkeit Etappe 1 (lib/sprache.ts, proxy.ts): englische öffentliche Seiten unter /en
// 1 Alle übersetzten Seiten unter /en ohne Login: 200, <html lang="en">, englischer Titel, canonical auf /en/…, hreflang de-AT/en/x-default
// 2 Deutsche Seiten bleiben deutsch (lang="de") und bekommen hreflang auf die englische Fassung
// 3 /en/… ohne Übersetzung (z. B. /en/login) → deutsche Seite; unbekannter englischer Ratgeber → 404
// 4 Gemerkte Sprache (Cookie prepped_sprache): /preise → /en/pricing, /en → / (nur ohne Login); Ratgeber-Artikel ohne Gegenstück bleiben
// 5 Header x-prepped-sprache vom Browser wird ignoriert
// 6 Sprach-Hinweis: englischer Browser auf deutscher Seite sieht „Read in English“, Klick merkt die Wahl; deutscher Browser sieht nichts
// 7 Sitemap enthält englische Seiten mit hreflang; Fußzeile mit Sprach-Umschalter; keine Fehler in der Browser-Konsole
const { chromium, request } = require('playwright');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const SEITEN = [
  ['/en', '/'], ['/en/features', '/funktionen'], ['/en/how-it-works', '/so-funktionierts'], ['/en/pricing', '/preise'],
  ['/en/for-schools', '/fuer-schulen'], ['/en/faq', '/faq'], ['/en/contact', '/kontakt'], ['/en/guides', '/ratgeber'],
  ['/en/privacy', '/datenschutz'], ['/en/terms', '/nutzungsbedingungen'], ['/en/imprint', '/impressum'],
];

(async () => {
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 + 2 Englische und deutsche Fassungen');
    for (const [en, de] of SEITEN) {
      const a = await r.get(en);
      const html = await a.text();
      pruef(a.status() === 200 && /<html lang="en"/.test(html), `${en}: 200, lang=en (${a.status()})`);
      pruef(html.includes(`<link rel="canonical" href="${B}${en}"/>`), `${en}: canonical`);
      const deUrl = B + (de === '/' ? '' : de);
      pruef(html.includes(`hrefLang="de-AT" href="${deUrl}"`) && html.includes(`hrefLang="x-default" href="${deUrl}"`), `${en}: hreflang de-AT + x-default → ${de}`);
      pruef(!/Kostenlos starten|Datenschutzerklärung<\/h1>/.test(html.replace(/<main[\s\S]*<\/main>/, '')) || en === '/en/privacy', `${en}: Kopf/Fuß englisch`);
      // Deutsch /faq leitet auf /hilfe#fragen (FAQ und Hilfe sind eine Seite), nur /en/faq bleibt eigen
      if (de === '/faq') continue;
      const d = await r.get(de);
      const dhtml = await d.text();
      pruef(d.status() === 200 && /<html lang="de"/.test(dhtml) && dhtml.includes(`hrefLang="en" href="${B}${en}"`), `${de}: deutsch mit hreflang en`);
    }
    const art = await (await r.get('/en/guides/exam-anxiety')).text();
    pruef(/<html lang="en"/.test(art) && art.includes(`hrefLang="de-AT" href="${B}/ratgeber/pruefungsangst"`), 'englischer Artikel mit deutschem Gegenstück');
    const ohne = await (await r.get('/en/guides/spaced-repetition')).text();
    pruef(/<html lang="en"/.test(ohne) && !ohne.includes('hrefLang="de-AT"'), 'Artikel ohne Gegenstück: kein hreflang');

    console.log('3 Seiten ohne Übersetzung');
    let a = await r.get('/en/login');
    pruef(a.status() === 307 && a.headers().location.endsWith('/login'), `/en/login → /login (${a.status()} ${a.headers().location})`);
    a = await r.get('/en/guides/gibt-es-nicht');
    pruef(a.status() === 404, `unbekannter Ratgeber → 404 (${a.status()})`);
    a = await r.get('/en/guides/zentralmatura-mathematik');
    pruef(a.status() === 404, `deutscher Artikel unter /en → 404 (${a.status()})`);

    console.log('4 Gemerkte Sprache');
    a = await r.get('/preise', { headers: { cookie: 'prepped_sprache=en' } });
    pruef(a.status() === 307 && a.headers().location.endsWith('/en/pricing'), `Cookie en: /preise → /en/pricing (${a.headers().location})`);
    a = await r.get('/en', { headers: { cookie: 'prepped_sprache=de' } });
    pruef(a.status() === 307 && new URL(a.headers().location, B).pathname === '/', `Cookie de: /en → / (${a.headers().location})`);
    a = await r.get('/ratgeber/zentralmatura-mathematik', { headers: { cookie: 'prepped_sprache=en' } });
    pruef(a.status() === 200, `Cookie en: deutscher Artikel ohne Gegenstück bleibt (${a.status()})`);

    console.log('5 Header vom Browser');
    a = await r.get('/preise', { headers: { 'x-prepped-sprache': 'en' } });
    pruef(/<html lang="de"/.test(await a.text()), 'x-prepped-sprache vom Browser ignoriert');

    console.log('6 Sprach-Hinweis');
    const c = await b.newContext({ locale: 'en-US', viewport: { width: 1280, height: 900 } });
    await c.addCookies([{ name: 'prepped_cookies', value: '2.s0.c0', url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    await p.goto(B + '/preise');
    const hinweis = p.locator('.o-sprach-hinweis');
    await hinweis.waitFor({ timeout: 10000 }).catch(() => {});
    pruef(await hinweis.isVisible(), 'englischer Browser: Hinweis sichtbar');
    await hinweis.getByRole('link', { name: 'Read in English' }).click();
    await p.waitForURL(/\/en\/pricing$/);
    pruef(/\/en\/pricing$/.test(p.url()) && (await p.locator('html').getAttribute('lang')) === 'en', 'Klick → /en/pricing');
    pruef((await c.cookies()).some((k) => k.name === 'prepped_sprache' && k.value === 'en'), 'Wahl gemerkt (Cookie)');
    pruef((await p.locator('.o-sprach-hinweis').count()) === 0, 'danach kein Hinweis mehr');
    await p.goto(B + '/preise');
    pruef(/\/en\/pricing$/.test(p.url()), 'deutsche Seite → automatisch englisch');
    const sw = p.locator('.o-sprach-wahl a[hreflang="de"]');
    pruef((await sw.getAttribute('href')) === '/preise', 'Umschalter in der Fußzeile → /preise');
    await sw.click();
    await p.waitForURL(/\/preise$/);
    pruef(/\/preise$/.test(p.url()) && (await p.locator('html').getAttribute('lang')) === 'de', 'Umschalter → Deutsch und gemerkt');
    await c.close();
    const c2 = await b.newContext({ locale: 'de-AT' });
    const p2 = await c2.newPage();
    await p2.goto(B + '/preise');
    await p2.waitForTimeout(1000);
    pruef((await p2.locator('.o-sprach-hinweis').count()) === 0, 'deutscher Browser: kein Hinweis');
    await c2.close();

    console.log('7 Sitemap');
    const sm = await (await r.get('/sitemap.xml')).text();
    pruef(sm.includes(`<loc>${B}/en/pricing</loc>`) && sm.includes(`<loc>${B}/en/guides/active-recall</loc>`), 'Sitemap mit englischen Seiten und Artikeln');
    pruef(/hreflang="en" href="[^"]*\/en\/pricing"/.test(sm), 'Sitemap mit hreflang');
    pruef(fehler.length === 0, `keine Konsolenfehler (${fehler.join(' | ')})`);
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
