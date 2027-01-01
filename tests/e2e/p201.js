// p201 – Website Runde 2: Für Eltern, Über uns, Kooperationen, Kontakt mit Thema, neue Fußzeile
// 1 Drei neue Seiten (de + en): 200 ohne Login, genau ein h1, Kernaussagen, hreflang, in Sitemap und /llms.txt,
//   keine erfundenen Zahlen/Stimmen (kein „%“, keine „Partner“-Logos), am Handy ohne waagrechtes Scrollen
// 2 Für Eltern: Zustimmungs-Abschnitt nur, wenn der Schalter „eltern_zustimmung“ für alle gilt; Knopf → /kontakt?thema=eltern
// 3 Über uns: Name aus dem Impressum nur, wenn eingetragen (sonst „eine Privatperson“), keine Platzhalter
// 4 Fußzeile (de + en): fünf Gruppen, Links auf alle neuen Seiten und den Notenrechner
// 5 Kontakt: ?thema=kooperation (und altes ?thema=firmen) wählt „Kooperation“ vor; /fuer-firmen leitet nach /kooperationen; gespeichert mit „Thema: …“ als erster Zeile
//   (Allgemein ohne Zeile, damit alte Nachrichten gleich bleiben); Links zu den neuen Seiten in der Seitenleiste
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, request } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const B = 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b, breite = 1280, extra = {}) {
  const c = await b.newContext({ viewport: { width: breite, height: 900 }, ...extra });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  return p;
}

const SEITEN = [
  { de: '/fuer-eltern', en: '/en/for-parents', h1: /Für\s*Eltern/, h1en: /For\s*parents/i, muss: ['Keine fertigen Hausübungen', 'Kein Verkauf von Daten'] },
  { de: '/ueber-uns', en: '/en/about', h1: /Über\s*uns/, h1en: /About\s*us/i, muss: ['Privatperson', 'Impressum'] },
  { de: '/kooperationen', en: '/en/partners', h1: /Kooperationen/, h1en: /Partnerships/i, muss: ['Keine Schülerdaten für Partner', 'hallo@prepped.at'] },
];
const K = 'eltern_zustimmung';
/** Schalter per Datenbank; lib/schalter.ts merkt sich den Stand 30 s, darum warten, bis die Seite ihn zeigt */
const stufe = (wert) => sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', '${wert}') on conflict (schluessel) do update set stufe = excluded.stufe, schule_id = null`);
async function bisSichtbar(p, soll) {
  for (let i = 0; i < 14; i++) {
    await p.goto(B + '/fuer-eltern');
    if (((await p.locator('#unter-14').count()) === 1) === soll) return true;
    await p.waitForTimeout(3000);
  }
  return false;
}

(async () => {
  sql(`delete from rate_limit; delete from feedback where funktion = 'kontakt' and kontakt_email = 'p201@example.org'`);
  const vorherName = sql(`select coalesce(wert, '') from einstellung where schluessel = 'betreiber_name'`);
  const vorherSchalter = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
  const b = await chromium.launch();
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  const seiten = [];
  try {
    console.log('1 Drei neue Seiten (de + en)');
    const sm = await (await r.get('/sitemap.xml')).text();
    const llms = await (await r.get('/llms.txt')).text();
    const p = await neu(b);
    seiten.push(p);
    for (const s of SEITEN) {
      const a = await p.goto(B + s.de);
      const h1 = p.locator('h1');
      const main = await p.locator('main').innerText();
      pruef(a.status() === 200 && (await h1.count()) === 1 && s.h1.test(await h1.innerText()), `${s.de}: 200, ein h1 „${(await h1.innerText()).replace(/\s+/g, ' ')}“`);
      pruef(s.muss.every((m) => main.includes(m)), `${s.de}: ${s.muss.join(', ')}`);
      pruef(!/\d+\s*%|\d+\s*\.?\d*\s*(Nutzer|Schüler:innen nutzen)|\[fehlt/.test(main), `${s.de}: keine erfundenen Zahlen, keine Platzhalter`);
      pruef((await p.locator(`link[rel="alternate"][hreflang="en"][href="${B}${s.en}"]`).count()) === 1, `${s.de}: hreflang en → ${s.en}`);
      pruef(sm.includes(`<loc>${B}${s.de}</loc>`) && sm.includes(`<loc>${B}${s.en}</loc>`), `${s.de}: in der Sitemap (de + en)`);
      pruef(llms.includes(`(${B}${s.de})`), `${s.de}: in /llms.txt`);
      const e = await p.goto(B + s.en);
      pruef(e.status() === 200 && s.h1en.test(await p.locator('h1').innerText()) && (await p.locator('html').getAttribute('lang'))?.startsWith('en'), `${s.en}: 200, englisch`);
    }
    pruef(sm.includes(`<loc>${B}/notenrechner</loc>`) && llms.includes(`(${B}/notenrechner)`), 'Notenrechner in Sitemap und /llms.txt');
    const h = await neu(b, 390, { deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    seiten.push(h);
    for (const s of SEITEN) {
      await h.goto(B + s.de);
      const breit = await h.evaluate(() => document.documentElement.scrollWidth);
      pruef(breit <= 390, `${s.de} am Handy: kein waagrechtes Scrollen (${breit})`);
    }

    console.log('2 Für Eltern: Zustimmung unter 14 nur mit Schalter');
    stufe('fertig');
    const sichtbar = await bisSichtbar(p, true);
    await p.evaluate(() => document.querySelectorAll('#unter-14 details').forEach((d) => (d.open = true))); // Schritte sind aufklappbar
    pruef(sichtbar && /14 Tage/.test(await p.locator('#unter-14').innerText()), 'Schalter für alle: Abschnitt „Unter 14“ mit Link-Gültigkeit (aufgeklappt)');
    pruef((await p.locator('.o-info-band a[href="/kontakt?thema=eltern"]').count()) === 1, 'Knopf „Nachricht schreiben“ → /kontakt?thema=eltern');
    stufe('aus');
    pruef(await bisSichtbar(p, false), 'Schalter aus: kein Abschnitt „Unter 14“');

    console.log('3 Über uns: Name aus dem Impressum');
    sql(`delete from einstellung where schluessel = 'betreiber_name'`);
    const ohne = await (await r.get('/ueber-uns')).text();
    sql(`insert into einstellung (schluessel, wert) values ('betreiber_name', 'Testa Betreiberin') on conflict (schluessel) do update set wert = excluded.wert`);
    const mit = await (await r.get('/ueber-uns')).text();
    const envName = process.env.BETREIBER_NAME;
    pruef(mit.includes('Testa Betreiberin'), 'mit Name im Impressum: „Prepped wird von Testa Betreiberin gebaut …“');
    pruef(envName ? ohne.includes(envName) : ohne.includes('einer Privatperson'), 'ohne Eintrag: Name aus der Umgebung oder „von einer Privatperson“');

    console.log('4 Fußzeile');
    for (const [start, links] of [
      ['/', ['/fuer-eltern', '/fuer-schulen', '/kooperationen', '/ueber-uns', '/presse', '/kontakt', '/notenrechner', '/impressum', '/datenschutz', '/nutzungsbedingungen', '/ratgeber', '/hilfe']],
      ['/en', ['/en/for-parents', '/en/for-schools', '/en/partners', '/en/about', '/en/contact', '/en/grade-calculator', '/en/imprint', '/en/privacy']],
    ]) {
      await p.goto(B + start);
      const fuss = p.locator('.o-fuss-spalten');
      pruef((await fuss.locator('> div').count()) === 5, `${start}: fünf Gruppen`);
      const fehlt = [];
      for (const l of links) if ((await fuss.locator(`a[href="${l}"]`).count()) !== 1) fehlt.push(l);
      const social = p.locator('.o-fuss-social a');
      pruef((await social.count()) === 4 && (await social.evaluateAll((as) => as.map((a) => a.href.split('/')[2]))).join() === 'www.instagram.com,www.tiktok.com,www.youtube.com,www.linkedin.com', `${start}: Social-Links Instagram, TikTok, YouTube, LinkedIn`);
      pruef((await social.evaluateAll((as) => as.every((a) => a.getAttribute('aria-label') && a.rel.includes('noopener')))), `${start}: Social-Links mit Beschriftung und noopener`);
      pruef(fehlt.length === 0, `${start}: alle Links (${fehlt.length ? 'fehlt ' + fehlt.join(', ') : links.length})`);
    }
    await h.goto(B + '/');
    const fb = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(fb <= 390, `Fußzeile am Handy ohne waagrechtes Scrollen (${fb})`);

    console.log('5 Kontakt mit Thema');
    const k = await neu(b);
    seiten.push(k);
    await k.goto(B + '/kontakt?thema=kooperation');
    pruef((await k.locator('#kt-thema').inputValue()) === 'kooperation', '?thema=kooperation wählt „Kooperation“ vor');
    pruef((await k.locator('#kt-thema option').count()) === 6, 'sechs Themen');
    for (const l of ['/fuer-eltern', '/kooperationen', '/ueber-uns']) pruef((await k.locator(`.o-kt-seite a[href="${l}"]`).count()) === 1, `Seitenleiste verlinkt ${l}`);
    await k.fill('#kt-name', 'Fritz Firma');
    await k.fill('#kt-mail', 'p201@example.org');
    await k.fill('#kt-text', 'P201: Wir würden gern eine Schule unterstützen.');
    await k.getByRole('button', { name: 'Nachricht senden' }).click();
    await k.waitForSelector('.o-danke', { timeout: 10000 }).catch(() => {});
    pruef((await k.locator('.o-danke').count()) === 1, 'Danke-Ansicht');
    const text = sql(`select text from feedback where funktion = 'kontakt' and kontakt_email = 'p201@example.org' order by erstellt_am desc limit 1`);
    pruef(text.startsWith('Thema: Kooperation') && text.includes('P201: Wir würden gern'), `gespeichert mit Thema (${text.split('\n')[0]})`);
    await k.goto(B + '/kontakt?thema=firmen');
    pruef((await k.locator('#kt-thema').inputValue()) === 'kooperation', 'altes ?thema=firmen wählt „Kooperation“ vor');
    const alt = await r.get('/fuer-firmen');
    pruef([301, 307, 308].includes(alt.status()) && (alt.headers()['location'] ?? '').endsWith('/kooperationen'), `/fuer-firmen leitet nach /kooperationen (${alt.status()})`);
    await k.goto(B + '/kontakt?thema=quatsch');
    pruef((await k.locator('#kt-thema').inputValue()) === 'allgemein', 'unbekanntes Thema → Allgemein');
    await k.goto(B + '/en/contact?thema=presse');
    pruef((await k.locator('#kt-thema option:checked').innerText()) === 'Press', 'englisch: „Press“ vorgewählt');
    await p.goto(B + '/kooperationen');
    pruef((await p.locator('.o-info-band a[href="/kontakt?thema=kooperation"]').count()) === 1 && (await p.locator('.o-info-band a[href^="mailto:hallo@prepped.at"]').count()) >= 1, 'Kooperationen: Anfrage → /kontakt?thema=kooperation, Mail an hallo@prepped.at');
    await p.screenshot({ path: S + 'p201-kooperationen.png', fullPage: true });

    for (const s of seiten) if (s.__fehler.length) pruef(false, 'Browser-Fehler: ' + s.__fehler.join(' | '));
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  } finally {
    if (vorherName) sql(`update einstellung set wert = '${vorherName.replace(/'/g, "''")}' where schluessel = 'betreiber_name'`);
    else sql(`delete from einstellung where schluessel = 'betreiber_name'`);
    if (vorherSchalter) stufe(vorherSchalter);
    else sql(`delete from funktion_schalter where schluessel = '${K}'`);
    sql(`delete from feedback where kontakt_email = 'p201@example.org'`);
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
