// Ratgeber in der Hauptnavigation und Matura-Countdown 2027 (app/ratgeber/matura-countdown, lib/ratgeber/matura-termine.ts)
// 1 Navigation (ohne Login): „Ratgeber“ vor „FAQ“ in der Leiste (1280) und im Handy-Menü (1024, 900, 390), aktiv auf
//   /ratgeber, Artikeln und dem Countdown; Kopfzeile bricht nicht um und ragt nicht über den Rand (auch 1101 und 1180)
// 2 Countdown-Seite ohne Login: 200, Titel, Beschreibung, canonical, h1, Stand, Tabelle mit ALLEN Terminen aus
//   lib/ratgeber/matura-termine.ts (Datum, Wochentag, „noch X Tage“), Tageszahl schon im Server-HTML, Quellen amtlich,
//   JSON-LD WebPage + BreadcrumbList + ItemList, kein Event; Weiterlesen nur auf vorhandene Artikel
// 3 .ics-Knöpfe: ganzer Haupttermin und eine Zeile ergeben gültige iCalendar-Dateien
// 4 Uhr im Browser vorgestellt: während der Matura „nächste Klausur“, nach dem letzten Termin „Matura 2027 vorbei“
// 5 Übersicht hebt den Countdown hervor; Sitemap und /llms.txt enthalten die Seite
// 6 Handy 390 (hell und dunkel) ohne waagrechtes Scrollen
// Keine Fehler in der Browser-Konsole.
const { chromium, request } = require('playwright');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
const SEITE = '/ratgeber/matura-countdown';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };

// Termine direkt aus der Datendatei lesen (so bleibt der Test richtig, wenn Termine dazukommen)
const QUELLE = fs.readFileSync(path.join(__dirname, '../../lib/ratgeber/matura-termine.ts'), 'utf8');
const DATEN = [...QUELLE.matchAll(/datum: "(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]);
const heute = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Vienna' });
const tageBis = (d) => Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(heute + 'T00:00:00Z')) / 86400000);

(async () => {
  const b = await chromium.launch();
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  const fehler = [];
  const seite = async (breite = 1280, hoehe = 900, modus = 'light', downloads = false) => {
    const c = await b.newContext({ viewport: { width: breite, height: hoehe }, colorScheme: modus, acceptDownloads: downloads });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, { name: 'farbmodus', value: modus, url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    return p;
  };
  const kopfOk = (p) => p.evaluate(() => {
    const k = document.querySelector('.o-kopf .o-innen');
    const r = k.getBoundingClientRect();
    const kinder = [...k.querySelectorAll('a, summary, button')].filter((e) => e.offsetParent);
    return r.height <= 80 && kinder.every((e) => e.getBoundingClientRect().right <= window.innerWidth + 0.5) && document.documentElement.scrollWidth <= window.innerWidth;
  });
  try {
    console.log('1 Navigation');
    const p = await seite();
    await p.goto(B + '/ratgeber');
    const nav = await p.locator('.o-nav a').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.textContent, a.getAttribute('aria-current')]));
    const iR = nav.findIndex((n) => n[0] === '/ratgeber');
    pruef(iR >= 0 && nav[iR][1] === 'Ratgeber' && nav[iR + 1]?.[0] === '/hilfe', `Leiste: „Ratgeber“ vor „Hilfe“ (${nav.map((n) => n[1]).join(', ')})`);
    pruef(nav.length === 6 && nav.filter((n) => n[2] === 'page').map((n) => n[0]).join() === '/ratgeber', 'auf /ratgeber ist „Ratgeber“ markiert (und nur das)');
    const zeilen = await p.locator('.o-nav a').evaluateAll((as) => new Set(as.map((a) => Math.round(a.getBoundingClientRect().top))).size);
    pruef(zeilen === 1 && (await kopfOk(p)), 'Leiste in einer Zeile, Kopfzeile ragt nicht über den Rand (1280)');
    for (const pfad of ['/ratgeber/schularbeit-vorbereiten', SEITE]) {
      await p.goto(B + pfad);
      pruef((await p.locator('.o-nav a[href="/ratgeber"]').getAttribute('aria-current')) === 'page', `aktiv auf ${pfad}`);
    }
    // knapp über der Menü-Grenze (1101 px): Leiste noch in einer Zeile, nichts ragt hinaus
    for (const breite of [1101, 1180]) {
      const k = await seite(breite, 600);
      await k.goto(B + '/ratgeber');
      const z = await k.locator('.o-nav a').evaluateAll((as) => new Set(as.map((a) => Math.round(a.getBoundingClientRect().top))).size);
      pruef((await k.locator('.o-nav').isVisible()) && z === 1 && (await kopfOk(k)), `${breite}: Leiste in einer Zeile, Kopfzeile passt`);
      await k.context().close();
    }
    await p.goto(B + '/preise');
    pruef((await p.locator('.o-nav a[href="/ratgeber"]').getAttribute('aria-current')) === null && (await p.locator('.o-nav a[href="/preise"]').getAttribute('aria-current')) === 'page', 'auf /preise ist „Preise“ markiert, nicht „Ratgeber“');
    await p.locator('.o-kopf').screenshot({ path: S + 'p140-nav-1280.png' });
    for (const breite of [1024, 900, 390]) {
      const h = await seite(breite, 800);
      await h.goto(B + SEITE);
      pruef(!(await h.locator('.o-nav').isVisible()) && (await kopfOk(h)), `${breite}: Menü statt Leiste, Kopfzeile passt`);
      await h.click('.o-menue summary');
      const menue = await h.locator('.o-menue nav a').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.getAttribute('aria-current')]));
      const i = menue.findIndex((m) => m[0] === '/ratgeber');
      pruef(i >= 0 && menue[i + 1]?.[0] === '/hilfe' && menue[i][1] === 'page', `${breite}: Menü enthält „Ratgeber“ vor „Hilfe“, markiert`);
      const box = await h.locator('.o-menue nav').boundingBox();
      pruef(box && box.x >= 0 && box.x + box.width <= breite, `${breite}: Menü passt ins Fenster`);
      if (breite === 390) {
        await h.locator('.o-menue nav a[href="/ratgeber"]').click();
        await h.waitForURL(B + '/ratgeber');
        pruef(true, '390: Menüpunkt führt zu /ratgeber');
      }
      await h.context().close();
    }

    console.log('2 Countdown-Seite ohne Login');
    const roh = await r.get(SEITE);
    const html = await roh.text();
    pruef(roh.status() === 200 && !roh.headers()['x-robots-tag'], `200 ohne Login, kein X-Robots-Tag (${roh.status()})`);
    const naechste = DATEN.filter((d) => d >= '2027-05-01' && tageBis(d) >= 0).sort()[0];
    if (naechste && tageBis(naechste) > 0) {
      pruef(html.includes(`<span class="o-mc-zahl">${tageBis(naechste)}</span>`), `Tageszahl im Server-HTML (${tageBis(naechste)} Tage bis ${naechste})`);
    } else pruef(/Matura 2027 vorbei|Heute/.test(html), 'Server-HTML: vorbei/heute');
    const c = await seite(1280, 900, 'light', true);
    await c.goto(B + SEITE);
    pruef((await c.title()) === 'Matura 2027: Termine und Countdown · Prepped', `Titel („${await c.title()}“)`);
    const besch = await c.locator('meta[name=description]').getAttribute('content');
    pruef(besch.length >= 120 && besch.length <= 155, `Beschreibung 120–155 Zeichen (${besch.length})`);
    pruef((await c.locator('meta[name=robots]').getAttribute('content')) === 'index, follow' && (await c.locator('link[rel=canonical]').getAttribute('href')) === B + SEITE, 'index, follow; canonical');
    pruef((await c.locator('h1').count()) === 1 && (await c.locator('h1').innerText()).startsWith('Matura 2027'), 'eine h1 „Matura 2027 …“');
    pruef(/Stand: \d{1,2}\. \w+ 20\d\d/.test(await c.locator('.o-rg-meta').innerText()), 'Stand-Datum sichtbar');
    pruef((await c.locator('.o-rg-kurz').innerText()).includes('5. Mai 2027'), 'Kurz gesagt nennt den 5. Mai 2027');
    const zeilenDaten = await c.locator('.o-mc-tabelle tbody tr').evaluateAll((trs) => trs.map((tr) => tr.dataset.datum));
    pruef(zeilenDaten.length === DATEN.length && DATEN.every((d) => zeilenDaten.includes(d)), `Tabelle: alle ${DATEN.length} Termine aus matura-termine.ts (${zeilenDaten.length} Zeilen)`);
    pruef((await c.locator('.o-mc-tabelle').count()) === 3, 'drei Tabellen (Haupt-, Herbst-, Wintertermin)');
    for (const breite of [1280, 1024, 820, 600, 390]) {
      await c.setViewportSize({ width: breite, height: 900 });
      const zuBreit = await c.locator('.o-mc-tabelle').evaluateAll((ts) => ts.filter((t) => t.scrollWidth > t.clientWidth + 1).length);
      pruef(zuBreit === 0, `${breite}: Tabellen passen in die Textspalte, ohne Scrollen (${zuBreit} zu breit)`);
    }
    await c.setViewportSize({ width: 1280, height: 900 });
    const deutsch = c.locator('#haupt tr[data-datum="2027-05-05"]');
    const dText = (await deutsch.innerText()).replace(/\s+/g, ' ');
    const erwNoch = tageBis('2027-05-05') > 1 ? `noch ${tageBis('2027-05-05')} Tage` : '';
    pruef(/Deutsch/.test(dText) && /5\. Mai 2027/.test(dText) && /Mittwoch/.test(dText) && dText.includes(erwNoch), `Zeile Deutsch: Datum, Wochentag, Tage („${dText}“)`);
    pruef(/Latein[\s\S]*nur AHS/.test(await c.locator('#haupt tr[data-datum="2027-05-12"]').innerText()), 'Latein: nur AHS');
    pruef((await c.locator('#haupt .o-mc-komp').count()) === 2, 'Haupttermin: zwei Kompensationstermine');
    const quellen = await c.locator('.o-rg-quellen a').evaluateAll((as) => as.map((a) => a.href));
    pruef(quellen.some((q) => q.startsWith('https://www.matura.gv.at/')) && quellen.some((q) => q.includes('ris.bka.gv.at')), 'Quellen: matura.gv.at und RIS');
    const ld = (await c.locator('script[type="application/ld+json"]').allTextContents()).flatMap((t) => JSON.parse(t)['@graph'] || []);
    const typen = ld.map((x) => x['@type']);
    pruef(typen.includes('WebPage') && typen.includes('BreadcrumbList') && !JSON.stringify(ld).includes('"Event"'), `JSON-LD: ${typen.join(', ')}, kein Event`);
    pruef(ld.find((x) => x['@type'] === 'WebPage')?.mainEntity?.itemListElement?.length === DATEN.length, 'ItemList mit allen Terminen');
    const brot = ld.find((x) => x['@type'] === 'BreadcrumbList')?.itemListElement || [];
    pruef(brot.length === 3 && brot[2].item === B + SEITE, 'BreadcrumbList: Prepped › Ratgeber › Countdown');
    const weiter = await c.locator('.o-rg-weiter a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    let weiterOk = weiter.includes('/ratgeber/zentralmatura-mathematik') && weiter.includes('/ratgeber/matura-lernplan');
    for (const w of weiter) if ((await r.get(w)).status() !== 200) weiterOk = false;
    pruef(weiterOk, `Weiterlesen nur auf vorhandene Artikel (${weiter.join(', ')})`);
    pruef((await c.locator('.o-rg-zeigen img').getAttribute('src')) === '/bilder/ratgeber/pruefung.webp' && (await c.locator('.o-rg-zeigen a.o-knopf').getAttribute('href')) === '/registrieren', 'Kasten „So geht\'s in Prepped“ mit Bild und /registrieren');
    await c.screenshot({ path: S + 'p140-countdown.png', fullPage: true });

    console.log('3 .ics-Knöpfe');
    const lade = async (knopf) => {
      const [dl] = await Promise.all([c.waitForEvent('download'), knopf.click()]);
      return [dl.suggestedFilename(), fs.readFileSync(await dl.path(), 'utf8')];
    };
    const [name, ics] = await lade(c.locator('#haupt .o-mc-ics'));
    const haupt = DATEN.filter((d) => d >= '2027-05-01' && d <= '2027-06-30');
    pruef(name.endsWith('.ics') && ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.trimEnd().endsWith('END:VCALENDAR') && /VERSION:2\.0/.test(ics) && /PRODID:/.test(ics), `gültige .ics (${name})`);
    pruef((ics.match(/BEGIN:VEVENT/g) || []).length === haupt.length && ics.includes('DTSTART;VALUE=DATE:20270505') && ics.includes('DTEND;VALUE=DATE:20270506'), `Haupttermin: ${haupt.length} ganztägige Termine`);
    pruef(ics.split('\r\n').every((z) => Buffer.byteLength(z) <= 75) && (ics.match(/UID:/g) || []).length === haupt.length && /DTSTAMP:\d{8}T\d{6}Z/.test(ics), 'Zeilen ≤ 75 Bytes, UID und DTSTAMP');
    const [, eins] = await lade(c.locator('#herbst tr[data-datum="2027-09-21"] .o-mc-ics-klein'));
    pruef((eins.match(/BEGIN:VEVENT/g) || []).length === 1 && eins.includes('DTSTART;VALUE=DATE:20270921') && /SUMMARY:Matura Mathematik/.test(eins), 'Zeilen-Knopf: ein Termin (Mathematik Herbst)');

    console.log('4 Uhr vorgestellt');
    const u = await seite();
    await u.clock.setFixedTime(new Date('2027-05-11T09:00:00+02:00'));
    await u.goto(B + SEITE);
    await u.waitForFunction(() => document.querySelector('.o-mc-countdown')?.dataset.ziel === '2027-05-11');
    pruef(/Heute/.test(await u.locator('.o-mc-countdown').innerText()) && /Englisch/.test(await u.locator('.o-mc-countdown').innerText()), '11. Mai 2027: „Heute … Englisch“');
    await u.clock.setFixedTime(new Date('2027-05-15T09:00:00+02:00'));
    await u.reload();
    await u.waitForFunction(() => document.querySelector('.o-mc-countdown')?.dataset.ziel === '2027-05-21');
    pruef(/6\s*Tage/.test(await u.locator('.o-mc-countdown').innerText()) && /nächsten Klausur/.test(await u.locator('.o-mc-countdown').innerText()), '15. Mai 2027: 6 Tage bis zur nächsten Klausur (Griechisch)');
    await u.clock.setFixedTime(new Date('2027-10-13T09:00:00+02:00'));
    await u.reload();
    await u.waitForFunction(() => document.querySelector('.o-mc-vorbei'));
    pruef(/Matura 2027 vorbei/.test(await u.locator('.o-mc-countdown').innerText()) && !/-\d+/.test(await u.locator('.o-mc-countdown').innerText()), '13. Oktober 2027: „Matura 2027 vorbei“, keine negativen Tage');

    console.log('5 Übersicht, Sitemap, llms.txt');
    await p.goto(B + '/ratgeber');
    const hervor = p.locator('a.o-rg-hervor[href="/ratgeber/matura-countdown"]');
    pruef((await hervor.count()) === 1 && (await hervor.getAttribute('href')) === SEITE, 'Übersicht: hervorgehobene Karte → Countdown');
    pruef(await hervor.evaluate((a) => { const g = document.querySelector('.o-rg-gruppe'); return !!g && !!(a.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'Karte steht über den Gruppen');
    const sm = await (await r.get('/sitemap.xml')).text();
    pruef(sm.includes(`<loc>${B}${SEITE}</loc>`), 'Sitemap enthält den Countdown');
    pruef((await (await r.get('/llms.txt')).text()).includes(`(${B}${SEITE})`), '/llms.txt verlinkt den Countdown');

    console.log('6 Handy 390');
    for (const modus of ['light', 'dark']) {
      const h = await seite(390, 844, modus);
      await h.goto(B + SEITE);
      pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${modus}: kein waagrechtes Scrollen bei 390 px`);
      const ueber = await h.locator('.o-mc-tabelle tr').evaluateAll((trs) => trs.filter((tr) => tr.offsetParent && tr.getBoundingClientRect().right > window.innerWidth).length);
      pruef(ueber === 0, `${modus}: Tabellenzeilen passen ins Fenster`);
      if (modus === 'dark') await h.screenshot({ path: S + 'p140-countdown-handy-dunkel.png', fullPage: true });
      await h.goto(B + '/ratgeber');
      pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${modus}: Übersicht ohne waagrechtes Scrollen`);
    }
    pruef(fehler.length === 0, `keine Fehler im Browser (${fehler.join(' | ')})`);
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
