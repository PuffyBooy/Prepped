// Suchmaschinen: robots.txt und sitemap.xml ohne Login, öffentliche Seiten mit canonical/Open Graph und „index“,
// Login & Co. „noindex, follow“, Vorschaubild lädt ohne Login, JSON-LD (mit FAQ und Nonce) auf der Startseite;
// private Seiten leiten weiter zum Login; gesperrte Adressen (sacrecoeur., test.) bekommen Disallow: / und X-Robots-Tag
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, request } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const B = 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const meta = (p, sel) => p.locator(sel).first().getAttribute('content').catch(() => null);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const b = await chromium.launch();
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  try {
    console.log('1 robots.txt und sitemap.xml ohne Login');
    const rob = await r.get('/robots.txt');
    const robText = await rob.text();
    pruef(rob.status() === 200 && /text\/plain/.test(rob.headers()['content-type']), `robots.txt: 200, Text (${rob.status()})`);
    pruef(/Disallow: \/api\//.test(robText) && /Disallow: \/admin/.test(robText) && /Allow: \/\n/.test(robText), 'erlaubt alles außer /api/ und /admin');
    pruef(robText.includes(`Sitemap: ${B}/sitemap.xml`), 'verweist auf die Sitemap');
    pruef(!/Disallow: \/login|Disallow: \/registrieren/.test(robText), 'Login nicht gesperrt (sonst sähe Google das „noindex“ nicht)');
    pruef(!rob.headers()['x-robots-tag'], 'normale Adresse: kein X-Robots-Tag');
    const sm = await r.get('/sitemap.xml');
    const smText = await sm.text();
    pruef(sm.status() === 200 && /xml/.test(sm.headers()['content-type']), `sitemap.xml: 200, XML (${sm.status()})`);
    for (const pfad of ['/demo', '/demo/rundgang', '/hilfe', '/datenschutz', '/impressum', '/preise', '/funktionen', '/so-funktionierts', '/fuer-schulen', '/faq', '/schulen', '/kontakt', '/presse', '/ratgeber']) pruef(smText.includes(`<loc>${B}${pfad}</loc>`), `Sitemap enthält ${pfad}`);
    pruef(smText.includes(`<loc>${B}</loc>`) && !/\/login|\/admin|\/konto/.test(smText), 'Startseite drin, private Seiten nicht');

    console.log('2 Startseite ohne Login: Titel, canonical, Open Graph, JSON-LD');
    const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const p = await c.newPage();
    const fehler = [];
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    const start = await p.goto(B + '/');
    pruef(/Schularbeit/.test(await p.title()) && /Matura/.test(await p.title()), `Titel mit Suchbegriffen („${await p.title()}“)`);
    const beschreibung = await meta(p, 'meta[name=description]');
    pruef(beschreibung && beschreibung.length <= 160 && /Lernseite/.test(beschreibung) && /KI-Tutor/.test(beschreibung), `Beschreibung ≤ 160 Zeichen (${beschreibung?.length})`);
    pruef((await meta(p, 'meta[name=robots]')) === 'index, follow', 'index, follow');
    pruef((await p.locator('link[rel=canonical]').getAttribute('href')) === B, 'canonical = Startseite');
    pruef((await meta(p, 'meta[property="og:site_name"]')) === 'Prepped' && (await meta(p, 'meta[property="og:locale"]')) === 'de_AT', 'og:site_name, og:locale');
    pruef((await meta(p, 'meta[name="twitter:card"]')) === 'summary_large_image', 'twitter:card summary_large_image');
    const ogBild = await meta(p, 'meta[property="og:image"]');
    pruef(ogBild && ogBild.startsWith(B + '/opengraph-image'), `og:image absolut (${ogBild})`);
    pruef(!start.headers()['x-robots-tag'], 'kein X-Robots-Tag');
    // Vorschaubild ohne Login und ohne Cookies
    const bild = await r.get(ogBild.replace(B, ''));
    const bytes = await bild.body();
    pruef(bild.status() === 200 && bild.headers()['content-type'] === 'image/png' && bytes.subarray(1, 4).toString() === 'PNG', `Vorschaubild lädt als PNG (${bild.status()}, ${bild.headers()['content-type']}, ${Math.round(bytes.length / 1024)} KB)`);
    pruef(bytes.readUInt32BE(16) === 1200 && bytes.readUInt32BE(20) === 630, `1200 × 630 (${bytes.readUInt32BE(16)} × ${bytes.readUInt32BE(20)})`);
    const twBild = await meta(p, 'meta[name="twitter:image"]');
    pruef(twBild && (await r.get(twBild.replace(B, ''))).status() === 200, `twitter:image lädt (${twBild})`);
    // JSON-LD
    const ld = p.locator('script[type="application/ld+json"]');
    pruef((await ld.count()) === 1, 'genau ein JSON-LD-Block');
    let daten = null;
    try { daten = JSON.parse(await ld.textContent()); } catch {}
    const typen = (daten?.['@graph'] || []).map((x) => x['@type']);
    pruef(daten?.['@context'] === 'https://schema.org' && ['Organization', 'WebSite', 'WebApplication', 'FAQPage'].every((t) => typen.includes(t)), `JSON-LD lesbar: ${typen.join(', ')}`);
    const faq = daten?.['@graph']?.find((x) => x['@type'] === 'FAQPage');
    const fragenSeite = await p.locator('#faq summary').allInnerTexts();
    pruef(faq && faq.mainEntity.length === fragenSeite.length && faq.mainEntity.every((q, i) => q.name === fragenSeite[i] && q.acceptedAnswer.text.length > 10), `FAQ = Fragen auf der Seite (${fragenSeite.length})`);
    const app = daten?.['@graph']?.find((x) => x['@type'] === 'WebApplication');
    pruef(app?.applicationCategory === 'EducationalApplication' && !app.offers, 'Lernplattform ohne erfundenen Preis');
    pruef(daten?.['@graph']?.find((x) => x['@type'] === 'Organization')?.logo?.url === B + '/icon-512.png', 'Logo absolut');
    pruef(daten?.['@graph']?.find((x) => x['@type'] === 'Organization')?.sameAs?.includes('https://www.linkedin.com/company/prepped-at/'), 'Organisation mit LinkedIn (sameAs)');
    // Nonce: im rohen HTML gleich wie in der CSP der Antwort
    const roh = await r.get('/');
    const html = await roh.text();
    const nonce = /'nonce-([^']+)'/.exec(roh.headers()['content-security-policy'] || '')?.[1];
    pruef(nonce && html.includes(`<script type="application/ld+json" nonce="${nonce}">`), 'JSON-LD trägt den Nonce der Anfrage');
    pruef((await (await r.get('/icon-512.png')).body()).length > 1000, 'Logo-Datei lädt ohne Login');
    // Favicon fürs Google-Suchergebnis: PNG in einem Vielfachen von 48 px, ohne Login abrufbar
    const fav = await p.locator('link[rel=icon][type="image/png"]').first();
    const favHref = await fav.getAttribute('href').catch(() => null);
    const favAntwort = favHref ? await r.get(favHref.replace(B, '')) : null;
    pruef(favAntwort?.status() === 200 && (await fav.getAttribute('sizes')) === '96x96' && favAntwort.headers()['content-type'] === 'image/png', `Favicon-PNG 96 px ohne Login (${favHref}, ${favAntwort?.status()})`);
    await p.screenshot({ path: S + 'p65-start.png' });
    const og = await c.newPage();
    await og.goto(ogBild);
    await og.screenshot({ path: S + 'p65-vorschaubild.png' });
    pruef(fehler.length === 0, `keine Fehler im Browser (${fehler.join(' | ')})`);

    console.log('3 Öffentliche Seiten: index, eigener Titel, canonical');
    for (const [pfad, titel] of [['/hilfe', 'Hilfe · Prepped'], ['/datenschutz', 'Datenschutz · Prepped'], ['/impressum', 'Impressum · Prepped'], ['/demo', 'Demo: Prepped ohne Anmeldung ausprobieren · Prepped'], ['/demo/rundgang', 'Rundgang durch Prepped · Prepped']]) {
      await p.goto(B + pfad);
      const rob2 = await meta(p, 'meta[name=robots]');
      const besch = await meta(p, 'meta[name=description]');
      pruef(rob2 === 'index, follow' && (await p.title()) === titel && (await p.locator('link[rel=canonical]').getAttribute('href')) === B + pfad && besch && besch.length <= 160 && (await meta(p, 'meta[property="og:url"]')) === B + pfad,
        `${pfad}: „${await p.title()}“, ${rob2}, canonical`);
    }

    console.log('4 Login & Co.: noindex, follow – private Seiten zum Login');
    for (const pfad of ['/login', '/registrieren', '/passwort-vergessen']) {
      await p.goto(B + pfad);
      pruef((await meta(p, 'meta[name=robots]')) === 'noindex, follow', `${pfad}: noindex, follow`);
    }
    for (const pfad of ['/admin', '/konto', '/tutor']) {
      const w = await r.get(pfad);
      pruef(w.status() === 307 && /^\/login/.test(new URL(w.headers().location, B).pathname), `${pfad} → Login (${w.status()})`);
    }
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    pruef((await meta(a, 'meta[name=robots]')) === 'noindex, nofollow' && (await a.locator('link[rel=canonical]').count()) === 0 && (await a.locator('script[type="application/ld+json"]').count()) === 0, 'eingeloggt: „Heute“ ist noindex, ohne canonical und JSON-LD');
    await a.goto(B + '/hilfe');
    pruef((await meta(a, 'meta[name=robots]')) === 'index, follow', 'Hilfe bleibt auch eingeloggt dieselbe öffentliche Seite');

    console.log('5 Gesperrte Adressen (Schul-Installation, Testsystem)');
    // so wie Caddy/nginx weiterreichen (ohne „https“ leitet proxy.ts auf https um)
    for (const host of ['sacrecoeur.localhost:3000', 'test.localhost:3000', 'test-sc.localhost']) {
      const g = await request.newContext({ baseURL: B, maxRedirects: 0, extraHTTPHeaders: { 'X-Forwarded-Host': host, 'X-Forwarded-Proto': 'https' } });
      const t = await (await g.get('/robots.txt')).text();
      pruef(/Disallow: \/\s*$/.test(t) && !/Allow: \/\n|Sitemap:/.test(t), `${host}: robots.txt sperrt alles (${JSON.stringify(t.trim())})`);
      const s = await g.get('/');
      pruef(s.status() === 200 && s.headers()['x-robots-tag'] === 'noindex, nofollow', `${host}: Startseite mit X-Robots-Tag (${s.headers()['x-robots-tag']})`);
      const l = await g.get('/admin');
      pruef(l.status() === 307 && l.headers()['x-robots-tag'] === 'noindex, nofollow', `${host}: auch die Weiterleitung zum Login`);
      pruef(!(await (await g.get('/sitemap.xml')).text()).includes('<loc>'), `${host}: Sitemap leer`);
      await g.dispose();
    }
    // nur am Anfang der Adresse (prepped.at/… mit „test“ irgendwo bleibt normal)
    const n = await request.newContext({ baseURL: B, maxRedirects: 0, extraHTTPHeaders: { 'X-Forwarded-Host': 'mein-test.localhost', 'X-Forwarded-Proto': 'https' } });
    pruef(!(await n.get('/')).headers()['x-robots-tag'] && /Sitemap:/.test(await (await n.get('/robots.txt')).text()), 'andere Adresse („mein-test.…“) bleibt normal');
    await n.dispose();
    pruef(a.__fehler.length === 0, 'keine Fehler im Browser (eingeloggt)');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    await r.dispose();
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
