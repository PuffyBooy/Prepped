// p214 · Ratgeber-Karten unten auf der Lernseite (Schalter „ratgeber_karten“) und ruhigere Lernseite (Schalter „seite_ruhiger“),
// beide Vorgabe tester (components/seite/RatgeberKarten.tsx, lib/ratgeber/passend.ts, components/seite/GleichUeben.tsx).
// Gruppen-Lernstoff per SQL: Mathematik (Stoff, Lernkarten, Übungen) und Biologie (Stoff, Lernkarten); eine Schularbeit nur für p214.t.
// Personen: p214.t (Tester), p214.e (Tester, Sprache Englisch per Cookie), p214.n (kein Tester)
// 1 Tester, Mathe-Stoff mit Schularbeit: Karten „Schularbeit vorbereiten“, „Mathematik“, „Notenschlüssel“, Lesezeit; Link öffnet den Artikel
// 2 Biologie-Lernkarten: Biologie-Artikel und „Lernkarten lernen“
// 3 Englisch: „Study tips“, englische Artikel unter /en/guides/
// 4 Ausblenden: bleibt nach dem Neuladen weg (localStorage)
// 5 seite_ruhiger am Desktop: keine Tutor-Karte, keine doppelten Links, keine leere rechte Spalte; Tutor-Knopf da und öffnet
// 6 Handy (hell, dunkel): „Gleich üben“ unter dem Inhalt, Karten da, kein waagrechtes Scrollen
// 7 Nicht-Tester: keine Karten, rechte Spalte wie bisher (Gleich üben, Tutor-Karte)
// Mit SHOTS=1 Bilder nach /mnt/project-files/bessere-erklaerungen/ratgeber/ – zuerst „vorher“ (beide Schalter aus), dann „nachher“.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
const BILDER = '/mnt/project-files/bessere-erklaerungen/ratgeber/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 10000) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

const HANDY = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function neu(b, opt = {}, sprache) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, ...(sprache ? [{ name: 'prepped_sprache', value: sprache, url: B }] : [])]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, opt, sprache) {
  const p = await neu(b, opt, sprache);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', 'schueler.apass1'); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login') && !u.pathname.startsWith('/en/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const bild = async (p, name, opt = {}) => { if (!process.env.SHOTS) return; await p.waitForTimeout(600); await p.screenshot({ path: BILDER + name + '.png', ...opt }); };
const breite = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const slugs = (p) => p.locator('.rg-tipp').evaluateAll((l) => l.map((a) => a.getAttribute('data-slug')));

const PERSONEN = [['p214.t', true], ['p214.e', true], ['p214.n', false]];
const MATHE = 'mathematik/p214-mathe';
const BIO = 'biologie/p214-bio';
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const text = (id, titel, md) => [{ id: id + 'u', typ: 'ueberschrift', text: titel }, { id: id + 't', typ: 'text', md }];
const LANG = 'P214 Eine lineare Funktion hat die Form f(x) = k·x + d. Die Steigung k sagt, wie stark der Graph steigt, d ist der Achsenabschnitt. ';

function aufraeumen() {
  sql(`delete from tutor_frage where user_id like 'p214_%';
    delete from tutor_chat where user_id like 'p214_%';
    delete from seitenaufruf where thema_id like '%/p214-%';
    delete from seiten_ansicht where seite_id in (select id from stoff_seite where thema_id in ('${MATHE}', '${BIO}'));
    delete from stoff_seite where thema_id in ('${MATHE}', '${BIO}');
    delete from thema_info where thema_id in ('${MATHE}', '${BIO}');
    delete from stoff_thema where slug in ('p214-mathe', 'p214-bio');
    delete from pruefung where titel = 'P214 Schularbeit';
    delete from klasse where name = 'p214-Lerngruppe';
    delete from "user" where username like 'p214.%';
    insert into funktion_schalter (schluessel, stufe) values ('ratgeber_karten', 'tester'), ('seite_ruhiger', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null;
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P214', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${id}-id', '2026-12-03')`);
  }
  const T = uid('p214.t');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p214-Lerngruppe', '2026/27', 'P214-TIPPS', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${uid('p214.e')}', 'schueler'), (${G}, '${uid('p214.n')}', 'schueler')`);
  const seiten = { [MATHE]: [['stoff', 'Stoff'], ['lernkarten', 'Lernkarten'], ['uebungen', 'Übungen']], [BIO]: [['stoff', 'Stoff'], ['lernkarten', 'Lernkarten']] };
  for (const [thema, liste] of Object.entries(seiten)) {
    const [fach, slug] = thema.split('/');
    sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('${fach}', '${slug}', 'P214 ${fach === 'biologie' ? 'Zelle' : 'Lineare Funktionen'}', '2026-12-01', '', true, '${T}')`);
    sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${thema}', '${T}', ${G}, false)`);
    liste.forEach(([s, titel], i) => {
      const bloecke = [...text(`p214-${fach}-${s}-1`, 'P214 Grundlagen', LANG.repeat(4)), ...text(`p214-${fach}-${s}-2`, 'P214 Beispiele', LANG.repeat(3))];
      sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
        values ('${thema}', '${s}', '${titel}', '', '', '${JSON.stringify(bloecke).replace(/'/g, "''")}'::jsonb, true, ${i * 10}, '${T}', '${T}')`);
    });
  }
  sql(`insert into pruefung (fach, art, titel, datum, themen, nur_fuer, erstellt_von) values ('mathematik', 'Schularbeit', 'P214 Schularbeit', current_date + 9, '["p214-mathe"]'::jsonb, '${T}', '${T}')`);
  const SEITE = `/${MATHE}/stoff`;

  const b = await chromium.launch();
  const alle = [];
  try {
    if (process.env.SHOTS) {
      console.log('0 Vorher (beide Schalter aus)');
      sql(`insert into funktion_schalter (schluessel, stufe) values ('ratgeber_karten', 'aus'), ('seite_ruhiger', 'aus') on conflict (schluessel) do update set stufe = 'aus', schule_id = null`);
      // Schalter-Zwischenspeicher am Server (lib/schalter.ts) hält 30 Sekunden
      await new Promise((r) => setTimeout(r, 31_000));
      for (const [name, opt] of [['desktop-hell', {}], ['handy-hell', HANDY], ['desktop-dunkel', { colorScheme: 'dark' }]]) {
        const p = await login(b, 'p214.t', opt);
        alle.push(p);
        await p.goto(B + SEITE);
        await p.waitForSelector('.bk-rahmen', { timeout: 15000 });
        await bild(p, `vorher-${name}`);
        if (name === 'handy-hell') { await p.locator('.rand').scrollIntoViewIfNeeded(); await bild(p, `vorher-${name}-unten`); }
        else { await p.locator('.rand').scrollIntoViewIfNeeded(); await bild(p, `vorher-${name}-rechts`); }
      }
      sql(`insert into funktion_schalter (schluessel, stufe) values ('ratgeber_karten', 'tester'), ('seite_ruhiger', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
      await new Promise((r) => setTimeout(r, 31_000));
    }

    console.log('1 Tester: Mathe-Stoff mit Schularbeit');
    const t = await login(b, 'p214.t');
    alle.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('.bk-rahmen', { timeout: 15000 });
    const tipps = t.locator('[data-test="ratgeber-karten"]');
    pruef(await warte(() => tipps.isVisible()), '„Tipps zum Lernen“ sichtbar');
    pruef((await tipps.locator('h2').innerText()).toLowerCase() === 'tipps zum lernen', 'Überschrift „Tipps zum Lernen“');
    pruef(await tipps.evaluate((el) => Boolean(el.closest('.bk-rahmen'))), 'im Lese-Bereich unter dem Inhalt');
    const s1 = await slugs(t);
    pruef(JSON.stringify(s1) === JSON.stringify(['schularbeit-vorbereiten', 'mathematik', 'notenschluessel-schularbeit']), `passend zu Schularbeit und Mathe (${s1})`);
    const karte = t.locator('.rg-tipp').first();
    pruef(/Min\. lesen/.test(await karte.innerText()), 'Lesezeit auf der Karte');
    pruef((await karte.getAttribute('href')) === '/ratgeber/schularbeit-vorbereiten', 'Link auf den Artikel');
    pruef(Boolean(await karte.getAttribute('aria-label')), 'Karte mit aria-label');
    await tipps.scrollIntoViewIfNeeded();
    await bild(t, 'nachher-tipps-desktop-hell', { clip: undefined });
    if (process.env.SHOTS) await tipps.screenshot({ path: BILDER + 'nachher-tipps-karten-desktop-hell.png' });

    console.log('5 seite_ruhiger am Desktop');
    pruef((await t.locator('.rand-tutor').count()) === 0, 'keine Tutor-Karte rechts');
    pruef(!(await t.locator('.rand .gleich-ueben').isVisible()), '„Gleich üben“ rechts ausgeblendet (Reiter oben)');
    pruef(await t.locator('.typ-reiter a', { hasText: 'Lernkarten' }).isVisible(), 'Reiter oben erreichbar');
    pruef(!(await t.locator('.rand').isVisible()), 'keine leere rechte Spalte');
    pruef(!(await t.locator('.chip-abschnitte').isVisible()) && (await t.locator('.seiten-prep').isVisible()), 'kein doppelter Chip „Abschnitte“ neben der Prep-Liste');
    const spalte = await t.locator('.bk-rahmen').boundingBox();
    pruef(spalte && spalte.width >= 600 && spalte.width <= 770, `angenehme Lesebreite (${spalte && Math.round(spalte.width)} px)`);
    pruef((await breite(t)) <= 1, 'kein waagrechtes Scrollen');
    await t.reload();
    await t.waitForSelector('[data-test="ratgeber-karten"]', { timeout: 15000 });
    await bild(t, 'nachher-desktop-hell');
    const knopf = t.locator('.tutor-knopf');
    pruef(await knopf.isVisible(), 'Tutor-Knopf weiter da');
    await knopf.click();
    pruef(await warte(() => t.locator('.tutor-fenster').isVisible()), 'Tutor öffnet');

    console.log('1b Link funktioniert');
    await t.goto(B + SEITE);
    await t.locator('.rg-tipp').first().click();
    await t.waitForURL('**/ratgeber/schularbeit-vorbereiten', { timeout: 15000 });
    pruef(await t.locator('h1').first().isVisible(), 'Artikel geöffnet');

    console.log('2 Biologie-Lernkarten');
    await t.goto(B + `/${BIO}/lernkarten`);
    await t.waitForSelector('[data-test="ratgeber-karten"]', { timeout: 15000 });
    const s2 = await slugs(t);
    pruef(s2[0] === 'biologie' && s2.includes('lernkarten-lernen') && s2.length === 3, `Biologie und Lernkarten (${s2})`);

    console.log('4 Ausblenden');
    await t.locator('[data-test="ratgeber-karten"]').getByRole('button', { name: 'Ausblenden' }).click();
    pruef((await t.locator('[data-test="ratgeber-karten"]').count()) === 0, 'ausgeblendet');
    await t.reload();
    await t.waitForSelector('.bk-rahmen', { timeout: 15000 });
    await t.waitForTimeout(800);
    pruef((await t.locator('[data-test="ratgeber-karten"]').count()) === 0, 'bleibt nach dem Neuladen weg');
    await t.evaluate(() => localStorage.removeItem('prepped-ratgeber-karten-aus'));

    console.log('3 Englisch');
    const e = await login(b, 'p214.e', {}, 'en');
    alle.push(e);
    await e.goto(B + SEITE);
    await e.waitForSelector('[data-test="ratgeber-karten"]', { timeout: 15000 });
    pruef((await e.locator('[data-test="ratgeber-karten"] h2').innerText()).toLowerCase() === 'study tips', 'Überschrift „Study tips“');
    const hrefs = await e.locator('.rg-tipp').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
    pruef(hrefs.length >= 2 && hrefs.every((h) => h.startsWith('/en/guides/')), `englische Artikel (${hrefs})`);
    pruef(/min read/.test(await e.locator('.rg-tipp').first().innerText()), 'Lesezeit englisch');

    console.log('6 Handy');
    for (const [name, opt] of [['handy-hell', HANDY], ['handy-dunkel', { ...HANDY, colorScheme: 'dark' }], ['desktop-dunkel', { colorScheme: 'dark' }]]) {
      const h = await login(b, 'p214.t', opt);
      alle.push(h);
      await h.goto(B + SEITE);
      await h.waitForSelector('[data-test="ratgeber-karten"]', { timeout: 15000 });
      pruef((await breite(h)) <= 1, `${name}: kein waagrechtes Scrollen`);
      await bild(h, `nachher-${name}`);
      if (name.startsWith('handy')) {
        const gu = h.locator('.rand .gleich-ueben');
        await gu.scrollIntoViewIfNeeded();
        pruef(await gu.isVisible(), `${name}: „Gleich üben“ unter dem Inhalt`);
        pruef((await gu.locator('.lern-link').count()) === 2 && (await gu.locator('.lern-link').first().isVisible()), `${name}: Links in „Gleich üben“`);
        pruef((await h.locator('.rand-tutor').count()) === 0, `${name}: keine Tutor-Karte`);
        pruef(await h.locator('.tutor-knopf').isVisible(), `${name}: Tutor-Knopf da`);
        const fachLink = await h.locator('.leiste-fach').boundingBox();
        const nb = await h.locator('.thema-leiste a[href^="/baukasten/"]').boundingBox();
        pruef(fachLink && nb && (nb.x >= fachLink.x + fachLink.width || nb.y >= fachLink.y + fachLink.height), `${name}: „Seite nachbessern“ verdeckt den Weg nicht`);
        pruef((await h.locator('.thema-leiste a[href^="/baukasten/"]').getAttribute('title')) !== null, `${name}: Stift mit Titel`);
        const k = await h.locator('.rg-tipp').first().boundingBox();
        pruef(k && k.x >= 0 && k.x + k.width <= 390, `${name}: Karten passen auf den Schirm`);
        await h.locator('[data-test="ratgeber-karten"]').scrollIntoViewIfNeeded();
        await bild(h, `nachher-${name}-unten`);
      } else {
        await h.locator('[data-test="ratgeber-karten"]').scrollIntoViewIfNeeded();
        await bild(h, `nachher-${name}-unten`);
      }
    }

    console.log('7 Nicht-Tester');
    const n = await login(b, 'p214.n');
    alle.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-rahmen', { timeout: 15000 });
    await n.waitForTimeout(500);
    pruef((await n.locator('[data-test="ratgeber-karten"]').count()) === 0, 'keine Ratgeber-Karten');
    pruef(await n.locator('.rand .gleich-ueben').isVisible(), '„Gleich üben“ rechts wie bisher');
    pruef(await n.locator('.rand-tutor').isVisible(), 'Tutor-Karte wie bisher');
    pruef(await n.locator('.chip-abschnitte').isVisible(), 'Chip „Abschnitte“ wie bisher');

    const fehler = alle.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
    const p = alle.at(-1);
    if (p) console.log('    Seite:', p.url(), (await p.locator('body').innerText().catch(() => '')).slice(0, 400).replace(/\s+/g, ' '));
  }
  finally {
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
