// Tutorial auf dem neuen Stand: neue Kurz-Touren (Matura, Fehlerheft mit typischen Fehlern, Thema im Stoff, Editor), optionale Schritte, Texte der Einführung
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, opt = { viewport: { width: 1200, height: 900 } }) { const c = await b.newContext(opt); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const titel = (p) => p.locator('#tour-titel').innerText();
async function markiert(p, sel) {
  const l = await p.locator('.tour-licht').boundingBox().catch(() => null);
  const z = await p.locator(sel).first().boundingBox().catch(() => null);
  return Boolean(l && z && l.x <= z.x + 1 && l.y <= z.y + 1 && l.x + l.width >= z.x + z.width - 1 && l.y + l.height >= z.y + z.height - 1);
}
/** ganze Tour durchklicken: [titel, markiert?] je Schritt */
async function durch(p, sels) {
  const erg = [];
  for (let i = 0; i < sels.length; i++) {
    await p.waitForTimeout(350);
    erg.push([await titel(p), sels[i] ? await markiert(p, sels[i]) : null]);
    const knopf = i === sels.length - 1 ? 'Verstanden' : 'Weiter';
    await p.locator('.tour-karte').getByRole('button', { name: knopf }).click();
  }
  await p.waitForTimeout(600);
  return erg;
}
const gesehen = (n, id) => sql(`select hinweise_gesehen ? '${id}' from "user" where username='${n}'`) === 't';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const C = sql(`select id from "user" where username='schueler.c'`);
  sql(`delete from fehlerheft where user_id='${C}'`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Matura-Training: Kurz-Tour');
    sql(`update "user" set hinweise_gesehen='[]' where username='schueler.c'`);
    const s = await login(b, 'schueler.c', 'schueler.cpass1');
    await s.goto(B + '/uebungen/matura');
    await s.locator('.tour-karte').waitFor();
    pruef((await s.locator('.tour-karte').innerText()).includes('1 von 3'), 'drei Schritte');
    const m = await durch(s, ['.matura-faecher', 'main .formular-raster', 'main a[href^="https://www.matura.gv.at"]']);
    pruef(JSON.stringify(m.map((x) => x[0])) === JSON.stringify(['Fach wählen', 'Teil, Bereich, Niveau', 'Echte Aufgaben']), 'Reihenfolge: ' + m.map((x) => x[0]).join(' · '));
    pruef(m.every((x) => x[1]), 'jeder Schritt markiert seine Stelle');
    pruef((await s.locator('.tour').count()) === 0 && gesehen('schueler.c', 'matura'), 'fertig und gespeichert');
    await s.reload();
    await s.waitForTimeout(600);
    pruef((await s.locator('.tour').count()) === 0, 'kommt nicht wieder');

    console.log('2 Fehlerheft: optionale Schritte nur mit typischen Fehlern');
    await s.goto(B + '/uebungen/fehlerheft');
    await s.locator('.tour-karte').waitFor();
    pruef((await s.getByRole('button', { name: 'Verstanden' }).count()) === 1 && !(await s.locator('.tour-karte').innerText()).includes('von'), 'leeres Fehlerheft: nur ein Schritt (typische Fehler fallen weg)');
    await s.keyboard.press('Escape');
    await s.waitForTimeout(500);
    sql(`update "user" set hinweise_gesehen = hinweise_gesehen - 'fehlerheft' where username='schueler.c'`);
    const block = (n) => JSON.stringify({ id: 'p48' + n, typ: 'lueckentext', titel: 'P48', text: `${n} + ${n} = [[${2 * n}]]` });
    for (const n of [1, 2])
      sql(`insert into fehlerheft (user_id, schluessel, quelle, thema_id, titel, frage, deine, loesung, block, fehlerart) values ('${C}', 'p48:${n}', 'uebung', 'mathematik/lineare-funktionen', 'P48', 'Was ist ${n}+${n}?', '-${2 * n}', '${2 * n}', '${block(n)}', 'vorzeichen')`);
    await s.reload();
    await s.locator('.tour-karte').waitFor();
    pruef((await s.locator('.tour-karte').innerText()).includes('1 von 3'), 'mit typischen Fehlern: drei Schritte');
    const f = await durch(s, ['main h1', '#typisch', '#probe']);
    pruef(JSON.stringify(f.map((x) => x[0])) === JSON.stringify(['Dein Fehlerheft', 'Deine typischen Fehler', 'Probe-Schularbeit']), 'Reihenfolge: ' + f.map((x) => x[0]).join(' · '));
    pruef(f.every((x) => x[1]), 'typische Fehler und Probe-Schularbeit werden markiert');
    fehler.push(...s.__fehler);

    console.log('3 Einführung erwähnt die neuen Funktionen');
    sql(`update "user" set tour_gesehen_am = null where username='schueler.c'`);
    await s.goto(B + '/');
    await s.locator('.tour-karte').waitFor();
    const texte = [];
    await s.getByRole('button', { name: "Zeig mir's" }).click();
    for (let i = 0; i < 10; i++) {
      await s.waitForTimeout(250);
      texte.push(await s.locator('.tour-karte p').innerText());
      if (i < 9) await s.getByRole('button', { name: 'Weiter' }).click();
    }
    const alles = texte.join(' ');
    pruef(alles.includes('sucht er selbst im Internet'), 'Tutor: sucht selbst im Internet');
    pruef(alles.includes('Bonus-Beispiele'), 'Abgaben: Bonus-Beispiele');
    pruef(alles.includes('Matura-Training') && alles.includes('typischen Fehler'), 'Üben: Matura-Training und typische Fehler');
    pruef(alles.includes('„Hilfe“'), 'Schluss: Hinweis auf die Hilfe');
    await s.keyboard.press('Escape');
    await s.waitForTimeout(500);

    console.log('4 Lehrkraft: Thema im Stoff');
    sql(`update "user" set hinweise_gesehen='[]' where username='lehrerin'`);
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
    await l.locator('.tour-karte').waitFor();
    const mitVorschlag = (await l.locator('#ki-vorschlagen').count()) > 0;
    pruef(mitVorschlag, 'Knopf „KI schlägt vor“ ist auf der Seite');
    pruef((await l.locator('.tour-karte').innerText()).includes('1 von 3'), 'drei Schritte');
    const t = await durch(l, ['#ki-text', '#ki-vorschlagen', '#material > header']);
    pruef(JSON.stringify(t.map((x) => x[0])) === JSON.stringify(['Neue Seite mit KI', 'KI schlägt vor', 'Material']), 'Reihenfolge: ' + t.map((x) => x[0]).join(' · '));
    pruef(t.every((x) => x[1]), 'jeder Schritt markiert seine Stelle');
    pruef(gesehen('lehrerin', 'stoffthema'), 'gespeichert');

    console.log('5 Lehrkraft: Editor');
    const seite = sql(`select id from stoff_seite where thema_id='mathematik/lineare-funktionen' order by id limit 1`);
    await l.goto(`${B}/unterricht/stoff/seite/${seite}`);
    await l.locator('.tour-karte').waitFor();
    const hoer = (await l.locator('main .podcast').count()) > 0;
    const n = hoer ? 4 : 3;
    pruef((await l.locator('.tour-karte').innerText()).includes(`1 von ${n}`), `${n} Schritte (Hörfassung ${hoer ? 'da' : 'nicht da'})`);
    pruef((await l.locator('.tour-karte p').innerText()).includes('Schreibaufgaben mit KI-Korrektur'), 'Bausteine: neue Arten erwähnt');
    const e = await durch(l, ['.bk-einfuegen', '.bk-leiste', '.bk-vorschau', ...(hoer ? ['main .podcast'] : [])]);
    pruef(e.every((x) => x[1]) && (!hoer || e[3][0] === 'Hörfassung'), 'Schritte: ' + e.map((x) => x[0]).join(' · '));
    fehler.push(...l.__fehler);

    console.log('6 Handy: Matura-Tour');
    sql(`update "user" set hinweise_gesehen = hinweise_gesehen - 'matura' where username='schueler.c'`);
    const h = await login(b, 'schueler.c', 'schueler.cpass1', { ...devices['iPhone 13'] });
    await h.keyboard.press('Escape').catch(() => {});
    await h.goto(B + '/uebungen/matura');
    await h.locator('.tour-karte').waitFor();
    for (let i = 0; i < 3; i++) {
      await h.waitForTimeout(400);
      const k = await h.locator('.tour-karte').boundingBox();
      const vp = h.viewportSize();
      pruef(k.x >= 0 && k.x + k.width <= vp.width + 1 && k.y >= 0 && k.y + k.height <= vp.height + 1, `Handy Schritt ${i + 1}: Karte passt aufs Display`);
      if (i < 2) await h.locator('.tour-karte').getByRole('button', { name: 'Weiter' }).click();
    }
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'kein seitliches Scrollen');
    fehler.push(...h.__fehler);

    pruef(fehler.length === 0, 'keine JS-Fehler ' + fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from fehlerheft where user_id='${C}'`);
    sql(`update "user" set hinweise_gesehen='["*"]', tour_gesehen_am = coalesce(tour_gesehen_am, now()) where username in ('schueler.c','lehrerin')`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
