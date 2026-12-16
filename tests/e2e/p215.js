// p215 · Tafel-Modus (Schalter „tafel_modus“, Vorgabe tester; components/seite/Tafel.tsx, lib/tafel.ts):
// Gruppen-Lernstoff per SQL (Fach mathematik): Überschrift, Text mit drei Absätzen, Graph, Quiz (bleibt auf der Seite),
// zweite Überschrift, Kasten → 7 Schritte an der Tafel.
// Personen: p215.t (Tester), p215.n (kein Tester)
// 1 Knopf „Tafel“ in der oberen Leiste nur mit Schalter (Tester ja, Nicht-Tester nein)
// 2 Öffnen: Vollbild-Dialog, Zähler 1 / 7, Weiter/Zurück per Knopf, Leertaste, Pfeil rechts/links, Text absatzweise,
//   Überschrift wischt die Tafel, Quiz nicht an der Tafel, am Ende „Fertig“ + „Nochmal von vorne“, Escape schließt,
//   Fokus zurück auf den Knopf; „Automatisch“ schaltet weiter
// 3 Handy (hell, dunkel): kein waagrechtes Scrollen, Knöpfe unten groß
// 4 keine Fehler in der Konsole
// Mit SHOTS=1 Bilder nach /mnt/project-files/bessere-erklaerungen/tafel/. Am Ende: Personen, Gruppe, Thema, Seite weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const BILDER = '/mnt/project-files/bessere-erklaerungen/tafel/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 10000) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).trim() : '');

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('console', (m) => { if (m.type() === 'error') p.__fehler.push('console: ' + m.text() + ' @ ' + p.url()); });
  return p;
}
async function login(b, n, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', 'schueler.apass1'); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
if (process.env.SHOTS) fs.mkdirSync(BILDER, { recursive: true });
const bild = async (p, name) => { if (!process.env.SHOTS) return; await p.waitForTimeout(1400); await p.screenshot({ path: BILDER + name + '.png' }); };

const PERSONEN = [['p215.t', true], ['p215.n', false]];
const THEMA = 'mathematik/p215-gruppe';
const SEITE = `/${THEMA}/p215-tafel`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const BLOECKE = [
  { id: 'p215-u1', typ: 'ueberschrift', text: 'P215 Lineare Funktionen' },
  { id: 'p215-t1', typ: 'text', md: 'P215 ERSTER Absatz: Eine lineare Funktion hat die Form $f(x) = k \\cdot x + d$.\n\nP215 ZWEITER Absatz: Die Steigung k sagt, wie steil die Gerade ist und in welche Richtung sie geht.\n\nP215 DRITTER Absatz: Der Wert d ist der Schnittpunkt mit der y-Achse, also f(0).' },
  { id: 'p215-g1', typ: 'graph', titel: 'P215 Graph', text: 'Verändere k und d.', art: 'linear', k: 2, d: 1, a: 1, b: 0, c: 0, xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
  { id: 'p215-q1', typ: 'quiz', titel: 'P215 QUIZ', fragen: [{ frage: 'Was ist k?', antworten: ['Steigung', 'Abschnitt'], richtig: 0, erklaerung: '' }] },
  { id: 'p215-u2', typ: 'ueberschrift', text: 'P215 Zusammenfassung' },
  { id: 'p215-k1', typ: 'kasten', art: 'merke', titel: '', md: 'P215 MERKE: k ist die Steigung, d der Abschnitt auf der y-Achse.' },
];

function aufraeumen() {
  sql(`delete from seitenaufruf where thema_id like '%/p215-%';
    delete from seiten_ansicht where seite_id in (select id from stoff_seite where slug like 'p215-%');
    delete from stoff_seite where slug like 'p215-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p215-gruppe';
    delete from klasse where name = 'p215-Lerngruppe';
    delete from "user" where username like 'p215.%';
    insert into funktion_schalter (schluessel, stufe) values ('tafel_modus', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null;
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P215', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const T = uid('p215.t');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p215-Lerngruppe', '2026/27', 'P215-TAFEL', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${uid('p215.n')}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p215-gruppe', 'P215 Funktionen', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, false)`);
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p215-tafel', 'P215 Geraden', '', '', '${JSON.stringify(BLOECKE).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 Knopf nur mit Schalter');
    const n = await login(b, 'p215.n');
    seiten.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await n.locator('.tafel-knopf').count()) === 0, 'Nicht-Tester: kein Knopf „Tafel“');

    const t = await login(b, 'p215.t');
    seiten.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('.bk-seite', { timeout: 15000 });
    const knopf = t.locator('.thema-leiste .tafel-knopf');
    pruef(await knopf.isVisible(), 'Tester: Knopf „Tafel“ in der oberen Leiste');
    pruef((await text(knopf)) === 'Tafel', 'Knopf heißt „Tafel“');
    await bild(t, 'seite-mit-knopf-desktop-hell');

    console.log('2 Tafel: Schritte, Tastatur, Ende, Escape');
    await knopf.click();
    const d = t.locator('dialog.tafel');
    pruef(await warte(() => d.isVisible()), 'Tafel geht auf (Dialog)');
    pruef(await d.evaluate((e) => e.open && e.matches(':modal')), 'Dialog ist modal');
    const vb = await d.boundingBox();
    pruef(vb && vb.width >= 1290 && vb.height >= 890, `Vollbild (${vb && Math.round(vb.width)}×${vb && Math.round(vb.height)})`);
    const zaehler = d.locator('.tafel-zaehler');
    pruef((await text(zaehler)) === '1 / 7', `Zähler 1 / 7 (${await text(zaehler)})`);
    pruef(await d.locator('h2.tafel-kreide', { hasText: 'P215 Lineare Funktionen' }).isVisible(), 'Überschrift als Tafel-Überschrift');
    pruef((await d.getByText('P215 ERSTER').count()) === 0, 'Text noch nicht da');
    const bg = await d.evaluate((e) => getComputedStyle(e).backgroundColor);
    pruef(bg === 'rgb(29, 41, 37)', `dunkle Schiefertafel (${bg})`);
    pruef(await d.getByRole('button', { name: 'Weiter' }).evaluate((e) => e === document.activeElement), 'Fokus auf „Weiter“');

    await d.getByRole('button', { name: 'Weiter' }).click();
    pruef((await text(zaehler)) === '2 / 7', 'Weiter-Knopf → 2 / 7');
    pruef(await d.getByText('P215 ERSTER').isVisible() && (await d.getByText('P215 ZWEITER').count()) === 0, 'Text absatzweise: erster Absatz');
    await t.keyboard.press('ArrowRight');
    pruef((await text(zaehler)) === '3 / 7', 'Pfeil rechts → 3 / 7');
    pruef(await d.getByText('P215 ZWEITER').isVisible() && await d.getByText('P215 ERSTER').isVisible(), 'zweiter Absatz dazu, erster bleibt stehen');
    pruef((await d.locator('.tafel-alt').count()) === 2, 'Bisheriges abgeblendet');
    await t.keyboard.press('ArrowLeft');
    pruef((await text(zaehler)) === '2 / 7', 'Pfeil links → 2 / 7');
    pruef((await d.getByText('P215 ZWEITER').count()) === 0, 'zurück: zweiter Absatz wieder weg');
    await d.locator('.tafel-flaeche').click({ position: { x: 5, y: 5 } });
    await t.keyboard.press(' ');
    pruef((await text(zaehler)) === '3 / 7', 'Leertaste → 3 / 7');
    await d.getByRole('button', { name: 'Zurück' }).click();
    pruef((await text(zaehler)) === '2 / 7', 'Zurück-Knopf → 2 / 7');
    await t.keyboard.press('ArrowRight');
    await t.keyboard.press('ArrowRight');
    await t.keyboard.press('ArrowRight');
    pruef((await text(zaehler)) === '5 / 7', 'Graph-Schritt 5 / 7 (nach drei Absätzen)');
    pruef(await warte(() => d.locator('.tafel-neu svg').first().isVisible()), 'Graph mit SVG an der Tafel');
    await bild(t, 'tafel-graph-desktop');
    await t.keyboard.press('ArrowRight');
    pruef((await text(zaehler)) === '6 / 7', '6 / 7: neue Überschrift');
    pruef(await d.locator('h2.tafel-kreide', { hasText: 'P215 Zusammenfassung' }).isVisible(), 'zweite Überschrift');
    pruef((await d.getByText('P215 ERSTER').count()) === 0, 'Überschrift wischt die Tafel');
    pruef((await d.getByText('P215 QUIZ').count()) === 0, 'Quiz nicht an der Tafel');
    await t.keyboard.press('ArrowRight');
    pruef(await d.getByText('P215 MERKE').isVisible(), 'Kasten an der Tafel');
    await bild(t, 'tafel-kasten-desktop');
    pruef((await text(d.locator('.tafel-weiter'))) === 'Fertig', 'letzter Schritt: Knopf „Fertig“');
    await d.locator('.tafel-weiter').click();
    pruef(await d.getByText('Alles an der Tafel.').isVisible(), 'Schluss: „Alles an der Tafel.“');
    pruef(await d.getByText('Eine Übung wartet auf der Seite.').isVisible(), 'Schluss: Hinweis auf die Übung');
    const nochmal = d.getByRole('button', { name: 'Nochmal von vorne' });
    pruef(await nochmal.isVisible(), '„Nochmal von vorne“');
    await bild(t, 'tafel-ende-desktop');
    await nochmal.click();
    pruef((await text(zaehler)) === '1 / 7', 'von vorne: 1 / 7');

    // Automatisch: nach ein paar Sekunden von selbst weiter, Pause hält an
    await d.getByRole('button', { name: 'Automatisch' }).click();
    pruef(await warte(async () => (await text(zaehler)) === '2 / 7', 8000), 'Automatisch → 2 / 7');
    await d.getByRole('button', { name: 'Pause' }).click();
    const stand = await text(zaehler);
    await t.waitForTimeout(4500);
    pruef((await text(zaehler)) === stand, 'Pause hält an');

    await t.keyboard.press('Escape');
    pruef(await warte(async () => (await d.count()) === 0), 'Escape schließt');
    pruef(await knopf.evaluate((e) => e === document.activeElement), 'Fokus zurück auf „Tafel“');
    pruef(await t.evaluate(() => document.documentElement.style.overflow !== 'hidden'), 'Seite scrollt wieder');

    // Dunkles Theme: Tafel gleich dunkel
    await t.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await knopf.click();
    pruef(await warte(() => d.isVisible()), 'dunkel: Tafel geht auf');
    pruef((await d.evaluate((e) => getComputedStyle(e).backgroundColor)) === 'rgb(29, 41, 37)', 'dunkel: dieselbe Tafel');
    await t.keyboard.press('ArrowRight');
    await bild(t, 'tafel-text-desktop-dunkel');
    await t.keyboard.press('Escape');

    console.log('3 Handy');
    for (const [name, opt] of [['handy-hell', {}], ['handy-dunkel', { colorScheme: 'dark' }]]) {
      const h = await login(b, 'p215.t', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
      seiten.push(h);
      await h.goto(B + SEITE);
      await h.waitForSelector('.bk-seite', { timeout: 15000 });
      const k = h.locator('.thema-leiste .tafel-knopf');
      pruef(await k.isVisible(), `${name}: Knopf sichtbar`);
      const breit0 = await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      pruef(breit0 <= 1, `${name}: Seite ohne waagrechtes Scrollen (${breit0})`);
      await k.tap();
      const hd = h.locator('dialog.tafel');
      await hd.waitFor({ timeout: 5000 });
      for (let x = 0; x < 3; x++) await hd.locator('.tafel-weiter').tap();
      pruef((await text(hd.locator('.tafel-zaehler'))) === '4 / 7', `${name}: 4 / 7 per Tippen`);
      const breit = await hd.evaluate((e) => {
        const f = e.querySelector('.tafel-flaeche');
        return Math.max(f.scrollWidth - f.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth, e.scrollWidth - e.clientWidth);
      });
      pruef(breit <= 1, `${name}: Tafel ohne waagrechtes Scrollen (${breit})`);
      const wb = await hd.locator('.tafel-weiter').boundingBox();
      pruef(wb && wb.height >= 48 && wb.y + wb.height <= 844 && wb.y > 844 * 0.75, `${name}: „Weiter“ unten groß (${wb && Math.round(wb.height)} px)`);
      await bild(h, `tafel-${name}`);
      await hd.locator('.tafel-zu').tap();
      pruef(await warte(async () => (await hd.count()) === 0), `${name}: Schließen-Knopf`);
    }

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
