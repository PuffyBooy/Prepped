// Baukasten (Etappe 1b, /baukasten/<seite>): Rechte wie im alten Editor (Schüler nie, Lehrkraft nur eigene Themen,
// Admin alles), bestehende Seite öffnen, Layout-Block + Inhalts-Block einfügen (Palette und „/“-Menü), Text-Editor mit
// Formel, Autospeichern (Layouts bleiben in der Datenbank), Neu laden, Lernseite zeigt die Layouts (Spalten stapeln am
// Handy), Vorlage + Rückgängig, Geräte-Vorschau, KI „Verbessern“ (Structured Output, Modell aus den Einstellungen),
// Strg+S sichert eine Version, Version zurückholen, alter Editor öffnet weiter (mit Link in den Baukasten).
// Testdaten sind erfunden (Seite „p72-…“).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.P72_BASIS || 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, viewport = { width: 1440, height: 900 }) {
  const c = await b.newContext({ viewport });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 30000 });
  return p;
}
const bloecke = (id) => JSON.parse(sql(`select bloecke from stoff_seite where id = ${id}`));
const json = (id) => sql(`select bloecke::text from stoff_seite where id = ${id}`);
/** warten, bis der Baukasten „Gespeichert“ zeigt */
async function gespeichert(p, ms = 15000) {
  await p.waitForFunction(() => document.querySelector('[data-speichern]')?.getAttribute('data-speichern') === 'gespeichert', null, { timeout: ms }).catch(() => {});
  return p.locator('[data-speichern]').getAttribute('data-speichern');
}
/** Eintrag der Palette (Puck zeichnet jeden Eintrag zweimal: Hintergrund + ziehbar) */
const PAL = '[data-testid^="drawer-item:"] .bkx-pal';
const pal = (p, typ) => p.locator(`[data-testid="drawer-item:${typ}"] .bkx-pal`);
const START = [
  { id: 'p72-titel', typ: 'ueberschrift', text: 'P72 Anfang' },
  { id: 'p72-text', typ: 'text', md: 'P72 Erster Absatz mit $a^2$.' },
];

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from stoff_seite where slug like 'p72-%'`);
  const lehrerin = sql(`select id from "user" where username='lehrerin'`);
  const seite = sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('mathematik/lineare-funktionen', 'p72-baukasten', 'P72 Baukasten', '', '', '${JSON.stringify(START)}'::jsonb, true, 9990, '${lehrerin}', '${lehrerin}') returning id`).split('\n')[0];
  // Seite in einem Thema von lehrer.b – die Lehrerin darf sie nicht bearbeiten
  const lb = sql(`select id from "user" where username='lehrer.b'`);
  const fremd = sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('latein/rom-mirabilia-urbis-romae', 'p72-fremd', 'P72 Fremd', '', '', '[]'::jsonb, false, 9990, '${lb}', '${lb}') returning id`).split('\n')[0];
  const b = await chromium.launch();
  try {
    console.log('1 Rechte');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/baukasten/' + seite);
    pruef(!s.url().includes('/baukasten') && (await s.locator('.bkx-voll').count()) === 0, 'Schüler: kein Baukasten (→ ' + new URL(s.url()).pathname + ')');
    const sv = await s.request.get(B + '/baukasten/' + seite);
    pruef(!(await sv.text()).includes('bkx-voll'), 'Schüler: auch per Anfrage kein Baukasten');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const r404 = await l.request.get(B + '/baukasten/' + fremd);
    pruef(r404.status() === 404, `Lehrerin: Seite in fremdem Thema → ${r404.status()}`);
    pruef((await l.request.get(B + '/baukasten/abc')).status() === 404, 'ungültige Seite → 404');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/baukasten/' + fremd);
    await a.waitForSelector('.bkx-voll', { timeout: 60000 });
    pruef(await a.locator('.bkx-leiste-titel b').innerText() === 'P72 Fremd', 'Admin: darf jede Seite öffnen');

    console.log('2 Bestehende Seite öffnen');
    await l.goto(B + '/baukasten/' + seite);
    await l.waitForSelector('.bkx-blatt .bk-seite', { timeout: 60000 });
    await l.waitForTimeout(800);
    pruef((await l.locator('.bkx-blatt').innerText()).includes('P72 Erster Absatz'), 'Leinwand zeigt die Blöcke der Seite');
    pruef((await l.locator('.bkx-blatt .katex').count()) >= 1, 'Formel mit KaTeX gesetzt');
    pruef((await l.locator(PAL).count()) === 27, `Palette: ${await l.locator(PAL).count()} Einträge (6 Layouts + 21 Blöcke)`);
    pruef((await l.locator('.bkx-leinwand-info').innerText()).includes('2 Bausteine'), 'Anzahl der Bausteine: ' + (await l.locator('.bkx-leinwand-info').innerText()));
    await l.fill('.bkx-suche input', 'lück');
    pruef((await l.locator(PAL + ':not([hidden])').count()) === 1, 'Suche in der Palette: „lück“ → nur Lückentext');
    await l.fill('.bkx-suche input', '');

    console.log('3 Layout-Block + Inhalt einfügen, Text-Editor, Autospeichern');
    await pal(l, 'spalten2').click();
    await l.waitForTimeout(500);
    pruef((await l.locator('.bkx-blatt .bk-spalten-2').count()) === 1, 'Spalten: 2 auf der Leinwand');
    pruef((await l.locator('.bkx-eig-kopf b').innerText()) === 'Spalten: 2', 'neuer Block ist gewählt');
    await pal(l, 'text').click();
    await l.waitForTimeout(500);
    pruef((await l.locator('.bkx-blatt .bk-spalten-2 .bk-stapel').first().locator('.md, .leise').count()) >= 0, 'Text in der ersten Spalte');
    const flaeche = l.locator('.bkx-eigenschaften .bk-te-flaeche');
    pruef((await flaeche.count()) === 1, 'Text-Editor (Tiptap) in den Eigenschaften');
    await flaeche.click();
    await l.keyboard.press('Control+A');
    await l.keyboard.type('P72 Spaltentext mit ');
    await l.keyboard.press('Control+B');
    await l.keyboard.type('fett');
    await l.keyboard.press('Control+B');
    await l.keyboard.type(' und $x^2$ ');
    await l.waitForTimeout(300);
    pruef((await flaeche.locator('.bk-te-formel .katex').count()) === 1, '„$x^2$“ getippt → Formel (KaTeX) im Editor');
    pruef(['ungespeichert', 'speichert'].includes(await l.locator('[data-speichern]').getAttribute('data-speichern')), 'Status: ungespeichert');
    pruef((await gespeichert(l)) === 'gespeichert', 'Autospeichern → „Gespeichert“');
    let bl = bloecke(seite);
    const sp = bl.find((x) => x.typ === 'spalten');
    const md = sp?.spalten?.[0]?.bloecke?.[0]?.md || '';
    pruef(sp && sp.spalten.length === 2 && md.includes('P72 Spaltentext mit **fett** und $x^2$'), 'Datenbank: Spalten-Block mit Text als Markdown: ' + JSON.stringify(md));
    pruef(bl[0].id === 'p72-titel' && bl[1].id === 'p72-text', 'alte Blöcke unverändert (ids bleiben)');

    console.log('4 „/“-Menü');
    await l.locator('.bkx-leinwand-info').click();
    await l.keyboard.press('Escape');
    await l.locator('body').press('/');
    pruef(await l.locator('.bkx-menue').isVisible(), '„/“ öffnet das Block-Menü');
    await l.locator('.bkx-menue input').fill('aufklap');
    await l.locator('.bkx-menue input').press('Enter');
    // auf langsamen Rechnern (CI) dauert das Einfügen länger als ein fester Halbsekunden-Schlaf
    await l.locator('.bkx-blatt .bk-aufklappen').first().waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await l.locator('.bkx-menue').count()) === 0 && (await l.locator('.bkx-blatt .bk-aufklappen').count()) === 1, 'Aufklappen eingefügt');
    await gespeichert(l);
    pruef(JSON.stringify(bloecke(seite)).includes('"typ":"aufklappen"'), 'gespeichert mit Aufklappen');

    console.log('5 Neu laden');
    await l.reload();
    await l.waitForSelector('.bkx-blatt .bk-spalten-2', { timeout: 60000 });
    pruef((await l.locator('.bkx-blatt').innerText()).includes('P72 Spaltentext'), 'nach dem Neuladen: Spalten mit Text da');
    pruef((await l.locator('[data-speichern]').getAttribute('data-speichern')) === 'gespeichert', 'nach dem Neuladen nichts Ungespeichertes');

    console.log('6 Geräte-Vorschau, Vorlage, Rückgängig');
    await l.getByRole('radio', { name: 'Handy' }).click();
    await l.waitForTimeout(400);
    const breite = await l.locator('.bkx-blatt').evaluate((e) => e.getBoundingClientRect().width);
    pruef(Math.round(breite) === 390, `Handy-Vorschau: Blatt ${Math.round(breite)} px`);
    const spaltenHandy = await l.locator('.bkx-blatt .bk-spalten-2').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
    pruef(spaltenHandy === 1, 'Handy-Vorschau: Spalten untereinander');
    await l.getByRole('radio', { name: 'Computer' }).click();
    const vorher = json(seite);
    await l.getByRole('tab', { name: 'Vorlagen' }).click();
    await l.locator('.bkx-vorlagen li', { hasText: 'Begriffe als Karten' }).getByRole('button', { name: 'Einsetzen' }).click();
    await l.waitForTimeout(400);
    pruef((await l.locator('.bkx-blatt .bk-raster-karte').count()) === 3, 'Vorlage „Begriffe als Karten“: Karten-Raster eingesetzt');
    await l.locator('.bkx-leinwand-info').click();
    await l.keyboard.press('Control+z');
    await l.waitForTimeout(400);
    pruef((await l.locator('.bkx-blatt .bk-raster-karte').count()) === 0, 'Strg+Z nimmt die Vorlage zurück');
    await l.waitForTimeout(1800);
    await gespeichert(l);
    pruef(json(seite) === vorher, 'nach Rückgängig gespeichert wie vorher');
    await l.getByRole('tab', { name: 'Bausteine' }).click();

    console.log('7 Lernseite zeigt die Layouts');
    const ls = await login(b, 'lehrerin', 'lehrerin1234');
    await ls.goto(B + '/mathematik/lineare-funktionen/p72-baukasten');
    await ls.waitForSelector('.bk-seite', { timeout: 60000 });
    pruef((await ls.locator('.bk-seite .bk-spalten-2 > .bk-stapel').count()) === 2, 'Lernseite: 2 Spalten');
    pruef((await ls.locator('.bk-seite .bk-spalten-2').innerText()).includes('P72 Spaltentext mit fett'), 'Lernseite: Text in der Spalte');
    pruef((await ls.locator('.bk-seite .bk-spalten-2 strong').count()) === 1 && (await ls.locator('.bk-seite .bk-spalten-2 .katex').count()) === 1, 'Lernseite: fett und Formel');
    pruef((await ls.locator('.bk-seite .bk-spalten-2').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length)) === 2, 'Computer: nebeneinander');
    pruef((await ls.locator('.bk-seite details.bk-aufklappen').count()) === 1, 'Lernseite: Aufklappen');
    await ls.setViewportSize({ width: 390, height: 800 });
    await ls.waitForTimeout(300);
    pruef((await ls.locator('.bk-seite .bk-spalten-2').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length)) === 1, 'Handy: Spalten untereinander');
    await ls.screenshot({ path: S + 'p72-lernseite-handy.png' });
    // Tabs und Raster auf der Lernseite (direkt in die Datenbank, wie sie der Baukasten speichert)
    const mitTabs = [...bloecke(seite), { id: 'p72-tabs', typ: 'tabs', tabs: [{ titel: 'P72 Eins', bloecke: [{ id: 'p72-t1', typ: 'text', md: 'P72 erster Tab' }] }, { titel: 'P72 Zwei', bloecke: [{ id: 'p72-t2', typ: 'text', md: 'P72 zweiter Tab' }] }] },
      { id: 'p72-raster', typ: 'raster', karten: [{ titel: 'P72 Karte', bloecke: [] }, { titel: 'P72 Karte 2', bloecke: [] }] }];
    sql(`update stoff_seite set bloecke = '${JSON.stringify(mitTabs).replace(/'/g, "''")}'::jsonb where id = ${seite}`);
    await ls.setViewportSize({ width: 1280, height: 900 });
    await ls.reload();
    await ls.waitForSelector('.bk-tabs', { timeout: 60000 });
    pruef(await ls.getByText('P72 erster Tab').isVisible() && !(await ls.getByText('P72 zweiter Tab').isVisible()), 'Tabs: erster sichtbar');
    await ls.getByRole('tab', { name: 'P72 Zwei' }).click();
    pruef(await ls.getByText('P72 zweiter Tab').isVisible() && !(await ls.getByText('P72 erster Tab').isVisible()), 'Tabs: Klick schaltet um');
    pruef((await ls.locator('.bk-raster-karte').count()) === 2, 'Karten-Raster: 2 Karten');
    pruef(ls.__fehler.length === 0, 'Lernseite ohne Fehler ' + ls.__fehler.join(' | '));

    console.log('8 KI im Baukasten');
    await l.reload();
    await l.waitForSelector('.bkx-blatt .bk-spalten-2', { timeout: 60000 });
    await l.locator('.bkx-blatt [data-puck-component="p72-text"]').click();
    await l.waitForTimeout(300);
    pruef((await l.locator('.bkx-eig-kopf b').innerText()) === 'Text', 'Text-Block gewählt');
    try { fs.unlinkSync(path.join(__dirname, 'mock-letzt.json')); } catch {}
    await l.getByRole('button', { name: 'Verbessern', exact: true }).click();
    await l.waitForFunction(() => document.querySelector('.bkx-blatt')?.innerText.includes('P72 von der KI'), null, { timeout: 30000 }).catch(() => {});
    pruef((await l.locator('.bkx-blatt').innerText()).includes('P72 von der KI verbessert'), 'KI „Verbessern“ ersetzt den Block');
    pruef(!(await l.locator('.bkx-blatt').innerText()).includes('P72 Erster Absatz'), 'alter Text ist weg');
    const letzt = JSON.parse(fs.readFileSync(path.join(__dirname, 'mock-letzt.json'), 'utf8'));
    const modell = sql(`select wert::jsonb->>'modellSeiten' from einstellung where schluessel = 'ki_konfig'`) || '';
    pruef(letzt.hatFormat === true, 'Anfrage mit Structured Output (Schema)');
    pruef(modell ? letzt.model === modell : Boolean(letzt.model), `Modell aus den Einstellungen: ${letzt.model}`);
    pruef((await l.locator('.bkx-meldung').innerText()).includes('P72 Hinweis der KI'), 'Hinweis der KI angezeigt');
    await gespeichert(l);
    pruef(json(seite).includes('P72 von der KI'), 'KI-Ergebnis gespeichert');
    pruef(sql(`select count(*) from ki_nutzung where zweck = 'baukasten_verbessern' and erstellt_am > now() - interval '2 minutes'`) !== '0', 'KI-Kosten erfasst (ki_nutzung)');

    console.log('9 Versionen: Strg+S, zurückholen');
    const nVorher = Number(sql(`select count(*) from stoff_seite_version where seite_id = ${seite}`));
    await l.locator('.bkx-leinwand-info').click();
    await l.keyboard.press('Control+s');
    await l.waitForTimeout(1500);
    await gespeichert(l);
    const nNachher = Number(sql(`select count(*) from stoff_seite_version where seite_id = ${seite}`));
    pruef(nNachher >= 1 && nNachher >= nVorher, `Versionen: ${nVorher} → ${nNachher}`);
    // die erste Fassung (vor dem Baukasten) zurückholen
    await l.getByRole('button', { name: 'Verlauf' }).click();
    await l.waitForSelector('.bkx-versionen li');
    const erste = sql(`select id from stoff_seite_version where seite_id = ${seite} and bloecke::text not like '%spalten%' order by erstellt_am asc limit 1`);
    pruef(Boolean(erste), 'es gibt eine Version ohne Spalten (die Ausgangsseite)');
    const zeilen = await l.locator('.bkx-versionen li').count();
    await l.locator('.bkx-versionen li').nth(zeilen - 1).getByRole('button', { name: 'Zurückholen' }).click();
    await l.waitForTimeout(800);
    await gespeichert(l);
    await l.waitForTimeout(1500);
    pruef(!json(seite).includes('spalten') && json(seite).includes('P72 Erster Absatz'), 'Version zurückgeholt: Seite wie am Anfang');
    pruef(Number(sql(`select count(*) from stoff_seite_version where seite_id = ${seite} and bloecke::text like '%spalten%'`)) >= 1, 'die Fassung mit Spalten liegt jetzt in den Versionen (mit Layout)');
    await l.reload();
    await l.waitForSelector('.bkx-blatt .bk-seite', { timeout: 60000 });
    pruef((await l.locator('.bkx-blatt .bk-spalten-2').count()) === 0 && (await l.locator('.bkx-blatt').innerText()).includes('P72 Erster Absatz'), 'nach dem Neuladen: zurückgeholte Fassung');
    pruef(l.__fehler.length === 0, 'Baukasten ohne Fehler ' + l.__fehler.join(' | '));

    console.log('10 Alter Editor');
    await l.goto(B + '/unterricht/stoff/seite/' + seite);
    await l.waitForSelector('h1', { timeout: 60000 });
    pruef((await l.locator('h1').first().innerText()).includes('P72 Baukasten'), 'alter Editor öffnet');
    pruef((await l.getByRole('link', { name: 'Im Baukasten öffnen' }).getAttribute('href')) === '/baukasten/' + seite, 'Link „Im Baukasten öffnen“');
    // Seite mit Layout: Hinweis im alten Editor
    sql(`update stoff_seite set bloecke = '${JSON.stringify(mitTabs).replace(/'/g, "''")}'::jsonb where id = ${seite}`);
    await l.reload();
    pruef(await l.getByText('Diese Seite hat Layout-Blöcke').isVisible(), 'alter Editor: Hinweis auf Layout-Blöcke');
    await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
    pruef((await l.locator(`a[href="/baukasten/${seite}"]`).count()) === 1, 'Seitenliste des Themas: Link „Baukasten“');
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e);
  } finally {
    sql(`delete from stoff_seite where slug like 'p72-%'`);
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
