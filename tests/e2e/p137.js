// „Prepped denkt mit“ (Schalter „mitdenken“) · Tipp im richtigen Moment + „Warum falsch?“
//   components/mitdenken/TippAngebot.tsx, components/mitdenken/WarumFalsch.tsx, lib/fehler-diagnose.ts,
//   app/uebungen/warum-falsch.ts (KI nur, wenn keine Regel passt – Mock: tests/e2e/mock.js, „P137 KI“)
// 1 Rechnen (Lernseite lineare-funktionen, schueler.a): fünf falsche Ergebnisse → „Warum falsch?“ erkennt Vorzeichen,
//   Faktor 10, Zwischenergebnis, vertauschte Ziffern ohne KI; das fünfte fragt die KI (Prompt nach mock-warum.json)
// 2 Tipp-Angebot nach zweimal falsch: nur eines auf der Seite, „Tipp zeigen“ deckt Tipp 1 auf, danach kommt das nächste,
//   „Lass mich“ blendet es aus und es kommt keines mehr
// 3 Lückentext: Umlaut, vertauschte Buchstaben, vergessenes Mischglied (binomische Formel)
// 4 Tipp-Angebot nach 60 Sekunden ohne Eingabe (Uhr von Playwright vorgespult), Handy-Breite, dunkel
// 5 Fehlerheft: „Warum falsch?“ neben den Einträgen (Regel und KI)
// 6 Schalter aus: kein Knopf, kein Angebot – wie vorher
// Am Ende: Bausteine und Fehlerheft-Einträge weg, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const K = 'mitdenken';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const A = sql(`select id from "user" where username = 'schueler.a'`);
const MOCK_WARUM = __dirname + '/mock-warum.json';

// Rechnen mit festen Zahlen (a = 12, b = 5 → 63); Tipps nur bei Aufgabe 1 und 2
const aufgabe = (n, tipps) => ({ frage: `P137 Aufgabe ${n}: Berechne {a} · {b} + 3.`, variablen: [{ name: 'a', min: 12, max: 12, schritt: 1 }, { name: 'b', min: 5, max: 5, schritt: 1 }], ergebnis: 'a*b+3', einheit: '', stellen: 0, loesung: '', tipps });
const P137_BLOECKE = JSON.stringify([
  { id: 'p137r', typ: 'rechnen', titel: 'P137 Rechnen', aufgaben: [aufgabe(1, ['P137 Tipp eins: Punkt vor Strich.', 'P137 Tipp zwei']), aufgabe(2, ['P137 Tipp B']), aufgabe(3, []), aufgabe(4, []), aufgabe(5, [])] },
  { id: 'p137l', typ: 'lueckentext', titel: 'P137 Lücken', text: 'P137 Ein [[Würfel]] hat sechs Flächen. P137 Die Hauptstadt ist [[Wien]]. P137 Binom: (a+b)² = [[a^2+2ab+b^2]].' },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p137%'), '[]'::jsonb) where ${SEITE_SQL}`);
const fehlerheftWeg = () => sql(`delete from fehlerheft where user_id = '${A}' and (frage like '%P137%' or schluessel like '%p137%' or block->>'id' like '%p137%')`);

/** Stufe des Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${K}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

const rechnen = (p) => p.locator('section.bk-rechnen', { hasText: 'P137 Rechnen' });
const luecken = (p) => p.locator('section.bk-lueckentext', { hasText: 'P137 Lücken' });
async function seite(p) {
  await p.goto(B + SEITE);
  await rechnen(p).waitFor({ timeout: 15000 });
  await p.waitForTimeout(300);
}
/** „Warum falsch?“ in einem Element klicken und die Antwort lesen */
async function warum(el) {
  await el.locator('.warum-knopf').click();
  const t = el.locator('.warum-text');
  await warte(async () => (await t.innerText()).trim().length > 5, 15000);
  return (await t.innerText()).trim();
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  fehlerheftWeg();
  try { fs.unlinkSync(MOCK_WARUM); } catch {}
  sql(`update stoff_seite set bloecke = bloecke || '${P137_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Rechnen: „Warum falsch?“ ohne und mit KI');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await seite(s);
    pruef((await s.locator('html').getAttribute('data-mitdenken')) !== null, '<html data-mitdenken> ist gesetzt');
    const r = rechnen(s);
    const li = r.locator('ol > li');
    pruef((await li.count()) === 5, 'fünf Rechenaufgaben');
    pruef((await r.locator('.tipp-angebot').count()) === 0, 'am Anfang kein Tipp-Angebot');
    const falsch = ['-63', '630', '60', '36', '17'];
    for (let i = 0; i < 5; i++) await li.nth(i).locator('input.bk-zahl').fill(falsch[i]);
    await r.getByRole('button', { name: 'Prüfen', exact: true }).click();
    await r.locator('.warum-knopf').first().waitFor({ timeout: 5000 });
    pruef((await r.locator('.warum-knopf').count()) === 5, 'jede falsche Aufgabe hat „Warum falsch?“');
    pruef((await r.locator('.warum-text[role="status"][aria-live="polite"]').count()) === 5, 'Antwort-Bereich mit role=status, aria-live=polite');
    const erwartet = [/Vorzeichen/, /10-mal zu groß/, /Zwischenergebnis/, /Ziffern sind vertauscht/];
    for (let i = 0; i < 4; i++) {
      const t = await warum(li.nth(i));
      pruef(erwartet[i].test(t) && !t.includes('63'), `Aufgabe ${i + 1} (${falsch[i]}): „${t}“`);
      pruef((await li.nth(i).locator('.warum-knopf').count()) === 0, `Aufgabe ${i + 1}: Knopf verschwindet nach dem Klick`);
    }
    pruef(!fs.existsSync(MOCK_WARUM), 'die Regeln brauchen keine KI');
    const tKi = await warum(li.nth(4));
    pruef(tKi.includes('P137 KI') && tKi.includes('Tutor-Frage'), `ohne passende Regel erklärt die KI: „${tKi.slice(0, 90)}“`);
    let mw = null;
    try { mw = JSON.parse(fs.readFileSync(MOCK_WARUM, 'utf8')); } catch {}
    pruef(mw && mw.texte.includes('P137 Aufgabe 5') && mw.texte.includes('<antwort>\n17\n</antwort>') && mw.texte.includes('Verrate die richtige Lösung NICHT') && mw.hatFormat, 'KI-Anfrage: Frage, Antwort, Lösung, Regel „nicht verraten“, strukturiert');

    console.log('2 Tipp-Angebot nach zweimal falsch');
    pruef((await r.locator('.tipp-angebot').count()) === 0, 'nach einmal falsch: kein Angebot');
    await r.getByRole('button', { name: 'Nochmal', exact: true }).click();
    await s.waitForTimeout(300);
    pruef((await r.locator('.tipp-angebot').count()) === 0, 'nach „Nochmal“ mit einmal falsch: noch kein Angebot');
    await r.getByRole('button', { name: 'Prüfen', exact: true }).click(); // leer = wieder falsch
    await r.getByRole('button', { name: 'Nochmal', exact: true }).click();
    const angebot = r.locator('.tipp-angebot');
    pruef(await warte(async () => (await angebot.count()) === 1, 5000), 'nach zweimal falsch: genau ein Angebot auf der Seite');
    pruef((await li.nth(0).locator('.tipp-angebot').count()) === 1, 'das Angebot steht bei Aufgabe 1');
    pruef((await angebot.getAttribute('role')) === 'status' && (await angebot.getAttribute('aria-live')) === 'polite', 'Angebot: role=status, aria-live=polite');
    pruef((await angebot.innerText()).includes('Hängst du? Ersten Tipp zeigen?'), `Text: „${(await angebot.innerText()).replace(/\s+/g, ' ').trim()}“`);
    pruef((await li.nth(2).locator('.tipp-angebot, .bk-tipps').count()) === 0, 'Aufgabe ohne Tipps: kein Angebot');
    await angebot.getByRole('button', { name: 'Tipp zeigen' }).click();
    pruef(await warte(async () => (await li.nth(0).locator('.bk-tipp').count()) === 1, 3000), '„Tipp zeigen“ deckt Tipp 1 auf');
    pruef((await li.nth(0).locator('.bk-tipp').innerText()).includes('P137 Tipp eins'), 'es ist der erste Tipp');
    pruef((await li.nth(0).locator('.tipp-angebot').count()) === 0, 'Angebot bei Aufgabe 1 ist weg');
    pruef(await warte(async () => (await li.nth(1).locator('.tipp-angebot').count()) === 1, 3000), 'jetzt kommt das Angebot bei Aufgabe 2');
    await li.nth(1).locator('.tipp-angebot').getByRole('button', { name: 'Lass mich' }).click();
    await s.waitForTimeout(1200);
    pruef((await r.locator('.tipp-angebot').count()) === 0, '„Lass mich“: ausgeblendet, kein weiteres Angebot');
    pruef((await li.nth(1).locator('.bk-tipp').count()) === 0, '„Lass mich“ deckt keinen Tipp auf');
    // nochmal zweimal falsch: höchstens ein Angebot je Aufgabe
    for (let k = 0; k < 2; k++) {
      await r.getByRole('button', { name: 'Prüfen', exact: true }).click();
      await r.getByRole('button', { name: 'Nochmal', exact: true }).click();
    }
    await s.waitForTimeout(800);
    pruef((await r.locator('.tipp-angebot').count()) === 0, 'jede Aufgabe bekommt höchstens ein Angebot');

    console.log('3 Lückentext');
    const l = luecken(s);
    const eingaben = l.locator('input.bk-luecke');
    await eingaben.nth(0).fill('Wuerfel');
    await eingaben.nth(1).fill('Wein');
    await eingaben.nth(2).fill('a^2+b^2');
    await l.getByRole('button', { name: 'Prüfen', exact: true }).click();
    const wraps = l.locator('.bk-luecke-wrap');
    await l.locator('.warum-knopf').first().waitFor({ timeout: 5000 });
    pruef((await l.locator('.warum-knopf').count()) === 3, 'drei falsche Lücken, drei Knöpfe');
    const lt = [];
    for (let i = 0; i < 3; i++) lt.push(await warum(wraps.nth(i)));
    pruef(/Umlaute/.test(lt[0]), `Umlaut: „${lt[0]}“`);
    pruef(/Buchstaben sind vertauscht/.test(lt[1]), `vertauscht: „${lt[1]}“`);
    pruef(/Mischglied/.test(lt[2]) && !lt[2].includes('2ab'), `Mischglied: „${lt[2]}“`);
    pruef(!lt.some((t) => t.includes('Würfel') || t.includes('Wien')), 'kein Satz verrät die Lösung');
    // hell: Text gut lesbar (Farbe ≠ Hintergrund)
    const farben = async (p) => p.locator('.warum-text').first().evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    let f = await farben(s);
    pruef(f[0] !== f[1], `hell: Textfarbe ${f[0]} auf ${f[1]}`);

    console.log('4 Tipp-Angebot nach 60 Sekunden ohne Eingabe (Handy, dunkel)');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    seiten.push(h);
    await h.clock.install();
    await seite(h);
    await h.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const hr = rechnen(h);
    const hli = hr.locator('ol > li');
    await hli.nth(0).locator('.bk-tipps').scrollIntoViewIfNeeded();
    await h.waitForTimeout(300);
    await h.clock.fastForward(30_000);
    await h.waitForTimeout(300);
    pruef((await hr.locator('.tipp-angebot').count()) === 0, 'nach 30 Sekunden: noch nichts');
    // beide Aufgaben mit Tipps sind im Bild: in beide etwas tippen, das startet die 60 Sekunden neu
    await hli.nth(0).locator('input.bk-zahl').fill('1');
    await hli.nth(1).locator('input.bk-zahl').fill('2');
    await h.waitForTimeout(200);
    await h.clock.fastForward(45_000);
    await h.waitForTimeout(300);
    pruef((await hr.locator('.tipp-angebot').count()) === 0, 'Eingabe startet die 60 Sekunden neu (45 s danach: nichts)');
    await h.clock.fastForward(20_000);
    const ha = hr.locator('.tipp-angebot');
    pruef(await warte(async () => (await ha.count()) === 1, 3000), 'nach 60 Sekunden ohne Eingabe: genau ein Angebot');
    pruef((await hli.nth(0).locator('.tipp-angebot').count()) === 1, 'das Angebot steht bei der ersten Aufgabe');
    const box = await ha.boundingBox();
    pruef(box && box.x >= 0 && box.x + box.width <= 391, `Handy: Angebot passt in die Breite (${box ? Math.round(box.x) + '–' + Math.round(box.x + box.width) : '?'} px)`);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen');
    const kn = await ha.locator('button').evaluateAll((bs) => bs.map((x) => x.getBoundingClientRect().height));
    pruef(kn.length === 2 && kn.every((x) => x >= 28), `Handy: Knöpfe groß genug (${kn.map(Math.round).join(', ')} px)`);
    if ((await h.locator('html').getAttribute('data-wow')) !== 'aus') pruef((await ha.locator('svg.wow-kaestchen').count()) === 1, 'Kästchen als kleine Figur');
    const df = await ha.evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    pruef(df[0] !== df[1], `dunkel: Textfarbe ${df[0]} auf ${df[1]}`);
    await ha.getByRole('button', { name: 'Tipp zeigen' }).click();
    pruef(await warte(async () => (await hli.nth(0).locator('.bk-tipp').count()) === 1, 3000), 'Handy: Tipp aufgedeckt');

    console.log('5 Fehlerheft');
    const block = (id, text) => JSON.stringify({ id, typ: 'lueckentext', titel: '', text }).replace(/'/g, "''");
    fehlerheftWeg(); // der Lückentext oben hat schon Einträge angelegt
    sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, titel, frage, deine, loesung, block) values
      ('${A}', 'p137-fh1', 'p137', 'mathematik', 'P137 Fehlerheft', 'P137 Ein ___ hat sechs Flächen.', 'Wurfel', 'Würfel', '${block('p137-fh1', 'P137 Ein [[Würfel]] hat sechs Flächen.')}'::jsonb),
      ('${A}', 'p137-fh2', 'p137', 'mathematik', 'P137 Fehlerheft', 'P137 Die Hauptstadt von Österreich ist ___.', 'Salzburg', 'Wien', '${block('p137-fh2', 'P137 Die Hauptstadt von Österreich ist [[Wien]].')}'::jsonb)`);
    try { fs.unlinkSync(MOCK_WARUM); } catch {}
    await s.goto(B + '/uebungen/fehlerheft');
    const e1 = s.locator('li.fehler-eintrag', { hasText: 'P137 Ein ___' });
    const e2 = s.locator('li.fehler-eintrag', { hasText: 'P137 Die Hauptstadt' });
    await e1.waitFor({ timeout: 10000 });
    // der Knopf erscheint erst nach dem Hydrieren (Schalter wird im Browser gelesen)
    pruef(await warte(async () => (await e1.locator('.warum-knopf').count()) === 1 && (await e2.locator('.warum-knopf').count()) === 1, 10000), 'Fehlerheft: „Warum falsch?“ bei jedem Eintrag');
    const f1 = await warum(e1);
    pruef(/Umlaute/.test(f1), `Fehlerheft, Regel: „${f1}“`);
    const f2 = await warum(e2);
    pruef(f2.includes('P137 KI'), `Fehlerheft, KI: „${f2.slice(0, 80)}“`);
    try { mw = JSON.parse(fs.readFileSync(MOCK_WARUM, 'utf8')); } catch { mw = null; }
    pruef(mw && mw.texte.includes('Salzburg') && mw.texte.includes('Wien'), 'Fehlerheft: KI bekommt Antwort und Lösung');

    console.log('6 Schalter aus: wie vorher');
    await stufe(admin, 'aus');
    await seite(s);
    pruef((await s.locator('html').getAttribute('data-mitdenken')) === null, 'kein data-mitdenken');
    const r2 = rechnen(s);
    const li2 = r2.locator('ol > li');
    await li2.nth(0).locator('input.bk-zahl').fill('-63');
    await r2.getByRole('button', { name: 'Prüfen', exact: true }).click();
    await s.waitForTimeout(500);
    pruef((await r2.locator('.bk-zahl.falsch').count()) === 5, 'Prüfen funktioniert wie vorher');
    pruef((await s.locator('.warum-knopf, .warum-falsch').count()) === 0, 'aus: kein „Warum falsch?“');
    await r2.getByRole('button', { name: 'Nochmal', exact: true }).click();
    await r2.getByRole('button', { name: 'Prüfen', exact: true }).click();
    await r2.getByRole('button', { name: 'Nochmal', exact: true }).click();
    await s.waitForTimeout(800);
    pruef((await s.locator('.tipp-angebot').count()) === 0, 'aus: kein Tipp-Angebot nach zweimal falsch');
    pruef((await li2.nth(0).getByRole('button', { name: /Tipp/ }).count()) === 1, 'aus: der normale Tipp-Knopf ist da');
    await s.goto(B + '/uebungen/fehlerheft');
    await s.locator('li.fehler-eintrag', { hasText: 'P137 Ein ___' }).waitFor({ timeout: 10000 });
    pruef((await s.locator('.warum-knopf').count()) === 0, 'aus: Fehlerheft ohne „Warum falsch?“');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    fehlerheftWeg();
    try { fs.unlinkSync(MOCK_WARUM); } catch {}
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
