// Wow-Momente · Idee 2 „Abhak-Moment“ (components/wow/feier.ts, components/wow/Haken.tsx + haken.css):
// 1 Lernseite (components/seite/SeitenKopf.tsx): Kästchen im Prepped-Stil mit SVG-Haken (echte Checkbox bleibt);
//   abhaken setzt kurz .wow-frisch an Zeile und Abschnitts-Überschrift; der letzte Haken bringt .wow-lob + .wow-funken;
//   zurück- und wieder abhaken eines Punkts davor bringt keine Feier, Neuladen auch nicht
// 2 Cookie bewegung=ruhig: kein .wow-frisch, keine .wow-lob – Abhaken funktioniert trotzdem
// 3 Schalter aus (data-wow="aus" am <html>, im Browser gesetzt): kein Moment, natives Kästchen
// 4 Abgaben (app/abgaben/Abhaken.tsx): Moment bei jedem Beispiel, Feier erst beim letzten Pflicht-Beispiel
// Am Ende: Blatt weg, Häkchen der Lernseite zurückgesetzt. Mit SHOTS=1 Bilder nach /mnt/project-files/wow-bau/abhaken/
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const BILDER = '/mnt/project-files/wow-bau/abhaken/';
const SHOTS = process.env.SHOTS === '1';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}, cookies = []) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, ...cookies.map((c) => ({ ...c, url: B }))]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt, cookies) {
  const p = await neu(b, opt, cookies);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const bild = async (p, name) => { if (SHOTS) await p.screenshot({ path: BILDER + name + '.png' }).catch((e) => console.log('  (Bild nicht gespeichert:', String(e).slice(0, 80), ')')); };

const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const KURS = 2;
// die Testseite hat nur einen Abschnitt: für den Test zwei Überschriften dazu (am Ende wieder weg)
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const P130_BLOECKE = `[{"id":"p130h1","typ":"ueberschrift","text":"P130 Zweiter Abschnitt"},{"id":"p130t1","typ":"text","md":"Noch etwas Text."},{"id":"p130h2","typ":"ueberschrift","text":"P130 Dritter Abschnitt"},{"id":"p130t2","typ":"text","md":"Und noch mehr."}]`;
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p130%'), '[]'::jsonb) where ${SEITE_SQL}`);

// zählt im Browser mit, ob .wow-frisch / .wow-lob / .wow-funken auftauchen (sie verschwinden nach < 2 s wieder)
async function beobachten(p) {
  await p.evaluate(() => {
    const w = (window.__wow = { frisch: [], lob: 0, funken: 0, worte: [] });
    new MutationObserver((liste) => {
      for (const m of liste) {
        if (m.type === 'attributes' && m.target.classList?.contains('wow-frisch') && !String(m.oldValue).includes('wow-frisch')) w.frisch.push(m.target.tagName + (m.target.className.includes('bk-ueberschrift') ? '.h2' : ''));
        for (const n of m.addedNodes) {
          if (n.classList?.contains('wow-lob')) { w.lob++; w.worte.push(n.textContent); }
          if (n.classList?.contains('wow-funken')) w.funken++;
        }
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
  });
}
const stand = (p) => p.evaluate(() => ({ ...window.__wow, frisch: [...window.__wow.frisch] }));
const leeren = (p) => p.evaluate(() => { window.__wow.frisch = []; window.__wow.lob = 0; window.__wow.funken = 0; });

async function lernseite(p) {
  await p.goto(B + SEITE);
  await p.locator('.seiten-prep').waitFor({ timeout: 10000 });
  await p.waitForTimeout(300);
  // sauber starten: alles abgehakte zurück
  for (const i of await p.locator('.seiten-prep input[type=checkbox]').all()) if (await i.isChecked()) await i.uncheck();
  await p.waitForTimeout(100);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch; delete from aufgabenblatt where titel like 'P130%'`);
  bloeckeWeg();
  sql(`update stoff_seite set bloecke = bloecke || '${P130_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  let blattId = null;
  try {
    console.log('1 Lernseite: Prep-Liste abhaken');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await lernseite(s);
    const boxen = s.locator('.seiten-prep input[type=checkbox]');
    const n = await boxen.count();
    pruef(n >= 3, `Prep-Liste mit ${n} Punkten`);
    pruef((await s.locator('.seiten-prep .wow-haken-feld > input[type=checkbox] + svg.wow-haken-zeichen').count()) === n, 'jede Zeile: echte Checkbox + SVG-Haken');
    pruef((await boxen.first().evaluate((e) => getComputedStyle(e).appearance)) === 'none', 'Checkbox im Prepped-Stil (appearance: none)');
    pruef((await s.locator('.seiten-prep li label').first().getAttribute('for')) === (await boxen.first().getAttribute('id')), 'Label gehört weiter zur Checkbox');
    await beobachten(s);

    await boxen.first().check();
    const kurz = await warte(() => s.locator('.seiten-prep li').first().evaluate((e) => e.classList.contains('wow-frisch')), 500);
    pruef(kurz, 'erster Haken: Zeile hat .wow-frisch');
    pruef(await s.locator('.seiten-prep li').first().locator('svg.wow-haken-zeichen').isVisible(), 'Haken ist sichtbar');
    const masse = await s.locator('.seiten-prep li').first().evaluate((li) => ({ svg: li.querySelector('svg.wow-haken-zeichen').getBoundingClientRect().width, box: li.querySelector('input').getBoundingClientRect().width, hoehe: li.getBoundingClientRect().height }));
    pruef(masse.svg > 0 && masse.svg <= masse.box && masse.hoehe < 60, `Haken sitzt im Kästchen (Haken ${Math.round(masse.svg)} px, Kästchen ${Math.round(masse.box)} px, Zeile ${Math.round(masse.hoehe)} px)`);
    await s.waitForTimeout(900);
    let w = await stand(s);
    pruef(w.frisch.includes('LI') && w.frisch.includes('H2.h2'), `Moment an Zeile und Abschnitts-Überschrift (${w.frisch.join(',')})`);
    pruef(!(await s.locator('.seiten-prep li').first().evaluate((e) => e.classList.contains('wow-frisch'))), '.wow-frisch ist wieder weg');
    pruef(w.lob === 0 && w.funken === 0, 'erster Haken: keine Feier');
    pruef((await s.locator('.bk-seite h2.bk-ueberschrift[data-erledigt]').count()) === 1, 'Überschrift zeigt das Häkchen');

    // bis auf den letzten alles abhaken
    for (let i = 1; i < n - 1; i++) await boxen.nth(i).check();
    await s.waitForTimeout(200);
    w = await stand(s);
    pruef(w.lob === 0, 'mittlere Haken: keine Feier');
    await leeren(s);
    await boxen.nth(n - 1).check();
    await s.waitForTimeout(150);
    if (SHOTS) await bild(s, 'lernseite-feier-hell-desktop');
    w = await stand(s);
    pruef(w.lob === 1 && w.funken === 1, 'letzter Haken: .wow-lob und .wow-funken');
    pruef(w.worte[0] && w.worte[0].length > 2, `wechselndes Wort: „${w.worte[0]}“`);
    await s.waitForTimeout(1900);
    pruef((await s.locator('.wow-lob, .wow-funken').count()) === 0, 'Feier räumt sich weg');

    // Zurückhaken: keine Feier; wieder abhaken desselben Punkts → wieder alles fertig, das ist wieder der letzte Haken
    await leeren(s);
    await boxen.first().uncheck();
    await s.waitForTimeout(300);
    w = await stand(s);
    pruef(w.lob === 0 && w.funken === 0 && w.frisch.length === 0, 'Zurückhaken: kein Moment, keine Feier');

    // Neuladen mit allem abgehakt bis auf einen: keine Feier beim Laden
    await boxen.first().check();
    await s.reload();
    await s.locator('.seiten-prep').waitFor();
    await beobachten(s);
    await s.waitForTimeout(800);
    w = await stand(s);
    pruef(w.lob === 0 && w.frisch.length === 0, 'Laden mit allem abgehakt: keine Feier');
    pruef((await s.locator('.seiten-prep input[type=checkbox]:checked').count()) === n, 'Häkchen nach dem Neuladen noch da');
    // Tastatur: Leertaste hakt ab
    await boxen.first().focus();
    await s.keyboard.press('Space');
    pruef(!(await boxen.first().isChecked()), 'Tastatur (Leertaste) funktioniert');
    await s.keyboard.press('Space');
    pruef(await boxen.first().isChecked(), 'Tastatur: wieder abgehakt');
    await s.waitForTimeout(1900);

    console.log('2 Bewegung „ruhig“ (Cookie)');
    const r = await login(b, 'schueler.a', 'schueler.apass1', {}, [{ name: 'bewegung', value: 'ruhig' }]);
    seiten.push(r);
    pruef((await r.locator('html').getAttribute('data-bewegung')) === 'ruhig', '<html data-bewegung="ruhig">');
    await lernseite(r);
    await beobachten(r);
    const rb = r.locator('.seiten-prep input[type=checkbox]');
    for (let i = 0; i < n; i++) await rb.nth(i).check();
    await r.waitForTimeout(300);
    w = await stand(r);
    pruef(w.lob === 0 && w.funken === 0 && w.frisch.length === 0, 'ruhig: kein .wow-frisch, keine .wow-lob');
    pruef((await r.locator('.seiten-prep input[type=checkbox]:checked').count()) === n, 'ruhig: abgehakt ist trotzdem alles');
    for (let i = 0; i < n; i++) await rb.nth(i).uncheck();

    console.log('3 Schalter aus (data-wow="aus")');
    await lernseite(s);
    await s.evaluate(() => { document.documentElement.dataset.wow = 'aus'; });
    await beobachten(s);
    for (let i = 0; i < n; i++) await boxen.nth(i).check();
    await s.waitForTimeout(300);
    w = await stand(s);
    pruef(w.lob === 0 && w.frisch.length === 0, 'aus: kein Moment, keine Feier');
    pruef((await boxen.first().evaluate((e) => getComputedStyle(e).appearance)) !== 'none' || (await s.locator('.seiten-prep li').first().locator('svg.wow-haken-zeichen').isHidden()), 'aus: SVG-Haken weg, altes Kästchen');
    pruef((await s.locator('.seiten-prep .wow-haken-feld').first().evaluate((e) => getComputedStyle(e).display)) === 'contents', 'aus: Hülle stört das Layout nicht (display: contents)');
    for (let i = 0; i < n; i++) await boxen.nth(i).uncheck();

    console.log('4 Abgaben: Feier beim letzten Beispiel');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    await l.goto(`${B}/unterricht/kurs/${KURS}`);
    await l.locator('summary', { hasText: 'Neues Aufgabenblatt' }).click();
    await l.fill('#titel', 'P130 Abhak-Blatt');
    await l.fill('#eingabe', '7.1 7.2 7.3');
    await l.getByRole('button', { name: 'Blatt anlegen' }).click();
    await l.waitForURL(/\/unterricht\/blatt\/\d+/);
    blattId = Number(/blatt\/(\d+)/.exec(l.url())[1]);
    pruef(blattId > 0, 'Blatt angelegt');
    await s.goto(`${B}/abgaben/${blattId}`);
    await s.locator('.beispiel-haken').first().waitFor();
    pruef((await s.locator('.beispiel-haken .haken-box.wow-haken-kasten svg.wow-haken-zeichen').count()) === 3, 'Kacheln mit SVG-Haken');
    await beobachten(s);
    await s.locator('.beispiel-haken', { hasText: '7.1' }).click();
    pruef(await warte(() => s.locator('.beispiel-kachel', { hasText: '7.1' }).evaluate((e) => e.classList.contains('wow-frisch')), 500), '7.1: Kachel hat .wow-frisch');
    await s.locator('.beispiel-haken', { hasText: '7.2' }).click();
    await s.waitForTimeout(300);
    w = await stand(s);
    pruef(w.lob === 0, 'zwei von drei: keine Feier');
    // zurück und wieder: keine Feier
    await s.locator('.beispiel-haken', { hasText: '7.2' }).click();
    await s.waitForTimeout(300);
    await s.locator('.beispiel-haken', { hasText: '7.2' }).click();
    await s.waitForTimeout(300);
    w = await stand(s);
    pruef(w.lob === 0, 'zurück- und wieder abhaken (2/3): keine Feier');
    await s.locator('.beispiel-haken', { hasText: '7.3' }).click();
    await s.waitForTimeout(150);
    if (SHOTS) await bild(s, 'abgabe-feier-hell-desktop');
    w = await stand(s);
    pruef(w.lob === 1 && w.funken === 1, 'letztes Beispiel: Feier');
    await s.waitForTimeout(800);
    pruef(sql(`select count(*) from abgabe where blatt_id=${blattId}`) === '3', 'drei Haken gespeichert');
    await s.reload();
    await beobachten(s);
    await s.waitForTimeout(600);
    w = await stand(s);
    pruef(w.lob === 0 && (await s.locator('.beispiel-kachel.erledigt').count()) === 3, 'Neuladen: alles abgehakt, keine Feier');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    if (blattId) sql(`delete from aufgabenblatt where id = ${blattId}`);
    sql(`delete from aufgabenblatt where titel like 'P130%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
