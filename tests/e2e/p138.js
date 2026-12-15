// Ratgeber (öffentlich, für Google und KI-Suche): app/ratgeber, Inhalte aus lib/ratgeber
// 1 Übersicht /ratgeber ohne Login: 200, index/follow, canonical, Titel, Themen-Gruppen mit allen Artikeln,
//   JSON-LD CollectionPage + BreadcrumbList, Link „Ratgeber“ in der Fußzeile
// 2 Artikel /ratgeber/schularbeit-vorbereiten ohne Login: 200, Titel, Beschreibung, canonical, Open Graph, Brotkrumen,
//   Kurzantwort, Inhaltsverzeichnis mit funktionierenden Ankern, **fett** als <strong>, Fragen aufklappbar, Quellen mit
//   rel=noopener, Weiterlesen; JSON-LD Article + BreadcrumbList + FAQPage (Fragen = Fragen auf der Seite) mit Nonce
// 3 Fach-Seite /ratgeber/mathematik: 200, Etikett „Mathematik“, Handy-Breite ohne waagrechtes Scrollen, dunkel
// 4 Sitemap enthält Übersicht und alle Artikel (mit lastmod); unbekannter Artikel → 404 („Seite nicht gefunden“)
// 5 /llms.txt (für KI-Suchen) ohne Login, mit allen Artikeln, ohne private Seiten; auf gesperrten Adressen 404
// 6 Kästen „So geht's in Prepped“: an der richtigen Stelle im Text, Bild lädt ohne Login (200, image/webp, Größe stimmt),
//   lazy, Knöpfe → /registrieren bzw. /demo; Demo aus → Demo-Knopf wird „Kostenlos ausprobieren“ → /registrieren; Handy ohne waagrechtes Scrollen
// Keine Fehler in der Browser-Konsole.
const { chromium, request } = require('playwright');
const { execSync } = require('child_process');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const sql = (q) => execSync(`psql "${DB}" -Atqc "${q.replace(/"/g, '\\"')}"`).toString().trim();
const path = require('path');
const B = 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const meta = (p, sel) => p.locator(sel).first().getAttribute('content').catch(() => null);
const SLUGS = ['schularbeit-vorbereiten', 'zentralmatura-mathematik', 'matura-lernplan', 'lernkarten-lernen', 'vokabeln-lernen', 'pruefungsangst', 'aus-mitschrift-lernen', 'ki-zum-lernen',
  'matura-2027-aenderungen', 'kompensationspruefung', 'muendliche-matura', 'deutsch-matura-textsorten', 'matura-englisch-writing', 'notenschluessel-schularbeit', 'nachpruefung-lernen', 'nachhilfe-kosten',
  'mathematik', 'englisch', 'deutsch', 'latein', 'franzoesisch', 'biologie'];
const ldLesen = async (p) => {
  const bloecke = await p.locator('script[type="application/ld+json"]').allTextContents();
  const graph = [];
  for (const t of bloecke) { try { graph.push(...(JSON.parse(t)['@graph'] || [])); } catch { graph.push({ '@type': 'KAPUTT' }); } }
  return graph;
};

(async () => {
  const b = await chromium.launch();
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  const fehler = [];
  const seite = async (breite = 1280, hoehe = 900, modus = 'light') => {
    const c = await b.newContext({ viewport: { width: breite, height: hoehe }, colorScheme: modus });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, { name: 'farbmodus', value: modus, url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    return p;
  };
  try {
    console.log('1 Übersicht /ratgeber ohne Login');
    const p = await seite();
    const u = await p.goto(B + '/ratgeber');
    pruef(u.status() === 200 && !/\/login/.test(p.url()), `200 ohne Login (${u.status()}, ${p.url()})`);
    pruef((await p.title()) === 'Ratgeber: Schularbeit, Matura und Lernen · Prepped', `Titel („${await p.title()}“)`);
    pruef((await meta(p, 'meta[name=robots]')) === 'index, follow', 'index, follow');
    pruef((await p.locator('link[rel=canonical]').getAttribute('href')) === B + '/ratgeber', 'canonical = /ratgeber');
    const besch = await meta(p, 'meta[name=description]');
    pruef(besch && besch.length >= 120 && besch.length <= 160, `Beschreibung 120–160 Zeichen (${besch?.length})`);
    pruef((await p.locator('h1').count()) === 1, 'genau eine h1');
    const gruppenTitel = await p.locator('.o-rg-gruppe h2').allInnerTexts();
    pruef(['Matura', 'Schularbeit & Tests', 'Lernmethoden', 'Eltern & Schule', 'Nach Fach'].every((g, i) => (gruppenTitel[i] || '').includes(g)), `Themen-Gruppen in Reihenfolge (${gruppenTitel.join(' | ')})`);
    const links = await p.locator('.o-rg-karte').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(SLUGS.every((s) => links.includes('/ratgeber/' + s)) && links.length === SLUGS.length, `alle ${SLUGS.length} Artikel verlinkt (${links.length})`);
    pruef((await p.locator('#nach-fach .o-rg-karte').count()) === 6, 'sechs Fach-Seiten in „Nach Fach“');
    let graph = await ldLesen(p);
    let typen = graph.map((x) => x['@type']);
    pruef(['CollectionPage', 'BreadcrumbList'].every((t) => typen.includes(t)) && !typen.includes('KAPUTT'), `JSON-LD lesbar: ${typen.join(', ')}`);
    pruef(graph.find((x) => x['@type'] === 'CollectionPage')?.mainEntity?.itemListElement?.length === SLUGS.length, 'CollectionPage listet alle Artikel');
    pruef((await p.locator('footer .o-fuss-spalten a[href="/ratgeber"]').count()) === 1, 'Fußzeile verlinkt den Ratgeber');
    await p.screenshot({ path: S + 'p138-uebersicht.png', fullPage: true });

    console.log('2 Artikel /ratgeber/schularbeit-vorbereiten ohne Login');
    const a = await p.goto(B + '/ratgeber/schularbeit-vorbereiten');
    pruef(a.status() === 200 && !a.headers()['x-robots-tag'], `200, kein X-Robots-Tag (${a.status()})`);
    pruef((await p.title()) === 'Schularbeit vorbereiten: Lernplan für 7 bis 10 Tage · Prepped', `Titel („${await p.title()}“)`);
    pruef((await meta(p, 'meta[name=robots]')) === 'index, follow', 'index, follow');
    pruef((await p.locator('link[rel=canonical]').getAttribute('href')) === B + '/ratgeber/schularbeit-vorbereiten', 'canonical');
    pruef((await meta(p, 'meta[property="og:url"]')) === B + '/ratgeber/schularbeit-vorbereiten' && (await meta(p, 'meta[property="og:image"]'))?.startsWith(B + '/opengraph-image'), 'og:url und og:image');
    const besch2 = await meta(p, 'meta[name=description]');
    pruef(besch2 && besch2.startsWith('Schularbeit in einer Woche?') && besch2.length <= 160, `Beschreibung aus dem Artikel (${besch2?.length})`);
    pruef((await p.locator('h1').innerText()).startsWith('Schularbeit vorbereiten:') && (await p.locator('h1').count()) === 1, 'h1');
    const pfad = await p.locator('.o-pfad').innerText();
    pruef(/Prepped\s*›\s*Ratgeber\s*›\s*Schularbeit vorbereiten/.test(pfad), `Brotkrumen („${pfad.replace(/\s+/g, ' ')}“)`);
    pruef(/Aktualisiert am 11\. Dezember 2026/.test(await p.locator('.o-rg-meta').innerText()) && (await p.locator('.o-rg-meta time').getAttribute('datetime')) === '2026-12-11', 'Aktualisiert am 11. Dezember 2026');
    pruef((await p.locator('.o-rg-kurz').innerText()).includes('Fang 7 bis 10 Tage vorher an.'), 'Kurzantwort oben');
    const inhalt = await p.locator('.o-rg-inhalt a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const anker = await p.locator('.o-rg-text > section[id]').evaluateAll((ss) => ss.map((s) => '#' + s.id));
    pruef(inhalt.length >= 4 && inhalt.every((h) => anker.includes(h)), `Inhaltsverzeichnis: ${inhalt.length} Einträge, alle Anker da`);
    pruef((await p.locator('.o-rg-text h2').count()) >= 6, 'Abschnitte mit h2');
    pruef((await p.locator('.o-rg-text ol li').count()) === 3 && (await p.locator('.o-rg-text ul li').count()) >= 8, 'Listen (nummeriert und Aufzählung)');
    pruef(!(await p.locator('main').innerText()).includes('**'), 'keine Sternchen im Text');
    const fragen = p.locator('#fragen details');
    pruef((await fragen.count()) === 5 && (await fragen.first().getAttribute('open')) === null, 'fünf Fragen, zugeklappt');
    await fragen.first().locator('summary').click();
    pruef(await fragen.first().locator('p').isVisible(), 'Frage klappt auf');
    pruef((await p.locator('.o-rg-prepped a[href="/registrieren"]').innerText()).includes('Kostenlos starten'), '„So hilft dir Prepped“ mit „Kostenlos starten“');
    const quelle = p.locator('.o-rg-quellen a').first();
    pruef((await quelle.getAttribute('rel')) === 'noopener' && (await quelle.getAttribute('target')) === '_blank' && /^https:\/\/www\.ris\.bka\.gv\.at\//.test(await quelle.getAttribute('href')), 'Quelle extern mit rel=noopener');
    const weiter = await p.locator('.o-rg-weiter a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(weiter.length >= 2 && weiter.every((h) => /^\/ratgeber\/[a-z-]+$/.test(h)), `Weiterlesen (${weiter.join(', ')})`);
    graph = await ldLesen(p);
    typen = graph.map((x) => x['@type']);
    pruef(['Article', 'BreadcrumbList', 'FAQPage'].every((t) => typen.includes(t)) && !typen.includes('KAPUTT'), `JSON-LD lesbar: ${typen.join(', ')}`);
    const art = graph.find((x) => x['@type'] === 'Article');
    pruef(art?.headline?.startsWith('Schularbeit vorbereiten') && art.dateModified === '2026-12-11' && art.datePublished === '2026-12-11' && art.inLanguage === 'de-AT', 'Article: headline, Datum, Sprache');
    pruef(art?.author?.['@id'] === B + '/#organisation' && art?.publisher?.['@id'] === B + '/#organisation' && art.mainEntityOfPage === B + '/ratgeber/schularbeit-vorbereiten' && art.image === B + '/opengraph-image', 'Article: Autor/Herausgeber = Organisation, Seite, Bild');
    const brot = graph.find((x) => x['@type'] === 'BreadcrumbList')?.itemListElement || [];
    pruef(brot.length === 3 && brot[1].item === B + '/ratgeber' && brot[2].item === B + '/ratgeber/schularbeit-vorbereiten', 'BreadcrumbList: Prepped › Ratgeber › Artikel');
    const faq = graph.find((x) => x['@type'] === 'FAQPage');
    const fragenText = await p.locator('#fragen summary').allInnerTexts();
    pruef(faq && faq.mainEntity.length === fragenText.length && faq.mainEntity.every((q, i) => q.name === fragenText[i] && q.acceptedAnswer.text.length > 10 && !q.acceptedAnswer.text.includes('**')), `FAQPage = Fragen auf der Seite (${fragenText.length})`);
    const roh = await r.get('/ratgeber/schularbeit-vorbereiten');
    const nonce = /'nonce-([^']+)'/.exec(roh.headers()['content-security-policy'] || '')?.[1];
    pruef(nonce && (await roh.text()).includes(`<script type="application/ld+json" nonce="${nonce}">`), 'JSON-LD trägt den Nonce der Anfrage');
    await p.screenshot({ path: S + 'p138-artikel.png', fullPage: true });

    console.log('3 Fach-Seite /ratgeber/mathematik (Handy, dunkel)');
    const h = await seite(390, 844, 'dark');
    const m = await h.goto(B + '/ratgeber/mathematik');
    pruef(m.status() === 200 && (await h.title()).endsWith(' · Prepped'), `200, Titel („${await h.title()}“)`);
    pruef((await h.locator('.o-rg-kopf .o-rg-etikett').innerText()).toLowerCase() === 'mathematik', 'Etikett „Mathematik“');
    pruef((await h.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'dunkel');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'kein waagrechtes Scrollen bei 390 px');
    pruef((await h.locator('.o-rg-text strong').count()) > 0, '**fett** als <strong>');
    await h.screenshot({ path: S + 'p138-mathematik-handy.png', fullPage: true });

    console.log('4 Sitemap und unbekannter Artikel');
    const sm = await (await r.get('/sitemap.xml')).text();
    pruef(sm.includes(`<loc>${B}/ratgeber</loc>`), 'Sitemap enthält /ratgeber');
    pruef(SLUGS.every((s) => sm.includes(`<loc>${B}/ratgeber/${s}</loc>`)), 'Sitemap enthält alle Artikel');
    pruef(/<loc>http:\/\/localhost:3000\/ratgeber\/mathematik<\/loc>\s*<lastmod>2026-12-11/.test(sm), 'Artikel mit lastmod');
    const nf = await p.goto(B + '/ratgeber/gibt-es-nicht');
    pruef(nf.status() === 404 && (await p.title()) === 'Seite nicht gefunden · Prepped', `unbekannter Artikel → 404 (${nf.status()}, „${await p.title()}“)`);
    // 404 erzeugt im Browser eine Konsolenmeldung „Failed to load resource“ – die zählt nicht
    const echt = fehler.filter((f) => !/status of 404/.test(f));
    pruef(echt.length === 0, `keine Fehler im Browser (${echt.join(' | ')})`);

    console.log('5 llms.txt für KI-Suchen ohne Login, gesperrte Adressen ohne');
    const llms = await r.get('/llms.txt');
    const llmsText = await llms.text();
    pruef(llms.status() === 200 && /text\/markdown/.test(llms.headers()['content-type']), `llms.txt: 200, Markdown (${llms.status()}, ${llms.headers()['content-type']})`);
    pruef(llmsText.startsWith('# Prepped') && SLUGS.every((s) => llmsText.includes(`${B}/ratgeber/${s})`)) && llmsText.includes(`${B}/preise)`), 'llms.txt: Titel, alle Artikel, Preise');
    pruef(!/\/login|\/admin|\/konto/.test(llmsText), 'llms.txt: keine privaten Seiten');
    const llmsSc = await r.get('/llms.txt', { headers: { 'X-Forwarded-Host': 'sacrecoeur.localhost:3000', 'X-Forwarded-Proto': 'https' } });
    pruef(llmsSc.status() === 404, `llms.txt auf sacrecoeur.: 404 (${llmsSc.status()})`);

    console.log('6 Kästen „So geht\'s in Prepped“');
    await p.goto(B + '/ratgeber/schularbeit-vorbereiten');
    const kaesten = p.locator('.o-rg-zeigen');
    pruef((await kaesten.count()) === 2, `zwei Kästen (${await kaesten.count()})`);
    const k1 = kaesten.first();
    pruef((await k1.locator('.o-kicker').innerText()).toLowerCase().includes("so geht's in prepped") && (await k1.locator('h3').innerText()) === 'Termin eintragen, Checkliste kriegen', 'Etikett und Titel');
    // steht direkt nach dem Abschnitt „Tag 10 bis 8“
    pruef(await k1.evaluate((el) => el.previousElementSibling?.querySelector('h2')?.textContent === 'Tag 10 bis 8: Was kommt eigentlich?'), 'Kasten nach „Tag 10 bis 8“');
    pruef((await kaesten.nth(1).evaluate((el) => el.previousElementSibling?.querySelector('h2')?.textContent)) === 'Tag 3 bis 2: Probe-Schularbeit schreiben', 'Probetest-Kasten nach „Tag 3 bis 2“');
    pruef((await p.locator('.o-rg-kurz').innerText()).includes('Fang 7 bis 10 Tage vorher an.') && !(await p.locator('.o-rg-kurz').innerText()).includes('Prepped'), 'Kurzantwort unverändert, ohne Werbung');
    const img = k1.locator('img');
    pruef((await img.getAttribute('loading')) === 'lazy' && (await img.getAttribute('width')) === '1200' && Number(await img.getAttribute('height')) > 0 && (await img.getAttribute('alt')).length > 20, 'Bild: lazy, width/height, Alt-Text');
    pruef((await k1.locator('a.o-knopf').getAttribute('href')) === '/registrieren' && (await k1.locator('a.o-knopf').innerText()).includes('Kostenlos ausprobieren'), 'Knopf → /registrieren');
    // alle Bilder aller Artikel ohne Login: 200, WebP, Höhe wie angegeben
    const bilder = new Map();
    for (const s of SLUGS) {
      const html = await (await r.get('/ratgeber/' + s)).text();
      for (const m of html.matchAll(/<img src="(\/bilder\/ratgeber\/[a-z-]+\.webp)" width="1200" height="(\d+)"/g)) bilder.set(m[1], Number(m[2]));
    }
    pruef(bilder.size >= 8, `Bilder in den Kästen (${bilder.size})`);
    let bildOk = true;
    for (const [src, hoehe] of bilder) {
      const a = await r.get(src);
      const buf = await a.body();
      // WebP-Kopf: RIFF....WEBP, VP8X/VP8 – Höhe über den Browser prüfen ist umständlich, daher die Bildgröße aus dem Browser unten
      if (a.status() !== 200 || a.headers()['content-type'] !== 'image/webp' || buf.slice(8, 12).toString() !== 'WEBP') { bildOk = false; console.log('   ', src, a.status(), a.headers()['content-type'], a.headers()['location'] || ''); }
    }
    pruef(bildOk, 'alle Bilder ohne Login: 200, image/webp');
    await img.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.querySelectorAll('.o-rg-zeigen img')].slice(0, 1).every((i) => i.complete && i.naturalWidth > 0));
    const gr = await img.evaluate((i) => [i.naturalWidth, i.naturalHeight, Number(i.getAttribute('height'))]);
    pruef(gr[0] === 1200 && gr[1] === gr[2], `Bild lädt im Browser, Größe stimmt (${gr.join(' / ')})`);
    // Demo-Knopf: Demo an → /demo, Demo aus → /registrieren
    await p.goto(B + '/ratgeber/lernkarten-lernen');
    const dk = p.locator('.o-rg-zeigen a.o-knopf').first();
    pruef((await dk.getAttribute('href')) === '/demo' && (await dk.innerText()).includes('Demo'), `Demo an: Knopf → /demo (${await dk.getAttribute('href')})`);
    // Schalter „demo“ aus (Tabelle funktion_schalter; der Server merkt sich die Schalter 30 Sekunden, lib/schalter.ts)
    const demoKnopf = async () => { await p.goto(B + '/ratgeber/lernkarten-lernen'); return [await dk.getAttribute('href'), await dk.innerText()]; };
    const warteBis = async (f, ms = 40000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await p.waitForTimeout(1000); } return false; };
    const demoVorher = sql("select coalesce((select stufe from funktion_schalter where schluessel = 'demo'), '')");
    try {
      sql("insert into funktion_schalter (schluessel, stufe) values ('demo', 'aus') on conflict (schluessel) do update set stufe = 'aus'");
      const aus = await warteBis(async () => (await demoKnopf())[0] === '/registrieren');
      const [href, text] = await demoKnopf();
      pruef(aus && text.includes('Kostenlos ausprobieren'), `Demo aus: Knopf → /registrieren, „Kostenlos ausprobieren“ (${href}, ${text.trim()})`);
    } finally {
      if (demoVorher) sql(`update funktion_schalter set stufe = '${demoVorher}' where schluessel = 'demo'`);
      else sql("delete from funktion_schalter where schluessel = 'demo'");
    }
    // warten, bis der Server die Demo wieder an hat (für die Tests danach)
    pruef(await warteBis(async () => (await demoKnopf())[0] === '/demo'), 'Demo wieder an: Knopf → /demo');
    const hk = await seite(390, 844, 'dark');
    await hk.goto(B + '/ratgeber/aus-mitschrift-lernen');
    pruef((await hk.locator('.o-rg-zeigen').count()) === 2 && (await hk.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)), 'Handy dunkel: zwei Kästen, kein waagrechtes Scrollen');
    await hk.locator('.o-rg-zeigen').first().screenshot({ path: S + 'p138-kasten-handy.png' });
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
