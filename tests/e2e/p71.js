// Navigation pro Rolle (Etappe 1, lib/navigation.ts):
// - Schüler: Heute | Lernen ▾ | + Hochladen | Gruppen ▾ | Tutor | Konto ▾; Handy unten Heute · Lernen · (+) · Gruppen · Tutor
// - Lehrkraft: Unterricht ▾ | Baukasten ▾ | Abgaben | Postfach | Tutor | Konto ▾; Admin dazu „Admin“; „Schule ▾“ erst mit Schul-Admin
// - keine toten Links: jeder Menü-Link liefert 200 (auch nach gewollter Weiterleitung), Sprungmarken gibt es auf der Seite
//   (die Gruppen-Seiten /gruppen… kommen aus dem Gruppen-Teil von Etappe 1 und werden hier nicht geöffnet)
// - Tastatur: ↓ öffnet und fokussiert, ↑/↓ wandern, Esc schließt und gibt den Fokus zurück, Tab hinaus schließt
// - Admin-Menü neu gruppiert: jede bisherige Admin-Seite steht noch in der Seitenleiste oder in den Tabs
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, opt = { viewport: { width: 1280, height: 860 } }) {
  const c = await b.newContext(opt);
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 }); await p.waitForTimeout(400);
  return p;
}
const text = async (p, sel) => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ').trim();
const fokus = (p) => p.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('href') || a.textContent || '').trim() : ''; });
/** alle Ziele in der Kopfzeile (auch in zugeklappten Menüs) */
const kopfLinks = (p) => p.locator('.kopf a[href]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
const istGruppe = (h) => h === '/gruppen' || h.startsWith('/gruppen/');

/** Jeder Link: 200 nach Weiterleitungen, nicht beim Login gelandet; #Sprungmarke gibt es auf der Seite */
async function keineTotenLinks(p, links, wer) {
  const tot = [];
  for (const href of links.filter((h) => !istGruppe(h))) {
    const [pfad, marke] = href.split('#');
    const r = await p.request.get(B + pfad);
    if (r.status() !== 200 || new URL(r.url()).pathname === '/login') { tot.push(`${href} → ${r.status()} ${r.url()}`); continue; }
    if (marke && !(await r.text()).includes(`id="${marke}"`)) tot.push(`${href}: #${marke} fehlt`);
  }
  pruef(tot.length === 0, `${wer}: ${links.length} Links, keiner tot` + (tot.length ? ': ' + tot.join(' | ') : ''));
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Schüler am Computer');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    pruef(/^Heute Lernen( \d+)? Hochladen Gruppen Tutor$/.test(await text(s, '.kopf-nav')), 'Leiste: ' + (await text(s, '.kopf-nav')));
    pruef((await s.locator('.kopf-nav a[href="/"]').getAttribute('aria-current')) === 'page', '„Heute“ = Startseite, markiert');
    pruef((await s.locator('.kopf-nav a.kopf-hochladen').getAttribute('href')) === '/mitschriften', '„+ Hochladen“ → Mitschrift hochladen');
    const lernen = s.locator('.kopf-nav [data-menue="lernen"] > button');
    const lernenListe = s.locator('.kopf-nav [data-menue="lernen"] .menue-liste');
    pruef((await lernen.getAttribute('aria-expanded')) === 'false' && (await lernenListe.isHidden()), 'Lernen zu: aria-expanded=false');
    pruef((await lernen.getAttribute('aria-controls')) === (await lernenListe.getAttribute('id')), 'aria-controls zeigt auf die Liste');
    await lernen.click();
    pruef((await lernen.getAttribute('aria-expanded')) === 'true' && (await lernenListe.isVisible()), 'Klick öffnet: aria-expanded=true');
    const l = await text(s, '.kopf-nav [data-menue="lernen"] .menue-liste');
    pruef(['Alle Fächer', 'Prüfungen & Kalender', 'Abgaben', 'Übungen', 'Fehlerheft', 'Matura', 'Formelsammlung', 'Merkzettel'].every((x) => l.includes(x)), 'Lernen ▾: ' + l);
    await s.mouse.click(640, 500);
    pruef((await lernen.getAttribute('aria-expanded')) === 'false', 'Klick daneben schließt');

    console.log('2 Tastatur');
    await lernen.focus();
    await s.keyboard.press('ArrowDown'); await s.waitForTimeout(150);
    pruef((await lernen.getAttribute('aria-expanded')) === 'true' && (await fokus(s)) === '/faecher', '↓ öffnet, Fokus auf dem ersten Eintrag');
    await s.keyboard.press('ArrowDown');
    pruef((await fokus(s)) === '/pruefungen', '↓ wandert weiter');
    await s.keyboard.press('ArrowUp'); await s.keyboard.press('ArrowUp');
    pruef((await fokus(s)).startsWith('/pruefungen/') || (await fokus(s)) === '/merkzettel', '↑ am Anfang springt ans Ende');
    await s.keyboard.press('Escape');
    pruef((await lernen.getAttribute('aria-expanded')) === 'false' && (await s.evaluate(() => document.activeElement?.closest('[data-menue]')?.getAttribute('data-menue'))) === 'lernen' && (await s.evaluate(() => document.activeElement?.tagName)) === 'BUTTON', 'Esc schließt, Fokus zurück auf „Lernen“');
    await s.keyboard.press('Enter');
    pruef((await lernen.getAttribute('aria-expanded')) === 'true', 'Enter öffnet');
    await s.keyboard.press('Escape');
    const gruppen = s.locator('.kopf-nav [data-menue="gruppen"] > button');
    await gruppen.click();
    // mit Tab durch die Einträge, bis der Fokus das Menü verlässt
    for (let i = 0; i < 20 && (await s.evaluate(() => document.activeElement?.closest('[data-menue]')?.getAttribute('data-menue'))) === 'gruppen'; i++) await s.keyboard.press('Tab');
    pruef((await gruppen.getAttribute('aria-expanded')) === 'false', 'Tab aus dem Menü hinaus schließt');
    await lernen.click(); await gruppen.click();
    pruef((await lernen.getAttribute('aria-expanded')) === 'false' && (await gruppen.getAttribute('aria-expanded')) === 'true', 'immer nur ein Menü offen');
    await s.keyboard.press('Escape');

    console.log('3 Gruppen-Menü');
    // Etappe 8: Links /gruppen/<name>-<kurzid> (lib/kurz-id.ts gruppenPfad) – hier nur die Kurz-ID am Ende geprüft
    const meine = sql(`select lower(k.kurz_id) || ':' || k.name from klassen_mitglied m join klasse k on k.id = m.klasse_id join "user" u on u.id = m.user_id where u.username = 'schueler.a' order by k.name`).split('\n').filter(Boolean);
    const gLinks = await s.locator('.kopf-nav [data-menue="gruppen"] a').evaluateAll((as) => as.map((a) => a.getAttribute('href') + ':' + a.textContent.trim()));
    pruef(meine.length > 0 && meine.every((m) => { const [id, name] = m.split(':'); return gLinks.some((l) => l.startsWith('/gruppen/') && l.endsWith(`-${id}:${name}`)); }), 'meine Klassen aus klassen_mitglied → /gruppen/<name>-<kurzid>: ' + meine.join(', '));
    // Etappe 6.3: „Stoff wünschen“ ist aus der Oberfläche raus, „Code einlösen“ steht auf „Meine Kurse“; die Frage an die Lehrkraft nur mit Lehrkraft (schueler.a hat eine)
    pruef(['/gruppen', '/gruppen/neu', '/kurse', '/fragen'].every((h) => gLinks.some((x) => x.startsWith(h + ':'))) && !gLinks.some((x) => x.startsWith('/wuensche') || x.startsWith('/gruppen/beitreten')), 'Gruppen ▾: Liste, Neue Gruppe, Meine Kurse, Frage an die Lehrkraft');
    const konto = s.locator('.kopf [data-menue="konto"] > button');
    await konto.click();
    const k = await text(s, '.kopf [data-menue="konto"] .menue-liste');
    pruef(['Mein Konto', 'Meine Chats', 'Merkzettel', 'Mitgliedschaft', 'Einstellungen', 'Hilfe', 'Abmelden'].every((x) => k.includes(x)), 'Konto ▾: ' + k);
    const kLinks = await s.locator('.kopf [data-menue="konto"] .menue-liste a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(['/konto', '/chats', '/merkzettel', '/konto/plan', '/konto/darstellung', '/hilfe'].every((h) => kLinks.includes(h)), 'Konto ▾ führt in die Konto-Bereiche: ' + kLinks.join(' '));
    await s.keyboard.press('Escape');
    await s.locator('.kopf-nav [data-menue="lernen"] > button').click();
    await s.locator('.kopf-nav [data-menue="lernen"] a[href="/uebungen/fehlerheft"]').click(); await s.waitForURL(/fehlerheft$/);
    pruef((await lernen.getAttribute('aria-expanded')) === 'false' && (await s.locator('.kopf-nav [data-menue="lernen"] > button.hier').count()) === 1, 'nach dem Klick: Menü zu, „Lernen“ markiert');
    pruef((await s.locator('.kopf-nav [data-menue="lernen"] a[href="/uebungen/fehlerheft"]').getAttribute('aria-current')) === 'page', 'Eintrag der Seite markiert');
    await s.goto(B + '/mathematik');
    pruef((await s.locator('.kopf-nav [data-menue="lernen"] > button.hier').count()) === 1, 'Fachseite gehört zu „Lernen“');
    const sLinks = await kopfLinks(s);
    pruef(sLinks.filter(istGruppe).length >= 3, 'Gruppen-Links (/gruppen…) werden nicht geöffnet: ' + sLinks.filter(istGruppe).join(' '));
    await keineTotenLinks(s, sLinks, 'Schüler');
    fehler.push(...s.__fehler);

    console.log('4 Schüler am Handy');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    pruef(await h.locator('.kopf-nav').isHidden() && await h.locator('.unten-leiste').isVisible(), 'Handy: Leiste unten statt oben');
    const unten = (await h.locator('.unten-leiste .unten-text').allTextContents()).join(' · ');
    pruef(unten === 'Heute · Lernen · Hochladen · Gruppen · Tutor', 'unten: ' + unten);
    pruef((await h.locator('.unten-leiste a.unten-hochladen').getAttribute('href')) === '/mitschriften', '(+) → Mitschrift hochladen');
    const safe = await h.evaluate(() => [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).flatMap((r) => (r.cssRules ? [...r.cssRules, r] : [r])).some((r) => r.selectorText === '.unten-leiste' && r.cssText.includes('safe-area-inset-bottom')));
    pruef(safe, 'Leiste unten lässt Platz für die Home-Leiste (safe-area-inset-bottom)');
    const gk = h.locator('.unten-leiste [data-menue="gruppen"]');
    await gk.click();
    pruef((await gk.getAttribute('aria-expanded')) === 'true' && (await text(h, '#unten-blatt-titel')) === 'Gruppen', 'Gruppen öffnet sein Blatt');
    // Etappe 6.3: „Code einlösen“ steht jetzt auf „Meine Kurse“
    pruef((await text(h, '.unten-blatt')).includes('Meine Kurse'), 'Blatt: Meine Kurse');
    await h.keyboard.press('Escape');
    pruef((await h.locator('.unten-blatt').count()) === 0 && (await gk.getAttribute('aria-expanded')) === 'false', 'Esc schließt das Blatt');
    await h.locator('.kopf [data-menue="konto"] > button').click();
    pruef(await h.locator('.kopf [data-menue="konto"] .farbwahl').isVisible(), 'Handy: Hell/Dunkel im Konto-Menü');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nichts ragt seitlich hinaus');
    fehler.push(...h.__fehler);

    console.log('5 Lehrkraft');
    const lk = await login(b, 'lehrerin', 'lehrerin1234');
    pruef(/^Unterricht Baukasten( \d+)? Abgaben Postfach( \d+)? Tutor$/.test(await text(lk, '.kopf-nav')), 'Leiste: ' + (await text(lk, '.kopf-nav')));
    await lk.locator('.kopf-nav [data-menue="unterricht"] > button').click();
    const u = await text(lk, '.kopf-nav [data-menue="unterricht"] .menue-liste');
    pruef(['Meine Klassen', 'Meine Kurse', 'Prüfungen & Termine', 'Schüler einladen'].every((x) => u.includes(x)), 'Unterricht ▾: ' + u);
    pruef(!u.includes('Wünsche & Fragen'), 'Unterricht ▾ ohne „Wünsche & Fragen“ (Etappe 6.3)');
    await lk.locator('.kopf-nav [data-menue="stoff"] > button').click();
    const st = await text(lk, '.kopf-nav [data-menue="stoff"] .menue-liste');
    pruef(['Neues Thema', 'Meine Themen', 'Material', 'Zur Freigabe'].every((x) => st.includes(x)) && !st.includes('Hochladen'), 'Baukasten ▾: ' + st);
    pruef((await lk.locator('.kopf [data-menue="schule"]').count()) === 0, 'kein „Schule ▾“ (Rolle Schul-Admin gibt es noch nicht)');
    await keineTotenLinks(lk, await kopfLinks(lk), 'Lehrkraft');
    fehler.push(...lk.__fehler);

    console.log('6 Admin');
    const a = await login(b, 'admin', 'testtest1234');
    pruef(/^Unterricht Baukasten( \d+)? Abgaben Postfach( \d+)? Tutor Admin$/.test(await text(a, '.kopf-nav')), 'Leiste: ' + (await text(a, '.kopf-nav')));
    pruef((await a.locator('.kopf [data-menue="schule"]').count()) === 0, 'kein „Schule ▾“');
    await keineTotenLinks(a, await kopfLinks(a), 'Admin (Kopfzeile)');
    await a.goto(B + '/admin');
    const bereiche = await a.locator('.admin-leiste-gross a').evaluateAll((as) => as.map((x) => x.firstChild.textContent.trim()));
    pruef(bereiche.join(',') === 'Übersicht,Postfach,Schulen,Personen,Klassen,Pläne,KI,Inhalte,Medien,Server,System', 'Seitenleiste: ' + bereiche.join(' · '));
    // alle Seiten des bisherigen Admin-Menüs (vor Etappe 1) – keine darf verloren gehen
    const ALT = ['/admin', '/admin/faecher', '/admin/hochladen', '/admin/stoff', '/admin/klassen', '/admin/kurse', '/admin/nutzer', '/admin/einladungen', '/admin/pruefungen',
      '/admin/postfach', '/admin/anfragen', '/admin/vorschlaege', '/admin/mitschriften', '/admin/wuensche', '/admin/email', '/admin/ki', '/admin/material', '/admin/system',
      '/admin/jobs', '/admin/updates', '/admin/ueberwachung', '/admin/sicherheit', '/admin/rechtliches', '/admin/nutzung', '/admin/protokoll'];
    // dazu neue Unterpunkte im Postfach (Etappe 3c: Feedback, Etappe 4: Meldungen)
    ALT.push('/admin/feedback', '/admin/meldungen');
    const fehlt = [];
    const erreichbar = new Set();
    for (const href of ALT) {
      const r = await a.goto(B + href);
      const imMenue = await a.locator('.admin-leiste-gross a, .admin-tabs a').evaluateAll((as) => as.map((x) => x.getAttribute('href')));
      imMenue.forEach((x) => erreichbar.add(x));
      if (r.status() !== 200 || !imMenue.includes(href)) fehlt.push(`${href} (${r.status()})`);
    }
    pruef(fehlt.length === 0, `alle ${ALT.length} bisherigen Admin-Seiten im Menü (Seitenleiste oder Tabs)` + (fehlt.length ? ': fehlt ' + fehlt.join(', ') : ''));
    pruef(ALT.every((x) => erreichbar.has(x)), 'und von dort aus erreichbar');
    await a.goto(B + '/admin/kurse');
    pruef((await a.locator('.admin-leiste-gross a.aktiv').innerText()).startsWith('Schulen') && (await text(a, '.admin-tabs')).includes('Kurse'), 'Kurse: Bereich „Schulen“, Tab „Kurse“');
    const ha = await login(b, 'admin', 'testtest1234', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    pruef((await ha.locator('.unten-leiste .unten-text').allTextContents()).join(' · ') === 'Unterricht · Baukasten · Abgaben · Tutor · Admin', 'Admin am Handy: Admin-Blatt unten');
    fehler.push(...a.__fehler, ...ha.__fehler);

    pruef(fehler.length === 0, 'keine JS-Fehler ' + fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
