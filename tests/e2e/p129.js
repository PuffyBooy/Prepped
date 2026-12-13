// Wow-Momente auf der öffentlichen Startseite (app/Landing.tsx, components/oeffentlich/ProbierGleich.tsx, css/wow-start.css):
// 1 „Probier's gleich“ im Startbild: falsch → Tipp (keine Lösung), Kästchen wackelt; richtig → Satz + „Nächste“, Kästchen hüpft;
//   alle 3 Aufgaben (auch per Tastatur), am Ende „Kostenlos starten“ → /registrieren. Textmarker + eine Randnotiz.
// 2 Handy 390: kein waagrechtes Scrollen, Kärtchen da, Randnotiz ausgeblendet
// 3 Cookie bewegung=ruhig: alles geht, aber ohne Animation (data-bewegung="ruhig")
// 4 Schalter wow_momente aus (SQL): kein Kärtchen, keine Markierungen (auch /funktionen), keine Randnotiz – danach wieder zurück
// Dazu /funktionen: 2 Textmarker (Lernen, Tutor)
// Mit SHOTS=1 Bilder nach /mnt/project-files/wow-bau/startseite/ (E2E_BASIS z. B. http://localhost:3201)
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const BILDER = '/mnt/project-files/wow-bau/startseite/';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 8000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');

async function neu(b, opt = {}, cookies = []) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, ...cookies.map((c) => ({ ...c, url: B }))]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  return p;
}
/** Zwischenspeicher der Schalter am Server leeren (30 s): irgendeinen Schalter im Admin speichern – hier feedback_knopf auf
 *  seinen eigenen Stand (wie p101). wow_momente selbst steht unter „Dauerhaft freigegeben“ ohne Auswahlfeld, darum per SQL. */
const FB_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'feedback_knopf'), '')`);
async function cacheLeeren(admin) {
  const wert = FB_VORHER || 'tester';
  await admin.goto(B + '/admin/tester');
  const sel = () => admin.locator('select[name="stufe-feedback_knopf"]');
  const gespeichert = () => admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
  await sel().selectOption(wert === 'alle' ? 'tester' : 'alle'); await gespeichert();
  await admin.goto(B + '/admin/tester');
  await sel().selectOption(wert); await gespeichert();
  if (!FB_VORHER) sql(`insert into funktion_schalter (schluessel, stufe) values ('feedback_knopf', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  await admin.waitForTimeout(300);
}
const karte = (p) => p.locator('.o-held [data-test=probier-gleich]');
const meldung = (p) => text(p.locator('[data-test=probier-meldung]'));
const figur = (p) => p.locator('[data-test=probier-gleich] .wow-kaestchen').getAttribute('data-z');
const antwort = (p, t) => karte(p).locator('.o-probier-wahl button', { hasText: t });
async function bild(p, name, opt = {}) { if (process.env.SHOTS) { await p.waitForTimeout(700); await p.screenshot({ path: BILDER + name, ...opt }); } }

(async () => {
  const vorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'wow_momente'), '')`);
  const b = await chromium.launch();
  const admin = await login(b, 'admin', 'testtest1234');
  try {
    if (vorher) { sql(`delete from funktion_schalter where schluessel = 'wow_momente'`); await cacheLeeren(admin); }

    console.log('1 Startseite: Probier\'s gleich');
    const g = await neu(b);
    await g.goto(B + '/');
    pruef(await karte(g).isVisible(), 'Aufgaben-Kärtchen im Startbild');
    pruef(await g.evaluate(() => !document.documentElement.dataset.wow), 'Schalter an (kein data-wow)');
    pruef((await karte(g).locator('.o-probier-frage').innerText()).includes('(x + 3)²') && (await text(karte(g).locator('.o-probier-kopf'))).includes('1 / 3'), 'Aufgabe 1 / 3: (x + 3)²');
    pruef((await karte(g).locator('.o-probier-wahl button').count()) === 3, '3 Antworten');
    pruef((await karte(g).locator('.wow-kaestchen[aria-hidden=true]').count()) === 1, 'Kästchen-Figur, aria-hidden');
    pruef((await g.locator('[data-test=probier-meldung][aria-live=polite]').count()) === 1, 'Rückmeldung mit aria-live');
    const hoehe = await g.locator('.o-held .o-innen').evaluate((e) => Math.round(e.getBoundingClientRect().height));
    const buehne = await g.locator('.o-buehne').evaluate((e) => Math.round(e.getBoundingClientRect().height));
    pruef(hoehe <= buehne + 140, `Startbild am Desktop nicht unnötig hoch: ${hoehe}px (Bühne ${buehne}px)`);
    await bild(g, 'start-desktop-hell.png');

    await antwort(g, 'x² + 9').click();
    pruef((await meldung(g)).includes('2ab in der Mitte') && !(await meldung(g)).includes('6x'), 'falsch → Tipp statt Lösung: ' + await meldung(g));
    pruef((await figur(g)) === 'falsch', 'Kästchen wackelt (data-z=falsch)');
    pruef((await karte(g).getByRole('button', { name: 'Nächste' }).count()) === 0, 'kein „Nächste“ bei falsch');
    pruef(await antwort(g, 'x² + 9').evaluate((e) => e.classList.contains('o-nein') && !e.disabled), 'falsche Antwort markiert, Rest bleibt wählbar');
    await bild(g, 'start-falsch-tipp.png', { clip: { x: 0, y: 380, width: 760, height: 420 } });
    await antwort(g, 'x² + 6x + 9').click();
    pruef((await meldung(g)).startsWith('Richtig.'), 'richtig → kurzer Satz: ' + await meldung(g));
    pruef((await figur(g)) === 'richtig', 'Kästchen hüpft (data-z=richtig)');
    pruef(await karte(g).getByRole('button', { name: 'Nächste' }).isVisible(), '„Nächste“ da');
    pruef(await g.evaluate(() => document.activeElement?.textContent === 'Nächste'), 'Fokus auf „Nächste“');
    pruef((await karte(g).locator('.o-probier-wahl button[disabled]').count()) === 3, 'Antworten gesperrt');
    await bild(g, 'start-richtig.png', { clip: { x: 0, y: 380, width: 760, height: 420 } });

    // Aufgabe 2 ganz mit der Tastatur
    await g.keyboard.press('Enter');
    pruef(await warte(async () => (await karte(g).getAttribute('data-aufgabe')) === '2'), 'Enter auf „Nächste“ → Aufgabe 2');
    pruef((await karte(g).locator('.o-probier-frage').innerText()).includes('(a − 5)²') && (await meldung(g)).includes('Tipp, keine Lösung'), '(a − 5)², Meldung zurückgesetzt');
    pruef(await g.evaluate(() => document.activeElement?.closest('.o-probier-wahl') !== null), 'Fokus auf der ersten Antwort');
    await g.keyboard.press('Tab'); await g.keyboard.press('Enter');
    pruef((await meldung(g)).includes('Vorzeichen'), 'Tastatur: a² + 10a + 25 → Tipp zum Vorzeichen');
    await g.keyboard.press('Tab'); await g.keyboard.press('Enter');
    pruef((await meldung(g)).startsWith('Genau.'), 'Tastatur: a² − 10a + 25 richtig');
    await g.keyboard.press('Enter');
    pruef(await warte(async () => (await karte(g).getAttribute('data-aufgabe')) === '3'), 'Aufgabe 3');

    await antwort(g, '2x² + 4x + 1').click();
    pruef((await meldung(g)).includes('mitquadriert'), 'falsch → Tipp: ' + await meldung(g));
    await antwort(g, '4x² + 2x + 1').click();
    pruef((await meldung(g)).includes('Mischglied nach'), 'zweiter Tipp: ' + await meldung(g));
    await antwort(g, '4x² + 4x + 1').click();
    const ende = karte(g).getByRole('link', { name: 'Kostenlos starten' });
    pruef((await meldung(g)).startsWith('Sitzt.') && (await ende.getAttribute('href')) === '/registrieren', 'Ende: Satz + „Kostenlos starten“ → /registrieren');
    pruef((await karte(g).getByRole('button', { name: 'Nächste' }).count()) === 0, 'kein „Nächste“ mehr');
    pruef(await g.evaluate(() => document.activeElement?.getAttribute('href') === '/registrieren'), 'Fokus auf dem Link');
    await bild(g, 'start-ende.png', { clip: { x: 0, y: 380, width: 760, height: 440 } });

    console.log('1b Textmarker und Randnotiz');
    pruef((await g.locator('main mark.wow-marker').count()) === 4, '4 Textmarker (So funktioniert\'s, Funktionen ×2, Tutor)');
    await g.locator('#so-gehts .o-lead').scrollIntoViewIfNeeded();
    pruef(await warte(async () => (await g.locator('#so-gehts mark.wow-marker.an').count()) === 1), '„macht ihn lernbar“ angestrichen, sobald es im Bild ist');
    const notiz = g.locator('#so-gehts .o-schritt').nth(2).locator('.wow-randnotiz');
    pruef((await g.locator('.wow-randnotiz').count()) === 1 && (await text(notiz)) === 'der beste Teil', 'genau eine Randnotiz: „der beste Teil“ bei Schritt 3');
    pruef(await warte(async () => notiz.evaluate((e) => e.classList.contains('an'))), 'Randnotiz erscheint');
    await g.waitForTimeout(900);
    await bild(g, 'start-schritte-randnotiz.png');
    await g.locator('#funktionen .o-lead').scrollIntoViewIfNeeded();
    pruef(await warte(async () => (await g.locator('#funktionen mark.wow-marker.an').count()) === 2), 'Funktionen: 2 Stellen angestrichen');
    await g.locator('#tutor .o-lead').first().scrollIntoViewIfNeeded();
    pruef(await warte(async () => (await g.locator('#tutor mark.wow-marker.an').count()) === 1), 'Tutor: „den Tipp, der dir fehlt“');
    await g.waitForTimeout(900);
    await bild(g, 'start-tutor-marker.png');
    fehler.push(...g.__fehler);

    if (process.env.SHOTS) {
      const d = await neu(b, { colorScheme: 'dark' }, [{ name: 'farbmodus', value: 'dark' }]);
      await d.goto(B + '/');
      await bild(d, 'start-desktop-dunkel.png');
      await antwort(d, 'x² + 3x + 9').click();
      await bild(d, 'start-falsch-dunkel.png', { clip: { x: 0, y: 380, width: 760, height: 420 } });
      await d.locator('#so-gehts').scrollIntoViewIfNeeded(); await d.waitForTimeout(1200);
      await bild(d, 'start-schritte-dunkel.png');
      await d.locator('#tutor .o-lead').first().scrollIntoViewIfNeeded(); await d.waitForTimeout(1200);
      await bild(d, 'start-tutor-dunkel.png');
      fehler.push(...d.__fehler);
    }

    console.log('1c /funktionen: 2 Textmarker');
    await g.goto(B + '/funktionen');
    pruef((await g.locator('main mark.wow-marker').count()) === 2 && (await g.locator('#lernen mark.wow-marker').innerText()) === 'wirklich lernen kannst', '„wirklich lernen kannst“ und „selbst draufkommst“');
    await g.locator('#lernen .o-lead').first().scrollIntoViewIfNeeded();
    pruef(await warte(async () => (await g.locator('#lernen mark.wow-marker.an').count()) === 1), 'angestrichen');
    await g.waitForTimeout(900);
    await bild(g, 'funktionen-marker.png');

    console.log('2 Handy 390');
    for (const schema of ['light', 'dark']) {
      const h = await neu(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: schema }, [{ name: 'farbmodus', value: schema }]);
      await h.goto(B + '/');
      if (schema === 'light') {
        pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'kein waagrechtes Scrollen');
        pruef(await karte(h).isVisible(), 'Kärtchen da');
        const kb = await karte(h).boundingBox();
        pruef(kb.x >= 0 && kb.x + kb.width <= 390, 'Kärtchen passt in die Breite');
        pruef(!(await h.locator('.wow-randnotiz').isVisible()), 'Randnotiz am Handy ausgeblendet (würde sonst überdecken)');
        await antwort(h, 'x² + 9').tap();
        pruef((await meldung(h)).includes('2ab'), 'Antippen geht: Tipp');
      }
      await karte(h).scrollIntoViewIfNeeded();
      await bild(h, `start-handy-${schema === 'light' ? 'hell' : 'dunkel'}.png`);
      if (schema === 'light') {
        await h.locator('#so-gehts').scrollIntoViewIfNeeded(); await h.waitForTimeout(1000);
        await bild(h, 'start-handy-schritte.png');
      }
      fehler.push(...h.__fehler);
    }

    console.log('3 Bewegung ruhig (Cookie)');
    const r = await neu(b, {}, [{ name: 'bewegung', value: 'ruhig' }]);
    await r.goto(B + '/');
    pruef(await r.evaluate(() => document.documentElement.dataset.bewegung === 'ruhig'), 'html data-bewegung="ruhig"');
    pruef(await karte(r).isVisible(), 'Kärtchen trotzdem da');
    const animation = () => r.locator('[data-test=probier-gleich] .wow-kaestchen .k').evaluate((e) => getComputedStyle(e).animationName);
    pruef((await animation()) === 'none', 'Kästchen atmet nicht');
    await antwort(r, 'x² + 3x + 9').click();
    pruef((await meldung(r)).includes('nicht ab') && (await figur(r)) === 'falsch' && (await animation()) === 'none', 'falsch: Tipp, Welle statt Haken, aber kein Wackeln');
    pruef((await antwort(r, 'x² + 3x + 9').evaluate((e) => getComputedStyle(e).animationName)) === 'none', 'Antwort-Knopf wackelt nicht');
    await antwort(r, 'x² + 6x + 9').click();
    pruef((await meldung(r)).startsWith('Richtig.') && (await animation()) === 'none', 'richtig: Satz, aber kein Hüpfen');
    pruef(await karte(r).getByRole('button', { name: 'Nächste' }).isVisible(), '„Nächste“ da');
    await r.locator('#funktionen .o-lead').scrollIntoViewIfNeeded();
    pruef(await warte(async () => (await r.locator('#funktionen mark.wow-marker.an').count()) === 2), 'Textmarker sofort da');
    pruef((await r.locator('#funktionen mark.wow-marker').first().evaluate((e) => getComputedStyle(e).transitionDuration)) === '0s', 'ohne Strich-Animation');
    fehler.push(...r.__fehler);

    console.log('4 Schalter wow_momente aus');
    sql(`insert into funktion_schalter (schluessel, stufe) values ('wow_momente', 'aus') on conflict (schluessel) do update set stufe = 'aus'`);
    await cacheLeeren(admin);
    const a = await neu(b);
    await a.goto(B + '/');
    pruef(await a.evaluate(() => document.documentElement.dataset.wow === 'aus'), 'html data-wow="aus"');
    pruef((await a.locator('[data-test=probier-gleich]').count()) === 0, 'kein Aufgaben-Kärtchen');
    pruef((await a.locator('mark').count()) === 0, 'keine Markierungen');
    pruef((await a.locator('.wow-randnotiz').count()) === 0, 'keine Randnotiz');
    pruef((await text(a.locator('#funktionen .o-lead'))) === 'Aus deinem eigenen Stoff, nicht aus irgendeinem Lehrbuch. Darum passt es genau zu deiner Schularbeit.', 'Text unverändert');
    pruef((await a.locator('h1').innerText()).replace(/\s+/g, ' ').includes('Schularbeit am Freitag? Passt.') && (await a.locator('.o-buehne').isVisible()), 'Startbild wie vorher');
    await bild(a, 'start-schalter-aus.png');
    await a.goto(B + '/funktionen');
    pruef((await a.locator('mark').count()) === 0, '/funktionen: keine Markierungen');
    fehler.push(...a.__fehler);
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  } finally {
    // Schalter wie vorher (ohne Zeile = Vorgabe „fertig“)
    try {
      if (vorher) sql(`update funktion_schalter set stufe = '${vorher}' where schluessel = 'wow_momente'`);
      else sql(`delete from funktion_schalter where schluessel = 'wow_momente'`);
      await cacheLeeren(admin);
      const z = await neu(b);
      await z.goto(B + '/');
      pruef((await karte(z).count()) === (['aus', 'tester', 'schule'].includes(vorher) ? 0 : 1), 'Schalter zurückgesetzt');
    } catch (e) { fail++; console.log('  ✗ Zurücksetzen:', e.message); }
    await b.close();
  }
  for (const f of fehler) { fail++; console.log('  ✗ Fehler im Browser:', f); }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
